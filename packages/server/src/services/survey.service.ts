import { costSurveys, ensureConferenceExists, ensureDbReady, eq } from "@anchorpass/db";
import { resolveConferencePlaybook } from "@anchorpass/playbooks";
import { randomToken, sha256Hex } from "../lib/crypto";
import { resolveSession } from "../lib/session";

function quantile(sorted: number[], q: number): number {
  if (sorted.length === 0) return 0;
  const pos = (sorted.length - 1) * q;
  const base = Math.floor(pos);
  const rest = pos - base;
  const next = sorted[base + 1];
  return Math.round(next !== undefined ? sorted[base]! + rest * (next - sorted[base]!) : sorted[base]!);
}

export async function getSurveyStats(conferenceId: string) {
  const conf = resolveConferencePlaybook(conferenceId);
  const base = conf.surveyBaseline;
  const db = await ensureDbReady();
  if (!db) return { ...base, source: "baseline" as const };

  const rows = await db
    .select({
      flightRtCny: costSurveys.flightRtCny,
      hotelNightlyUsd: costSurveys.hotelNightlyUsd,
      visaDays: costSurveys.visaDays,
    })
    .from(costSurveys)
    .where(eq(costSurveys.conferenceId, conf.id));

  if (rows.length === 0) {
    return { ...base, source: "postgres_baseline" as const };
  }

  const flights = [
    base.flightCny.p25,
    base.flightCny.p50,
    base.flightCny.p50,
    base.flightCny.p75,
    ...rows.map((r) => r.flightRtCny),
  ].sort((a, b) => a - b);

  const hotels = [
    base.hotelUsd.p25,
    base.hotelUsd.p50,
    base.hotelUsd.p50,
    base.hotelUsd.p75,
    ...rows.map((r) => Number(r.hotelNightlyUsd)),
  ].sort((a, b) => a - b);

  const visas = [
    base.visaDays.p25,
    base.visaDays.p50,
    base.visaDays.p50,
    base.visaDays.p75,
    ...rows.map((r) => r.visaDays ?? base.visaDays.p50),
  ].sort((a, b) => a - b);

  return {
    sampleCount: base.sampleCount + rows.length,
    flightCny: { p25: quantile(flights, 0.25), p50: quantile(flights, 0.5), p75: quantile(flights, 0.75) },
    hotelUsd: { p25: quantile(hotels, 0.25), p50: quantile(hotels, 0.5), p75: quantile(hotels, 0.75) },
    dailyLivingUsd: base.dailyLivingUsd,
    visaDays: { p25: quantile(visas, 0.25), p50: quantile(visas, 0.5), p75: quantile(visas, 0.75) },
    source: "postgres" as const,
  };
}

export async function submitSurveySample(
  request: Request,
  input: {
    conferenceId?: string;
    originProvince?: string;
    fundingMode?: string;
    flightRtCny?: number;
    hotelNightlyUsd?: number;
    visaDays?: number;
  }
) {
  const conf = resolveConferencePlaybook(input.conferenceId || "aaai-2027");
  const flightRtCny = Math.min(40_000, Math.max(1_500, Math.round(Number(input.flightRtCny) || 9000)));
  const hotelNightlyUsd = Math.min(800, Math.max(20, Number(input.hotelNightlyUsd) || 168));
  const visaDays = Math.min(180, Math.max(1, Math.round(Number(input.visaDays) || 21)));

  const db = await ensureDbReady();
  if (db) {
    const safeConfId = await ensureConferenceExists(db, conf.id);
    const session = await resolveSession(request);
    const clientHint =
      session.dbUserId ||
      request.headers.get("cf-connecting-ip") ||
      request.headers.get("x-forwarded-for") ||
      randomToken("anon_", 6);
    const submitterHash = sha256Hex(`${safeConfId}:${clientHint}`, "survey");

    await db
      .insert(costSurveys)
      .values({
        id: randomToken("srv_", 9),
        conferenceId: safeConfId,
        submitterHash,
        originProvince: String(input.originProvince || "全国").slice(0, 24),
        fundingMode: input.fundingMode === "self" ? "self" : "reimbursed",
        flightRtCny,
        hotelNightlyUsd: hotelNightlyUsd.toFixed(2),
        visaDays,
      })
      .onConflictDoUpdate({
        target: [costSurveys.conferenceId, costSurveys.submitterHash],
        set: {
          flightRtCny,
          hotelNightlyUsd: hotelNightlyUsd.toFixed(2),
          visaDays,
        },
      });
  }

  const stats = await getSurveyStats(conf.id);
  return { ok: true as const, stats };
}
