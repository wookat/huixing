import { ensureDbReady, eq, users } from "@anchorpass/db";
import { findPolicyByEduDomain } from "@anchorpass/playbooks";
import { verifyPayloadToken } from "./crypto";

export const EDU_COOKIE_NAME = "anchorpass_edu_session";

export interface EduSessionPayload {
  userId: string;
  emailHash: string;
  domain: string;
  schoolId: string;
  schoolShortZh: string;
  exp: number;
}

export interface ResolvedSession {
  eduSession: EduSessionPayload | null;
  dbUserId: string | null;
  eduVerified: boolean;
  eduDomain: string | null;
  schoolId: string | null;
  schoolShortZh: string | null;
  displayName: string | null;
}

function parseCookieHeader(cookieHeader: string | null): Record<string, string> {
  const out: Record<string, string> = {};
  if (!cookieHeader) return out;
  for (const part of cookieHeader.split(";")) {
    const idx = part.indexOf("=");
    if (idx <= 0) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    out[k] = v;
  }
  return out;
}

export function readEduSessionCookie(request: Request): EduSessionPayload | null {
  const cookies = parseCookieHeader(request.headers.get("cookie"));
  const raw = cookies[EDU_COOKIE_NAME];
  if (!raw) return null;
  const decoded = verifyPayloadToken<EduSessionPayload & Record<string, unknown>>(raw);
  if (!decoded || typeof decoded.userId !== "string" || typeof decoded.domain !== "string") {
    return null;
  }
  return decoded;
}

/**
 * Resolves the caller's session strictly from the HMAC-signed academic `.edu` / institute OTP cookie.
 * No third-party SSO (e.g. Zalize account) is accepted or queried.
 */
export async function resolveSession(request: Request): Promise<ResolvedSession> {
  const eduSession = readEduSessionCookie(request);
  if (!eduSession) {
    return {
      eduSession: null,
      dbUserId: null,
      eduVerified: false,
      eduDomain: null,
      schoolId: null,
      schoolShortZh: null,
      displayName: null,
    };
  }

  let dbUserId: string | null = eduSession.userId;
  let eduVerified = true;
  let eduDomain: string | null = eduSession.domain;
  let schoolId: string | null = eduSession.schoolId;
  let schoolShortZh: string | null = eduSession.schoolShortZh;
  let displayName: string | null = `${eduSession.schoolShortZh || "高校"}学者`;

  try {
    const db = await ensureDbReady();
    if (db) {
      let userRow = await db.query.users.findFirst({ where: eq(users.id, eduSession.userId) });
      if (!userRow && eduSession.emailHash) {
        userRow = await db.query.users.findFirst({ where: eq(users.eduEmailHash, eduSession.emailHash) });
      }
      if (!userRow) {
        // Account was erased or revoked in PostgreSQL — invalidate session
        return {
          eduSession: null,
          dbUserId: null,
          eduVerified: false,
          eduDomain: null,
          schoolId: null,
          schoolShortZh: null,
          displayName: null,
        };
      }
      dbUserId = userRow.id;
      eduDomain = userRow.eduEmailDomain ?? eduDomain;
      schoolShortZh =
        userRow.schoolShort ??
        (eduDomain ? findPolicyByEduDomain(eduDomain)?.shortNameZh : null) ??
        schoolShortZh;
      schoolId = (eduDomain ? findPolicyByEduDomain(eduDomain)?.id : null) ?? schoolId ?? "cn-mof-default";
      displayName = userRow.displayName || `${schoolShortZh || "高校"}学者`;
      eduVerified = Boolean(userRow.l1VerifiedAt || userRow.eduEmailHash);
    }
  } catch (err) {
    console.error("[session] db lookup warning:", err instanceof Error ? err.message : err);
  }

  return {
    eduSession,
    dbUserId,
    eduVerified,
    eduDomain,
    schoolId,
    schoolShortZh,
    displayName,
  };
}
