import type { HotelOption, OfficialCurrency } from "@anchorpass/playbooks";
import type { DerivedContext } from "./inference";
import type { EvaluatedRoute } from "./routing";
import type { ConferenceVisaStatus } from "./schemas";

export type AllowanceMode = "lean" | "official_cap" | "student_half" | "none_stipend";

export interface BudgetInput {
  route: EvaluatedRoute;
  hotel: HotelOption;
  nights: number;
  splitRoom: boolean;
  /** Number of people sharing the room (1 = solo, 2 = twin split, 3-4 = suite/group split). Defaults to splitRoom ? 2 : 1. */
  roommatesCount?: number;
  applyVolunteerWaiver: boolean;
  allowanceMode: AllowanceMode;
  usdRate: number;
  cadRate: number;
  localCurrencyRate?: number;
  /** Optional map of all currency rates (EUR/GBP/JPY/USD/CAD/SGD -> CNY) for exact statutory cap conversion */
  fxCnyPerUnit?: Record<string, number>;
  visaRmb: number;
  /** Per-conference visa readiness: when "approved" (and customVisaCny is null), visa fee defaults to ¥0 */
  visaStatus?: ConferenceVisaStatus;
  insuranceRmb: number;
  /** Optional user-entered real locked nightly room rate in CNY (divided by roommatesCount for per-person share; supports 0) */
  customHotelNightlyCny?: number | null;
  /** Optional user-entered real paid round-trip flight/rail cost in CNY (supports 0) */
  customFlightCny?: number | null;
  /** Optional user-entered conference registration cost in CNY (supports 0 for full waiver/scholarship) */
  customRegistrationCny?: number | null;
  /** Optional user-entered visa fee in CNY (supports 0 when user already holds a valid visa) */
  customVisaCny?: number | null;
  /** Optional user-entered travel insurance cost in CNY (supports 0) */
  customInsuranceCny?: number | null;
  /** Optional user-entered airport/local transit cost in CNY (supports 0) */
  customLocalTransitCny?: number | null;
  /** Optional user-entered daily food & incidental budget in CNY/day (multiplied by nights + 1; supports 0) */
  customDailyAllowanceCny?: number | null;
  /** Optional extra budget buffer in CNY (poster printing, sightseeing tickets, contingency) */
  extraBufferCny?: number | null;
  /** Optional Travel Grant / school subsidy offset in CNY (subtracted from grossTotalCny to compute net grandTotalCny) */
  grantOffsetCny?: number | null;
  /** Optional user-selected total budget ceiling in CNY (any positive integer) */
  userBudgetCapCny?: number | null;
}

export interface BudgetSummary {
  transportCny: number;
  usingCustomFlightPrice: boolean;
  roommatesCount: number;
  hotelRoomNightlyCny: number;
  hotelNightlyEffectiveUsd: number;
  hotelNightlyCny: number;
  usingCustomHotelPrice: boolean;
  hotelCny: number;
  registrationUsd: number;
  registrationCny: number;
  usingCustomRegistration: boolean;
  tripDays: number;
  dailyAllowanceCny: number;
  allowanceCny: number;
  usingCustomAllowance: boolean;
  visaCny: number;
  visaStatus: ConferenceVisaStatus;
  visaWaivedByStatus: boolean;
  usingCustomVisa: boolean;
  insuranceCny: number;
  usingCustomInsurance: boolean;
  localTransitCny: number;
  usingCustomLocalTransit: boolean;
  usingCustomMisc: boolean;
  miscCny: number;
  extraBufferCny: number;
  grantOffsetCny: number;
  grossTotalCny: number;
  grandTotalCny: number;
  customOverrideCount: number;
  /** User budget ceiling status */
  userBudgetCapCny: number;
  budgetRemainingCny: number;
  budgetUsagePct: number;
  /** Native statutory MOF cap currency (USD / EUR / GBP / JPY / CHF / HKD / CNY) */
  hotelCapCurrency: OfficialCurrency;
  hotelCapCurrencySymbol: "$" | "€" | "£" | "¥" | "CHF " | "HK$";
  hotelCapOriginalAmount: number;
  hotelCapCnyPerNight: number;
  hotelCapUsdPerNight: number;
  hotelCapUsagePct: number;
  hotelExceedsCapCny: number;
  hotelExceedsCapUsd: number;
  officialDailyPerDiemOriginal: number;
  splitRoomSavingsCny: number;
  suggestedApprovalBudgetCny: number;
}

/**
 * Single source of truth for offline/fallback FX rates (CNY per 1 unit of foreign currency).
 * Consumed by both domain budget calculations and server FX service fallback.
 */
export const DEFAULT_FX_CNY_PER_UNIT: Record<string, number> = {
  USD: 6.67,
  CAD: 4.69,
  EUR: 7.24,
  SGD: 5.05,
  GBP: 8.66,
  JPY: 0.044,
  CHF: 7.82,
  HKD: 0.858,
  BRL: 1.17,
  AUD: 4.39,
  NZD: 3.92,
  KRW: 0.0048,
  TWD: 0.21,
  MOP: 0.83,
  CNY: 1.0,
};

function nonNegOrNull(v: number | null | undefined): number | null {
  return typeof v === "number" && Number.isFinite(v) && v >= 0 ? v : null;
}

export function calculateBudget(ctx: DerivedContext, input: BudgetInput): BudgetSummary {
  const nights = Math.max(1, Math.min(30, Math.round(input.nights)));
  const official = ctx.cityStandard;
  const roommatesCount =
    typeof input.roommatesCount === "number" && Number.isFinite(input.roommatesCount)
      ? Math.max(1, Math.min(4, Math.round(input.roommatesCount)))
      : input.splitRoom
        ? 2
        : 1;

  const fallbackRates: Record<string, number> = {
    ...DEFAULT_FX_CNY_PER_UNIT,
    CAD: input.cadRate,
    USD: input.usdRate,
  };

  const resolveRate = (currency: string): number => {
    if (currency === ctx.conference.localTransit.currency && input.localCurrencyRate) {
      return input.localCurrencyRate;
    }
    return input.fxCnyPerUnit?.[currency] ?? fallbackRates[currency] ?? input.usdRate;
  };

  const capCurrencyRate = resolveRate(official.currency);
  const localRate = resolveRate(ctx.conference.localTransit.currency);

  const customHotel = nonNegOrNull(input.customHotelNightlyCny);
  const hasCustomHotel = customHotel !== null;
  const hotelRoomNightlyCny =
    customHotel !== null
      ? Math.round(customHotel)
      : Math.round(input.hotel.avgNightlyUsd * input.usdRate);

  const hotelNightlyEffectiveUsd =
    customHotel !== null
      ? Number((hotelRoomNightlyCny / roommatesCount / Math.max(0.1, input.usdRate)).toFixed(2))
      : Number((input.hotel.avgNightlyUsd / roommatesCount).toFixed(2));

  const hotelNightlyCny =
    customHotel !== null
      ? Math.round(hotelRoomNightlyCny / roommatesCount)
      : Math.round(hotelNightlyEffectiveUsd * input.usdRate);

  const customFlight = nonNegOrNull(input.customFlightCny);
  const hasCustomFlight = customFlight !== null;
  const transportCny = customFlight !== null ? Math.round(customFlight) : input.route.doorToDoorCostCny;
  const hotelCny =
    customHotel !== null
      ? Math.round((hotelRoomNightlyCny / roommatesCount) * nights)
      : Math.round(hotelNightlyEffectiveUsd * nights * input.usdRate);

  const soloHotelTotalCny =
    customHotel !== null
      ? Math.round(hotelRoomNightlyCny * nights)
      : Math.round(input.hotel.avgNightlyUsd * nights * input.usdRate);
  const splitRoomSavingsCny =
    roommatesCount > 1
      ? Math.max(0, soloHotelTotalCny - hotelCny)
      : Math.round(soloHotelTotalCny / 2);

  const customReg = nonNegOrNull(input.customRegistrationCny);
  const hasCustomRegistration = customReg !== null;
  const baseRegUsd = ctx.eligibleStudentFare
    ? ctx.conference.registrationUsd.studentEarly
    : ctx.conference.registrationUsd.regularEarly;
  const registrationUsd =
    customReg !== null
      ? Number((customReg / Math.max(0.1, input.usdRate)).toFixed(2))
      : input.applyVolunteerWaiver
        ? 0
        : baseRegUsd;
  const registrationCny =
    customReg !== null
      ? Math.round(customReg)
      : Math.round(registrationUsd * input.usdRate);

  const tripDays = nights + 1;
  const officialDailyPerDiemOriginal = official.food + official.incidental;
  const officialFullAllowanceCny = Math.round(officialDailyPerDiemOriginal * tripDays * capCurrencyRate);

  const customDaily = nonNegOrNull(input.customDailyAllowanceCny);
  const hasCustomAllowance = customDaily !== null;
  let allowanceCny: number;
  if (customDaily !== null) {
    allowanceCny = Math.round(customDaily * tripDays);
  } else {
    switch (input.allowanceMode) {
      case "official_cap":
        allowanceCny = officialFullAllowanceCny;
        break;
      case "student_half":
        allowanceCny = Math.round(officialFullAllowanceCny * 0.5);
        break;
      case "none_stipend":
        allowanceCny = 0;
        break;
      case "lean":
      default: {
        const leanDailyCny = Math.min(55 * input.usdRate, officialDailyPerDiemOriginal * capCurrencyRate);
        allowanceCny = Math.round(leanDailyCny * tripDays);
        break;
      }
    }
  }
  const dailyAllowanceCny =
    customDaily !== null
      ? Math.round(customDaily)
      : Math.round(allowanceCny / Math.max(1, tripDays));

  const customVisa = nonNegOrNull(input.customVisaCny);
  const customInsurance = nonNegOrNull(input.customInsuranceCny);
  const customLocalTransit = nonNegOrNull(input.customLocalTransitCny);
  const hasCustomVisa = customVisa !== null;
  const hasCustomInsurance = customInsurance !== null;
  const hasCustomLocalTransit = customLocalTransit !== null;
  const visaStatus: ConferenceVisaStatus = input.visaStatus === "approved" ? "approved" : "not_ready";
  const visaWaivedByStatus =
    !hasCustomVisa &&
    visaStatus === "approved" &&
    !ctx.isDomesticChina &&
    !ctx.isOnlineOrTbd &&
    !ctx.isVisaFreeCountry;
  const visaCny =
    customVisa !== null
      ? Math.round(customVisa)
      : visaWaivedByStatus
        ? 0
        : Math.round(input.visaRmb);
  const insuranceCny = customInsurance !== null ? Math.round(customInsurance) : Math.round(input.insuranceRmb);
  const defaultLocalTransitCny = Math.round(ctx.conference.localTransit.fareLocal * 3 * localRate);
  const localTransitCny = customLocalTransit !== null ? Math.round(customLocalTransit) : defaultLocalTransitCny;
  const usingCustomMisc = hasCustomVisa || hasCustomInsurance || hasCustomLocalTransit;
  const miscCny = visaCny + insuranceCny + localTransitCny;

  const customExtra = nonNegOrNull(input.extraBufferCny);
  const customGrant = nonNegOrNull(input.grantOffsetCny);
  const extraBufferCny = customExtra !== null ? Math.round(customExtra) : 0;
  const grantOffsetCny = customGrant !== null ? Math.round(customGrant) : 0;

  const grossTotalCny = transportCny + hotelCny + registrationCny + allowanceCny + miscCny + extraBufferCny;
  const grandTotalCny = Math.max(0, grossTotalCny - grantOffsetCny);

  const customOverrideCount =
    (hasCustomHotel ? 1 : 0) +
    (hasCustomFlight ? 1 : 0) +
    (hasCustomRegistration ? 1 : 0) +
    (hasCustomAllowance ? 1 : 0) +
    (hasCustomVisa ? 1 : 0) +
    (hasCustomInsurance ? 1 : 0) +
    (hasCustomLocalTransit ? 1 : 0) +
    (extraBufferCny > 0 ? 1 : 0) +
    (grantOffsetCny > 0 ? 1 : 0);

  const hotelCapCnyPerNight = Math.round(official.lodging * capCurrencyRate);
  const hotelCapUsdPerNight = Number((hotelCapCnyPerNight / input.usdRate).toFixed(1));
  const hotelCapUsagePct = Math.round((hotelNightlyCny / Math.max(1, hotelCapCnyPerNight)) * 100);
  const hotelExceedsCapCny = Math.max(0, hotelNightlyCny - hotelCapCnyPerNight);
  const hotelExceedsCapUsd = Number((hotelExceedsCapCny / input.usdRate).toFixed(2));

  const suggestedApprovalBudgetCny = Math.ceil((grossTotalCny + 2000) / 2000) * 2000;
  const defaultCap = ctx.isDomesticChina ? 6000 : 22000;
  const userBudgetCapCny =
    typeof input.userBudgetCapCny === "number" && Number.isFinite(input.userBudgetCapCny) && input.userBudgetCapCny > 0
      ? Math.round(input.userBudgetCapCny)
      : defaultCap;
  const budgetRemainingCny = userBudgetCapCny - grandTotalCny;
  const budgetUsagePct = Math.round((grandTotalCny / Math.max(1, userBudgetCapCny)) * 100);

  return {
    transportCny,
    usingCustomFlightPrice: hasCustomFlight,
    roommatesCount,
    hotelRoomNightlyCny,
    hotelNightlyEffectiveUsd,
    hotelNightlyCny,
    usingCustomHotelPrice: hasCustomHotel,
    hotelCny,
    registrationUsd,
    registrationCny,
    usingCustomRegistration: hasCustomRegistration,
    tripDays,
    dailyAllowanceCny,
    allowanceCny,
    usingCustomAllowance: hasCustomAllowance,
    visaCny,
    visaStatus,
    visaWaivedByStatus,
    usingCustomVisa: hasCustomVisa,
    insuranceCny,
    usingCustomInsurance: hasCustomInsurance,
    localTransitCny,
    usingCustomLocalTransit: hasCustomLocalTransit,
    usingCustomMisc,
    miscCny,
    extraBufferCny,
    grantOffsetCny,
    grossTotalCny,
    grandTotalCny,
    customOverrideCount,
    userBudgetCapCny,
    budgetRemainingCny,
    budgetUsagePct,
    hotelCapCurrency: official.currency,
    hotelCapCurrencySymbol: official.currencySymbol,
    hotelCapOriginalAmount: official.lodging,
    hotelCapCnyPerNight,
    hotelCapUsdPerNight,
    hotelCapUsagePct,
    hotelExceedsCapCny,
    hotelExceedsCapUsd,
    officialDailyPerDiemOriginal,
    splitRoomSavingsCny,
    suggestedApprovalBudgetCny,
  };
}
