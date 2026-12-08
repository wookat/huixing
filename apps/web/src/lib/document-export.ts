import {
  AlignmentType,
  BorderStyle,
  Document,
  HeadingLevel,
  Packer,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from "docx";
import { PDFDocument } from "pdf-lib";
import type { BudgetSummary, DerivedContext, EvaluatedRoute, HydrationIdentity } from "@anchorpass/domain";
import {
  resolveConsulateDistrict,
  resolveVisaWindowPlaybook,
  type HotelOption,
} from "@anchorpass/playbooks";

export type ExportableDocKind =
  | "client_info_letter"
  | "daily_itinerary"
  | "advisor_funding"
  | "visa_checklist_pack"
  | "enrollment_leave"
  | "school_summary_sheet"
  | "foreign_carrier_oa";

export interface ExportableDocDescriptor {
  kind: ExportableDocKind;
  category: "visa" | "school_aux";
  badgeZh: string;
  titleZh: string;
  subtitleZh: string;
  filenameBase: string;
}

export interface DocumentExportInput {
  kind: ExportableDocKind;
  ctx: DerivedContext;
  fundingMode: "reimbursed" | "self";
  hotel: HotelOption;
  selectedRoute: EvaluatedRoute;
  allRoutes: EvaluatedRoute[];
  budget: BudgetSummary;
  identity: HydrationIdentity;
  isPartyMember: boolean;
  checkinDate: string;
  checkoutDate: string;
  nearestVisaCenterLabel?: string;
}

export type DocBlock =
  | { type: "heading"; text: string }
  | { type: "subheading"; text: string }
  | { type: "paragraph"; text: string; boldPrefix?: string; align?: "left" | "right" | "center" }
  | { type: "bullet"; text: string; boldPrefix?: string }
  | { type: "callout"; title: string; text: string }
  | { type: "table"; headers: string[]; rows: string[][] }
  | { type: "divider" };

export interface StructuredDocumentModel {
  docTitle: string;
  docSubtitle: string;
  filenameStem: string;
  footerNotice: string;
  blocks: DocBlock[];
}

export const VISA_DOCUMENT_CATALOG: ExportableDocDescriptor[] = [
  {
    kind: "client_info_letter",
    category: "visa",
    badgeZh: "英文正式信函",
    titleZh: "归国约束力与出访说明信（Client Information Letter）",
    subtitleZh: "标准英文签证说明信，清晰陈述论文录用、在读学籍、家庭绑定、资金来源与按期返程承诺",
    filenameBase: "Client-Information-Home-Ties-Letter",
  },
  {
    kind: "daily_itinerary",
    category: "visa",
    badgeZh: "英文日程表",
    titleZh: "英文逐日参会行程单（Conference Travel Itinerary）",
    subtitleZh: "自动对齐你选定的入住/退房日期、会议场馆、酒店地址与往返大交通方案",
    filenameBase: "Conference-Daily-Itinerary",
  },
  {
    kind: "advisor_funding",
    category: "visa",
    badgeZh: "英文资助证明",
    titleZh: "导师准假与经费资助信（Advisor Leave & Funding Letter）",
    subtitleZh: "写明师生指导关系、论文录用、批准假日期及费用承担方式，交导师审阅签字即可",
    filenameBase: "Advisor-Leave-Funding-Letter",
  },
  {
    kind: "visa_checklist_pack",
    category: "visa",
    badgeZh: "官方核对清单",
    titleZh: "目的国官方签证材料核对表（含表号与来源网址）",
    subtitleZh: "严格区分「官方必交项」与「本硕博补充参考项」，附领区中心与勾选栏，适合打印逐项核验",
    filenameBase: "Official-Visa-Checklist",
  },
];

export function getSchoolAuxDocCatalog(role: DerivedContext["role"]): ExportableDocDescriptor[] {
  const isFaculty = role === "postdoc_faculty";
  return [
    {
      kind: "enrollment_leave",
      category: "school_aux",
      badgeZh: "双语签证件",
      titleZh: isFaculty
        ? "中英文在职与因公出访准假证明（抬头纸排版稿）"
        : "中英文在读与准假证明（抬头纸排版稿）",
      subtitleZh: "优先使用本校自助机/教务/研院出具的带章证明；若学校无英文模板，可下载 Word 调整后交学院盖鲜章",
      filenameBase: isFaculty ? "中英文在职与准假证明" : "中英文在读与准假证明",
    },
    {
      kind: "school_summary_sheet",
      category: "school_aux",
      badgeZh: "系统填报辅助",
      titleZh: "出访信息与经费预算汇总表（辅助填写本校 OA 系统）",
      subtitleZh: "把会期、论文、酒店、航线和预算明细整理成标准 Word/PDF 表格，方便填报学校外事系统或交导师初审",
      filenameBase: "出访与经费预算汇总表",
    },
    {
      kind: "foreign_carrier_oa",
      category: "school_aux",
      badgeZh: "财务附件",
      titleZh: "选乘境外航空公司航班事前说明（财务/外事附件）",
      subtitleZh: "当因公出访拟选外航时自动代入同窗口国内航司比价差额，供院系与财务审批参考",
      filenameBase: "选乘境外航司事前说明",
    },
  ];
}

function roleStrings(role: DerivedContext["role"]) {
  if (role === "undergrad") {
    return {
      zh: "全日制本科生",
      en: "full-time undergraduate student",
      deptZh: "学院 / 教务处",
    };
  }
  if (role === "phd") {
    return {
      zh: "全日制博士研究生",
      en: "full-time Ph.D. candidate",
      deptZh: "学院 / 研究生院",
    };
  }
  if (role === "postdoc_faculty") {
    return {
      zh: "博士后 / 教研人员",
      en: "full-time postdoctoral researcher / faculty member",
      deptZh: "学院 / 人事处",
    };
  }
  return {
    zh: "全日制硕士研究生",
    en: "full-time master's graduate student",
    deptZh: "学院 / 研究生院",
  };
}

export function buildStructuredDocument(input: DocumentExportInput): StructuredDocumentModel {
  const {
    kind,
    ctx,
    fundingMode,
    hotel,
    selectedRoute,
    allRoutes,
    budget,
    identity,
    isPartyMember,
    checkinDate,
    checkoutDate,
    nearestVisaCenterLabel,
  } = input;

  const conf = ctx.conference;
  const hasRealSchool = ctx.policy.scopeLevel === "university" && ctx.policy.id !== "cn-mof-default";
  const campusLabel =
    ctx.activeCampus && (ctx.policy.campuses?.length ?? 0) > 1
      ? `${ctx.policy.universityNameZh}（${ctx.activeCampus.nameZh}）`
      : ctx.policy.universityNameZh;
  const schoolZh = hasRealSchool ? campusLabel : "（请填写所在学校全称）";
  const schoolShort = hasRealSchool ? ctx.policy.shortNameZh : "个人";
  const schoolEn = hasRealSchool
    ? `[Official English Name of ${ctx.policy.universityNameZh}]`
    : "[Official English Name of Your University]";

  const nameZh = identity.fullNameZh.trim() || "（请填写本人姓名）";
  const nameEn = identity.fullNameEn.trim() || "[Applicant Full Name as on Passport]";
  const paperId = identity.paperId.trim() || "[Paper ID]";
  const paperTitle = identity.paperTitle.trim() || "[Accepted Paper Title]";
  const advisor = identity.advisorName?.trim() || "[Advisor Name & Title]";
  const advisorZh = identity.advisorName?.trim() || "（请填写导师姓名）";
  const grant = identity.grantCode?.trim() || "（科研课题经费 / 学院专项 / 自费）";
  const roleInfo = roleStrings(ctx.role);
  const regUsd = ctx.eligibleStudentFare ? conf.registrationUsd.studentEarly : conf.registrationUsd.regularEarly;
  const capNativeLabel = `${ctx.cityStandard.currencySymbol}${ctx.cityStandard.lodging.toLocaleString("en-US")}/night`;
  const fundingEn =
    fundingMode === "self"
      ? "verified personal and family savings"
      : identity.grantCode?.trim()
        ? `university research grant (${identity.grantCode.trim()})`
        : "university / advisor research funding";
  const fundingZh = fundingMode === "self" ? "个人及家庭自费" : "学校/导师科研经费资助";
  const nightsCount = Math.max(1, budget.tripDays - 1);
  const todayIso = new Date().toISOString().slice(0, 10);

  if (kind === "client_info_letter") {
    return {
      docTitle: "LETTER OF EXPLANATION (CLIENT INFORMATION & HOME TIES)",
      docSubtitle: `${conf.fullName} (${conf.shortName}) · ${conf.cityEn} · ${checkinDate} to ${checkoutDate}`,
      filenameStem: `${conf.shortName}-Client-Information-Letter`,
      footerNotice:
        "Reference draft generated from your trip parameters. Verify all names, dates, passport details, and funding evidence before submission.",
      blocks: [
        { type: "paragraph", text: `Date: ${todayIso}`, align: "right" },
        { type: "paragraph", text: "To: The Visa Officer," },
        {
          type: "paragraph",
          text: `Subject: Short-Term Visitor Visa Application for Attending ${conf.shortName} (${conf.startDate} – ${conf.endDate}, ${conf.cityEn})`,
          boldPrefix: "",
        },
        {
          type: "paragraph",
          text: `Dear Sir/Madam, I am ${nameEn}, a ${roleInfo.en} at ${schoolEn}, China. I am applying for a short-term visitor visa solely to attend ${conf.fullName} (${conf.shortName}) at ${conf.venueName} in ${conf.cityEn} from ${conf.startDate} to ${conf.endDate}, and to present my peer-reviewed accepted paper (${paperId}: "${paperTitle}").`,
        },
        { type: "heading", text: "1. Purpose of Visit & Confirmed Conference Arrangements" },
        {
          type: "bullet",
          boldPrefix: "Academic Presentation: ",
          text: `My paper (${paperId}) has been officially accepted to ${conf.shortName}. Attached are the official conference invitation letter, acceptance notification, and paid registration receipt (USD $${regUsd}). I will not enter the local labor market or receive remuneration.`,
        },
        {
          type: "bullet",
          boldPrefix: "Travel Dates & Lodging: ",
          text: `I plan to depart from ${ctx.departCity.nameZh} on ${checkinDate}, stay at ${hotel.name} (${hotel.address}, refundable reservation attached), and depart ${conf.cityEn} on ${checkoutDate} returning directly to ${ctx.returnCity.nameZh}.`,
        },
        { type: "heading", text: "2. Financial Sufficiency" },
        {
          type: "paragraph",
          text: `All round-trip airfare, accommodation (~USD $${hotel.avgNightlyUsd}/night, within our institutional cap of ${capNativeLabel}), local transit, and daily expenses are fully covered by ${fundingEn}. Supporting bank statements and/or institutional funding confirmation are enclosed.`,
        },
        { type: "heading", text: "3. Strong Ties to China & Commitment to Return" },
        {
          type: "bullet",
          boldPrefix: "Ongoing Academic Responsibilities: ",
          text: `I am currently enrolled/employed full-time at ${schoolEn} with ongoing degree/research milestones, advisor supervision, and scheduled commitments immediately following the conference (enrollment & approved leave certificate enclosed).`,
        },
        {
          type: "bullet",
          boldPrefix: "Family & Social Ties: ",
          text: `My immediate family resides in China. I strictly intend to return to China on ${checkoutDate} upon conclusion of ${conf.shortName} and comply with all immigration conditions.`,
        },
        {
          type: "callout",
          title: "Before Uploading (请上传前核对)",
          text: "请将方括号 [ ] 中的学校官方英文全称、护照姓名拼音、论文号及导师信息替换为您的真实信息，并与官方邀请函、缴费收据、在读证明及流水按使领馆规定顺序合并提交。",
        },
        { type: "paragraph", text: "Thank you very much for your time and kind consideration." },
        { type: "paragraph", text: `Sincerely,\n${nameEn}\n${schoolEn}\nPassport No.: [Insert Passport No.] | Email: [Insert Academic Email]` },
      ],
    };
  }

  if (kind === "daily_itinerary") {
    const outGw = selectedRoute.outboundFeeder.gateway;
    const retGw = selectedRoute.returnFeeder.gateway;
    const destAirport =
      conf.airportIata && !conf.airportIata.startsWith("DST_") && conf.airportIata !== "INT"
        ? `${conf.cityEn} (${conf.airportIata})`
        : conf.cityEn;
    return {
      docTitle: "CONFERENCE TRAVEL & DAILY ITINERARY",
      docSubtitle: `${conf.fullName} (${conf.shortName}) · ${conf.cityEn}`,
      filenameStem: `${conf.shortName}-Daily-Itinerary`,
      footerNotice:
        "Ensure all check-in/check-out dates match your refundable hotel reservation and official invitation letter.",
      blocks: [
        {
          type: "table",
          headers: ["Field", "Details"],
          rows: [
            ["Applicant Name (Passport)", nameEn],
            ["Home Institution", schoolEn],
            ["Conference & Venue", `${conf.fullName} (${conf.shortName}) — ${conf.venueName}, ${conf.venueAddress}`],
            ["Accepted Paper", `${paperId}: ${paperTitle}`],
            ["Travel Window", `${checkinDate} to ${checkoutDate} (${nightsCount} nights)`],
            ["Accommodation", `${hotel.name} — ${hotel.address}${hotel.phone ? ` (Tel: ${hotel.phone})` : ""}`],
            ["Planned Flight Routing", `${ctx.departCity.nameZh} via ${outGw} -> ${destAirport} -> via ${retGw} -> ${ctx.returnCity.nameZh}`],
          ],
        },
        { type: "heading", text: "Day-by-Day Schedule" },
        {
          type: "table",
          headers: ["Dates", "Location", "Planned Activity"],
          rows: [
            [
              checkinDate,
              `${ctx.departCity.nameZh} → ${conf.cityEn}`,
              `Depart China via ${outGw} (${selectedRoute.route.shortTitleZh}). Arrive at ${destAirport}, take ${conf.localTransit.expressName} to downtown, and check in at ${hotel.name}.`,
            ],
            [
              conf.startDate,
              `${conf.venueName}`,
              `Conference badge pickup, attend opening tutorials, workshops, and keynote sessions of ${conf.shortName}.`,
            ],
            [
              `${conf.startDate} – ${conf.endDate}`,
              `${conf.venueName}`,
              `Attend main technical sessions, oral/poster presentations, and present accepted paper ${paperId}. Stay nightly at ${hotel.name} (~${hotel.walkMinutes} min walk to venue).`,
            ],
            [
              checkoutDate,
              `${conf.cityEn} → ${ctx.returnCity.nameZh}`,
              `Check out from ${hotel.name}, depart from ${destAirport} via ${retGw} back to ${ctx.returnCity.nameZh} to resume full-time academic study/research.`,
            ],
          ],
        },
        {
          type: "callout",
          title: "Visa Consistency Check",
          text: "请核对本行程单的入住/退房日期与可免费取消酒店确认单、机票行程计划以及会议官方邀请函保持首尾一致。",
        },
      ],
    };
  }

  if (kind === "advisor_funding") {
    return {
      docTitle: "ENROLLMENT, LEAVE PERMISSION & FINANCIAL SUPPORT LETTER",
      docSubtitle: `[Print on Official University / Department Letterhead]`,
      filenameStem: `${conf.shortName}-Advisor-Funding-Letter`,
      footerNotice:
        "Print on institutional letterhead if possible, review every figure, and have your advisor sign with official academic title and institutional email.",
      blocks: [
        { type: "paragraph", text: `Date: ${todayIso}`, align: "right" },
        { type: "paragraph", text: "To Whom It May Concern / Visa Officer," },
        {
          type: "paragraph",
          text: `I am writing to confirm that ${nameEn} (Passport No.: [Insert Passport No.]) is a ${roleInfo.en} conducting research under my direct supervision at ${schoolEn}, China.`,
        },
        {
          type: "paragraph",
          text: `${nameEn}'s research paper (${paperId}: "${paperTitle}") has been formally accepted for presentation at ${conf.fullName} (${conf.shortName}), which will be held at ${conf.venueName} in ${conf.cityEn} from ${conf.startDate} to ${conf.endDate}.`,
        },
        { type: "heading", text: "Approved Academic Leave & Funding Coverage" },
        {
          type: "table",
          headers: ["Item", "Confirmed Arrangement"],
          rows: [
            ["Approved Leave Window", `${checkinDate} to ${checkoutDate}`],
            ["Registration Fee", `USD $${regUsd} (${ctx.eligibleStudentFare ? "Student Early Rate" : "Regular Rate"})`],
            ["Lodging Plan", `${hotel.name} (~USD $${hotel.avgNightlyUsd}/night; institutional city cap: ${capNativeLabel})`],
            ["Funding Source", `${fundingEn} (Estimated total ~CNY ¥${budget.grandTotalCny.toLocaleString("en-US")})`],
            ["Return Obligation", `Expected to return to China on ${checkoutDate} to continue full-time degree/research duties.`],
          ],
        },
        {
          type: "paragraph",
          text: `I fully support ${nameEn}'s participation in ${conf.shortName}. Should you require any further verification regarding their academic status or financial coverage, please feel free to contact me via my official institutional email below.`,
        },
        {
          type: "paragraph",
          text: `Sincerely,\n\nSignature: ____________________________\n${advisor}\n${schoolEn}\nOfficial Email: [advisor@university.edu.cn] | Office Phone: [+86-...]`,
        },
      ],
    };
  }

  if (kind === "visa_checklist_pack") {
    const consulate = resolveConsulateDistrict(conf.countryCode, ctx.effectiveProvinceZh);
    const visaPb = resolveVisaWindowPlaybook(conf, consulate.districtNameZh);
    const mandatory = visaPb.hardcoreDocs.filter((d) => d.tier === "official_mandatory");
    const recommended = visaPb.hardcoreDocs.filter((d) => d.tier === "recommended_support");

    return {
      docTitle: `${conf.shortName}（${ctx.cityStandard.countryNameZh}）官方签证材料核对清单`,
      docSubtitle: `依据 ${visaPb.officialChecklistSourceZh} 整理 · 生成日期 ${todayIso}`,
      filenameStem: `${conf.shortName}-${ctx.cityStandard.countryNameZh}官方签证材料清单`,
      footerNotice: `最终提交要求请以目的国官方门户实时清单为准：${visaPb.officialChecklistUrl}`,
      blocks: [
        {
          type: "table",
          headers: ["核对维度", "当前匹配参数"],
          rows: [
            ["参会人 / 所在学校", `${nameZh}（${nameEn}） · ${schoolZh}`],
            ["目标会议与会期", `${conf.shortName} · ${conf.cityZh}（正式会期 ${conf.startDate} – ${conf.endDate}）`],
            ["拟行程日期", `${checkinDate} 至 ${checkoutDate}（${nightsCount} 晚）`],
            ["所属领区 / 办理路径", `${consulate.districtNameZh}${nearestVisaCenterLabel ? ` · 最近推荐：${nearestVisaCenterLabel}` : ""}`],
            ["审理节奏参考", visaPb.cycleSummaryZh],
            ["官方门户网址", visaPb.officialPortalUrl],
          ],
        },
        {
          type: "callout",
          title: "官方核心规则提示",
          text: `${visaPb.fileRuleZh} ${visaPb.deadlineHintZh}`,
        },
        { type: "heading", text: `一、官方必交材料清单（共 ${mandatory.length} 项）` },
        {
          type: "table",
          headers: ["勾选", "材料名称 / 表号", "官方要求与准备要点", "权威来源"],
          rows: mandatory.map((d) => [
            "☐",
            d.officialCode ? `${d.titleZh}\n[${d.officialCode}]` : d.titleZh,
            d.cautionZh ? `${d.detailZh}\n注意：${d.cautionZh}` : d.detailZh,
            d.sourceRefZh,
          ]),
        },
        ...(recommended.length > 0
          ? [
              { type: "heading" as const, text: `二、针对本硕博 / 高校学术参会的补充参考件（共 ${recommended.length} 项）` },
              {
                type: "table" as const,
                headers: ["勾选", "补充材料", "适用原因与准备要点", "依据"],
                rows: recommended.map((d) => [
                  "☐",
                  d.officialCode ? `${d.titleZh}\n[${d.officialCode}]` : d.titleZh,
                  d.cautionZh ? `${d.detailZh}\n提示：${d.cautionZh}` : d.detailZh,
                  d.sourceRefZh,
                ]),
              },
            ]
          : []),
        { type: "heading", text: "三、递签关键节点倒推" },
        ...visaPb.timelineNodes.map((n) => ({
          type: "bullet" as const,
          boldPrefix: `${n.stepLabel}（${n.badgeText}）：`,
          text: `${n.bodyZh}${n.highlightsZh.length > 0 ? ` 要点：${n.highlightsZh.join("；")}。` : ""}`,
        })),
      ],
    };
  }

  if (kind === "enrollment_leave") {
    const isFaculty = ctx.role === "postdoc_faculty";
    return {
      docTitle: isFaculty ? "在职及因公出访准假证明（中英文）" : "在读及准假证明（中英文）",
      docSubtitle: `${schoolZh} · 优先使用本校自助机/教务/研院带章原表，无英文模板时可用本稿交学院盖鲜章`,
      filenameStem: `${schoolShort}-${isFaculty ? "中英文在职与准假证明" : "中英文在读与准假证明"}`,
      footerNotice: "提交签证前请核对护照号、学号/工号并加盖所在学院或学校主管部门鲜章。",
      blocks: [
        { type: "heading", text: isFaculty ? "在职及因公出访准假证明" : "在读及准假证明" },
        {
          type: "paragraph",
          text: `兹证明 ${nameZh}（护照号：________________，${isFaculty ? "工号" : "学号"}：________________）系我校${roleInfo.zh}。现因本人学术论文（${paperId}）被国际学术会议 ${conf.shortName} 录用，学校同意其于 ${checkinDate} 至 ${checkoutDate} 赴${conf.cityZh}参加学术会议并进行论文交流。`,
        },
        {
          type: "paragraph",
          text: `会议结束后，其将按期返回中国并继续在我校${isFaculty ? "履职从事教学科研工作，我校为其保留职位与待遇" : "完成全日制学业，我校为其保留学籍"}。相关差旅及参会费用由${fundingZh}承担。特此证明。`,
        },
        { type: "paragraph", text: `${schoolZh}（${roleInfo.deptZh}盖章）\n日期：____年__月__日`, align: "right" },
        { type: "divider" },
        {
          type: "heading",
          text: isFaculty ? "CERTIFICATE OF EMPLOYMENT & ACADEMIC LEAVE" : "CERTIFICATE OF ENROLLMENT & LEAVE PERMISSION",
        },
        { type: "paragraph", text: "To Whom It May Concern," },
        {
          type: "paragraph",
          text: `This is to certify that ${nameEn} (Passport No.: ________________, ${isFaculty ? "Staff/Postdoc ID" : "Student ID"}: ________________) is a ${roleInfo.en} at ${schoolEn}, China.`,
        },
        {
          type: "paragraph",
          text: `Their research paper (${paperId}: "${paperTitle}") has been officially accepted to ${conf.fullName} (${conf.shortName}), held in ${conf.cityEn} from ${conf.startDate} to ${conf.endDate}. Our institution has approved their academic leave from ${checkinDate} to ${checkoutDate} to attend and present at the conference. All related expenses are covered by ${fundingEn}.`,
        },
        {
          type: "paragraph",
          text: `Upon conclusion of the conference, they will return immediately to China to resume their full-time academic ${isFaculty ? "appointment, and their position is fully maintained" : "degree program, and their enrollment status is fully maintained"} during this period.`,
        },
        {
          type: "paragraph",
          text: `Authorized Signature & Official Stamp\n${schoolEn}\nDate: ____ / ____ / ________`,
          align: "right",
        },
      ],
    };
  }

  if (kind === "foreign_carrier_oa") {
    const domesticBench = allRoutes.find((r) => r.route.carrierType === "domestic") ?? selectedRoute;
    const diffCny = domesticBench.doorToDoorCostCny - selectedRoute.doorToDoorCostCny;
    const diffText =
      diffCny > 0
        ? `综合门到门费用较同窗口国内航司代表方案节省约 ¥${diffCny.toLocaleString("en-US")}`
        : `中转次数仅为 ${selectedRoute.route.stops} 次，航程衔接更合理`;

    return {
      docTitle: `关于赴${conf.cityZh}参加 ${conf.shortName} 拟选乘境外航司航班的事前说明`,
      docSubtitle: `${schoolZh} · 财务处/国际处因公出访审批辅助附件`,
      filenameStem: `${schoolShort}-${conf.shortName}-选乘境外航司事前说明`,
      footerNotice: "请以本校财务处/国际处最新非国内航空公司审批表原件为准，本说明可作为附件或正文填报参考。",
      blocks: [
        { type: "paragraph", text: `${schoolZh}国际交流与财务主管部门：` },
        {
          type: "paragraph",
          text: `本人 ${nameZh}（${roleInfo.zh}）拟于 ${checkinDate} 至 ${checkoutDate} 赴${conf.cityZh}参加 ${conf.fullName}（${conf.shortName}）国际学术会议宣讲已录用论文（${paperId}）。现就拟选乘境外航空公司航班情况说明如下：`,
        },
        {
          type: "table",
          headers: ["对比维度", "同窗口国内航司参考方案", "拟选境外航司方案"],
          rows: [
            ["方案名称", domesticBench.route.shortTitleZh, selectedRoute.route.shortTitleZh],
            ["中转次数", `${domesticBench.route.stops} 次中转`, `${selectedRoute.route.stops} 次中转`],
            ["门到门参考总价", `约 ¥${domesticBench.doorToDoorCostCny.toLocaleString("en-US")}`, `约 ¥${selectedRoute.doorToDoorCostCny.toLocaleString("en-US")}`],
            ["选择理由", "基准比价参考", diffText],
          ],
        },
        {
          type: "paragraph",
          text: "本人承诺所填票价对比信息真实，购票后将保留同日比价截图与正式电子客票行程单用于财务核销。恳请审批。",
        },
        {
          type: "paragraph",
          text: `申请人签字：${nameZh}        导师签字：${advisorZh}\n日期：____年__月__日`,
          align: "right",
        },
      ],
    };
  }

  // school_summary_sheet
  return {
    docTitle: `${hasRealSchool ? schoolZh : "高校师生"}赴外参加国际学术会议信息与预算汇总表`,
    docSubtitle: "用于辅助填报本校外事/研院线上审批系统或交导师初审（正式提交以本校官方表格或 OA 系统为准）",
    filenameStem: `${schoolShort}-${conf.shortName}-出访信息与预算汇总表`,
    footerNotice: "如本校国际处/研究生院已提供官方审批表或线上系统，请优先下载上方本校官方表格或直接登录校内系统填报。",
    blocks: [
      {
        type: "table",
        headers: ["项目", "填报内容（自动汇总）"],
        rows: [
          ["申请人姓名 / 拼音", `${nameZh} / ${nameEn}`],
          ["所属高校与身份", `${schoolZh} · ${roleInfo.zh}`],
          ["导师 / 课题经费", `${advisorZh} · ${fundingZh}（${grant}）`],
          ["政治面貌备忘", isPartyMember ? "中共党员（短期参会出发前须向所在党支部报备请假）" : "按实填写"],
          ["目标学术会议", `${conf.fullName}（${conf.shortName}）`],
          ["举办地点与场馆", `${conf.cityZh}（${conf.cityEn}）· ${conf.venueName}`],
          ["出访起止与正式会期", `拟出访 ${checkinDate} 至 ${checkoutDate}（${nightsCount} 晚）；正式会期 ${conf.startDate} – ${conf.endDate}`],
          ["录用论文信息", `${paperId} — ${paperTitle}`],
          ["拟选免费取消酒店", `${hotel.name}（${hotel.address}）`],
          ["拟选往返路线", `${ctx.departCity.nameZh} → ${selectedRoute.route.shortTitleZh} → ${ctx.returnCity.nameZh}`],
        ],
      },
      { type: "heading", text: "费用预算明细（人民币折算参考）" },
      {
        type: "table",
        headers: ["费用项", "预算估算 (CNY)", "核算口径说明"],
        rows: [
          ["会议注册费", `¥${budget.registrationCny.toLocaleString("en-US")}`, ctx.eligibleStudentFare ? `学生早鸟参考 $${conf.registrationUsd.studentEarly}` : `常规注册参考 $${conf.registrationUsd.regularEarly}`],
          ["往返大交通", `¥${budget.transportCny.toLocaleString("en-US")}`, `${ctx.departCity.nameZh} ↔ ${conf.cityZh} 门到门估算`],
          ["住宿费", `¥${budget.hotelCny.toLocaleString("en-US")}`, `${nightsCount} 晚，折合 ¥${budget.hotelNightlyCny}/晚（法定城市上限参考 ¥${budget.hotelCapCnyPerNight}/晚）`],
          ["签证、保险与市内交通", `¥${budget.miscCny.toLocaleString("en-US")}`, "含官方签证费（如未办好）、可退医疗险与机场线"],
          ["当地餐饮与日常补贴", `¥${budget.allowanceCny.toLocaleString("en-US")}`, `参照财行〔2013〕516 号 / 财行〔2017〕434 号及自定口径`],
          ["预计总计", `¥${budget.grandTotalCny.toLocaleString("en-US")}`, "最终报销以实际正规发票、水单及学校财务处核定为准"],
        ],
      },
      {
        type: "callout",
        title: "随附提交材料提示",
        text: "校内审批通常需随附：① 会议官方邀请函（及中文翻译件）；② 论文录用通知邮件；③ 会议官方日程；④ 经费来源说明。正式表格请优先使用本校国际处/研究生院官网最新原表。",
      },
    ],
  };
}

function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/* =====================================================================
   1. Genuine OOXML Word (.docx) Export using `docx`
   ===================================================================== */
export async function generateGenuineDocxBlob(model: StructuredDocumentModel): Promise<Blob> {
  const children: Array<Paragraph | Table> = [];

  children.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 120 },
      children: [
        new TextRun({
          text: model.docTitle,
          bold: true,
          size: 30,
          color: "111827",
          font: { name: "Microsoft YaHei", eastAsia: "Microsoft YaHei" },
        }),
      ],
    })
  );

  children.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 240 },
      children: [
        new TextRun({
          text: model.docSubtitle,
          size: 19,
          color: "4B5563",
          font: { name: "Microsoft YaHei", eastAsia: "Microsoft YaHei" },
        }),
      ],
    })
  );

  for (const b of model.blocks) {
    if (b.type === "heading") {
      children.push(
        new Paragraph({
          heading: HeadingLevel.HEADING_2,
          spacing: { before: 220, after: 100 },
          children: [
            new TextRun({
              text: b.text,
              bold: true,
              size: 24,
              color: "0F172A",
              font: { name: "Microsoft YaHei", eastAsia: "Microsoft YaHei" },
            }),
          ],
        })
      );
    } else if (b.type === "subheading") {
      children.push(
        new Paragraph({
          spacing: { before: 140, after: 60 },
          children: [
            new TextRun({
              text: b.text,
              bold: true,
              size: 21,
              color: "1E293B",
              font: { name: "Microsoft YaHei", eastAsia: "Microsoft YaHei" },
            }),
          ],
        })
      );
    } else if (b.type === "paragraph") {
      const lines = b.text.split("\n");
      const runs: TextRun[] = [];
      if (b.boldPrefix) {
        runs.push(
          new TextRun({
            text: b.boldPrefix,
            bold: true,
            size: 21,
            color: "111827",
            font: { name: "Microsoft YaHei", eastAsia: "Microsoft YaHei" },
          })
        );
      }
      lines.forEach((line, idx) => {
        runs.push(
          new TextRun({
            text: line,
            break: idx > 0 ? 1 : undefined,
            size: 21,
            color: "1F2937",
            font: { name: "Microsoft YaHei", eastAsia: "Microsoft YaHei" },
          })
        );
      });
      children.push(
        new Paragraph({
          alignment:
            b.align === "right"
              ? AlignmentType.RIGHT
              : b.align === "center"
                ? AlignmentType.CENTER
                : AlignmentType.LEFT,
          spacing: { after: 120, line: 340 },
          children: runs,
        })
      );
    } else if (b.type === "bullet") {
      const runs: TextRun[] = [
        new TextRun({
          text: "• ",
          bold: true,
          size: 21,
          color: "0078F2",
          font: { name: "Microsoft YaHei", eastAsia: "Microsoft YaHei" },
        }),
      ];
      if (b.boldPrefix) {
        runs.push(
          new TextRun({
            text: b.boldPrefix,
            bold: true,
            size: 21,
            color: "111827",
            font: { name: "Microsoft YaHei", eastAsia: "Microsoft YaHei" },
          })
        );
      }
      runs.push(
        new TextRun({
          text: b.text,
          size: 21,
          color: "1F2937",
          font: { name: "Microsoft YaHei", eastAsia: "Microsoft YaHei" },
        })
      );
      children.push(
        new Paragraph({
          indent: { left: 260 },
          spacing: { after: 90, line: 320 },
          children: runs,
        })
      );
    } else if (b.type === "callout") {
      children.push(
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          rows: [
            new TableRow({
              children: [
                new TableCell({
                  shading: { type: ShadingType.CLEAR, fill: "F1F5F9" },
                  margins: { top: 120, bottom: 120, left: 180, right: 180 },
                  borders: {
                    top: { style: BorderStyle.SINGLE, size: 4, color: "CBD5E1" },
                    bottom: { style: BorderStyle.SINGLE, size: 4, color: "CBD5E1" },
                    right: { style: BorderStyle.SINGLE, size: 4, color: "CBD5E1" },
                    left: { style: BorderStyle.SINGLE, size: 18, color: "0078F2" },
                  },
                  children: [
                    new Paragraph({
                      spacing: { after: 60 },
                      children: [
                        new TextRun({
                          text: b.title,
                          bold: true,
                          size: 20,
                          color: "0F172A",
                          font: { name: "Microsoft YaHei", eastAsia: "Microsoft YaHei" },
                        }),
                      ],
                    }),
                    new Paragraph({
                      spacing: { line: 300 },
                      children: [
                        new TextRun({
                          text: b.text,
                          size: 19,
                          color: "334155",
                          font: { name: "Microsoft YaHei", eastAsia: "Microsoft YaHei" },
                        }),
                      ],
                    }),
                  ],
                }),
              ],
            }),
          ],
        })
      );
      children.push(new Paragraph({ spacing: { after: 100 } }));
    } else if (b.type === "divider") {
      children.push(
        new Paragraph({
          border: { bottom: { style: BorderStyle.DASHED, size: 6, color: "94A3B8" } },
          spacing: { before: 160, after: 180 },
        })
      );
    } else if (b.type === "table") {
      const colCount = b.headers.length;
      const cellBorders = {
        top: { style: BorderStyle.SINGLE, size: 4, color: "CBD5E1" },
        bottom: { style: BorderStyle.SINGLE, size: 4, color: "CBD5E1" },
        left: { style: BorderStyle.SINGLE, size: 4, color: "CBD5E1" },
        right: { style: BorderStyle.SINGLE, size: 4, color: "CBD5E1" },
      };
      const headerRow = new TableRow({
        tableHeader: true,
        children: b.headers.map(
          (h) =>
            new TableCell({
              shading: { type: ShadingType.CLEAR, fill: "EFF6FF" },
              borders: cellBorders,
              margins: { top: 90, bottom: 90, left: 120, right: 120 },
              width: { size: Math.floor(100 / colCount), type: WidthType.PERCENTAGE },
              children: [
                new Paragraph({
                  children: [
                    new TextRun({
                      text: h,
                      bold: true,
                      size: 19,
                      color: "0F172A",
                      font: { name: "Microsoft YaHei", eastAsia: "Microsoft YaHei" },
                    }),
                  ],
                }),
              ],
            })
        ),
      });

      const bodyRows = b.rows.map(
        (row) =>
          new TableRow({
            children: row.map((cellText, ci) => {
              const lines = cellText.split("\n");
              return new TableCell({
                borders: cellBorders,
                margins: { top: 80, bottom: 80, left: 120, right: 120 },
                children: [
                  new Paragraph({
                    spacing: { line: 290 },
                    children: lines.map(
                      (ln, li) =>
                        new TextRun({
                          text: ln,
                          bold: ci === 0 && colCount === 2,
                          break: li > 0 ? 1 : undefined,
                          size: 19,
                          color: "1F2937",
                          font: { name: "Microsoft YaHei", eastAsia: "Microsoft YaHei" },
                        })
                    ),
                  }),
                ],
              });
            }),
          })
      );

      children.push(
        new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          rows: [headerRow, ...bodyRows],
        })
      );
      children.push(new Paragraph({ spacing: { after: 120 } }));
    }
  }

  children.push(
    new Paragraph({
      spacing: { before: 220 },
      border: { top: { style: BorderStyle.SINGLE, size: 4, color: "E2E8F0" } },
      children: [
        new TextRun({
          text: model.footerNotice,
          size: 17,
          color: "64748B",
          font: { name: "Microsoft YaHei", eastAsia: "Microsoft YaHei" },
        }),
      ],
    })
  );

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            size: { width: 11906, height: 16838 }, // A4
            margin: { top: 1134, bottom: 1134, left: 1134, right: 1134 }, // 20mm
          },
        },
        children,
      },
    ],
  });

  return Packer.toBlob(doc);
}

/* =====================================================================
   2. Genuine Multi-Page A4 PDF (.pdf) Export using High-DPI Canvas + pdf-lib
   (100% crisp Chinese & English fonts with ZERO tofu boxes on all OSes!)
   ===================================================================== */
function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const result: string[] = [];
  for (const para of text.split("\n")) {
    if (!para) {
      result.push("");
      continue;
    }
    let line = "";
    for (let i = 0; i < para.length; i++) {
      const ch = para[i]!;
      const test = line + ch;
      if (ctx.measureText(test).width > maxWidth && line.length > 0) {
        // Avoid breaking mid-ASCII word when possible
        if (/[A-Za-z0-9]/.test(ch)) {
          const lastSpace = line.lastIndexOf(" ");
          if (lastSpace > Math.floor(line.length * 0.45)) {
            result.push(line.slice(0, lastSpace));
            line = line.slice(lastSpace + 1) + ch;
            continue;
          }
        }
        result.push(line);
        line = ch;
      } else {
        line = test;
      }
    }
    if (line) result.push(line);
  }
  return result;
}

export async function generateGenuinePdfBlob(model: StructuredDocumentModel): Promise<Blob> {
  const PAGE_W = 1240; // A4 @ 150 DPI
  const PAGE_H = 1754;
  const MARGIN_X = 92;
  const MARGIN_TOP = 92;
  const MARGIN_BOTTOM = 96;
  const CONTENT_W = PAGE_W - MARGIN_X * 2;
  const FONT_FAMILY = '"PingFang SC", "Microsoft YaHei", "Noto Sans SC", "Segoe UI", sans-serif';

  const pages: HTMLCanvasElement[] = [];
  let canvas!: HTMLCanvasElement;
  let c!: CanvasRenderingContext2D;
  let y = MARGIN_TOP;

  const newPage = () => {
    canvas = document.createElement("canvas");
    canvas.width = PAGE_W;
    canvas.height = PAGE_H;
    const ctx2d = canvas.getContext("2d");
    if (!ctx2d) throw new Error("Canvas 2D unavailable");
    c = ctx2d;
    c.fillStyle = "#ffffff";
    c.fillRect(0, 0, PAGE_W, PAGE_H);
    c.textBaseline = "top";
    pages.push(canvas);
    y = MARGIN_TOP;
  };

  const ensureSpace = (needed: number) => {
    if (y + needed > PAGE_H - MARGIN_BOTTOM) {
      newPage();
    }
  };

  newPage();

  // Title
  c.font = `700 32px ${FONT_FAMILY}`;
  c.fillStyle = "#0f172a";
  const titleLines = wrapText(c, model.docTitle, CONTENT_W);
  for (const ln of titleLines) {
    const w = c.measureText(ln).width;
    c.fillText(ln, MARGIN_X + Math.max(0, (CONTENT_W - w) / 2), y);
    y += 42;
  }
  y += 4;

  // Subtitle
  c.font = `400 18px ${FONT_FAMILY}`;
  c.fillStyle = "#475569";
  const subLines = wrapText(c, model.docSubtitle, CONTENT_W);
  for (const ln of subLines) {
    const w = c.measureText(ln).width;
    c.fillText(ln, MARGIN_X + Math.max(0, (CONTENT_W - w) / 2), y);
    y += 26;
  }
  y += 14;
  c.strokeStyle = "#cbd5e1";
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(MARGIN_X, y);
  c.lineTo(PAGE_W - MARGIN_X, y);
  c.stroke();
  y += 24;

  for (const b of model.blocks) {
    if (b.type === "heading") {
      ensureSpace(56);
      y += 10;
      c.font = `700 24px ${FONT_FAMILY}`;
      c.fillStyle = "#0f172a";
      for (const ln of wrapText(c, b.text, CONTENT_W)) {
        c.fillText(ln, MARGIN_X, y);
        y += 34;
      }
      y += 4;
    } else if (b.type === "subheading") {
      ensureSpace(40);
      c.font = `700 20px ${FONT_FAMILY}`;
      c.fillStyle = "#1e293b";
      for (const ln of wrapText(c, b.text, CONTENT_W)) {
        c.fillText(ln, MARGIN_X, y);
        y += 28;
      }
    } else if (b.type === "divider") {
      ensureSpace(32);
      y += 12;
      c.save();
      c.setLineDash([8, 6]);
      c.strokeStyle = "#94a3b8";
      c.lineWidth = 1.5;
      c.beginPath();
      c.moveTo(MARGIN_X, y);
      c.lineTo(PAGE_W - MARGIN_X, y);
      c.stroke();
      c.restore();
      y += 22;
    } else if (b.type === "paragraph") {
      c.font = `400 20px ${FONT_FAMILY}`;
      c.fillStyle = "#1f2937";
      const full = `${b.boldPrefix ?? ""}${b.text}`;
      const lines = wrapText(c, full, CONTENT_W);
      ensureSpace(lines.length * 30 + 12);
      for (const ln of lines) {
        let drawX = MARGIN_X;
        if (b.align === "right") {
          drawX = PAGE_W - MARGIN_X - c.measureText(ln).width;
        } else if (b.align === "center") {
          drawX = MARGIN_X + Math.max(0, (CONTENT_W - c.measureText(ln).width) / 2);
        }
        c.fillText(ln, drawX, y);
        y += 30;
      }
      y += 10;
    } else if (b.type === "bullet") {
      c.font = `400 19.5px ${FONT_FAMILY}`;
      const full = `${b.boldPrefix ?? ""}${b.text}`;
      const lines = wrapText(c, full, CONTENT_W - 28);
      ensureSpace(lines.length * 29 + 10);
      c.fillStyle = "#0078f2";
      c.fillText("•", MARGIN_X + 4, y);
      c.fillStyle = "#1f2937";
      for (const ln of lines) {
        c.fillText(ln, MARGIN_X + 28, y);
        y += 29;
      }
      y += 6;
    } else if (b.type === "callout") {
      c.font = `400 18.5px ${FONT_FAMILY}`;
      const bodyLines = wrapText(c, b.text, CONTENT_W - 44);
      const boxH = 44 + bodyLines.length * 26 + 18;
      ensureSpace(boxH + 14);
      c.fillStyle = "#f1f5f9";
      c.fillRect(MARGIN_X, y, CONTENT_W, boxH);
      c.fillStyle = "#0078f2";
      c.fillRect(MARGIN_X, y, 6, boxH);
      c.font = `700 19px ${FONT_FAMILY}`;
      c.fillStyle = "#0f172a";
      c.fillText(b.title, MARGIN_X + 22, y + 14);
      c.font = `400 18.5px ${FONT_FAMILY}`;
      c.fillStyle = "#334155";
      let cy = y + 44;
      for (const ln of bodyLines) {
        c.fillText(ln, MARGIN_X + 22, cy);
        cy += 26;
      }
      y += boxH + 16;
    } else if (b.type === "table") {
      const cols = b.headers.length;
      const colWidths =
        cols === 2
          ? [Math.round(CONTENT_W * 0.28), CONTENT_W - Math.round(CONTENT_W * 0.28)]
          : cols === 4 && b.headers[0] === "勾选"
            ? [62, Math.round(CONTENT_W * 0.24), Math.round(CONTENT_W * 0.48), CONTENT_W - 62 - Math.round(CONTENT_W * 0.72)]
            : Array.from({ length: cols }, () => Math.floor(CONTENT_W / cols));

      const drawRow = (cells: string[], isHeader: boolean) => {
        c.font = `${isHeader ? "700" : "400"} 18px ${FONT_FAMILY}`;
        const wrapped = cells.map((cell, ci) =>
          wrapText(c, cell, Math.max(40, (colWidths[ci] ?? 200) - 22))
        );
        const maxLines = Math.max(1, ...wrapped.map((w) => w.length));
        const rowH = maxLines * 25 + 20;
        ensureSpace(rowH + 4);
        let x = MARGIN_X;
        for (let ci = 0; ci < cols; ci++) {
          const cw = colWidths[ci] ?? 200;
          if (isHeader) {
            c.fillStyle = "#eff6ff";
            c.fillRect(x, y, cw, rowH);
          }
          c.strokeStyle = "#cbd5e1";
          c.lineWidth = 1.2;
          c.strokeRect(x, y, cw, rowH);
          c.fillStyle = isHeader ? "#0f172a" : "#1f2937";
          c.font = `${isHeader || (ci === 0 && cols === 2) ? "700" : "400"} 18px ${FONT_FAMILY}`;
          let ty = y + 10;
          for (const ln of wrapped[ci] ?? []) {
            c.fillText(ln, x + 11, ty);
            ty += 25;
          }
          x += cw;
        }
        y += rowH;
      };

      drawRow(b.headers, true);
      for (const r of b.rows) {
        drawRow(r, false);
      }
      y += 16;
    }
  }

  // Draw page footer on every page
  pages.forEach((pg, idx) => {
    const pctx = pg.getContext("2d")!;
    const fy = PAGE_H - 64;
    pctx.strokeStyle = "#e2e8f0";
    pctx.lineWidth = 1.2;
    pctx.beginPath();
    pctx.moveTo(MARGIN_X, fy - 12);
    pctx.lineTo(PAGE_W - MARGIN_X, fy - 12);
    pctx.stroke();

    pctx.font = `400 15px ${FONT_FAMILY}`;
    pctx.fillStyle = "#64748b";
    const notice = model.footerNotice.length > 96 ? `${model.footerNotice.slice(0, 96)}…` : model.footerNotice;
    pctx.fillText(notice, MARGIN_X, fy);
    const pageNum = `${idx + 1} / ${pages.length}`;
    pctx.fillText(pageNum, PAGE_W - MARGIN_X - pctx.measureText(pageNum).width, fy);
  });

  const pdfDoc = await PDFDocument.create();
  pdfDoc.setTitle(model.docTitle);
  pdfDoc.setCreator("HuiXing Academic Travel (huixing.zalize.com)");

  for (const pg of pages) {
    const dataUrl = pg.toDataURL("image/jpeg", 0.92);
    const base64 = dataUrl.split(",")[1]!;
    const bin = atob(base64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const jpg = await pdfDoc.embedJpg(bytes);
    const page = pdfDoc.addPage([595.28, 841.89]); // Standard A4 in PDF points
    page.drawImage(jpg, { x: 0, y: 0, width: 595.28, height: 841.89 });
  }

  const pdfBytes = await pdfDoc.save();
  return new Blob([pdfBytes as unknown as BlobPart], { type: "application/pdf" });
}

export async function downloadDocumentAsWord(input: DocumentExportInput): Promise<void> {
  const model = buildStructuredDocument(input);
  const blob = await generateGenuineDocxBlob(model);
  triggerBlobDownload(blob, `${model.filenameStem}.docx`);
}

export async function downloadDocumentAsPdf(input: DocumentExportInput): Promise<void> {
  const model = buildStructuredDocument(input);
  const blob = await generateGenuinePdfBlob(model);
  triggerBlobDownload(blob, `${model.filenameStem}.pdf`);
}
