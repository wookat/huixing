"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowUp,
  Calculator,
  CalendarDays,
  Check,
  ChevronDown,
  Clock,
  Compass,
  MapPin,
  Minus,
  PhoneCall,
  Plug,
  Plus,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Thermometer,
  Ticket,
  TrainFront,
  Trash2,
  Utensils,
  Wind,
} from "lucide-react";
import {
  haversineKm,
  optimizeStopsOrder,
  resolveCityDeepGuide,
  resolveCityGuide,
  resolveCountryTravelMeta,
  type CityPoiCategory,
  type CityPoiGuideItem,
} from "@anchorpass/playbooks";
import { AdaptiveModal } from "@/components/AdaptiveModal";
import {
  CityPlanMap,
  type CityDiscoveryPin,
  type CityMapStop,
} from "@/components/CityPlanMap";
import { ConferenceDateRangePicker } from "@/components/ConferenceDateRangePicker";
import { Collapsible } from "@/components/MotionPrimitives";
import { Button } from "@/components/ui/button";
import { ChecklistItem } from "@/components/ui/checklist-item";
import { cn } from "@/lib/cn";
import { useTrip, type CustomScheduleSlot } from "@/lib/trip-store";

interface BuiltDay {
  dayKey: string; // ISO YYYY-MM-DD
  dayIndex: number; // 1-based
  shortDate: string; // MM/DD
  weekdayZh: string; // 周一
  titleLabel: string; // Day 1 · 02/15 周一
  roleTag: string;
  isConferenceDay: boolean;
  baseSlots: Array<{
    id: string;
    timeLabel: string;
    category: CustomScheduleSlot["category"];
    textZh: string;
  }>;
}

const CAT_META: Record<CustomScheduleSlot["category"], { label: string; cls: string }> = {
  conference: { label: "会场", cls: "bg-brand-soft text-brand" },
  transit: { label: "交通", cls: "bg-ok-bg text-ok" },
  food: { label: "美食", cls: "bg-warn-bg text-warn-ink" },
  sightseeing: { label: "景点", cls: "bg-ok-bg text-ok" },
  mates: { label: "搭子", cls: "bg-subtle text-ink-2" },
};

const POI_CAT_LABEL: Record<CityPoiCategory, string> = {
  landmark: "地标",
  museum: "博物馆",
  food: "地道美食",
  neighborhood: "街区漫步",
  viewpoint: "观景与公园",
  campus: "名校探访",
};

type PoiFilterId = "all" | "must" | "landmark" | "museum" | "food" | "neighborhood_campus" | "osm";

const POI_FILTERS: ReadonlyArray<{ id: PoiFilterId; label: string }> = [
  { id: "all", label: "全部推荐" },
  { id: "must", label: "必去精华" },
  { id: "landmark", label: "地标与景观" },
  { id: "museum", label: "博物馆与展馆" },
  { id: "food", label: "地道美食" },
  { id: "neighborhood_campus", label: "街区与高校" },
  { id: "osm", label: "会场实景 (OSM)" },
];

const WEEKDAYS_ZH = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"] as const;

function parseIsoUtc(iso: string): number {
  const ms = Date.parse(iso + "T00:00:00Z");
  return Number.isNaN(ms) ? Date.parse("2027-02-15T00:00:00Z") : ms;
}

function enumerateIsoDates(startIso: string, endIso: string): string[] {
  const s = parseIsoUtc(startIso);
  const e = parseIsoUtc(endIso);
  const min = Math.min(s, e);
  const max = Math.min(Math.max(s, e), min + 30 * 86_400_000);
  const out: string[] = [];
  for (let t = min; t <= max; t += 86_400_000) {
    out.push(new Date(t).toISOString().slice(0, 10));
  }
  return out;
}

function formatDurationZh(mins?: number): string {
  if (!mins || mins <= 0) return "";
  if (mins < 60) return `约 ${mins} 分钟`;
  const hrs = mins / 60;
  return Number.isInteger(hrs) ? `约 ${hrs} 小时` : `约 ${hrs.toFixed(1)} 小时`;
}

function poiCategoryToSlotCategory(cat: CityPoiCategory): "food" | "sightseeing" {
  return cat === "food" ? "food" : "sightseeing";
}

export default function Window4ConferenceAndPlayPage() {
  const {
    ctx,
    fxRates,
    destinationIntel,
    selectedHotel,
    checkState,
    toggleCheck,
    customScheduleSlots,
    tripDateRange,
    hasCustomDateRange,
    addCustomScheduleSlot,
    addBatchScheduleSlots,
    removeCustomScheduleSlot,
    removeCustomScheduleSlotByPoiId,
    reorderDayScheduleSlots,
    setTripDateRange,
    adjustTripDays,
    resetTripDateRange,
    showToast,
  } = useTrip();

  const conf = ctx.conference;
  const isDomestic = ctx.isDomesticChina;

  const deepGuide = useMemo(() => resolveCityDeepGuide(conf), [conf]);
  const fallbackCityGuide = useMemo(
    () => conf.cityGuide ?? resolveCityGuide(conf.countryCode, conf.cityZh),
    [conf.cityGuide, conf.cityZh, conf.countryCode]
  );
  const travelMeta = useMemo(
    () => destinationIntel?.travelMeta ?? resolveCountryTravelMeta(conf.countryCode),
    [conf.countryCode, destinationIntel?.travelMeta]
  );

  // Build full dynamic day list (1..21 days, defaulting to recommendedCheckin..recommendedCheckout)
  const days = useMemo<BuiltDay[]>(() => {
    const isoList = enumerateIsoDates(tripDateRange.startDate, tripDateRange.endDate);
    const total = isoList.length;

    return isoList.map((iso, idx) => {
      const d = new Date(iso + "T00:00:00Z");
      const mm = String(d.getUTCMonth() + 1).padStart(2, "0");
      const dd = String(d.getUTCDate()).padStart(2, "0");
      const weekdayZh = WEEKDAYS_ZH[d.getUTCDay()] ?? "";
      const isFirst = idx === 0;
      const isLast = idx === total - 1 && total > 1;
      const isConfStart = iso === conf.startDate;
      const isConfDay = iso >= conf.startDate && iso <= conf.endDate;
      const isBeforeConf = iso < conf.startDate;

      let roleTag = "主会期";
      if (isFirst && total > 1) roleTag = isConfStart ? "抵达·开幕" : "抵达入住";
      else if (isLast) roleTag = "返程收官";
      else if (isConfStart) roleTag = "领胸牌·开幕";
      else if (isConfDay) roleTag = "主会与汇报";
      else if (isBeforeConf) roleTag = "会前适应";
      else roleTag = "会后游玩";

      const baseSlots: BuiltDay["baseSlots"] = [];
      if (isFirst) {
        baseSlots.push({
          id: `${conf.id}-${iso}-arrive`,
          timeLabel: "抵达",
          category: "transit",
          textZh: `乘 ${conf.localTransit.expressName}（${conf.localTransit.currency} ${conf.localTransit.fareLocal}，约 ${conf.localTransit.durationLabel}）前往市区入住 ${selectedHotel.name}。`,
        });
      }
      if (isConfStart) {
        baseSlots.push({
          id: `${conf.id}-${iso}-badge`,
          timeLabel: "09:00",
          category: "conference",
          textZh: `步行 ${selectedHotel.walkMinutes} 分钟到 ${conf.venueName} 凭护照/确认码领胸牌（Badge），听开场 Tutorial / Keynote。`,
        });
      } else if (isConfDay && !isLast) {
        baseSlots.push({
          id: `${conf.id}-${iso}-session`,
          timeLabel: "白天",
          category: "conference",
          textZh: `参加 ${conf.shortName} 主会 Oral / Poster 交流，傍晚可在下方攻略挑 1–2 个顺路景点或特色餐厅。`,
        });
      }
      if (isLast) {
        baseSlots.push({
          id: `${conf.id}-${iso}-depart`,
          timeLabel: "返程",
          category: "transit",
          textZh: "核对报销水单（Folio）后退房，提前 3 小时抵达机场/车站办理值机返程。",
        });
      }

      return {
        dayKey: iso,
        dayIndex: idx + 1,
        shortDate: `${mm}/${dd}`,
        weekdayZh,
        titleLabel: `Day ${idx + 1} · ${mm}/${dd} ${weekdayZh}`,
        roleTag,
        isConferenceDay: isConfDay,
        baseSlots,
      };
    });
  }, [
    conf.endDate,
    conf.id,
    conf.localTransit.currency,
    conf.localTransit.durationLabel,
    conf.localTransit.expressName,
    conf.localTransit.fareLocal,
    conf.shortName,
    conf.startDate,
    conf.venueName,
    selectedHotel.name,
    selectedHotel.walkMinutes,
    tripDateRange.endDate,
    tripDateRange.startDate,
  ]);

  const [activeDayKey, setActiveDayKey] = useState<string>(() => days[0]?.dayKey ?? tripDateRange.startDate);
  const [routeMode, setRouteMode] = useState<"foot" | "driving">("foot");
  const [mapScope, setMapScope] = useState<"day" | "all">("day");
  const [poiFilter, setPoiFilter] = useState<PoiFilterId>("all");

  const [addModalOpen, setAddModalOpen] = useState(false);
  const [taxModalOpen, setTaxModalOpen] = useState(false);
  const [customsOpen, setCustomsOpen] = useState(false);
  const [newTime, setNewTime] = useState("18:00");
  const [newCat, setNewCat] = useState<CustomScheduleSlot["category"]>("sightseeing");
  const [newText, setNewText] = useState("");
  const [preTax, setPreTax] = useState(25);
  const [tipPct, setTipPct] = useState(conf.taxAndTip.dineInOptions[0] ?? 15);

  // Keep activeDayKey valid whenever conference or date range changes
  useEffect(() => {
    if (!days.some((d) => d.dayKey === activeDayKey)) {
      const confStartDay = days.find((d) => d.dayKey === conf.startDate) ?? days[0];
      if (confStartDay) setActiveDayKey(confStartDay.dayKey);
    }
  }, [activeDayKey, conf.startDate, days]);

  // Normalize any legacy "day-1".."day-4" custom slots to actual ISO dates cleanly
  const normalizedSlots = useMemo(() => {
    const validSet = new Set(days.map((d) => d.dayKey));
    return customScheduleSlots.map((slot) => {
      if (validSet.has(slot.dayKey)) return slot;
      const legacyMatch = /^day-(\d+)$/.exec(slot.dayKey);
      if (legacyMatch) {
        const idx = Math.max(0, Math.min(days.length - 1, Number(legacyMatch[1]) - 1));
        return { ...slot, dayKey: days[idx]?.dayKey ?? slot.dayKey };
      }
      return slot;
    });
  }, [customScheduleSlots, days]);

  const slotsByDay = useMemo(() => {
    const map = new Map<string, CustomScheduleSlot[]>();
    for (const d of days) map.set(d.dayKey, []);
    for (const s of normalizedSlots) {
      const list = map.get(s.dayKey);
      if (list) list.push(s);
    }
    return map;
  }, [days, normalizedSlots]);

  const poiAssignedDayMap = useMemo(() => {
    const map = new Map<string, { dayKey: string; dayIndex: number; slotId: string }>();
    const dayIndexLookup = new Map(days.map((d) => [d.dayKey, d.dayIndex]));
    for (const s of normalizedSlots) {
      if (s.poiId && !map.has(s.poiId)) {
        map.set(s.poiId, {
          dayKey: s.dayKey,
          dayIndex: dayIndexLookup.get(s.dayKey) ?? 1,
          slotId: s.id,
        });
      }
    }
    return map;
  }, [days, normalizedSlots]);

  const activeDay = useMemo(
    () => days.find((d) => d.dayKey === activeDayKey) ?? days[0]!,
    [activeDayKey, days]
  );

  const activeDaySlots = useMemo(
    () => slotsByDay.get(activeDay.dayKey) ?? [],
    [activeDay.dayKey, slotsByDay]
  );

  // Build ordered map stops for CityPlanMap
  const mapStops = useMemo<CityMapStop[]>(() => {
    const sourceSlots =
      mapScope === "day"
        ? activeDaySlots
        : days.flatMap((d) => (slotsByDay.get(d.dayKey) ?? []).map((s) => ({ ...s, _dayLabel: d.titleLabel })));

    const geoSlots = sourceSlots.filter(
      (s): s is CustomScheduleSlot & { lat: number; lng: number; _dayLabel?: string } =>
        typeof s.lat === "number" && typeof s.lng === "number"
    );

    return geoSlots.map((s, idx) => ({
      id: s.id,
      orderNum: idx + 1,
      nameZh: s.nameZh ?? s.textZh.slice(0, 18),
      lat: s.lat,
      lng: s.lng,
      category: s.category,
      areaZh: s.areaZh,
      timeLabel: s.timeLabel,
      dayLabel: "_dayLabel" in s ? s._dayLabel : activeDay.titleLabel,
      ticketZh: s.ticketZh,
      transitZh: s.transitZh,
    }));
  }, [activeDay.titleLabel, activeDaySlots, days, mapScope, slotsByDay]);

  // Unified OSM live POIs (for all 967 cities!)
  const osmDiscoveryItems = useMemo<CityDiscoveryPin[]>(() => {
    if (!destinationIntel) return [];
    const seen = new Set<string>();
    const out: CityDiscoveryPin[] = [];

    for (const a of destinationIntel.nearbyAttractions) {
      const id = `osm-attr-${a.name.toLowerCase().replace(/[^a-z0-9\u4e00-\u9fa5]+/g, "-")}`;
      if (seen.has(id)) continue;
      seen.add(id);
      out.push({
        id,
        nameZh: a.name,
        categoryLabelZh: a.detailZh,
        slotCategory: "sightseeing",
        areaZh: `会场步行 ${a.walkMinutes} 分钟`,
        lat: a.lat,
        lng: a.lng,
        summaryZh: `OpenStreetMap 实景标注：位于主会场周边 ${a.walkMeters} 米，会隙步行可达。`,
        durationMins: 60,
        transitZh: `从主会场步行约 ${a.walkMinutes} 分钟`,
      });
    }

    for (const r of destinationIntel.nearbyRestaurants) {
      const id = `osm-food-${r.name.toLowerCase().replace(/[^a-z0-9\u4e00-\u9fa5]+/g, "-")}`;
      if (seen.has(id)) continue;
      seen.add(id);
      out.push({
        id,
        nameZh: r.name,
        categoryLabelZh: r.detailZh,
        slotCategory: "food",
        areaZh: `会场步行 ${r.walkMinutes} 分钟`,
        lat: r.lat,
        lng: r.lng,
        summaryZh: `OpenStreetMap 实景餐厅（${r.detailZh}）：距主会场约 ${r.walkMeters} 米。`,
        durationMins: 60,
        transitZh: `从主会场步行约 ${r.walkMinutes} 分钟`,
      });
    }
    return out;
  }, [destinationIntel]);

  // Discovery pins shown on the map (unselected deep guide POIs + OSM POIs)
  const mapDiscoveryPois = useMemo<CityDiscoveryPin[]>(() => {
    const deepPins: CityDiscoveryPin[] = (deepGuide?.pois ?? [])
      .filter((p) => !poiAssignedDayMap.has(p.id))
      .map((p) => ({
        id: p.id,
        nameZh: p.nameZh,
        nameEn: p.nameLocal,
        categoryLabelZh: POI_CAT_LABEL[p.category],
        slotCategory: poiCategoryToSlotCategory(p.category),
        areaZh: p.areaZh,
        lat: p.lat,
        lng: p.lng,
        summaryZh: p.summaryZh,
        durationMins: p.durationMins,
        ticketZh: p.ticketZh,
        transitZh: p.transitZh,
      }));

    if (deepPins.length >= 6) return deepPins;
    const osmPins = osmDiscoveryItems.filter((p) => !poiAssignedDayMap.has(p.id));
    return [...deepPins, ...osmPins];
  }, [deepGuide, osmDiscoveryItems, poiAssignedDayMap]);

  // Filtered curated POIs for the explorer grid
  const filteredDeepPois = useMemo<CityPoiGuideItem[]>(() => {
    if (!deepGuide) return [];
    if (poiFilter === "osm") return [];
    return deepGuide.pois.filter((p) => {
      if (poiFilter === "all") return true;
      if (poiFilter === "must") return Boolean(p.mustSee);
      if (poiFilter === "landmark") return p.category === "landmark" || p.category === "viewpoint";
      if (poiFilter === "museum") return p.category === "museum";
      if (poiFilter === "food") return p.category === "food";
      if (poiFilter === "neighborhood_campus") return p.category === "neighborhood" || p.category === "campus";
      return true;
    });
  }, [deepGuide, poiFilter]);

  const showOsmGrid = !deepGuide || poiFilter === "osm" || (poiFilter === "all" && filteredDeepPois.length === 0);

  const activeDayGeoCount = useMemo(
    () => activeDaySlots.filter((s) => typeof s.lat === "number" && typeof s.lng === "number").length,
    [activeDaySlots]
  );

  const handleToggleDeepPoi = (poi: CityPoiGuideItem) => {
    const existing = poiAssignedDayMap.get(poi.id);
    if (existing) {
      removeCustomScheduleSlotByPoiId(poi.id);
      return;
    }
    const slotCat = poiCategoryToSlotCategory(poi.category);
    const defaultTime =
      poi.category === "food"
        ? "饭点"
        : activeDay.isConferenceDay
          ? "17:30"
          : "10:00";
    addCustomScheduleSlot(
      {
        dayKey: activeDay.dayKey,
        timeLabel: defaultTime,
        category: slotCat,
        poiId: poi.id,
        nameZh: poi.nameZh,
        textZh: `${poi.nameZh}（${poi.areaZh}）— ${poi.summaryZh}`,
        lat: poi.lat,
        lng: poi.lng,
        areaZh: poi.areaZh,
        durationMins: poi.durationMins,
        ticketZh: poi.ticketZh,
        transitZh: poi.transitZh,
      },
      `已加入 ${activeDay.titleLabel}：${poi.nameZh}`
    );
  };

  const handleAddDiscoveryPin = (pin: CityDiscoveryPin) => {
    if (poiAssignedDayMap.has(pin.id)) {
      removeCustomScheduleSlotByPoiId(pin.id);
      return;
    }
    addCustomScheduleSlot(
      {
        dayKey: activeDay.dayKey,
        timeLabel: pin.slotCategory === "food" ? "饭点" : activeDay.isConferenceDay ? "17:30" : "10:30",
        category: pin.slotCategory,
        poiId: pin.id,
        nameZh: pin.nameZh,
        textZh: `${pin.nameZh}（${pin.areaZh}）— ${pin.summaryZh}`,
        lat: pin.lat,
        lng: pin.lng,
        areaZh: pin.areaZh,
        durationMins: pin.durationMins,
        ticketZh: pin.ticketZh,
        transitZh: pin.transitZh,
      },
      `已从地图加入 ${activeDay.titleLabel}：${pin.nameZh}`
    );
  };

  const handleApplyCuratedRoute = (route: NonNullable<typeof deepGuide>["recommendedRoutesZh"][number]) => {
    if (!deepGuide) return;
    const byId = new Map(deepGuide.pois.map((p) => [p.id, p]));
    const batch: Array<Omit<CustomScheduleSlot, "id">> = [];
    route.poiIds.forEach((pid, idx) => {
      const poi = byId.get(pid);
      if (!poi) return;
      batch.push({
        dayKey: activeDay.dayKey,
        timeLabel: `第 ${idx + 1} 站`,
        category: poiCategoryToSlotCategory(poi.category),
        poiId: poi.id,
        nameZh: poi.nameZh,
        textZh: `${poi.nameZh}（${poi.areaZh}）— ${poi.summaryZh}`,
        lat: poi.lat,
        lng: poi.lng,
        areaZh: poi.areaZh,
        durationMins: poi.durationMins,
        ticketZh: poi.ticketZh,
        transitZh: poi.transitZh,
      });
    });
    addBatchScheduleSlots(batch, `已将「${route.titleZh}」加入 ${activeDay.titleLabel}`);
  };

  const handleOptimizeActiveDay = () => {
    const geoSlots = activeDaySlots.filter(
      (s): s is CustomScheduleSlot & { lat: number; lng: number } =>
        typeof s.lat === "number" && typeof s.lng === "number"
    );
    if (geoSlots.length < 2) return;
    const origin =
      activeDay.isConferenceDay || !selectedHotel.lat
        ? { lat: conf.venueLat, lng: conf.venueLng }
        : { lat: selectedHotel.lat, lng: selectedHotel.lng };
    const orderedGeo = optimizeStopsOrder(origin, geoSlots);
    const nonGeo = activeDaySlots.filter((s) => typeof s.lat !== "number" || typeof s.lng !== "number");
    reorderDayScheduleSlots(activeDay.dayKey, [...orderedGeo.map((s) => s.id), ...nonGeo.map((s) => s.id)]);
    showToast(`已按距${activeDay.isConferenceDay ? "主会场" : "酒店"}顺路位置重排 ${orderedGeo.length} 站`);
  };

  const handleMoveSlot = (slotId: string, dir: -1 | 1) => {
    const ids = activeDaySlots.map((s) => s.id);
    const idx = ids.indexOf(slotId);
    const nextIdx = idx + dir;
    if (idx < 0 || nextIdx < 0 || nextIdx >= ids.length) return;
    const copy = [...ids];
    const [moved] = copy.splice(idx, 1);
    copy.splice(nextIdx, 0, moved!);
    reorderDayScheduleSlots(activeDay.dayKey, copy);
  };

  const handleAddCustomSlot = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newText.trim()) return;
    addCustomScheduleSlot({
      dayKey: activeDay.dayKey,
      timeLabel: newTime.trim() || "自由时段",
      category: newCat,
      textZh: newText.trim(),
    });
    setNewText("");
    setAddModalOpen(false);
  };

  const showTaxTool =
    !isDomestic && !(conf.taxAndTip.salesTaxPct === 0 && conf.taxAndTip.dineInOptions.length <= 1);
  const cur = conf.taxAndTip.currency;
  const rateCny = fxRates.cnyPerUnit[cur] ?? fxRates.cnyPerUnit.USD;
  const totalLocal = preTax * (1 + conf.taxAndTip.salesTaxPct / 100 + tipPct / 100);
  const totalSelectedStops = normalizedSlots.filter((s) => typeof s.lat === "number").length;

  return (
    <div className="flex flex-col gap-6">
      {/* 1. Dynamic Multi-Day Header & Customizable Date Range Controls */}
      <section className="flex flex-col gap-4 rounded-2xl border border-line bg-surface px-5 py-4 shadow-[var(--sh-sm)]">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-[19px] font-bold tracking-tight text-ink">
                {conf.cityZh} 行程攻略与实景路线规划
              </h1>
              <span className="num rounded-full bg-brand-soft px-2.5 py-0.5 text-[11.5px] font-semibold text-brand">
                共 {days.length} 天 · 已选 {totalSelectedStops} 个游玩/美食点
              </span>
            </div>
            <p className="mt-1 text-[13px] text-ink-2">
              按你的实际往返天数自由增减行程（1–31 天），挑好景点和餐厅后自动调用真实街道地图连线导航。
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {showTaxTool ? (
              <Button variant="secondary" size="sm" onClick={() => setTaxModalOpen(true)}>
                <Calculator className="h-3.5 w-3.5" />
                <span>税费小费速算</span>
              </Button>
            ) : null}
            <Button size="sm" onClick={() => setAddModalOpen(true)}>
              <Plus className="h-3.5 w-3.5" />
              <span>新增日程</span>
            </Button>
          </div>
        </div>

        {/* Dynamic Date Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3.5">
          <div className="flex flex-wrap items-center gap-2 text-[12.5px]">
            <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
              <CalendarDays className="h-4 w-4 text-brand" />
              <span>行程日期</span>
            </span>
            <input
              type="date"
              aria-label="出发抵达日期"
              value={tripDateRange.startDate}
              onChange={(e) => {
                if (e.target.value) setTripDateRange(e.target.value, tripDateRange.endDate);
              }}
              className="num rounded-lg border border-line bg-subtle/50 px-2.5 py-1 text-[12.5px] font-medium text-ink"
            />
            <span className="text-ink-3">至</span>
            <input
              type="date"
              aria-label="返程离开日期"
              value={tripDateRange.endDate}
              onChange={(e) => {
                if (e.target.value) setTripDateRange(tripDateRange.startDate, e.target.value);
              }}
              className="num rounded-lg border border-line bg-subtle/50 px-2.5 py-1 text-[12.5px] font-medium text-ink"
            />
            <ConferenceDateRangePicker
              conference={conf}
              startDate={tripDateRange.startDate}
              endDate={tripDateRange.endDate}
              isCustom={hasCustomDateRange}
              variant="button"
              onChange={(start, end) => {
                setTripDateRange(start, end);
                showToast(`已更新行程起止日期：${start.slice(5)} – ${end.slice(5)}`);
              }}
              onReset={() => resetTripDateRange()}
            />
            <span className="hidden text-[12px] text-ink-3 sm:inline">
              （主会期 {conf.startDate.slice(5)} ~ {conf.endDate.slice(5)}）
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => adjustTripDays("prepend", 1, conf.recommendedCheckin, conf.recommendedCheckout)}
              className="hx-tactile inline-flex items-center gap-1 rounded-lg border border-line bg-surface px-2.5 py-1 text-[12px] font-medium text-ink-2 hover:border-brand/40 hover:text-brand"
            >
              <Plus className="h-3 w-3" />
              <span>提前 1 天</span>
            </button>
            <button
              type="button"
              onClick={() => adjustTripDays("append", 1, conf.recommendedCheckin, conf.recommendedCheckout)}
              className="hx-tactile inline-flex items-center gap-1 rounded-lg border border-line bg-surface px-2.5 py-1 text-[12px] font-medium text-ink-2 hover:border-brand/40 hover:text-brand"
            >
              <Plus className="h-3 w-3" />
              <span>会后顺游 +1 天</span>
            </button>
            {days.length > 2 ? (
              <button
                type="button"
                onClick={() => adjustTripDays("append", -1, conf.recommendedCheckin, conf.recommendedCheckout)}
                className="hx-tactile inline-flex items-center gap-1 rounded-lg border border-line bg-surface px-2 py-1 text-[12px] font-medium text-ink-3 hover:text-ink"
                title="减少末尾 1 天"
              >
                <Minus className="h-3 w-3" />
                <span>减 1 天</span>
              </button>
            ) : null}
            {hasCustomDateRange ? (
              <button
                type="button"
                onClick={() => resetTripDateRange()}
                className="hx-tactile inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[12px] font-medium text-ink-3 hover:bg-subtle hover:text-ink"
              >
                <RotateCcw className="h-3 w-3" />
                <span>恢复会期</span>
              </button>
            ) : null}
          </div>
        </div>

        {/* Responsive Multi-Day Selector Strip (wraps cleanly on desktop, horizontally scrollable on mobile) */}
        <div
          className="flex gap-2 overflow-x-auto pb-1 md:flex-wrap md:overflow-visible"
          role="tablist"
          aria-label="选择某一天安排行程"
        >
          {days.map((d) => {
            const selected = d.dayKey === activeDay.dayKey;
            const customCount = (slotsByDay.get(d.dayKey) ?? []).length;
            return (
              <button
                key={d.dayKey}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setActiveDayKey(d.dayKey)}
                className={cn(
                  "hx-tactile flex shrink-0 flex-col items-start gap-0.5 rounded-xl border px-3 py-2 text-left transition-colors",
                  selected
                    ? "border-brand bg-brand text-white shadow-[var(--sh-sm)]"
                    : "border-line bg-subtle/40 text-ink hover:border-brand/40 hover:bg-surface"
                )}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span className="num text-[12px] font-bold">
                    Day {d.dayIndex} · {d.shortDate}
                  </span>
                  {customCount > 0 ? (
                    <span
                      className={cn(
                        "num rounded-full px-1.5 py-0.2 text-[10.5px] font-bold",
                        selected ? "bg-white/20 text-white" : "bg-brand-soft text-brand"
                      )}
                    >
                      {customCount}
                    </span>
                  ) : null}
                </div>
                <span
                  className={cn(
                    "text-[11px]",
                    selected ? "text-white/85" : "text-ink-3"
                  )}
                >
                  {d.weekdayZh} · {d.roleTag}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 2. Split Workspace: Active Day Timeline (Left) + Real OSRM Interactive Map (Right) */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-12" aria-label="当日排期与城市路线图">
        {/* Left: Active Day Timeline */}
        <article className="flex flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-[var(--sh-sm)] lg:col-span-5">
          <div className="flex items-center justify-between gap-2 border-b border-line bg-subtle/40 px-4 py-3">
            <div>
              <h2 className="num text-[14.5px] font-bold text-ink">{activeDay.titleLabel}</h2>
              <div className="mt-0.5 text-[12px] text-ink-3">
                {activeDay.roleTag} · 已排 {activeDaySlots.length} 项自选点位
              </div>
            </div>
            <Button variant="secondary" size="sm" onClick={() => setAddModalOpen(true)}>
              <Plus className="h-3.5 w-3.5" />
              <span>加一项</span>
            </Button>
          </div>

          <div className="flex flex-1 flex-col divide-y divide-line p-2.5">
            {/* Contextual Base Suggestions */}
            {activeDay.baseSlots.map((slot) => {
              const key = `v2-plan-${slot.id}`;
              const done = Boolean(checkState[key]);
              const meta = CAT_META[slot.category];
              return (
                <div key={slot.id} className="py-1">
                  <ChecklistItem
                    checked={done}
                    onToggle={() => toggleCheck(key)}
                    title={
                      <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-semibold", meta.cls)}>
                        {slot.timeLabel} · {meta.label}
                      </span>
                    }
                    description={slot.textZh}
                    className="!px-2.5 !py-2"
                  />
                </div>
              );
            })}

            {/* User-Selected POIs & Custom Slots */}
            {activeDaySlots.length > 0 ? (
              activeDaySlots.map((slot, idx) => {
                const key = `v2-plan-${slot.id}`;
                const done = Boolean(checkState[key]);
                const meta = CAT_META[slot.category];
                const geoOrder =
                  typeof slot.lat === "number"
                    ? activeDaySlots
                        .slice(0, idx + 1)
                        .filter((x) => typeof x.lat === "number").length
                    : null;

                return (
                  <div key={slot.id} className="group relative py-1">
                    <ChecklistItem
                      checked={done}
                      onToggle={() => toggleCheck(key)}
                      title={
                        <span className="inline-flex flex-wrap items-center gap-1.5">
                          {geoOrder ? (
                            <span className="num inline-grid h-5 w-5 place-items-center rounded-full bg-brand text-[11px] font-bold text-white">
                              {geoOrder}
                            </span>
                          ) : null}
                          <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-semibold", meta.cls)}>
                            {slot.timeLabel} · {meta.label}
                          </span>
                          {slot.areaZh ? (
                            <span className="text-[11.5px] font-medium text-ink-3">{slot.areaZh}</span>
                          ) : null}
                        </span>
                      }
                      description={
                        <div className="flex flex-col gap-1 pr-14">
                          <span>{slot.textZh}</span>
                          {slot.ticketZh || slot.transitZh ? (
                            <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-[11.5px] text-ink-3">
                              {slot.ticketZh ? <span>门票：{slot.ticketZh}</span> : null}
                              {slot.transitZh ? <span>交通：{slot.transitZh}</span> : null}
                            </div>
                          ) : null}
                        </div>
                      }
                      className="!px-2.5 !py-2.5"
                    />
                    <div className="absolute top-2.5 right-2 flex items-center gap-0.5">
                      {activeDaySlots.length > 1 ? (
                        <>
                          <button
                            type="button"
                            disabled={idx === 0}
                            aria-label="上移一站"
                            onClick={() => handleMoveSlot(slot.id, -1)}
                            className="rounded-md p-1 text-ink-3 hover:bg-subtle hover:text-ink disabled:opacity-30"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === activeDaySlots.length - 1}
                            aria-label="下移一站"
                            onClick={() => handleMoveSlot(slot.id, 1)}
                            className="rounded-md p-1 text-ink-3 hover:bg-subtle hover:text-ink disabled:opacity-30"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                        </>
                      ) : null}
                      <button
                        type="button"
                        aria-label="移出该点位"
                        onClick={() => removeCustomScheduleSlot(slot.id)}
                        className="rounded-md p-1 text-ink-3 hover:bg-err-bg hover:text-err-ink"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="flex flex-col items-center justify-center gap-2 px-4 py-8 text-center">
                <MapPin className="h-6 w-6 text-ink-3" />
                <p className="text-[13px] font-medium text-ink-2">
                  {activeDay.titleLabel} 还没有加入景点或餐厅
                </p>
                <p className="text-[12px] text-ink-3">
                  直接在下方「核验城市攻略」点选喜欢的点位，或一键套用精选半日/全日动线。
                </p>
              </div>
            )}
          </div>
        </article>

        {/* Right: Interactive OSRM City Route Map */}
        <div className="lg:col-span-7">
          <CityPlanMap
            conference={conf}
            hotel={selectedHotel}
            originKind={activeDay.isConferenceDay ? "venue" : "hotel"}
            activeDayLabel={activeDay.titleLabel}
            stops={mapStops}
            discoveryPois={mapDiscoveryPois}
            routeMode={routeMode}
            onRouteModeChange={setRouteMode}
            scope={mapScope}
            onScopeChange={setMapScope}
            canOptimize={activeDayGeoCount >= 2}
            onOptimizeOrder={handleOptimizeActiveDay}
            onAddDiscoveryPoi={handleAddDiscoveryPin}
            onRemoveStop={removeCustomScheduleSlot}
          />
        </div>
      </section>

      {/* 3. Comprehensive Verified City Travel Guide & Selectable POI Explorer */}
      <section className="flex flex-col gap-4 rounded-2xl border border-line bg-surface p-5 shadow-[var(--sh-sm)]">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-[17px] font-bold tracking-tight text-ink">
                {deepGuide
                  ? `${deepGuide.cityZh} 深度核验攻略与可选点位库`
                  : `${conf.cityZh} 周边实景景点与餐厅攻略`}
              </h2>
              <span className="rounded-full bg-ok-bg px-2.5 py-0.5 text-[11px] font-semibold text-ok">
                {deepGuide
                  ? `2026 实查核验 · ${deepGuide.pois.length} 处精选点位`
                  : "OpenStreetMap 实时实景检索"}
              </span>
            </div>
            <p className="mt-1 text-[13px] text-ink-2">
              {deepGuide
                ? `点选下方核验景点或地道餐馆，直接加入「${activeDay.titleLabel}」并在上方地图自动沿真实街道连线导航。`
                : `点选下方任意景点或餐厅，将直接加入「${activeDay.titleLabel}」并在上方地图沿真实街道连线。`}
            </p>
          </div>
          <span className="rounded-xl bg-brand-soft px-3 py-1.5 text-[12px] font-semibold text-brand">
            当前加入目标：{activeDay.titleLabel}
          </span>
        </div>

        {/* City Essentials 3-Col Verified Strip (Deep Guide cities) */}
        {deepGuide ? (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <div className="rounded-xl border border-line bg-subtle/50 p-3.5 text-[12.5px] leading-relaxed text-ink-2">
              <div className="mb-1 flex items-center gap-1.5 font-bold text-ink">
                <TrainFront className="h-3.5 w-3.5 text-brand" />
                <span>市内公交卡与票价</span>
              </div>
              {deepGuide.transitPassSummaryZh}
            </div>
            <div className="rounded-xl border border-line bg-subtle/50 p-3.5 text-[12.5px] leading-relaxed text-ink-2">
              <div className="mb-1 flex items-center gap-1.5 font-bold text-ink">
                <Utensils className="h-3.5 w-3.5 text-warn" />
                <span>地道餐饮与消费</span>
              </div>
              {deepGuide.foodCultureZh}
            </div>
            <div className="rounded-xl border border-line bg-subtle/50 p-3.5 text-[12.5px] leading-relaxed text-ink-2">
              <div className="mb-1 flex items-center gap-1.5 font-bold text-ink">
                <ShieldAlert className="h-3.5 w-3.5 text-ok" />
                <span>实测避坑与安全提示</span>
              </div>
              {deepGuide.safetyAndEtiquetteZh}
            </div>
          </div>
        ) : null}

        {/* One-Click Curated Routes */}
        {deepGuide && deepGuide.recommendedRoutesZh.length > 0 ? (
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-1.5 text-[13px] font-bold text-ink">
              <Sparkles className="h-4 w-4 text-brand" />
              <span>一键套用经典顺路动线（自动加入 {activeDay.titleLabel} 并画路线）</span>
            </div>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {deepGuide.recommendedRoutesZh.map((route) => {
                const stopsPreview = route.poiIds
                  .map((id) => deepGuide.pois.find((p) => p.id === id)?.nameZh)
                  .filter(Boolean)
                  .join(" → ");
                return (
                  <div
                    key={route.id}
                    className="flex flex-col justify-between gap-2.5 rounded-xl border border-line bg-subtle/40 p-3.5 transition-colors hover:border-brand/40"
                  >
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <strong className="text-[13.5px] font-bold text-ink">{route.titleZh}</strong>
                        <span className="rounded-full bg-surface px-2 py-0.5 text-[11px] font-semibold text-ink-2 ring-1 ring-line">
                          {route.durationLabel}
                        </span>
                      </div>
                      <p className="mt-1.5 text-[12px] font-medium text-brand">{stopsPreview}</p>
                    </div>
                    <div className="flex justify-end">
                      <Button size="sm" variant="secondary" onClick={() => handleApplyCuratedRoute(route)}>
                        <Plus className="h-3.5 w-3.5" />
                        <span>一键加入 {activeDay.shortDate}</span>
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : null}

        {/* Category Filter Chips */}
        {deepGuide ? (
          <div className="flex flex-wrap items-center gap-1.5 pt-1" role="group" aria-label="景点攻略分类筛选">
            {POI_FILTERS.map((f) => {
              if (f.id === "osm" && osmDiscoveryItems.length === 0) return null;
              return (
                <button
                  key={f.id}
                  type="button"
                  className="hx-chip"
                  data-active={poiFilter === f.id}
                  onClick={() => setPoiFilter(f.id)}
                >
                  {f.label}
                </button>
              );
            })}
          </div>
        ) : null}

        {/* Selectable Deep Guide POI Cards */}
        {!showOsmGrid && filteredDeepPois.length > 0 ? (
          <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-3">
            {filteredDeepPois.map((poi) => {
              const assigned = poiAssignedDayMap.get(poi.id);
              const distKm = haversineKm(conf.venueLat, conf.venueLng, poi.lat, poi.lng);
              return (
                <article
                  key={poi.id}
                  className={cn(
                    "flex flex-col justify-between gap-3 rounded-xl border p-4 transition-colors",
                    assigned
                      ? "border-brand bg-brand-soft/35"
                      : "border-line bg-surface hover:border-brand/35"
                  )}
                >
                  <div className="flex flex-col gap-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <h3 className="text-[14.5px] font-bold text-ink">{poi.nameZh}</h3>
                          {poi.mustSee ? (
                            <span className="rounded-full bg-warn-bg px-1.5 py-0.5 text-[10.5px] font-semibold text-warn-ink">
                              必去
                            </span>
                          ) : null}
                        </div>
                        <div className="truncate text-[11.5px] text-ink-3">{poi.nameLocal}</div>
                      </div>
                      <span
                        className={cn(
                          "shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold",
                          poi.category === "food"
                            ? "bg-warn-bg text-warn-ink"
                            : "bg-subtle text-ink-2"
                        )}
                      >
                        {POI_CAT_LABEL[poi.category]}
                      </span>
                    </div>

                    <div className="num flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11.5px] text-ink-3">
                      <span>{poi.areaZh}</span>
                      <span>·</span>
                      <span>距会场 {distKm < 1 ? `${Math.round(distKm * 1000)}m` : `${distKm.toFixed(1)}km`}</span>
                      <span>·</span>
                      <span>{formatDurationZh(poi.durationMins)}</span>
                    </div>

                    <p className="text-[12.5px] leading-relaxed text-ink-2">{poi.summaryZh}</p>

                    <div className="flex flex-col gap-1 rounded-lg bg-subtle/50 px-2.5 py-2 text-[11.5px] text-ink-2">
                      <div className="flex items-start gap-1.5">
                        <Ticket className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand" />
                        <span>
                          <strong className="text-ink">门票：</strong>
                          {poi.ticketZh}
                        </span>
                      </div>
                      <div className="flex items-start gap-1.5">
                        <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ink-3" />
                        <span>
                          <strong className="text-ink">时间：</strong>
                          {poi.hoursZh}
                        </span>
                      </div>
                      <div className="flex items-start gap-1.5">
                        <TrainFront className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ok" />
                        <span>
                          <strong className="text-ink">交通：</strong>
                          {poi.transitZh}
                        </span>
                      </div>
                    </div>

                    <p className="text-[11.5px] leading-relaxed text-ink-3">
                      <strong className="text-ink-2">实操提示：</strong>
                      {poi.tipZh}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleToggleDeepPoi(poi)}
                    className={cn(
                      "hx-tactile flex w-full items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-[12.5px] font-semibold transition-colors",
                      assigned
                        ? "border border-brand/30 bg-surface text-brand hover:bg-err-bg hover:text-err-ink hover:border-err-border"
                        : "bg-brand text-white hover:bg-brand-hover"
                    )}
                  >
                    {assigned ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        <span>已加入 Day {assigned.dayIndex}（点击移出）</span>
                      </>
                    ) : (
                      <>
                        <Plus className="h-3.5 w-3.5" />
                        <span>加入 Day {activeDay.dayIndex}（{activeDay.shortDate}）</span>
                      </>
                    )}
                  </button>
                </article>
              );
            })}
          </div>
        ) : null}

        {/* Live OSM Real POIs (for all 900+ other cities OR when user selects the OSM filter tab) */}
        {showOsmGrid ? (
          osmDiscoveryItems.length > 0 ? (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
              {osmDiscoveryItems.map((pin) => {
                const assigned = poiAssignedDayMap.get(pin.id);
                return (
                  <article
                    key={pin.id}
                    className={cn(
                      "flex flex-col justify-between gap-3 rounded-xl border p-4",
                      assigned ? "border-brand bg-brand-soft/35" : "border-line bg-surface"
                    )}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-[14px] font-bold text-ink">{pin.nameZh}</h3>
                        <span className="shrink-0 rounded-full bg-subtle px-2 py-0.5 text-[11px] font-semibold text-ink-2">
                          {pin.categoryLabelZh}
                        </span>
                      </div>
                      <div className="mt-1 text-[12px] text-ink-3">{pin.areaZh}</div>
                      <p className="mt-2 text-[12.5px] text-ink-2">{pin.summaryZh}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleAddDiscoveryPin(pin)}
                      className={cn(
                        "hx-tactile flex w-full items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-[12.5px] font-semibold",
                        assigned
                          ? "border border-brand/30 bg-surface text-brand"
                          : "bg-brand text-white hover:bg-brand-hover"
                      )}
                    >
                      {assigned ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          <span>已加入 Day {assigned.dayIndex}（点击移出）</span>
                        </>
                      ) : (
                        <>
                          <Plus className="h-3.5 w-3.5" />
                          <span>加入 Day {activeDay.dayIndex}（{activeDay.shortDate}）</span>
                        </>
                      )}
                    </button>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="rounded-xl border border-line bg-subtle/40 p-4 text-[13px] text-ink-2">
              <div>
                <strong className="text-ink">当地饮食参考：</strong>
                {fallbackCityGuide.localFoodsZh.join(" · ")}
              </div>
              <div className="mt-1.5">
                <strong className="text-ink">会后顺游参考：</strong>
                {fallbackCityGuide.halfDayTripsZh.join(" · ")}
              </div>
              <div className="mt-1.5 text-[12px] text-ink-3">
                消费参考：{fallbackCityGuide.livingCostSummaryZh}
              </div>
            </div>
          )
        ) : null}
      </section>

      {/* 4. Local Weather, Transit & Safety Reference Strip */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <section className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-5 shadow-[var(--sh-sm)]">
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-[15px] font-bold text-ink">
              <Thermometer className="h-4 w-4 text-brand" />
              <span>实时天气与会期气候</span>
            </h2>
            <span className="num rounded-full bg-subtle px-2.5 py-0.5 text-[11.5px] font-semibold text-ink-2">
              {destinationIntel?.historicalClimate
                ? `会期实测 ${destinationIntel.historicalClimate.avgLowC}°C ~ ${destinationIntel.historicalClimate.avgHighC}°C`
                : `${conf.climate.avgLowC}°C ~ ${conf.climate.avgHighC}°C`}
            </span>
          </div>
          <div className="flex flex-col gap-2 text-[13px] leading-relaxed text-ink-2">
            {destinationIntel?.weatherNow ? (
              <div className="num flex flex-col gap-1.5 rounded-xl bg-subtle/60 px-3 py-2.5 text-[12.5px]">
                <div>
                  <strong className="text-ink">
                    {conf.cityZh}此刻实时：{destinationIntel.weatherNow.temperatureC}°C ·{" "}
                    {destinationIntel.weatherNow.weatherLabelZh}
                  </strong>
                  <span className="ml-1.5 text-ink-3">
                    （体感 {destinationIntel.weatherNow.apparentTemperatureC}°C · 风速{" "}
                    {destinationIntel.weatherNow.windSpeedKmh} km/h）
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-ink-2">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5 text-brand" />
                    <span>
                      当地 {destinationIntel.weatherNow.localTimeLabel} ·{" "}
                      <strong className="text-ink">{destinationIntel.weatherNow.beijingOffsetLabelZh}</strong>
                    </span>
                  </span>
                  {destinationIntel.airQuality ? (
                    <span className="inline-flex items-center gap-1">
                      <Wind className="h-3.5 w-3.5 text-ok" />
                      <span>
                        AQI {destinationIntel.airQuality.usAqi}（{destinationIntel.airQuality.labelZh} · PM2.5{" "}
                        {destinationIntel.airQuality.pm25}）
                      </span>
                    </span>
                  ) : null}
                </div>
              </div>
            ) : null}
            {destinationIntel?.historicalClimate ? (
              <div className="text-[12.5px]">
                <strong className="text-ink">
                  {destinationIntel.historicalClimate.windowLabel}实测：
                </strong>
                均温 {destinationIntel.historicalClimate.avgLowC}°C ~{" "}
                {destinationIntel.historicalClimate.avgHighC}°C
                {destinationIntel.historicalClimate.snowDays > 0
                  ? ` · 降雪 ${destinationIntel.historicalClimate.snowDays} 天`
                  : destinationIntel.historicalClimate.rainDays > 0
                    ? ` · 降雨 ${destinationIntel.historicalClimate.rainDays} 天`
                    : " · 整体干爽少雨"}
              </div>
            ) : null}
            <div>
              <strong className="text-ink">穿搭：</strong>
              {conf.climate.dressCodeZh}
            </div>
            <div>
              <strong className="text-ink">机场线：</strong>
              {conf.localTransit.expressName}（{conf.localTransit.currency} {conf.localTransit.fareLocal} ·{" "}
              {conf.localTransit.perkZh}）
            </div>
          </div>
        </section>

        <section className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-5 shadow-[var(--sh-sm)]">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-[15px] font-bold text-ink">
              <Utensils className="h-4 w-4 text-brand" />
              <span>会场步行圈速查与约搭子</span>
            </h2>
            <Link
              href={`/c/${conf.id}/mates`}
              className="text-[12.5px] font-semibold text-brand no-underline hover:underline"
            >
              找搭子与互助 →
            </Link>
          </div>
          <div className="flex flex-col gap-2 text-[13px] leading-relaxed text-ink-2">
            {destinationIntel && destinationIntel.nearbyRestaurants.length > 0 ? (
              <div>
                <strong className="text-ink">会场步行圈餐厅（OSM）：</strong>
                {destinationIntel.nearbyRestaurants
                  .slice(0, 4)
                  .map((r) => `${r.name}（${r.detailZh}·${r.walkMinutes}min）`)
                  .join(" · ")}
              </div>
            ) : (
              <div>
                <strong className="text-ink">美食关键词：</strong>
                {fallbackCityGuide.localFoodsZh.join(" · ")}
              </div>
            )}
            <div>
              <strong className="text-ink">生活消费：</strong>
              {fallbackCityGuide.livingCostSummaryZh}
            </div>
            <div className="text-[12px] text-ink-3">
              想找人拼车去机场、约饭逛景点，或需要代贴 Poster / 顺手互助？前往「搭子与互助」频道。
            </div>
          </div>
        </section>

        <section className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-5 shadow-[var(--sh-sm)]">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-[15px] font-bold text-ink">
              <PhoneCall className="h-4 w-4 text-brand" />
              <span>插头制式、安全与领保应急</span>
            </h2>
            <span className="rounded-full bg-brand-soft px-2.5 py-0.5 text-[11px] font-semibold text-brand">
              核验备存
            </span>
          </div>
          <div className="num flex flex-col gap-1.5 text-[13px] text-ink-2">
            <div className="flex items-start gap-1.5 rounded-xl bg-subtle/60 px-3 py-2 text-[12.5px]">
              <Plug className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand" />
              <div className="leading-relaxed">
                <strong className="text-ink">电源与通信：</strong>
                {travelMeta.plugTypeZh} · {travelMeta.voltageZh}
                {travelMeta.dialingCode ? ` · 区号 ${travelMeta.dialingCode}` : ""} ·{" "}
                {travelMeta.drivingSideZh}
              </div>
            </div>
            <div>
              <strong className="text-ink">刷卡习惯：</strong>
              {travelMeta.paymentCultureZh}
            </div>
            <div>
              <strong className="text-ink">当地报警 / 急救：</strong>
              {conf.emergency.police || travelMeta.emergencyPolice}
              {travelMeta.emergencyMedical && travelMeta.emergencyMedical !== conf.emergency.police
                ? ` / 急救 ${travelMeta.emergencyMedical}`
                : ""}
            </div>
            <div>
              <strong className="text-ink">{conf.emergency.consulateName}：</strong>
              {conf.emergency.consulatePhone}
            </div>
            <div>
              <strong className="text-ink">全球领保：</strong>
              {conf.emergency.mfaHotline}
            </div>
            <p className="mt-0.5 text-[12px] text-ink-3">{conf.emergency.safetyNoteZh}</p>
          </div>
        </section>
      </div>

      {/* Collapsible Customs Q&A (Overseas only) */}
      {!isDomestic && conf.customsQa.length > 0 ? (
        <section className="rounded-2xl border border-line bg-surface px-5 py-4 shadow-[var(--sh-sm)]">
          <button
            type="button"
            aria-expanded={customsOpen}
            onClick={() => setCustomsOpen((v) => !v)}
            className="flex w-full items-center justify-between gap-2 text-left"
          >
            <div className="flex items-center gap-2.5">
              <Compass className="h-4 w-4 text-brand" />
              <div>
                <div className="text-[14.5px] font-bold text-ink">海关入境高频英文问答速查</div>
                <div className="text-[12px] text-ink-3">落地排队过关看一眼，简短准确回答即可</div>
              </div>
            </div>
            <ChevronDown
              className={cn("h-4 w-4 text-ink-3 transition-transform", customsOpen && "rotate-180")}
            />
          </button>

          <Collapsible open={customsOpen}>
            <div className="mt-4 grid grid-cols-1 gap-3 border-t border-line pt-4 md:grid-cols-2">
              {conf.customsQa.map((qa) => (
                <div
                  key={qa.questionEn}
                  className="rounded-xl border border-line bg-subtle/50 p-3.5 text-[13px]"
                >
                  <div className="font-semibold text-ink">Q: {qa.questionEn}</div>
                  <div className="mt-1 font-medium text-brand">A: {qa.answerEn}</div>
                  <div className="mt-1 text-[12px] text-ink-3">提示：{qa.tipZh}</div>
                </div>
              ))}
            </div>
          </Collapsible>
        </section>
      ) : null}

      {/* Add Custom Slot Modal */}
      <AdaptiveModal
        open={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        title={`新增日程至 ${activeDay.titleLabel}`}
        subtitle="自定义日程会保存在本机并支持登录后云同步。"
        maxWidth={440}
      >
        <form onSubmit={handleAddCustomSlot} className="flex flex-col gap-3.5">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="add-day" className="field-label">
                归属日期
              </label>
              <select
                id="add-day"
                className="field"
                value={activeDay.dayKey}
                onChange={(e) => setActiveDayKey(e.target.value)}
              >
                {days.map((d) => (
                  <option key={d.dayKey} value={d.dayKey}>
                    {d.titleLabel}（{d.roleTag}）
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="add-time" className="field-label">
                时间点
              </label>
              <input
                id="add-time"
                className="field"
                placeholder="如 18:30"
                value={newTime}
                onChange={(e) => setNewTime(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label htmlFor="add-cat" className="field-label">
              分类标签
            </label>
            <select
              id="add-cat"
              className="field"
              value={newCat}
              onChange={(e) => setNewCat(e.target.value as CustomScheduleSlot["category"])}
            >
              <option value="conference">会场 / 听报告 / Oral</option>
              <option value="sightseeing">城市游玩</option>
              <option value="food">当地美食</option>
              <option value="mates">搭子约饭 / 集合</option>
              <option value="transit">交通接驳</option>
            </select>
          </div>

          <div>
            <label htmlFor="add-text" className="field-label">
              日程内容
            </label>
            <textarea
              id="add-text"
              className="field"
              rows={3}
              required
              placeholder="例如：15:00 Poster Session B 讲海报，18:30 与同校同学吃晚饭…"
              value={newText}
              onChange={(e) => setNewText(e.target.value)}
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setAddModalOpen(false)}>
              取消
            </Button>
            <Button type="submit">添加到日程表</Button>
          </div>
        </form>
      </AdaptiveModal>

      {/* Tax & Tip Calculator Modal */}
      <AdaptiveModal
        open={taxModalOpen}
        onClose={() => setTaxModalOpen(false)}
        title={`${conf.cityZh} 堂食税费与小费速算`}
        subtitle={conf.taxAndTip.tipBasisZh}
        maxWidth={400}
      >
        <div className="flex flex-col gap-4">
          <div>
            <label htmlFor="tax-pre" className="field-label">
              菜单税前金额（{cur}）
            </label>
            <input
              id="tax-pre"
              type="number"
              min={0}
              className="field num"
              value={preTax}
              onChange={(e) => setPreTax(Math.max(0, Number(e.target.value) || 0))}
            />
          </div>
          <div className="flex flex-wrap gap-2">
            {conf.taxAndTip.dineInOptions.map((p) => (
              <button
                key={p}
                type="button"
                className="hx-chip"
                data-active={tipPct === p}
                onClick={() => setTipPct(p)}
              >
                小费 {p}%
              </button>
            ))}
          </div>
          <div className="num flex items-baseline justify-between rounded-xl border border-line bg-subtle/60 px-4 py-3.5">
            <span className="text-[13px] text-ink-2">实付合计（含 {conf.taxAndTip.salesTaxPct}% 税）</span>
            <strong className="text-[19px] font-bold text-brand">
              {cur} {totalLocal.toFixed(2)}（≈ ¥{Math.round(totalLocal * rateCny)}）
            </strong>
          </div>
        </div>
      </AdaptiveModal>
    </div>
  );
}
