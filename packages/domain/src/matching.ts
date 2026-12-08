import { CHINA_CITIES, type ResearchTrackId } from "@anchorpass/playbooks";

export type SquadTagId =
  | "roommate"
  | "sightseeing"
  | "dining"
  | "flight_carpool"
  | "academic"
  | "visa_buddy";

export interface SquadTagMeta {
  id: SquadTagId;
  labelZh: string;
  shortZh: string;
  descriptionZh: string;
  requiresRoommateCaution?: boolean;
}

export const SQUAD_TAG_CATALOG: readonly SquadTagMeta[] = [
  {
    id: "roommate",
    labelZh: "拼房分摊",
    shortZh: "拼房",
    descriptionZh: "双床房/套房分摊住宿，核对独立分拆水单（Split Folio）",
    requiresRoommateCaution: true,
  },
  {
    id: "sightseeing",
    labelZh: "结伴游玩",
    shortZh: "游玩",
    descriptionZh: "会前会后逛城市地标、博物馆与周边短途",
  },
  {
    id: "dining",
    labelZh: "约饭探店",
    shortZh: "约饭",
    descriptionZh: "组团打卡当地特色餐厅、拼桌省预算",
  },
  {
    id: "flight_carpool",
    labelZh: "同班机/接机拼车",
    shortZh: "航班拼车",
    descriptionZh: "同城同枢纽出发、抵离机场 Uber/打车均摊",
  },
  {
    id: "academic",
    labelZh: "同方向听会",
    shortZh: "听会逛Poster",
    descriptionZh: "一起听 Keynote/Oral、串场逛 Poster 与交流论文",
  },
  {
    id: "visa_buddy",
    labelZh: "同领区签证搭子",
    shortZh: "递签搭子",
    descriptionZh: "结伴约 VFS 指纹/使馆面签、同步核对材料清单",
  },
] as const;

export const SQUAD_TAG_IDS = new Set<string>(SQUAD_TAG_CATALOG.map((t) => t.id));

export type ServiceCategoryId =
  | "photo_video"
  | "poster_help"
  | "oral_proxy"
  | "mock_practice"
  | "luggage_errand"
  | "visa_mentor"
  | "payment_help";

export interface ServiceCategoryMeta {
  id: ServiceCategoryId;
  labelZh: string;
  shortZh: string;
  descriptionZh: string;
  requiresSameSchool: boolean;
  requiresPaperVerifyOnOffer?: boolean;
  requiresRiskAck: boolean;
  riskAckLabelZh?: string;
  lockApprovalMode: boolean;
}

export const SERVICE_CATALOG: readonly ServiceCategoryMeta[] = [
  {
    id: "photo_video",
    labelZh: "帮拍照 / 录 Oral",
    shortZh: "拍照录视频",
    descriptionZh: "Poster 站台抓拍、Oral 演讲全程录像、会场周边留念",
    requiresSameSchool: false,
    requiresRiskAck: false,
    lockApprovalMode: false,
  },
  {
    id: "poster_help",
    labelZh: "Poster 代印 / 代贴 / 代撤",
    shortZh: "代印代贴海报",
    descriptionZh: "当地代印布面/纸质海报、早间占位张贴及散场代取",
    requiresSameSchool: false,
    requiresRiskAck: false,
    lockApprovalMode: false,
  },
  {
    id: "oral_proxy",
    labelZh: "Oral 应急代讲",
    shortZh: "合规代讲",
    descriptionZh: "因签证延误等不可抗力无法到场，按大会规范协调同方向学者代为宣讲",
    requiresSameSchool: false,
    requiresRiskAck: true,
    riskAckLabelZh: "我确认已/将严格遵守大会 Proxy Presenter 规则，提前邮件向 Session Chair / Program Chair 报备并获书面许可",
    lockApprovalMode: true,
  },
  {
    id: "mock_practice",
    labelZh: "Mock 试讲 / 英文 Q&A 互练",
    shortZh: "试讲互练",
    descriptionZh: "会前互相听 Slides 控时、模拟审稿人犀利英文提问",
    requiresSameSchool: false,
    requiresRiskAck: false,
    lockApprovalMode: false,
  },
  {
    id: "luggage_errand",
    labelZh: "行李/海报筒寄放 & 顺手代办",
    shortZh: "行李与代办",
    descriptionZh: "退房后临时寄放行李箱/海报筒、会场代领胸牌/周边或应急带物",
    requiresSameSchool: false,
    requiresRiskAck: false,
    lockApprovalMode: false,
  },
  {
    id: "visa_mentor",
    labelZh: "领区签证 / 面签老带新",
    shortZh: "签证答疑",
    descriptionZh: "过签前辈分享同领区材料细节、Check 补充信写法与面签问答",
    requiresSameSchool: false,
    requiresRiskAck: false,
    lockApprovalMode: false,
  },
  {
    id: "payment_help",
    labelZh: "跨校/同校注册费代付互助",
    shortZh: "注册费代付",
    descriptionZh: "支持跨校与同校实名学者互助官方注册费/酒店账单；建议私下通过闲鱼等担保渠道结算，发起帮代付须完成本届录用参会认证",
    requiresSameSchool: false,
    requiresPaperVerifyOnOffer: true,
    requiresRiskAck: true,
    riskAckLabelZh:
      "我确认仅限官方会议注册费/酒店账单按原币实付，绝不涉及现钞换汇或商业加价；本平台仅作实名学者对接、不经手资金，具体结算由双方私下通过闲鱼等第三方担保渠道完成（核验官网 Paid Invoice 后再确认收货）",
    lockApprovalMode: true,
  },
] as const;

export const SERVICE_CATEGORY_IDS = new Set<string>(SERVICE_CATALOG.map((s) => s.id));

export function isServicePostType(postType: string): boolean {
  return SERVICE_CATEGORY_IDS.has(postType) || postType === "errand_help";
}

export type PerkGroupId = "language" | "skill_gear" | "local_exp" | "vibe_bonus";

export type PerkId =
  | "english_fluent"
  | "local_language"
  | "pro_photo"
  | "has_camera"
  | "can_drive"
  | "power_bank"
  | "local_expert"
  | "local_student"
  | "poster_veteran"
  | "split_folio_ready"
  | "extrovert_icebreaker"
  | "introvert_calm"
  | "treat_coffee"
  | "early_bird"
  | "chill_pace"
  | "first_timer_friendly";

export interface PerkMeta {
  id: PerkId;
  group: PerkGroupId;
  groupLabelZh: string;
  labelZh: string;
}

export const PERK_CATALOG: readonly PerkMeta[] = [
  { id: "english_fluent", group: "language", groupLabelZh: "语言力", labelZh: "英语口语牛" },
  { id: "local_language", group: "language", groupLabelZh: "语言力", labelZh: "会当地语言" },
  { id: "pro_photo", group: "skill_gear", groupLabelZh: "技能与装备", labelZh: "会拍照构图" },
  { id: "has_camera", group: "skill_gear", groupLabelZh: "技能与装备", labelZh: "带微单/单反相机" },
  { id: "can_drive", group: "skill_gear", groupLabelZh: "技能与装备", labelZh: "海外有驾照会开车" },
  { id: "power_bank", group: "skill_gear", groupLabelZh: "技能与装备", labelZh: "带充电宝/转接头" },
  { id: "local_expert", group: "local_exp", groupLabelZh: "当地经验", labelZh: "对当地很熟/来过多次" },
  { id: "local_student", group: "local_exp", groupLabelZh: "当地经验", labelZh: "当地留学生/在读" },
  { id: "poster_veteran", group: "local_exp", groupLabelZh: "当地经验", labelZh: "多次顶会老手" },
  { id: "split_folio_ready", group: "local_exp", groupLabelZh: "当地经验", labelZh: "懂分拆报销水单" },
  { id: "extrovert_icebreaker", group: "vibe_bonus", groupLabelZh: "氛围与福利", labelZh: "E人破冰王" },
  { id: "introvert_calm", group: "vibe_bonus", groupLabelZh: "氛围与福利", labelZh: "I人安静守时" },
  { id: "treat_coffee", group: "vibe_bonus", groupLabelZh: "氛围与福利", labelZh: "可请咖啡/爱拼大餐" },
  { id: "early_bird", group: "vibe_bonus", groupLabelZh: "氛围与福利", labelZh: "早睡不熬夜" },
  { id: "chill_pace", group: "vibe_bonus", groupLabelZh: "氛围与福利", labelZh: "佛系慢逛不赶场" },
  { id: "first_timer_friendly", group: "vibe_bonus", groupLabelZh: "氛围与福利", labelZh: "欢迎首次出国萌新" },
] as const;

export const PERK_IDS = new Set<string>(PERK_CATALOG.map((p) => p.id));
export const PERK_LABEL_MAP: Record<string, string> = Object.fromEntries(
  PERK_CATALOG.map((p) => [p.id, p.labelZh])
);

export type SocialVibe = "extrovert" | "introvert" | "ambivert";

export interface SocialVibeOption {
  id: SocialVibe;
  labelZh: string;
  shortZh: string;
  descriptionZh: string;
}

export const SOCIAL_VIBE_OPTIONS: readonly SocialVibeOption[] = [
  { id: "extrovert", labelZh: "E人 · 外向破冰", shortZh: "E人外向", descriptionZh: "爱组局聊天、带动气氛、乐于社交" },
  { id: "introvert", labelZh: "I人 · 安静守时", shortZh: "I人安静", descriptionZh: "边界感清晰、作息规律、低消耗相处" },
  { id: "ambivert", labelZh: "I/E 随缘百搭", shortZh: "I/E百搭", descriptionZh: "既能一起热聊也能各自放空" },
] as const;

export type WorkflowMilestoneId =
  | "paper_accepted"
  | "school_approval"
  | "hotel_free_cancel"
  | "early_bird_reg"
  | "visa_submitted"
  | "visa_approved"
  | "flight_booked"
  | "conference_attended"
  | "reimbursement_done";

export interface WorkflowMilestoneMeta {
  id: WorkflowMilestoneId;
  order: number;
  labelZh: string;
  stage: "prep" | "visa" | "trip" | "plan" | "archive";
  stageLabelZh: string;
}

export const WORKFLOW_MILESTONES: readonly WorkflowMilestoneMeta[] = [
  { id: "paper_accepted", order: 1, labelZh: "论文录用 / 确定参会", stage: "prep", stageLabelZh: "行前准备" },
  { id: "school_approval", order: 2, labelZh: "校内出国/出差审批与经费落定", stage: "prep", stageLabelZh: "行前准备" },
  { id: "hotel_free_cancel", order: 3, labelZh: "免费取消酒店占位", stage: "prep", stageLabelZh: "行前准备" },
  { id: "early_bird_reg", order: 4, labelZh: "大会早鸟注册与邀请函获取", stage: "prep", stageLabelZh: "行前准备" },
  { id: "visa_submitted", order: 5, labelZh: "网申递签 / 采指纹或面签", stage: "visa", stageLabelZh: "签证签注" },
  { id: "visa_approved", order: 6, labelZh: "顺利出签与入境文件核验", stage: "visa", stageLabelZh: "签证签注" },
  { id: "flight_booked", order: 7, labelZh: "往返机票与高铁接驳出票", stage: "trip", stageLabelZh: "交通锁定" },
  { id: "conference_attended", order: 8, labelZh: "完成参会宣讲与水单收齐", stage: "plan", stageLabelZh: "会期参会" },
  { id: "reimbursement_done", order: 9, labelZh: "返校财务报销核销完结", stage: "archive", stageLabelZh: "报销归档" },
] as const;

export interface QuotaCounts {
  maxMembers: number;
  maleQuota: number;
  femaleQuota: number;
  anyQuota: number;
}

export interface SlotUsage {
  M: number;
  F: number;
  any: number;
}

/** 0 表示不限人数 · 男女不限；正整数表示限定总人数（2–100 人） */
export const UNLIMITED_SQUAD_CAPACITY = 0;
export const MAX_FIXED_SQUAD_MEMBERS = 100;

export function validateQuotaConfig(input: {
  maxMembers: number;
  maleQuota: number;
  femaleQuota: number;
  anyQuota: number;
  postType: string;
}): { ok: true } | { ok: false; errorZh: string } {
  const { maxMembers, maleQuota, femaleQuota, anyQuota, postType } = input;
  if (
    !Number.isInteger(maxMembers) ||
    !Number.isInteger(maleQuota) ||
    !Number.isInteger(femaleQuota) ||
    !Number.isInteger(anyQuota)
  ) {
    return { ok: false, errorZh: "人数上限与性别配额必须为整数" };
  }
  if (maleQuota < 0 || femaleQuota < 0 || anyQuota < 0) {
    return { ok: false, errorZh: "性别配额不能为负数" };
  }
  if (isServicePostType(postType)) {
    if (maxMembers !== 2) {
      return { ok: false, errorZh: "会场互助服务固定为 1 对 1 沟通（人数上限须为 2）" };
    }
    if (maleQuota + femaleQuota + anyQuota !== maxMembers) {
      return { ok: false, errorZh: "男位 + 女位 + 不限位之和必须严格等于小队总人数" };
    }
    return { ok: true };
  }

  // Unlimited-capacity open squad (不限人数 · 男女不限)
  if (maxMembers === UNLIMITED_SQUAD_CAPACITY) {
    if (maleQuota !== 0 || femaleQuota !== 0 || anyQuota !== 0) {
      return { ok: false, errorZh: "不限人数小队默认男女不限，无需单独设置男女席位上限" };
    }
    return { ok: true };
  }

  if (maxMembers < 2 || maxMembers > MAX_FIXED_SQUAD_MEMBERS) {
    return { ok: false, errorZh: `搭子组可设为不限人数（0），或限定在 2–${MAX_FIXED_SQUAD_MEMBERS} 人之间` };
  }
  if (maleQuota + femaleQuota + anyQuota !== maxMembers) {
    return { ok: false, errorZh: "男位 + 女位 + 不限位之和必须严格等于小队总人数" };
  }
  return { ok: true };
}

export function resolveSlotAllocation(
  quotas: QuotaCounts,
  occupied: SlotUsage,
  applicantGender: "M" | "F" | "U"
):
  | { ok: true; allocatedSlot: "M" | "F" | "any" }
  | { ok: false; code: "QUOTA_FULL" | "GENDER_REQUIRED"; messageZh: string } {
  // Unlimited capacity & any gender: always open for any verified scholar
  if (quotas.maxMembers === UNLIMITED_SQUAD_CAPACITY) {
    return { ok: true, allocatedSlot: "any" };
  }

  const totalOccupied = occupied.M + occupied.F + occupied.any;
  if (totalOccupied >= quotas.maxMembers) {
    return { ok: false, code: "QUOTA_FULL", messageZh: "该小队席位已满员" };
  }

  const remainingM = Math.max(0, quotas.maleQuota - occupied.M);
  const remainingF = Math.max(0, quotas.femaleQuota - occupied.F);
  const remainingAny = Math.max(0, quotas.anyQuota - occupied.any);

  if (applicantGender === "M") {
    if (remainingM > 0) return { ok: true, allocatedSlot: "M" };
    if (remainingAny > 0) return { ok: true, allocatedSlot: "any" };
    return { ok: false, code: "QUOTA_FULL", messageZh: "当前男生及不限席位均已满员" };
  }

  if (applicantGender === "F") {
    if (remainingF > 0) return { ok: true, allocatedSlot: "F" };
    if (remainingAny > 0) return { ok: true, allocatedSlot: "any" };
    return { ok: false, code: "QUOTA_FULL", messageZh: "当前女生及不限席位均已满员" };
  }

  // applicantGender === "U"
  if (remainingAny > 0) {
    return { ok: true, allocatedSlot: "any" };
  }
  if (remainingM > 0 || remainingF > 0) {
    return {
      ok: false,
      code: "GENDER_REQUIRED",
      messageZh: "该小队仅剩限定性别席位，请先在个人优势名片中设置性别后再申请",
    };
  }
  return { ok: false, code: "QUOTA_FULL", messageZh: "该小队席位已满员" };
}

export function formatSlotSummaryZh(quotas: QuotaCounts, occupied: SlotUsage): string {
  const filled = occupied.M + occupied.F + occupied.any;
  if (quotas.maxMembers === UNLIMITED_SQUAD_CAPACITY) {
    return `已入 ${filled} 人 · 不限人数 · 男女不限`;
  }
  const remM = Math.max(0, quotas.maleQuota - occupied.M);
  const remF = Math.max(0, quotas.femaleQuota - occupied.F);
  const remAny = Math.max(0, quotas.anyQuota - occupied.any);
  if (filled >= quotas.maxMembers || remM + remF + remAny === 0) {
    return `${filled}/${quotas.maxMembers} · 已满员`;
  }
  if (quotas.maleQuota === 0 && quotas.femaleQuota === 0 && quotas.anyQuota === quotas.maxMembers) {
    return `${filled}/${quotas.maxMembers} · 缺 ${remAny} 人（男女不限）`;
  }
  const parts: string[] = [];
  if (remM > 0) parts.push(`${remM} 男`);
  if (remF > 0) parts.push(`${remF} 女`);
  if (remAny > 0) parts.push(`${remAny} 不限`);
  return `${filled}/${quotas.maxMembers} · 缺 ${parts.join(" ")}`;
}

export interface ViewerMatchContext {
  gender?: "M" | "F" | "U";
  schoolId?: string | null;
  tracks?: string[];
  departCityCode?: string | null;
  checkin?: string | null;
  checkout?: string | null;
  wantedTags?: string[];
  wantedPerks?: string[];
  ownPerks?: string[];
  socialVibe?: SocialVibe | null;
}

export interface MatchableSquad {
  id: string;
  status: string;
  postType: string;
  squadTags: string[];
  maxMembers: number;
  maleQuota: number;
  femaleQuota: number;
  anyQuota: number;
  filledMale: number;
  filledFemale: number;
  filledAny: number;
  authorSchoolId?: string | null;
  trackId?: ResearchTrackId | string | null;
  departCityCode?: string | null;
  checkin?: string | null;
  checkout?: string | null;
  authorPerks: string[];
  wantedPerks: string[];
  socialVibe?: SocialVibe | string | null;
  isOwner?: boolean;
  viewerIsMember?: boolean;
}

const CITY_NAME_MAP = new Map<string, string>(CHINA_CITIES.map((c) => [c.code, c.nameZh]));
const TRACK_SHORT_ZH: Record<string, string> = {
  llm: "大模型",
  cv: "视觉多模态",
  robotics: "机器人",
  safety: "AI 安全",
  datamining: "数据挖掘",
};

function parseIsoDayMs(iso?: string | null): number | null {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const ms = Date.parse(`${iso}T00:00:00Z`);
  return Number.isFinite(ms) ? ms : null;
}

export function computeOverlapNights(
  aStart?: string | null,
  aEnd?: string | null,
  bStart?: string | null,
  bEnd?: string | null
): number {
  const s1 = parseIsoDayMs(aStart);
  const e1 = parseIsoDayMs(aEnd);
  const s2 = parseIsoDayMs(bStart);
  const e2 = parseIsoDayMs(bEnd);
  if (s1 === null || e1 === null || s2 === null || e2 === null) return 0;
  const start = Math.max(s1, s2);
  const end = Math.min(e1, e2);
  if (end <= start) return 0;
  return Math.round((end - start) / (24 * 60 * 60 * 1000));
}

/**
 * Isomorphic explainable ranking engine.
 * NEVER exposes internal numeric scores onto returned DTOs — emits at most 3 plain-Chinese reason pills.
 */
export function rankSquadsForViewer<T extends MatchableSquad>(
  viewer: ViewerMatchContext,
  squads: T[]
): Array<T & { slotEligible: boolean; matchReasonsZh: string[]; isRecommended: boolean }> {
  const viewerGender = viewer.gender ?? "U";
  const viewerTracks = new Set(viewer.tracks ?? []);
  const viewerWantedTags = new Set(viewer.wantedTags ?? []);
  const viewerWantedPerks = new Set(viewer.wantedPerks ?? []);
  const viewerOwnPerks = new Set(viewer.ownPerks ?? []);

  const scored = squads.map((squad, originalIndex) => {
    const slotRes = resolveSlotAllocation(
      {
        maxMembers: squad.maxMembers,
        maleQuota: squad.maleQuota,
        femaleQuota: squad.femaleQuota,
        anyQuota: squad.anyQuota,
      },
      { M: squad.filledMale, F: squad.filledFemale, any: squad.filledAny },
      viewerGender
    );

    const isOpen = squad.status === "open";
    const slotEligible = isOpen && slotRes.ok;

    // Candidate plain-Chinese reasons prioritized by specificity & user value (strictly zero % or 分!)
    const reasonEntries: Array<{ weight: number; text: string }> = [];
    let internalRank = 0;

    // 1. Complementary perks (high user delight)
    const matchedAuthorPerks = squad.authorPerks.filter((p) => viewerWantedPerks.has(p));
    const mutualDemandPerks = squad.wantedPerks.filter((p) => viewerOwnPerks.has(p));
    if (matchedAuthorPerks.length > 0) {
      const labels = matchedAuthorPerks
        .slice(0, 2)
        .map((p) => PERK_LABEL_MAP[p] ?? p)
        .join(" · ");
      internalRank += 18 + matchedAuthorPerks.length * 4;
      reasonEntries.push({ weight: 28, text: `队友优势：${labels}` });
    } else if (mutualDemandPerks.length > 0) {
      const labels = mutualDemandPerks
        .slice(0, 2)
        .map((p) => PERK_LABEL_MAP[p] ?? p)
        .join(" · ");
      internalRank += 14;
      reasonEntries.push({ weight: 22, text: `正需要你的优势：${labels}` });
    }

    // 2. Date overlap nights
    const overlapNights = computeOverlapNights(viewer.checkin, viewer.checkout, squad.checkin, squad.checkout);
    if (overlapNights >= 2) {
      internalRank += Math.min(18, overlapNights * 3);
      reasonEntries.push({ weight: 24, text: `行程重合 ${overlapNights} 晚` });
    }

    // 3. Same school
    if (
      viewer.schoolId &&
      viewer.schoolId !== "cn-mof-default" &&
      squad.authorSchoolId &&
      squad.authorSchoolId === viewer.schoolId
    ) {
      internalRank += 16;
      reasonEntries.push({ weight: 25, text: "同校校友" });
    }

    // 4. Same depart city
    if (viewer.departCityCode && squad.departCityCode && viewer.departCityCode === squad.departCityCode) {
      const cityZh = CITY_NAME_MAP.get(viewer.departCityCode) ?? "同城";
      internalRank += 14;
      reasonEntries.push({ weight: 21, text: `同城${cityZh}出发` });
    }

    // 5. Same research track
    if (squad.trackId && viewerTracks.has(squad.trackId)) {
      const trackZh = TRACK_SHORT_ZH[squad.trackId] ?? "同研究方向";
      internalRank += 12;
      reasonEntries.push({ weight: 18, text: `同方向 · ${trackZh}` });
    }

    // 6. Squad tag intent overlap
    const matchedTags = squad.squadTags.filter((t) => viewerWantedTags.has(t));
    if (matchedTags.length > 0) {
      const tagMap = new Map(SQUAD_TAG_CATALOG.map((t) => [t.id as string, t.shortZh]));
      const tagStr = matchedTags
        .slice(0, 2)
        .map((t) => tagMap.get(t) ?? t)
        .join("+");
      internalRank += 10 + matchedTags.length * 3;
      reasonEntries.push({ weight: 16, text: `需求契合：${tagStr}` });
    }

    // 7. Social vibe fit
    if (viewer.socialVibe && squad.socialVibe) {
      if (viewer.socialVibe === squad.socialVibe) {
        internalRank += 8;
        const vibeText =
          viewer.socialVibe === "introvert"
            ? "同为 I人安静作息"
            : viewer.socialVibe === "extrovert"
              ? "同为 E人外向爱聊"
              : "I/E 随缘百搭";
        reasonEntries.push({ weight: 12, text: vibeText });
      } else if (squad.socialVibe === "ambivert" || viewer.socialVibe === "ambivert") {
        internalRank += 4;
      }
    }

    // 8. Exact gendered slot fit bonus
    if (slotEligible && slotRes.ok && (slotRes.allocatedSlot === "M" || slotRes.allocatedSlot === "F")) {
      internalRank += 6;
    }

    reasonEntries.sort((a, b) => b.weight - a.weight);
    const matchReasonsZh = reasonEntries.slice(0, 3).map((r) => r.text);

    const isRecommended =
      isOpen &&
      slotEligible &&
      !squad.isOwner &&
      !squad.viewerIsMember &&
      internalRank >= 12 &&
      matchReasonsZh.length > 0;

    return {
      squad,
      slotEligible,
      matchReasonsZh,
      isRecommended,
      sortTier: isRecommended ? 2 : slotEligible ? 1 : 0,
      internalRank,
      originalIndex,
    };
  });

  scored.sort((a, b) => {
    if (b.sortTier !== a.sortTier) return b.sortTier - a.sortTier;
    if (b.internalRank !== a.internalRank) return b.internalRank - a.internalRank;
    return a.originalIndex - b.originalIndex;
  });

  // Deliberately construct clean output objects with ZERO numeric score keys
  return scored.map(({ squad, slotEligible, matchReasonsZh, isRecommended }) => ({
    ...squad,
    slotEligible,
    matchReasonsZh,
    isRecommended,
  }));
}
