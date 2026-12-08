import { findChinaCity, resolveCityAdjustedStandard, resolveConferencePlaybook } from "@anchorpass/playbooks";
import { getNearbyOsmData } from "./destination-intel.service";
import { getLiveFxSnapshot, type FxRatesSnapshot } from "./fx.service";

export interface LiveHotelQuote {
  hotelId: string;
  name: string;
  address?: string;
  lat?: number;
  lng?: number;
  walkMeters?: number;
  walkMinutes?: number;
  stars?: string;
  brand?: string;
  phone?: string;
  website?: string;
  photoUrl?: string;
  photoAttribution?: string;
  isCurated?: boolean;
  includesBreakfast?: boolean;
  supportsSplitFolio?: boolean;
  freeCancelNoteZh?: string;
  depositNoteZh?: string;
  commuteLabelZh?: string;
  prosZh?: string;
  isLivePrice: boolean;
  priceSourceLabelZh: string;
  nightlyCnyRef: number;
  nightlyCnyLow: number;
  nightlyCnyHigh: number;
  splitNightlyCnyRef: number;
  bookingFreeCancelUrl: string;
  ctripHotelUrl: string;
}

export interface LiveFlightQuote {
  routeId: string;
  gateway: string;
  isLivePrice: boolean;
  priceSourceLabelZh: string;
  roundTripCnyRef: number;
  studentCnyRef: number;
  googleFlightsUrl: string;
  ctripFlightUrl: string;
}

export interface LiveQuotesPayload {
  conferenceId: string;
  checkin: string;
  checkout: string;
  usdToCny: number;
  fxSource: FxRatesSnapshot["source"];
  fxSourceLabelZh: string;
  pricingMode: "live_commercial_api" | "live_fx_osm_hybrid" | "live_fx_curated";
  dataSources: string[];
  updatedAt: string;
  disclaimerZh: string;
  cityBookingUrl: string;
  cityCtripUrl: string;
  hotels: LiveHotelQuote[];
  flights: LiveFlightQuote[];
}

function buildBookingUrl(query: string, checkin: string, checkout: string): string {
  const params = new URLSearchParams({
    ss: query,
    checkin,
    checkout,
    group_adults: "1",
    no_rooms: "1",
    nflt: "fc=2",
  });
  return `https://www.booking.com/searchresults.zh-cn.html?${params.toString()}`;
}

function buildCtripHotelUrl(cityEn: string, checkin: string, checkout: string, keyword?: string): string {
  const params = new URLSearchParams({
    cityName: cityEn,
    checkin,
    checkout,
    adult: "1",
    freeCancel: "1",
    ...(keyword ? { keyword } : {}),
  });
  return `https://www.trip.com/hotels/list?${params.toString()}`;
}

function buildGoogleFlightsUrl(originIata: string, destIata: string, departDate: string, returnDate: string): string {
  const q = `Flights from ${originIata} to ${destIata} on ${departDate} through ${returnDate}`;
  return `https://www.google.com/travel/flights?q=${encodeURIComponent(q)}&curr=CNY`;
}

function buildCtripFlightUrl(originIata: string, destIata: string, departDate: string, returnDate: string): string {
  const params = new URLSearchParams({
    dcity: originIata.toLowerCase(),
    acity: destIata.toLowerCase(),
    ddate: departDate,
    rdate: returnDate,
    triptype: "rt",
    class: "y",
    curr: "CNY",
  });
  return `https://www.trip.com/flights/showfarefirst?${params.toString()}`;
}

/**
 * Optional 2026 Best-in-Class Commercial Live Pricing Adapter #1: SerpApi Google Hotels
 * Activated automatically when SERPAPI_API_KEY is configured in server environment.
 */
async function fetchSerpApiHotels(
  venueQuery: string,
  checkin: string,
  checkout: string
): Promise<Array<{ name: string; nightlyCny: number; rating?: number; link?: string }> | null> {
  const apiKey = process.env.SERPAPI_API_KEY?.trim();
  if (!apiKey) return null;
  try {
    const params = new URLSearchParams({
      engine: "google_hotels",
      q: `hotels near ${venueQuery}`,
      check_in_date: checkin,
      check_out_date: checkout,
      adults: "1",
      currency: "CNY",
      hl: "zh-cn",
      free_cancellation: "true",
      api_key: apiKey,
    });
    const res = await fetch(`https://serpapi.com/search.json?${params.toString()}`, {
      signal: AbortSignal.timeout(6_000),
    });
    if (!res.ok) return null;
    const j = (await res.json()) as {
      properties?: Array<{
        name?: string;
        rate_per_night?: { extracted_lowest?: number };
        overall_rating?: number;
        link?: string;
      }>;
    };
    const items = (j.properties ?? [])
      .filter((p) => p.name && typeof p.rate_per_night?.extracted_lowest === "number")
      .slice(0, 6)
      .map((p) => ({
        name: p.name!,
        nightlyCny: Math.round(p.rate_per_night!.extracted_lowest!),
        rating: p.overall_rating,
        link: p.link,
      }));
    return items.length > 0 ? items : null;
  } catch {
    return null;
  }
}

/**
 * Optional 2026 Best-in-Class Commercial Live Pricing Adapter #2: SerpApi Google Flights OR Duffel NDC API
 * Activated automatically when SERPAPI_API_KEY or DUFFEL_ACCESS_TOKEN is configured in server environment.
 */
async function fetchLiveFlightQuoteCny(
  originIata: string,
  destIata: string,
  departDate: string,
  returnDate: string,
  usdToCny: number
): Promise<{ cny: number; providerLabel: string } | null> {
  if (!/^[A-Z]{3}$/.test(originIata) || !/^[A-Z]{3}$/.test(destIata)) return null;

  const serpKey = process.env.SERPAPI_API_KEY?.trim();
  if (serpKey) {
    try {
      const params = new URLSearchParams({
        engine: "google_flights",
        departure_id: originIata,
        arrival_id: destIata,
        outbound_date: departDate,
        return_date: returnDate,
        currency: "CNY",
        hl: "zh-cn",
        api_key: serpKey,
      });
      const res = await fetch(`https://serpapi.com/search.json?${params.toString()}`, {
        signal: AbortSignal.timeout(6_000),
      });
      if (res.ok) {
        const j = (await res.json()) as {
          best_flights?: Array<{ price?: number }>;
          other_flights?: Array<{ price?: number }>;
        };
        const p = j.best_flights?.[0]?.price ?? j.other_flights?.[0]?.price;
        if (typeof p === "number" && p > 200) {
          return { cny: Math.round(p), providerLabel: "SerpApi Google Flights 实时含税价" };
        }
      }
    } catch {
      // Fall through
    }
  }

  const duffelToken = process.env.DUFFEL_ACCESS_TOKEN?.trim();
  if (duffelToken) {
    try {
      const res = await fetch("https://api.duffel.com/air/offer_requests?return_offers=true", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${duffelToken}`,
          "Duffel-Version": "v2",
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          data: {
            slices: [
              { origin: originIata, destination: destIata, departure_date: departDate },
              { origin: destIata, destination: originIata, departure_date: returnDate },
            ],
            passengers: [{ type: "adult" }],
            cabin_class: "economy",
          },
        }),
        signal: AbortSignal.timeout(6_500),
      });
      if (res.ok) {
        const j = (await res.json()) as {
          data?: { offers?: Array<{ total_amount?: string; total_currency?: string }> };
        };
        const offers = (j.data?.offers ?? [])
          .map((o) => ({ amt: Number(o.total_amount), cur: o.total_currency || "USD" }))
          .filter((o) => Number.isFinite(o.amt) && o.amt > 0)
          .sort((a, b) => a.amt - b.amt);
        const best = offers[0];
        if (best) {
          const cny = best.cur === "CNY" ? Math.round(best.amt) : Math.round(best.amt * usdToCny);
          return { cny, providerLabel: "Duffel NDC 实时航司直连价" };
        }
      }
    } catch {
      // Fall through
    }
  }

  return null;
}

export async function getLiveQuotes(params: {
  conferenceId: string;
  departCityCode: string;
}): Promise<LiveQuotesPayload> {
  const conf = resolveConferencePlaybook(params.conferenceId || "aaai-2027");
  const departCity = findChinaCity(params.departCityCode || "CN-BJ");
  const fx = await getLiveFxSnapshot();
  const usdToCny = fx.cnyPerUnit.USD;

  const checkin = conf.recommendedCheckin;
  const checkout = conf.recommendedCheckout;
  const destAirport =
    conf.airportIata && !conf.airportIata.startsWith("DST_") && conf.airportIata !== "INT"
      ? conf.airportIata
      : conf.cityEn;

  const dataSources: string[] = [fx.sourceLabelZh];
  let hasCommercialLive = false;

  // Attempt optional live commercial hotel pricing + REAL OpenStreetMap nearby hotel discovery for ALL conferences
  const [serpHotels, osmData] = await Promise.all([
    fetchSerpApiHotels(`${conf.venueName}, ${conf.cityEn}`, checkin, checkout),
    getNearbyOsmData(conf),
  ]);

  let hotels: LiveHotelQuote[] = [];
  const normHotelKey = (s: string) =>
    s
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/（.*?）|\(.*?\)/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9\u4e00-\u9fa5]/g, "");

  const cityNormToken = normHotelKey(conf.cityEn || "");
  const coreHotelKey = (s: string) => {
    let k = normHotelKey(s);
    for (const stop of [
      "hotel",
      "hotels",
      "suites",
      "suite",
      "downtown",
      "centreville",
      "centre",
      "center",
      "byihg",
      "bymarriott",
      "byhilton",
      "le",
      "la",
      "the",
    ]) {
      k = k.replaceAll(stop, "");
    }
    if (cityNormToken.length >= 4) {
      k = k.replaceAll(cityNormToken, "");
    }
    return k;
  };

  const approxMeters = (lat1?: number, lng1?: number, lat2?: number, lng2?: number): number => {
    if (
      typeof lat1 !== "number" ||
      typeof lng1 !== "number" ||
      typeof lat2 !== "number" ||
      typeof lng2 !== "number"
    ) {
      return Number.POSITIVE_INFINITY;
    }
    const dLat = (lat2 - lat1) * 111_320;
    const dLng = (lng2 - lng1) * 111_320 * Math.cos(((lat1 + lat2) / 2) * (Math.PI / 180));
    return Math.hypot(dLat, dLng);
  };

  interface SeenHotelEntry {
    norm: string;
    core: string;
    lat?: number;
    lng?: number;
  }

  const isDuplicateHotelEntry = (
    name: string,
    lat: number | undefined,
    lng: number | undefined,
    entries: SeenHotelEntry[]
  ): boolean => {
    const norm = normHotelKey(name);
    const core = coreHotelKey(name);
    if (!norm) return true;
    for (const ex of entries) {
      if (ex.norm === norm) return true;
      if (core.length >= 5 && ex.core === core) return true;
      const dist = approxMeters(lat, lng, ex.lat, ex.lng);
      if (dist <= 220) {
        if (
          (norm.length >= 6 && (ex.norm.includes(norm) || norm.includes(ex.norm))) ||
          (core.length >= 5 && ex.core.length >= 5 && (ex.core.includes(core) || core.includes(ex.core)))
        ) {
          return true;
        }
      }
      if (dist <= 45 && core.length >= 4 && ex.core.length >= 4 && ex.core.slice(0, 4) === core.slice(0, 4)) {
        return true;
      }
    }
    return false;
  };

  const std = resolveCityAdjustedStandard(conf.countryCode, conf.cityZh, conf.cityEn);
  const stdRate = fx.cnyPerUnit[std.currency as keyof typeof fx.cnyPerUnit] ?? usdToCny;
  const capCny = Math.round(std.lodging * stdRate);

  const buildOsmQuotes = (seenEntries: SeenHotelEntry[], limit: number): LiveHotelQuote[] => {
    if (!osmData || osmData.hotels.length === 0) return [];
    const list: LiveHotelQuote[] = [];
    for (const oh of osmData.hotels) {
      if (isDuplicateHotelEntry(oh.name, oh.lat, oh.lng, seenEntries)) continue;
      seenEntries.push({ norm: normHotelKey(oh.name), core: coreHotelKey(oh.name), lat: oh.lat, lng: oh.lng });
      const starNum = Number.parseFloat(oh.stars || "");
      const starFactor = Number.isFinite(starNum)
        ? starNum >= 5
          ? 1.18
          : starNum >= 4
            ? 0.96
            : starNum >= 3
              ? 0.8
              : 0.65
        : oh.walkMeters <= 450
          ? 0.95
          : oh.walkMeters <= 1000
            ? 0.85
            : 0.76;
      const refCny = Math.max(260, Math.round(capCny * starFactor));
      list.push({
        hotelId: oh.id,
        name: oh.name,
        address: oh.address,
        lat: oh.lat,
        lng: oh.lng,
        walkMeters: oh.walkMeters,
        walkMinutes: oh.walkMinutes,
        stars: oh.stars,
        brand: oh.brand,
        phone: oh.phone,
        website: oh.website,
        photoUrl: oh.photoUrl,
        photoAttribution: oh.photoAttribution,
        isCurated: false,
        freeCancelNoteZh: "请在预订页勾选「免费取消 + 到店付款」弹性房型",
        depositNoteZh: oh.stars
          ? `${oh.stars} 星级 · OpenStreetMap 实景坐标`
          : "OpenStreetMap 实景定位 · 请在预订页核对实时房价与押金",
        isLivePrice: false,
        priceSourceLabelZh: "OSM 实景酒店 · 按城市差标参考估算（点下方查实时房价）",
        nightlyCnyRef: refCny,
        nightlyCnyLow: Math.round(refCny * 0.84),
        nightlyCnyHigh: Math.round(refCny * 1.16),
        splitNightlyCnyRef: Math.round(refCny / 2),
        bookingFreeCancelUrl: buildBookingUrl(`${oh.name}, ${conf.cityEn}`, checkin, checkout),
        ctripHotelUrl: buildCtripHotelUrl(conf.cityEn, checkin, checkout, oh.name),
      });
      if (list.length >= limit) break;
    }
    return list;
  };

  if (serpHotels && serpHotels.length > 0) {
    hasCommercialLive = true;
    dataSources.push("SerpApi Google Hotels 实时房价");
    const seenEntries: SeenHotelEntry[] = [];
    hotels = serpHotels.map((sh, idx) => {
      const lat = conf.hotels[idx]?.lat;
      const lng = conf.hotels[idx]?.lng;
      seenEntries.push({ norm: normHotelKey(sh.name), core: coreHotelKey(sh.name), lat, lng });
      return {
        hotelId: conf.hotels[idx]?.id ?? `live-hotel-${idx}`,
        name: sh.name,
        address: conf.hotels[idx]?.address ?? `${conf.cityZh}会场周边`,
        lat,
        lng,
        walkMeters: conf.hotels[idx]?.walkMeters,
        walkMinutes: conf.hotels[idx]?.walkMinutes,
        isCurated: Boolean(conf.hotels[idx]),
        isLivePrice: true,
        priceSourceLabelZh: "Google Hotels 实时免费取消价",
        nightlyCnyRef: sh.nightlyCny,
        nightlyCnyLow: Math.round(sh.nightlyCny * 0.95),
        nightlyCnyHigh: Math.round(sh.nightlyCny * 1.08),
        splitNightlyCnyRef: Math.round(sh.nightlyCny / 2),
        bookingFreeCancelUrl: buildBookingUrl(`${sh.name}, ${conf.cityEn}`, checkin, checkout),
        ctripHotelUrl: buildCtripHotelUrl(conf.cityEn, checkin, checkout, sh.name),
      };
    });
    const extraOsm = buildOsmQuotes(seenEntries, 18);
    if (extraOsm.length > 0) {
      dataSources.push(osmData?.source || "OpenStreetMap 实景酒店");
      hotels.push(...extraOsm);
    }
  } else if (conf.isDynamicGenerated && osmData && osmData.hotels.length > 0) {
    // Replace generic placeholder names on dynamic CCF conferences with up to 24 REAL OpenStreetMap hotels!
    dataSources.push(osmData.source || "OpenStreetMap 实景酒店");
    hotels = buildOsmQuotes([], 24);
  } else {
    const seenEntries: SeenHotelEntry[] = [];
    const osmList = osmData?.hotels ?? [];
    const curatedQuotes: LiveHotelQuote[] = conf.hotels.map((h) => {
      const hNorm = normHotelKey(h.name);
      const hCore = coreHotelKey(h.name);
      seenEntries.push({ norm: hNorm, core: hCore, lat: h.lat, lng: h.lng });
      const osmMatch = osmList.find((oh) =>
        isDuplicateHotelEntry(oh.name, oh.lat, oh.lng, [{ norm: hNorm, core: hCore, lat: h.lat, lng: h.lng }])
      );
      const refCny = Math.round(h.avgNightlyUsd * usdToCny);
      const lowCny = Math.round(refCny * 0.92);
      const highCny = Math.round(refCny * 1.1);
      return {
        hotelId: h.id,
        name: h.name,
        address: h.address,
        lat: h.lat,
        lng: h.lng,
        walkMeters: h.walkMeters,
        walkMinutes: h.walkMinutes,
        stars: osmMatch?.stars,
        brand: osmMatch?.brand,
        phone: h.phone || osmMatch?.phone,
        website: osmMatch?.website,
        photoUrl: osmMatch?.photoUrl,
        photoAttribution: osmMatch?.photoAttribution,
        isCurated: true,
        includesBreakfast: h.includesBreakfast,
        supportsSplitFolio: h.supportsSplitFolio,
        freeCancelNoteZh: h.freeCancelNoteZh,
        depositNoteZh: h.depositNoteZh,
        commuteLabelZh: h.commuteLabelZh,
        prosZh: h.prosZh,
        isLivePrice: false,
        priceSourceLabelZh: `${fx.sourceLabelZh}换算参考（点下方查实时房价）`,
        nightlyCnyRef: refCny,
        nightlyCnyLow: lowCny,
        nightlyCnyHigh: highCny,
        splitNightlyCnyRef: Math.round(refCny / 2),
        bookingFreeCancelUrl: buildBookingUrl(`${h.name}, ${conf.cityEn}`, checkin, checkout),
        ctripHotelUrl: buildCtripHotelUrl(conf.cityEn, checkin, checkout, h.name),
      };
    });
    const extraOsm = buildOsmQuotes(seenEntries, 20);
    if (extraOsm.length > 0) {
      dataSources.push(osmData?.source || "OpenStreetMap 实景酒店");
    }
    hotels = [...curatedQuotes, ...extraOsm];
  }

  // Optional live flight lookup for primary departure gateway
  const primaryGw = conf.routes[0]?.gateway || departCity.feeders[0]?.gateway || "PVG";
  const livePrimaryFlight =
    /^[A-Z]{3}$/.test(destAirport)
      ? await fetchLiveFlightQuoteCny(primaryGw, destAirport, checkin, checkout, usdToCny)
      : null;

  if (livePrimaryFlight) {
    hasCommercialLive = true;
    dataSources.push(livePrimaryFlight.providerLabel);
  }

  const flights: LiveFlightQuote[] = conf.routes.map((r, idx) => {
    const gw = r.gateway || departCity.feeders[0]?.gateway || "PVG";
    const useLive = idx === 0 && Boolean(livePrimaryFlight);
    const stdCny = useLive && livePrimaryFlight ? livePrimaryFlight.cny : r.priceStandardCny;
    return {
      routeId: r.id,
      gateway: gw,
      isLivePrice: useLive,
      priceSourceLabelZh: useLive && livePrimaryFlight ? livePrimaryFlight.providerLabel : "历史航季含税基准",
      roundTripCnyRef: stdCny,
      studentCnyRef: useLive && livePrimaryFlight ? Math.round(stdCny * 0.94) : r.priceStudentCny,
      googleFlightsUrl: buildGoogleFlightsUrl(gw, destAirport, checkin, checkout),
      ctripFlightUrl: buildCtripFlightUrl(gw, destAirport, checkin, checkout),
    };
  });

  const pricingMode: LiveQuotesPayload["pricingMode"] = hasCommercialLive
    ? "live_commercial_api"
    : osmData && osmData.hotels.length > 0
      ? "live_fx_osm_hybrid"
      : "live_fx_curated";

  return {
    conferenceId: conf.id,
    checkin,
    checkout,
    usdToCny,
    fxSource: fx.source,
    fxSourceLabelZh: fx.sourceLabelZh,
    pricingMode,
    dataSources,
    updatedAt: fx.updatedAt,
    disclaimerZh: hasCommercialLive
      ? `已接入商业实时运价与房价接口（${dataSources.join(" · ")}）；下单前请核对免费取消条款。`
      : `已同步${fx.sourceLabelZh}（1 USD ≈ ¥${usdToCny.toFixed(2)}，更新于 ${fx.updatedAt}）；点击「去 Booking / 携程查实价」自动带入会期与免费取消筛选，锁单后可回填实价实时更新总预算。`,
    cityBookingUrl: buildBookingUrl(`${conf.venueName}, ${conf.cityEn}`, checkin, checkout),
    cityCtripUrl: buildCtripHotelUrl(conf.cityEn, checkin, checkout),
    hotels,
    flights,
  };
}
