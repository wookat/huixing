import { DEFAULT_FX_CNY_PER_UNIT } from "@anchorpass/domain";
import {
  clearDurableL1ForTests,
  getOrFetchDurable,
  isCircuitOpen,
  recordProviderFailure,
  recordProviderSuccess,
} from "../lib/durable-cache";

export interface FxRatesSnapshot {
  source: "live_ecb_frankfurter" | "live_er_api" | "fallback";
  sourceLabelZh: string;
  updatedAt: string;
  cnyPerUnit: {
    USD: number;
    CAD: number;
    EUR: number;
    SGD: number;
    GBP: number;
    JPY: number;
    CHF?: number;
    HKD?: number;
    BRL?: number;
    AUD?: number;
    NZD?: number;
    KRW?: number;
    CNY?: number;
  };
}

export const FALLBACK_FX_RATES: FxRatesSnapshot["cnyPerUnit"] = {
  USD: DEFAULT_FX_CNY_PER_UNIT.USD!,
  CAD: DEFAULT_FX_CNY_PER_UNIT.CAD!,
  EUR: DEFAULT_FX_CNY_PER_UNIT.EUR!,
  SGD: DEFAULT_FX_CNY_PER_UNIT.SGD!,
  GBP: DEFAULT_FX_CNY_PER_UNIT.GBP!,
  JPY: DEFAULT_FX_CNY_PER_UNIT.JPY!,
  CHF: DEFAULT_FX_CNY_PER_UNIT.CHF!,
  HKD: DEFAULT_FX_CNY_PER_UNIT.HKD!,
  BRL: DEFAULT_FX_CNY_PER_UNIT.BRL!,
  AUD: DEFAULT_FX_CNY_PER_UNIT.AUD!,
  NZD: DEFAULT_FX_CNY_PER_UNIT.NZD!,
  KRW: DEFAULT_FX_CNY_PER_UNIT.KRW!,
  CNY: 1,
};

export function clearFxCacheForTests() {
  clearDurableL1ForTests();
}

function buildCnyRates(r: Record<string, number>): FxRatesSnapshot["cnyPerUnit"] | null {
  const cny = r.CNY;
  if (!cny || !r.CAD || !r.EUR || !r.SGD || !r.GBP || !r.JPY) return null;
  return {
    USD: Number(cny.toFixed(3)),
    CAD: Number((cny / r.CAD).toFixed(3)),
    EUR: Number((cny / r.EUR).toFixed(3)),
    SGD: Number((cny / r.SGD).toFixed(3)),
    GBP: Number((cny / r.GBP).toFixed(3)),
    JPY: Number((cny / r.JPY).toFixed(4)),
    CHF: r.CHF ? Number((cny / r.CHF).toFixed(3)) : FALLBACK_FX_RATES.CHF,
    HKD: r.HKD ? Number((cny / r.HKD).toFixed(3)) : FALLBACK_FX_RATES.HKD,
    BRL: r.BRL ? Number((cny / r.BRL).toFixed(3)) : FALLBACK_FX_RATES.BRL,
    AUD: r.AUD ? Number((cny / r.AUD).toFixed(3)) : FALLBACK_FX_RATES.AUD,
    NZD: r.NZD ? Number((cny / r.NZD).toFixed(3)) : FALLBACK_FX_RATES.NZD,
    KRW: r.KRW ? Number((cny / r.KRW).toFixed(5)) : FALLBACK_FX_RATES.KRW,
    CNY: 1,
  };
}

export async function getLiveFxSnapshot(): Promise<FxRatesSnapshot> {
  const cached = await getOrFetchDurable<FxRatesSnapshot>({
    key: "fx:usd_base_13c",
    namespace: "fx",
    ttlMs: 6 * 60 * 60 * 1000,
    sourceLabel: "ECB Frankfurter / Open ER-API",
    fetcher: async () => {
      // Primary: ECB official daily reference rates via Frankfurter API (13+ currencies)
      if (!isCircuitOpen("fx_frankfurter")) {
        try {
          const res = await fetch("https://api.frankfurter.dev/v1/latest?base=USD", {
            signal: AbortSignal.timeout(4_500),
            headers: { accept: "application/json", "user-agent": "HuiXing-AcademicTravel/3.2" },
          });
          if (res.ok) {
            const json = (await res.json()) as {
              date?: string;
              rates?: Record<string, number>;
            };
            const built = json.rates ? buildCnyRates(json.rates) : null;
            if (built) {
              recordProviderSuccess("fx_frankfurter");
              return {
                sourceLabel: "欧洲央行 ECB 实时汇率",
                data: {
                  source: "live_ecb_frankfurter",
                  sourceLabelZh: "欧洲央行 ECB 实时汇率",
                  updatedAt: json.date || new Date().toISOString().slice(0, 10),
                  cnyPerUnit: built,
                },
              };
            }
          }
          recordProviderFailure("fx_frankfurter");
        } catch {
          recordProviderFailure("fx_frankfurter");
        }
      }

      // Secondary: Open ExchangeRate-API
      if (!isCircuitOpen("fx_er_api")) {
        try {
          const res = await fetch("https://open.er-api.com/v6/latest/USD", {
            signal: AbortSignal.timeout(4_500),
            headers: { accept: "application/json" },
          });
          if (res.ok) {
            const json = (await res.json()) as {
              result?: string;
              time_last_update_utc?: string;
              rates?: Record<string, number>;
            };
            const built = json.result === "success" && json.rates ? buildCnyRates(json.rates) : null;
            if (built) {
              recordProviderSuccess("fx_er_api");
              return {
                sourceLabel: "ExchangeRate-API 实时汇率",
                data: {
                  source: "live_er_api",
                  sourceLabelZh: "ExchangeRate-API 实时汇率",
                  updatedAt: json.time_last_update_utc || new Date().toISOString(),
                  cnyPerUnit: built,
                },
              };
            }
          }
          recordProviderFailure("fx_er_api");
        } catch {
          recordProviderFailure("fx_er_api");
        }
      }

      return null;
    },
  });

  if (cached) return cached;

  return {
    source: "fallback",
    sourceLabelZh: "离线参考汇率",
    updatedAt: new Date().toISOString().slice(0, 10),
    cnyPerUnit: FALLBACK_FX_RATES,
  };
}
