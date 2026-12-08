"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  ArrowDownUp,
  Car,
  Expand,
  ExternalLink,
  Footprints,
  Minimize2,
  Navigation,
  Route,
} from "lucide-react";
import type { ConferencePlaybook, HotelOption } from "@anchorpass/playbooks";
import type { CityRoutePayload } from "@anchorpass/server/types";
import { TRANSITION } from "@anchorpass/ui";
import { wgs84ToGcj02 } from "@/components/HybridRouteMap";
import { InlineSpinner, SlidingTabs, type SlidingTabItem } from "@/components/MotionPrimitives";
import { api } from "@/lib/api-client";
import { useTheme } from "@/lib/theme-store";
import { cn } from "@/lib/cn";

export interface CityMapStop {
  id: string;
  orderNum: number;
  nameZh: string;
  lat: number;
  lng: number;
  category: "conference" | "transit" | "food" | "sightseeing" | "mates";
  areaZh?: string;
  timeLabel?: string;
  dayLabel?: string;
  ticketZh?: string;
  transitZh?: string;
}

export interface CityDiscoveryPin {
  id: string;
  nameZh: string;
  nameEn?: string;
  categoryLabelZh: string;
  slotCategory: "food" | "sightseeing";
  areaZh: string;
  lat: number;
  lng: number;
  summaryZh: string;
  durationMins?: number;
  ticketZh?: string;
  transitZh?: string;
}

interface CityPlanMapProps {
  conference: ConferencePlaybook;
  hotel: HotelOption;
  originKind: "venue" | "hotel";
  activeDayLabel: string;
  stops: CityMapStop[];
  discoveryPois: CityDiscoveryPin[];
  routeMode: "foot" | "driving";
  onRouteModeChange: (m: "foot" | "driving") => void;
  scope: "day" | "all";
  onScopeChange: (s: "day" | "all") => void;
  canOptimize: boolean;
  onOptimizeOrder: () => void;
  onAddDiscoveryPoi: (poi: CityDiscoveryPin) => void;
  onRemoveStop: (slotId: string) => void;
}

function escapeHtml(v: string): string {
  return v
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function shortPinTitle(text: string): string {
  const clean = text.replace(/（.*?）|\(.*?\)/g, "").trim();
  return clean.length > 9 ? `${clean.slice(0, 9)}…` : clean;
}

const MODE_TABS: ReadonlyArray<SlidingTabItem<"foot" | "driving">> = [
  { id: "foot", label: "步行路线" },
  { id: "driving", label: "乘车/轨交" },
];

const SCOPE_TABS: ReadonlyArray<SlidingTabItem<"day" | "all">> = [
  { id: "day", label: "仅看当天" },
  { id: "all", label: "全行程总览" },
];

export function CityPlanMap({
  conference,
  hotel,
  originKind,
  activeDayLabel,
  stops,
  discoveryPois,
  routeMode,
  onRouteModeChange,
  scope,
  onScopeChange,
  canOptimize,
  onOptimizeOrder,
  onAddDiscoveryPoi,
  onRemoveStop,
}: CityPlanMapProps) {
  const reduced = useReducedMotion();
  const { resolvedTheme } = useTheme();
  const mapDivRef = useRef<HTMLDivElement | null>(null);
  const leafletRef = useRef<{
    L: typeof import("leaflet");
    map: import("leaflet").Map;
    group: import("leaflet").LayerGroup;
    tileLayers: import("leaflet").TileLayer[];
  } | null>(null);
  const hasFittedRef = useRef(false);

  const onAddDiscoveryRef = useRef(onAddDiscoveryPoi);
  onAddDiscoveryRef.current = onAddDiscoveryPoi;
  const onRemoveStopRef = useRef(onRemoveStop);
  onRemoveStopRef.current = onRemoveStop;

  const [mapReadyTick, setMapReadyTick] = useState(0);
  const [tilesLoading, setTilesLoading] = useState(true);
  const [routeData, setRouteData] = useState<CityRoutePayload | null>(null);
  const [routeLoading, setRouteLoading] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);

  useEffect(() => {
    if (!fullscreen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setFullscreen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [fullscreen]);

  useEffect(() => {
    const t = window.setTimeout(() => {
      leafletRef.current?.map.invalidateSize({ animate: false });
    }, 80);
    return () => window.clearTimeout(t);
  }, [fullscreen]);

  const isDomesticCn = conference.countryCode === "CN";
  const useAmapTiles = isDomesticCn;
  const useDarkNativeTiles = !useAmapTiles && resolvedTheme === "dark";

  const originPoint = useMemo(() => {
    if (originKind === "hotel" && hotel.lat && hotel.lng) {
      return {
        labelZh: `所选酒店 · ${hotel.name}`,
        lat: hotel.lat,
        lng: hotel.lng,
      };
    }
    return {
      labelZh: `主会场 · ${conference.shortName}`,
      lat: conference.venueLat,
      lng: conference.venueLng,
    };
  }, [conference.shortName, conference.venueLat, conference.venueLng, hotel.lat, hotel.lng, hotel.name, originKind]);

  // Waypoints sent to OSRM: [origin, ...stops]
  const routePoints = useMemo(() => {
    if (stops.length === 0) return [];
    return [
      { lat: originPoint.lat, lng: originPoint.lng },
      ...stops.slice(0, 15).map((s) => ({ lat: s.lat, lng: s.lng })),
    ];
  }, [originPoint.lat, originPoint.lng, stops]);

  const routeKey = useMemo(
    () =>
      `${routeMode}:${routePoints.map((p) => `${p.lat.toFixed(4)},${p.lng.toFixed(4)}`).join("|")}`,
    [routeMode, routePoints]
  );

  // Fetch real OSRM street/footpath polyline whenever waypoints or mode change
  useEffect(() => {
    if (routePoints.length < 2) {
      setRouteData(null);
      setRouteLoading(false);
      return;
    }
    let cancelled = false;
    setRouteLoading(true);
    api["destination-intel"].route
      .$post({
        json: {
          points: routePoints,
          mode: routeMode,
        },
      })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (!cancelled && json?.ok && json.route) {
          setRouteData(json.route);
        }
      })
      .catch(() => {
        if (!cancelled) setRouteData(null);
      })
      .finally(() => {
        if (!cancelled) setRouteLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [routeKey, routeMode, routePoints]);

  // 1. Initialize Leaflet map
  useEffect(() => {
    if (!mapDivRef.current) return;
    let cancelled = false;

    import("leaflet").then((L) => {
      if (cancelled || !mapDivRef.current || leafletRef.current) return;
      const center: [number, number] = useAmapTiles
        ? wgs84ToGcj02(conference.venueLat, conference.venueLng)
        : [conference.venueLat, conference.venueLng];

      const map = L.map(mapDivRef.current, {
        center,
        zoom: 13,
        minZoom: 10,
        maxZoom: 18,
        zoomControl: false,
      });
      L.control.zoom({ position: "bottomright" }).addTo(map);
      const group = L.layerGroup().addTo(map);
      leafletRef.current = { L, map, group, tileLayers: [] };
      setMapReadyTick((t) => t + 1);
    });

    const el = mapDivRef.current;
    const ro = new ResizeObserver(() => {
      leafletRef.current?.map.invalidateSize({ animate: false });
    });
    ro.observe(el);

    return () => {
      cancelled = true;
      ro.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    return () => {
      if (leafletRef.current) {
        leafletRef.current.map.remove();
        leafletRef.current = null;
      }
    };
  }, []);

  // 2. Tile layer switching (Amap for CN, Esri Light/Dark Gray for overseas)
  useEffect(() => {
    if (!leafletRef.current) return;
    const { L, map, tileLayers } = leafletRef.current;
    tileLayers.forEach((tl) => map.removeLayer(tl));
    leafletRef.current.tileLayers = [];

    let cancelled = false;
    setTilesLoading(true);
    const nextLayers: import("leaflet").TileLayer[] = [];

    if (useAmapTiles) {
      nextLayers.push(
        L.tileLayer(
          "https://webrd0{s}.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=1&style=8&x={x}&y={y}&z={z}",
          { subdomains: ["1", "2", "3", "4"], maxZoom: 18, attribution: "&copy; 高德地图" }
        )
      );
    } else if (useDarkNativeTiles) {
      nextLayers.push(
        L.tileLayer(
          "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}",
          { maxNativeZoom: 16, maxZoom: 18, attribution: "&copy; Esri, OpenStreetMap" }
        ),
        L.tileLayer(
          "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}",
          { maxNativeZoom: 16, maxZoom: 16, opacity: 0.9 }
        )
      );
    } else {
      nextLayers.push(
        L.tileLayer(
          "https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}",
          { maxNativeZoom: 18, maxZoom: 18, attribution: "&copy; Esri, OpenStreetMap" }
        )
      );
    }

    const primary = nextLayers[0]!;
    primary.on("tileload", () => {
      if (!cancelled) setTilesLoading(false);
    });
    primary.on("load", () => {
      if (!cancelled) setTilesLoading(false);
    });

    nextLayers.forEach((tl) => tl.addTo(map));
    leafletRef.current.tileLayers = nextLayers;

    const watchdog = window.setTimeout(() => {
      if (!cancelled) setTilesLoading(false);
    }, 1500);

    return () => {
      cancelled = true;
      window.clearTimeout(watchdog);
    };
  }, [mapReadyTick, useAmapTiles, useDarkNativeTiles]);

  // 3. Delegated popup click handler for "+ 加入当天" & "移出行程" buttons inside Leaflet popups
  useEffect(() => {
    const container = mapDivRef.current;
    if (!container) return;

    const onClick = (ev: MouseEvent) => {
      const target = ev.target as HTMLElement | null;
      const addBtn = target?.closest<HTMLButtonElement>("[data-add-poi-id]");
      if (addBtn) {
        const poiId = addBtn.dataset.addPoiId;
        const found = discoveryPois.find((p) => p.id === poiId);
        if (found) {
          onAddDiscoveryRef.current(found);
          leafletRef.current?.map.closePopup();
        }
        return;
      }
      const removeBtn = target?.closest<HTMLButtonElement>("[data-remove-stop-id]");
      if (removeBtn) {
        const stopId = removeBtn.dataset.removeStopId;
        if (stopId) {
          onRemoveStopRef.current(stopId);
          leafletRef.current?.map.closePopup();
        }
      }
    };

    container.addEventListener("click", onClick);
    return () => container.removeEventListener("click", onClick);
  }, [discoveryPois]);

  // 4. Render markers + real OSRM polyline
  useEffect(() => {
    if (!leafletRef.current) return;
    const { L, map, group } = leafletRef.current;
    group.clearLayers();

    const project = (lat: number, lng: number): [number, number] =>
      useAmapTiles ? wgs84ToGcj02(lat, lng) : [lat, lng];

    const bounds: Array<[number, number]> = [];

    // Venue pin
    const venuePt = project(conference.venueLat, conference.venueLng);
    L.marker(venuePt, {
      icon: L.divIcon({
        className: "hx-div-icon",
        html: `<div class="hx-venue-pin">主会场 · ${escapeHtml(conference.shortName)}</div>`,
        iconSize: [0, 0],
      }),
      zIndexOffset: 500,
    })
      .bindPopup(
        `<div style="font-size:12.5px;line-height:1.5;max-width:220px;"><strong>${escapeHtml(conference.venueName)}</strong><div style="color:#6b7280;margin-top:2px;">${escapeHtml(conference.venueAddress)}</div></div>`
      )
      .addTo(group);
    bounds.push(venuePt);

    // Hotel pin (if distinct from venue)
    if (
      hotel.lat &&
      hotel.lng &&
      (Math.abs(hotel.lat - conference.venueLat) > 0.0005 ||
        Math.abs(hotel.lng - conference.venueLng) > 0.0005)
    ) {
      const hotelPt = project(hotel.lat, hotel.lng);
      L.marker(hotelPt, {
        icon: L.divIcon({
          className: "hx-div-icon",
          html: `<div class="hx-hotel-pin">住 · ${escapeHtml(shortPinTitle(hotel.name))}</div>`,
          iconSize: [0, 0],
        }),
        zIndexOffset: 420,
      })
        .bindPopup(
          `<div style="font-size:12.5px;line-height:1.5;"><strong>已选酒店：${escapeHtml(hotel.name)}</strong><div style="color:#6b7280;margin-top:2px;">步行至主会场约 ${hotel.walkMinutes} 分钟</div></div>`
        )
        .addTo(group);
      bounds.push(hotelPt);
    }

    // Real OSRM polyline (or clean dashed preview while loading)
    if (stops.length > 0) {
      const geomPts: Array<[number, number]> =
        routeData && routeData.geometry.length >= 2
          ? routeData.geometry.map(([lat, lng]) => project(lat, lng))
          : routePoints.map((p) => project(p.lat, p.lng));

      const strokeColor = routeMode === "foot" ? "#006ce4" : "#059669";
      L.polyline(geomPts, {
        color: "#ffffff",
        weight: 6.5,
        opacity: 0.9,
        lineJoin: "round",
      }).addTo(group);
      L.polyline(geomPts, {
        color: strokeColor,
        weight: 3.8,
        opacity: 0.96,
        dashArray: routeData?.liveRouting ? undefined : "7 6",
        lineJoin: "round",
      }).addTo(group);
    }

    // Selected itinerary numbered stops
    stops.forEach((stop) => {
      const pt = project(stop.lat, stop.lng);
      const html = `<div class="hx-stop-pin"><span class="hx-stop-pin-num">${stop.orderNum}</span><span>${escapeHtml(shortPinTitle(stop.nameZh))}</span></div>`;
      const popupHtml = `
        <div style="font-size:12.5px;line-height:1.5;max-width:230px;">
          <div style="font-weight:700;color:#111827;">第 ${stop.orderNum} 站 · ${escapeHtml(stop.nameZh)}</div>
          ${stop.dayLabel ? `<div style="color:#006ce4;font-size:11.5px;margin-top:2px;">${escapeHtml(stop.dayLabel)}${stop.timeLabel ? ` · ${escapeHtml(stop.timeLabel)}` : ""}</div>` : ""}
          ${stop.areaZh ? `<div style="color:#6b7280;font-size:11.5px;margin-top:2px;">片区：${escapeHtml(stop.areaZh)}</div>` : ""}
          ${stop.ticketZh ? `<div style="color:#4b5563;font-size:11.5px;margin-top:2px;">门票：${escapeHtml(stop.ticketZh)}</div>` : ""}
          ${stop.transitZh ? `<div style="color:#4b5563;font-size:11.5px;margin-top:2px;">交通：${escapeHtml(stop.transitZh)}</div>` : ""}
          <button type="button" data-remove-stop-id="${escapeHtml(stop.id)}" style="margin-top:8px;padding:4px 10px;border-radius:8px;border:1px solid #fecaca;background:#fef2f2;color:#b91c1c;font-size:11.5px;font-weight:600;cursor:pointer;">移出此站点</button>
        </div>
      `;
      L.marker(pt, {
        icon: L.divIcon({ className: "hx-div-icon", html, iconSize: [0, 0] }),
        zIndexOffset: 650 + stop.orderNum,
      })
        .bindPopup(popupHtml)
        .addTo(group);
      bounds.push(pt);
    });

    // Unselected discovery pins (clickable to add straight onto the active day!)
    discoveryPois.slice(0, 14).forEach((poi) => {
      const pt = project(poi.lat, poi.lng);
      const html = `<button type="button" class="hx-discovery-pin">+ ${escapeHtml(shortPinTitle(poi.nameZh))}</button>`;
      const popupHtml = `
        <div style="font-size:12.5px;line-height:1.5;max-width:235px;">
          <div style="font-weight:700;color:#111827;">${escapeHtml(poi.nameZh)}</div>
          <div style="color:#6b7280;font-size:11.5px;margin-top:1px;">${escapeHtml(poi.categoryLabelZh)} · ${escapeHtml(poi.areaZh)}</div>
          <div style="color:#374151;font-size:12px;margin-top:4px;">${escapeHtml(poi.summaryZh)}</div>
          ${poi.ticketZh ? `<div style="color:#4b5563;font-size:11.5px;margin-top:4px;">门票：${escapeHtml(poi.ticketZh)}</div>` : ""}
          <button type="button" data-add-poi-id="${escapeHtml(poi.id)}" style="margin-top:8px;width:100%;padding:6px 10px;border-radius:8px;border:0;background:#006ce4;color:#ffffff;font-size:12px;font-weight:600;cursor:pointer;">加入 ${escapeHtml(activeDayLabel)}</button>
        </div>
      `;
      L.marker(pt, {
        icon: L.divIcon({ className: "hx-div-icon", html, iconSize: [0, 0] }),
        zIndexOffset: 240,
      })
        .bindPopup(popupHtml)
        .addTo(group);

      if (stops.length === 0) {
        bounds.push(pt);
      }
    });

    // Fit bounds smoothly
    const raf = window.requestAnimationFrame(() => {
      map.stop();
      map.invalidateSize({ animate: false });
      const animateMove = hasFittedRef.current && !reduced;
      hasFittedRef.current = true;
      if (bounds.length >= 2) {
        map.fitBounds(bounds, { padding: [38, 38], maxZoom: 15, animate: animateMove, duration: 0.35 });
      } else {
        map.setView(venuePt, 14, { animate: animateMove, duration: 0.35 });
      }
    });

    return () => window.cancelAnimationFrame(raf);
  }, [
    activeDayLabel,
    conference.shortName,
    conference.venueAddress,
    conference.venueLat,
    conference.venueLng,
    conference.venueName,
    discoveryPois,
    hotel.lat,
    hotel.lng,
    hotel.name,
    hotel.walkMinutes,
    mapReadyTick,
    reduced,
    routeData,
    routeMode,
    routePoints,
    stops,
    useAmapTiles,
  ]);

  // External turn-by-turn navigation link (Google Maps overseas / Amap in China)
  const navUrl = useMemo(() => {
    if (stops.length === 0) return null;
    const dest = stops[stops.length - 1]!;
    if (isDomesticCn) {
      const [oLat, oLng] = wgs84ToGcj02(originPoint.lat, originPoint.lng);
      const [dLat, dLng] = wgs84ToGcj02(dest.lat, dest.lng);
      const mode = routeMode === "foot" ? "walk" : "car";
      return `https://uri.amap.com/navigation?from=${oLng.toFixed(5)},${oLat.toFixed(5)},${encodeURIComponent(originPoint.labelZh)}&to=${dLng.toFixed(5)},${dLat.toFixed(5)},${encodeURIComponent(dest.nameZh)}&mode=${mode}&callnative=0`;
    }
    const waypoints = stops
      .slice(0, -1)
      .slice(0, 8)
      .map((s) => `${s.lat.toFixed(5)},${s.lng.toFixed(5)}`)
      .join("|");
    const params = new URLSearchParams({
      api: "1",
      origin: `${originPoint.lat.toFixed(5)},${originPoint.lng.toFixed(5)}`,
      destination: `${dest.lat.toFixed(5)},${dest.lng.toFixed(5)}`,
      travelmode: routeMode === "foot" ? "walking" : "driving",
    });
    if (waypoints) params.set("waypoints", waypoints);
    return `https://www.google.com/maps/dir/?${params.toString()}`;
  }, [isDomesticCn, originPoint.labelZh, originPoint.lat, originPoint.lng, routeMode, stops]);

  return (
    <div
      className={cn(
        "flex flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-[var(--sh-sm)]",
        fullscreen && "hx-map-fs fixed inset-4 z-[200] shadow-[0_0_0_9999px_rgba(15,23,42,0.52),var(--sh-lg)]"
      )}
    >
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-surface px-4 py-3">
        <div className="flex min-w-0 items-center gap-2">
          <Route className="h-4 w-4 shrink-0 text-brand" />
          <span className="truncate text-[13.5px] font-bold text-ink">
            {scope === "day" ? `${activeDayLabel} 实景路线图` : `${conference.cityZh} 全行程点位总览`}
          </span>
          <span className="num hidden rounded-full bg-brand-soft px-2 py-0.5 text-[11px] font-semibold text-brand sm:inline-flex">
            {stops.length} 站已选
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <SlidingTabs
            items={MODE_TABS}
            value={routeMode}
            onChange={onRouteModeChange}
            layoutId="hx-city-route-mode"
            ariaLabel="城市路径方式切换"
            className="seg-group"
            buttonStyle={{ padding: "3px 9px", fontSize: 12 }}
          />
          <SlidingTabs
            items={SCOPE_TABS}
            value={scope}
            onChange={onScopeChange}
            layoutId="hx-city-route-scope"
            ariaLabel="查看范围切换"
            className="seg-group"
            buttonStyle={{ padding: "3px 9px", fontSize: 12 }}
          />
          <button
            type="button"
            onClick={() => setFullscreen((v) => !v)}
            className="hx-tactile inline-flex h-7 items-center gap-1 rounded-lg border border-line-strong bg-surface px-2.5 text-[12px] font-medium text-ink hover:bg-subtle"
            aria-label={fullscreen ? "退出全屏地图" : "全屏放大地图"}
          >
            {fullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Expand className="h-3.5 w-3.5" />}
            <span>{fullscreen ? "收起全屏" : "全屏地图"}</span>
          </button>
        </div>
      </div>

      {/* Interactive Leaflet Map Frame */}
      <div
        className={cn("hx-city-map-frame", fullscreen && "!h-auto flex-1 min-h-[420px]")}
        data-invert-dark={useAmapTiles ? "true" : "false"}
        aria-label={`${conference.cityZh}景点与实景路线规划地图`}
      >
        <div ref={mapDivRef} className="h-full w-full" />

        <AnimatePresence>
          {tilesLoading || routeLoading ? (
            <motion.div
              key="city-map-loading"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={TRANSITION.fade}
              className="pointer-events-none absolute top-3 left-3 z-[500]"
            >
              <div className="inline-flex items-center gap-2 rounded-full border border-line bg-surface/95 px-3 py-1 text-[11.5px] font-medium text-ink-2 shadow-[var(--sh-sm)] backdrop-blur-sm">
                <InlineSpinner size={12} />
                <span>{routeLoading ? "正在沿真实街道规划路线…" : "加载城市地图瓦片…"}</span>
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>

      {/* Route Metrics + One-Click Optimize + Turn-by-Turn Export */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-line bg-subtle/40 px-4 py-2.5 text-[12px]">
        {stops.length > 0 && routeData ? (
          <div className="num flex flex-wrap items-center gap-x-3 gap-y-1 text-ink-2">
            <span className="inline-flex items-center gap-1 font-semibold text-ink">
              {routeMode === "foot" ? (
                <Footprints className="h-3.5 w-3.5 text-brand" />
              ) : (
                <Car className="h-3.5 w-3.5 text-ok" />
              )}
              <span>
                全程 {routeData.totalDistanceKm.toFixed(1)} km · 约 {routeData.totalDurationMins} 分钟
              </span>
            </span>
            <span className="text-ink-3">
              起点：{originPoint.labelZh} · {routeData.sourceLabelZh}
            </span>
          </div>
        ) : (
          <div className="flex items-center gap-1.5 text-ink-3">
            <Navigation className="h-3.5 w-3.5 text-brand" />
            <span>在下方攻略挑景点/美食，或直接点地图白色标签加入当天，自动生成真实街道动线</span>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-1.5">
          {canOptimize && scope === "day" ? (
            <button
              type="button"
              onClick={onOptimizeOrder}
              className="hx-tactile inline-flex items-center gap-1 rounded-lg border border-line bg-surface px-2.5 py-1 text-[12px] font-semibold text-ink hover:border-brand/40 hover:text-brand"
            >
              <ArrowDownUp className="h-3.5 w-3.5 text-brand" />
              <span>按位置顺路重排</span>
            </button>
          ) : null}
          {navUrl ? (
            <a
              href={navUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hx-tactile inline-flex items-center gap-1 rounded-lg bg-brand px-2.5 py-1 text-[12px] font-semibold text-white no-underline hover:bg-brand-hover"
            >
              <span>{isDomesticCn ? "高德地图导航" : "Google Maps 导航"}</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          ) : null}
        </div>
      </div>
    </div>
  );
}
