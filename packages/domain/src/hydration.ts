import type { HotelOption } from "@anchorpass/playbooks";
import type { DerivedContext } from "./inference";
import type { EvaluatedRoute } from "./routing";

export interface HydrationIdentity {
  fullNameZh: string;
  fullNameEn: string;
  paperId: string;
  paperTitle: string;
  advisorName?: string;
  grantCode?: string;
}

export interface HydratedTemplates {
  foreignCarrierOaZh: string;
  visaItineraryEn: string;
  advisorFundingEn: string;
  clientInfoLetterEn: string;
  schoolApprovalSummaryZh: string;
  safeParentShareCardZh: string;
}

/**
 * Context Auto-Hydration Engine (V2 — strictly grounded in authentic visa & school filing materials):
 * Generates verifiable visa itineraries, Client Information / Home-Ties letters,
 * advisor funding letters, school approval summaries, and sanitized safety share cards.
 * (Demo elevator pitches & unverified payment appeal templates have been removed.)
 */
export function hydrateDocuments(
  ctx: DerivedContext,
  selectedRoute: EvaluatedRoute,
  allRoutes: EvaluatedRoute[],
  selectedHotel: HotelOption,
  identity: HydrationIdentity
): HydratedTemplates {
  const conf = ctx.conference;
  const nameZh = identity.fullNameZh.trim() || "参会人姓名";
  const nameEn = identity.fullNameEn.trim() || "Applicant Full Name";
  const paperId = identity.paperId.trim() || "Paper ID";
  const paperTitle = identity.paperTitle.trim() || "Accepted Research Paper";
  const hasRealSchool = ctx.policy.scopeLevel === "university" && ctx.policy.id !== "cn-mof-default";
  const schoolZh = hasRealSchool ? ctx.policy.universityNameZh : "（请填写所在学校全称）";
  const schoolEn = hasRealSchool
    ? `[Official English Name of ${ctx.policy.universityNameZh}]`
    : "[Official English Name of Your University]";
  const domesticBench = allRoutes.find((r) => r.route.carrierType === "domestic") ?? selectedRoute;
  const diffCny = domesticBench.doorToDoorCostCny - selectedRoute.doorToDoorCostCny;
  const diffText =
    diffCny > 0
      ? `综合费用较同窗口国内航司方案节省 ¥${diffCny.toLocaleString("en-US")}`
      : `中转次数仅为 ${selectedRoute.route.stops} 次，衔接时效优于多次中转方案`;

  const foreignCarrierOaZh = [
    `关于赴${conf.cityZh}参加 ${conf.shortName} 拟选乘「${selectedRoute.route.shortTitleZh}」的事前说明`,
    ``,
    `${schoolZh}国际交流与财务主管部门：`,
    `本人 ${nameZh} 拟于 ${conf.recommendedCheckin} 至 ${conf.recommendedCheckout} 赴${conf.cityZh}参加 ${conf.shortName} 国际学术会议宣讲已录用论文（${paperId}）。`,
    `经查同期航班，同窗口国内航司代表方案（${domesticBench.route.shortTitleZh}）门到门约 ¥${domesticBench.doorToDoorCostCny.toLocaleString("en-US")}（${domesticBench.route.stops} 转）；拟选外航方案（${selectedRoute.route.shortTitleZh}）门到门约 ¥${selectedRoute.doorToDoorCostCny.toLocaleString("en-US")}，${diffText}。`,
    `现按校内因公临时出国管理办法特此事前说明，恳请审批。`,
    `申请人：${nameZh}    导师签字：${identity.advisorName || "（待签字）"}`,
  ].join("\n");

  const outGw = selectedRoute.outboundFeeder.gateway;
  const retGw = selectedRoute.returnFeeder.gateway;
  const destAirportText =
    conf.airportIata && !conf.airportIata.startsWith("DST_") && conf.airportIata !== "INT"
      ? `${conf.cityEn} (${conf.airportIata})`
      : conf.cityEn;

  const visaItineraryEn = [
    `PURPOSE OF VISIT & DAILY ITINERARY`,
    `Applicant: ${nameEn} | Institution: ${schoolEn}`,
    `Conference: ${conf.fullName} (${conf.shortName}) | Paper: ${paperId} "${paperTitle}"`,
    ``,
    `- ${conf.recommendedCheckin}: Depart ${ctx.departCity.nameZh} via ${outGw} (${selectedRoute.route.visaSummaryZh}) -> Arrive ${destAirportText}, check in at ${selectedHotel.name} (${selectedHotel.address}).`,
    `- ${conf.startDate} to ${conf.endDate}: Attend ${conf.shortName} technical sessions and present paper ${paperId} at ${conf.venueName}.`,
    `- ${conf.recommendedCheckout}: Check out and fly from ${destAirportText} via ${retGw} back to ${ctx.returnCity.nameZh} to resume full-time academic study.`,
  ].join("\n");

  const regUsd = ctx.eligibleStudentFare ? conf.registrationUsd.studentEarly : conf.registrationUsd.regularEarly;
  const capNativeLabel = `${ctx.cityStandard.currencySymbol}${ctx.cityStandard.lodging.toLocaleString("en-US")}/night`;
  const roleEnMap = {
    undergrad: { researcher: "full-time undergraduate student", student: "full-time undergraduate student", zh: "全日制本科生" },
    master: { researcher: "full-time master's graduate researcher", student: "full-time master's student", zh: "全日制硕士研究生" },
    phd: { researcher: "full-time Ph.D. candidate", student: "full-time Ph.D. student", zh: "全日制博士研究生" },
    postdoc_faculty: { researcher: "full-time postdoctoral researcher / faculty member", student: "full-time academic researcher", zh: "博士后 / 教研人员" },
  } as const;
  const roleEn = roleEnMap[ctx.role] ?? roleEnMap.master;
  const advisorFundingEn = [
    `ENROLLMENT, LEAVE PERMISSION & FINANCIAL SUPPORT LETTER`,
    ``,
    `To Visa Officer,`,
    `I confirm that ${nameEn} is a ${roleEn.researcher} under my supervision at ${schoolEn}. Their paper ${paperId}, "${paperTitle}", has been accepted to ${conf.shortName} (${conf.startDate} – ${conf.endDate}, ${conf.cityEn}).`,
    `Academic leave is approved for ${conf.recommendedCheckin} – ${conf.recommendedCheckout}. Registration ($${regUsd}), round-trip travel, and hotel stay at ${selectedHotel.name} (~$${selectedHotel.avgNightlyUsd}/night, within our institutional cap of ${capNativeLabel}) are supported by ${identity.grantCode ? `research grant ${identity.grantCode}` : "university research funding / verified personal savings"}.`,
    `Advisor: ${identity.advisorName || "[Advisor Name & Title]"}`,
  ].join("\n");

  const clientInfoLetterEn = [
    `LETTER OF EXPLANATION (CLIENT INFORMATION & HOME TIES)`,
    ``,
    `To Visa Officer,`,
    `I am ${nameEn}, a ${roleEn.student} at ${schoolEn}. I am applying for a short-term visitor visa strictly to attend ${conf.fullName} (${conf.shortName}) in ${conf.cityEn} from ${conf.startDate} to ${conf.endDate} and present my accepted paper ${paperId} ("${paperTitle}").`,
    ``,
    `1. Purpose & Confirmed Arrangements: I have completed conference registration (paid receipt attached), obtained the official invitation letter, and reserved refundable accommodation at ${selectedHotel.name} (${conf.recommendedCheckin} – ${conf.recommendedCheckout}).`,
    `2. Financial Sufficiency: All travel, lodging, and living costs are fully covered by ${identity.grantCode ? `research grant ${identity.grantCode} and personal/family funds` : "verified personal savings and family/university support"} as evidenced in the attached 6-month bank statements and deposit certificate.`,
    `3. Strong Ties to China: I have ongoing degree coursework, thesis requirements, and family responsibilities in China. I will return immediately on ${conf.recommendedCheckout} to complete my degree on schedule.`,
    ``,
    `Thank you for your time and consideration.`,
    `Sincerely,`,
    `${nameEn}`,
  ].join("\n");

  const schoolApprovalSummaryZh = [
    `${schoolZh} · 赴外参加国际学术会议申请摘要`,
    `------------------------------------`,
    `申请人：${nameZh}（${roleEn.zh}）    导师：${identity.advisorName || "（待填写）"}`,
    `目标会议：${conf.fullName}（${conf.shortName}）`,
    `举办地点：${conf.cityZh} · ${conf.venueName}`,
    `出访日期：${conf.recommendedCheckin} 至 ${conf.recommendedCheckout}（正式会期 ${conf.startDate} – ${conf.endDate}）`,
    `论文信息：${paperId} — ${paperTitle}`,
    `拟定住宿：${selectedHotel.name}（免费取消预订单，参考 $${selectedHotel.avgNightlyUsd}/晚，城市法定上限 ${capNativeLabel}）`,
    `拟定路线：${ctx.departCity.nameZh} → ${selectedRoute.route.shortTitleZh} → ${ctx.returnCity.nameZh}`,
  ].join("\n");

  // Strictly sanitized: NEVER includes hotel PIN, private balances, or passport numbers!
  const safeParentShareCardZh = [
    `${conf.shortName} 参会行程安心报备卡（脱敏版）`,
    `------------------------------------`,
    `参会人：${nameZh}（${ctx.policy.shortNameZh}）`,
    `会议与会场：${conf.shortName} · ${conf.venueName}（${conf.cityZh}）`,
    `会议日期：${conf.startDate} 至 ${conf.endDate}`,
    `出行路线：${ctx.departCity.nameZh} 出发（经 ${outGw}）→ ${selectedRoute.route.shortTitleZh} → 经 ${retGw} 返程回 ${ctx.returnCity.nameZh}`,
    `入住酒店：${selectedHotel.name}`,
    `酒店地址：${selectedHotel.address}`,
    selectedHotel.phone ? `酒店前台：${selectedHotel.phone}（距会场步行 ${selectedHotel.walkMinutes} 分钟）` : `距会场步行：约 ${selectedHotel.walkMinutes} 分钟`,
    `紧急联络：当地报警 ${conf.emergency.police} / ${conf.emergency.consulateName} ${conf.emergency.consulatePhone} / 外交部全球领保 ${conf.emergency.mfaHotline}`,
  ].join("\n");

  return {
    foreignCarrierOaZh,
    visaItineraryEn,
    advisorFundingEn,
    clientInfoLetterEn,
    schoolApprovalSummaryZh,
    safeParentShareCardZh,
  };
}
