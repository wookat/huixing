import {
  resolveConferencePlaybook,
  resolveCountryTravelMeta,
  type ConferencePlaybook,
  type CountryTravelMeta,
} from "@anchorpass/playbooks";
import {
  clearDurableL1ForTests,
  getOrFetchDurable,
  isCircuitOpen,
  recordProviderFailure,
  recordProviderSuccess,
} from "../lib/durable-cache";

export interface LiveWeatherNow {
  temperatureC: number;
  apparentTemperatureC: number;
  windSpeedKmh: number;
  weatherCode: number;
  weatherLabelZh: string;
  timezone: string;
  utcOffsetSeconds: number;
  beijingOffsetHours: number;
  beijingOffsetLabelZh: string;
  localTimeLabel: string;
  observedAt: string;
  forecast3d: Array<{
    date: string;
    minC: number;
    maxC: number;
    rainProbPct: number;
  }>;
}

export interface LiveAirQuality {
  usAqi: number;
  pm25: number;
  labelZh: string;
}

export interface HistoricalClimateReal {
  referenceYear: number;
  windowLabel: string;
  avgLowC: number;
  avgHighC: number;
  rainDays: number;
  snowDays: number;
  sourceLabelZh: string;
}

export interface HolidayConflictItem {
  date: string;
  localName: string;
  nameEn: string;
  scope: "china_visa_window" | "destination_conference";
  impactZh: string;
}

export interface DestinationCalendarHoliday {
  date: string;
  localName: string;
  nameEn: string;
  scope: "china" | "local";
}

export interface LiveNearbyHotel {
  id: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
  walkMeters: number;
  walkMinutes: number;
  stars?: string;
  brand?: string;
  website?: string;
  phone?: string;
  photoUrl?: string;
  photoAttribution?: string;
  osmSource: "overpass_osm" | "photon_osm";
}

export interface LiveNearbyPoi {
  name: string;
  kind: "restaurant" | "attraction";
  detailZh: string;
  walkMeters: number;
  walkMinutes: number;
  lat: number;
  lng: number;
}

export interface DestinationIntelPayload {
  conferenceId: string;
  cityZh: string;
  cityEn: string;
  updatedAt: string;
  weatherNow: LiveWeatherNow | null;
  airQuality: LiveAirQuality | null;
  historicalClimate: HistoricalClimateReal | null;
  travelMeta: CountryTravelMeta;
  holidayConflicts: HolidayConflictItem[];
  calendarHolidays: DestinationCalendarHoliday[];
  nearbyHotels: LiveNearbyHotel[];
  nearbyRestaurants: LiveNearbyPoi[];
  nearbyAttractions: LiveNearbyPoi[];
  activeSources: string[];
}

export interface CityRoutePayload {
  mode: "foot" | "driving";
  liveRouting: boolean;
  sourceLabelZh: string;
  totalDistanceKm: number;
  totalDurationMins: number;
  /** Array of [lat, lng] WGS-84 coordinates for Leaflet polyline rendering */
  geometry: Array<[number, number]>;
  legs: Array<{ distanceKm: number; durationMins: number }>;
}

export function clearDestinationIntelCacheForTests() {
  clearDurableL1ForTests();
}

function haversineMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6_371_000;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return Math.round(2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

function wmoCodeToZh(code: number): string {
  if (code === 0) return "晴朗";
  if (code <= 2) return "晴间多云";
  if (code === 3) return "阴天";
  if (code === 45 || code === 48) return "有雾";
  if (code >= 51 && code <= 57) return "毛毛雨";
  if (code >= 61 && code <= 67) return "降雨";
  if (code >= 71 && code <= 77) return "降雪";
  if (code >= 80 && code <= 82) return "阵雨";
  if (code >= 85 && code <= 86) return "阵雪";
  if (code >= 95) return "雷雨";
  return "多云";
}

function formatBeijingOffsetZh(utcOffsetSeconds: number): { hours: number; labelZh: string } {
  const diffHours = Number(((utcOffsetSeconds - 8 * 3600) / 3600).toFixed(1));
  if (diffHours === 0) return { hours: 0, labelZh: "与北京时间相同（无时差）" };
  const absStr = Number.isInteger(Math.abs(diffHours)) ? String(Math.abs(diffHours)) : Math.abs(diffHours).toFixed(1);
  return {
    hours: diffHours,
    labelZh: diffHours < 0 ? `比北京时间慢 ${absStr} 小时` : `比北京时间快 ${absStr} 小时`,
  };
}

function aqiToZh(aqi: number): string {
  if (aqi <= 50) return "优";
  if (aqi <= 100) return "良";
  if (aqi <= 150) return "轻度敏感";
  if (aqi <= 200) return "中度污染";
  return "重度污染";
}

function formatCuisineZh(raw?: string): string {
  if (!raw) return "当地餐厅";
  const first = raw.split(/[;,]/)[0]?.trim().toLowerCase() || "";
  const map: Record<string, string> = {
    chinese: "中餐",
    japanese: "日料",
    ramen: "拉面",
    sushi: "寿司",
    korean: "韩餐",
    vietnamese: "越南菜",
    thai: "泰餐",
    italian: "意餐",
    french: "法餐",
    american: "美式简餐",
    burger: "汉堡",
    pizza: "披萨",
    seafood: "海鲜",
    steak_house: "牛排/烤肉",
    brazilian: "巴西菜",
    mexican: "墨西哥菜",
    indian: "印度菜",
    cafe: "咖啡简餐",
    sandwich: "轻食三明治",
    asian: "亚洲菜",
    regional: "本地菜",
  };
  return map[first] || first.replace(/_/g, " ") || "当地餐厅";
}

async function fetchLiveWeather(lat: number, lng: number): Promise<LiveWeatherNow | null> {
  const key = `weather:${lat.toFixed(2)},${lng.toFixed(2)}`;
  return getOrFetchDurable<LiveWeatherNow>({
    key,
    namespace: "weather",
    ttlMs: 30 * 60 * 1000,
    sourceLabel: "Open-Meteo Live Weather",
    fetcher: async () => {
      const url =
        `https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(4)}&longitude=${lng.toFixed(4)}` +
        "&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m" +
        "&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&forecast_days=3&timezone=auto";
      const res = await fetch(url, { signal: AbortSignal.timeout(4_500) });
      if (!res.ok) return null;
      const j = (await res.json()) as {
        timezone?: string;
        utc_offset_seconds?: number;
        current?: {
          time?: string;
          temperature_2m?: number;
          apparent_temperature?: number;
          weather_code?: number;
          wind_speed_10m?: number;
        };
        daily?: {
          time?: string[];
          temperature_2m_min?: number[];
          temperature_2m_max?: number[];
          precipitation_probability_max?: number[];
        };
      };
      if (!j.current || typeof j.current.temperature_2m !== "number") return null;
      const utcOffsetSeconds = typeof j.utc_offset_seconds === "number" ? j.utc_offset_seconds : 0;
      const offsetInfo = formatBeijingOffsetZh(utcOffsetSeconds);
      const localTimeLabel = (j.current.time || "").slice(11, 16) || "";
      const times = j.daily?.time ?? [];
      const forecast3d = times.slice(0, 3).map((d, idx) => ({
        date: d,
        minC: Math.round(j.daily?.temperature_2m_min?.[idx] ?? 0),
        maxC: Math.round(j.daily?.temperature_2m_max?.[idx] ?? 0),
        rainProbPct: Math.round(j.daily?.precipitation_probability_max?.[idx] ?? 0),
      }));
      return {
        data: {
          temperatureC: Math.round(j.current.temperature_2m),
          apparentTemperatureC: Math.round(j.current.apparent_temperature ?? j.current.temperature_2m),
          windSpeedKmh: Math.round(j.current.wind_speed_10m ?? 0),
          weatherCode: j.current.weather_code ?? 0,
          weatherLabelZh: wmoCodeToZh(j.current.weather_code ?? 0),
          timezone: j.timezone || "UTC",
          utcOffsetSeconds,
          beijingOffsetHours: offsetInfo.hours,
          beijingOffsetLabelZh: offsetInfo.labelZh,
          localTimeLabel,
          observedAt: j.current.time || new Date().toISOString(),
          forecast3d,
        },
      };
    },
  });
}

async function fetchLiveAirQuality(lat: number, lng: number): Promise<LiveAirQuality | null> {
  const key = `aqi:${lat.toFixed(2)},${lng.toFixed(2)}`;
  return getOrFetchDurable<LiveAirQuality>({
    key,
    namespace: "air_quality",
    ttlMs: 60 * 60 * 1000,
    sourceLabel: "Open-Meteo Air Quality",
    fetcher: async () => {
      const url = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lat.toFixed(4)}&longitude=${lng.toFixed(4)}&current=us_aqi,pm2_5`;
      const res = await fetch(url, { signal: AbortSignal.timeout(4_000) });
      if (!res.ok) return null;
      const j = (await res.json()) as { current?: { us_aqi?: number; pm2_5?: number } };
      if (typeof j.current?.us_aqi !== "number") return null;
      const aqi = Math.round(j.current.us_aqi);
      return {
        data: {
          usAqi: aqi,
          pm25: Number((j.current.pm2_5 ?? 0).toFixed(1)),
          labelZh: aqiToZh(aqi),
        },
      };
    },
  });
}

async function fetchHistoricalClimate(
  lat: number,
  lng: number,
  startDate: string,
  endDate: string
): Promise<HistoricalClimateReal | null> {
  const mmddStart = startDate.slice(5, 10);
  const mmddEnd = endDate.slice(5, 10);
  const todayIso = new Date().toISOString().slice(0, 10);
  const currentYear = Number(todayIso.slice(0, 4)) || 2026;
  const candidateEnd = `${currentYear}-${mmddEnd}`;
  const refYear = candidateEnd < todayIso ? currentYear : currentYear - 1;
  const archStart = `${refYear}-${mmddStart}`;
  const archEnd = mmddEnd >= mmddStart ? `${refYear}-${mmddEnd}` : `${refYear + 1}-${mmddEnd}`;
  if (archEnd >= todayIso) return null;

  const key = `climate:${lat.toFixed(2)},${lng.toFixed(2)}:${archStart}:${archEnd}`;
  return getOrFetchDurable<HistoricalClimateReal>({
    key,
    namespace: "climate",
    ttlMs: 7 * 24 * 60 * 60 * 1000,
    sourceLabel: "Open-Meteo Historical Archive",
    fetcher: async () => {
      const url =
        `https://archive-api.open-meteo.com/v1/archive?latitude=${lat.toFixed(4)}&longitude=${lng.toFixed(4)}` +
        `&start_date=${archStart}&end_date=${archEnd}&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,snowfall_sum&timezone=auto`;
      const res = await fetch(url, { signal: AbortSignal.timeout(4_500) });
      if (!res.ok) return null;
      const j = (await res.json()) as {
        daily?: {
          temperature_2m_min?: Array<number | null>;
          temperature_2m_max?: Array<number | null>;
          precipitation_sum?: Array<number | null>;
          snowfall_sum?: Array<number | null>;
        };
      };
      const mins = (j.daily?.temperature_2m_min ?? []).filter((v): v is number => typeof v === "number");
      const maxs = (j.daily?.temperature_2m_max ?? []).filter((v): v is number => typeof v === "number");
      if (mins.length === 0 || maxs.length === 0) return null;
      const avgLowC = Math.round(mins.reduce((a, b) => a + b, 0) / mins.length);
      const avgHighC = Math.round(maxs.reduce((a, b) => a + b, 0) / maxs.length);
      const rainDays = (j.daily?.precipitation_sum ?? []).filter((v) => typeof v === "number" && v >= 1.5).length;
      const snowDays = (j.daily?.snowfall_sum ?? []).filter((v) => typeof v === "number" && v >= 0.5).length;
      return {
        data: {
          referenceYear: refYear,
          windowLabel: `${refYear} 年同期（${mmddStart} ~ ${mmddEnd}）`,
          avgLowC,
          avgHighC,
          rainDays,
          snowDays,
          sourceLabelZh: "Open-Meteo 气象站历史同期实测",
        },
      };
    },
  });
}

async function fetchPublicHolidays(
  year: number,
  countryCode: string
): Promise<Array<{ date: string; localName: string; name: string }>> {
  const cc = countryCode.toUpperCase();
  if (cc === "XX" || year < 2020 || year > 2032) return [];
  const data = await getOrFetchDurable<Array<{ date: string; localName: string; name: string }>>({
    key: `holidays:${year}:${cc}`,
    namespace: "holidays",
    ttlMs: 14 * 24 * 60 * 60 * 1000,
    sourceLabel: "Nager.Date Public Holidays",
    fetcher: async () => {
      const res = await fetch(`https://date.nager.at/api/v3/PublicHolidays/${year}/${cc}`, {
        signal: AbortSignal.timeout(4_500),
        headers: { accept: "application/json" },
      });
      if (!res.ok) return null;
      const arr = (await res.json()) as Array<{ date?: string; localName?: string; name?: string }>;
      if (!Array.isArray(arr)) return null;
      return {
        data: arr
          .filter((x) => typeof x.date === "string" && typeof x.name === "string")
          .map((x) => ({
            date: x.date!,
            localName: x.localName || x.name!,
            name: x.name!,
          })),
      };
    },
  });
  return data ?? [];
}

async function detectHolidayConflicts(conf: ConferencePlaybook): Promise<{
  conflicts: HolidayConflictItem[];
  calendarHolidays: DestinationCalendarHoliday[];
}> {
  const confStartMs = Date.parse(conf.startDate + "T00:00:00Z");
  const confEndMs = Date.parse(conf.endDate + "T00:00:00Z");
  if (Number.isNaN(confStartMs) || Number.isNaN(confEndMs)) {
    return { conflicts: [], calendarHolidays: [] };
  }

  const visaWinStartMs = confStartMs - 65 * 86_400_000;
  const calWinStartMs = confStartMs - 45 * 86_400_000;
  const calWinEndMs = confEndMs + 35 * 86_400_000;
  const confYear = Number(conf.startDate.slice(0, 4)) || 2027;
  const prevYear = new Date(visaWinStartMs).getUTCFullYear();
  const nextYear = new Date(calWinEndMs).getUTCFullYear();
  const yearsNeeded = Array.from(new Set([prevYear, confYear, nextYear]));

  const destCc = conf.countryCode === "HK" ? "HK" : conf.countryCode;
  const cnTasks = yearsNeeded.map((y) => fetchPublicHolidays(y, "CN"));
  const destTasks =
    destCc !== "CN" && destCc !== "XX"
      ? Array.from(new Set([confYear, nextYear])).map((y) => fetchPublicHolidays(y, destCc))
      : [];

  const [cnResults, destResults] = await Promise.all([Promise.all(cnTasks), Promise.all(destTasks)]);
  const cnList = cnResults.flat();
  const destList = destResults.flat();

  const conflicts: HolidayConflictItem[] = [];
  const calendarHolidays: DestinationCalendarHoliday[] = [];
  const seen = new Set<string>();
  const seenCal = new Set<string>();

  for (const h of cnList) {
    const t = Date.parse(h.date + "T00:00:00Z");
    if (t >= calWinStartMs && t <= calWinEndMs) {
      const ck = `china:${h.date}`;
      if (!seenCal.has(ck)) {
        seenCal.add(ck);
        calendarHolidays.push({
          date: h.date,
          localName: h.localName,
          nameEn: h.name,
          scope: "china",
        });
      }
    }
    if (t >= visaWinStartMs && t <= confStartMs) {
      const k = `cn:${h.date}`;
      if (seen.has(k)) continue;
      seen.add(k);
      const isMajor = /春节|春節|国庆|國慶|劳动|勞動|Chinese New Year|National Day|Labour/i.test(
        `${h.localName} ${h.name}`
      );
      conflicts.push({
        date: h.date,
        localName: h.localName,
        nameEn: h.name,
        scope: "china_visa_window",
        impactZh: isMajor
          ? `恰逢国内长假（${h.localName}），驻华使领馆、签证中心与护照快递均会停运顺延，务必提前 2 周递签或寄护照。`
          : `国内公休节假日（${h.localName}），使领馆与高校外事处可能顺延 1–3 个工作日。`,
      });
    }
  }

  for (const h of destList) {
    const t = Date.parse(h.date + "T00:00:00Z");
    if (t >= calWinStartMs && t <= calWinEndMs) {
      const ck = `local:${h.date}`;
      if (!seenCal.has(ck)) {
        seenCal.add(ck);
        calendarHolidays.push({
          date: h.date,
          localName: h.localName,
          nameEn: h.name,
          scope: "local",
        });
      }
    }
    if (t >= confStartMs - 2 * 86_400_000 && t <= confEndMs + 2 * 86_400_000) {
      const k = `dst:${h.date}`;
      if (seen.has(k)) continue;
      seen.add(k);
      conflicts.push({
        date: h.date,
        localName: h.localName,
        nameEn: h.name,
        scope: "destination_conference",
        impactZh: `与${conf.cityZh}当地公共假期（${h.localName}）重合，部分商铺/交通可能按假日时刻运行，酒店建议提前锁房。`,
      });
    }
  }

  calendarHolidays.sort((a, b) => a.date.localeCompare(b.date));
  return { conflicts: conflicts.slice(0, 6), calendarHolidays };
}

interface OverpassEl {
  type: string;
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
}

interface OsmCachedBundle {
  hotels: LiveNearbyHotel[];
  restaurants: LiveNearbyPoi[];
  attractions: LiveNearbyPoi[];
  source: string;
}

async function queryOverpassFr(lat: number, lng: number) {
  if (isCircuitOpen("overpass_fr")) return null;
  const q =
    `[out:json][timeout:10];(` +
    `node[tourism=hotel](around:2400,${lat.toFixed(5)},${lng.toFixed(5)});` +
    `way[tourism=hotel](around:2400,${lat.toFixed(5)},${lng.toFixed(5)});` +
    `node[amenity=restaurant](around:900,${lat.toFixed(5)},${lng.toFixed(5)});` +
    `node[tourism=attraction](around:2000,${lat.toFixed(5)},${lng.toFixed(5)});` +
    `node[tourism=museum](around:2000,${lat.toFixed(5)},${lng.toFixed(5)});` +
    `);out center tags 120;`;

  try {
    const res = await fetch("https://overpass.openstreetmap.fr/api/interpreter", {
      method: "POST",
      headers: {
        "content-type": "application/x-www-form-urlencoded",
        "user-agent": "HuiXing-AcademicTravel/4.0",
      },
      body: "data=" + encodeURIComponent(q),
      signal: AbortSignal.timeout(7_500),
    });
    if (!res.ok) {
      recordProviderFailure("overpass_fr");
      return null;
    }
    const text = await res.text();
    if (!text.trim().startsWith("{")) {
      recordProviderFailure("overpass_fr");
      return null;
    }
    const json = JSON.parse(text) as { elements?: OverpassEl[] };
    recordProviderSuccess("overpass_fr");
    return Array.isArray(json.elements) ? json.elements : null;
  } catch {
    recordProviderFailure("overpass_fr");
    return null;
  }
}

function buildWikimediaFileThumb(fileTitle: string): string {
  const cleaned = fileTitle.replace(/^File:/i, "").trim().replace(/\s+/g, "_");
  return `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(cleaned)}?width=640`;
}

async function resolveWikidataPhotos(qids: string[]): Promise<Map<string, string>> {
  const result = new Map<string, string>();
  const uniq = Array.from(new Set(qids.filter((q) => /^Q\d+$/.test(q)))).slice(0, 20);
  if (uniq.length === 0) return result;
  try {
    const url =
      `https://www.wikidata.org/w/api.php?action=wbgetentities&ids=${encodeURIComponent(uniq.join("|"))}` +
      `&props=claims&format=json`;
    const res = await fetch(url, {
      headers: { "user-agent": "HuiXing-AcademicTravel/4.0 (https://huixing.zalize.com)" },
      signal: AbortSignal.timeout(3_500),
    });
    if (!res.ok) return result;
    const j = (await res.json()) as {
      entities?: Record<
        string,
        { claims?: { P18?: Array<{ mainsnak?: { datavalue?: { value?: string } } }> } }
      >;
    };
    for (const [qid, entity] of Object.entries(j.entities ?? {})) {
      const filename = entity.claims?.P18?.[0]?.mainsnak?.datavalue?.value;
      if (typeof filename === "string" && /\.(jpe?g|png|webp)$/i.test(filename)) {
        result.set(qid, buildWikimediaFileThumb(filename));
      }
    }
  } catch {
    // Best-effort real photo lookup; never fake images on timeout
  }
  return result;
}

async function queryPhotonFallback(
  lat: number,
  lng: number,
  query: string,
  osmTag: string
): Promise<Array<{ id: string; name: string; address: string; lat: number; lng: number }>> {
  try {
    const url =
      `https://photon.komoot.io/api/?q=${encodeURIComponent(query)}` +
      `&lat=${lat.toFixed(4)}&lon=${lng.toFixed(4)}&limit=20&osm_tag=${encodeURIComponent(osmTag)}`;
    const res = await fetch(url, {
      signal: AbortSignal.timeout(4_500),
      headers: { "user-agent": "HuiXing-AcademicTravel/3.2" },
    });
    if (!res.ok) return [];
    const j = (await res.json()) as {
      features?: Array<{
        geometry?: { coordinates?: [number, number] };
        properties?: {
          osm_id?: number;
          name?: string;
          street?: string;
          housenumber?: string;
          city?: string;
        };
      }>;
    };
    const out: Array<{ id: string; name: string; address: string; lat: number; lng: number }> = [];
    for (const f of j.features ?? []) {
      const p = f.properties;
      const coords = f.geometry?.coordinates;
      if (!p?.name || !coords) continue;
      const pLng = coords[0];
      const pLat = coords[1];
      if (haversineMeters(lat, lng, pLat, pLng) > 4_000) continue;
      const addr = [p.housenumber, p.street, p.city].filter(Boolean).join(" ").trim();
      out.push({
        id: `osm-ph-${p.osm_id || out.length}`,
        name: p.name,
        address: addr || "会场步行/轨交圈",
        lat: pLat,
        lng: pLng,
      });
    }
    return out;
  } catch {
    return [];
  }
}

export async function getNearbyOsmData(conf: ConferencePlaybook): Promise<OsmCachedBundle> {
  if (conf.countryCode === "XX") {
    return { hotels: [], restaurants: [], attractions: [], source: "" };
  }
  const key = `osm:v4:${conf.venueLat.toFixed(3)},${conf.venueLng.toFixed(3)}`;
  const bundle = await getOrFetchDurable<OsmCachedBundle>({
    key,
    namespace: "osm_poi",
    ttlMs: 3 * 24 * 60 * 60 * 1000,
    sourceLabel: "OpenStreetMap Overpass / Photon",
    fetcher: async () => {
      const els = await queryOverpassFr(conf.venueLat, conf.venueLng);
      if (els && els.length > 0) {
        const seenHotel = new Set<string>();
        const seenFood = new Set<string>();
        const seenSight = new Set<string>();
        const hotels: Array<LiveNearbyHotel & { _wikidata?: string }> = [];
        const restaurants: LiveNearbyPoi[] = [];
        const attractions: LiveNearbyPoi[] = [];

        for (const el of els) {
          const name = el.tags?.["name:zh"] || el.tags?.name || el.tags?.["name:en"];
          if (!name) continue;
          const pLat = el.lat ?? el.center?.lat;
          const pLng = el.lon ?? el.center?.lon;
          if (typeof pLat !== "number" || typeof pLng !== "number") continue;
          const dist = haversineMeters(conf.venueLat, conf.venueLng, pLat, pLng);
          const mins = Math.max(1, Math.round(dist / 78));

          if (el.tags?.tourism === "hotel") {
            const norm = name.toLowerCase().replace(/[^a-z0-9\u4e00-\u9fa5]/g, "");
            if (!norm || seenHotel.has(norm)) continue;
            seenHotel.add(norm);
            const addrParts = [
              el.tags["addr:housenumber"],
              el.tags["addr:street"],
              el.tags["addr:city"] || conf.cityEn,
            ].filter(Boolean);
            const rawWebsite = el.tags.website || el.tags["contact:website"];
            const safeWebsite =
              rawWebsite && /^https?:\/\//i.test(rawWebsite)
                ? rawWebsite
                : rawWebsite && /^www\./i.test(rawWebsite)
                  ? `https://${rawWebsite}`
                  : undefined;
            const wmCommons = el.tags.wikimedia_commons;
            const directPhoto =
              wmCommons && /^File:.+\.(jpe?g|png|webp)$/i.test(wmCommons)
                ? buildWikimediaFileThumb(wmCommons)
                : undefined;

            hotels.push({
              id: `osm-${el.type}-${el.id}`,
              name,
              address: addrParts.join(" ") || `${conf.cityZh}会场周边`,
              lat: pLat,
              lng: pLng,
              walkMeters: dist,
              walkMinutes: mins,
              stars: el.tags.stars,
              brand: el.tags.brand,
              website: safeWebsite,
              phone: el.tags.phone || el.tags["contact:phone"],
              photoUrl: directPhoto,
              photoAttribution: directPhoto ? "Wikimedia Commons 实景" : undefined,
              osmSource: "overpass_osm",
              _wikidata: el.tags.wikidata,
            });
          } else if (el.tags?.amenity === "restaurant") {
            const norm = name.toLowerCase();
            if (seenFood.has(norm)) continue;
            seenFood.add(norm);
            restaurants.push({
              name,
              kind: "restaurant",
              detailZh: formatCuisineZh(el.tags.cuisine),
              walkMeters: dist,
              walkMinutes: mins,
              lat: pLat,
              lng: pLng,
            });
          } else if (el.tags?.tourism === "attraction" || el.tags?.tourism === "museum") {
            const norm = name.toLowerCase();
            if (seenSight.has(norm)) continue;
            seenSight.add(norm);
            attractions.push({
              name,
              kind: "attraction",
              detailZh: el.tags.tourism === "museum" ? "博物馆/展馆" : "城市地标",
              walkMeters: dist,
              walkMinutes: mins,
              lat: pLat,
              lng: pLng,
            });
          }
        }

        hotels.sort((a, b) => a.walkMeters - b.walkMeters);
        restaurants.sort((a, b) => a.walkMeters - b.walkMeters);
        attractions.sort((a, b) => a.walkMeters - b.walkMeters);

        const topHotels = hotels.slice(0, 24);
        const wikidataQids = topHotels
          .filter((h) => !h.photoUrl && h._wikidata)
          .map((h) => h._wikidata!);
        const wikidataPhotos = await resolveWikidataPhotos(wikidataQids);

        const cleanHotels: LiveNearbyHotel[] = topHotels.map(({ _wikidata, ...rest }) => {
          if (!rest.photoUrl && _wikidata && wikidataPhotos.has(_wikidata)) {
            return {
              ...rest,
              photoUrl: wikidataPhotos.get(_wikidata),
              photoAttribution: "Wikimedia Commons 实景",
            };
          }
          return rest;
        });

        if (cleanHotels.length > 0 || restaurants.length > 0) {
          return {
            sourceLabel: "OpenStreetMap Overpass 实景 POI",
            data: {
              hotels: cleanHotels,
              restaurants: restaurants.slice(0, 10),
              attractions: attractions.slice(0, 10),
              source: "OpenStreetMap Overpass 实景 POI",
            },
          };
        }
      }

      const [phHotels, phFoods] = await Promise.all([
        queryPhotonFallback(conf.venueLat, conf.venueLng, "hotel", "tourism:hotel"),
        queryPhotonFallback(conf.venueLat, conf.venueLng, "restaurant", "amenity:restaurant"),
      ]);

      const hotels: LiveNearbyHotel[] = phHotels
        .map((h) => {
          const dist = haversineMeters(conf.venueLat, conf.venueLng, h.lat, h.lng);
          return {
            id: h.id,
            name: h.name,
            address: h.address,
            lat: h.lat,
            lng: h.lng,
            walkMeters: dist,
            walkMinutes: Math.max(1, Math.round(dist / 78)),
            osmSource: "photon_osm" as const,
          };
        })
        .sort((a, b) => a.walkMeters - b.walkMeters)
        .slice(0, 18);

      const restaurants: LiveNearbyPoi[] = phFoods
        .map((f) => {
          const dist = haversineMeters(conf.venueLat, conf.venueLng, f.lat, f.lng);
          return {
            name: f.name,
            kind: "restaurant" as const,
            detailZh: "会场周边餐厅",
            walkMeters: dist,
            walkMinutes: Math.max(1, Math.round(dist / 78)),
            lat: f.lat,
            lng: f.lng,
          };
        })
        .sort((a, b) => a.walkMeters - b.walkMeters)
        .slice(0, 6);

      if (hotels.length === 0 && restaurants.length === 0) return null;
      return {
        sourceLabel: "OpenStreetMap Photon 实景 POI",
        data: {
          hotels,
          restaurants,
          attractions: [],
          source: "OpenStreetMap Photon 实景 POI",
        },
      };
    },
  });

  return bundle ?? { hotels: [], restaurants: [], attractions: [], source: "" };
}

export async function getDestinationIntel(conferenceId: string): Promise<DestinationIntelPayload> {
  const conf = resolveConferencePlaybook(conferenceId || "aaai-2027");
  const travelMeta = resolveCountryTravelMeta(conf.countryCode);
  const [weatherNow, airQuality, historicalClimate, holidayBundle, osm] = await Promise.all([
    conf.countryCode === "XX" ? Promise.resolve(null) : fetchLiveWeather(conf.venueLat, conf.venueLng),
    conf.countryCode === "XX" ? Promise.resolve(null) : fetchLiveAirQuality(conf.venueLat, conf.venueLng),
    conf.countryCode === "XX"
      ? Promise.resolve(null)
      : fetchHistoricalClimate(conf.venueLat, conf.venueLng, conf.startDate, conf.endDate),
    detectHolidayConflicts(conf),
    getNearbyOsmData(conf),
  ]);
  const { conflicts: holidayConflicts, calendarHolidays } = holidayBundle;

  const activeSources: string[] = [];
  if (weatherNow) activeSources.push("Open-Meteo 实时天气与时差");
  if (airQuality) activeSources.push("Open-Meteo 实时空气质量");
  if (historicalClimate) activeSources.push("Open-Meteo 历史同期实测气候");
  if (holidayConflicts.length > 0 || calendarHolidays.length > 0) activeSources.push("Nager.Date 全球法定节假日");
  if (osm.source) activeSources.push(osm.source);

  return {
    conferenceId: conf.id,
    cityZh: conf.cityZh,
    cityEn: conf.cityEn,
    updatedAt: new Date().toISOString(),
    weatherNow,
    airQuality,
    historicalClimate,
    travelMeta,
    holidayConflicts,
    calendarHolidays,
    nearbyHotels: osm.hotels,
    nearbyRestaurants: osm.restaurants,
    nearbyAttractions: osm.attractions,
    activeSources,
  };
}

function buildFallbackCityRoute(
  points: Array<{ lat: number; lng: number }>,
  mode: "foot" | "driving"
): CityRoutePayload {
  const speedKmh = mode === "foot" ? 4.5 : 26;
  const detourFactor = mode === "foot" ? 1.24 : 1.32;
  const legs: Array<{ distanceKm: number; durationMins: number }> = [];
  let totalKm = 0;
  let totalMins = 0;

  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i]!;
    const b = points[i + 1]!;
    const rawMeters = haversineMeters(a.lat, a.lng, b.lat, b.lng);
    const km = Number(((rawMeters / 1000) * detourFactor).toFixed(2));
    const mins = Math.max(1, Math.round((km / speedKmh) * 60));
    legs.push({ distanceKm: km, durationMins: mins });
    totalKm += km;
    totalMins += mins;
  }

  return {
    mode,
    liveRouting: false,
    sourceLabelZh: mode === "foot" ? "直线估算（步行路网繁忙）" : "直线估算（车行路网繁忙）",
    totalDistanceKm: Number(totalKm.toFixed(2)),
    totalDurationMins: totalMins,
    geometry: points.map((p) => [p.lat, p.lng]),
    legs,
  };
}

/**
 * 真实 OSRM 城市街道步行/车行路径规划（带 7 天 PostgreSQL L2 持久化缓存与断路降级）。
 * - foot: OpenStreetMap DE 专用人行道/步道引擎 (routing.openstreetmap.de/routed-foot)
 * - driving: OSRM 全球道路引擎 (router.project-osrm.org)
 */
export async function computeCityRoute(
  rawPoints: Array<{ lat: number; lng: number }>,
  mode: "foot" | "driving" = "foot"
): Promise<CityRoutePayload> {
  const points = rawPoints.slice(0, 16);
  if (points.length < 2) {
    return {
      mode,
      liveRouting: false,
      sourceLabelZh: "至少需要 2 个坐标点",
      totalDistanceKm: 0,
      totalDurationMins: 0,
      geometry: points.map((p) => [p.lat, p.lng]),
      legs: [],
    };
  }

  const keyCoords = points.map((p) => `${p.lat.toFixed(4)},${p.lng.toFixed(4)}`).join(";");
  const key = `city-route:${mode}:${keyCoords}`;
  const providerName = mode === "foot" ? "osrm_foot" : "osrm_driving";

  const cached = await getOrFetchDurable<CityRoutePayload>({
    key,
    namespace: "city_route",
    ttlMs: 7 * 24 * 60 * 60 * 1000,
    sourceLabel: mode === "foot" ? "OSM 真实步行路网 (OSRM)" : "OSM 真实道路路网 (OSRM)",
    fetcher: async () => {
      if (isCircuitOpen(providerName)) return null;
      const coordsParam = points.map((p) => `${p.lng.toFixed(5)},${p.lat.toFixed(5)}`).join(";");
      const url =
        mode === "foot"
          ? `https://routing.openstreetmap.de/routed-foot/route/v1/foot/${coordsParam}?overview=full&geometries=geojson`
          : `https://router.project-osrm.org/route/v1/driving/${coordsParam}?overview=full&geometries=geojson`;

      try {
        const res = await fetch(url, {
          signal: AbortSignal.timeout(4_500),
          headers: { "user-agent": "HuiXing-AcademicTravel/3.3" },
        });
        if (!res.ok) {
          recordProviderFailure(providerName);
          return null;
        }
        const json = (await res.json()) as {
          code?: string;
          routes?: Array<{
            distance?: number;
            duration?: number;
            geometry?: { coordinates?: Array<[number, number]> };
            legs?: Array<{ distance?: number; duration?: number }>;
          }>;
        };
        const route = json.routes?.[0];
        const coords = route?.geometry?.coordinates;
        if (json.code !== "Ok" || !route || !Array.isArray(coords) || coords.length < 2) {
          recordProviderFailure(providerName);
          return null;
        }

        recordProviderSuccess(providerName);
        const totalDistanceKm = Number(((route.distance ?? 0) / 1000).toFixed(2));
        const totalDurationMins = Math.max(1, Math.round((route.duration ?? 0) / 60));
        const legs = (route.legs ?? []).map((leg) => ({
          distanceKm: Number(((leg.distance ?? 0) / 1000).toFixed(2)),
          durationMins: Math.max(1, Math.round((leg.duration ?? 0) / 60)),
        }));

        return {
          sourceLabel: mode === "foot" ? "OSM 真实步行路网 (OSRM)" : "OSM 真实道路路网 (OSRM)",
          data: {
            mode,
            liveRouting: true,
            sourceLabelZh: mode === "foot" ? "OSM 实景步行路网" : "OSM 实景车行路网",
            totalDistanceKm,
            totalDurationMins,
            geometry: coords.map(([lng, lat]) => [lat, lng]),
            legs,
          },
        };
      } catch {
        recordProviderFailure(providerName);
        return null;
      }
    },
  });

  return cached ?? buildFallbackCityRoute(points, mode);
}
