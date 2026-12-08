import { ensureDbReady, eq, tripSnapshots } from "@anchorpass/db";
import { resolveSession } from "../lib/session";
import { AppError } from "../middleware/error-envelope";

export async function getUserTripSnapshot(request: Request) {
  const session = await resolveSession(request);
  if (!session.eduVerified || !session.dbUserId) {
    return { ok: true as const, synced: false, state: null, updatedAt: null as string | null };
  }
  const db = await ensureDbReady();
  if (!db) {
    return { ok: true as const, synced: false, state: null, updatedAt: null as string | null };
  }

  const row = await db.query.tripSnapshots.findFirst({
    where: eq(tripSnapshots.userId, session.dbUserId),
  });

  return {
    ok: true as const,
    synced: Boolean(row),
    state: (row?.stateJson as Record<string, unknown> | undefined) ?? null,
    updatedAt: row?.updatedAt?.toISOString() ?? null,
  };
}

export function normalizeTripSnapshotPayload(body: Record<string, unknown>): Record<string, unknown> {
  const next: Record<string, unknown> = { ...body };
  for (const key of ["userBudgetCapCny", "roommatesCount"] as const) {
    if (key in next) {
      const val = next[key];
      if (val === null || val === undefined || val === "") {
        next[key] = null;
      } else {
        const n = Number(val);
        next[key] = Number.isFinite(n) && n > 0 ? Math.round(n) : null;
      }
    }
  }
  for (const key of [
    "customHotelNightlyCny",
    "customFlightCny",
    "customRegistrationCny",
    "customVisaCny",
    "customInsuranceCny",
    "customLocalTransitCny",
    "customDailyAllowanceCny",
    "extraBufferCny",
    "grantOffsetCny",
  ] as const) {
    if (key in next) {
      const val = next[key];
      if (val === null || val === undefined || val === "") {
        next[key] = null;
      } else {
        const n = Number(val);
        next[key] = Number.isFinite(n) && n >= 0 ? Math.round(n) : null;
      }
    }
  }
  return next;
}

export async function saveUserTripSnapshot(request: Request, body: Record<string, unknown>) {
  const session = await resolveSession(request);
  if (!session.eduVerified || !session.dbUserId) {
    throw new AppError({
      status: 401,
      code: "EDU_AUTH_REQUIRED",
      message: "仅高校/科研院所邮箱登录用户可保存云端行程档案",
    });
  }

  const db = await ensureDbReady();
  if (!db) {
    throw new AppError({
      status: 503,
      code: "DATABASE_UNAVAILABLE",
      message: "云端同步服务暂时不可用",
      consequence: "您的行程草稿已完整保存在本地浏览器中。",
    });
  }

  const sanitized = normalizeTripSnapshotPayload(body);
  const serializedLen = JSON.stringify(sanitized).length;
  if (serializedLen > 64_000) {
    throw new AppError({
      status: 413,
      code: "PAYLOAD_TOO_LARGE",
      message: "行程快照体积超出上限（64KB）",
    });
  }

  await db
    .insert(tripSnapshots)
    .values({
      userId: session.dbUserId,
      stateJson: sanitized,
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: tripSnapshots.userId,
      set: { stateJson: sanitized, updatedAt: new Date() },
    });

  return { ok: true as const, savedAt: new Date().toISOString() };
}
