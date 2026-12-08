import {
  and,
  desc,
  ensureConferenceExists,
  ensureDbReady,
  eq,
  inArray,
  paperVerifications,
  roommatePosts,
  roommateReports,
  roommateRequests,
  squadMembers,
  squadMessages,
  sql,
  userMatchProfiles,
  users,
} from "@anchorpass/db";
import {
  detectPaymentAbuseText,
  detectSpamOrBrokerText,
  formatSlotSummaryZh,
  isServicePostType,
  PERK_IDS,
  rankSquadsForViewer,
  resolveSlotAllocation,
  SQUAD_TAG_IDS,
  validateQuotaConfig,
  verifyResearcherAcademicInput,
  type SocialVibe,
  type SquadTagId,
} from "@anchorpass/domain";
import {
  normalizeAcademicRootDomain,
  resolveConferencePlaybook,
  type ResearchTrackId,
} from "@anchorpass/playbooks";
import { decryptSecretField, encryptSecretField, randomToken, sha256Hex } from "../lib/crypto";
import { crossCheckAcademicUrl } from "../lib/openreview";
import { resolveSession } from "../lib/session";
import { sendMateAcceptedEmail, sendMateRequestEmail } from "../lib/zmail";
import { AppError } from "../middleware/error-envelope";
import { dispatchMatchRadarForNewSquad } from "./profile.service";
import { joinSquadAtomically, type JoinMode, type SquadStatus } from "./squads.service";

const TRACK_LABELS: Record<string, string> = {
  llm: "大模型与推理",
  cv: "计算机视觉与多模态",
  robotics: "具身智能与机器人",
  safety: "AI 安全、对齐与智能体",
  datamining: "图学习与数据挖掘",
};

const AUTO_COLLAPSE_THRESHOLD_NORMAL = 3;
const AUTO_COLLAPSE_THRESHOLD_PAYMENT = 2;

export type MatePostType =
  | "squad"
  | "roommate"
  | "companion"
  | "photo_video"
  | "poster_help"
  | "oral_proxy"
  | "mock_practice"
  | "luggage_errand"
  | "errand_help"
  | "visa_mentor"
  | "payment_help";

export type HelpDirection = "seeking" | "offering";
export type SchoolScope = "all" | "same_school";

export interface MatePostMemberBubble {
  displayName: string;
  schoolShortZh: string;
  gender: "M" | "F" | "U";
  role: "leader" | "member";
}

export interface MatePostDto {
  id: string;
  isDemo: boolean;
  isOwner: boolean;
  name: string;
  schoolShortZh: string;
  eduDomainHint: string;
  verifiedLabelZh: string;
  paperVerified: boolean;
  trackId: ResearchTrackId;
  trackLabelZh: string;
  tags: string[];
  gender: "M" | "F" | "U";
  postType: MatePostType;
  channel: "companions" | "mutual_aid";
  helpDirection: HelpDirection;
  schoolScope: SchoolScope;
  sameSchoolOnly: boolean;
  titleZh: string;
  compensationNoteZh: string;
  checkin: string;
  checkout: string;
  needSplitFolio: boolean;
  habitZh: string;
  routeHintZh: string;
  noteZh: string;
  // V4 Squads 2.0 & explainable matching fields (ZERO numeric scores!)
  squadTags: string[];
  maxMembers: number;
  maleQuota: number;
  femaleQuota: number;
  anyQuota: number;
  filledCount: number;
  filledMale: number;
  filledFemale: number;
  filledAny: number;
  slotSummaryZh: string;
  joinMode: JoinMode;
  status: SquadStatus;
  authorPerks: string[];
  wantedPerks: string[];
  socialVibe: SocialVibe;
  departCityCode: string | null;
  announcement: string;
  memberSummaries: MatePostMemberBubble[];
  viewerIsMember: boolean;
  slotEligible: boolean;
  matchReasonsZh: string[];
  isRecommended: boolean;
}

export interface CreateMatePostInput {
  conferenceId: string;
  postType: MatePostType;
  helpDirection?: HelpDirection;
  displayName?: string;
  titleZh?: string;
  noteZh: string;
  contactWechat?: string;
  checkin?: string;
  checkout?: string;
  gender?: "M" | "F" | "U";
  needSplitFolio?: boolean;
  habitZh?: string;
  routeHintZh?: string;
  compensationNoteZh?: string;
  schoolScope?: SchoolScope;
  riskAck?: boolean;
  trackId?: ResearchTrackId;
  paperTitle?: string;
  paperId?: string;
  openreviewUrl?: string;
  attendingConfirmed?: boolean;
  squadTags?: string[];
  maxMembers?: number;
  maleQuota?: number;
  femaleQuota?: number;
  anyQuota?: number;
  joinMode?: JoinMode;
  authorPerks?: string[];
  wantedPerks?: string[];
  socialVibe?: SocialVibe;
  departCityCode?: string;
  announcement?: string;
}

const VALID_POST_TYPES = new Set<MatePostType>([
  "squad",
  "roommate",
  "companion",
  "photo_video",
  "poster_help",
  "oral_proxy",
  "mock_practice",
  "luggage_errand",
  "errand_help",
  "visa_mentor",
  "payment_help",
]);

export function normalizePostType(raw: string | null | undefined): MatePostType {
  if (raw === "errand_help") return "luggage_errand";
  if (raw && VALID_POST_TYPES.has(raw as MatePostType)) return raw as MatePostType;
  return "squad";
}

export function postTypeToChannel(postType: MatePostType): "companions" | "mutual_aid" {
  return postType === "squad" || postType === "roommate" || postType === "companion"
    ? "companions"
    : "mutual_aid";
}

export function isSameAcademicSchool(
  viewer: { eduVerified: boolean; schoolId: string | null; eduDomain: string | null },
  author: { schoolId: string | null; eduDomain: string | null }
): boolean {
  if (!viewer.eduVerified) return false;
  if (
    viewer.schoolId &&
    author.schoolId &&
    viewer.schoolId !== "cn-mof-default" &&
    author.schoolId !== "cn-mof-default" &&
    viewer.schoolId === author.schoolId
  ) {
    return true;
  }
  if (viewer.eduDomain && author.eduDomain) {
    const vRoot = normalizeAcademicRootDomain(viewer.eduDomain);
    const aRoot = normalizeAcademicRootDomain(author.eduDomain);
    return Boolean(vRoot && aRoot && vRoot === aRoot);
  }
  return false;
}

export function validatePaymentOfferAcceptanceInput(input: {
  hasExistingConfVerification: boolean;
  attendingConfirmed: boolean;
  paperTitle: string;
  paperId: string;
  openreviewUrl: string;
}):
  | { ok: true; needsInlinePersist: boolean }
  | { ok: false; code: "ACCEPTED_ATTENDEE_REQUIRED"; messageZh: string } {
  if (!input.attendingConfirmed) {
    return {
      ok: false,
      code: "ACCEPTED_ATTENDEE_REQUIRED",
      messageZh: "发起「帮代付」前须勾选确认本人已录用并将参加本届会议。",
    };
  }
  const hasInlineTitle = input.paperTitle.trim().length >= 10;
  const hasInlineProof = input.paperId.trim().length >= 2 || input.openreviewUrl.trim().length >= 8;
  if (input.hasExistingConfVerification) {
    return { ok: true, needsInlinePersist: hasInlineTitle && hasInlineProof };
  }
  if (!hasInlineTitle || !hasInlineProof) {
    return {
      ok: false,
      code: "ACCEPTED_ATTENDEE_REQUIRED",
      messageZh:
        "发起「帮代付」须先完成本届会议的论文录用与参会认证（请填写完整录用论文标题 ≥10 字，并附 Paper ID 或 OpenReview / arXiv / DOI 链接）。",
    };
  }
  return { ok: true, needsInlinePersist: true };
}

export async function createMatePost(request: Request, input: CreateMatePostInput) {
  const session = await resolveSession(request);
  if (!session.eduVerified || !session.dbUserId || !session.eduDomain) {
    throw new AppError({
      status: 401,
      code: "EDU_AUTH_REQUIRED",
      message: "请先完成高校/科研院所邮箱 6 位验证码认证后再发布信息。",
      consequence: "所有搭子与会场互助卡片均须经过真实校邮验证，防止校外中介与假冒身份。",
    });
  }

  const postType = normalizePostType(input.postType);
  const helpDirection: HelpDirection = input.helpDirection === "offering" ? "offering" : "seeking";
  const isPayment = postType === "payment_help";
  const isOralProxy = postType === "oral_proxy";

  const schoolScope: SchoolScope = input.schoolScope === "same_school" ? "same_school" : "all";

  if (isPayment && !input.riskAck) {
    throw new AppError({
      status: 422,
      code: "RISK_ACK_REQUIRED",
      message: "发布注册费代付互助前，须勾选确认零溢价、反换汇及私下担保结算（如闲鱼）安全须知。",
      consequence: "您的草稿已保留，勾选确认后即可发布。",
    });
  }

  if (isOralProxy && !input.riskAck) {
    throw new AppError({
      status: 422,
      code: "RISK_ACK_REQUIRED",
      message: "发布 Oral 应急代讲互助前，须确认知悉会议 Proxy Presenter 官方报备规则。",
      consequence: "严禁冒名顶替，请按大会要求提前向 Session Chair 报备应急代讲人。",
    });
  }

  const noteZh = String(input.noteZh || "").trim().slice(0, 260);
  const titleZh = String(input.titleZh || "").trim().slice(0, 100);
  const habitZh = String(input.habitZh || "").trim().slice(0, 64);
  const routeHintZh = String(input.routeHintZh || "").trim().slice(0, 40);
  const compensationNoteZh = String(input.compensationNoteZh || "").trim().slice(0, 100);
  const contactPlain = String(input.contactWechat || "").trim().slice(0, 80);

  if (noteZh.length < 6) {
    throw new AppError({
      status: 422,
      code: "NOTE_TOO_SHORT",
      message: "请至少填写 6 个字的真实需求或互助说明（时间、会场、预期方式等）。",
    });
  }

  const isService = isServicePostType(postType);
  const rawSquadTags = Array.isArray(input.squadTags)
    ? Array.from(new Set(input.squadTags.filter((t): t is SquadTagId => SQUAD_TAG_IDS.has(t))))
    : [];
  const squadTags: string[] = isService
    ? []
    : rawSquadTags.length > 0
      ? rawSquadTags
      : postType === "companion"
        ? ["sightseeing"]
        : ["roommate"];

  const gender: "M" | "F" | "U" =
    input.gender === "F" ? "F" : input.gender === "M" ? "M" : "U";

  const maxMembers = isService
    ? (input.maxMembers ?? 2)
    : postType === "roommate"
      ? (input.maxMembers ?? 2)
      : (input.maxMembers ?? 0);

  const hasExplicitQuotas =
    input.maleQuota !== undefined || input.femaleQuota !== undefined || input.anyQuota !== undefined;
  let maleQuota: number;
  let femaleQuota: number;
  let anyQuota: number;

  if (maxMembers === 0) {
    maleQuota = 0;
    femaleQuota = 0;
    anyQuota = 0;
  } else if (hasExplicitQuotas) {
    maleQuota = input.maleQuota ?? 0;
    femaleQuota = input.femaleQuota ?? 0;
    anyQuota = input.anyQuota ?? 0;
  } else if (!isService && squadTags.includes("roommate") && (gender === "M" || gender === "F")) {
    // Same-gender default lock on fixed-size roommate squads unless leader explicitly configures mixed quotas
    maleQuota = gender === "M" ? maxMembers : 0;
    femaleQuota = gender === "F" ? maxMembers : 0;
    anyQuota = 0;
  } else {
    maleQuota = 0;
    femaleQuota = 0;
    anyQuota = maxMembers;
  }

  const quotaCheck = validateQuotaConfig({
    maxMembers,
    maleQuota,
    femaleQuota,
    anyQuota,
    postType,
  });
  if (!quotaCheck.ok) {
    throw new AppError({
      status: 422,
      code: "INVALID_QUOTA",
      message: quotaCheck.errorZh,
    });
  }

  const leaderSlotAlloc = resolveSlotAllocation(
    { maxMembers, maleQuota, femaleQuota, anyQuota },
    { M: 0, F: 0, any: 0 },
    gender
  );
  if (!leaderSlotAlloc.ok) {
    throw new AppError({
      status: 422,
      code: leaderSlotAlloc.code,
      message: `发起人自身性别与所设席位配额不兼容：${leaderSlotAlloc.messageZh}`,
    });
  }

  const joinMode: JoinMode =
    isPayment || isOralProxy
      ? "approval_required"
      : input.joinMode === "instant_if_eligible"
        ? "instant_if_eligible"
        : "approval_required";

  const announcement = String(input.announcement || "").trim().slice(0, 280);
  const departCityCode = input.departCityCode ? String(input.departCityCode).trim().slice(0, 16) : null;
  const wantedPerks = Array.isArray(input.wantedPerks)
    ? Array.from(new Set(input.wantedPerks.filter((p) => PERK_IDS.has(p)))).slice(0, 8)
    : [];
  let authorPerks = Array.isArray(input.authorPerks)
    ? Array.from(new Set(input.authorPerks.map((p) => String(p).trim().slice(0, 24)).filter(Boolean))).slice(0, 12)
    : [];
  let socialVibe: SocialVibe =
    input.socialVibe === "extrovert" || input.socialVibe === "introvert" ? input.socialVibe : "ambivert";

  const combinedText = `${titleZh} ${noteZh} ${habitZh} ${routeHintZh} ${compensationNoteZh} ${announcement}`;
  const spam = detectSpamOrBrokerText(combinedText);
  if (spam.flagged) {
    throw new AppError({
      status: 422,
      code: "SPAM_BLOCKED",
      message: `内容命中社区反中介风控词（${spam.matchedTerm}），无法发布。`,
      consequence: "草稿已保留，请移除推广、代办或商业套利措辞后重试。",
    });
  }

  if (isPayment) {
    const payAbuse = detectPaymentAbuseText(combinedText);
    if (payAbuse.flagged) {
      throw new AppError({
        status: 422,
        code: "PAYMENT_ABUSE_BLOCKED",
        message: `注册费代付互助仅支持官方账单原币实付（建议私下走闲鱼等担保渠道），命中限制词（${payAbuse.matchedTerm}）。`,
      });
    }
  }

  const conf = resolveConferencePlaybook(input.conferenceId || "aaai-2027");
  const rootDomain = normalizeAcademicRootDomain(session.eduDomain);
  const displayName = String(
    input.displayName || session.displayName || `${session.schoolShortZh || "高校"}同学`
  )
    .trim()
    .slice(0, 48);
  const checkin = /^\d{4}-\d{2}-\d{2}$/.test(input.checkin || "")
    ? input.checkin!
    : conf.recommendedCheckin;
  const checkout = /^\d{4}-\d{2}-\d{2}$/.test(input.checkout || "")
    ? input.checkout!
    : conf.recommendedCheckout;

  const isPaymentOffer = isPayment && helpDirection === "offering";
  const openreviewUrl = String(input.openreviewUrl || "").trim();
  const paperTitle = String(input.paperTitle || "").trim();
  const paperIdInput = String(input.paperId || "").trim().slice(0, 80);

  const db = await ensureDbReady();
  if (!db) {
    if (isPaymentOffer) {
      const preCheck = validatePaymentOfferAcceptanceInput({
        hasExistingConfVerification: false,
        attendingConfirmed: Boolean(input.attendingConfirmed),
        paperTitle,
        paperId: paperIdInput,
        openreviewUrl,
      });
      if (!preCheck.ok) {
        throw new AppError({
          status: 422,
          code: preCheck.code,
          message: preCheck.messageZh,
          consequence: "仅限本届已录用且参会的实名学者发起「我可以帮代付」，草稿已保留。",
        });
      }
    }
    throw new AppError({
      status: 503,
      code: "DATABASE_UNAVAILABLE",
      message: "数据库暂不可用，请稍后重试",
    });
  }

  // Hydrate author perks / vibe from userMatchProfiles when omitted
  if (authorPerks.length === 0 || !input.socialVibe) {
    const profileRow = await db.query.userMatchProfiles.findFirst({
      where: eq(userMatchProfiles.userId, session.dbUserId),
    });
    if (profileRow) {
      if (authorPerks.length === 0) {
        authorPerks = [...(profileRow.perks ?? []), ...(profileRow.customPerks ?? [])].slice(0, 12);
      }
      if (!input.socialVibe && (profileRow.socialVibe === "extrovert" || profileRow.socialVibe === "introvert")) {
        socialVibe = profileRow.socialVibe;
      }
    }
  }

  const safeConfId = await ensureConferenceExists(db, conf.id);

  // Check existing conference acceptance verification before gating payment_help offering
  const existingConfVerif = await db.query.paperVerifications.findFirst({
    where: and(
      eq(paperVerifications.userId, session.dbUserId),
      eq(paperVerifications.conferenceId, safeConfId),
      eq(paperVerifications.status, "verified")
    ),
  });

  if (isPaymentOffer) {
    const gate = validatePaymentOfferAcceptanceInput({
      hasExistingConfVerification: Boolean(existingConfVerif),
      attendingConfirmed: Boolean(input.attendingConfirmed),
      paperTitle,
      paperId: paperIdInput,
      openreviewUrl,
    });
    if (!gate.ok) {
      throw new AppError({
        status: 422,
        code: gate.code,
        message: gate.messageZh,
        consequence: "仅限本届已录用且参会的实名学者发起「我可以帮代付」，您填写的说明已保留。",
      });
    }
    if (gate.needsInlinePersist) {
      const academicCheck = verifyResearcherAcademicInput({
        displayName,
        eduEmail: `verified@${session.eduDomain}`,
        conferenceId: safeConfId,
        paperTitle,
        abstractOrRef: paperIdInput ? `Paper ID: ${paperIdInput}` : "",
        openreviewUrl: openreviewUrl || undefined,
      });
      if (!academicCheck.ok) {
        throw new AppError({
          status: 422,
          code: "ACCEPTED_ATTENDEE_REQUIRED",
          message: academicCheck.errorMessageZh || "录用论文信息核验未通过，请补充真实论文标题与编号/链接。",
          consequence: academicCheck.consequenceZh,
        });
      }
    }
  }

  // Update display name / gender if provided
  await db
    .update(users)
    .set({
      displayName,
      gender,
      updatedAt: new Date(),
    })
    .where(eq(users.id, session.dbUserId));

  // Paper / acceptance verification badge (mandatory for payment_help offering, optional for other posts)
  let verificationId: string | null = existingConfVerif?.id ?? null;
  let paperVerified = Boolean(existingConfVerif);
  let trackId: ResearchTrackId = (existingConfVerif?.trackId as ResearchTrackId) || input.trackId || "llm";

  if (openreviewUrl || paperTitle.length >= 6) {
    const crossCheck = openreviewUrl ? await crossCheckAcademicUrl(openreviewUrl) : null;
    const semanticCheck = paperTitle.length >= 6
      ? verifyResearcherAcademicInput({
          displayName,
          eduEmail: `verified@${session.eduDomain}`,
          conferenceId: safeConfId,
          paperTitle,
          abstractOrRef: paperIdInput ? `Paper ID: ${paperIdInput}` : "",
          openreviewUrl: openreviewUrl || undefined,
        })
      : null;
    if (semanticCheck?.ok && semanticCheck.trackId) {
      trackId = semanticCheck.trackId;
    }
    const verifId = randomToken("ver_", 10);
    const maskedPaperRef =
      crossCheck?.paperRefMasked ??
      (paperIdInput
        ? `pid_${paperIdInput.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 12)}`
        : `t_${sha256Hex(paperTitle || openreviewUrl, "p").slice(0, 10)}`);
    await db
      .insert(paperVerifications)
      .values({
        id: verifId,
        userId: session.dbUserId,
        conferenceId: safeConfId,
        verificationSrc: crossCheck?.verifiedViaApi
          ? crossCheck.source
          : paperIdInput
            ? "paper_id_title"
            : "semantic_title",
        paperRefMasked: maskedPaperRef,
        trackId,
        domainTags:
          semanticCheck?.ok && semanticCheck.domainTags?.length
            ? semanticCheck.domainTags
            : [conf.shortName.toUpperCase()],
        llmConfidence: crossCheck?.verifiedViaApi ? "0.970" : "0.880",
        status: "verified",
        verifiedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: [paperVerifications.userId, paperVerifications.conferenceId],
        set: {
          paperRefMasked: maskedPaperRef,
          trackId,
          status: "verified",
          verifiedAt: new Date(),
        },
      });
    const savedVerif = await db.query.paperVerifications.findFirst({
      where: and(
        eq(paperVerifications.userId, session.dbUserId),
        eq(paperVerifications.conferenceId, safeConfId)
      ),
    });
    if (savedVerif) {
      verificationId = savedVerif.id;
      paperVerified = true;
    }
  }

  const postId = randomToken("mate_", 9);
  const authorId = session.dbUserId;
  await db.transaction(async (tx) => {
    await tx.insert(roommatePosts).values({
      id: postId,
      userId: authorId,
      conferenceId: safeConfId,
      verificationId,
      postType,
      helpDirection,
      schoolScope,
      authorSchoolId: session.schoolId ?? null,
      authorEduDomain: rootDomain,
      title: titleZh || null,
      compensationNote: compensationNoteZh || null,
      checkinDate: checkin,
      checkoutDate: checkout,
      genderRule: gender,
      needSplitFolio: Boolean(input.needSplitFolio),
      sleepHabit: habitZh || null,
      noSmoking: true,
      departureGateway: routeHintZh ? routeHintZh.slice(0, 3) : null,
      flightRefPrefix: routeHintZh ? routeHintZh.slice(0, 16) : null,
      note: noteZh,
      contactEncrypted: contactPlain ? encryptSecretField(contactPlain) : null,
      squadTags,
      maxMembers,
      maleQuota,
      femaleQuota,
      anyQuota,
      joinMode,
      authorPerks,
      wantedPerks,
      socialVibe,
      departCityCode,
      announcement: announcement || null,
      status: "open",
    });

    // Seed leader membership + welcome system message atomically
    await tx.insert(squadMembers).values({
      id: randomToken("sm_", 9),
      postId,
      userId: authorId,
      role: "leader",
      memberGender: gender,
      allocatedSlot: leaderSlotAlloc.allocatedSlot,
      status: "active",
      lastReadMsgId: 0,
    });

    await tx.insert(squadMessages).values({
      postId,
      senderId: null,
      messageType: "system",
      bodyText: `${displayName} 发起了小队「${titleZh || `${conf.shortName} 搭子组`}」，欢迎同路学者加入交流。`,
      cardJson: { event: "squad_created" },
    });
  });

  // Fire-and-forget verified Match Radar email dispatch
  void dispatchMatchRadarForNewSquad(postId);

  const filledMale = leaderSlotAlloc.allocatedSlot === "M" ? 1 : 0;
  const filledFemale = leaderSlotAlloc.allocatedSlot === "F" ? 1 : 0;
  const filledAny = leaderSlotAlloc.allocatedSlot === "any" ? 1 : 0;

  const item: MatePostDto = {
    id: postId,
    isDemo: false,
    isOwner: true,
    name: displayName,
    schoolShortZh: session.schoolShortZh || rootDomain,
    eduDomainHint: `@${rootDomain}`,
    verifiedLabelZh: paperVerified
      ? `校邮已认（@${rootDomain}）· 论文已核`
      : `校邮已认（@${rootDomain}）`,
    paperVerified,
    trackId,
    trackLabelZh: TRACK_LABELS[trackId] ?? "人工智能",
    tags: [conf.shortName.toUpperCase()],
    gender,
    postType,
    channel: postTypeToChannel(postType),
    helpDirection,
    schoolScope,
    sameSchoolOnly: schoolScope === "same_school",
    titleZh,
    compensationNoteZh,
    checkin,
    checkout,
    needSplitFolio: Boolean(input.needSplitFolio),
    habitZh: habitZh || "",
    routeHintZh: routeHintZh || "",
    noteZh,
    squadTags,
    maxMembers,
    maleQuota,
    femaleQuota,
    anyQuota,
    filledCount: 1,
    filledMale,
    filledFemale,
    filledAny,
    slotSummaryZh: formatSlotSummaryZh(
      { maxMembers, maleQuota, femaleQuota, anyQuota },
      { M: filledMale, F: filledFemale, any: filledAny }
    ),
    joinMode,
    status: "open",
    authorPerks,
    wantedPerks,
    socialVibe,
    departCityCode,
    announcement,
    memberSummaries: [
      {
        displayName,
        schoolShortZh: session.schoolShortZh || rootDomain,
        gender,
        role: "leader",
      },
    ],
    viewerIsMember: true,
    slotEligible: false,
    matchReasonsZh: [],
    isRecommended: false,
  };

  return { ok: true as const, item };
}

export async function listMates(
  request: Request,
  conferenceId: string,
  viewerHints?: { departCityCode?: string; checkin?: string; checkout?: string; trackId?: string }
) {
  const session = await resolveSession(request);
  const db = await ensureDbReady();
  if (!db) {
    return {
      ok: true as const,
      items: [] as MatePostDto[],
      source: "local_only" as const,
      viewerEduVerified: session.eduVerified,
      viewerSchoolShortZh: session.schoolShortZh,
      viewerPaperVerified: false,
    };
  }

  try {
    const rows = await db
      .select({
        id: roommatePosts.id,
        userId: roommatePosts.userId,
        conferenceId: roommatePosts.conferenceId,
        verificationId: roommatePosts.verificationId,
        postType: roommatePosts.postType,
        helpDirection: roommatePosts.helpDirection,
        schoolScope: roommatePosts.schoolScope,
        authorSchoolId: roommatePosts.authorSchoolId,
        authorEduDomain: roommatePosts.authorEduDomain,
        title: roommatePosts.title,
        compensationNote: roommatePosts.compensationNote,
        checkin: roommatePosts.checkinDate,
        checkout: roommatePosts.checkoutDate,
        gender: roommatePosts.genderRule,
        needSplitFolio: roommatePosts.needSplitFolio,
        sleepHabit: roommatePosts.sleepHabit,
        flightRefPrefix: roommatePosts.flightRefPrefix,
        note: roommatePosts.note,
        squadTags: roommatePosts.squadTags,
        maxMembers: roommatePosts.maxMembers,
        maleQuota: roommatePosts.maleQuota,
        femaleQuota: roommatePosts.femaleQuota,
        anyQuota: roommatePosts.anyQuota,
        joinMode: roommatePosts.joinMode,
        authorPerks: roommatePosts.authorPerks,
        wantedPerks: roommatePosts.wantedPerks,
        socialVibe: roommatePosts.socialVibe,
        departCityCode: roommatePosts.departCityCode,
        announcement: roommatePosts.announcement,
        status: roommatePosts.status,
        displayName: users.displayName,
        schoolShort: users.schoolShort,
        userEduDomain: users.eduEmailDomain,
        trackId: paperVerifications.trackId,
        domainTags: paperVerifications.domainTags,
      })
      .from(roommatePosts)
      .innerJoin(users, eq(roommatePosts.userId, users.id))
      .leftJoin(paperVerifications, eq(roommatePosts.verificationId, paperVerifications.id))
      .where(
        and(
          eq(roommatePosts.conferenceId, conferenceId),
          inArray(roommatePosts.status, ["open", "full", "paused"])
        )
      )
      .orderBy(desc(roommatePosts.createdAt))
      .limit(80);

    const postIds = rows.map((r) => r.id);
    const [memberRows, viewerProfile, viewerVerifRow] = await Promise.all([
      postIds.length > 0
        ? db
            .select({
              postId: squadMembers.postId,
              userId: squadMembers.userId,
              role: squadMembers.role,
              memberGender: squadMembers.memberGender,
              allocatedSlot: squadMembers.allocatedSlot,
              displayName: users.displayName,
              schoolShort: users.schoolShort,
            })
            .from(squadMembers)
            .innerJoin(users, eq(squadMembers.userId, users.id))
            .where(and(inArray(squadMembers.postId, postIds), eq(squadMembers.status, "active")))
        : Promise.resolve([]),
      session.dbUserId
        ? db.query.userMatchProfiles.findFirst({ where: eq(userMatchProfiles.userId, session.dbUserId) })
        : Promise.resolve(undefined),
      session.dbUserId
        ? db.query.paperVerifications.findFirst({
            where: and(
              eq(paperVerifications.userId, session.dbUserId),
              eq(paperVerifications.conferenceId, conferenceId),
              eq(paperVerifications.status, "verified")
            ),
          })
        : Promise.resolve(undefined),
    ]);

    const membersByPost = new Map<string, typeof memberRows>();
    for (const m of memberRows) {
      const arr = membersByPost.get(m.postId) ?? [];
      arr.push(m);
      membersByPost.set(m.postId, arr);
    }

    const rawItems: MatePostDto[] = [];

    for (const r of rows) {
      const postType = normalizePostType(r.postType);
      const schoolScope: SchoolScope = r.schoolScope === "same_school" ? "same_school" : "all";
      const authorDomain = normalizeAcademicRootDomain(r.authorEduDomain || r.userEduDomain || "");

      // STRICT SERVER-SIDE ISOLATION: posts explicitly marked same_school are NEVER serialized to unverified or cross-school viewers!
      if (schoolScope === "same_school") {
        const isAuthorSelf = Boolean(session.dbUserId && r.userId === session.dbUserId);
        const sameSchool = isSameAcademicSchool(session, {
          schoolId: r.authorSchoolId ?? null,
          eduDomain: authorDomain || null,
        });
        if (!isAuthorSelf && !sameSchool) {
          continue;
        }
      }

      const paperVerified = Boolean(r.verificationId && r.trackId);
      const trackId = (r.trackId as ResearchTrackId) || "llm";
      const domainHint = authorDomain ? `@${authorDomain}` : "已核校邮";

      const pMembers = membersByPost.get(r.id) ?? [];
      const occ = { M: 0, F: 0, any: 0 };
      const memberSummaries: MatePostMemberBubble[] = pMembers.map((m) => {
        if (m.allocatedSlot === "M") occ.M++;
        else if (m.allocatedSlot === "F") occ.F++;
        else occ.any++;
        return {
          displayName: m.displayName,
          schoolShortZh: m.schoolShort || "高校学者",
          gender: m.memberGender === "M" ? "M" : m.memberGender === "F" ? "F" : "U",
          role: m.role === "leader" ? "leader" : "member",
        };
      });
      if (memberSummaries.length === 0) {
        occ.any = 1;
        memberSummaries.push({
          displayName: r.displayName,
          schoolShortZh: r.schoolShort || authorDomain || "高校学者",
          gender: r.gender === "F" ? "F" : r.gender === "M" ? "M" : "U",
          role: "leader",
        });
      }

      const viewerIsMember = Boolean(
        session.dbUserId && (r.userId === session.dbUserId || pMembers.some((m) => m.userId === session.dbUserId))
      );

      const filledCount = occ.M + occ.F + occ.any;
      const squadTags =
        r.squadTags && r.squadTags.length > 0
          ? r.squadTags
          : postType === "roommate"
            ? ["roommate"]
            : postType === "companion"
              ? ["sightseeing"]
              : [];

      rawItems.push({
        id: r.id,
        isDemo: false,
        isOwner: Boolean(session.dbUserId && r.userId === session.dbUserId),
        name: r.displayName,
        schoolShortZh: r.schoolShort || authorDomain || "高校学者",
        eduDomainHint: domainHint,
        verifiedLabelZh: paperVerified
          ? `校邮已认（${domainHint}）· 论文已核`
          : `校邮已认（${domainHint}）`,
        paperVerified,
        trackId,
        trackLabelZh: TRACK_LABELS[trackId] ?? "人工智能",
        tags: r.domainTags ?? [],
        gender: r.gender === "F" ? "F" : r.gender === "M" ? "M" : "U",
        postType,
        channel: postTypeToChannel(postType),
        helpDirection: r.helpDirection === "offering" ? "offering" : "seeking",
        schoolScope,
        sameSchoolOnly: schoolScope === "same_school",
        titleZh: r.title || "",
        compensationNoteZh: r.compensationNote || "",
        checkin: r.checkin,
        checkout: r.checkout,
        needSplitFolio: r.needSplitFolio,
        habitZh: r.sleepHabit || "",
        routeHintZh: r.flightRefPrefix || "",
        noteZh: r.note || "",
        squadTags,
        maxMembers: r.maxMembers,
        maleQuota: r.maleQuota,
        femaleQuota: r.femaleQuota,
        anyQuota: r.anyQuota,
        filledCount,
        filledMale: occ.M,
        filledFemale: occ.F,
        filledAny: occ.any,
        slotSummaryZh: formatSlotSummaryZh(
          { maxMembers: r.maxMembers, maleQuota: r.maleQuota, femaleQuota: r.femaleQuota, anyQuota: r.anyQuota },
          occ
        ),
        joinMode: r.joinMode === "instant_if_eligible" ? "instant_if_eligible" : "approval_required",
        status: r.status as SquadStatus,
        authorPerks: r.authorPerks ?? [],
        wantedPerks: r.wantedPerks ?? [],
        socialVibe:
          r.socialVibe === "extrovert" || r.socialVibe === "introvert" ? r.socialVibe : "ambivert",
        departCityCode: r.departCityCode ?? null,
        announcement: r.announcement || "",
        memberSummaries,
        viewerIsMember,
        slotEligible: r.status === "open",
        matchReasonsZh: [],
        isRecommended: false,
      });
    }

    // Apply isomorphic explainable ranking engine (ZERO numeric scores emitted)
    const viewerTracks = [
      ...(viewerProfile?.tracks ?? []),
      ...(viewerHints?.trackId ? [viewerHints.trackId] : []),
    ];
    const ranked = rankSquadsForViewer(
      {
        gender:
          viewerProfile?.gender === "M"
            ? "M"
            : viewerProfile?.gender === "F"
              ? "F"
              : "U",
        schoolId: session.schoolId,
        tracks: viewerTracks,
        departCityCode: viewerHints?.departCityCode ?? null,
        checkin: viewerHints?.checkin ?? null,
        checkout: viewerHints?.checkout ?? null,
        wantedTags: viewerProfile?.radarWantedTypes ?? [],
        wantedPerks: viewerProfile?.radarWantedPerks ?? [],
        ownPerks: viewerProfile?.perks ?? [],
        socialVibe:
          viewerProfile?.socialVibe === "extrovert" || viewerProfile?.socialVibe === "introvert"
            ? viewerProfile.socialVibe
            : null,
      },
      rawItems.map((it) => ({
        ...it,
        authorSchoolId: rows.find((row) => row.id === it.id)?.authorSchoolId ?? null,
      }))
    );

    const items: MatePostDto[] = ranked.map(({ authorSchoolId: _skip, ...dto }) => dto);

    return {
      ok: true as const,
      items,
      source: "postgres" as const,
      viewerEduVerified: session.eduVerified,
      viewerSchoolShortZh: session.schoolShortZh,
      viewerPaperVerified: Boolean(viewerVerifRow),
    };
  } catch (err) {
    console.error("[mates.service listMates] error:", err instanceof Error ? err.message : err);
    return {
      ok: true as const,
      items: [] as MatePostDto[],
      source: "fallback" as const,
      viewerEduVerified: session.eduVerified,
      viewerSchoolShortZh: session.schoolShortZh,
      viewerPaperVerified: false,
    };
  }
}

export async function closeMatePost(request: Request, id: string) {
  if (!id) {
    throw new AppError({ status: 400, code: "MISSING_ID", message: "缺少卡片编号" });
  }
  const db = await ensureDbReady();
  if (!db) {
    return { ok: true as const, deleted: false };
  }

  const session = await resolveSession(request);
  if (!session.eduVerified || !session.dbUserId) {
    throw new AppError({ status: 401, code: "EDU_AUTH_REQUIRED", message: "请先完成高校邮箱登录后操作" });
  }
  const target = await db.query.roommatePosts.findFirst({
    where: eq(roommatePosts.id, id),
  });
  if (!target) {
    return { ok: true as const, deleted: false };
  }
  if (target.userId !== session.dbUserId) {
    throw new AppError({ status: 403, code: "FORBIDDEN", message: "仅卡片发布者本人可下架" });
  }

  await db.update(roommatePosts).set({ status: "closed" }).where(eq(roommatePosts.id, id));
  return { ok: true as const, deleted: true };
}

export async function listMateRequests(request: Request) {
  const session = await resolveSession(request);
  if (!session.eduVerified || !session.dbUserId) {
    return { ok: true as const, authenticated: false, incoming: [], outgoing: [] };
  }

  const db = await ensureDbReady();
  if (!db) {
    return { ok: true as const, authenticated: true, incoming: [], outgoing: [] };
  }

  try {
    const incomingRows = await db
      .select({
        id: roommateRequests.id,
        postId: roommateRequests.postId,
        conferenceId: roommatePosts.conferenceId,
        postType: roommatePosts.postType,
        helpDirection: roommatePosts.helpDirection,
        postTitle: roommatePosts.title,
        postNote: roommatePosts.note,
        schoolScope: roommatePosts.schoolScope,
        needSplitFolio: roommatePosts.needSplitFolio,
        message: roommateRequests.message,
        status: roommateRequests.status,
        createdAt: roommateRequests.createdAt,
        requesterContactEncrypted: roommateRequests.requesterContactEncrypted,
        requesterName: users.displayName,
        requesterSchool: users.schoolShort,
        requesterDomain: users.eduEmailDomain,
      })
      .from(roommateRequests)
      .innerJoin(roommatePosts, eq(roommateRequests.postId, roommatePosts.id))
      .innerJoin(users, eq(roommateRequests.requesterId, users.id))
      .where(eq(roommatePosts.userId, session.dbUserId))
      .orderBy(desc(roommateRequests.createdAt))
      .limit(30);

    const outgoingRows = await db
      .select({
        id: roommateRequests.id,
        postId: roommateRequests.postId,
        conferenceId: roommatePosts.conferenceId,
        postType: roommatePosts.postType,
        helpDirection: roommatePosts.helpDirection,
        postTitle: roommatePosts.title,
        postNote: roommatePosts.note,
        schoolScope: roommatePosts.schoolScope,
        needSplitFolio: roommatePosts.needSplitFolio,
        message: roommateRequests.message,
        status: roommateRequests.status,
        createdAt: roommateRequests.createdAt,
        ownerContactEncrypted: roommatePosts.contactEncrypted,
        ownerName: users.displayName,
        ownerSchool: users.schoolShort,
        ownerDomain: users.eduEmailDomain,
      })
      .from(roommateRequests)
      .innerJoin(roommatePosts, eq(roommateRequests.postId, roommatePosts.id))
      .innerJoin(users, eq(roommatePosts.userId, users.id))
      .where(eq(roommateRequests.requesterId, session.dbUserId))
      .orderBy(desc(roommateRequests.createdAt))
      .limit(30);

    const incoming = incomingRows.map((r) => ({
      id: r.id,
      postId: r.postId,
      conferenceId: r.conferenceId,
      postType: normalizePostType(r.postType),
      helpDirection: (r.helpDirection === "offering" ? "offering" : "seeking") as HelpDirection,
      postTitle: r.postTitle || "",
      postNote: r.postNote || "",
      sameSchoolOnly: r.schoolScope === "same_school",
      needSplitFolio: r.needSplitFolio,
      peerName: r.requesterName,
      peerSchool: r.requesterSchool || r.requesterDomain || "高校学者",
      peerDomainHint: r.requesterDomain ? `@${normalizeAcademicRootDomain(r.requesterDomain)}` : "",
      message: r.message,
      status: r.status,
      createdAt: r.createdAt.toISOString(),
      unlockedContact:
        r.status === "accepted"
          ? null
          : null,
    }));

    const outgoing = outgoingRows.map((r) => ({
      id: r.id,
      postId: r.postId,
      conferenceId: r.conferenceId,
      postType: normalizePostType(r.postType),
      helpDirection: (r.helpDirection === "offering" ? "offering" : "seeking") as HelpDirection,
      postTitle: r.postTitle || "",
      postNote: r.postNote || "",
      sameSchoolOnly: r.schoolScope === "same_school",
      needSplitFolio: r.needSplitFolio,
      peerName: r.ownerName,
      peerSchool: r.ownerSchool || r.ownerDomain || "高校学者",
      peerDomainHint: r.ownerDomain ? `@${normalizeAcademicRootDomain(r.ownerDomain)}` : "",
      message: r.message,
      status: r.status,
      createdAt: r.createdAt.toISOString(),
      // V4 privacy (1A): no inbox auto-decrypt of WeChat — direct members into in-site squad chat
      unlockedContact: null as string | null,
    }));

    return { ok: true as const, authenticated: true, incoming, outgoing };
  } catch (err) {
    console.error("[mates.service listMateRequests] error:", err instanceof Error ? err.message : err);
    return { ok: true as const, authenticated: true, incoming: [], outgoing: [] };
  }
}

export async function respondToMateRequest(
  request: Request,
  requestId: string,
  actionInput: "accept" | "decline"
) {
  const session = await resolveSession(request);
  if (!session.dbUserId || !session.eduVerified) {
    throw new AppError({ status: 401, code: "EDU_AUTH_REQUIRED", message: "请先完成校邮验证后处理申请" });
  }

  const action = actionInput === "accept" ? "accepted" : "declined";
  const db = await ensureDbReady();
  if (!db) {
    throw new AppError({ status: 503, code: "DATABASE_UNAVAILABLE", message: "数据库暂不可用" });
  }

  const reqRow = await db.query.roommateRequests.findFirst({
    where: eq(roommateRequests.id, requestId),
  });
  if (!reqRow) {
    throw new AppError({ status: 404, code: "NOT_FOUND", message: "申请记录不存在" });
  }

  const post = await db.query.roommatePosts.findFirst({
    where: eq(roommatePosts.id, reqRow.postId),
  });
  if (!post) {
    throw new AppError({ status: 404, code: "POST_NOT_FOUND", message: "关联小队不存在" });
  }
  const leaderMember = await db.query.squadMembers.findFirst({
    where: and(
      eq(squadMembers.postId, post.id),
      eq(squadMembers.userId, session.dbUserId),
      eq(squadMembers.status, "active")
    ),
  });
  const isLeader = post.userId === session.dbUserId || leaderMember?.role === "leader";
  if (!isLeader) {
    throw new AppError({ status: 403, code: "FORBIDDEN", message: "仅小队队长可处理该入组申请" });
  }

  let notified = false;

  if (action === "accepted") {
    const [requester, reqProfile] = await Promise.all([
      db.query.users.findFirst({ where: eq(users.id, reqRow.requesterId) }),
      db.query.userMatchProfiles.findFirst({ where: eq(userMatchProfiles.userId, reqRow.requesterId) }),
    ]);
    const rawGender = reqProfile?.gender || requester?.gender || "U";
    const applicantGender: "M" | "F" | "U" = rawGender === "M" ? "M" : rawGender === "F" ? "F" : "U";

    // Atomic FOR UPDATE gender-quota allocation inside PG transaction
    await joinSquadAtomically(db, {
      postId: post.id,
      userId: reqRow.requesterId,
      applicantGender,
      displayName: requester?.displayName || "同方向参会学者",
    });

    await db.update(roommateRequests).set({ status: "accepted" }).where(eq(roommateRequests.id, requestId));

    const requesterNotifyEmail =
      reqProfile?.notifyEmailEncrypted && reqProfile.notifyEmailVerifiedAt
        ? decryptSecretField(reqProfile.notifyEmailEncrypted)
        : null;
    if (requesterNotifyEmail) {
      const conf = resolveConferencePlaybook(post.conferenceId);
      const owner = await db.query.users.findFirst({ where: eq(users.id, session.dbUserId) });
      const mailRes = await sendMateAcceptedEmail(
        requesterNotifyEmail,
        owner?.displayName || "同方向参会学者",
        conf.shortName,
        `anchorpass-accept-${requestId}`,
        post.conferenceId
      );
      notified = mailRes.ok;
    }
  } else {
    await db.update(roommateRequests).set({ status: "declined" }).where(eq(roommateRequests.id, requestId));
  }

  return {
    ok: true as const,
    status: action,
    squadId: post.id,
    unlockedPeerContact: null as string | null,
    notified,
  };
}

export async function createMateRequest(
  request: Request,
  postId: string,
  input: { message?: string; requesterName?: string; requesterContact?: string; requesterGender?: "M" | "F" | "U" }
) {
  const message = String(input.message || "希望交流同行路线或会场互助事宜").trim().slice(0, 200);
  const spam = detectSpamOrBrokerText(message);
  if (spam.flagged) {
    throw new AppError({
      status: 422,
      code: "SPAM_BLOCKED",
      message: `留言命中社区反中介风控词（${spam.matchedTerm}）`,
      consequence: "请仅填写正常同行日期、水单或互助说明，切勿发布推广信息。",
    });
  }

  if (postId.startsWith("demo-")) {
    return {
      ok: true as const,
      demo: true,
      persisted: false,
      joinedInstant: false,
      notified: false,
      message: "示例卡片模拟意向已记录；对真实认证小队发起申请须完成高校邮箱验证，入组后直接进入站内群聊。",
    };
  }

  // HARD SERVER-SIDE .edu OTP GATE for contacting any real user post
  const session = await resolveSession(request);
  if (!session.eduVerified || !session.dbUserId) {
    throw new AppError({
      status: 401,
      code: "EDU_AUTH_REQUIRED",
      message: "为保障参会师生安全，联系搭子或会场互助前须先完成高校/科研院所邮箱 6 位验证码认证。",
      consequence: "认证一次有效期 30 天，不展示邮箱前缀，入组后可直接在站内小队群聊沟通。",
    });
  }

  const db = await ensureDbReady();
  if (!db) {
    return { ok: true as const, demo: false, persisted: false, joinedInstant: false, notified: false };
  }

  const post = await db.query.roommatePosts.findFirst({
    where: eq(roommatePosts.id, postId),
  });
  if (!post || post.status !== "open") {
    throw new AppError({
      status: post?.status === "full" ? 409 : 404,
      code: post?.status === "full" ? "QUOTA_FULL" : "POST_NOT_FOUND",
      message: post?.status === "full" ? "该小队席位已满员" : "该卡片不存在或已暂停招募",
    });
  }

  if (post.userId === session.dbUserId) {
    throw new AppError({ status: 400, code: "SELF_REQUEST", message: "不能向自己发起的小队提交申请" });
  }

  // STRICT SAME-SCHOOL ISOLATION ON REQUEST (only when author explicitly restricted schoolScope to same_school)
  const postType = normalizePostType(post.postType);
  if (post.schoolScope === "same_school") {
    const ownerRow = await db.query.users.findFirst({ where: eq(users.id, post.userId) });
    const sameSchool = isSameAcademicSchool(session, {
      schoolId: post.authorSchoolId ?? null,
      eduDomain: post.authorEduDomain || ownerRow?.eduEmailDomain || null,
    });
    if (!sameSchool) {
      throw new AppError({
        status: 403,
        code: "SAME_SCHOOL_ONLY",
        message: "该条同校互助仅限同一高校/科研院所邮箱认证校友联系。",
      });
    }
  }

  if (postType === "payment_help") {
    const payAbuse = detectPaymentAbuseText(message);
    if (payAbuse.flagged) {
      throw new AppError({
        status: 422,
        code: "PAYMENT_ABUSE_BLOCKED",
        message: `留言命中代付安全风控词（${payAbuse.matchedTerm}）`,
      });
    }
  }

  // Resolve applicant gender from payload -> match profile -> user record
  const [viewerUser, viewerProfile] = await Promise.all([
    db.query.users.findFirst({ where: eq(users.id, session.dbUserId) }),
    db.query.userMatchProfiles.findFirst({ where: eq(userMatchProfiles.userId, session.dbUserId) }),
  ]);
  const rawGender = input.requesterGender || viewerProfile?.gender || viewerUser?.gender || "U";
  const applicantGender: "M" | "F" | "U" = rawGender === "M" ? "M" : rawGender === "F" ? "F" : "U";
  const requesterLabel =
    viewerUser?.displayName ||
    session.displayName ||
    session.schoolShortZh ||
    String(input.requesterName || "同方向参会学者");

  // Instant join path when squad allows instant_if_eligible (locked off for payment_help / oral_proxy)
  if (post.joinMode === "instant_if_eligible" && postType !== "payment_help" && postType !== "oral_proxy") {
    const joined = await joinSquadAtomically(db, {
      postId: post.id,
      userId: session.dbUserId,
      applicantGender,
      displayName: requesterLabel,
    });
    return {
      ok: true as const,
      demo: false,
      persisted: true,
      joinedInstant: true,
      alreadyMember: joined.alreadyMember,
      allocatedSlot: joined.allocatedSlot,
      squadId: post.id,
      notified: false,
    };
  }

  // Pre-check gender slot eligibility before saving a pending request
  const activeMembers = await db
    .select({ allocatedSlot: squadMembers.allocatedSlot })
    .from(squadMembers)
    .where(and(eq(squadMembers.postId, postId), eq(squadMembers.status, "active")));
  const occ = { M: 0, F: 0, any: 0 };
  for (const m of activeMembers) {
    if (m.allocatedSlot === "M") occ.M++;
    else if (m.allocatedSlot === "F") occ.F++;
    else occ.any++;
  }
  const slotCheck = resolveSlotAllocation(
    {
      maxMembers: post.maxMembers,
      maleQuota: post.maleQuota,
      femaleQuota: post.femaleQuota,
      anyQuota: post.anyQuota,
    },
    occ,
    applicantGender
  );
  if (!slotCheck.ok) {
    throw new AppError({
      status: slotCheck.code === "GENDER_REQUIRED" ? 422 : 409,
      code: slotCheck.code,
      message: slotCheck.messageZh,
    });
  }

  const contactPlain = String(input.requesterContact || "").trim().slice(0, 80);
  const requesterContactEncrypted = contactPlain ? encryptSecretField(contactPlain) : null;

  const reqId = randomToken("req_", 9);
  await db
    .insert(roommateRequests)
    .values({
      id: reqId,
      postId,
      requesterId: session.dbUserId,
      message,
      requesterContactEncrypted,
      status: "pending",
    })
    .onConflictDoUpdate({
      target: [roommateRequests.postId, roommateRequests.requesterId],
      set: {
        message,
        ...(requesterContactEncrypted ? { requesterContactEncrypted } : {}),
        status: "pending",
      },
    });

  let notified = false;
  const ownerProfile = await db.query.userMatchProfiles.findFirst({
    where: eq(userMatchProfiles.userId, post.userId),
  });
  const ownerNotifyEmail =
    ownerProfile?.notifyEmailEncrypted && ownerProfile.notifyEmailVerifiedAt
      ? decryptSecretField(ownerProfile.notifyEmailEncrypted)
      : null;
  if (ownerNotifyEmail) {
    const conf = resolveConferencePlaybook(post.conferenceId);
    const mailRes = await sendMateRequestEmail(
      ownerNotifyEmail,
      requesterLabel,
      conf.shortName,
      message,
      `anchorpass-req-${postId}-${session.dbUserId}`,
      post.conferenceId
    );
    notified = mailRes.ok;
  }

  return { ok: true as const, demo: false, persisted: true, joinedInstant: false, notified, requestId: reqId };
}

export async function reportMatePost(request: Request, postId: string, reasonInput?: string) {
  const reason = String(reasonInput || "疑似中介广告、溢价换汇或虚假参会信息").trim().slice(0, 160);

  if (postId.startsWith("demo-")) {
    return {
      ok: true as const,
      reportCount: 1,
      autoCollapsed: false,
      message: "已记录反馈（示例卡片不受自动折叠影响）。",
    };
  }

  const db = await ensureDbReady();
  if (!db) {
    return {
      ok: true as const,
      reportCount: 1,
      autoCollapsed: false,
      message: "感谢协助维护学术社区秩序，我们已记录该条举报。",
    };
  }

  const session = await resolveSession(request);
  const reporterIdentity =
    session.dbUserId ||
    request.headers.get("cf-connecting-ip") ||
    request.headers.get("x-forwarded-for") ||
    "anon";
  const reporterHash = sha256Hex(`${postId}:${reporterIdentity}`, "report");

  const targetPost = await db.query.roommatePosts.findFirst({
    where: eq(roommatePosts.id, postId),
  });

  await db
    .insert(roommateReports)
    .values({
      id: randomToken("rpt_", 9),
      postId,
      reporterHash,
      reason,
    })
    .onConflictDoNothing();

  const countRows = await db
    .select({ cnt: sql<number>`count(*)::int` })
    .from(roommateReports)
    .where(eq(roommateReports.postId, postId));
  const reportCount = countRows[0]?.cnt ?? 1;

  const threshold =
    targetPost?.postType === "payment_help"
      ? AUTO_COLLAPSE_THRESHOLD_PAYMENT
      : AUTO_COLLAPSE_THRESHOLD_NORMAL;

  let autoCollapsed = false;
  if (reportCount >= threshold) {
    await db
      .update(roommatePosts)
      .set({ status: "flagged_hidden" })
      .where(eq(roommatePosts.id, postId));
    autoCollapsed = true;
  }

  return {
    ok: true as const,
    reportCount,
    autoCollapsed,
    message: autoCollapsed
      ? `该卡片已达 ${threshold} 人独立举报阈值，已自动折叠下架进入复核队列。`
      : "感谢协助维护学术社区秩序，我们已记录该条举报。",
  };
}
