import { ensureDbReady, eq, shareCards } from "@anchorpass/db";
import { randomToken } from "../lib/crypto";
import { AppError } from "../middleware/error-envelope";

export interface SanitizedSharePayload {
  conferenceId: string;
  conferenceShortName: string;
  cityZh: string;
  venueName: string;
  checkin: string;
  checkout: string;
  travelerName: string;
  schoolShortZh: string;
  departCityZh: string;
  returnCityZh: string;
  routeTitleZh: string;
  hotelName: string;
  hotelAddress: string;
  hotelPhone?: string;
  walkMinutes: number;
  emergencyPolice: string;
  consulateName: string;
  consulatePhone: string;
  mfaHotline: string;
}

export async function createShareCard(request: Request, raw: Partial<SanitizedSharePayload>) {
  const payload: SanitizedSharePayload = {
    conferenceId: String(raw.conferenceId || "aaai-2027").slice(0, 40),
    conferenceShortName: String(raw.conferenceShortName || "AAAI-27").slice(0, 32),
    cityZh: String(raw.cityZh || "蒙特利尔").slice(0, 40),
    venueName: String(raw.venueName || "").slice(0, 140),
    checkin: String(raw.checkin || "").slice(0, 20),
    checkout: String(raw.checkout || "").slice(0, 20),
    travelerName: String(raw.travelerName || "参会学者").slice(0, 48),
    schoolShortZh: String(raw.schoolShortZh || "高校学者").slice(0, 48),
    departCityZh: String(raw.departCityZh || "").slice(0, 32),
    returnCityZh: String(raw.returnCityZh || "").slice(0, 32),
    routeTitleZh: String(raw.routeTitleZh || "").slice(0, 120),
    hotelName: String(raw.hotelName || "").slice(0, 140),
    hotelAddress: String(raw.hotelAddress || "").slice(0, 200),
    hotelPhone: raw.hotelPhone ? String(raw.hotelPhone).slice(0, 40) : undefined,
    walkMinutes: Math.max(0, Math.min(120, Number(raw.walkMinutes) || 1)),
    emergencyPolice: String(raw.emergencyPolice || "911").slice(0, 24),
    consulateName: String(raw.consulateName || "").slice(0, 64),
    consulatePhone: String(raw.consulatePhone || "").slice(0, 40),
    mfaHotline: String(raw.mfaHotline || "+86-10-12308").slice(0, 40),
  };

  const token = randomToken("ap_", 9);
  const expiresAt = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000);
  const db = await ensureDbReady();
  if (db) {
    await db.insert(shareCards).values({
      token,
      conferenceId: payload.conferenceId,
      payloadJson: payload,
      expiresAt,
    });
  }

  const origin =
    process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "") ||
    request.headers.get("origin") ||
    "https://huixing.zalize.com";

  return {
    ok: true as const,
    token,
    url: `${origin}/share/${token}`,
    persisted: Boolean(db),
    expiresAt: expiresAt.toISOString(),
  };
}

export async function revokeShareCard(token: string) {
  if (!token) {
    throw new AppError({ status: 400, code: "MISSING_TOKEN", message: "缺少分享链接令牌" });
  }
  const db = await ensureDbReady();
  if (db) {
    await db.delete(shareCards).where(eq(shareCards.token, token));
  }
  return { ok: true as const, revoked: true };
}

export async function readShareCard(token: string) {
  if (!token || token === "preview") {
    return {
      ok: true as const,
      preview: true,
      token: "preview",
      payload: null as SanitizedSharePayload | null,
      expiresAt: null as string | null,
    };
  }

  const db = await ensureDbReady();
  if (!db) {
    throw new AppError({ status: 404, code: "NOT_FOUND", message: "报备卡链接不存在" });
  }

  const row = await db.query.shareCards.findFirst({
    where: eq(shareCards.token, token),
  });
  if (!row || row.expiresAt.getTime() < Date.now()) {
    throw new AppError({ status: 404, code: "EXPIRED", message: "报备卡链接已过期或不存在" });
  }

  return {
    ok: true as const,
    preview: false,
    token: row.token,
    payload: row.payloadJson as SanitizedSharePayload,
    expiresAt: row.expiresAt.toISOString(),
  };
}
