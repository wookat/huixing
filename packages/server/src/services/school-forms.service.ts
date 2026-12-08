import {
  findOfficialSchoolForms,
  resolvePolicy,
  resolveUniversityCampus,
  type OfficialSchoolFormDirectory,
  type OfficialSchoolFormFile,
} from "@anchorpass/playbooks";

export interface SchoolFormsDiscoveryPayload {
  schoolId: string;
  campusId?: string;
  schoolNameZh: string;
  rootEduDomain: string | null;
  mode: "verified_static" | "live_discovered" | "live_portals_only" | "not_found";
  cached: boolean;
  discoveredAt: string;
  directory: OfficialSchoolFormDirectory | null;
}

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

const INTL_SUBDOMAINS = [
  "international",
  "global",
  "fao",
  "oice",
  "oia",
  "oic",
  "gjc",
  "gjhz",
  "iecd",
  "ws",
  "wsc",
  "ied",
  "io",
  "ico",
  "int",
  "oir",
  "gjjl",
];

const GRAD_SUBDOMAINS = ["graduate", "gs", "grs", "yjsy", "yjs", "gra", "grad", "gr"];

const FILE_URL_RE =
  /\.(docx?|pdf|zip|rar|xlsx?)(\?|$)|\/system\/_content\/download\.jsp|\/_upload\/article\/files\//i;

const OUTBOUND_TOPIC_RE =
  /出国|出境|因公|境外|学术会议|国际会议|短期交流|国（境）外|国\(境\)外|海外交流|海外访学|访学|资助|在读证明|在职证明|准假|行前|经费预算|外事|护照|签证|港澳台|出访/;

const OUTBOUND_POSITIVE_RE =
  /出国|出境|因公|境外|学术会议|国际会议|短期交流|国（境）外|国\(境\)外|海外交流|海外访学|访学|资助|在读证明|在职证明|准假|行前|经费预算|外事|护照|签证|港澳台|出访|审批表|申请表|备案表/;

const OUTBOUND_STRONG_RE =
  /因公出国|因公出境|出国（境）|出国\(境\)|国际学术会议|学术会议|学生出国|赴国（境）外|赴国\(境\)外|短期出国|出访申请|出访审批|出国审批|出国申请|经费预算表|行前须知|在读证明/;

const NEGATIVE_NOISE_RE =
  /来华|外籍|外国专家|外国人|外宾接待|留学生招生|外国留学生|国际学生招生|借用教室|退学|休学|转专业|复学|毕业论文|学位答辩|学位授予|学位评定|分委员会|指导教师|导师资格|导师遴选|硕导|博导|论文盲审|送审|预答辩|转博|直博|硕博连读|硕士招生|博士招生|招生简章|报考指南|推免|保研|招聘|人才引进|招标|采购|公寓|食堂|奖学金评定|助学金评定|学籍异动|开题报告|中期考核|成绩单打印|新生报到|军训|医保|党建|教学成果|课程建设|教改|补考|缓考|重修|夏令营|冬令营|寒假.{0,12}项目|暑期.{0,12}项目/;

const NAV_SUBPAGE_RE =
  /下载|表格|资料|文档|出国|出境|因公|国际会议|学术会议|交流|访学|审批|申请|服务指南|办事指南|行前/;

const ONLINE_SYSTEM_RE =
  /出国.{0,6}系统|出境.{0,6}系统|外事.{0,6}系统|因公.{0,6}系统|办事大厅|网上大厅|融合门户|综合服务|一网通办|信息服务系统/;

const CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const MAX_CACHE_ENTRIES = 300;
const MAX_HTML_BYTES = 550_000;

interface CacheEntry {
  expiresAt: number;
  payload: SchoolFormsDiscoveryPayload;
}

const discoveryCache = new Map<string, CacheEntry>();
const inFlight = new Map<string, Promise<SchoolFormsDiscoveryPayload>>();

function extractRootAcademicDomain(domains: readonly string[]): string | null {
  for (const raw of domains) {
    const clean = raw.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, "");
    const m = clean.match(/([a-z0-9-]+\.(?:edu\.cn|ac\.cn|edu\.hk|edu\.mo))$/i);
    if (m) return m[1]!.toLowerCase();
  }
  return null;
}

function isAllowedAcademicHost(hostname: string, rootDomain: string): boolean {
  const h = hostname.toLowerCase();
  if (
    h === "localhost" ||
    h.startsWith("127.") ||
    h.startsWith("10.") ||
    h.startsWith("192.168.") ||
    h.startsWith("169.254.") ||
    h.startsWith("[") ||
    /^\d+\.\d+\.\d+\.\d+$/.test(h)
  ) {
    return false;
  }
  return h === rootDomain || h.endsWith(`.${rootDomain}`);
}

function inferFileType(url: string, title: string): OfficialSchoolFormFile["fileType"] {
  const hay = `${url} ${title}`.toLowerCase();
  if (/\.docx(\b|\?|$)/.test(hay)) return "docx";
  if (/\.doc(\b|\?|$)/.test(hay)) return "doc";
  if (/\.xlsx(\b|\?|$)/.test(hay)) return "xlsx";
  if (/\.xls(\b|\?|$)/.test(hay)) return "xls";
  if (/\.pdf(\b|\?|$)/.test(hay)) return "pdf";
  if (/\.zip(\b|\?|$)/.test(hay)) return "zip";
  if (/\.rar(\b|\?|$)/.test(hay)) return "rar";
  if (/\/system\/_content\/download\.jsp|\/_upload\/article\/files\//.test(hay)) return "doc";
  return "portal";
}

function cleanLinkTitle(raw: string): string {
  return raw
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/^[\s·•▪■●\-—_]+/, "")
    .replace(/\s+/g, " ")
    .trim();
}

async function fetchAcademicHtml(
  url: string,
  rootDomain: string,
  timeoutMs = 3000
): Promise<{ finalUrl: string; html: string } | null> {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return null;
  }
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null;
  if (!isAllowedAcademicHost(parsed.hostname, rootDomain)) return null;

  try {
    const res = await fetch(url, {
      redirect: "follow",
      signal: AbortSignal.timeout(timeoutMs),
      headers: {
        "User-Agent": UA,
        Accept: "text/html,application/xhtml+xml,*/*;q=0.8",
        "Accept-Language": "zh-CN,zh;q=0.9",
      },
    });
    if (!res.ok) return null;
    const finalParsed = new URL(res.url);
    if (!isAllowedAcademicHost(finalParsed.hostname, rootDomain)) return null;

    const ct = (res.headers.get("content-type") || "").toLowerCase();
    if (ct && !ct.includes("text/html") && !ct.includes("text/plain") && !ct.includes("xml")) {
      return null;
    }

    const cl = Number(res.headers.get("content-length") || "0");
    if (cl > MAX_HTML_BYTES * 2) return null;

    const buf = await res.arrayBuffer();
    const slice = buf.byteLength > MAX_HTML_BYTES ? buf.slice(0, MAX_HTML_BYTES) : buf;
    let html = new TextDecoder("utf-8").decode(slice);
    if (/charset=["']?gb(k|2312|18030)/i.test(html.slice(0, 1800))) {
      try {
        html = new TextDecoder("gb18030").decode(slice);
      } catch {
        // Keep utf-8 fallback
      }
    }
    return { finalUrl: res.url, html };
  } catch {
    return null;
  }
}

interface ExtractedLink {
  url: string;
  text: string;
}

function extractSameUniversityLinks(html: string, baseUrl: string, rootDomain: string): ExtractedLink[] {
  const out: ExtractedLink[] = [];
  const seen = new Set<string>();
  const re = /<a\b[^>]*href=["']([^"'#]+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html)) !== null) {
    const rawHref = m[1]!.trim().replace(/&amp;/g, "&");
    if (!rawHref || /^(javascript:|mailto:|tel:)/i.test(rawHref)) continue;
    const text = cleanLinkTitle(m[2] || "");
    if (!text) continue;
    try {
      const abs = new URL(rawHref, baseUrl);
      if (abs.protocol !== "https:" && abs.protocol !== "http:") continue;
      if (!isAllowedAcademicHost(abs.hostname, rootDomain)) continue;
      const key = `${abs.toString()}|${text.slice(0, 32)}`;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({ url: abs.toString(), text });
    } catch {
      // Ignore malformed relative href
    }
  }
  return out;
}

function scoreFormCandidate(title: string, isDirectFile: boolean, deptContext: string): number {
  if (NEGATIVE_NOISE_RE.test(title)) return -100;
  // Require an explicit outbound/conference/travel/certificate keyword so generic campus admin tables never leak in
  if (!OUTBOUND_TOPIC_RE.test(title)) return -60;
  let score = 0;
  if (isDirectFile) score += 20;
  if (OUTBOUND_STRONG_RE.test(title)) score += 35;
  else if (OUTBOUND_POSITIVE_RE.test(title)) score += 16;
  if (/审批表|申请表|备案表|预算表|承诺书|流程|指南|模板|证明/.test(title)) score += 12;
  if (/学术会议|国际会议|学生出国|因公出国|出国（境）|出国\(境\)/.test(title)) score += 14;
  if (/出国|出境|因公|会议|交流|下载/.test(deptContext)) score += 6;
  // Penalize overly generic 2-char menu labels like "下载" or "更多"
  if (title.length < 5) score -= 25;
  if (/^(更多|详情|点击下载|附件下载|下载|查看|首页|上一页|下一页)$/.test(title)) score -= 40;
  return score;
}

async function crawlLiveUniversityForms(
  schoolId: string,
  campusId: string | undefined,
  schoolNameZh: string,
  rootDomain: string
): Promise<SchoolFormsDiscoveryPayload> {
  const startedAt = Date.now();
  const todayYm = new Date().toISOString().slice(0, 7);
  const discoveredAt = new Date().toISOString();

  // Stage 1: Probe official international office & graduate school portals in parallel
  const intlProbe = Promise.all(
    INTL_SUBDOMAINS.map((s) => fetchAcademicHtml(`https://${s}.${rootDomain}/`, rootDomain, 2400))
  ).then((list) => list.filter((x): x is { finalUrl: string; html: string } => Boolean(x)));

  const gradProbe = Promise.all(
    GRAD_SUBDOMAINS.map((s) => fetchAcademicHtml(`https://${s}.${rootDomain}/`, rootDomain, 2400))
  ).then((list) => list.filter((x): x is { finalUrl: string; html: string } => Boolean(x)));

  let [intlPages, gradPages] = await Promise.all([intlProbe, gradProbe]);

  // Homepage fallback when HTTPS subdomains missed or school uses custom subdomain/HTTP
  if (intlPages.length === 0 || gradPages.length === 0) {
    const home =
      (await fetchAcademicHtml(`https://www.${rootDomain}/`, rootDomain, 2500)) ??
      (await fetchAcademicHtml(`http://www.${rootDomain}/`, rootDomain, 2500));
    if (home) {
      const homeLinks = extractSameUniversityLinks(home.html, home.finalUrl, rootDomain);
      const extraTargets: Array<{ kind: "intl" | "grad"; url: string }> = [];
      const seenExtra = new Set<string>();
      for (const l of homeLinks) {
        if (seenExtra.has(l.url)) continue;
        if (intlPages.length === 0 && /国际合作|国际交流|外事处|港澳台|国际处|国际事务/.test(l.text)) {
          seenExtra.add(l.url);
          extraTargets.push({ kind: "intl", url: l.url });
        } else if (gradPages.length === 0 && /研究生院|研究生部|研究生处|研究生工作/.test(l.text)) {
          seenExtra.add(l.url);
          extraTargets.push({ kind: "grad", url: l.url });
        }
      }
      const fetched = await Promise.all(
        extraTargets.slice(0, 4).map(async (t) => ({
          kind: t.kind,
          res: await fetchAcademicHtml(t.url, rootDomain, 2600),
        }))
      );
      for (const f of fetched) {
        if (!f.res) continue;
        if (f.kind === "intl" && intlPages.length === 0) intlPages.push(f.res);
        if (f.kind === "grad" && gradPages.length === 0) gradPages.push(f.res);
      }
    }
  }

  // Last-resort HTTP probe on top common prefixes if HTTPS completely blocked
  if (intlPages.length === 0 && Date.now() - startedAt < 4500) {
    const httpIntl = await Promise.all(
      ["international", "fao", "oice", "gjc", "oia", "global"].map((s) =>
        fetchAcademicHtml(`http://${s}.${rootDomain}/`, rootDomain, 2000)
      )
    );
    intlPages = httpIntl.filter((x): x is { finalUrl: string; html: string } => Boolean(x));
  }
  if (gradPages.length === 0 && Date.now() - startedAt < 5000) {
    const httpGrad = await Promise.all(
      ["graduate", "yjsy", "gs", "grs", "gra"].map((s) =>
        fetchAcademicHtml(`http://${s}.${rootDomain}/`, rootDomain, 2000)
      )
    );
    gradPages = httpGrad.filter((x): x is { finalUrl: string; html: string } => Boolean(x));
  }

  const primaryIntl = intlPages[0] ?? null;
  const primaryGrad = gradPages[0] ?? null;

  if (!primaryIntl && !primaryGrad) {
    return {
      schoolId,
      campusId,
      schoolNameZh,
      rootEduDomain: rootDomain,
      mode: "not_found",
      cached: false,
      discoveredAt,
      directory: null,
    };
  }

  const portals = [
    ...(primaryIntl ? [{ dept: "国际合作与交流处", ...primaryIntl }] : []),
    ...(primaryGrad ? [{ dept: "研究生院", ...primaryGrad }] : []),
  ];

  // Stage 2: Extract online system link, direct files, and outbound/download subpages
  let onlineSystemUrl: string | undefined;
  let onlineSystemLabel: string | undefined;
  const subTargets: Array<{ dept: string; label: string; url: string; score: number }> = [];
  const rawCandidates: Array<{ file: OfficialSchoolFormFile; score: number }> = [];
  const seenUrl = new Set<string>();

  for (const p of portals) {
    const links = extractSameUniversityLinks(p.html, p.finalUrl, rootDomain);
    for (const l of links) {
      if (!onlineSystemUrl && ONLINE_SYSTEM_RE.test(l.text) && !FILE_URL_RE.test(l.url)) {
        onlineSystemUrl = l.url;
        onlineSystemLabel = l.text.slice(0, 22);
      }

      const isFile = FILE_URL_RE.test(l.url);
      if (isFile) {
        const sc = scoreFormCandidate(l.text, true, p.dept);
        if (sc >= 22 && !seenUrl.has(l.url)) {
          seenUrl.add(l.url);
          rawCandidates.push({
            score: sc,
            file: {
              titleZh: l.text.slice(0, 72),
              departmentZh: p.dept,
              fileType: inferFileType(l.url, l.text),
              pageUrl: p.finalUrl,
              directFileUrl: l.url,
              noteZh: `实时提取自本校 ${rootDomain} 官方页面`,
            },
          });
        }
      } else if (NAV_SUBPAGE_RE.test(l.text) && !NEGATIVE_NOISE_RE.test(l.text) && l.text.length <= 32) {
        if (seenUrl.has(l.url)) continue;
        seenUrl.add(l.url);
        let sc = 0;
        if (/因公出国|出国（境）|出国\(境\)|出国出境|学生出国/.test(l.text)) sc += 10;
        if (/下载专区|表格下载|资料下载|相关下载|下载中心|文档下载/.test(l.text)) sc += 8;
        if (/国际会议|学术会议|短期交流/.test(l.text)) sc += 7;
        if (/办事指南|服务指南|办理指南|流程/.test(l.text)) sc += 4;
        if (sc > 0) {
          subTargets.push({ dept: p.dept, label: l.text, url: l.url, score: sc });
        }
      }
    }
  }

  // Stage 3: Fetch top subpages in parallel within remaining time budget
  subTargets.sort((a, b) => b.score - a.score);
  const articleTargets: Array<{ dept: string; title: string; url: string; score: number }> = [];

  if (Date.now() - startedAt < 5800 && subTargets.length > 0) {
    const subResults = await Promise.all(
      subTargets.slice(0, 6).map(async (st) => ({
        ...st,
        res: await fetchAcademicHtml(st.url, rootDomain, 2400),
      }))
    );

    for (const sr of subResults) {
      if (!sr.res) continue;
      // Add key outbound/download index pages themselves as low-priority fallback portals
      if (/因公出国|出国（境）|出国\(境\)|出国出境|下载专区|表格下载|相关下载|下载中心/.test(sr.label)) {
        rawCandidates.push({
          score: 18,
          file: {
            titleZh: `${schoolNameZh}${sr.dept} · ${sr.label}`,
            departmentZh: sr.dept,
            fileType: "portal",
            pageUrl: sr.res.finalUrl,
            noteZh: "本校官网真实专栏入口，可查看并下载全部最新表单",
          },
        });
      }

      const links = extractSameUniversityLinks(sr.res.html, sr.res.finalUrl, rootDomain);
      for (const l of links) {
        if (NEGATIVE_NOISE_RE.test(l.text)) continue;
        const isFile = FILE_URL_RE.test(l.url);
        if (isFile) {
          const title = l.text.length >= 5 ? l.text : sr.label;
          const sc = scoreFormCandidate(title, true, `${sr.dept} ${sr.label}`);
          if (sc >= 24 && !seenUrl.has(l.url)) {
            seenUrl.add(l.url);
            rawCandidates.push({
              score: sc,
              file: {
                titleZh: title.slice(0, 76),
                departmentZh: `${sr.dept} · ${sr.label}`,
                fileType: inferFileType(l.url, title),
                pageUrl: sr.res.finalUrl,
                directFileUrl: l.url,
                noteZh: `实时提取自本校 ${rootDomain} 官方附件`,
              },
            });
          }
        } else if (
          OUTBOUND_POSITIVE_RE.test(l.text) &&
          /审批表|申请表|备案|表格|流程|指南|下载|模板|证明|预算|须知|通知|办法/.test(l.text) &&
          !seenUrl.has(l.url)
        ) {
          seenUrl.add(l.url);
          const sc = scoreFormCandidate(l.text, false, `${sr.dept} ${sr.label}`);
          if (sc >= 20) {
            articleTargets.push({
              dept: `${sr.dept} · ${sr.label}`,
              title: l.text.slice(0, 76),
              url: l.url,
              score: sc,
            });
          }
        }
      }
    }
  }

  // Stage 4: Unwrap top 4 outbound article pages to get direct .doc/.docx/.pdf attachments
  articleTargets.sort((a, b) => b.score - a.score);
  if (Date.now() - startedAt < 7200 && articleTargets.length > 0) {
    const unwrapped = await Promise.all(
      articleTargets.slice(0, 4).map(async (at) => ({
        ...at,
        res: await fetchAcademicHtml(at.url, rootDomain, 2200),
      }))
    );

    for (const item of unwrapped) {
      if (!item.res) {
        rawCandidates.push({
          score: item.score,
          file: {
            titleZh: item.title,
            departmentZh: item.dept,
            fileType: "portal",
            pageUrl: item.url,
          },
        });
        continue;
      }

      const links = extractSameUniversityLinks(item.res.html, item.res.finalUrl, rootDomain);
      const attachments = links.filter((l) => FILE_URL_RE.test(l.url) && !NEGATIVE_NOISE_RE.test(l.text));
      if (attachments.length > 0) {
        for (const att of attachments.slice(0, 2)) {
          if (seenUrl.has(att.url)) continue;
          seenUrl.add(att.url);
          const displayTitle =
            att.text.length >= 6 && !/^(点击下载|附件下载|下载)$/i.test(att.text)
              ? att.text
              : item.title;
          rawCandidates.push({
            score: item.score + 26,
            file: {
              titleZh: displayTitle.slice(0, 76),
              departmentZh: item.dept,
              fileType: inferFileType(att.url, displayTitle),
              pageUrl: item.res.finalUrl,
              directFileUrl: att.url,
              noteZh: `实时提取自本校 ${rootDomain} 官方附件`,
            },
          });
        }
      } else {
        rawCandidates.push({
          score: item.score,
          file: {
            titleZh: item.title,
            departmentZh: item.dept,
            fileType: "portal",
            pageUrl: item.res.finalUrl,
            noteZh: "本校官网办事指南/原页（附件可能需校内统一身份认证后下载）",
          },
        });
      }
    }
  }

  // Deduplicate by directFileUrl || pageUrl and sort by relevance score
  rawCandidates.sort((a, b) => b.score - a.score);
  const finalFiles: OfficialSchoolFormFile[] = [];
  const finalSeen = new Set<string>();
  for (const c of rawCandidates) {
    const key = c.file.directFileUrl || c.file.pageUrl;
    if (finalSeen.has(key)) continue;
    finalSeen.add(key);
    finalFiles.push(c.file);
    if (finalFiles.length >= 10) break;
  }

  const internationalOfficeUrl = primaryIntl?.finalUrl ?? primaryGrad!.finalUrl;
  const graduateOfficeUrl = primaryGrad?.finalUrl;
  const hasRealForms = finalFiles.some((f) => Boolean(f.directFileUrl) || f.fileType === "portal");

  const directory: OfficialSchoolFormDirectory = {
    schoolId,
    ...(campusId ? { campusId } : {}),
    schoolNameZh,
    verifiedAt: todayYm,
    workflowModeZh: onlineSystemUrl
      ? "校内线上外事/办事大厅 + 国际处/研究生院官网原表（实时核验）"
      : "国际合作与交流处 / 研究生院官网原表审批（实时核验）",
    ...(onlineSystemUrl ? { onlineSystemUrl, onlineSystemLabel } : {}),
    internationalOfficeUrl,
    ...(graduateOfficeUrl && graduateOfficeUrl !== internationalOfficeUrl ? { graduateOfficeUrl } : {}),
    summaryNoteZh: hasRealForms
      ? `已实时直连 ${rootDomain} 官方服务器核验并提取到以下真实页面与可下载原表；若个别附件提示需校内登录，请通过右侧「官网原页」进入校园网下载。`
      : `已直连确认本校 ${rootDomain} 国际处/研究生院官网可访问；本校出国参会表单可能存放于校内统一身份认证系统（需校内账号/VPN 登录下载），可直接点击下方官网入口办理。`,
    files: finalFiles,
  };

  return {
    schoolId,
    campusId,
    schoolNameZh,
    rootEduDomain: rootDomain,
    mode: finalFiles.length > 0 ? "live_discovered" : "live_portals_only",
    cached: false,
    discoveredAt,
    directory,
  };
}

function storeCache(key: string, payload: SchoolFormsDiscoveryPayload) {
  if (discoveryCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = discoveryCache.keys().next().value;
    if (oldestKey) discoveryCache.delete(oldestKey);
  }
  discoveryCache.set(key, {
    expiresAt: Date.now() + CACHE_TTL_MS,
    payload,
  });
}

export async function discoverOfficialSchoolForms(input: {
  schoolId: string;
  campusId?: string;
  forceLive?: boolean;
}): Promise<SchoolFormsDiscoveryPayload> {
  const policy = resolvePolicy(input.schoolId);
  const activeCampus = resolveUniversityCampus(policy, input.campusId);
  const isRealSchool = policy.scopeLevel === "university" && policy.id !== "cn-mof-default";
  const nowIso = new Date().toISOString();

  if (!isRealSchool) {
    return {
      schoolId: policy.id,
      campusId: activeCampus?.id,
      schoolNameZh: policy.universityNameZh,
      rootEduDomain: null,
      mode: "not_found",
      cached: false,
      discoveredAt: nowIso,
      directory: null,
    };
  }

  const candidateDomains = [
    ...(activeCampus?.eduDomains ?? []),
    ...policy.eduDomains,
  ];
  const rootDomain = extractRootAcademicDomain(candidateDomains);

  // Tier 1: Verified static directory (instant 0ms unless forceLive requested)
  const staticDir = findOfficialSchoolForms(policy.id, activeCampus?.id);
  if (staticDir && !input.forceLive) {
    return {
      schoolId: policy.id,
      campusId: activeCampus?.id,
      schoolNameZh: staticDir.schoolNameZh,
      rootEduDomain: rootDomain,
      mode: "verified_static",
      cached: true,
      discoveredAt: nowIso,
      directory: staticDir,
    };
  }

  if (!rootDomain) {
    return {
      schoolId: policy.id,
      campusId: activeCampus?.id,
      schoolNameZh: policy.universityNameZh,
      rootEduDomain: null,
      mode: staticDir ? "verified_static" : "not_found",
      cached: false,
      discoveredAt: nowIso,
      directory: staticDir,
    };
  }

  const cacheKey = `${policy.id}:${activeCampus?.id ?? "main"}:${rootDomain}`;
  if (!input.forceLive) {
    const hit = discoveryCache.get(cacheKey);
    if (hit && hit.expiresAt > Date.now()) {
      return { ...hit.payload, cached: true };
    }
  }

  const existingPromise = inFlight.get(cacheKey);
  if (existingPromise) {
    return existingPromise;
  }

  const work = crawlLiveUniversityForms(policy.id, activeCampus?.id, policy.universityNameZh, rootDomain)
    .then((liveResult) => {
      // If static dir exists AND forceLive was called, merge newly discovered live attachments without losing curated entries
      if (staticDir && liveResult.directory) {
        const seen = new Set(staticDir.files.map((f) => f.directFileUrl || f.pageUrl));
        const extraFiles = liveResult.directory.files.filter(
          (f) => !seen.has(f.directFileUrl || f.pageUrl) && Boolean(f.directFileUrl)
        );
        const merged: SchoolFormsDiscoveryPayload = {
          ...liveResult,
          mode: extraFiles.length > 0 ? "live_discovered" : "verified_static",
          directory: {
            ...staticDir,
            files: [...staticDir.files, ...extraFiles.slice(0, 6)],
          },
        };
        storeCache(cacheKey, merged);
        return merged;
      }
      storeCache(cacheKey, liveResult);
      return liveResult;
    })
    .finally(() => {
      inFlight.delete(cacheKey);
    });

  inFlight.set(cacheKey, work);
  return work;
}
