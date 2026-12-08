import {
  findChinaCity,
  resolveCityAdjustedStandard,
  resolveConferencePlaybook,
  resolvePolicy,
  resolveUniversityCampus,
  type ChinaCityNode,
  type ConferencePlaybook,
  type CountryAllowanceCap,
  type OfficialCountryStandard,
  type UniversityCampus,
  type UniversityPolicy,
} from "@anchorpass/playbooks";
import type { StageLens, UserIntent } from "./schemas";

export interface PersonaWeights {
  priceWeight: number;
  timeWeight: number;
  complianceWeight: number;
  safetyWeight: number;
  personaLabelZh: string;
}

export interface DerivedContext {
  role: UserIntent["role"];
  conference: ConferencePlaybook;
  policy: UniversityPolicy;
  activeCampus: UniversityCampus | null;
  effectiveProvinceZh: string;
  effectiveCityZh: string;
  countryCap: CountryAllowanceCap;
  cityStandard: OfficialCountryStandard;
  departCity: ChinaCityNode;
  returnCity: ChinaCityNode;
  priority: UserIntent["priority"];
  isOpenJaw: boolean;
  isDomesticChina: boolean;
  isOnlineOrTbd: boolean;
  isVisaFreeCountry: boolean;
  hasUsTransitRoute: boolean;
  conferenceTimeStatus: "upcoming" | "ongoing" | "past";
  eligibleStudentFare: boolean;
  blockedTransitCountries: string[];
  stageLens: StageLens;
  stageLabelZh: string;
  daysUntilStart: number;
  defaultRequireSplitFolio: boolean;
  showSchoolApprovalSteps: boolean;
  showGrantRadar: boolean;
  personaWeights: PersonaWeights;
  packingProfileZh: string[];
}

function diffCalendarDays(targetIso: string, fromIso: string): number {
  const t1 = Date.parse(targetIso + "T00:00:00Z");
  const t2 = Date.parse(fromIso + "T00:00:00Z");
  if (Number.isNaN(t1) || Number.isNaN(t2)) return 60;
  return Math.round((t1 - t2) / (1000 * 60 * 60 * 24));
}

export function inferStageLens(daysUntilStart: number): { lens: StageLens; labelZh: string } {
  if (daysUntilStart > 45) return { lens: "prep_visa", labelZh: "立项与签证准备期" };
  if (daysUntilStart > 14) return { lens: "booking_mates", labelZh: "订票、选房与组队期" };
  if (daysUntilStart >= -9) return { lens: "onsite", labelZh: "临行与会场现场期" };
  return { lens: "reimburse", labelZh: "归国核销与复盘期" };
}

export function derivePersonaWeights(intent: UserIntent): PersonaWeights {
  if (intent.fundingMode === "self" || intent.priority === "cheapest") {
    return {
      priceWeight: 0.65,
      timeWeight: 0.25,
      complianceWeight: 0,
      safetyWeight: 0.1,
      personaLabelZh: "成本优先策略",
    };
  }
  if (intent.priority === "fastest") {
    return {
      priceWeight: 0.15,
      timeWeight: 0.55,
      complianceWeight: 0.2,
      safetyWeight: 0.1,
      personaLabelZh: "效率与舒适优先",
    };
  }
  if (intent.priority === "beginner_safe" || intent.role === "undergrad") {
    return {
      priceWeight: 0.2,
      timeWeight: 0.2,
      complianceWeight: 0.2,
      safetyWeight: 0.4,
      personaLabelZh: "首次出国高容错策略",
    };
  }
  return {
    priceWeight: 0.3,
    timeWeight: 0.25,
    complianceWeight: 0.35,
    safetyWeight: 0.1,
    personaLabelZh: "高校合规稳妥优先",
  };
}

/**
 * 5-Question User Intent -> 9 Silent System Deductions
 * Complexity stays inside the engine; never ask the user what the system can infer.
 */
export function inferContext(intent: UserIntent): DerivedContext {
  const conference = resolveConferencePlaybook(intent.conferenceId);
  const policy = resolvePolicy(intent.schoolId);
  const activeCampus = resolveUniversityCampus(policy, intent.campusId);
  const countryCap = policy.countryCaps[conference.countryCode];
  const cityStandard = resolveCityAdjustedStandard(conference.countryCode, conference.cityZh, conference.cityEn);
  const departCity = findChinaCity(intent.departCityCode);
  const returnCity = findChinaCity(intent.returnCityCode || intent.departCityCode);
  const hasRealSchool = policy.scopeLevel === "university" && policy.id !== "cn-mof-default";
  const effectiveProvinceZh =
    activeCampus?.provinceZh ||
    (hasRealSchool ? departCity.provinceZh || policy.provinceZh : departCity.provinceZh);
  const effectiveCityZh =
    activeCampus?.cityZh ||
    (hasRealSchool ? departCity.nameZh || policy.cityZh || "北京市" : departCity.nameZh);
  const isOpenJaw = departCity.code !== returnCity.code;
  const isDomesticChina = conference.countryCode === "CN";
  const isOnlineOrTbd = conference.countryCode === "XX";
  const isVisaFreeCountry = ["SG", "AE", "TH", "MY", "MA", "BR", "CN", "XX"].includes(conference.countryCode);
  const hasUsTransitRoute =
    conference.countryCode !== "US" &&
    conference.routes.some((r) => r.transitCountries.includes("US"));

  // 1. Student fare eligibility derived silently from role
  const eligibleStudentFare = intent.role !== "postdoc_faculty";

  // 2. Transit countries automatically blocked when user lacks US visa
  const blockedTransitCountries: string[] = [];
  if (!intent.visasHeld.includes("US") && conference.countryCode !== "US") {
    blockedTransitCountries.push("US");
  }

  // 3. Stage Lens & Time Status derived from real calendar distance to conference opening
  const refDate = intent.referenceDate ?? new Date().toISOString().slice(0, 10);
  const daysUntilStart = diffCalendarDays(conference.startDate, refDate);
  const daysUntilEnd = diffCalendarDays(conference.endDate, refDate);
  const conferenceTimeStatus: "upcoming" | "ongoing" | "past" =
    daysUntilEnd < 0 ? "past" : daysUntilStart <= 0 ? "ongoing" : "upcoming";
  const stage = inferStageLens(daysUntilStart);

  // 4. Reimbursement vs Self-Funded silent flags
  const showSchoolApprovalSteps = intent.fundingMode === "reimbursed";
  const defaultRequireSplitFolio = intent.fundingMode === "reimbursed";
  const showGrantRadar = intent.fundingMode === "self" || eligibleStudentFare;

  // 5. Location & climate-driven packing priorities (domestic China / online / overseas)
  const packingProfileZh = isOnlineOrTbd
    ? [
        "高清摄像头、独立麦克风与静音演示环境（提前测试屏幕共享）",
        "提前录好一份带配音的备用展示视频（防范现场网络波动）",
        "核对会议所在时区换算成北京时间（建议设好双闹钟）",
        "整理 3 分钟核心贡献讲稿与常见问答备忘清单",
      ]
    : isDomesticChina
      ? [
          "居民身份证原件、学生证/校园卡与学校开票抬头及税号信息",
          "可折叠丝绒布质海报（高铁与国内航班随身携带不折痕、过安检方便）",
          "随身登机充电宝、笔记本电脑及适配当地季节的常规衣物",
          "会议录用通知、议程截图与返程核销所需电子发票抬头备忘",
        ]
      : conference.climate.seasonProfile === "extreme_winter_snow"
        ? [
            "防风防水长羽绒服 + 发热内衣 + 室内薄卫衣（洋葱穿法）",
            "高帮防滑雪地靴（2 月路面常见融雪黑冰）",
            "触屏保暖手套、毛线帽与护耳围巾",
            "北美 110V 两脚扁插 / 三脚转换头与随身登机充电宝",
            "防水防皱丝绒布折叠海报（国内印约 ¥40，比当地省 CAD $60+）",
          ]
        : conference.climate.seasonProfile === "tropical_humid"
          ? [
              "透气短袖 + 轻薄长袖防寒开衫（热带室外闷热、会场空调常低至 19°C）",
              "便携晴雨两用折叠伞与防晒用品",
              "当地转换插头（新加坡为英标三孔，日本为两脚扁插）与随身登机充电宝",
              "防水可折叠丝绒布海报与电子/纸质邀请函备份",
            ]
          : [
              "轻便防风外套（会场冷气普遍较足）与舒适防雨步行鞋",
              "便携折叠伞、润唇膏与保温水杯",
              "目的国插头转换器（欧标双圆 / 英标三孔 / 美标）与随身登机充电宝",
              "可折叠布质海报与纸质签证邀请函备份",
            ];

  return {
    role: intent.role,
    conference,
    policy,
    activeCampus,
    effectiveProvinceZh,
    effectiveCityZh,
    countryCap,
    cityStandard,
    departCity,
    returnCity,
    priority: intent.priority,
    isOpenJaw,
    isDomesticChina,
    isOnlineOrTbd,
    isVisaFreeCountry,
    hasUsTransitRoute,
    conferenceTimeStatus,
    eligibleStudentFare,
    blockedTransitCountries,
    stageLens: stage.lens,
    stageLabelZh: stage.labelZh,
    daysUntilStart,
    defaultRequireSplitFolio,
    showSchoolApprovalSteps,
    showGrantRadar,
    personaWeights: derivePersonaWeights(intent),
    packingProfileZh,
  };
}
