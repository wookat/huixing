import {
  and,
  ensureConferenceExists,
  ensureDbReady,
  eq,
  paperVerifications,
  roommatePosts,
  squadMembers,
  squadMessages,
  users,
} from "@anchorpass/db";
import { detectPaymentAbuseText, detectSpamOrBrokerText, verifyResearcherAcademicInput } from "@anchorpass/domain";
import { normalizeAcademicRootDomain, resolveConferencePlaybook } from "@anchorpass/playbooks";
import { encryptSecretField, randomToken, sha256Hex } from "../lib/crypto";
import { crossCheckAcademicUrl } from "../lib/openreview";
import { resolveSession } from "../lib/session";
import { AppError } from "../middleware/error-envelope";
import { normalizePostType } from "./mates.service";

const TRACK_LABELS: Record<string, string> = {
  llm: "大模型与推理",
  cv: "计算机视觉与多模态",
  robotics: "具身智能与机器人",
  safety: "AI 安全、对齐与智能体",
  datamining: "图学习与数据挖掘",
};

export async function verifyPaperAndOptionallyPublishMate(
  request: Request,
  body: Record<string, unknown>
) {
  const openreviewUrl = typeof body.openreviewUrl === "string" ? body.openreviewUrl.trim() : "";
  const crossCheck = await crossCheckAcademicUrl(openreviewUrl);

  const paperTitleInput = String(body.paperTitle || "").trim() || crossCheck.matchedTitle || "";
  const abstractInput = [String(body.abstractOrRef || "").trim(), crossCheck.extractedSummary || ""]
    .filter(Boolean)
    .join(" ");

  const res = verifyResearcherAcademicInput({
    displayName: String(body.displayName || ""),
    eduEmail: String(body.eduEmail || ""),
    conferenceId: String(body.conferenceId || "aaai-2027"),
    paperTitle: paperTitleInput,
    abstractOrRef: abstractInput,
    openreviewUrl: openreviewUrl || undefined,
  });

  if (!res.ok || !res.trackId) {
    throw new AppError({
      status: 422,
      code: "ACADEMIC_VERIFY_FAILED",
      field: res.errorField,
      message: res.errorMessageZh || "学术核验未通过，请检查输入信息",
      consequence: res.consequenceZh,
    });
  }

  const extraSpam = detectSpamOrBrokerText(`${body.habitZh || ""} ${body.routeHintZh || ""}`);
  if (extraSpam.flagged) {
    throw new AppError({
      status: 422,
      code: "SPAM_BLOCKED",
      message: `内容命中社区反中介风控词（${extraSpam.matchedTerm}）`,
      consequence: "草稿已保留，请删除推广或代办话术后重新提交。",
    });
  }

  const verifiedTrackId = res.trackId;
  const verifiedConfidence = crossCheck.verifiedViaApi
    ? Math.max(res.confidence ?? 0.9, 0.97)
    : (res.confidence ?? 0.85);
  const verifiedTags = res.domainTags ?? [];

  const session = await resolveSession(request);
  const willPublish = body.publishPost !== false;

  // HARD SERVER-SIDE .edu OTP GATE: never allow unverified users to spoof another university email and publish to the plaza!
  if (willPublish && (!session.eduVerified || !session.dbUserId || !session.eduDomain)) {
    throw new AppError({
      status: 401,
      code: "EDU_AUTH_REQUIRED",
      message: "发布卡片至广场前，须先完成高校/科研院所邮箱 6 位验证码核验，防止冒用他人校邮。",
      consequence: "您的论文与意向草稿已保留；点击下方发送 6 位验证码验证通过后即可立即发布。",
    });
  }

  const emailClean = String(body.eduEmail || "").trim().toLowerCase();
  const emailDomain = session.eduDomain || emailClean.split("@")[1] || "";
  const rootDomain = normalizeAcademicRootDomain(emailDomain);
  const displayName = String(body.displayName || "认证参会作者").trim().slice(0, 48);
  const conf = resolveConferencePlaybook(String(body.conferenceId || "aaai-2027"));
  const conferenceId = conf.id;
  const gender = body.gender === "F" ? "F" : body.gender === "M" ? "M" : "U";
  const postType = normalizePostType(typeof body.postType === "string" ? body.postType : "roommate");
  const helpDirection = body.helpDirection === "offering" ? "offering" : "seeking";
  const schoolScope = body.schoolScope === "same_school" ? "same_school" : "all";
  const needSplitFolio = Boolean(body.needSplitFolio);
  const contactPlain = String(body.contactWechat || "").trim().slice(0, 80);
  const paperTitle = paperTitleInput.slice(0, 140);
  const habitZh = String(body.habitZh || "作息规律 · 已通过学术方向校验").trim().slice(0, 64);
  const routeHintZh = String(body.routeHintZh || "可同城或同网关同行").trim().slice(0, 40);
  const compensationNoteZh = String(body.compensationNoteZh || "").trim().slice(0, 100);
  const titleZh = String(body.titleZh || "").trim().slice(0, 100);

  if (postType === "payment_help") {
    const payAbuse = detectPaymentAbuseText(`${titleZh} ${paperTitle} ${habitZh} ${compensationNoteZh}`);
    if (payAbuse.flagged) {
      throw new AppError({
        status: 422,
        code: "PAYMENT_ABUSE_BLOCKED",
        message: `注册费代付互助仅支持官方账单原币实付（建议私下走闲鱼等担保渠道），命中限制词（${payAbuse.matchedTerm}）。`,
      });
    }
  }

  const verificationSrc = crossCheck.verifiedViaApi
    ? crossCheck.source
    : openreviewUrl
      ? "openreview_url"
      : "semantic_title";
  const paperRefMasked =
    crossCheck.paperRefMasked ??
    (openreviewUrl ? openreviewUrl.slice(-16) : `t_${sha256Hex(paperTitle, "p").slice(0, 10)}`);

  let persistedPostId: string | null = null;
  let persistedToDb = false;
  const db = await ensureDbReady();

  // STRICT AUTH BOUNDARY: only persist to PostgreSQL when caller holds a verified .edu session,
  // and ONLY touch session.dbUserId (never allow unauthenticated body.eduEmail to spoof/mutate another user).
  if (db && session.eduVerified && session.dbUserId) {
    const safeConfId = await ensureConferenceExists(db, conferenceId);
    const userId = session.dbUserId;

    await db
      .update(users)
      .set({
        displayName,
        schoolShort: session.schoolShortZh ?? res.schoolShortZh,
        gender,
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId));

    const verifId = randomToken("ver_", 10);
    await db
      .insert(paperVerifications)
      .values({
        id: verifId,
        userId,
        conferenceId: safeConfId,
        verificationSrc,
        paperRefMasked,
        trackId: verifiedTrackId,
        domainTags: verifiedTags,
        llmConfidence: verifiedConfidence.toFixed(3),
        status: "verified",
        verifiedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: [paperVerifications.userId, paperVerifications.conferenceId],
        set: {
          verificationSrc,
          paperRefMasked,
          trackId: verifiedTrackId,
          domainTags: verifiedTags,
          llmConfidence: verifiedConfidence.toFixed(3),
          verifiedAt: new Date(),
        },
      });

    const savedVerif = await db.query.paperVerifications.findFirst({
      where: and(eq(paperVerifications.userId, userId), eq(paperVerifications.conferenceId, safeConfId)),
    });
    persistedToDb = Boolean(savedVerif);

    if (willPublish && savedVerif) {
      const createdPostId = randomToken("mate_", 9);
      const maleQuota = gender === "M" && postType === "roommate" ? 2 : 0;
      const femaleQuota = gender === "F" && postType === "roommate" ? 2 : 0;
      const anyQuota = maleQuota === 0 && femaleQuota === 0 ? 2 : 0;
      const leaderAllocatedSlot: "M" | "F" | "any" =
        maleQuota > 0 ? "M" : femaleQuota > 0 ? "F" : "any";
      const squadTags =
        postType === "roommate" ? ["roommate"] : postType === "companion" ? ["sightseeing"] : [];

      await db.transaction(async (tx) => {
        await tx.insert(roommatePosts).values({
          id: createdPostId,
          userId,
          conferenceId: safeConfId,
          verificationId: savedVerif.id,
          postType,
          helpDirection,
          schoolScope,
          authorSchoolId: session.schoolId ?? null,
          authorEduDomain: rootDomain || null,
          title: titleZh || null,
          compensationNote: compensationNoteZh || null,
          checkinDate: conf.recommendedCheckin,
          checkoutDate: conf.recommendedCheckout,
          genderRule: gender,
          needSplitFolio,
          sleepHabit: habitZh,
          noSmoking: true,
          departureGateway: routeHintZh.slice(0, 3),
          flightRefPrefix: routeHintZh.slice(0, 16),
          note: paperTitle.slice(0, 260),
          contactEncrypted: contactPlain ? encryptSecretField(contactPlain) : null,
          squadTags,
          maxMembers: 2,
          maleQuota,
          femaleQuota,
          anyQuota,
          joinMode: "approval_required",
          status: "open",
        });

        await tx.insert(squadMembers).values({
          id: randomToken("sm_", 9),
          postId: createdPostId,
          userId,
          role: "leader",
          memberGender: gender,
          allocatedSlot: leaderAllocatedSlot,
          status: "active",
          lastReadMsgId: 0,
        });

        await tx.insert(squadMessages).values({
          postId: createdPostId,
          senderId: null,
          messageType: "system",
          bodyText: `${displayName} 发起了小队「${titleZh || `${conf.shortName} 搭子组`}」，欢迎同路学者加入交流。`,
          cardJson: { event: "squad_created" },
        });
      });

      persistedPostId = createdPostId;
    }
  }

  return {
    ok: true as const,
    data: {
      ...res,
      trackId: verifiedTrackId,
      domainTags: verifiedTags,
      confidence: verifiedConfidence,
      trackLabelZh: TRACK_LABELS[verifiedTrackId] ?? res.trackLabelZh,
      verificationSrc,
      crossCheckedApi: crossCheck.verifiedViaApi,
      matchedApiTitle: crossCheck.matchedTitle,
      postId: persistedPostId,
      persisted: persistedToDb,
    },
  };
}
