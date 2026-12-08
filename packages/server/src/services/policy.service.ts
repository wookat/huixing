import { desc, ensureDbReady, policySubmissions } from "@anchorpass/db";
import { detectSpamOrBrokerText } from "@anchorpass/domain";
import { OFFICIAL_COUNTRY_STANDARDS, type CountryCode, type OfficialCurrency } from "@anchorpass/playbooks";
import { randomToken, sha256Hex } from "../lib/crypto";
import { resolveSession } from "../lib/session";
import { AppError } from "../middleware/error-envelope";

const CURRENCY_BOUNDS: Record<
  OfficialCurrency,
  { lodgingMin: number; lodgingMax: number; foodMin: number; foodMax: number; incMin: number; incMax: number; label: string }
> = {
  JPY: { lodgingMin: 5000, lodgingMax: 50000, foodMin: 2000, foodMax: 30000, incMin: 1000, incMax: 20000, label: "¥5,000–¥50,000 JPY" },
  HKD: { lodgingMin: 600, lodgingMax: 4500, foodMin: 150, foodMax: 1500, incMin: 100, incMax: 1200, label: "HK$600–HK$4,500" },
  CNY: { lodgingMin: 200, lodgingMax: 1500, foodMin: 50, foodMax: 500, incMin: 30, incMax: 400, label: "¥200–¥1,500 CNY" },
  USD: { lodgingMin: 50, lodgingMax: 700, foodMin: 20, foodMax: 250, incMin: 15, incMax: 200, label: "$50–$700 USD" },
  EUR: { lodgingMin: 50, lodgingMax: 700, foodMin: 20, foodMax: 250, incMin: 15, incMax: 200, label: "€50–€700 EUR" },
  GBP: { lodgingMin: 50, lodgingMax: 700, foodMin: 20, foodMax: 250, incMin: 15, incMax: 200, label: "£50–£700 GBP" },
  CHF: { lodgingMin: 50, lodgingMax: 700, foodMin: 20, foodMax: 250, incMin: 15, incMax: 200, label: "CHF 50–700" },
};

export async function listPolicySubmissions() {
  const db = await ensureDbReady();
  if (!db) {
    return { ok: true as const, items: [] };
  }

  const rows = await db
    .select()
    .from(policySubmissions)
    .orderBy(desc(policySubmissions.createdAt))
    .limit(30);

  return {
    ok: true as const,
    items: rows.map((r) => ({
      id: r.id,
      universityName: r.universityName,
      provinceZh: r.provinceZh,
      countryCode: r.countryCode,
      lodgingUsd: r.lodgingUsd,
      foodUsd: r.foodUsd,
      incidentalUsd: r.incidentalUsd,
      requireGovProcurement: r.requireGovProcurement,
      sourceDocRef: r.sourceDocRef,
      createdAt: r.createdAt.toISOString(),
    })),
  };
}

export async function submitPolicySupplement(
  request: Request,
  input: {
    universityName: string;
    provinceZh?: string;
    countryCode?: string;
    lodgingUsd: number;
    foodUsd?: number;
    incidentalUsd?: number;
    requireGovProcurement?: boolean;
    sourceDocRef?: string;
  }
) {
  const universityName = input.universityName.trim().slice(0, 80);
  const provinceZh = String(input.provinceZh || "全国").trim().slice(0, 24);
  const countryCode = String(input.countryCode || "CA").trim().toUpperCase();
  const sourceDocRef = String(input.sourceDocRef || "本校财务处公开标准").trim().slice(0, 140);
  const lodgingUsd = Math.round(Number(input.lodgingUsd) || 0);
  const foodUsd = Math.round(Number(input.foodUsd) || 55);
  const incidentalUsd = Math.round(Number(input.incidentalUsd) || 45);

  if (universityName.length < 3) {
    throw new AppError({ status: 422, code: "INVALID_UNIVERSITY", message: "请填写完整高校全称" });
  }
  const countryStd =
    countryCode !== "XX" && countryCode in OFFICIAL_COUNTRY_STANDARDS
      ? OFFICIAL_COUNTRY_STANDARDS[countryCode as CountryCode]
      : null;
  if (!countryStd) {
    throw new AppError({ status: 422, code: "UNSUPPORTED_COUNTRY", message: "目的国/地区代码不受支持" });
  }
  const bounds = CURRENCY_BOUNDS[countryStd.currency] ?? CURRENCY_BOUNDS.USD;
  if (lodgingUsd < bounds.lodgingMin || lodgingUsd > bounds.lodgingMax) {
    throw new AppError({
      status: 422,
      code: "INVALID_CAP",
      message: `住宿上限应在 ${bounds.label}/晚合理区间内`,
    });
  }
  const clampedFood = Math.min(bounds.foodMax, Math.max(bounds.foodMin, foodUsd));
  const clampedInc = Math.min(bounds.incMax, Math.max(bounds.incMin, incidentalUsd));
  if (detectSpamOrBrokerText(`${universityName} ${sourceDocRef}`).flagged) {
    throw new AppError({ status: 422, code: "SPAM_BLOCKED", message: "提交内容包含违规推广词" });
  }

  const db = await ensureDbReady();
  const id = randomToken("pol_", 9);

  if (db) {
    const session = await resolveSession(request);
    const who =
      session.dbUserId ||
      request.headers.get("cf-connecting-ip") ||
      request.headers.get("x-forwarded-for") ||
      "anon";
    await db.insert(policySubmissions).values({
      id,
      universityName,
      provinceZh,
      countryCode,
      lodgingUsd,
      foodUsd: clampedFood,
      incidentalUsd: clampedInc,
      requireGovProcurement: Boolean(input.requireGovProcurement),
      sourceDocRef,
      submitterHash: sha256Hex(`${universityName}:${who}`, "pol"),
      status: "community_submitted",
    });
  }

  return {
    ok: true as const,
    item: {
      id,
      universityName,
      provinceZh,
      countryCode,
      lodgingUsd,
      foodUsd: clampedFood,
      incidentalUsd: clampedInc,
      requireGovProcurement: Boolean(input.requireGovProcurement),
      sourceDocRef,
      createdAt: new Date().toISOString(),
    },
  };
}
