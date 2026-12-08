"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  FileSearch,
  Info,
  Lock,
  ShieldCheck,
  Trash2,
  Upload,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  inspectUploadFile,
  PREFLIGHT_PROFILES,
  type PreflightFileReport,
  type PreflightProfileId,
} from "@/lib/visa-upload-preflight";
import { cn } from "@/lib/cn";

interface VisaUploadPreflightToolProps {
  defaultProfile?: PreflightProfileId;
  className?: string;
}

export function VisaUploadPreflightTool({
  defaultProfile = "ircc_secure",
  className,
}: VisaUploadPreflightToolProps) {
  const [profileId, setProfileId] = useState<PreflightProfileId>(defaultProfile);
  const [reports, setReports] = useState<PreflightFileReport[]>([]);
  const [scanning, setScanning] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const rawFilesRef = useRef<File[]>([]);

  const profile = PREFLIGHT_PROFILES[profileId];

  const runInspection = async (files: File[], targetProfile: PreflightProfileId) => {
    if (files.length === 0) return;
    setScanning(true);
    try {
      const next: PreflightFileReport[] = [];
      for (const f of files) {
        const rep = await inspectUploadFile(f, targetProfile);
        next.push(rep);
      }
      setReports(next);
    } finally {
      setScanning(false);
    }
  };

  const handleFilesSelected = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const incoming = Array.from(fileList);
    // Merge by file name+size to allow dropping additional slots cleanly
    const map = new Map<string, File>();
    for (const existing of rawFilesRef.current) {
      map.set(`${existing.name}:${existing.size}`, existing);
    }
    for (const f of incoming) {
      map.set(`${f.name}:${f.size}`, f);
    }
    const merged = Array.from(map.values());
    rawFilesRef.current = merged;
    await runInspection(merged, profileId);
  };

  const handleSwitchProfile = async (nextId: PreflightProfileId) => {
    setProfileId(nextId);
    if (rawFilesRef.current.length > 0) {
      await runInspection(rawFilesRef.current, nextId);
    }
  };

  const handleClear = () => {
    rawFilesRef.current = [];
    setReports([]);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const failCount = reports.filter((r) => r.status === "fail").length;
  const warnCount = reports.filter((r) => r.status === "warn").length;
  const passCount = reports.filter((r) => r.status === "pass").length;

  return (
    <section
      className={cn(
        "flex flex-col gap-3.5 rounded-2xl border border-line bg-surface p-4 shadow-[var(--sh-sm)] sm:p-5",
        className
      )}
    >
      {/* Header + 100% Local Privacy Guarantee */}
      <div className="flex flex-wrap items-start justify-between gap-2.5">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <FileSearch className="h-4.5 w-4.5 shrink-0 text-brand" />
            <h2 className="text-[15px] font-bold text-ink">递签材料本地预检器</h2>
            <span className="inline-flex items-center gap-1 rounded-full bg-ok-bg px-2.5 py-0.5 text-[11px] font-semibold text-ok">
              <Lock className="h-3 w-3" />
              <span>100% 浏览器本地检测 · 绝不上传文件</span>
            </span>
          </div>
          <p className="mt-1 text-[12px] leading-relaxed text-ink-2">
            在点击 IRCC / 使领馆提交前，把待上传 PDF 与电子照拖入自检：自动排查超 4 MB 上限、.zip 拒收、打开密码锁、未渲染 XFA（Please wait）、手机扫描痕迹与页面横竖混排。
          </p>
        </div>
        {reports.length > 0 ? (
          <Button variant="ghost" size="xs" onClick={handleClear}>
            <Trash2 className="h-3.5 w-3.5" />
            <span>清空结果</span>
          </Button>
        ) : null}
      </div>

      {/* Mode Switcher */}
      <div className="flex flex-wrap items-center gap-1.5">
        {(Object.keys(PREFLIGHT_PROFILES) as PreflightProfileId[]).map((id) => {
          const item = PREFLIGHT_PROFILES[id];
          const active = id === profileId;
          return (
            <button
              key={id}
              type="button"
              onClick={() => void handleSwitchProfile(id)}
              className={cn(
                "hx-tactile h-7.5 rounded-lg border px-2.5 text-[11.5px] font-semibold transition-colors",
                active
                  ? "border-brand bg-brand-soft text-brand"
                  : "border-line bg-subtle/40 text-ink-2 hover:bg-subtle hover:text-ink"
              )}
            >
              {item.shortLabelZh}
            </button>
          );
        })}
      </div>
      <div className="text-[11.5px] text-ink-3">{profile.ruleSummaryZh}</div>

      {/* Dropzone */}
      <div
        role="button"
        tabIndex={0}
        onClick={() => fileInputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            fileInputRef.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setDragActive(true);
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragActive(false);
          void handleFilesSelected(e.dataTransfer.files);
        }}
        className={cn(
          "flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border-[1.5px] border-dashed px-4 py-5 text-center transition-colors",
          dragActive
            ? "border-brand bg-brand-soft/60"
            : "border-line-strong bg-subtle/35 hover:border-brand/60 hover:bg-subtle/60"
        )}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          className="hidden"
          onChange={(e) => void handleFilesSelected(e.target.files)}
        />
        <Upload className="h-5 w-5 text-brand" />
        <div className="text-[13px] font-semibold text-ink">
          {scanning ? "正在浏览器本地逐项核验…" : "点击选择或直接拖拽待上传材料至此（支持多选）"}
        </div>
        <div className="text-[11.5px] text-ink-3">
          护照扫描件、IMM 5257、银行流水、邀请函与电子照均仅在你的电脑内存中分析，零网络传输
        </div>
      </div>

      {/* Summary & Per-file Reports */}
      {reports.length > 0 ? (
        <div className="flex flex-col gap-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-subtle/50 px-3 py-2 text-[12px]">
            <span className="font-semibold text-ink">已本地核验 {reports.length} 份文件</span>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 font-semibold text-ok">
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>通过 {passCount}</span>
              </span>
              {warnCount > 0 ? (
                <span className="inline-flex items-center gap-1 font-semibold text-warn-ink">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  <span>需复核 {warnCount}</span>
                </span>
              ) : null}
              {failCount > 0 ? (
                <span className="inline-flex items-center gap-1 font-semibold text-err-ink">
                  <XCircle className="h-3.5 w-3.5" />
                  <span>阻塞项 {failCount}</span>
                </span>
              ) : null}
            </div>
          </div>

          <div className="flex max-h-[340px] flex-col gap-2 overflow-y-auto pr-1">
            {reports.map((rep) => (
              <div
                key={rep.id}
                className={cn(
                  "rounded-xl border p-3 text-[12px]",
                  rep.status === "fail"
                    ? "border-err-border bg-err-bg/45"
                    : rep.status === "warn"
                      ? "border-warn-border bg-warn-bg/40"
                      : "border-ok-border bg-ok-bg/35"
                )}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-1.5">
                    {rep.status === "fail" ? (
                      <XCircle className="h-4 w-4 shrink-0 text-err-ink" />
                    ) : rep.status === "warn" ? (
                      <AlertTriangle className="h-4 w-4 shrink-0 text-warn-ink" />
                    ) : (
                      <ShieldCheck className="h-4 w-4 shrink-0 text-ok" />
                    )}
                    <span className="truncate font-bold text-ink" title={rep.fileName}>
                      {rep.fileName}
                    </span>
                  </div>
                  <div className="num flex shrink-0 flex-wrap items-center gap-1.5 text-[11px] text-ink-2">
                    <span className="rounded bg-surface/80 px-1.5 py-0.5 font-semibold ring-1 ring-line">
                      {rep.sizeLabel} ({rep.capPct}%)
                    </span>
                    {rep.pdfMeta && rep.pdfMeta.pageCount > 0 ? (
                      <span className="rounded bg-surface/80 px-1.5 py-0.5 ring-1 ring-line">
                        {rep.pdfMeta.pageCount} 页
                      </span>
                    ) : null}
                    {rep.imageMeta ? (
                      <span className="rounded bg-surface/80 px-1.5 py-0.5 ring-1 ring-line">
                        {rep.imageMeta.width}×{rep.imageMeta.height}
                      </span>
                    ) : null}
                    <span
                      className="rounded bg-surface/80 px-1.5 py-0.5 font-mono text-[10px] text-ink-3 ring-1 ring-line"
                      title="本地 SHA-256 指纹（用于版本核对）"
                    >
                      #{rep.sha256Short.slice(0, 8)}
                    </span>
                  </div>
                </div>

                {rep.issues.length === 0 ? (
                  <div className="mt-1.5 pl-5.5 text-[11.5px] font-medium text-ok">
                    体积、后缀、结构与方向均符合当前通道上传规范，可直接用于对应槽位。
                  </div>
                ) : (
                  <div className="mt-2 flex flex-col gap-1.5 pl-5.5">
                    {rep.issues.map((iss) => (
                      <div key={iss.code} className="leading-relaxed">
                        <div className="flex items-start gap-1 font-semibold text-ink">
                          {iss.severity === "error" ? (
                            <span className="mt-0.5 shrink-0 text-err-ink">[阻塞]</span>
                          ) : iss.severity === "warn" ? (
                            <span className="mt-0.5 shrink-0 text-warn-ink">[复核]</span>
                          ) : (
                            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand" />
                          )}
                          <span>{iss.titleZh}</span>
                        </div>
                        <div className="text-[11.5px] text-ink-2">{iss.fixZh}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {/* Explicit Upstream Repo Citation & Copyright Notice */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-2.5 text-[11px] leading-relaxed text-ink-3">
        <span>
          预检规则参考自开源仓库{" "}
          <a
            href="https://github.com/Yuwangzhi/canada-conference-visa-skill"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-0.5 font-semibold text-brand no-underline hover:underline"
          >
            <span>Yuwangzhi/canada-conference-visa-skill (MIT)</span>
            <ExternalLink className="h-2.5 w-2.5" />
          </a>{" "}
          与{" "}
          <a
            href="https://github.com/Taron0323/canada-visitor-visa-skill"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-0.5 font-semibold text-brand no-underline hover:underline"
          >
            <span>Taron0323/canada-visitor-visa-skill</span>
            <ExternalLink className="h-2.5 w-2.5" />
          </a>
          ，并基于 TypeScript / pdf-lib 在浏览器本地重写。
        </span>
        <Link href="/about#open-source-notices" className="shrink-0 text-ink-2 no-underline hover:text-brand hover:underline">
          版权与开源声明
        </Link>
      </div>
    </section>
  );
}
