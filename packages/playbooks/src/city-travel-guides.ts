import { EUR_ASIA_CITY_GUIDES } from "./city-guides-eur-asia";
import { FLAGSHIP_CITY_GUIDES } from "./city-guides-flagship";
import { NA_OCE_CITY_GUIDES } from "./city-guides-na-oce";
import type { CityDeepTravelGuide, CityPoiGuideItem, ConferencePlaybook } from "./types";

/**
 * 全球 20 个高频顶会核心城市核验深度攻略总表（共覆盖 150+ 实查核验景点、博物馆、地标与地道美食）。
 * 其余 900+ 届会议城市自动结合 OpenStreetMap Overpass/Photon 实景 POI 与 OSRM 真实路径规划兜底。
 */
export const DEEP_CITY_TRAVEL_GUIDES: CityDeepTravelGuide[] = [
  ...FLAGSHIP_CITY_GUIDES,
  ...EUR_ASIA_CITY_GUIDES,
  ...NA_OCE_CITY_GUIDES,
];

export const DEEP_CITY_GUIDE_STATS = {
  totalCities: DEEP_CITY_TRAVEL_GUIDES.length,
  totalPois: DEEP_CITY_TRAVEL_GUIDES.reduce((acc, g) => acc + g.pois.length, 0),
} as const;

export function resolveCityDeepGuide(
  conf: Pick<ConferencePlaybook, "id" | "cityZh" | "cityEn" | "countryCode" | "venueAddress">
): CityDeepTravelGuide | null {
  const hay = `${conf.id} ${conf.cityZh} ${conf.cityEn} ${conf.venueAddress}`.toLowerCase();
  for (const guide of DEEP_CITY_TRAVEL_GUIDES) {
    if (guide.matchKeywords.some((kw) => hay.includes(kw.toLowerCase()))) {
      return guide;
    }
  }
  return null;
}

export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/**
 * 基于起点（酒店/会场）的贪心最近邻动线优化（一键按地理顺路重排，不走回头路）。
 */
export function optimizeStopsOrder<T extends { lat: number; lng: number }>(
  origin: { lat: number; lng: number },
  stops: T[]
): T[] {
  if (stops.length <= 1) return [...stops];
  const remaining = [...stops];
  const ordered: T[] = [];
  let curLat = origin.lat;
  let curLng = origin.lng;

  while (remaining.length > 0) {
    let bestIdx = 0;
    let bestDist = Number.POSITIVE_INFINITY;
    for (let i = 0; i < remaining.length; i++) {
      const d = haversineKm(curLat, curLng, remaining[i]!.lat, remaining[i]!.lng);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }
    const next = remaining.splice(bestIdx, 1)[0]!;
    ordered.push(next);
    curLat = next.lat;
    curLng = next.lng;
  }
  return ordered;
}

export function findDeepGuidePoi(guide: CityDeepTravelGuide | null, poiId: string): CityPoiGuideItem | null {
  if (!guide) return null;
  return guide.pois.find((p) => p.id === poiId) ?? null;
}
