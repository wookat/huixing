import { CCF_CATALOG, CCF_CATALOG_STATS } from "./ccf-catalog.generated";
import { CHINA_HUB_NODES } from "./china-cities";
import { resolveCountryTravelMeta } from "./country-meta";
import { OFFICIAL_COUNTRY_STANDARDS, resolveCityAdjustedStandard } from "./policies";
import { CONFERENCES, VISA_GUIDES } from "./aaai-2027";
import type {
  CcfCatalogEntry,
  CcfSubfield,
  ConferenceLifecycleStatus,
  ConferencePlaybook,
  CountryCode,
  DestinationCityGuide,
  HotelOption,
  RouteSnapshot,
  VisaGuide,
} from "./types";

export { CCF_CATALOG, CCF_CATALOG_STATS };

export const CCF_SUBFIELD_LIST: Array<{ id: CcfSubfield; labelZh: string }> = [
  { id: "AI", labelZh: "人工智能" },
  { id: "DS", labelZh: "体系结构/并行与存储" },
  { id: "NW", labelZh: "计算机网络" },
  { id: "SC", labelZh: "网络与信息安全" },
  { id: "SE", labelZh: "软件工程/系统软件" },
  { id: "DB", labelZh: "数据库/数据挖掘" },
  { id: "CT", labelZh: "计算机科学理论" },
  { id: "CG", labelZh: "图形学与多媒体" },
  { id: "HI", labelZh: "人机交互与普适" },
  { id: "MX", labelZh: "交叉/综合/新兴" },
];

export function classifyConferenceStatus(
  entry: Pick<CcfCatalogEntry, "startDate" | "endDate" | "deadlineIso">,
  refDateIso = new Date().toISOString().slice(0, 10)
): ConferenceLifecycleStatus {
  if (entry.endDate < refDateIso) return "past";
  if (entry.deadlineIso && entry.deadlineIso <= refDateIso) return "active_prep";
  // If conference starts within 150 days and has no future deadline, treat as active prep/review window
  const diffDays = Math.round(
    (Date.parse(entry.startDate + "T00:00:00Z") - Date.parse(refDateIso + "T00:00:00Z")) / 86_400_000
  );
  if (diffDays <= 150) return "active_prep";
  return "upcoming";
}

// =====================================================================
// 驻华使领馆领区智能匹配与全球 28 国签证指引
// =====================================================================
export interface ConsulateDistrictInfo {
  districtNameZh: string;
  cityZh: string;
  submissionModeZh: string;
  tipZh: string;
}

const SCHENGEN_CODES = new Set<CountryCode>([
  "AT", "DE", "FR", "IT", "ES", "NL", "CH", "BE", "PT", "SE", "DK", "FI", "CZ", "PL", "GR", "HU", "HR", "NO", "IS", "EE", "RO", "LT", "LU", "SI", "SK", "MT",
]);

export function resolveConsulateDistrict(countryCode: CountryCode, provinceZh: string): ConsulateDistrictInfo {
  const p = provinceZh || "北京市";
  const isEast = /上海|浙江|江苏|安徽/.test(p);
  const isSouth = /广东|广西|福建|海南/.test(p);
  const isCentral = /湖北|湖南|河南|江西/.test(p);
  const isNortheast = /辽宁|吉林|黑龙江/.test(p);
  const isSouthwest = /四川|重庆|云南|贵州|西藏/.test(p);

  if (countryCode === "US") {
    if (isEast) return { districtNameZh: "美国驻上海总领事馆领区", cityZh: "上海（梅龙镇广场）", submissionModeZh: "DS-160 线上填表 + 预约现场面谈（可跨领区择近预约）", tipZh: "理工科本硕博强烈建议提前 3–4 个月面签并携带详细英文 CV + 导师主页 + 论文摘要，防 221g Check。" };
    if (isSouth) return { districtNameZh: "美国驻广州总领事馆领区", cityZh: "广州（珠江新城）", submissionModeZh: "DS-160 线上填表 + 预约现场面谈", tipZh: "广州领区面签号源相对稳定，提前备好会议官方邀请函与经费资助信。" };
    if (isCentral) return { districtNameZh: "美国驻武汉总领事馆领区", cityZh: "武汉（民生银行大厦）", submissionModeZh: "DS-160 线上填表 + 预约现场面谈", tipZh: "华中四省就近面签，如排期紧张也可合法跨领区预约北京/上海/广州。" };
    if (isNortheast) return { districtNameZh: "美国驻沈阳总领事馆领区", cityZh: "沈阳（十四纬路）", submissionModeZh: "DS-160 线上填表 + 预约现场面谈", tipZh: "东北三省就近面签，淡季排期较短。" };
    return { districtNameZh: "美国驻华大使馆（北京领区）", cityZh: "北京（安家楼路）", submissionModeZh: "DS-160 线上填表 + 预约现场面谈", tipZh: "建议至少提前 90 天启动 DS-160 与预约，理工科方向预留 3–6 周行政审查弹性。" };
  }

  if (countryCode === "CA") {
    return {
      districtNameZh: "加拿大 IRCC 统一线上审批 + 全国 VFS 录指纹",
      cityZh: isEast ? "上海/杭州/南京 VFS" : isSouth ? "广州 VFS" : isSouthwest ? "成都/重庆/昆明 VFS" : isCentral ? "武汉 VFS" : isNortheast ? "沈阳 VFS" : "北京/济南 VFS",
      submissionModeZh: "IRCC Portal（内置活动码栏）或 GCKey 全程网申 → 收到 BIL 信后就近 VFS 采指纹（不限户籍领区）",
      tipZh: "加签不按户籍限制领区，录指纹全国 11 个 VFS 中心任选；常规 4–8 周，旺季建议提前 60 天网申。",
    };
  }

  if (SCHENGEN_CODES.has(countryCode)) {
    const city = isEast ? "上海/杭州/南京领区中心" : isSouth ? "广州/深圳/福州领区中心" : isSouthwest ? "成都/重庆/昆明领区中心" : isCentral ? "武汉/长沙领区中心" : isNortheast ? "沈阳领区中心" : "北京/济南/西安领区中心";
    return {
      districtNameZh: `申根国家驻华领区（${city}）`,
      cityZh: city,
      submissionModeZh: "按学校/常住地所属领区在 VFS / TLScontact 预约录指纹递交",
      tipZh: "申根对领区要求较严格（在读学生凭学校在读证明按学校所在省领区递交），且强制要求覆盖全程、保额 ≥ €30,000 的境外医疗险。",
    };
  }

  if (countryCode === "GB") {
    const city = isEast ? "上海/杭州/南京" : isSouth ? "广州/深圳/福州" : isSouthwest ? "成都/重庆" : isCentral ? "武汉/长沙" : "北京/沈阳/西安";
    return {
      districtNameZh: "英国 UKVI 统一在线申请 + 全国 VFS 中心录指纹",
      cityZh: `${city} 英国签证中心`,
      submissionModeZh: "GOV.UK 在线填表缴费 → 全国 15 城签证中心就近采指纹",
      tipZh: "标准审理 15 个工作日（约 3 周），旺季可提前 6–8 周办理或选 5 工作日加急。",
    };
  }

  if (countryCode === "JP") {
    const city = isEast ? "日本驻上海总领事馆领区" : isSouth ? "日本驻广州总领事馆领区" : isSouthwest ? "日本驻重庆总领事馆领区" : isNortheast ? "日本驻沈阳/大连领区" : "日本驻华大使馆（北京领区）";
    return {
      districtNameZh: city,
      cityZh: city,
      submissionModeZh: "须通过领馆指定代办旅行社/校外事处代递（个人不直接赴馆）",
      tipZh: "日签严格按学校/居住地领区划分，学术短期商务签需日方会议主办方出具招聘理由书与滞在予定表（或走校外事因公通道）。",
    };
  }

  if (["SG", "AE", "TH", "MY", "MA", "BR"].includes(countryCode)) {
    return {
      districtNameZh: countryCode === "BR"
        ? "巴西 30 天互免签证（延至 2028-12-31 · 仍须校内审批）"
        : "免签入境（仍须办妥校内因公出国审批）",
      cityZh: "无需使领馆贴纸签",
      submissionModeZh: countryCode === "BR"
        ? "持有效期 ≥ 6 个月普通护照免签停留 ≤ 30 天（不可延期），备好纸质邀请函、酒店单与返程机票"
        : "持有效期 ≥ 6 个月护照 + 按目的国要求行前在线填报电子入境卡（如 SGAC / MDAC）",
      tipZh: countryCode === "BR"
        ? "中国普通护照赴巴西参会免签，但请优先选马德里/迪拜/多哈中转航线避免美签限制；公费报销仍须先走校内审批。"
        : "免签不等于免审批！高校公费报销仍要求先拿到学校因公出国批件再出发，并留存出入境记录。",
    };
  }

  if (["TR", "VN", "KH", "ID"].includes(countryCode)) {
    return {
      districtNameZh: `${OFFICIAL_COUNTRY_STANDARDS[countryCode]?.countryNameZh ?? ""}官方电子签 / 落地签通道`,
      cityZh: "全程线上官网申请",
      submissionModeZh: "官网在线填表并缴费，打印电子签批准函随护照出行",
      tipZh: "建议提前 2–3 周完成在线申请并核对因公审批要求的签证类型。",
    };
  }

  if (countryCode === "XX") {
    return {
      districtNameZh: "线上参会或举办地待官宣（暂无需签证）",
      cityZh: "线上 / 待官宣",
      submissionModeZh: "密切关注会议官网最新线下/线上安排通知",
      tipZh: "确认线下主办城市后再启动校内审批与签证流程。",
    };
  }

  if (countryCode === "HK" || countryCode === "MO") {
    const label = countryCode === "MO" ? "中国澳门" : "中国香港";
    return {
      districtNameZh: `出入境管理局 / 高校外事处因公赴${label}渠道`,
      cityZh: "学校所在地市出入境办证大厅或省外办",
      submissionModeZh: `公费参会须办因公往来港澳通行证及赴${label}签注（或按校规办理学术/商务签注备案）`,
      tipZh: "切勿未经校内审批持个人旅游签注赴港澳参会，否则财务处通常不予报销。",
    };
  }

  if (countryCode === "TW") {
    return {
      districtNameZh: "高校港澳台办 + 省市台办赴台学术审批渠道",
      cityZh: "校内港澳台办与出入境办证大厅",
      submissionModeZh: "凭台湾主办方邀请函申请专业学术入台证，同时办理《大陆居民往来台湾通行证》与签注",
      tipZh: "赴台学术参会审批链路较长，建议至少提前 6–8 周向本校港澳台办公室提交申请材料。",
    };
  }

  if (countryCode === "CN") {
    return {
      districtNameZh: "中国内地举办 · 无需出境签证",
      cityZh: "国内直达参会",
      submissionModeZh: "按本校国内差旅流程提交导师审批与会议注册即可",
      tipZh: "国内举办的国际顶会同样需要留存会议注册 Invoice 与酒店增值税发票用于报销。",
    };
  }

  return {
    districtNameZh: "驻华使领馆 / 在线电子签通道",
    cityZh: isEast ? "上海领区" : isSouth ? "广州领区" : "北京领区",
    submissionModeZh: "按目的国移民局官网要求在线或经签证中心递交",
    tipZh: "建议提前 6–8 周启动签证申请，在签证获批前只预订可免费取消的酒店。",
  };
}

export function resolveVisaGuide(countryCode: CountryCode): VisaGuide {
  const exact = VISA_GUIDES.find((v) => v.countryCode === countryCode);
  if (exact) return exact;

  const std = OFFICIAL_COUNTRY_STANDARDS[countryCode];
  if (SCHENGEN_CODES.has(countryCode)) {
    return {
      countryCode,
      countryNameZh: `${std.countryNameZh}（申根短期学术商务签）`,
      typicalConferences: "欧洲 CCF-A/B/C 国际会议",
      officialPortalLabel: `${std.countryNameZh}驻华使领馆 / VFS 申根签证中心`,
      officialPortalUrl: "https://visa.vfsglobal.com/",
      processingWeeks: "15 个自然日左右（含抢号建议提前 6–8 周）",
      recommendedLeadDays: 55,
      materialsZh: [
        "会议官方签证邀请函（含论文编号、汇报形式与会期地址）",
        "中英文在读证明与学校/导师经费资助信（盖学院或外事章）",
        "保额不低于 €30,000（约 ¥24 万）且覆盖全程的申根境外医疗保险单",
        "可免费取消的英文酒店预订单与往返机票行程预订单（出签前勿锁不可退票）",
        "近 3–6 个月银行流水及护照首页、旧签证页复印件",
      ],
      feeRmbEstimate: 950,
    };
  }

  if (countryCode === "KR") {
    return {
      countryCode: "KR",
      countryNameZh: "韩国（C-3-1 / C-3-4 短期学术商务签）",
      typicalConferences: "首尔 / 釜山 / 济州 CCF 国际会议",
      officialPortalLabel: "大韩民国签证门户网站 (Korea Visa Portal)",
      officialPortalUrl: "https://www.visa.go.kr/",
      processingWeeks: "7–10 个工作日（建议提前 4 周办理）",
      recommendedLeadDays: 30,
      materialsZh: [
        "会议官方邀请函与论文录用通知",
        "学信网学籍在线验证报告及学校在读/准假证明",
        "护照原件、白底照片与签证申请表",
        "机票酒店预订单（可免费取消）与经费资助说明",
      ],
      feeRmbEstimate: 520,
    };
  }

  if (countryCode === "AU") {
    return {
      countryCode: "AU",
      countryNameZh: "澳大利亚（Subclass 600 访客电子签 · AUD $250）",
      typicalConferences: "NeurIPS 悉尼 / 墨尔本 / 布里斯班国际会议",
      officialPortalLabel: "澳大利亚内政部 ImmiAccount",
      officialPortalUrl: "https://online.immi.gov.au/",
      processingWeeks: "3–5 周全程网申（无需邮寄护照，境外申请费 AUD $250）",
      recommendedLeadDays: 50,
      materialsZh: [
        "会议官方邀请函、论文录用信与日程表",
        "学校英文在读证明、导师资助信与校内出国审批表",
        "个人英文 CV、银行流水与资金证明",
        "可免费取消的住宿预订单与行程计划",
      ],
      feeRmbEstimate: 1100,
    };
  }

  if (countryCode === "NZ") {
    return {
      countryCode: "NZ",
      countryNameZh: "新西兰（Visitor Visa 访客电子签 · NZD $441）",
      typicalConferences: "奥克兰 / 惠灵顿等大洋洲国际会议",
      officialPortalLabel: "新西兰移民局 Immigration NZ (RealMe)",
      officialPortalUrl: "https://www.immigration.govt.nz/new-zealand-visas/visas/visa/visitor-visa",
      processingWeeks: "3–5 周全程网申（含 NZD $100 国际游客税 IVL，建议提前 6–8 周）",
      recommendedLeadDays: 55,
      materialsZh: [
        "会议官方签证邀请函、论文录用通知与日程表",
        "中英文在读证明、导师/学校资助信与校内审批表",
        "近 6 个月银行流水与资金证明（可免费取消酒店单）",
        "护照首页、身份证复印件与英文简历",
      ],
      feeRmbEstimate: 1730,
    };
  }

  if (countryCode === "IE") {
    return {
      countryCode: "IE",
      countryNameZh: "爱尔兰（Short Stay Conference Visa · 非申根单签）",
      typicalConferences: "都柏林 ICSE / WWW / MM 等国际顶会",
      officialPortalLabel: "爱尔兰移民局 AVATS 在线签证系统",
      officialPortalUrl: "https://www.visas.inis.gov.ie/",
      processingWeeks: "约 4–6 周（注意：爱尔兰不属于申根区，不可凭申根签入境）",
      recommendedLeadDays: 55,
      materialsZh: [
        "AVATS 在线申请表签名打印件与会议官方邀请函",
        "学校英文在读/准假证明及导师经费资助函",
        "银行流水、覆盖全程的医疗保险与免费取消酒店单",
        "护照原件及历史签证复印件（经北京/上海/广州爱尔兰签证中心递交）",
      ],
      feeRmbEstimate: 720,
    };
  }

  if (countryCode === "IN") {
    return {
      countryCode: "IN",
      countryNameZh: "印度（Conference Visa 学术会议签）",
      typicalConferences: "班加罗尔 / 新德里 / 果阿国际会议",
      officialPortalLabel: "印度政府官方电子签 / 会议签门户",
      officialPortalUrl: "https://indianvisaonline.gov.in/",
      processingWeeks: "4–8 周（常须主办方协调印度内政/外交政治许可，务必提前 2 个月启动）",
      recommendedLeadDays: 65,
      materialsZh: [
        "会议官方签证邀请函与主办方政治许可批文（Political Clearance）",
        "学校英文在读/准假证明及导师资助函",
        "护照原件、电子照片、免费取消酒店单与往返机票预订单",
      ],
      feeRmbEstimate: 850,
    };
  }

  if (["AE", "TH", "MY", "BR", "MA", "BB"].includes(countryCode)) {
    const isBr = countryCode === "BR";
    const isMa = countryCode === "MA";
    return {
      countryCode,
      countryNameZh: isBr
        ? "巴西（中国普通护照 30 天互免签证 · 延至 2028-12-31）"
        : isMa
          ? "摩洛哥（中国普通护照免签入境 90 天）"
          : `${std.countryNameZh}（免签入境 30 天）`,
      typicalConferences: isBr ? "ICML-27 里约热内卢 · 拉美顶会" : `${std.cityScopeZh} 国际学术会议`,
      officialPortalLabel: isBr ? "巴西外交部官方公告" : "国家移民管理局出入境政策查询",
      officialPortalUrl: isBr ? "https://www.gov.br/mre/en" : "https://www.nia.gov.cn/",
      processingWeeks: isBr
        ? "30 天内学术会议/商务免签（超 30 天仍须办领馆签证 USD $80）"
        : "免签入境（但须提前 3–4 周走完本校因公出国审批）",
      recommendedLeadDays: 30,
      materialsZh: [
        "有效期 6 个月以上的有效护照与会议官方邀请函打印件",
        "本校盖章《因公出国（境）任务批件》与校内备案表",
        "往返机票行程单与可免费取消的酒店确认单（海关备查）",
        isBr || isMa ? "覆盖全程的境外医疗意外险（建议携带英文保单）" : "目的国电子入境卡（如马来西亚 MDAC）与旅游意外医疗险",
      ],
      feeRmbEstimate: 0,
    };
  }

  if (countryCode === "HK" || countryCode === "MO") {
    const label = countryCode === "MO" ? "中国澳门" : "中国香港";
    return {
      countryCode,
      countryNameZh: `${label}（往来港澳通行证及赴${label}签注）`,
      typicalConferences: `${label}举办的国际学术会议`,
      officialPortalLabel: "国家移民管理局政务服务平台",
      officialPortalUrl: "https://s.nia.gov.cn/",
      processingWeeks: "因公赴港澳批件与签注约 2–4 周",
      recommendedLeadDays: 30,
      materialsZh: [
        `有效《因公往来港澳通行证》及赴${label}学术签注（勿混用旅游签注）`,
        "会议官方邀请函与论文录用通知",
        "学校/院系因公赴港澳审批批件",
        "酒店预订确认单（支持报销水单）与会议注册 Invoice",
      ],
      feeRmbEstimate: 120,
    };
  }

  if (countryCode === "TW") {
    return {
      countryCode: "TW",
      countryNameZh: "中国台湾（大陆居民往来台湾通行证 + 学术专业入台证）",
      typicalConferences: "台北 / 新竹 / 高雄 / 台南举办的国际学术会议",
      officialPortalLabel: "国家移民管理局 / 高校港澳台办审批指引",
      officialPortalUrl: "https://s.nia.gov.cn/",
      processingWeeks: "入台证 + 校/省台办批件与通行证签注通常需 6–8 周",
      recommendedLeadDays: 60,
      materialsZh: [
        "台湾会议主办方代为申请并核发的「专业学术交流入台证」",
        "有效《大陆居民往来台湾通行证》及对应赴台学术签注（非港澳通行证）",
        "高校港澳台办及省市台办出具的因公赴台批件",
        "会议官方邀请函、行程日程与可免费取消酒店单",
      ],
      feeRmbEstimate: 380,
    };
  }

  if (countryCode === "CN") {
    return {
      countryCode: "CN",
      countryNameZh: "中国内地（国内参会 · 无需签证）",
      typicalConferences: "中国内地举办的国际学术会议",
      officialPortalLabel: "高校国内学术会议差旅审批",
      officialPortalUrl: "https://www.ccf.org.cn/",
      processingWeeks: "无需办理签证，会前 1–2 周完成校内出差备案即可",
      recommendedLeadDays: 14,
      materialsZh: [
        "会议录用通知与正式注册缴费凭证（索取增值税电子普通发票）",
        "导师/课题组出差审批单（校财务系统填报）",
        "往返高铁/国内机票电子客票发票与酒店增值税发票",
      ],
      feeRmbEstimate: 0,
    };
  }

  if (countryCode === "XX") {
    return {
      countryCode: "XX",
      countryNameZh: "线上参会 / 地点待官宣",
      typicalConferences: "线上或举办地待定国际学术会议",
      officialPortalLabel: "大会官网最新通知",
      officialPortalUrl: "https://www.ccf.org.cn/",
      processingWeeks: "待大会官宣线下城市后再确认签证要求",
      recommendedLeadDays: 21,
      materialsZh: [
        "会议官方录用通知与注册缴费 Invoice",
        "留意组委会关于线下场馆或线上汇报形式的最新邮件",
      ],
      feeRmbEstimate: 0,
    };
  }

  const isEvisa = ["VN", "TR", "KH", "ID", "EG"].includes(countryCode);
  return {
    countryCode,
    countryNameZh: `${std.countryNameZh}（${isEvisa ? "电子签 / 落地签" : "短期学术商务签证"}）`,
    typicalConferences: `${std.cityScopeZh} 国际学术会议`,
    officialPortalLabel: `${std.countryNameZh}驻华使领馆 / 官方签证门户`,
    officialPortalUrl: "https://cs.mfa.gov.cn/",
    processingWeeks: isEvisa ? "在线电子签常规 3–10 个工作日（建议提前 3–4 周办理）" : "常规约 3–6 周（建议提前 6–8 周启动，具体以驻华使领馆官网为准）",
    recommendedLeadDays: isEvisa ? 30 : 55,
    materialsZh: [
      "有效期 6 个月以上的护照与会议官方签证邀请函",
      "学校英文在读/在职证明、导师资助信与校内因公批件",
      "可免费取消的英文酒店预订单、往返机票行程单与境外医疗险",
      "近 3–6 个月银行流水（如持有有效美/加/申根多次签请先核对是否享受有条件免签或电子签简化）",
    ],
    feeRmbEstimate: isEvisa ? 320 : 750,
  };
}

// =====================================================================
// 目的国消费物价、当地美食与会后游玩指南
// =====================================================================
const REGION_CITY_GUIDES: Partial<Record<CountryCode, DestinationCityGuide>> = {
  CA: {
    livingCostSummaryZh: "蒙特利尔/温哥华简餐约 CAD $18–26（税前+15%税+15%小费约 ¥120–165），地铁单程 CAD $3.75。",
    localFoodsZh: ["蒙特利尔烟熏肉三明治（Schwartz's）", "经典肉汁芝士薯条（Poutine）", "圣维亚特尔现烤贝果（St-Viateur Bagel）", "枫糖甜品与唐人街粤菜/面馆"],
    halfDayTripsZh: ["蒙特利尔老港与圣母大教堂（会场步行 10 分钟）", "皇家山观景台俯瞰全城日落", "地下城 RESO 32 公里恒温商圈"],
    practicalTipsZh: ["2 月地面易结黑冰，鞋底防滑比厚度更重要", "餐厅堂食习惯给 15% 税前小费，柜台外带可点 No Tip"],
  },
  US: {
    livingCostSummaryZh: "美国快餐/食堂约 $14–22，堂食正餐含税与 18% 小费约 $28–45，Uber/地铁按城计费。",
    localFoodsZh: ["当地精酿与美式汉堡（In-N-Out / Shake Shack）", "墨西哥塔可与波奇饭（高性价比抗饿）", "中餐馆与亚洲超市热食区"],
    halfDayTripsZh: ["市中心博物馆/艺术馆区（凭学生证多享折扣）", "主办城大学校园交流（如临近名校实验室顺访）", "城市地标公园与步行街"],
    practicalTipsZh: ["酒店入住多收 $50–$100/晚实体芯片信用卡预授权押金", "夜晚尽量避开偏僻街区独行，优先结伴打车回酒店"],
  },
  AT: {
    livingCostSummaryZh: "维也纳简餐/咖啡馆约 €14–22，公共交通 72 小时通票约 €17.1，治安极佳。",
    localFoodsZh: ["维也纳炸牛排（Wiener Schnitzel）", "百年咖啡馆萨赫蛋糕（Sacher Torte）", "烤猪排与多瑙河畔啤酒屋"],
    halfDayTripsZh: ["美泉宫与贝尔维尤宫（克里姆特《吻》）", "金色大厅 / 国家歌剧院站票体验（仅 €10+）", "圣斯蒂芬大教堂与多瑙岛散步"],
    practicalTipsZh: ["周日几乎所有超市和商场停业，周六提前买好水和零食", "地铁无闸机但高频抽查逃票，务必先打票激活"],
  },
  SG: {
    livingCostSummaryZh: "新加坡熟食中心（Hawker Centre）一餐仅 SGD $5–9（约 ¥28–50），地铁刷 Visa/Mastercard 直接拍卡进站。",
    localFoodsZh: ["麦士威/老巴刹海南鸡饭与沙爹", "松发肉骨茶与辣椒螃蟹", "亚坤咖椰吐司配南洋 Kopi"],
    halfDayTripsZh: ["滨海湾花园云雾林与超级树灯光秀（会场附近）", "圣淘沙海滩与鱼尾狮公园夜景", "新加坡国立大学 (NUS) / 南洋理工 (NTU) 顺访"],
    practicalTipsZh: ["室外常年 30°C+ 但会场空调极冷（19°C），务必随身带薄外套", "地铁车厢内严禁饮食与饮水，违规高额罚款"],
  },
  GB: {
    livingCostSummaryZh: "伦敦简餐约 £12–20，地铁/公交支持非接触 Visa/Mastercard 直接拍卡且每日自动封顶。",
    localFoodsZh: ["Borough Market 集市海鲜烩饭与小吃", "英式炸鱼薯条与周日烤肉（Sunday Roast）", "中国城粤式烧腊与平价日料 Pret/Itsu"],
    halfDayTripsZh: ["大英博物馆与国家美术馆（均免费预约入场）", "泰晤士河畔步行（大本钟 → 塔桥）", "牛津/剑桥火车 1 小时周末一日学术游"],
    practicalTipsZh: ["伦敦为英标三孔大插头，提前备转换器", "常有阵雨，随身放一把抗风折叠伞"],
  },
  JP: {
    livingCostSummaryZh: "东京拉面/定食约 ¥1,000–1,600（约 ¥48–78 人民币），便利店热食极丰盛，无需给小费。",
    localFoodsZh: ["筑地场外市场海鲜丼与寿司", "一兰/无敌家拉面与日式烧肉", "银座/新宿居酒屋串烧与抹茶甜品"],
    halfDayTripsZh: ["浅草寺、秋叶原与涩谷 Sky 日落", "东京大学本乡校区（安田讲堂与红门）", "镰仓海边电车周末半日游"],
    practicalTipsZh: ["iPhone 钱包可直接添加电子西瓜卡（Suica），地铁与便利店全通", "室内/电车通话需静音，备少量日元现金用于小店"],
  },
  BR: {
    livingCostSummaryZh: "里约 Barra da Tijuca 简餐约 BRL R$40–75（约 ¥50–90），Uber 打车性价比极高（常规短途 R$15–35）。",
    localFoodsZh: ["巴西窑烤自助（Churrascaria，如 Fogo de Chão）", "巴西黑豆饭（Feijoada）与芝士面包球（Pão de Queijo）", "现榨巴西莓碗（Açaí Bowl）与新鲜热带果汁"],
    halfDayTripsZh: ["基督山救世主像（Cristo Redentor）与糖面包山缆车日落", "Barra da Tijuca 海滩步道与科帕卡巴纳海岸线", "里约植物园（Jardim Botânico）与塞勒隆阶梯"],
    practicalTipsZh: ["在里约日常出行优先使用 Uber（直接刷绑定外币卡，避免路边挥手拦车）", "外出不露大额现金与贵重手机挂饰，7–8 月为南半球干爽冬春交界季（18°C–25°C）极舒适"],
  },
  HK: {
    livingCostSummaryZh: "湾仔/铜锣湾茶餐厅简餐约 HK$55–90，港铁与机场快线均支持支付宝/微信乘车码或拍 Visa/Mastercard。",
    localFoodsZh: ["湾仔老字号烧鹅与云吞面（再兴烧腊/甘牌）", "港式丝袜奶茶、菠萝油与点心早茶", "铜锣湾与中环地道车仔面及甜品糖水"],
    halfDayTripsZh: ["太平山顶缆车俯瞰维多利亚港全景", "湾仔海滨长廊与天星小轮渡海赴尖沙咀", "香港大学 (HKU) / 港中文 (CUHK) / 港科大 (HKUST) 学术顺访"],
    practicalTipsZh: ["港铁已全面支持 Visa/Mastercard/银联非接拍卡及微信/支付宝乘车码，无需另买八达通", "酒店与会场冷气偏低，随身备一件轻薄长袖外套"],
  },
  AU: {
    livingCostSummaryZh: "悉尼/墨尔本简餐约 AUD $18–28，机场线与地铁公交全程支持 Visa/Mastercard 非接拍卡进出站。",
    localFoodsZh: ["悉尼鱼市场（Sydney Fish Market）现开生蚝与海鲜拼盘", "澳白咖啡（Flat White）与早午餐 Brunch 文化", "唐人街/达令港亚洲料理与澳式牛排"],
    halfDayTripsZh: ["悉尼歌剧院、皇家植物园与海港大桥步道", "邦迪至库吉（Bondi to Coogee）海岸悬崖徒步", "悉尼大学 (USYD) / UNSW 校园交流"],
    practicalTipsZh: ["12 月为南半球盛夏（紫外线极强），务必准备 SPF50+ 防晒霜与墨镜", "澳大利亚入境对食品、肉类与植物检疫极严，切勿携带肉干/水果/种子"],
  },
  CN: {
    livingCostSummaryZh: "国内一线/省会城市餐饮丰俭由人（¥30–100/餐），全程支付宝/微信支付与高铁无缝衔接。",
    localFoodsZh: ["主办城市地道老字号小吃", "周边高校食堂与学术聚餐菜馆"],
    halfDayTripsZh: ["城市博物馆与历史街区", "与同领域课题组师生线下约饭交流"],
    practicalTipsZh: ["国内会议务必要求注册系统与酒店开具「抬头+税号」准确的增值税电子普通发票"],
  },
};

export function resolveCityGuide(countryCode: CountryCode, cityZh: string): DestinationCityGuide {
  const exact = REGION_CITY_GUIDES[countryCode];
  if (exact) return exact;
  const std = OFFICIAL_COUNTRY_STANDARDS[countryCode];
  return {
    livingCostSummaryZh: `${cityZh}（${std.countryNameZh}）法定伙食+公杂基准为 ${std.currencySymbol}${std.food + std.incidental}/天，简餐与公共交通丰俭由人。`,
    localFoodsZh: [`${cityZh}本地特色餐厅与历史市集`, "高性价比简餐/超市热食与当地咖啡馆", "中餐馆与亚洲超市补给点"],
    halfDayTripsZh: [`${cityZh}老城区与城市核心博物馆`, "主办地知名高校实验室/校园顺访", "会场周边步行友好地标与夜景路线"],
    practicalTipsZh: ["境外消费优先使用免货币转换费的实体芯片 Visa/Mastercard", "离线保存会议邀请函、酒店确认单与注册 Paid Invoice PDF 备用"],
  };
}

// =====================================================================
// 动态会议剧本解析器（让全部 656 届 CCF 会议皆可进入全屏地图工作台！）
// =====================================================================
function addDaysIso(iso: string, delta: number): string {
  const d = new Date(iso + "T00:00:00Z");
  if (Number.isNaN(d.getTime())) return iso;
  d.setUTCDate(d.getUTCDate() + delta);
  return d.toISOString().slice(0, 10);
}

function resolveCityAirportIata(entry: CcfCatalogEntry): string {
  const hay = `${entry.cityZh} ${entry.placeRaw}`.toLowerCase();
  const table: Array<[RegExp, string]> = [
    [/洛杉矶|橙县|los angeles|anaheim|huntington|irvine|santa barbara/, "LAX"],
    [/旧金山|硅谷|san francisco|santa clara|san jose|oakland|palo alto|menlo park|monterey|santa cruz/, "SFO"],
    [/纽约|新布朗斯维克|new york|brooklyn|new brunswick/, "JFK"],
    [/西雅图|seattle|bellevue|renton/, "SEA"],
    [/波士顿|普罗维登斯|boston|providence/, "BOS"],
    [/芝加哥|chicago/, "ORD"],
    [/华盛顿|arlington|alexandria|college park|washington/, "IAD"],
    [/丹佛|博尔德|denver|boulder|fort collins/, "DEN"],
    [/圣地亚哥|san diego/, "SAN"],
    [/奥斯汀|austin/, "AUS"],
    [/达拉斯|dallas|richardson/, "DFW"],
    [/迈阿密|佛州|miami|orlando|boca raton|west palm/, "MIA"],
    [/拉斯维加斯|las vegas/, "LAS"],
    [/亚特兰大|atlanta/, "ATL"],
    [/檀香山|honolulu|hawaii/, "HNL"],
    [/底特律|安娜堡|detroit|ann arbor/, "DTW"],
    [/温哥华|vancouver/, "YVR"],
    [/多伦多|滑铁卢|toronto|waterloo|kingston/, "YYZ"],
    [/蒙特利尔|montreal|montréal/, "YUL"],
    [/卡尔加里|班夫|calgary|banff/, "YYC"],
    [/伦敦|牛津|剑桥|london|oxford|cambridge|egham|brighton/, "LHR"],
    [/爱丁堡|格拉斯哥|edinburgh|glasgow/, "EDI"],
    [/曼彻斯特|利物浦|谢菲尔德|manchester|liverpool|sheffield|nottingham/, "MAN"],
    [/巴黎|里尔|雷恩|paris|lille|rennes/, "CDG"],
    [/里昂|图卢兹|波尔多|尼斯|lyon|toulouse|bordeaux|nice/, "LYS"],
    [/法兰克福|波恩|亚琛|frankfurt|bonn|aachen|saarbr/, "FRA"],
    [/慕尼黑|斯图加特|munich|stuttgart|karlsruhe/, "MUC"],
    [/柏林|德累斯顿|汉诺威|berlin|dresden|hannover|hamburg/, "BER"],
    [/维也纳|vienna/, "VIE"],
    [/罗马|那不勒斯|rome|naples|napoli/, "FCO"],
    [/米兰|都灵|威尼斯|佛罗伦萨|博洛尼亚|milan|turin|venice|florence|bologna|trento|padua/, "MXP"],
    [/巴塞罗那|barcelona|tarragona/, "BCN"],
    [/马德里|madrid|valencia|seville|bilbao/, "MAD"],
    [/阿姆斯特丹|马斯特里赫特|amsterdam|maastricht|eindhoven|leiden|nijmegen/, "AMS"],
    [/苏黎世|瑞士|zurich|zürich|geneva|lausanne|basel/, "ZRH"],
    [/布鲁塞尔|brussels|antwerp|ghent|leuven/, "BRU"],
    [/里斯本|lisbon|porto/, "LIS"],
    [/都柏林|dublin/, "DUB"],
    [/布拉格|prague/, "PRG"],
    [/布达佩斯|budapest/, "BUD"],
    [/斯德哥尔摩|stockholm/, "ARN"],
    [/哥本哈根|copenhagen/, "CPH"],
    [/赫尔辛基|塔林|helsinki|tallinn/, "HEL"],
    [/奥斯陆|特隆赫姆|oslo|trondheim/, "OSL"],
    [/雅典|athens/, "ATH"],
    [/伊斯坦布尔|istanbul/, "IST"],
    [/新加坡|singapore/, "SIN"],
    [/东京|tokyo|yokohama/, "HND"],
    [/大阪|京都|osaka|kyoto|kobe|nara/, "KIX"],
    [/首尔|seoul|incheon|suwon/, "ICN"],
    [/釜山|大邱|busan|daegu|jeju/, "PUS"],
    [/悉尼|sydney/, "SYD"],
    [/墨尔本|melbourne|brisbane|cairns/, "MEL"],
    [/奥克兰|惠灵顿|auckland|wellington/, "AKL"],
    [/迪拜|dubai|abu dhabi/, "DXB"],
    [/曼谷|bangkok/, "BKK"],
    [/吉隆坡|kuala lumpur/, "KUL"],
    [/河内|岘港|hanoi|danang|ho chi minh/, "HAN"],
    [/班加罗尔|新德里|bangalore|bengaluru|delhi/, "BLR"],
    [/里约|rio|riocentro/, "GIG"],
    [/圣保罗|brazil|paulo/, "GRU"],
    [/墨西哥|mexico|cancun/, "MEX"],
    [/马拉喀什|拉巴特|morocco|rabat|marrak/, "CMN"],
    [/中国香港|hong kong/, "HKG"],
    [/中国澳门|macau|macao/, "MFM"],
    [/中国台北|taipei|taiwan/, "TPE"],
    [/北京|beijing/, "PEK"],
    [/上海|苏州|shanghai|suzhou/, "PVG"],
    [/深圳|shenzhen/, "SZX"],
    [/广州|佛山|guangzhou|foshan/, "CAN"],
    [/珠海|横琴|zhuhai|hengqin/, "ZUH"],
    [/杭州|宁波|hangzhou|ningbo/, "HGH"],
    [/南京|镇江|nanjing|zhenjiang/, "NKG"],
    [/武汉|wuhan/, "WUH"],
    [/成都|chengdu/, "TFU"],
    [/西安|xi'?an/, "XIY"],
    [/厦门|xiamen/, "XMN"],
    [/福州|fuzhou/, "FOC"],
    [/沈阳|shenyang/, "SHE"],
    [/哈尔滨|harbin/, "HRB"],
    [/合肥|hefei/, "HFE"],
    [/济南|jinan/, "TNA"],
    [/青岛|qingdao/, "TAO"],
    [/大连|dalian/, "DLC"],
    [/贵阳|guiyang/, "KWE"],
    [/昆明|kunming/, "KMG"],
    [/郑州|洛阳|zhengzhou|luoyang/, "CGO"],
    [/乌鲁木齐|urumqi/, "URC"],
  ];
  for (const [re, iata] of table) {
    if (re.test(hay)) return iata;
  }
  const byCountry: Partial<Record<CountryCode, string>> = {
    US: "JFK", CA: "YYZ", GB: "LHR", DE: "FRA", FR: "CDG", IT: "FCO", ES: "MAD", NL: "AMS",
    CH: "ZRH", AT: "VIE", JP: "HND", KR: "ICN", SG: "SIN", AU: "SYD", NZ: "AKL", CN: "PVG",
    HK: "HKG", AE: "DXB", TH: "BKK", MY: "KUL", VN: "HAN", IN: "DEL", BR: "GRU", MX: "MEX",
    MA: "CMN", TR: "IST", HU: "BUD", HR: "ZAG", NO: "OSL", IS: "KEF", EE: "TLL", CY: "LCA",
    ID: "DPS", AR: "EZE", ZA: "CPT", KH: "SAI", CR: "SJO", XX: "INT",
  };
  return byCountry[entry.countryCode] ?? "INT";
}

function buildDynamicRoutes(entry: CcfCatalogEntry, destNodeId: string, destIata: string): RouteSnapshot[] {
  const isDomesticCn = entry.countryCode === "CN";
  const isAmericas = entry.countryCode === "US" || entry.countryCode === "CA" || entry.countryCode === "MX" || entry.countryCode === "BR" || entry.countryCode === "AR" || entry.countryCode === "CR";
  const isAsiaShort = ["JP", "KR", "SG", "TH", "MY", "HK", "CN", "VN", "KH", "ID"].includes(entry.countryCode);
  const isOceania = entry.countryCode === "AU" || entry.countryCode === "NZ";
  const hemi: "pacific" | "atlantic" = isAmericas || isAsiaShort || isOceania ? "pacific" : "atlantic";

  if (isDomesticCn) {
    return [
      {
        id: `cn-pek-ca-${entry.id}`,
        titleZh: `国内航班 / 高铁直达 · 经北京枢纽赴${entry.cityZh}`,
        shortTitleZh: `北京直飞/高铁赴${entry.cityZh}`,
        gateway: "PEK",
        carrierCodes: ["CA"],
        carrierType: "domestic",
        transitCountries: [],
        routingHemisphere: "pacific",
        stops: 0,
        minLayoverMins: 0,
        priceStandardCny: 1380,
        priceStudentCny: 1260,
        outboundHours: 3.0,
        returnHours: 3.0,
        outboundDurationLabel: "约 3h",
        returnDurationLabel: "约 3h",
        includesCheckedBag: true,
        arrivesCheckinDay: true,
        baggageNoteZh: "国内航班/高铁直接开具电子客票或铁路电子发票，无需外航审批",
        visaSummaryZh: "中国内地举办，无需办理签证",
        outboundPath: ["PEK", destNodeId],
        returnPath: [destNodeId, "PEK"],
        outboundLegs: [{ from: "PEK", to: destIata, carrier: "CA", timeLabel: "高频直达", noteZh: `直飞或复兴号高铁直达${entry.cityZh}，凭证直接用于国内差旅报销` }],
        returnLegs: [{ from: destIata, to: "PEK", carrier: "CA", timeLabel: "会后返程", noteZh: "保留铁路电子客票/电子行程单即可报销" }],
      },
      {
        id: `cn-pvg-mu-${entry.id}`,
        titleZh: `国内航班 / 高铁直达 · 经华东上海枢纽赴${entry.cityZh}`,
        shortTitleZh: `上海直飞/高铁赴${entry.cityZh}`,
        gateway: "PVG",
        carrierCodes: ["MU"],
        carrierType: "domestic",
        transitCountries: [],
        routingHemisphere: "pacific",
        stops: 0,
        minLayoverMins: 0,
        priceStandardCny: 1280,
        priceStudentCny: 1180,
        outboundHours: 2.6,
        returnHours: 2.6,
        outboundDurationLabel: "约 2h 40m",
        returnDurationLabel: "约 2h 40m",
        includesCheckedBag: true,
        arrivesCheckinDay: true,
        baggageNoteZh: "长三角优先高铁直达，无需提前 2 小时机场值机",
        visaSummaryZh: "中国内地举办，无需办理签证",
        outboundPath: ["PVG", destNodeId],
        returnPath: [destNodeId, "PVG"],
        outboundLegs: [{ from: "PVG", to: destIata, carrier: "MU", timeLabel: "高频直达", noteZh: `华东方向高铁或东航直达${entry.cityZh}` }],
        returnLegs: [{ from: destIata, to: "PVG", carrier: "MU", timeLabel: "会后返程", noteZh: "返程班次密集，无需办理签证手续" }],
      },
      {
        id: `cn-can-cz-${entry.id}`,
        titleZh: `国内航班 / 高铁直达 · 经华南广州枢纽赴${entry.cityZh}`,
        shortTitleZh: `广州直飞/高铁赴${entry.cityZh}`,
        gateway: "CAN",
        carrierCodes: ["CZ"],
        carrierType: "domestic",
        transitCountries: [],
        routingHemisphere: "pacific",
        stops: 0,
        minLayoverMins: 0,
        priceStandardCny: 1320,
        priceStudentCny: 1210,
        outboundHours: 2.8,
        returnHours: 2.8,
        outboundDurationLabel: "约 2h 50m",
        returnDurationLabel: "约 2h 50m",
        includesCheckedBag: true,
        arrivesCheckinDay: true,
        baggageNoteZh: "华南方向高铁/南航直达，国内报销流程简便",
        visaSummaryZh: "中国内地举办，无需办理签证",
        outboundPath: ["CAN", destNodeId],
        returnPath: [destNodeId, "CAN"],
        outboundLegs: [{ from: "CAN", to: destIata, carrier: "CZ", timeLabel: "高频直达", noteZh: `广州白云或高铁枢纽直达${entry.cityZh}` }],
        returnLegs: [{ from: destIata, to: "CAN", carrier: "CZ", timeLabel: "会后返程", noteZh: "无需外事审批，常规国内出差单即可" }],
      },
    ];
  }

  const basePrice =
    entry.countryCode === "HK"
      ? 1850
      : isAsiaShort
        ? 3400
        : isOceania
          ? 6400
          : isAmericas
            ? 8900
            : 6600;
  const baseHours =
    entry.countryCode === "HK"
      ? 3.2
      : isAsiaShort
        ? 5.5
        : isOceania
          ? 11.5
          : isAmericas
            ? 17.5
            : 12.5;
  const visaNote =
    entry.countryCode === "US"
      ? "需有效美国 B1/B2 签证"
      : entry.countryCode === "XX"
        ? "线上参会或举办地待官宣"
        : `全程免美签直达或非美中转赴${entry.cityZh}`;

  return [
    {
      id: `pek-ca-${entry.id}`,
      titleZh: `北京首都 PEK → 国航 CA 赴${entry.cityZh}`,
      shortTitleZh: "北京国航 CA",
      gateway: "PEK",
      carrierCodes: ["CA"],
      carrierType: "domestic",
      transitCountries: [],
      routingHemisphere: hemi,
      stops: isAsiaShort ? 0 : 1,
      minLayoverMins: 150,
      priceStandardCny: Math.round(basePrice * 1.06),
      priceStudentCny: Math.round(basePrice * 0.96),
      outboundHours: Number(baseHours.toFixed(1)),
      returnHours: Number((baseHours + 0.8).toFixed(1)),
      outboundDurationLabel: `${Math.round(baseHours)}h 20m`,
      returnDurationLabel: `${Math.round(baseHours + 1)}h 10m`,
      includesCheckedBag: true,
      arrivesCheckinDay: true,
      baggageNoteZh: "含 23kg 免费托运行李（国内航司免外航审批）",
      visaSummaryZh: visaNote,
      outboundPath: ["PEK", destNodeId],
      returnPath: [destNodeId, "PEK"],
      outboundLegs: [
        { from: "PEK", to: destIata, carrier: "CA", timeLabel: "白天/晚班参考", noteZh: `国航主干线赴${entry.cityZh}（支持政府采购机票网出票）` },
      ],
      returnLegs: [
        { from: destIata, to: "PEK", carrier: "CA", timeLabel: "会后次日参考", noteZh: "国航返京，便于衔接国内高铁/联程" },
      ],
    },
    {
      id: `pvg-mu-${entry.id}`,
      titleZh: `上海浦东 PVG → 东航 MU 赴${entry.cityZh}`,
      shortTitleZh: "浦东东航 MU",
      gateway: "PVG",
      carrierCodes: ["MU"],
      carrierType: "domestic",
      transitCountries: [],
      routingHemisphere: hemi,
      stops: isAsiaShort ? 0 : 1,
      minLayoverMins: 140,
      priceStandardCny: Math.round(basePrice * 1.03),
      priceStudentCny: Math.round(basePrice * 0.94),
      outboundHours: Number((baseHours + 0.3).toFixed(1)),
      returnHours: Number((baseHours + 1.0).toFixed(1)),
      outboundDurationLabel: `${Math.round(baseHours)}h 40m`,
      returnDurationLabel: `${Math.round(baseHours + 1)}h 20m`,
      includesCheckedBag: true,
      arrivesCheckinDay: true,
      baggageNoteZh: "东航国内航司承运，学生认证常见 2 件托运行李额度",
      visaSummaryZh: visaNote,
      outboundPath: ["PVG", destNodeId],
      returnPath: [destNodeId, "PVG"],
      outboundLegs: [
        { from: "PVG", to: destIata, carrier: "MU", timeLabel: "午后/晚班参考", noteZh: `东航由上海浦东飞赴${entry.cityZh}` },
      ],
      returnLegs: [
        { from: destIata, to: "PVG", carrier: "MU", timeLabel: "会后返程参考", noteZh: "落地浦东可经市域机场线 40 分钟转虹桥高铁" },
      ],
    },
    {
      id: `can-cz-${entry.id}`,
      titleZh: `广州白云 CAN → 南航 CZ 赴${entry.cityZh}`,
      shortTitleZh: "广州南航 CZ",
      gateway: "CAN",
      carrierCodes: ["CZ"],
      carrierType: "domestic",
      transitCountries: [],
      routingHemisphere: hemi,
      stops: isAsiaShort ? 0 : 1,
      minLayoverMins: 160,
      priceStandardCny: Math.round(basePrice * 1.0),
      priceStudentCny: Math.round(basePrice * 0.91),
      outboundHours: Number((baseHours + 0.8).toFixed(1)),
      returnHours: Number((baseHours + 1.3).toFixed(1)),
      outboundDurationLabel: `${Math.round(baseHours + 1)}h 00m`,
      returnDurationLabel: `${Math.round(baseHours + 1.5)}h 30m`,
      includesCheckedBag: true,
      arrivesCheckinDay: true,
      baggageNoteZh: "南航国内航司承运，华南及京广沿线高校高铁赴穗极稳",
      visaSummaryZh: visaNote,
      outboundPath: ["CAN", destNodeId],
      returnPath: [destNodeId, "CAN"],
      outboundLegs: [
        { from: "CAN", to: destIata, carrier: "CZ", timeLabel: "日间/夜班参考", noteZh: `南航由广州白云飞赴${entry.cityZh}` },
      ],
      returnLegs: [
        { from: destIata, to: "CAN", carrier: "CZ", timeLabel: "会后返程参考", noteZh: "落地白云机场地铁 55 分钟直达广州南站" },
      ],
    },
    {
      id: `hkg-cx-${entry.id}`,
      titleZh: `香港赤鱲角 HKG → 国泰/外航联程赴${entry.cityZh}`,
      shortTitleZh: "香港联程 CX",
      gateway: "HKG",
      carrierCodes: ["CX"],
      carrierType: "foreign",
      transitCountries: [],
      routingHemisphere: hemi,
      stops: 0,
      minLayoverMins: 120,
      priceStandardCny: Math.round(basePrice * 0.94),
      priceStudentCny: Math.round(basePrice * 0.86),
      outboundHours: Number(Math.max(2.5, baseHours - 0.6).toFixed(1)),
      returnHours: Number(Math.max(2.5, baseHours).toFixed(1)),
      outboundDurationLabel: `${Math.max(2, Math.round(baseHours - 0.5))}h 30m`,
      returnDurationLabel: `${Math.max(2, Math.round(baseHours))}h 10m`,
      includesCheckedBag: true,
      arrivesCheckinDay: true,
      baggageNoteZh: "持护照+联程机票免港澳通行证过境香港；公费选外航须附事前说明",
      visaSummaryZh: visaNote,
      outboundPath: ["HKG", destNodeId],
      returnPath: [destNodeId, "HKG"],
      outboundLegs: [
        { from: "HKG", to: destIata, carrier: "CX", timeLabel: "高频直飞参考", noteZh: `香港国际机场直飞/高效中转赴${entry.cityZh}` },
      ],
      returnLegs: [
        { from: destIata, to: "HKG", carrier: "CX", timeLabel: "会后返港参考", noteZh: "落地香港可经西九龙高铁或跨境巴返内地" },
      ],
    },
  ];
}

function buildDynamicHotels(entry: CcfCatalogEntry): HotelOption[] {
  const std = resolveCityAdjustedStandard(entry.countryCode, entry.cityZh, entry.placeRaw);
  const isDomesticCn = entry.countryCode === "CN";
  const approxUsd =
    std.currency === "USD"
      ? std.lodging
      : std.currency === "EUR"
        ? Math.round(std.lodging * 1.08)
        : std.currency === "GBP"
          ? Math.round(std.lodging * 1.27)
          : std.currency === "JPY"
            ? Math.round(std.lodging * 0.0067)
            : std.currency === "CHF"
              ? Math.round(std.lodging * 1.13)
              : std.currency === "HKD"
                ? Math.round(std.lodging * 0.128)
                : Math.round(std.lodging / 7.25);

  const capLabel = `${std.currencySymbol}${std.lodging}/晚`;
  if (isDomesticCn) {
    return [
      {
        id: `${entry.id}-ht-compliant`,
        name: `${entry.cityZh}会场步行圈 · 品质连锁酒店（参考档位）`,
        address: `${entry.cityZh} — 会场步行 5 分钟圈`,
        lat: entry.lat + 0.0022,
        lng: entry.lng - 0.003,
        walkMeters: 380,
        walkMinutes: 5,
        indoorConnected: false,
        avgNightlyUsd: Math.max(42, Math.round(approxUsd * 0.85)),
        includesBreakfast: true,
        supportsSplitFolio: true,
        freeCancelNoteZh: "国内主流平台支持入住前免费取消",
        depositNoteZh: "支持支付宝/微信免押入住",
        tier: "value_chain",
        prosZh: `单住即可控制在${entry.cityZh}国内差旅上限（${capLabel}）以内，退房直接开具带学校税号的增值税电子普通发票。`,
        consZh: "参考档位价，正式预订前请结合大会官网协议价核对实时房价。",
      },
      {
        id: `${entry.id}-ht-hq`,
        name: `${entry.shortName} 会场官方协议酒店（参考档位）`,
        address: `${entry.cityZh} — 主会场同楼/正对面`,
        lat: entry.lat - 0.002,
        lng: entry.lng + 0.0032,
        walkMeters: 150,
        walkMinutes: 2,
        indoorConnected: false,
        avgNightlyUsd: Math.max(60, Math.round(approxUsd * 1.18)),
        includesBreakfast: true,
        supportsSplitFolio: true,
        freeCancelNoteZh: "大会协议房通常支持会前免费取消",
        depositNoteZh: "支持国内银行卡或微信/支付宝担保",
        tier: "conference_core",
        prosZh: `步行 2 分钟直达会场，交流方便；若略超本校国内差标（${capLabel}），双人合住分开发票即可完全合规。`,
        consZh: "协议房名额有限，建议确认录用后尽早预留。",
      },
      {
        id: `${entry.id}-ht-metro`,
        name: `${entry.cityZh}地铁直达 · 高性价比商务酒店（参考档位）`,
        address: `${entry.cityZh} — 地铁 2 站直达会场`,
        lat: entry.lat + 0.0045,
        lng: entry.lng + 0.0045,
        walkMeters: 1100,
        walkMinutes: 14,
        indoorConnected: false,
        avgNightlyUsd: Math.max(32, Math.round(approxUsd * 0.62)),
        includesBreakfast: false,
        supportsSplitFolio: true,
        freeCancelNoteZh: "支持入住前免费取消",
        depositNoteZh: "免押或轻量押金",
        tier: "budget_hostel",
        prosZh: "远低于国内差标上限，非常适合学生自费或控制课题经费。",
        consZh: "需乘坐 10–15 分钟地铁往返主会场。",
      },
    ];
  }

  return [
    {
      id: `${entry.id}-ht-compliant`,
      name: `${entry.cityZh}会场步行圈 · 合规商务连锁（参考档位）`,
      address: `${entry.placeRaw} — 会场步行 5 分钟圈`,
      lat: entry.lat + 0.0022,
      lng: entry.lng - 0.003,
      walkMeters: 380,
      walkMinutes: 5,
      indoorConnected: false,
      avgNightlyUsd: Math.max(55, Math.round(approxUsd * 0.86)),
      includesBreakfast: true,
      supportsSplitFolio: true,
      freeCancelNoteZh: "出签前请选「免费取消 + 到店付款」房型",
      depositNoteZh: "需实体外币芯片信用卡预授权押金",
      tier: "value_chain",
      prosZh: `单住即可控制在${std.cityScopeZh}法定上限（${capLabel}）以内，双人拼房再省一半；建议出签前选免费取消房型。`,
      consZh: "本条为按法定差标生成的参考档位，正式预订前请核对实时挂牌价。",
    },
    {
      id: `${entry.id}-ht-hq`,
      name: `${entry.shortName} 官方主会场合作酒店（参考档位）`,
      address: `${entry.placeRaw} — 会场主楼/正对面`,
      lat: entry.lat - 0.002,
      lng: entry.lng + 0.0032,
      walkMeters: 150,
      walkMinutes: 2,
      indoorConnected: false,
      avgNightlyUsd: Math.max(85, Math.round(approxUsd * 1.18)),
      includesBreakfast: false,
      supportsSplitFolio: true,
      freeCancelNoteZh: "大会协议房多支持会前 72h 免费取消",
      depositNoteZh: "需实体外币芯片卡押金担保",
      tier: "conference_core",
      prosZh: `紧邻主会场且社交便利；单住略超法定上限（${capLabel}），开启同性双人拼房并分开开具 50/50 报销账单即可合规。`,
      consZh: "会议官网开放协议房名额后极易售罄，论文录用后宜尽早锁免费取消名额。",
    },
    {
      id: `${entry.id}-ht-metro`,
      name: `${entry.cityZh}轨交直达 · 高性价比学生酒店（参考档位）`,
      address: `${entry.placeRaw} — 地铁 2–3 站直达会场`,
      lat: entry.lat + 0.0045,
      lng: entry.lng + 0.0045,
      walkMeters: 1100,
      walkMinutes: 14,
      indoorConnected: false,
      avgNightlyUsd: Math.max(42, Math.round(approxUsd * 0.62)),
      includesBreakfast: false,
      supportsSplitFolio: true,
      freeCancelNoteZh: "支持会前免费取消",
      depositNoteZh: "轻量押金",
      tier: "budget_hostel",
      prosZh: "显著低于国家上限，非常适合学生自费参会或校级定额资助精打细算。",
      consZh: "需乘坐 10–15 分钟地铁/公交往返主会场。",
    },
  ];
}

const DYNAMIC_PLAYBOOK_CACHE = new Map<string, ConferencePlaybook>();

function synthesizePlaybook(entry: CcfCatalogEntry): ConferencePlaybook {
  const cached = DYNAMIC_PLAYBOOK_CACHE.get(entry.id);
  if (cached) return cached;

  const std = resolveCityAdjustedStandard(entry.countryCode, entry.cityZh, entry.placeRaw);
  const destIata = resolveCityAirportIata(entry);
  const destNodeId = `DST_${entry.id.slice(0, 8).toUpperCase()}`;
  const isDomesticCn = entry.countryCode === "CN";
  const startMonth = Number(entry.startDate.slice(5, 7)) || 7;
  const effectiveMonth = entry.lat < -15 ? ((startMonth + 5) % 12) + 1 : startMonth;
  const isWinterHighLat = Math.abs(entry.lat) > 32 && (effectiveMonth <= 2 || effectiveMonth >= 11);
  const isCoolSouthWinter = entry.lat < -23 && (effectiveMonth <= 2 || effectiveMonth >= 11);
  const isTropical = Math.abs(entry.lat) < 20;
  const seasonProfile = isTropical
    ? "tropical_humid"
    : isWinterHighLat && !isCoolSouthWinter
      ? "extreme_winter_snow"
      : isCoolSouthWinter
        ? "mild_spring"
        : effectiveMonth >= 6 && effectiveMonth <= 8
          ? "warm_summer"
          : "mild_spring";
  const travelMeta = resolveCountryTravelMeta(entry.countryCode);

  const localCurrency: ConferencePlaybook["localTransit"]["currency"] =
    std.currency === "EUR"
      ? "EUR"
      : std.currency === "GBP"
        ? "GBP"
        : std.currency === "JPY"
          ? "JPY"
          : std.currency === "CHF"
            ? "CHF"
            : std.currency === "HKD"
              ? "HKD"
              : std.currency === "CNY"
                ? "CNY"
                : entry.countryCode === "CA"
                  ? "CAD"
                  : entry.countryCode === "SG"
                    ? "SGD"
                    : "USD";

  const pb: ConferencePlaybook = {
    id: entry.id,
    shortName: entry.shortName,
    fullName: entry.fullName,
    discipline: entry.subLabelZh,
    ccfRank: entry.ccfRank,
    countryCode: entry.countryCode,
    cityZh: entry.cityZh,
    cityEn: entry.placeRaw,
    venueName: `${entry.shortName} 主会场（${entry.placeRaw}）`,
    venueAddress: entry.placeRaw,
    venueLat: entry.lat,
    venueLng: entry.lng,
    airportIata: destIata,
    startDate: entry.startDate,
    endDate: entry.endDate,
    recommendedCheckin: addDaysIso(entry.startDate, -1),
    recommendedCheckout: addDaysIso(entry.endDate, 1),
    defaultNights: Math.max(
      4,
      Math.min(
        9,
        Math.round((Date.parse(entry.endDate + "T00:00:00Z") - Date.parse(entry.startDate + "T00:00:00Z")) / 86_400_000) + 2
      )
    ),
    earlyBirdDeadline: addDaysIso(entry.startDate, -50),
    officialUrl: entry.officialUrl,
    isDynamicGenerated: true,
    registrationUsd: {
      studentEarly: entry.ccfRank === "A" ? 450 : 380,
      studentLate: entry.ccfRank === "A" ? 600 : 500,
      regularEarly: entry.ccfRank === "A" ? 850 : 720,
    },
    climate: {
      avgLowC: isTropical ? 24 : isCoolSouthWinter ? 7 : isWinterHighLat ? -2 : 14,
      avgHighC: isTropical ? 32 : isCoolSouthWinter ? 15 : isWinterHighLat ? 6 : 25,
      seasonProfile,
      dressCodeZh: isCoolSouthWinter
        ? "当地正值南半球冬季（早晚湿冷），建议带防风保暖外套、薄毛衣与防雨鞋。"
        : isWinterHighLat
          ? "室外防风保暖外套，室内会场暖气充足建议叠穿卫衣/衬衫。"
          : isTropical
            ? "室外清爽透气体恤，会场冷气偏低建议随身带一件薄长袖开衫。"
            : "商务休闲叠穿，随身备轻便防风防雨外套与舒适步行鞋。",
      summaryZh: `${entry.dateLabel} · ${entry.placeRaw}，已自动匹配对应季节出行穿搭与打包清单。`,
    },
    localTransit: {
      expressName: `${entry.cityZh}机场快线 / 轨交`,
      fareLocal: localCurrency === "JPY" ? 1200 : localCurrency === "CNY" ? 30 : localCurrency === "HKD" ? 100 : 12,
      currency: localCurrency,
      durationLabel: "约 35–55 分钟",
      perkZh: "优先使用地铁/机场快线直达市区，保留交通票据或刷卡记录。",
      stopName: `${entry.cityZh}市中心轨交站`,
      stopLat: entry.lat - 0.0035,
      stopLng: entry.lng - 0.0025,
    },
    taxAndTip: {
      salesTaxPct: entry.countryCode === "US" || entry.countryCode === "CA" ? 10 : 0,
      currency: localCurrency,
      dineInOptions: isDomesticCn || entry.countryCode === "JP" || entry.countryCode === "KR" ? [0] : entry.countryCode === "US" || entry.countryCode === "CA" ? [15, 18, 20] : [0, 5, 10],
      tipBasisZh: isDomesticCn
        ? "国内餐饮明码标价，无需额外支付消费税或小费。"
        : entry.countryCode === "US" || entry.countryCode === "CA"
          ? "北美堂食习惯按税前金额给 15%–18% 小费，外带柜台可不给。"
          : "当地餐厅标价多已含税与服务费，通常无需额外支付高额小费。",
    },
    emergency: {
      police: travelMeta.emergencyPolice,
      consulateName:
        entry.countryCode === "HK"
          ? "外交部驻香港特派员公署领事保护"
          : entry.countryCode === "MO"
            ? "外交部驻澳门特派员公署领事保护"
            : entry.countryCode === "TW"
              ? "高校港澳台办 / 海协会应急联络"
              : `中国驻${std.countryNameZh}使领馆领保应急`,
      consulatePhone:
        entry.countryCode === "HK"
          ? "+852-2106-6869（本地报警/急救拨 999）"
          : entry.countryCode === "MO"
            ? "+853-6688-8353（本地报警/急救拨 999）"
            : "详见领事直通车小程序或使馆官网",
      mfaHotline: "+86-10-12308",
      safetyNoteZh: "重要证件（护照/批件/邀请函）拍照留云端与离线副本，晚间避免独行偏僻街道。",
      diningNoteZh: resolveCityGuide(entry.countryCode, entry.cityZh).livingCostSummaryZh,
    },
    cityGuide: resolveCityGuide(entry.countryCode, entry.cityZh),
    grants: [
      {
        type: "student_volunteer",
        titleZh: `${entry.shortName} Student Volunteer 志愿者免注册费`,
        benefitZh: "通常可免除学生注册费，录用后密切留意会议官网 Volunteer 开放通知。",
        deadlineOffsetDays: -55,
      },
      {
        type: "travel_grant",
        titleZh: `${entry.shortName} / ACM·IEEE SIG Student Travel Grant`,
        benefitZh: "面向第一作者学生的国际差旅资助（常见 $500–$1,500），先到先得。",
        deadlineOffsetDays: -60,
      },
    ],
    priceScrapedNoteZh: `${entry.ccfRank === "N" ? "前沿国际会议" : `CCF-${entry.ccfRank}`}（${entry.subLabelZh}）智能生成方案：日期与举办地同步自开源 ccfddl/ccf-deadlines，差标锚定《${std.docRefZh}》，具体航班与酒店挂牌价请以出签后实时查询为准。`,
    points: {
      ...CHINA_HUB_NODES,
      [destNodeId]: {
        id: destNodeId,
        nameZh: isDomesticCn ? `${entry.cityZh}交通枢纽` : `${entry.cityZh}机场（${destIata}）`,
        code: destIata,
        cityZh: entry.cityZh,
        lat: entry.lat,
        lng: entry.lng,
        kind: "destination",
        noteZh: `${entry.shortName} 举办城市（${entry.placeRaw}）`,
      },
      VENUE: {
        id: "VENUE",
        nameZh: `${entry.shortName} 主会场`,
        code: entry.venueBase,
        cityZh: entry.cityZh,
        lat: entry.lat,
        lng: entry.lng,
        kind: "venue",
        noteZh: entry.placeRaw,
      },
    },
    routes: buildDynamicRoutes(entry, destNodeId, destIata),
    hotels: buildDynamicHotels(entry),
    customsQa: isDomesticCn
      ? [
          {
            questionEn: "国内会议酒店开票注意事项",
            answerEn: "入住或退房时向前台出示所在高校的完整财务抬头与纳税人识别号，要求开具「住宿费」增值税电子普通发票（双人合住按需分开开具两张）。",
            tipZh: "切勿开具个人抬头，避免回国财务处退单。",
          },
        ]
      : [
          {
            questionEn: "What is the purpose of your visit?",
            answerEn: `I am attending the ${entry.fullName} (${entry.shortName}) academic conference to present our accepted research paper.`,
            tipZh: "主动出示打印版会议官方邀请函与回程机票预订单。",
          },
          {
            questionEn: "Where will you be staying and who funds this trip?",
            answerEn: "I will stay near the conference venue and my university / research grant covers my travel expenses.",
            tipZh: "备好可免费取消的酒店确认单与英文在读/资助证明。",
          },
        ],
    surveyBaseline: {
      sampleCount: 0,
      flightCny: { p25: 5500, p50: 7800, p75: 10800 },
      hotelUsd: { p25: 110, p50: 160, p75: 220 },
      dailyLivingUsd: { p25: 40, p50: 55, p75: 75 },
      visaDays: { p25: 14, p50: 28, p75: 45 },
    },
  };

  DYNAMIC_PLAYBOOK_CACHE.set(entry.id, pb);
  return pb;
}

/**
 * 统一会议剧本解析：
 * 1) 命中 6 个深度精编旗舰顶会（含实测酒店坐标、地铁通道、具体航段）直接返回并附带 cityGuide；
 * 2) 命中 CCF_CATALOG 其余 650 届会议，自动动态构建完整地理坐标 + 原币种差标 + 航线 + 参考酒店剧本！
 */
export function resolveConferencePlaybook(id: string): ConferencePlaybook {
  const curated = CONFERENCES.find((c) => c.id === id);
  if (curated) {
    return curated.cityGuide ? curated : { ...curated, cityGuide: resolveCityGuide(curated.countryCode, curated.cityZh) };
  }
  const catalogHit = CCF_CATALOG.find((c) => c.id === id);
  if (catalogHit) {
    return synthesizePlaybook(catalogHit);
  }
  const fallback = CONFERENCES[0]!;
  return fallback.cityGuide ? fallback : { ...fallback, cityGuide: resolveCityGuide(fallback.countryCode, fallback.cityZh) };
}
