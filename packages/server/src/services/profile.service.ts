import {
  and,
  desc,
  eduOtpChallenges,
  ensureDbReady,
  eq,
  gt,
  isNull,
  roommatePosts,
  squadMembers,
  userMatchProfiles,
  users,
} from "@anchorpass/db";
import {
  detectPaymentAbuseText,
  detectSpamOrBrokerText,
  formatSlotSummaryZh,
  PERK_IDS,
  rankSquadsForViewer,
  type SocialVibe,
} from "@anchorpass/domain";
import { resolveConferencePlaybook } from "@anchorpass/playbooks";
import {
  decryptSecretField,
  encryptSecretField,
  generateSixDigitOtp,
  randomToken,
  sha256Hex,
  signPayloadToken,
  verifyPayloadToken,
} from "../lib/crypto";
import { resolveSession } from "../lib/session";
import { sendMatchRadarAlertEmail, sendRadarVerifyEmail } from "../lib/zmail";
import { AppError } from "../middleware/error-envelope";

const MAX_CUSTOM_PERKS = 3;
const MAX_RADAR_EMAILS_PER_DAY = 3;
const VALID_VIBES = new Set<SocialVibe>(["extrovert", "introvert", "ambivert"]);
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export interface MatchProfileDto {
  gender: "M" | "F" | "U";
  socialVibe: SocialVibe;
  tracks: string[];
  perks: string[];
  customPerks: string[];
  languages: string[];
  bioZh: string;
  hasWechatSaved: boolean;
  radarEnabled: boolean;
  radarConferenceIds: string[];
  radarWantedTypes: string[];
  radarWantedPerks: string[];
  notifyEmailHint: string | null;
  notifyEmailVerified: boolean;
  radarDispatchReady: boolean;
  radarSentToday: number;
  updatedAt: string | null;
}

export interface UpdateMatchProfileInput {
  gender?: "M" | "F" | "U";
  socialVibe?: SocialVibe;
  tracks?: string[];
  perks?: string[];
  customPerks?: string[];
  languages?: string[];
  bioZh?: string;
  wechatPlain?: string;
  radarEnabled?: boolean;
  radarConferenceIds?: string[];
  radarWantedTypes?: string[];
  radarWantedPerks?: string[];
  notifyEmail?: string;
}

function maskEmailHint(email: string | null | undefined): string | null {
  if (!email) return null;
  const [local, domain] = email.split("@");
  if (!local || !domain) return null;
  const visible = local.slice(0, Math.min(2, local.length));
  return `${visible}***@${domain}`;
}

function defaultProfile(eduDomainHint: string | null): MatchProfileDto {
  return {
    gender: "U",
    socialVibe: "ambivert",
    tracks: [],
    perks: [],
    customPerks: [],
    languages: [],
    bioZh: "",
    hasWechatSaved: false,
    radarEnabled: false,
    radarConferenceIds: [],
    radarWantedTypes: [],
    radarWantedPerks: [],
    notifyEmailHint: eduDomainHint ? `***@${eduDomainHint}` : null,
    notifyEmailVerified: false,
    radarDispatchReady: false,
    radarSentToday: 0,
    updatedAt: null,
  };
}

export function createRadarUnsubscribeToken(userId: string): string {
  return signPayloadToken({
    kind: "radar_unsub",
    userId,
    exp: Date.now() + 90 * 24 * 60 * 60 * 1000,
  });
}

export function verifyRadarUnsubscribeToken(token: string): string | null {
  const decoded = verifyPayloadToken<{ kind?: string; userId?: string }>(token);
  if (!decoded || decoded.kind !== "radar_unsub" || typeof decoded.userId !== "string" || !decoded.userId) {
    return null;
  }
  return decoded.userId;
}

export function validateMatchProfileInput(input: UpdateMatchProfileInput) {
  const gender: "M" | "F" | "U" =
    input.gender === "M" ? "M" : input.gender === "F" ? "F" : "U";
  const socialVibe: SocialVibe =
    input.socialVibe && VALID_VIBES.has(input.socialVibe) ? input.socialVibe : "ambivert";

  const tracks = Array.isArray(input.tracks)
    ? Array.from(new Set(input.tracks.map((s) => String(s).trim().slice(0, 24)).filter(Boolean))).slice(0, 5)
    : [];

  const perks = Array.isArray(input.perks)
    ? Array.from(new Set(input.perks.map((s) => String(s).trim()).filter((p) => PERK_IDS.has(p))))
    : [];

  const rawCustom = Array.isArray(input.customPerks)
    ? input.customPerks.map((s) => String(s).trim()).filter(Boolean)
    : [];
  if (rawCustom.length > MAX_CUSTOM_PERKS) {
    throw new AppError({
      status: 422,
      code: "TOO_MANY_CUSTOM_PERKS",
      message: `自定义优势标签最多填写 ${MAX_CUSTOM_PERKS} 个`,
    });
  }
  const customPerks: string[] = [];
  for (const tag of rawCustom) {
    if (tag.length > 16) {
      throw new AppError({
        status: 422,
        code: "CUSTOM_PERK_TOO_LONG",
        message: "单个自定义优势标签请控制在 16 字以内",
      });
    }
    const spam = detectSpamOrBrokerText(tag);
    const payAbuse = detectPaymentAbuseText(tag);
    if (spam.flagged || payAbuse.flagged) {
      throw new AppError({
        status: 422,
        code: "SPAM_BLOCKED",
        message: `自定义标签命中社区反中介风控词（${spam.matchedTerm || payAbuse.matchedTerm}）`,
      });
    }
    customPerks.push(tag);
  }

  const languages = Array.isArray(input.languages)
    ? Array.from(new Set(input.languages.map((s) => String(s).trim().slice(0, 16)).filter(Boolean))).slice(0, 6)
    : [];

  const bioZh = String(input.bioZh ?? "").trim().slice(0, 140);
  if (bioZh) {
    const bioSpam = detectSpamOrBrokerText(bioZh);
    if (bioSpam.flagged) {
      throw new AppError({
        status: 422,
        code: "SPAM_BLOCKED",
        message: `个人简介命中社区反中介风控词（${bioSpam.matchedTerm}）`,
      });
    }
  }

  const radarConferenceIds = Array.isArray(input.radarConferenceIds)
    ? Array.from(new Set(input.radarConferenceIds.map((s) => String(s).trim().slice(0, 40)).filter(Boolean))).slice(0, 10)
    : [];
  const radarWantedTypes = Array.isArray(input.radarWantedTypes)
    ? Array.from(new Set(input.radarWantedTypes.map((s) => String(s).trim().slice(0, 24)).filter(Boolean))).slice(0, 10)
    : [];
  const radarWantedPerks = Array.isArray(input.radarWantedPerks)
    ? Array.from(new Set(input.radarWantedPerks.map((s) => String(s).trim()).filter((p) => PERK_IDS.has(p))))
    : [];

  const notifyEmailClean = typeof input.notifyEmail === "string" ? input.notifyEmail.trim().toLowerCase() : undefined;
  if (notifyEmailClean && !EMAIL_RE.test(notifyEmailClean)) {
    throw new AppError({
      status: 422,
      code: "INVALID_EMAIL",
      message: "请填写格式正确的提醒接收邮箱",
    });
  }

  return {
    gender,
    socialVibe,
    tracks,
    perks,
    customPerks,
    languages,
    bioZh,
    wechatPlain: typeof input.wechatPlain === "string" ? input.wechatPlain.trim().slice(0, 64) : undefined,
    radarEnabled: Boolean(input.radarEnabled),
    radarConferenceIds,
    radarWantedTypes,
    radarWantedPerks,
    notifyEmailClean,
  };
}

export async function getMatchProfile(request: Request) {
  const session = await resolveSession(request);
  if (!session.eduVerified || !session.dbUserId) {
    throw new AppError({
      status: 401,
      code: "EDU_AUTH_REQUIRED",
      message: "请先使用高校/科研院所邮箱登录后查看个人优势名片",
    });
  }

  const db = await ensureDbReady();
  if (!db) {
    return { ok: true as const, profile: defaultProfile(session.eduDomain) };
  }

  const row = await db.query.userMatchProfiles.findFirst({
    where: eq(userMatchProfiles.userId, session.dbUserId),
  });
  if (!row) {
    return { ok: true as const, profile: defaultProfile(session.eduDomain) };
  }

  const decryptedEmail = row.notifyEmailEncrypted ? decryptSecretField(row.notifyEmailEncrypted) : null;
  const notifyEmailVerified = Boolean(decryptedEmail && row.notifyEmailVerifiedAt);
  const todayStr = new Date().toISOString().slice(0, 10);
  const sentToday = row.radarSentDate === todayStr ? row.radarSentToday : 0;

  return {
    ok: true as const,
    profile: {
      gender: row.gender === "M" ? "M" : row.gender === "F" ? "F" : "U",
      socialVibe: VALID_VIBES.has(row.socialVibe as SocialVibe) ? (row.socialVibe as SocialVibe) : "ambivert",
      tracks: row.tracks ?? [],
      perks: row.perks ?? [],
      customPerks: row.customPerks ?? [],
      languages: row.languages ?? [],
      bioZh: row.bioZh ?? "",
      hasWechatSaved: Boolean(row.wechatEncrypted),
      radarEnabled: row.radarEnabled,
      radarConferenceIds: row.radarConferenceIds ?? [],
      radarWantedTypes: row.radarWantedTypes ?? [],
      radarWantedPerks: row.radarWantedPerks ?? [],
      notifyEmailHint: maskEmailHint(decryptedEmail),
      notifyEmailVerified,
      radarDispatchReady: row.radarEnabled && notifyEmailVerified,
      radarSentToday: sentToday,
      updatedAt: row.updatedAt.toISOString(),
    } satisfies MatchProfileDto,
  };
}

export async function upsertMatchProfile(request: Request, rawInput: UpdateMatchProfileInput) {
  const session = await resolveSession(request);
  if (!session.eduVerified || !session.dbUserId) {
    throw new AppError({
      status: 401,
      code: "EDU_AUTH_REQUIRED",
      message: "请先使用高校/科研院所邮箱登录后保存个人优势名片",
    });
  }

  const clean = validateMatchProfileInput(rawInput);
  const db = await ensureDbReady();

  if (!db) {
    return {
      ok: true as const,
      profile: {
        gender: clean.gender,
        socialVibe: clean.socialVibe,
        tracks: clean.tracks,
        perks: clean.perks,
        customPerks: clean.customPerks,
        languages: clean.languages,
        bioZh: clean.bioZh,
        hasWechatSaved: Boolean(clean.wechatPlain),
        radarEnabled: clean.radarEnabled,
        radarConferenceIds: clean.radarConferenceIds,
        radarWantedTypes: clean.radarWantedTypes,
        radarWantedPerks: clean.radarWantedPerks,
        notifyEmailHint: maskEmailHint(clean.notifyEmailClean),
        notifyEmailVerified: false,
        radarDispatchReady: false,
        radarSentToday: 0,
        updatedAt: new Date().toISOString(),
      } satisfies MatchProfileDto,
    };
  }

  const existing = await db.query.userMatchProfiles.findFirst({
    where: eq(userMatchProfiles.userId, session.dbUserId),
  });

  // Preserve or update encrypted WeChat
  let nextWechatEncrypted = existing?.wechatEncrypted ?? null;
  if (clean.wechatPlain !== undefined) {
    nextWechatEncrypted = clean.wechatPlain ? encryptSecretField(clean.wechatPlain) : null;
  }

  // Handle external radar notifyEmail verification state strictly
  let nextNotifyEmailEnc = existing?.notifyEmailEncrypted ?? null;
  let nextNotifyVerifiedAt = existing?.notifyEmailVerifiedAt ?? null;
  if (clean.notifyEmailClean !== undefined) {
    const prevPlain = existing?.notifyEmailEncrypted ? decryptSecretField(existing.notifyEmailEncrypted) : null;
    if (!clean.notifyEmailClean) {
      nextNotifyEmailEnc = null;
      nextNotifyVerifiedAt = null;
    } else if (clean.notifyEmailClean !== prevPlain) {
      nextNotifyEmailEnc = encryptSecretField(clean.notifyEmailClean);
      nextNotifyVerifiedAt = null; // Must verify via /radar/verify-code before dispatch
    }
  }

  const now = new Date();
  await db
    .insert(userMatchProfiles)
    .values({
      userId: session.dbUserId,
      gender: clean.gender,
      socialVibe: clean.socialVibe,
      tracks: clean.tracks,
      perks: clean.perks,
      customPerks: clean.customPerks,
      languages: clean.languages,
      bioZh: clean.bioZh,
      wechatEncrypted: nextWechatEncrypted,
      radarEnabled: clean.radarEnabled,
      radarConferenceIds: clean.radarConferenceIds,
      radarWantedTypes: clean.radarWantedTypes,
      radarWantedPerks: clean.radarWantedPerks,
      notifyEmailEncrypted: nextNotifyEmailEnc,
      notifyEmailVerifiedAt: nextNotifyVerifiedAt,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: userMatchProfiles.userId,
      set: {
        gender: clean.gender,
        socialVibe: clean.socialVibe,
        tracks: clean.tracks,
        perks: clean.perks,
        customPerks: clean.customPerks,
        languages: clean.languages,
        bioZh: clean.bioZh,
        wechatEncrypted: nextWechatEncrypted,
        radarEnabled: clean.radarEnabled,
        radarConferenceIds: clean.radarConferenceIds,
        radarWantedTypes: clean.radarWantedTypes,
        radarWantedPerks: clean.radarWantedPerks,
        notifyEmailEncrypted: nextNotifyEmailEnc,
        notifyEmailVerifiedAt: nextNotifyVerifiedAt,
        updatedAt: now,
      },
    });

  // Sync gender to users & refresh perks/vibe on the user's open posts
  await db
    .update(users)
    .set({ gender: clean.gender, updatedAt: now })
    .where(eq(users.id, session.dbUserId));

  const mergedAuthorPerks = [...clean.perks, ...clean.customPerks].slice(0, 12);
  await db
    .update(roommatePosts)
    .set({ authorPerks: mergedAuthorPerks, socialVibe: clean.socialVibe })
    .where(and(eq(roommatePosts.userId, session.dbUserId), eq(roommatePosts.status, "open")));

  return getMatchProfile(request);
}

export async function sendRadarVerifyCode(request: Request, emailRaw: string) {
  const session = await resolveSession(request);
  if (!session.eduVerified || !session.dbUserId) {
    throw new AppError({ status: 401, code: "EDU_AUTH_REQUIRED", message: "请先使用高校/科研院所邮箱登录后验证提醒邮箱" });
  }
  const email = emailRaw.trim().toLowerCase();
  if (!EMAIL_RE.test(email)) {
    throw new AppError({ status: 422, code: "INVALID_EMAIL", message: "请输入正确的邮箱地址" });
  }

  const code = generateSixDigitOtp();
  const emailHash = sha256Hex(`${session.dbUserId}:${email}`, "radar_otp");
  const codeHash = sha256Hex(code, `radar_code_${emailHash}`);
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000);
  const challengeId = randomToken("rotp_", 10);

  const db = await ensureDbReady();
  if (db) {
    await db.insert(eduOtpChallenges).values({
      id: challengeId,
      emailHash,
      emailDomain: email.split("@")[1] ?? "external",
      codeHash,
      attempts: 0,
      expiresAt,
    });
  }

  const mailRes = await sendRadarVerifyEmail(email, code, `huixing-radar-otp-${challengeId}`);
  if (!mailRes.ok) {
    throw new AppError({
      status: 503,
      code: "MAIL_DELIVERY_FAILED",
      message: mailRes.error || "验证码邮件投递失败，请稍后重试",
    });
  }

  return { ok: true as const, emailHint: maskEmailHint(email), expiresInSec: 600 };
}

export async function verifyRadarCode(request: Request, emailRaw: string, codeRaw: string) {
  const session = await resolveSession(request);
  if (!session.eduVerified || !session.dbUserId) {
    throw new AppError({ status: 401, code: "EDU_AUTH_REQUIRED", message: "请先使用高校/科研院所邮箱登录后验证提醒邮箱" });
  }
  const email = emailRaw.trim().toLowerCase();
  const code = codeRaw.trim();
  if (!EMAIL_RE.test(email) || !/^\d{6}$/.test(code)) {
    throw new AppError({ status: 422, code: "INVALID_OTP", message: "请输入 6 位数字验证码与正确邮箱" });
  }

  const db = await ensureDbReady();
  if (!db) {
    throw new AppError({ status: 503, code: "DATABASE_UNAVAILABLE", message: "数据库暂不可用" });
  }

  const emailHash = sha256Hex(`${session.dbUserId}:${email}`, "radar_otp");
  const expectedCodeHash = sha256Hex(code, `radar_code_${emailHash}`);
  const now = new Date();

  const rows = await db
    .select()
    .from(eduOtpChallenges)
    .where(
      and(
        eq(eduOtpChallenges.emailHash, emailHash),
        isNull(eduOtpChallenges.consumedAt),
        gt(eduOtpChallenges.expiresAt, now)
      )
    )
    .orderBy(desc(eduOtpChallenges.createdAt))
    .limit(1);

  const challenge = rows[0];
  if (!challenge) {
    throw new AppError({ status: 400, code: "OTP_EXPIRED", message: "验证码已过期或不存在，请重新发送" });
  }
  if (challenge.attempts >= 5) {
    throw new AppError({ status: 429, code: "OTP_LOCKED", message: "验证码输错次数过多，请重新获取" });
  }
  if (challenge.codeHash !== expectedCodeHash) {
    await db
      .update(eduOtpChallenges)
      .set({ attempts: challenge.attempts + 1 })
      .where(eq(eduOtpChallenges.id, challenge.id));
    throw new AppError({ status: 422, code: "OTP_MISMATCH", message: "验证码不正确，请重新输入" });
  }

  await db.update(eduOtpChallenges).set({ consumedAt: now }).where(eq(eduOtpChallenges.id, challenge.id));

  const encryptedEmail = encryptSecretField(email);
  await db
    .insert(userMatchProfiles)
    .values({
      userId: session.dbUserId,
      notifyEmailEncrypted: encryptedEmail,
      notifyEmailVerifiedAt: now,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: userMatchProfiles.userId,
      set: {
        notifyEmailEncrypted: encryptedEmail,
        notifyEmailVerifiedAt: now,
        updatedAt: now,
      },
    });

  return getMatchProfile(request);
}

export async function unsubscribeRadarByToken(token: string) {
  const userId = verifyRadarUnsubscribeToken(token);
  if (!userId) {
    return { ok: false as const };
  }
  const db = await ensureDbReady();
  if (db) {
    await db
      .update(userMatchProfiles)
      .set({ radarEnabled: false, updatedAt: new Date() })
      .where(eq(userMatchProfiles.userId, userId));
  }
  return { ok: true as const, userId };
}

export async function dispatchMatchRadarForNewSquad(postId: string): Promise<{ notifiedCount: number }> {
  try {
    const db = await ensureDbReady();
    if (!db) return { notifiedCount: 0 };

    const post = await db.query.roommatePosts.findFirst({
      where: eq(roommatePosts.id, postId),
    });
    if (!post || post.status !== "open" || post.schoolScope === "same_school") {
      return { notifiedCount: 0 };
    }

    const activeMembers = await db
      .select({ allocatedSlot: squadMembers.allocatedSlot })
      .from(squadMembers)
      .where(and(eq(squadMembers.postId, postId), eq(squadMembers.status, "active")));

    const occupied = { M: 0, F: 0, any: 0 };
    for (const m of activeMembers) {
      if (m.allocatedSlot === "M") occupied.M++;
      else if (m.allocatedSlot === "F") occupied.F++;
      else occupied.any++;
    }

    const subscribers = await db
      .select({
        profile: userMatchProfiles,
      })
      .from(userMatchProfiles)
      .where(eq(userMatchProfiles.radarEnabled, true))
      .limit(120);

    const conf = resolveConferencePlaybook(post.conferenceId);
    const todayStr = new Date().toISOString().slice(0, 10);
    let notifiedCount = 0;

    for (const sub of subscribers) {
      const p = sub.profile;
      if (p.userId === post.userId) continue;

      // Filter by subscribed conferences when specified
      if (p.radarConferenceIds.length > 0 && !p.radarConferenceIds.includes(post.conferenceId)) {
        continue;
      }

      // Daily cap enforcement (max 3/day/user)
      const sentToday = p.radarSentDate === todayStr ? p.radarSentToday : 0;
      if (sentToday >= MAX_RADAR_EMAILS_PER_DAY) continue;

      // STRICT verified email only: OTP-verified academic or notification email
      const targetEmail =
        p.notifyEmailEncrypted && p.notifyEmailVerifiedAt ? decryptSecretField(p.notifyEmailEncrypted) : null;
      if (!targetEmail) continue;

      const ranked = rankSquadsForViewer(
        {
          gender: p.gender === "M" ? "M" : p.gender === "F" ? "F" : "U",
          tracks: p.tracks,
          wantedTags: p.radarWantedTypes,
          wantedPerks: p.radarWantedPerks,
          ownPerks: p.perks,
          socialVibe: VALID_VIBES.has(p.socialVibe as SocialVibe) ? (p.socialVibe as SocialVibe) : "ambivert",
        },
        [
          {
            id: post.id,
            status: post.status,
            postType: post.postType,
            squadTags: post.squadTags ?? [],
            maxMembers: post.maxMembers,
            maleQuota: post.maleQuota,
            femaleQuota: post.femaleQuota,
            anyQuota: post.anyQuota,
            filledMale: occupied.M,
            filledFemale: occupied.F,
            filledAny: occupied.any,
            authorSchoolId: post.authorSchoolId,
            departCityCode: post.departCityCode,
            checkin: post.checkinDate,
            checkout: post.checkoutDate,
            authorPerks: post.authorPerks ?? [],
            wantedPerks: post.wantedPerks ?? [],
            socialVibe: post.socialVibe,
          },
        ]
      );

      const candidate = ranked[0];
      if (!candidate || !candidate.isRecommended || !candidate.slotEligible) continue;

      const unsubToken = createRadarUnsubscribeToken(p.userId);
      const unsubscribeUrl = `https://huixing.zalize.com/api/profile/radar/unsubscribe?token=${encodeURIComponent(unsubToken)}`;
      const slotSummaryZh = formatSlotSummaryZh(
        {
          maxMembers: post.maxMembers,
          maleQuota: post.maleQuota,
          femaleQuota: post.femaleQuota,
          anyQuota: post.anyQuota,
        },
        occupied
      );

      const mailRes = await sendMatchRadarAlertEmail({
        to: targetEmail,
        conferenceId: post.conferenceId,
        conferenceShortName: conf.shortName,
        squadTitleZh: post.title || `${conf.shortName} 搭子组队`,
        slotSummaryZh,
        matchReasonsZh: candidate.matchReasonsZh,
        unsubscribeUrl,
        idempotencyKey: `huixing-radar-${post.id}-${p.userId}`,
      });

      if (mailRes.ok) {
        notifiedCount++;
        await db
          .update(userMatchProfiles)
          .set({
            radarSentToday: sentToday + 1,
            radarSentDate: todayStr,
          })
          .where(eq(userMatchProfiles.userId, p.userId));
      }
    }

    return { notifiedCount };
  } catch (err) {
    console.error("[profile.service dispatchMatchRadarForNewSquad] warning:", err instanceof Error ? err.message : err);
    return { notifiedCount: 0 };
  }
}
