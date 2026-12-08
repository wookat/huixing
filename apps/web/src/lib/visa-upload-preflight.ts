import { PDFDocument } from "pdf-lib";

export type PreflightProfileId = "ircc_secure" | "ircc_portal" | "general_pack";

export interface PreflightProfile {
  id: PreflightProfileId;
  labelZh: string;
  shortLabelZh: string;
  maxBytes: number;
  allowedExts: readonly string[];
  ruleSummaryZh: string;
}

export const PREFLIGHT_PROFILES: Record<PreflightProfileId, PreflightProfile> = {
  ircc_secure: {
    id: "ircc_secure",
    labelZh: "加拿大 IRCC Secure Account（GCKey · 保守 4 MB / 禁 ZIP）",
    shortLabelZh: "IRCC Secure (4 MB)",
    maxBytes: 4_000_000,
    allowedExts: [".pdf", ".jpg", ".jpeg", ".png", ".doc", ".tiff", ".tif"],
    ruleSummaryZh: "单栏保守 ≤ 4,000,000 Bytes（防 4 MB 进制换算超限），禁 .zip / .heic / .docx，IMM 5257 切勿压平。",
  },
  ircc_portal: {
    id: "ircc_portal",
    labelZh: "IRCC Portal / 常见电子网签（5 MB）",
    shortLabelZh: "IRCC Portal (5 MB)",
    maxBytes: 5_000_000,
    allowedExts: [".pdf", ".jpg", ".jpeg", ".png", ".doc", ".docx"],
    ruleSummaryZh: "单文件 ≤ 5,000,000 Bytes，支持 PDF 与常见图片/Word，仍禁 .zip 与打开密码加密 PDF。",
  },
  general_pack: {
    id: "general_pack",
    labelZh: "申根 / 英签 / 中介预审打包（10 MB）",
    shortLabelZh: "通用预审 (10 MB)",
    maxBytes: 10_000_000,
    allowedExts: [".pdf", ".jpg", ".jpeg", ".png", ".doc", ".docx", ".zip"],
    ruleSummaryZh: "适合交中介核验或英签/申根自助上传前，集中检查 PDF 加密、页面混转、扫描痕迹与分辨率。",
  },
};

export type PreflightSeverity = "error" | "warn" | "info";

export interface PreflightIssue {
  severity: PreflightSeverity;
  code: string;
  titleZh: string;
  fixZh: string;
}

export interface PdfInspectionMeta {
  pageCount: number;
  hasXfa: boolean;
  hasEncryptionDict: boolean;
  openPasswordBlocked: boolean;
  scannerAppDetected?: string;
  mixedOrientation: boolean;
  hasRotatedPages: boolean;
  isLikelyPlaceholderPleaseWait: boolean;
}

export interface PreflightFileReport {
  id: string;
  fileName: string;
  ext: string;
  sizeBytes: number;
  sizeLabel: string;
  capPct: number;
  status: "pass" | "warn" | "fail";
  sha256Short: string;
  pdfMeta?: PdfInspectionMeta;
  imageMeta?: { width: number; height: number };
  issues: PreflightIssue[];
}

const SCANNER_FINGERPRINTS: Array<{ pattern: RegExp; label: string }> = [
  { pattern: /camscanner|intsig/i, label: "CamScanner（扫描全能王）" },
  { pattern: /adobe\s+scan/i, label: "Adobe Scan" },
  { pattern: /microsoft\s+lens|office\s+lens/i, label: "Microsoft Lens" },
  { pattern: /vflat/i, label: "vFlat Scan" },
  { pattern: /tiny\s*scanner|genius\s*scan/i, label: "手机扫描 App" },
];

export function formatBytesCompact(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1_000_000) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1_000_000).toFixed(2)} MB`;
}

function getLowerExtension(fileName: string): string {
  const idx = fileName.lastIndexOf(".");
  if (idx < 0 || idx === fileName.length - 1) return "";
  return fileName.slice(idx).toLowerCase();
}

function bytesToLatin1Sample(bytes: Uint8Array): string {
  const decoder = new TextDecoder("latin1");
  // For files <= 1.2 MB inspect whole buffer; for larger PDFs inspect head + tail metadata/catalog slices
  if (bytes.byteLength <= 1_200_000) {
    return decoder.decode(bytes);
  }
  const head = decoder.decode(bytes.subarray(0, 600_000));
  const tail = decoder.decode(bytes.subarray(bytes.byteLength - 600_000));
  return `${head}\n${tail}`;
}

async function computeSha256Short(bytes: Uint8Array): Promise<string> {
  try {
    const subtle = globalThis.crypto?.subtle;
    if (!subtle) return "local-hash";
    // Copy into fresh ArrayBuffer so TypeScript/SharedArrayBuffer narrowing is always strict
    const copy = new Uint8Array(bytes.byteLength);
    copy.set(bytes);
    const digest = await subtle.digest("SHA-256", copy.buffer);
    const arr = Array.from(new Uint8Array(digest).slice(0, 6));
    return arr.map((b) => b.toString(16).padStart(2, "0")).join("");
  } catch {
    return "local-hash";
  }
}

export async function inspectUploadBuffer(input: {
  name: string;
  bytes: Uint8Array;
  profileId: PreflightProfileId;
  imageDims?: { width: number; height: number } | null;
}): Promise<PreflightFileReport> {
  const profile = PREFLIGHT_PROFILES[input.profileId];
  const ext = getLowerExtension(input.name);
  const sizeBytes = input.bytes.byteLength;
  const capPct = Math.min(999, Math.round((sizeBytes / profile.maxBytes) * 100));
  const issues: PreflightIssue[] = [];
  const sha256Short = await computeSha256Short(input.bytes);

  // 1. Empty file guard
  if (sizeBytes === 0) {
    issues.push({
      severity: "error",
      code: "empty_file",
      titleZh: "文件为空（0 字节）",
      fixZh: "该文件没有有效内容，请重新导出或下载原件。",
    });
  }

  // 2. Extension allowlist check
  if (!ext || !profile.allowedExts.includes(ext)) {
    const isZip = ext === ".zip" || ext === ".rar" || ext === ".7z";
    const isHeic = ext === ".heic" || ext === ".heif" || ext === ".webp";
    issues.push({
      severity: "error",
      code: "disallowed_extension",
      titleZh: isZip
        ? `当前通道禁止上传压缩包（${ext}）`
        : isHeic
          ? `格式不被网签系统接受（${ext}）`
          : `文件后缀不在当前通道白名单（${ext || "无后缀"}）`,
      fixZh: isZip
        ? "IRCC 等网签槽位不接受 .zip 压缩包，请把同栏多份材料合并为单个清晰 PDF 后再上传。"
        : `当前通道仅接受 ${profile.allowedExts.join(" / ")}，请转换为标准 PDF 或 JPG。`,
    });
  }

  // 3. Byte size limit check (strict 4,000,000 B conservative cap for IRCC Secure Account)
  if (sizeBytes > profile.maxBytes) {
    issues.push({
      severity: "error",
      code: "oversize",
      titleZh: `体积超出单栏上限（${formatBytesCompact(sizeBytes)} > ${formatBytesCompact(profile.maxBytes)}）`,
      fixZh:
        input.profileId === "ircc_secure"
          ? "IRCC Secure Account 单栏强制 ≤ 4 MB（建议保守控制在 4,000,000 Bytes 内）。请降低扫描 DPI（150–200 DPI 清晰即可）、剔除空白护照页，或将非核心补充材料移至 Client Information 栏。"
          : "请适度压缩图片分辨率或拆分无关空白页后再试。",
    });
  } else if (sizeBytes > profile.maxBytes * 0.9) {
    issues.push({
      severity: "warn",
      code: "near_limit",
      titleZh: `文件接近上限（已占 ${capPct}%）`,
      fixZh: "建议略微压缩留出安全余量，避免不同平台按 1000/1024 进制计算引发拒收。",
    });
  }

  // 4. Filename special character hint
  if (/[#%&{}\\<>*?/$!'":@+`|=]/.test(input.name)) {
    issues.push({
      severity: "warn",
      code: "special_chars_filename",
      titleZh: "文件名包含特殊符号，可能导致网签网关报错",
      fixZh: "建议改为纯英文/数字与连字符命名，例如 `Passport_ZHANG_San.pdf`。",
    });
  }

  let pdfMeta: PdfInspectionMeta | undefined;
  let imageMeta: { width: number; height: number } | undefined;

  // 5. Deep PDF binary inspection
  if (ext === ".pdf" && sizeBytes > 0) {
    const headerSlice = new TextDecoder("latin1").decode(
      input.bytes.subarray(0, Math.min(1024, sizeBytes))
    );
    const hasMagic = headerSlice.includes("%PDF-");
    if (!hasMagic) {
      issues.push({
        severity: "error",
        code: "invalid_pdf_magic",
        titleZh: "并非有效 PDF 文件（缺少 %PDF- 文件头）",
        fixZh: "该文件可能是网页 HTML/图片强行改后缀，或已下载损坏，请重新导出标准 PDF。",
      });
    } else {
      const sample = bytesToLatin1Sample(input.bytes);
      const hasXfa = /\/XFA\b/.test(sample);
      const hasEncryptionDict = /\/Encrypt\b/.test(sample);
      const isLikelyPlaceholderPleaseWait =
        /Please wait\.\.\.|If this message is not eventually replaced/i.test(sample);

      let scannerAppDetected: string | undefined;
      for (const fp of SCANNER_FINGERPRINTS) {
        if (fp.pattern.test(sample)) {
          scannerAppDetected = fp.label;
          break;
        }
      }

      let doc: PDFDocument | null = null;
      let loadThrewEncrypted = false;
      let openPasswordBlocked = false;

      try {
        doc = await PDFDocument.load(input.bytes);
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        if (/encrypt/i.test(msg)) {
          loadThrewEncrypted = true;
          try {
            doc = await PDFDocument.load(input.bytes, { ignoreEncryption: true });
            if (doc.getPageCount() === 0) {
              openPasswordBlocked = true;
            }
          } catch {
            openPasswordBlocked = true;
          }
        } else {
          issues.push({
            severity: "error",
            code: "pdf_parse_failed",
            titleZh: "PDF 结构解析失败或已损坏",
            fixZh: "请尝试用桌面 Adobe Reader 打开确认无误，或重新导出原件。",
          });
        }
      }

      let pageCount = 0;
      let portraitCount = 0;
      let landscapeCount = 0;
      let hasRotatedPages = false;

      if (doc) {
        const pages = doc.getPages();
        pageCount = pages.length;
        for (const p of pages) {
          const { width, height } = p.getSize();
          const angle = ((p.getRotation().angle % 360) + 360) % 360;
          if (angle !== 0) {
            hasRotatedPages = true;
          }
          const effW = angle === 90 || angle === 270 ? height : width;
          const effH = angle === 90 || angle === 270 ? width : height;
          if (effW > effH + 8) {
            landscapeCount += 1;
          } else {
            portraitCount += 1;
          }
        }
      }

      const mixedOrientation = portraitCount > 0 && landscapeCount > 0;

      pdfMeta = {
        pageCount,
        hasXfa,
        hasEncryptionDict: hasEncryptionDict || loadThrewEncrypted,
        openPasswordBlocked,
        scannerAppDetected,
        mixedOrientation,
        hasRotatedPages,
        isLikelyPlaceholderPleaseWait,
      };

      // Emit exact targeted PDF diagnostics
      if (openPasswordBlocked) {
        issues.push({
          severity: "error",
          code: "pdf_open_password",
          titleZh: "PDF 受打开密码保护或加密结构无法读取",
          fixZh: "IRCC/签证官无法打开需要输密码的文件（常见于银行电子流水）。请到银行 App 重新导出「无打开密码」原件。",
        });
      } else if (loadThrewEncrypted || hasEncryptionDict) {
        if (hasXfa) {
          issues.push({
            severity: "info",
            code: "pdf_xfa_readonly_normal",
            titleZh: "检测到官方只读权限动态表单（XFA，属正常结构）",
            fixZh: "切勿用工具去除官方表单保护，也绝不可 Print-to-PDF 压平！只需确认已在桌面版 Adobe Acrobat Reader 点过 Validate。",
          });
        } else {
          issues.push({
            severity: "warn",
            code: "pdf_encrypted_verify_open",
            titleZh: "检测到 PDF 权限/加密标记：请确认双击无需输入打开密码",
            fixZh: "区分两种情况：① 若双击必须输密码（银行流水）必须重导无密码版；② 若无需密码仅限制编辑（如学信网/高校电子章证明）则完全正常，切勿暴力去保护以免破坏电子签章！",
          });
        }
      }

      if (hasXfa && pageCount <= 1 && isLikelyPlaceholderPleaseWait) {
        issues.push({
          severity: "error",
          code: "xfa_placeholder_only",
          titleZh: "疑似未正确渲染的 XFA 占位页（1 页 Please wait...）",
          fixZh: "切勿用 Chrome/Safari/macOS 预览填写或另存 IMM 5257！请用免费桌面版 Adobe Acrobat Reader 打开填写并点 Validate 生成条码页保存。",
        });
      } else if (hasXfa && !(loadThrewEncrypted || hasEncryptionDict)) {
        issues.push({
          severity: "info",
          code: "pdf_xfa_detected",
          titleZh: "检测到动态 XFA 表单（如 IMM 5257）",
          fixZh: "上传前请确认已在桌面版 Adobe Acrobat Reader 点过 Validate 并保留原始 XFA 文件，切勿打印压平。",
        });
      }

      if (scannerAppDetected) {
        issues.push({
          severity: "warn",
          code: "mobile_scanner_trace",
          titleZh: `检测到手机扫描痕迹：${scannerAppDetected}`,
          fixZh: "请逐页人工复核：文字边缘清晰锐利、四角裁切工整、无「扫描全能王」等软件水印，关键公章与数字无反光模糊。",
        });
      }

      if (mixedOrientation) {
        issues.push({
          severity: "warn",
          code: "mixed_page_orientation",
          titleZh: `文档混排了竖页与横页（共 ${pageCount} 页）`,
          fixZh: "建议合并前统一页面方向（如银行流水/翻译件统一摆正），方便签证官顺畅阅卷。",
        });
      } else if (hasRotatedPages) {
        issues.push({
          severity: "info",
          code: "rotated_pages",
          titleZh: "部分页面带有 PDF /Rotate 旋转标记",
          fixZh: "请用 Adobe Reader 逐页浏览确认所有文字均正向朝上（非倒置或侧躺）。",
        });
      }
    }
  }

  // 6. Image inspection (digital photo / scans)
  if ([".jpg", ".jpeg", ".png"].includes(ext) && input.imageDims) {
    const { width, height } = input.imageDims;
    imageMeta = { width, height };
    const shortEdge = Math.min(width, height);
    if (shortEdge < 300) {
      issues.push({
        severity: "error",
        code: "image_low_res",
        titleZh: `图片分辨率偏低（${width} × ${height} px，短边 < 300 px）`,
        fixZh: "电子证件照或扫描件过模糊易被退件，建议提供至少 420 × 540 px 以上的原始清晰白底照。",
      });
    } else {
      issues.push({
        severity: "info",
        code: "image_photo_reminder",
        titleZh: `图片尺寸正常（${width} × ${height} px）`,
        fixZh: "如作为电子证件照上传：请确认拍摄于 6 个月内、白底正面免冠、未经美颜/瘦脸/AI 精修。",
      });
    }
  }

  const hasError = issues.some((i) => i.severity === "error");
  const hasWarn = issues.some((i) => i.severity === "warn");

  return {
    id: `${input.name}-${sizeBytes}-${sha256Short}`,
    fileName: input.name,
    ext: ext || "(无)",
    sizeBytes,
    sizeLabel: formatBytesCompact(sizeBytes),
    capPct,
    status: hasError ? "fail" : hasWarn ? "warn" : "pass",
    sha256Short,
    pdfMeta,
    imageMeta,
    issues,
  };
}

async function readBrowserImageDimensions(file: File): Promise<{ width: number; height: number } | null> {
  if (typeof window === "undefined") return null;
  if (!file.type.startsWith("image/")) return null;
  try {
    if (typeof createImageBitmap === "function") {
      const bmp = await createImageBitmap(file);
      const dims = { width: bmp.width, height: bmp.height };
      bmp.close();
      return dims;
    }
  } catch {
    // Fallback to HTMLImageElement
  }
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve({ width: img.naturalWidth, height: img.naturalHeight });
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(null);
    };
    img.src = url;
  });
}

export async function inspectUploadFile(
  file: File,
  profileId: PreflightProfileId
): Promise<PreflightFileReport> {
  const buf = await file.arrayBuffer();
  const bytes = new Uint8Array(buf);
  const ext = getLowerExtension(file.name);
  const imageDims = [".jpg", ".jpeg", ".png"].includes(ext)
    ? await readBrowserImageDimensions(file)
    : null;
  return inspectUploadBuffer({
    name: file.name,
    bytes,
    profileId,
    imageDims,
  });
}
