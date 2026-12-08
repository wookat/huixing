import {
  and,
  desc,
  eduOtpChallenges,
  ensureDbReady,
  eq,
  gt,
  isNull,
  userMatchProfiles,
  users,
} from "@anchorpass/db";
import { findPolicyByEduDomain, isAllowedAcademicDomain } from "@anchorpass/playbooks";
import {
  encryptSecretField,
  generateSixDigitOtp,
  randomToken,
  sha256Hex,
  signPayloadToken,
} from "../lib/crypto";
import { resolveSession } from "../lib/session";
import { getZmailConfig, sendEduOtpEmail } from "../lib/zmail";
import { AppError } from "../middleware/error-envelope";

export async function getAuthStatus(request: Request) {
  const session = await resolveSession(request);
  const mail = getZmailConfig();
  const authenticated = Boolean(session.eduVerified && session.dbUserId);

  return {
    ok: true as const,
    authenticated,
    eduVerified: session.eduVerified,
    eduDomain: session.eduDomain,
    schoolId: session.schoolId,
    schoolShortZh: session.schoolShortZh,
    displayName: session.displayName,
    mailConfigured: mail.configured,
    dbConfigured: Boolean(process.env.DATABASE_URL),
  };
}

export async function sendEduOtp(emailRaw: string) {
  const cleaned = emailRaw.trim().toLowerCase();
  const parts = cleaned.split("@");
  const domain = parts[1] ?? "";

  if (parts.length !== 2 || !parts[0] || !isAllowedAcademicDomain(domain)) {
    throw new AppError({
      status: 422,
      code: "INVALID_EDU_EMAIL",
      message: "仅支持高校 .edu / .edu.cn / .edu.hk 或科研院所（cas.cn、pjlab.org.cn 等）官方邮箱登录。",
      consequence: "未登录也可浏览全部 967 届会议与本地测算预算；完成校邮登录后解锁云端档案与搭子互助。",
    });
  }

  const emailHash = sha256Hex(cleaned, "edu");
  const matchedPolicy = findPolicyByEduDomain(domain);
  const schoolLabel = matchedPolicy?.universityNameZh ?? `高校学者（${domain}）`;

  const db = await ensureDbReady();
  if (db) {
    const recentCutoff = new Date(Date.now() - 60 * 1000);
    const recent = await db
      .select({ id: eduOtpChallenges.id })
      .from(eduOtpChallenges)
      .where(and(eq(eduOtpChallenges.emailHash, emailHash), gt(eduOtpChallenges.createdAt, recentCutoff)))
      .orderBy(desc(eduOtpChallenges.createdAt))
      .limit(1);

    if (recent.length > 0) {
      throw new AppError({
        status: 429,
        code: "OTP_COOLDOWN",
        message: "验证码刚已发出，请 60 秒后再试（可顺便检查垃圾邮件箱）。",
        consequence: "上一条验证码 10 分钟内仍然有效。",
      });
    }
  }

  const code = generateSixDigitOtp();
  const challengeId = randomToken("otp_", 10);
  const codeHash = sha256Hex(`${emailHash}:${code}`, "otp");
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

  if (db) {
    await db.insert(eduOtpChallenges).values({
      id: challengeId,
      emailHash,
      emailDomain: domain,
      codeHash,
      attempts: 0,
      expiresAt,
    });
  }

  const mailCfg = getZmailConfig();
  if (!mailCfg.configured) {
    return {
      ok: true as const,
      data: {
        sentViaMail: false,
        domain,
        schoolId: matchedPolicy?.id ?? "cn-mof-default",
        schoolShortZh: matchedPolicy?.shortNameZh ?? "高校学者",
        devHintCode: process.env.NODE_ENV !== "production" ? code : undefined,
      },
    };
  }

  const sendRes = await sendEduOtpEmail(cleaned, code, schoolLabel, `anchorpass-otp-${challengeId}`);
  if (!sendRes.ok) {
    throw new AppError({
      status: 502,
      code: "MAIL_SEND_FAILED",
      message: `验证码发送失败（${sendRes.error || "邮件网关暂不可用"}）`,
      consequence: "请核对邮箱拼写后重试，您的本地草稿不受影响。",
    });
  }

  return {
    ok: true as const,
    data: {
      sentViaMail: true,
      messageId: sendRes.messageId,
      domain,
      schoolId: matchedPolicy?.id ?? "cn-mof-default",
      schoolShortZh: matchedPolicy?.shortNameZh ?? "高校学者",
    },
  };
}

export async function verifyEduOtp(_request: Request, emailRaw: string, codeRaw: string) {
  const cleaned = emailRaw.trim().toLowerCase();
  const code = codeRaw.trim();
  const domain = cleaned.split("@")[1] ?? "";

  if (!cleaned || !domain || !isAllowedAcademicDomain(domain)) {
    throw new AppError({
      status: 422,
      code: "INVALID_EDU_EMAIL",
      message: "仅支持高校与科研院所官方邮箱登录。",
    });
  }

  if (!/^\d{6}$/.test(code)) {
    throw new AppError({
      status: 422,
      code: "INVALID_CODE_FORMAT",
      message: "请输入收到的 6 位数字验证码。",
      consequence: "验证未消耗次数，请重新核对邮件数字。",
    });
  }

  const emailHash = sha256Hex(cleaned, "edu");
  const expectedCodeHash = sha256Hex(`${emailHash}:${code}`, "otp");
  const matchedPolicy = findPolicyByEduDomain(domain);
  const schoolId = matchedPolicy?.id ?? "cn-mof-default";
  const schoolShortZh = matchedPolicy?.shortNameZh ?? "高校学者";

  const db = await ensureDbReady();
  const now = new Date();
  if (db) {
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
      throw new AppError({
        status: 400,
        code: "OTP_EXPIRED",
        message: "验证码已过期或不存在，请重新发送。",
        consequence: "点击返回重新获取 6 位验证码即可。",
      });
    }

    if (challenge.attempts >= 5) {
      throw new AppError({
        status: 429,
        code: "OTP_LOCKED",
        message: "该验证码输错次数过多，已失效。",
        consequence: "请点击「更换邮箱」重新获取新验证码。",
      });
    }

    if (challenge.codeHash !== expectedCodeHash) {
      await db
        .update(eduOtpChallenges)
        .set({ attempts: challenge.attempts + 1 })
        .where(eq(eduOtpChallenges.id, challenge.id));
      throw new AppError({
        status: 422,
        code: "OTP_MISMATCH",
        message: "验证码不正确，请检查邮件中的 6 位数字。",
        consequence: `剩余可尝试 ${Math.max(0, 4 - challenge.attempts)} 次。`,
      });
    }

    await db.update(eduOtpChallenges).set({ consumedAt: now }).where(eq(eduOtpChallenges.id, challenge.id));
  }

  let userId = `usr_${emailHash.slice(0, 20)}`;

  if (db) {
    const byEdu = await db.query.users.findFirst({
      where: eq(users.eduEmailHash, emailHash),
    });
    if (byEdu) {
      userId = byEdu.id;
      await db
        .update(users)
        .set({
          eduEmailDomain: domain,
          schoolShort: schoolShortZh,
          l1VerifiedAt: byEdu.l1VerifiedAt ?? now,
          updatedAt: now,
        })
        .where(eq(users.id, byEdu.id));
    } else {
      await db
        .insert(users)
        .values({
          id: userId,
          displayName: `${schoolShortZh}学者`,
          eduEmailHash: emailHash,
          eduEmailDomain: domain,
          schoolShort: schoolShortZh,
          gender: "U",
          l1VerifiedAt: now,
        })
        .onConflictDoNothing();
    }

    // Seed verified academic email (AES-256-GCM encrypted) as default notification target if none verified yet
    const existingProfile = await db.query.userMatchProfiles.findFirst({
      where: eq(userMatchProfiles.userId, userId),
    });
    if (!existingProfile) {
      await db
        .insert(userMatchProfiles)
        .values({
          userId,
          notifyEmailEncrypted: encryptSecretField(cleaned),
          notifyEmailVerifiedAt: now,
          updatedAt: now,
        })
        .onConflictDoNothing();
    } else if (!existingProfile.notifyEmailEncrypted || !existingProfile.notifyEmailVerifiedAt) {
      await db
        .update(userMatchProfiles)
        .set({
          notifyEmailEncrypted: encryptSecretField(cleaned),
          notifyEmailVerifiedAt: now,
          updatedAt: now,
        })
        .where(eq(userMatchProfiles.userId, userId));
    }
  }

  const token = signPayloadToken({
    userId,
    emailHash,
    domain,
    schoolId,
    schoolShortZh,
    exp: Date.now() + 30 * 24 * 60 * 60 * 1000,
  });

  return {
    token,
    data: {
      userId,
      domain,
      schoolId,
      schoolShortZh,
    },
  };
}

export async function eraseUserAccount(request: Request) {
  const session = await resolveSession(request);
  if (!session.eduVerified || !session.dbUserId) {
    throw new AppError({
      status: 401,
      code: "EDU_AUTH_REQUIRED",
      message: "当前未登录高校邮箱账号或无云端数据",
    });
  }

  const db = await ensureDbReady();
  if (db) {
    await db.delete(users).where(eq(users.id, session.dbUserId));
  }

  return {
    ok: true as const,
    erased: true,
    message: "您在会行（HuiXing）的全部云端档案、搭子小队、群聊记录与校邮认证信息已永久物理清除。",
  };
}
