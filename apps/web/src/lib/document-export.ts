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
  AGENCY_COPYABLE_WECHAT_PROMPT,
  AGENCY_FIVE_RED_LINES,
  CANADA_FOUR_CODES_TABLE,
  CANADA_POST_SUBMISSION_CHECKLIST,
  resolveConsulateDistrict,
  resolveVisaWindowPlaybook,
  type HotelOption,
} from "@anchorpass/playbooks";

export type ExportableDocKind =
  | "client_info_letter"
  | "daily_itinerary"
  | "advisor_funding"
  | "visa_checklist_pack"
  | "parent_sponsorship"
  | "funds_chain_explanation"
  | "internship_employment_cert"
  | "agency_redlines_brief"
  | "enrollment_leave"
  | "school_summary_sheet"
  | "foreign_carrier_oa";

export interface ExportableDocDescriptor {
  kind: ExportableDocKind;
  category: "visa" | "school_aux";
  /** 区分「核心必用」与「学生/资助/中介专项」模板，方便页面分组呈现 */
  group?: "core" | "advanced";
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
    group: "core",
    badgeZh: "英文正式信函",
    titleZh: "归国约束力与出访说明信（Client Information Letter）",
    subtitleZh: "含 Special Event Code、多源资金分层不重复计算声明、全日制学生无社保个税说明与 Proposed 未出票口径",
    filenameBase: "Client-Information-Home-Ties-Letter",
  },
  {
    kind: "daily_itinerary",
    category: "visa",
    group: "core",
    badgeZh: "英文日程与预算",
    titleZh: "英文拟定行程与预算表（Proposed Travel Itinerary & Budget）",
    subtitleZh: "明确区分出发/入境/离境日期与预订状态（Paid / Free Cancel / Planned Unbooked），杜绝未买机票写成 Confirmed",
    filenameBase: "Proposed-Conference-Itinerary-Budget",
  },
  {
    kind: "advisor_funding",
    category: "visa",
    group: "core",
    badgeZh: "去敏英文资助信",
    titleZh: "导师准假与经费资助信（去敏学术版 Advisor Funding Letter）",
    subtitleZh: "简洁客观的纯基础学术表述，避免无关涉敏关键词或多余内部经费卡号，交导师签字即可",
    filenameBase: "Advisor-Leave-Funding-Letter",
  },
  {
    kind: "visa_checklist_pack",
    category: "visa",
    group: "core",
    badgeZh: "官方核对清单",
    titleZh: "目的国官方签证材料核对表（含表号、通道铁律与来源网址）",
    subtitleZh: "严格区分「官方必交项」与「本硕博补充参考项」，附领区中心、关键倒推节点与勾选栏",
    filenameBase: "Official-Visa-Checklist",
  },
  {
    kind: "parent_sponsorship",
    category: "visa",
    group: "advanced",
    badgeZh: "双语家长资助",
    titleZh: "父母中英文资助信（Parent Sponsorship Letter · 含时态区分）",
    subtitleZh: "清晰区分「未转账 willing to provide」与「已转账 transferred on」时态，含父母不随行与在职证明用途防坑提示",
    filenameBase: "Parent-Financial-Sponsorship-Letter",
  },
  {
    kind: "funds_chain_explanation",
    category: "visa",
    group: "advanced",
    badgeZh: "资金链与防重算",
    titleZh: "大额到账 / 理财赎回转定期资金链说明（Source of Funds）",
    subtitleZh: "用结构化流转表 + 英文防重复计算声明解释大额入账与赎回转存，避免签证官误判临时拆借或资产虚报",
    filenameBase: "Source-of-Funds-Chain-Explanation",
  },
  {
    kind: "internship_employment_cert",
    category: "visa",
    group: "advanced",
    badgeZh: "无下划线双语件",
    titleZh: "一页中英文双语实习/在职及收入证明（四方一致版）",
    subtitleZh: "无下划线干净排版，可直接套用企业抬头纸盖章，内置银行代发抬头/执照/证明/IMM 0104 四方核对清单",
    filenameBase: "Bilingual-Internship-Employment-Certificate",
  },
  {
    kind: "agency_redlines_brief",
    category: "visa",
    group: "advanced",
    badgeZh: "DIY / 中介把关",
    titleZh: "DIY 自查与签证中介把关 5 条红线及 5 大递交凭证单（含话术）",
    subtitleZh: "汇集 4 大编号防混表、中介 5 条红线、递交当天 5 大必存回执与可直接转发微信的沟通确认话术",
    filenameBase: "Visa-SelfCheck-Agency-Redlines-Brief",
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
    const isStudent = ctx.role !== "postdoc_faculty";
    const eventCodeLine = conf.specialEventCode
      ? ` | Special Event Code: ${conf.specialEventCode}`
      : "";
    return {
      docTitle: "LETTER OF EXPLANATION (CLIENT INFORMATION & HOME TIES)",
      docSubtitle: `${conf.fullName} (${conf.shortName}) · ${conf.cityEn} · ${checkinDate} to ${checkoutDate}${eventCodeLine}`,
      filenameStem: `${conf.shortName}-Client-Information-Letter`,
      footerNotice:
        "Reference draft generated by HuiXing (https://github.com/wookat/huixing). Inspired in part by community guides Yuwangzhi/canada-conference-visa-skill (MIT, https://github.com/Yuwangzhi/canada-conference-visa-skill) & Taron0323/canada-visitor-visa-skill (https://github.com/Taron0323/canada-visitor-visa-skill). Verify every real detail before submission.",
      blocks: [
        { type: "paragraph", text: `Date: ${todayIso}`, align: "right" },
        { type: "paragraph", text: "To: The Visa Officer," },
        {
          type: "paragraph",
          text: `Subject: Short-Term Visitor Visa Application for Attending ${conf.shortName} (${conf.startDate} – ${conf.endDate}, ${conf.cityEn})${conf.specialEventCode ? ` — Special Event Code: ${conf.specialEventCode}` : ""}`,
        },
        {
          type: "paragraph",
          text: `Dear Sir/Madam, I am ${nameEn}, a ${roleInfo.en} at ${schoolEn}, China. I respectfully submit this application for a short-term visitor visa solely to attend ${conf.fullName} (${conf.shortName}) at ${conf.venueName} in ${conf.cityEn} from ${conf.startDate} to ${conf.endDate} and present my peer-reviewed academic paper (${paperId}: "${paperTitle}").`,
        },
        { type: "heading", text: "1. Purpose of Visit & Conference Verification" },
        {
          type: "bullet",
          boldPrefix: "Peer-Reviewed Academic Presentation: ",
          text: `My paper (${paperId}) has been officially accepted to ${conf.shortName}. Enclosed are the official conference invitation letter, acceptance notice, and paid registration proof (USD $${regUsd}).${conf.specialEventCode ? ` As instructed by the conference organizer, Special Event Code "${conf.specialEventCode}" has been entered in IMM 5257 Section 1b.` : ""} I will not enter the local labor market or receive remuneration.`,
        },
        {
          type: "bullet",
          boldPrefix: "Proposed Travel Dates & Refundable Lodging: ",
          text: `I plan to depart from ${ctx.departCity.nameZh} around ${checkinDate} on a proposed (unbooked) round-trip flight itinerary pending visa approval, stay at ${hotel.name} (${hotel.address}; free-cancellation reservation enclosed), and depart ${conf.cityEn} on ${checkoutDate} returning directly to ${ctx.returnCity.nameZh}.`,
        },
        { type: "heading", text: "2. Layered Financial Sufficiency & Anti-Double-Counting" },
        {
          type: "bullet",
          boldPrefix: "Primary & Supplementary Funding Split: ",
          text:
            fundingMode === "reimbursed"
              ? `Core academic travel expenses (conference registration, round-trip airfare, and lodging at ~USD $${hotel.avgNightlyUsd}/night within our institutional cap of ${capNativeLabel}) are supported by ${fundingEn}. In addition, my personal savings and/or parental financial documents are enclosed strictly as supplementary financial assurance and evidence of stable home ties.`
              : `All travel, lodging (~USD $${hotel.avgNightlyUsd}/night), local transit, and daily expenses (estimated total ~CNY ¥${budget.grandTotalCny.toLocaleString("en-US")}) are fully covered by verified personal savings and parental financial support (bank statements and sponsorship letter enclosed).`,
        },
        {
          type: "bullet",
          boldPrefix: "Anti-Double-Counting Statement: ",
          text: "Where any deposit certificate or time deposit originates from redeemed wealth-management products or internal transfers shown in the enclosed bank statements, they represent the same underlying funds in converted form and are NOT counted twice.",
        },
        ...(isStudent
          ? [
              {
                type: "bullet" as const,
                boldPrefix: "Full-Time Student Tax / Social Security Note: ",
                text: "As a full-time university student in China, I do not maintain personal employment social security or personal income tax filings; my financial support is transparently documented via institutional funding, personal bank statements, and/or parental support.",
              },
            ]
          : []),
        { type: "heading", text: "3. Strong Ties to China & Factual Notes" },
        {
          type: "bullet",
          boldPrefix: "Ongoing Academic Commitment: ",
          text: `I am currently enrolled/appointed full-time at ${schoolEn} with ongoing degree milestones, coursework/research duties, and advisor supervision immediately following ${conf.shortName} (enrollment/leave letter and official transcript enclosed).`,
        },
        {
          type: "bullet",
          boldPrefix: "Family Ties & Objective Factual Notes: ",
          text: `My immediate family resides permanently in China. I strictly undertake to depart ${conf.cityEn} on ${checkoutDate} upon conclusion of the conference. [Optional factual note — delete if not applicable: e.g., If parents are divorced while an older household register booklet still shows "Married", state truthfully that IMM forms reflect the actual legal status "Divorced".]`,
        },
        {
          type: "callout",
          title: "递交前必核 3 项（上传前请删除本提示框或替换方括号）",
          text: "1) 将所有 [ ] 方括号替换为您的真实护照拼音、高校官方英文全称、护照号与学术邮箱；2) 未买机票务必保留 Proposed / Planned (Unbooked) 表述；3) 若存在大额转入、理财赎回或父母资助，请一并导出《父母中英文资助信》或《资金链说明》附后。",
        },
        { type: "paragraph", text: "Thank you very much for your time and kind consideration." },
        {
          type: "paragraph",
          text: `Sincerely,\n${nameEn}\n${schoolEn}\nPassport No.: [Insert Passport No.] | Email: [Insert Academic Email]`,
        },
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
      docTitle: "PROPOSED CONFERENCE TRAVEL ITINERARY & ESTIMATED BUDGET",
      docSubtitle: `${conf.fullName} (${conf.shortName}) · ${conf.cityEn} · Proposed Dates: ${checkinDate} to ${checkoutDate}`,
      filenameStem: `${conf.shortName}-Proposed-Itinerary-Budget`,
      footerNotice:
        "All unpurchased flights are explicitly marked Proposed / Planned (Unbooked) per IRCC/embassy best practice. Ensure dates match your hotel confirmation and invitation letter.",
      blocks: [
        {
          type: "table",
          headers: ["Field", "Verified / Proposed Details"],
          rows: [
            ["Applicant Name (Passport)", nameEn],
            ["Home Institution", schoolEn],
            [
              "Conference & Venue",
              `${conf.fullName} (${conf.shortName})${conf.specialEventCode ? ` [Event Code: ${conf.specialEventCode}]` : ""} — ${conf.venueName}, ${conf.venueAddress}`,
            ],
            ["Accepted Paper", `${paperId}: ${paperTitle}`],
            ["Proposed Travel Window", `Depart China / Enter ${conf.cityEn}: ${checkinDate} → Exit ${conf.cityEn}: ${checkoutDate} (${nightsCount} nights)`],
            ["Accommodation (Refundable)", `${hotel.name} — ${hotel.address}${hotel.phone ? ` (Tel: ${hotel.phone})` : ""}`],
            ["Proposed Flight Routing", `${ctx.departCity.nameZh} via ${outGw} → ${destAirport} → via ${retGw} → ${ctx.returnCity.nameZh} (Proposed / Unbooked pending visa)`],
          ],
        },
        { type: "heading", text: "1. Proposed Day-by-Day Schedule" },
        {
          type: "table",
          headers: ["Dates", "Location", "Proposed Activity", "Booking Status"],
          rows: [
            [
              checkinDate,
              `${ctx.departCity.nameZh} → ${conf.cityEn}`,
              `Depart China via ${outGw} (${selectedRoute.route.shortTitleZh}); arrive at ${destAirport}, take ${conf.localTransit.expressName} to downtown, and check in at ${hotel.name}.`,
              "Flight: Planned (Unbooked)\nHotel: Reserved (Free Cancel)",
            ],
            [
              conf.startDate,
              `${conf.venueName}`,
              `Conference badge pickup, attend opening tutorials, workshops, and welcome sessions of ${conf.shortName}.`,
              "Registration: Paid\n(Receipt Enclosed)",
            ],
            [
              `${conf.startDate} – ${conf.endDate}`,
              `${conf.venueName}`,
              `Attend main technical sessions, keynotes, and present accepted paper ${paperId}. Stay nightly at ${hotel.name} (~${hotel.walkMinutes} min commute).`,
              "Conference: Confirmed\nHotel: Reserved (Free Cancel)",
            ],
            [
              checkoutDate,
              `${conf.cityEn} → ${ctx.returnCity.nameZh}`,
              `Check out from ${hotel.name}, depart ${destAirport} via ${retGw} returning directly to ${ctx.returnCity.nameZh} to resume full-time academic study/research.`,
              "Flight: Planned (Unbooked)",
            ],
          ],
        },
        { type: "heading", text: "2. Estimated Trip Budget Summary (CNY Reference)" },
        {
          type: "table",
          headers: ["Expense Category", "Estimated Amount", "Payment / Funding Status"],
          rows: [
            ["Conference Registration", `CNY ¥${budget.registrationCny.toLocaleString("en-US")} (USD $${regUsd})`, "Paid (Official Invoice Attached)"],
            ["Proposed Round-Trip Airfare", `CNY ¥${budget.transportCny.toLocaleString("en-US")}`, "Proposed / Unbooked (To be purchased upon visa approval)"],
            ["Accommodation", `CNY ¥${budget.hotelCny.toLocaleString("en-US")} (${nightsCount} nights)`, "Reserved with Free Cancellation"],
            ["Local Transit, Meals & Insurance", `CNY ¥${(budget.allowanceCny + budget.miscCny).toLocaleString("en-US")}`, `Covered by ${fundingEn}`],
            ["Estimated Grand Total", `CNY ¥${budget.grandTotalCny.toLocaleString("en-US")}`, fundingMode === "reimbursed" ? "University/Advisor Funding + Personal Assurance" : "Personal & Family Savings"],
          ],
        },
        {
          type: "callout",
          title: "签证一致性自查（Visa Consistency Check）",
          text: "1) 未出票航班已严格标注 Planned (Unbooked)，切勿自行改成 Confirmed；2) 核对本行程单的入住/退房日期与可免费取消酒店单、官方邀请函完全一致；3) 单人递签时，酒店预订单入住人栏尽量只保留本人护照拼音。",
        },
      ],
    };
  }

  if (kind === "advisor_funding") {
    const cleanGrantNote = identity.grantCode?.trim()
      ? `supported by university research funding (${identity.grantCode.trim()})`
      : "supported by our university / research group academic travel funding";
    return {
      docTitle: "ADVISOR CONFIRMATION, LEAVE & FUNDING SUPPORT LETTER",
      docSubtitle: `[Print on Official University / Department Letterhead — Low-Sensitivity Academic Format]`,
      filenameStem: `${conf.shortName}-Advisor-Funding-Letter`,
      footerNotice:
        "Keep academic wording concise and objective (low-sensitivity format). Avoid unnecessary internal account codes or sensitive buzzwords. Have your advisor sign with institutional email.",
      blocks: [
        { type: "paragraph", text: `Date: ${todayIso}`, align: "right" },
        { type: "paragraph", text: "To Whom It May Concern / Visa Officer," },
        {
          type: "paragraph",
          text: `I am writing to confirm that ${nameEn} (Passport No.: [Insert Passport No.]) is a ${roleInfo.en} conducting academic research under my supervision at ${schoolEn}, China.`,
        },
        {
          type: "paragraph",
          text: `${nameEn}'s peer-reviewed paper (${paperId}: "${paperTitle}") has been accepted for presentation at ${conf.fullName} (${conf.shortName}), taking place at ${conf.venueName} in ${conf.cityEn} from ${conf.startDate} to ${conf.endDate}. The presentation is strictly for open scholarly exchange in fundamental research.`,
        },
        { type: "heading", text: "Approved Academic Leave & Financial Coverage" },
        {
          type: "table",
          headers: ["Item", "Confirmed Academic Arrangement"],
          rows: [
            ["Approved Leave Window", `${checkinDate} to ${checkoutDate} (${nightsCount} nights)`],
            ["Conference Registration", `USD $${regUsd} (${ctx.eligibleStudentFare ? "Student Rate" : "Regular Rate"})`],
            ["Lodging Arrangement", `${hotel.name} (~USD $${hotel.avgNightlyUsd}/night; institutional cap: ${capNativeLabel})`],
            ["Financial Support", fundingMode === "self" ? "Self / family funded with full academic leave approval" : `Core conference travel expenses ${cleanGrantNote} (est. ~CNY ¥${budget.grandTotalCny.toLocaleString("en-US")})`],
            ["Return Obligation", `Expected to return to China on ${checkoutDate} to continue full-time academic coursework and degree research.`],
          ],
        },
        {
          type: "paragraph",
          text: `I fully endorse ${nameEn}'s attendance at ${conf.shortName}. Should you wish to verify their enrollment status, academic supervision, or conference funding, please contact me via my official university email below.`,
        },
        {
          type: "callout",
          title: "去敏撰写提示（提交前删除或隐藏）",
          text: "本模板遵循「低敏感、纯公开学术」原则：无需在信中罗列涉敏技术缩略词或过多内部项目编号；建议随附高校自助机打印的官方中英文成绩单（如有导师姓名字段更能佐证师生指导关系）。",
        },
        {
          type: "paragraph",
          text: `Sincerely,\n\nSignature: ____________________________\n${advisor}\n${schoolEn}\nOfficial Institutional Email: [advisor@university.edu.cn] | Office Phone: [+86-...]`,
        },
      ],
    };
  }

  if (kind === "parent_sponsorship") {
    return {
      docTitle: "父母财务资助信 / PARENT FINANCIAL SPONSORSHIP LETTER",
      docSubtitle: `中英文双语标准模板 · 适用于学生自费或学校经费外的家庭补充财务担保（${conf.shortName} · ${conf.cityZh}）`,
      filenameStem: `${conf.shortName}-Parent-Financial-Sponsorship-Letter`,
      footerNotice:
        "签字前务必二选一时态（未转账写 willing to provide / 已转账写 transferred on），并核对父母英文在职证明。参考引用：https://github.com/Taron0323/canada-visitor-visa-skill 与 https://github.com/Yuwangzhi/canada-conference-visa-skill (MIT)。",
      blocks: [
        {
          type: "callout",
          title: "填写前必读（2 个极高频翻车点）",
          text: "① 时态切勿写反：签署当天若钱尚未转入学生卡，请用「愿意提供 / undertake and am willing to provide」；若已提前转入，请写明「已于 YYYY-MM-DD 从尾号 XXXX 转入学生尾号 YYYY 账户」；② 若随附父母英文在职收入证明，请逐字核查公司 HR 模版——绝不能写成 'for his/her own visa application'，必须明确写「仅供子女参会财务担保，本人不随行」。",
        },
        { type: "heading", text: "中文版：父母财务资助说明信" },
        { type: "paragraph", text: `日期：${todayIso}`, align: "right" },
        { type: "paragraph", text: "尊敬的签证官：" },
        {
          type: "paragraph",
          text: `本人 [父亲/母亲姓名]（身份证号：[请填写]，工作单位及职务：[请填写]）系申请人 ${nameZh}（护照号：[请填写]，${schoolZh}${roleInfo.zh}）的[父亲/母亲]。本人已知悉并全力支持其于 ${checkinDate} 至 ${checkoutDate} 赴${conf.cityZh}参加国际学术会议 ${conf.shortName}（${conf.startDate} – ${conf.endDate}）宣讲已录用论文。`,
        },
        {
          type: "paragraph",
          text:
            fundingMode === "reimbursed"
              ? `除其所在高校/课题组提供的科研差旅支持外，本人承诺在本次短期参会期间（约 ${nightsCount} 晚，总预算估算约 ¥${budget.grandTotalCny.toLocaleString("en-US")}）为其提供充足的补充财务担保与应急资金支持（[二选一：目前本人愿意在需要时随时提供至多 CNY ¥50,000 支持 / 本人已于 YYYY-MM-DD 从本人尾号 XXXX 账户向其尾号 YYYY 账户转入 CNY ¥XX,XXX 专门用于本次参会]）。本人本次不随行前往，会议结束后其将按期回国继续学业。`
              : `本人承诺全额承担其在本次短期参会期间（约 ${nightsCount} 晚，总预算估算约 ¥${budget.grandTotalCny.toLocaleString("en-US")}）的往返机票、住宿、餐饮、保险及其他合理开支（[二选一：本人愿意按需全额支付并提供至多 CNY ¥XX,XXX 资金支持 / 本人已于 YYYY-MM-DD 从本人尾号 XXXX 账户向其尾号 YYYY 账户转入 CNY ¥XX,XXX]）。本人本次不随行前往，会议结束后其将按期回国继续学业。`,
        },
        {
          type: "paragraph",
          text: "随信附上本人近 6 个月银行工资/活期流水、在职与收入证明及亲属关系证明（户口本或出生医学证明/户籍证明）以供核验。",
        },
        {
          type: "paragraph",
          text: "资助人签字：____________________    联系电话：+86-[手机号]\n日期：____年__月__日",
          align: "right",
        },
        { type: "divider" },
        { type: "heading", text: "ENGLISH VERSION: LETTER OF FINANCIAL SPONSORSHIP" },
        { type: "paragraph", text: `Date: ${todayIso}`, align: "right" },
        { type: "paragraph", text: "To: The Visa Officer," },
        {
          type: "paragraph",
          text: `Subject: Parental Financial Support for ${nameEn} Attending ${conf.shortName} (${conf.cityEn}, ${checkinDate} – ${checkoutDate})`,
        },
        {
          type: "paragraph",
          text: `Dear Sir/Madam, I, [Sponsor Full Name as on ID/Passport], am the [father / mother] of ${nameEn} (Passport No.: [Insert Passport No.]), a ${roleInfo.en} at ${schoolEn}, China. I am currently employed as [Job Title] at [Employer Official English Name] with stable annual income of approximately CNY [Amount].`,
        },
        {
          type: "paragraph",
          text:
            fundingMode === "reimbursed"
              ? `I am aware of and fully support my child's short-term trip to ${conf.cityEn} to present an accepted academic paper at ${conf.shortName}. In addition to the institutional/advisor conference funding, I formally undertake to provide supplementary financial assurance and emergency coverage throughout the trip (estimated total ~CNY ¥${budget.grandTotalCny.toLocaleString("en-US")}). [Choose ONE tense truthfully: (Option A - Not yet transferred) I am willing and financially able to provide up to CNY [Amount] as needed; OR (Option B - Already transferred) On YYYY-MM-DD, I transferred CNY [Amount] from my bank account ending in XXXX to my child's account ending in YYYY solely for this trip.]`
              : `I formally undertake to sponsor all expenses for my child's short-term academic trip to ${conf.shortName} in ${conf.cityEn} from ${checkinDate} to ${checkoutDate} (estimated total ~CNY ¥${budget.grandTotalCny.toLocaleString("en-US")}), covering round-trip flights, accommodation, meals, insurance, and local transit. [Choose ONE tense truthfully: (Option A - Not yet transferred) I am willing and financially able to provide up to CNY [Amount]; OR (Option B - Already transferred) On YYYY-MM-DD, I transferred CNY [Amount] from my bank account ending in XXXX to my child's account ending in YYYY.]`,
        },
        {
          type: "paragraph",
          text: `Please note that I will NOT be travelling with my child; I remain permanently employed and resident in China, and my child will return directly to China on ${checkoutDate} to continue their full-time university program. Enclosed are my 6-month bank statement, employment & income certificate (issued solely for sponsoring my child's application), and proof of kinship.`,
        },
        {
          type: "paragraph",
          text: `Sincerely,\n\nSignature: ____________________________\n[Sponsor Full Name (English & Chinese)]\nPhone: +86-[Phone] | Email: [Sponsor Email]`,
        },
      ],
    };
  }

  if (kind === "funds_chain_explanation") {
    return {
      docTitle: "SOURCE OF FUNDS & ANTI-DOUBLE-COUNTING EXPLANATION",
      docSubtitle: `大额到账 / 理财赎回转定期资金链说明（${conf.shortName} · 防止签证官误判临时借钱或重复算账）`,
      filenameStem: `${conf.shortName}-Source-of-Funds-Chain`,
      footerNotice:
        "Ensure every date, bank name, last-4 account digits, and exact CNY amount match the attached unencrypted bank statement PDFs. Ref: https://github.com/Taron0323/canada-visitor-visa-skill & https://github.com/Yuwangzhi/canada-conference-visa-skill (MIT).",
      blocks: [
        { type: "paragraph", text: `Date: ${todayIso}`, align: "right" },
        { type: "paragraph", text: "To: The Visa Officer," },
        {
          type: "paragraph",
          text: `Applicant: ${nameEn} (Passport No.: [Insert Passport No.]) | Conference: ${conf.shortName} (${conf.cityEn}, ${checkinDate} – ${checkoutDate})`,
        },
        {
          type: "paragraph",
          text: "This brief reconciliation explains the transparent origin of recent lump-sum credits / time deposits appearing in the enclosed bank statements, and explicitly confirms that converted funds are NOT double-counted across multiple certificates.",
        },
        { type: "heading", text: "1. Fund Conversion & Transfer Trail (资金流转明细对照表)" },
        {
          type: "table",
          headers: ["Step", "Date", "From Account / Source", "To Account / Form", "Amount (CNY)", "Evidence Page"],
          rows: [
            ["1. Redemption / Origin", "[YYYY-MM-DD]", "[e.g. CMB Wealth Mgmt / Parent Salary Account *XXXX]", "[Checking Account *YYYY]", "CNY [XX,XXX.00]", "[Bank Statement p.X]"],
            ["2. Transfer (if any)", "[YYYY-MM-DD]", "[Checking Account *YYYY]", "[Applicant Debit Card *ZZZZ]", "CNY [XX,XXX.00]", "[Transfer Receipt p.X]"],
            ["3. Fixed Deposit (if any)", "[YYYY-MM-DD]", "[Applicant Debit Card *ZZZZ]", "[Certificate of Deposit #...]", "CNY [XX,XXX.00]", "[Deposit Cert p.X]"],
          ],
        },
        { type: "heading", text: "2. Explicit Anti-Double-Counting Declaration (防重复计算声明)" },
        {
          type: "bullet",
          boldPrefix: "Same Underlying Funds: ",
          text: "The amount of CNY [XX,XXX.00] shown in Step 1 (wealth-management redemption / parental savings transfer) and Step 3 (current balance / time deposit certificate) represents the SAME underlying pool of legitimately accumulated funds in converted form. It is NOT counted twice in total available liquidity.",
        },
        {
          type: "bullet",
          boldPrefix: "No Short-Term Borrowing: ",
          text: "None of the enclosed funds were borrowed from third parties or agencies. The complete 4–6 month transaction history demonstrates genuine, continuous ownership.",
        },
        {
          type: "bullet",
          boldPrefix: "Sufficiency Relative to Trip Cost: ",
          text: `Estimated total conference travel budget is approximately CNY ¥${budget.grandTotalCny.toLocaleString("en-US")} (${nightsCount} nights), which is comfortably covered by the verified liquid balance${fundingMode === "reimbursed" ? " alongside institutional/advisor conference funding" : ""}.`,
        },
        {
          type: "callout",
          title: "银行流水与存单核对提醒（上传前删除本框）",
          text: "1) 银行电子流水务必导出「无打开密码」原件（可用工作台「递签材料本地预检器」秒测是否带打开密码）；2) 遵循「清晰够用」原则，不必堆叠几十页零碎股票/基金交易单；3) 表格中日期、卡号后四位与金额须与附件 PDF 逐分一致。",
        },
        {
          type: "paragraph",
          text: `Respectfully submitted,\n${nameEn}\n${schoolEn}`,
        },
      ],
    };
  }

  if (kind === "internship_employment_cert") {
    return {
      docTitle: "实习 / 在职及收入证明（中英文一页版 · 无下划线）",
      docSubtitle: "BILINGUAL INTERNSHIP / EMPLOYMENT & INCOME CERTIFICATE (Print on Company Letterhead)",
      filenameStem: `${conf.shortName}-Bilingual-Internship-Employment-Cert`,
      footerNotice:
        "四方一致红线：银行工资代发抬头 == 营业执照 == 本证明抬头/公章 == IMM 0104！排版思路参考致谢：https://github.com/Yuwangzhi/canada-conference-visa-skill (MIT License, Copyright (c) 2026 canada-conference-visa-skill contributors)。",
      blocks: [
        {
          type: "callout",
          title: "四方一致核对提醒（打印盖章前请删除本提示框）",
          text: "若银行卡内有企业按月发放的实习/薪资流水，请务必核对：① 银行流水入账抬头、② 营业执照全称、③ 本证明中英文单位名称与公章、④ IMM 0104 教育就业表所填单位名称四方完全一致！若为外包/劳务派遣发薪，请在备注中如实写明代发主体关系。",
        },
        { type: "heading", text: "在职 / 实习及收入证明" },
        {
          type: "table",
          headers: ["项目", "核实信息（请替换为真实内容后删除方括号）"],
          rows: [
            ["姓名 / 身份证号 / 护照号", `${nameZh} / [身份证号] / [护照号]`],
            ["所在单位全称（同营业执照）", "[请填写营业执照全称，需与银行代发流水抬头一致]"],
            ["统一社会信用代码", "[18 位统一社会信用代码]"],
            ["岗位性质与部门职位", "[实习生（算法/研发）/ 在职员工] · [所在部门与职位]"],
            ["在岗起止时间", "[YYYY 年 MM 月 DD 日] 至 [YYYY 年 MM 月 DD 日 / 至今]"],
            ["薪酬发放口径", "月均税前/实发人民币 [X,XXX] 元，由本单位按月通过银行代发至其本人账户"],
            ["证明用途", `仅用于申请短期学术会议签证（赴${conf.cityZh}参加 ${conf.shortName}，${checkinDate} – ${checkoutDate}），本次出访为纯学术交流。`],
          ],
        },
        {
          type: "paragraph",
          text: "兹证明以上信息属实。特此证明。\n\n单位名称（盖公章或人事章）：[单位全称]\n经办人 / 联系人：[HR 姓名]    单位座机：+86-[区号-电话]\n日期：____年__月__日",
          align: "right",
        },
        { type: "divider" },
        { type: "heading", text: "CERTIFICATE OF INTERNSHIP / EMPLOYMENT & INCOME" },
        {
          type: "table",
          headers: ["Field", "Verified Details"],
          rows: [
            ["Full Name (Passport) / Passport No.", `${nameEn} / [Passport No.]`],
            ["Legal Employer Name", "[Official English Name matching Business License & Payroll]"],
            ["Unified Social Credit Code", "[18-digit Registration Code]"],
            ["Role & Department", "[Research Intern / Full-time Staff], [Department & Job Title]"],
            ["Duration", "[YYYY-MM-DD] to [YYYY-MM-DD / Present]"],
            ["Compensation", "Monthly stipend / salary of CNY [X,XXX] paid monthly via direct bank payroll"],
            ["Purpose of Certificate", `Issued solely for short-term visitor visa verification (${conf.shortName} in ${conf.cityEn}, ${checkinDate} – ${checkoutDate}).`],
          ],
        },
        {
          type: "paragraph",
          text: "We hereby certify that the above information is true and accurate.\n\nAuthorized Signature & Official Company Stamp\n[Employer Official English Name]\nHR Contact: [Name] | Office Tel: +86-[Phone] | Date: [YYYY-MM-DD]",
          align: "right",
        },
      ],
    };
  }

  if (kind === "agency_redlines_brief") {
    return {
      docTitle: `${conf.shortName} 签证 DIY 自查与中介把关红线手册`,
      docSubtitle: "4 大编号防混 · 中介 5 条红线 · 递交当天 5 大必存凭证 · 微信沟通确认话术",
      filenameStem: `${conf.shortName}-DIY-Agency-Redlines-Checklist`,
      footerNotice:
        "参考引用：IRCC 官方规范、https://github.com/Yuwangzhi/canada-conference-visa-skill (MIT License, Copyright (c) 2026 canada-conference-visa-skill contributors) 及 https://github.com/Taron0323/canada-visitor-visa-skill（原作者 @Taron0323 版权所有）。",
      blocks: [
        { type: "heading", text: "一、加拿大备案会议 4 大编号防混淆对照表" },
        {
          type: "table",
          headers: ["官方名称", "示例", "用途与防坑要点"],
          rows: CANADA_FOUR_CODES_TABLE.map((c) => [
            `${c.codeNameEn}\n（${c.codeNameZh}）`,
            c.example,
            `用途：${c.whereUsedZh}\n避坑：${c.pitfallZh}`,
          ]),
        },
        { type: "heading", text: "二、若委托签证中介代办：必须守住的 5 条红线" },
        ...AGENCY_FIVE_RED_LINES.map((r) => ({
          type: "bullet" as const,
          boldPrefix: `${r.number} · ${r.titleZh}：`,
          text: r.detailZh,
        })),
        { type: "heading", text: "三、递交网申当天必收齐的 5 大官方凭证（DIY 与中介通用）" },
        {
          type: "table",
          headers: ["勾选", "凭证名称", "关键标识", "必做动作与提醒"],
          rows: CANADA_POST_SUBMISSION_CHECKLIST.map((ev) => [
            "☐",
            ev.titleZh,
            ev.codeHintEn,
            `${ev.whyCriticalZh} 动作：${ev.actionZh}`,
          ]),
        },
        { type: "heading", text: "四、可直接发给签证中介的微信书面确认话术" },
        {
          type: "callout",
          title: "建议发群/私聊留存文字确认记录",
          text: AGENCY_COPYABLE_WECHAT_PROMPT,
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
