"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Expand, Minimize2 } from "lucide-react";
import type { EvaluatedRoute } from "@anchorpass/domain";
import type { ConferencePlaybook, HotelOption } from "@anchorpass/playbooks";
import { TRANSITION } from "@anchorpass/ui";
import { InlineSpinner, SlidingTabs, type SlidingTabItem } from "@/components/MotionPrimitives";
import { useTheme } from "@/lib/theme-store";
import { cn } from "@/lib/cn";

export type HybridViewport = "global" | "domestic" | "local";

interface HybridRouteMapProps {
  conference: ConferencePlaybook;
  selectedRoute: EvaluatedRoute;
  outboundHemisphere: "pacific" | "atlantic";
  returnHemisphere: "pacific" | "atlantic";
  direction: "both" | "outbound" | "return";
  editingLeg: "outbound" | "return";
  viewport: HybridViewport;
  onViewportChange: (vp: HybridViewport) => void;
  hotels: HotelOption[];
  selectedHotelId: string;
  onSelectHotel: (hotelId: string) => void;
  splitRoom: boolean;
  roommatesCount?: number;
  hotelCapUsdApprox: number;
  fxUsdRate?: number;
}

// =====================================================================
// Exact WGS-84 -> GCJ-02 transform for AutoNavi/Amap domestic China tiles
// =====================================================================
const PI = Math.PI;
const EARTH_A = 6378245.0;
const EARTH_EE = 0.00669342162296594323;

function isInChinaMainland(lat: number, lng: number): boolean {
  return lng >= 72.004 && lng <= 137.8347 && lat >= 0.8293 && lat <= 55.8271;
}

function transformLat(x: number, y: number): number {
  let ret = -100.0 + 2.0 * x + 3.0 * y + 0.2 * y * y + 0.1 * x * y + 0.2 * Math.sqrt(Math.abs(x));
  ret += ((20.0 * Math.sin(6.0 * x * PI) + 20.0 * Math.sin(2.0 * x * PI)) * 2.0) / 3.0;
  ret += ((20.0 * Math.sin(y * PI) + 40.0 * Math.sin((y / 3.0) * PI)) * 2.0) / 3.0;
  ret += ((160.0 * Math.sin((y / 12.0) * PI) + 320 * Math.sin((y * PI) / 30.0)) * 2.0) / 3.0;
  return ret;
}

function transformLng(x: number, y: number): number {
  let ret = 300.0 + x + 2.0 * y + 0.1 * x * x + 0.1 * x * y + 0.1 * Math.sqrt(Math.abs(x));
  ret += ((20.0 * Math.sin(6.0 * x * PI) + 20.0 * Math.sin(2.0 * x * PI)) * 2.0) / 3.0;
  ret += ((20.0 * Math.sin(x * PI) + 40.0 * Math.sin((x / 3.0) * PI)) * 2.0) / 3.0;
  ret += ((150.0 * Math.sin((x / 12.0) * PI) + 300.0 * Math.sin((x / 30.0) * PI)) * 2.0) / 3.0;
  return ret;
}

export function wgs84ToGcj02(lat: number, lng: number): [number, number] {
  if (!isInChinaMainland(lat, lng)) return [lat, lng];
  let dLat = transformLat(lng - 105.0, lat - 35.0);
  let dLng = transformLng(lng - 105.0, lat - 35.0);
  const radLat = (lat / 180.0) * PI;
  let magic = Math.sin(radLat);
  magic = 1 - EARTH_EE * magic * magic;
  const sqrtMagic = Math.sqrt(magic);
  dLat = (dLat * 180.0) / (((EARTH_A * (1 - EARTH_EE)) / (magic * sqrtMagic)) * PI);
  dLng = (dLng * 180.0) / ((EARTH_A / sqrtMagic) * Math.cos(radLat) * PI);
  return [lat + dLat, lng + dLng];
}

function unwrapLng(lng: number, hemi: "pacific" | "atlantic"): number {
  return hemi === "pacific" && lng < 0 ? lng + 360 : lng;
}

function greatCirclePoints(
  p1: { lat: number; lng: number },
  p2: { lat: number; lng: number },
  hemi: "pacific" | "atlantic",
  steps = 40
): Array<[number, number]> {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const toDeg = (r: number) => (r * 180) / Math.PI;
  const lat1 = toRad(p1.lat);
  const lon1 = toRad(p1.lng);
  const lat2 = toRad(p2.lat);
  const lon2 = toRad(p2.lng);
  const x1 = Math.cos(lat1) * Math.cos(lon1);
  const y1 = Math.cos(lat1) * Math.sin(lon1);
  const z1 = Math.sin(lat1);
  const x2 = Math.cos(lat2) * Math.cos(lon2);
  const y2 = Math.cos(lat2) * Math.sin(lon2);
  const z2 = Math.sin(lat2);
  const dot = Math.max(-1, Math.min(1, x1 * x2 + y1 * y2 + z1 * z2));
  const omega = Math.acos(dot);

  const pts: Array<[number, number]> = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    if (omega < 0.0001) {
      pts.push([
        p1.lat + (p2.lat - p1.lat) * t,
        unwrapLng(p1.lng, hemi) + (unwrapLng(p2.lng, hemi) - unwrapLng(p1.lng, hemi)) * t,
      ]);
    } else {
      const sinO = Math.sin(omega);
      const a = Math.sin((1 - t) * omega) / sinO;
      const b = Math.sin(t * omega) / sinO;
      const x = a * x1 + b * x2;
      const y = a * y1 + b * y2;
      const z = a * z1 + b * z2;
      pts.push([toDeg(Math.atan2(z, Math.sqrt(x * x + y * y))), unwrapLng(toDeg(Math.atan2(y, x)), hemi)]);
    }
  }
  return pts;
}

const WORLD_POLYS: Array<Array<[number, number]>> = [
  [[54, 60], [68, 85], [71, 135], [62, 165], [52, 141], [40, 129], [36, 121], [23, 116], [20, 108], [10, 104], [14, 98], [22, 90], [8, 77], [23, 68], [26, 56], [36, 44], [42, 41], [46, 50]],
  [[36, -9], [43, -9], [48, -4], [55, 8], [60, 5], [70, 26], [66, 40], [55, 48], [44, 40], [41, 28], [38, 22], [37, 15], [41, 2], [36, -5]],
  [[31, 32], [30, 48], [25, 55], [13, 45], [12, 33], [31, 32]],
  [[68, -165], [70, -135], [62, -95], [58, -78], [49, -64], [44, -67], [35, -76], [25, -80], [29, -95], [19, -96], [18, -104], [32, -117], [48, -124], [59, -139]],
];

function readCssToken(name: string, fallback: string): string {
  if (typeof window === "undefined") return fallback;
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return v || fallback;
}

function escapeAttr(v: string): string {
  return v.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

const DOMESTIC_VP_ITEMS: ReadonlyArray<SlidingTabItem<HybridViewport>> = [
  { id: "domestic", label: "国内出发" },
  { id: "local", label: "会场步行圈" },
];

const GLOBAL_VP_ITEMS: ReadonlyArray<SlidingTabItem<HybridViewport>> = [
  { id: "global", label: "洲际航线" },
  { id: "domestic", label: "国内出发" },
  { id: "local", label: "会场步行圈" },
];

export function HybridRouteMap({
  conference,
  selectedRoute,
  outboundHemisphere,
  returnHemisphere,
  direction,
  editingLeg,
  viewport,
  onViewportChange,
  hotels,
  selectedHotelId,
  onSelectHotel,
  splitRoom,
  roommatesCount,
  hotelCapUsdApprox,
  fxUsdRate = 7.25,
}: HybridRouteMapProps) {
  const effectiveDivisor = Math.max(1, roommatesCount ?? (splitRoom ? 2 : 1));
  const reduced = useReducedMotion();
  const { resolvedTheme } = useTheme();
  const mapDivRef = useRef<HTMLDivElement | null>(null);
  const leafletRef = useRef<{
    L: typeof import("leaflet");
    map: import("leaflet").Map;
    group: import("leaflet").LayerGroup;
    tileLayers: import("leaflet").TileLayer[];
  } | null>(null);
  const hotelMarkersRef = useRef<Map<string, { marker: import("leaflet").Marker; hotel: HotelOption }>>(new Map());
  const currentBoundsRef = useRef<Array<[number, number]>>([]);
  const hasFittedOnceRef = useRef(false);
  const onSelectHotelRef = useRef(onSelectHotel);
  onSelectHotelRef.current = onSelectHotel;

  const bubbleStateRef = useRef({ selectedHotelId, effectiveDivisor, hotelCapUsdApprox, fxUsdRate });
  bubbleStateRef.current = { selectedHotelId, effectiveDivisor, hotelCapUsdApprox, fxUsdRate };

  const [useVector, setUseVector] = useState(false);
  const [tilesLoading, setTilesLoading] = useState(true);
  const [mapReadyTick, setMapReadyTick] = useState(0);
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
  const resolvedViewport: HybridViewport = isDomesticCn && viewport === "global" ? "domestic" : viewport;

  // Use AutoNavi/Amap keyless Chinese tiles for China domestic legs & China venues!
  const useAmapTiles = resolvedViewport === "domestic" || (resolvedViewport === "local" && isDomesticCn);
  const useDarkNativeTiles = !useAmapTiles && resolvedTheme === "dark";

  const outHemi: "pacific" | "atlantic" = resolvedViewport === "global" ? outboundHemisphere : "atlantic";
  const retHemi: "pacific" | "atlantic" = resolvedViewport === "global" ? returnHemisphere : "atlantic";
  const hemi: "pacific" | "atlantic" = direction === "return" ? retHemi : outHemi;

  const showOut = direction === "both" || direction === "outbound";
  const showRet = direction === "both" || direction === "return";

  const segments = useMemo(() => {
    if (resolvedViewport === "local") return [];
    const segs: Array<{ from: string; to: string; mode: string; label: string }> = [];
    if (showOut) {
      selectedRoute.outboundFeeder.segments.forEach((s) =>
        segs.push({ from: s.from, to: s.to, mode: s.mode, label: `去程接驳 ${s.title} · ¥${s.costOwCny}` })
      );
      for (let i = 0; i < selectedRoute.route.outboundPath.length - 1; i++) {
        const f = selectedRoute.route.outboundPath[i]!;
        const t = selectedRoute.route.outboundPath[i + 1]!;
        segs.push({ from: f, to: t, mode: "flight", label: `去程航班 ${f} → ${t}` });
      }
    }
    if (showRet) {
      for (let i = 0; i < selectedRoute.route.returnPath.length - 1; i++) {
        const f = selectedRoute.route.returnPath[i]!;
        const t = selectedRoute.route.returnPath[i + 1]!;
        segs.push({ from: f, to: t, mode: "flight_return", label: `返程航班 ${f} → ${t}` });
      }
      selectedRoute.returnFeeder.segments
        .slice()
        .reverse()
        .forEach((s) =>
          segs.push({
            from: s.to,
            to: s.from,
            mode: s.mode === "rail" ? "rail_return" : "transit",
            label: `返程接驳 ${s.to} → ${s.from}`,
          })
        );
    }
    return segs;
  }, [resolvedViewport, selectedRoute, showOut, showRet]);

  const nodeIds = useMemo(() => {
    const ids: string[] = [];
    segments.forEach((s) => {
      if (!ids.includes(s.from)) ids.push(s.from);
      if (!ids.includes(s.to)) ids.push(s.to);
    });
    return ids;
  }, [segments]);

  // 1. Initialize Leaflet instance
  useEffect(() => {
    if (useVector || !mapDivRef.current) return;
    let cancelled = false;
    setTilesLoading(true);

    import("leaflet").then((L) => {
      if (cancelled || !mapDivRef.current) return;
      if (leafletRef.current) return;

      const map = L.map(mapDivRef.current, {
        center: [conference.venueLat, conference.venueLng],
        zoom: 4,
        minZoom: 2,
        maxZoom: 18,
        zoomControl: false,
        worldCopyJump: false,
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

    const fallbackTimer = window.setTimeout(() => {
      if (!cancelled) setTilesLoading(false);
    }, 2800);

    return () => {
      cancelled = true;
      ro.disconnect();
      window.clearTimeout(fallbackTimer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [useVector]);

  // 2. Swap keyless tile provider dynamically (Amap CN vs Esri World Light/Dark Gray International — zero API key, zero watermark!)
  useEffect(() => {
    if (useVector || !leafletRef.current) return;
    const { L, map, tileLayers: prevTiles } = leafletRef.current;
    prevTiles.forEach((tl) => map.removeLayer(tl));
    leafletRef.current.tileLayers = [];

    let cancelled = false;
    setTilesLoading(true);
    const nextLayers: import("leaflet").TileLayer[] = [];

    if (useAmapTiles) {
      const amap = L.tileLayer(
        "https://webrd0{s}.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=1&style=8&x={x}&y={y}&z={z}",
        {
          subdomains: ["1", "2", "3", "4"],
          maxZoom: 18,
          attribution: "&copy; 高德地图",
        }
      );
      nextLayers.push(amap);
    } else if (useDarkNativeTiles) {
      const darkBase = L.tileLayer(
        "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}",
        { maxZoom: 16, attribution: "&copy; Esri, OpenStreetMap" }
      );
      const darkRef = L.tileLayer(
        "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}",
        { maxZoom: 16, opacity: 0.92 }
      );
      nextLayers.push(darkBase, darkRef);
    } else {
      const lightBase = L.tileLayer(
        "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}",
        { maxZoom: 16, attribution: "&copy; Esri, OpenStreetMap" }
      );
      const lightRef = L.tileLayer(
        "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}",
        { maxZoom: 16, opacity: 0.92 }
      );
      nextLayers.push(lightBase, lightRef);
    }

    const primary = nextLayers[0]!;
    let errs = 0;
    let loads = 0;
    primary.on("tileload", () => {
      loads++;
      if (loads === 1 && !cancelled) setTilesLoading(false);
    });
    primary.on("load", () => {
      if (!cancelled) setTilesLoading(false);
    });
    primary.on("tileerror", () => {
      errs++;
      if (errs >= 6 && loads === 0 && !cancelled) {
        setTilesLoading(false);
        setUseVector(true);
      }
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
  }, [mapReadyTick, useAmapTiles, useDarkNativeTiles, useVector]);

  useEffect(() => {
    if (!useVector) return;
    if (leafletRef.current) {
      leafletRef.current.map.remove();
      leafletRef.current = null;
      hotelMarkersRef.current.clear();
      hasFittedOnceRef.current = false;
    }
  }, [useVector]);

  useEffect(() => {
    return () => {
      if (leafletRef.current) {
        leafletRef.current.map.remove();
        leafletRef.current = null;
        hotelMarkersRef.current.clear();
      }
    };
  }, []);

  // 3. Draw routes or local walking circle with automatic GCJ-02 alignment on Amap tiles
  useEffect(() => {
    if (useVector || !leafletRef.current) return;
    const { L, group } = leafletRef.current;
    group.clearLayers();
    hotelMarkersRef.current.clear();

    const cBrand = readCssToken("--map-flight", "#0078f2");
    const cReturn = readCssToken("--map-return", "#ff8a4c");
    const cRail = readCssToken("--map-rail", "#00a870");
    const cVenue = readCssToken("--map-venue", "#ff4d4f");
    const cWhite = readCssToken("--p-white", "#ffffff");

    const projectCoord = (lat: number, lng: number, segHemi?: "pacific" | "atlantic"): [number, number] => {
      if (useAmapTiles) {
        return wgs84ToGcj02(lat, lng);
      }
      return [lat, segHemi ? unwrapLng(lng, segHemi) : lng];
    };

    if (resolvedViewport === "local") {
      const venuePt = projectCoord(conference.venueLat, conference.venueLng);
      L.circle(venuePt, {
        radius: 480,
        color: cBrand,
        weight: 1.5,
        dashArray: "6 5",
        fillColor: cBrand,
        fillOpacity: 0.08,
      }).addTo(group);

      const venueIcon = L.divIcon({
        className: "hx-div-icon",
        html: `<div class="hx-venue-pin">主会场 · ${escapeAttr(conference.shortName)}</div>`,
        iconSize: [0, 0],
      });
      L.marker(venuePt, { icon: venueIcon, zIndexOffset: 450 })
        .bindPopup(`<strong>${escapeAttr(conference.venueName)}</strong><br/>${escapeAttr(conference.venueAddress)}`)
        .addTo(group);

      const bounds: Array<[number, number]> = [venuePt];
      const placed: Array<[number, number]> = [venuePt];
      const fanOffsets: Array<[number, number]> = [
        [-0.0018, -0.0024],
        [-0.0022, 0.0028],
        [0.0021, -0.0026],
        [0.0022, 0.0028],
      ];
      const snap = bubbleStateRef.current;

      hotels.forEach((h, idx) => {
        let [lat, lng] = projectCoord(h.lat, h.lng);
        const tooClose = placed.some(
          ([pLat, pLng]) => Math.abs(pLat - lat) < 0.0022 && Math.abs(pLng - lng) < 0.0032
        );
        if (tooClose) {
          const [dLat, dLng] = fanOffsets[idx % fanOffsets.length]!;
          lat += dLat;
          lng += dLng;
        }
        placed.push([lat, lng]);

        const effUsd = h.avgNightlyUsd / snap.effectiveDivisor;
        const effCny = Math.round(effUsd * snap.fxUsdRate);
        const over = effUsd > snap.hotelCapUsdApprox;
        const active = h.id === snap.selectedHotelId;
        const statusLabel = over ? "超标" : "合规";
        const priceLabel = `¥${effCny}`;
        const html = `<button type="button" class="hx-price-bubble" data-hotel-id="${escapeAttr(h.id)}" data-active="${active}" data-over="${over}" aria-label="${escapeAttr(h.name)} ${priceLabel}每晚 ${statusLabel}"><span class="hx-pb-price">${priceLabel}</span><span class="hx-price-bubble-tag">${statusLabel}</span></button>`;

        const icon = L.divIcon({ className: "hx-div-icon", html, iconSize: [0, 0] });
        const marker = L.marker([lat, lng], { icon, zIndexOffset: active ? 700 : 300 }).addTo(group);
        marker.on("click", () => onSelectHotelRef.current(h.id));
        hotelMarkersRef.current.set(h.id, { marker, hotel: h });
        bounds.push([lat, lng]);
      });

      if (conference.localTransit.stopLat && conference.localTransit.stopLng) {
        const stopPt = projectCoord(conference.localTransit.stopLat, conference.localTransit.stopLng);
        L.circleMarker(stopPt, {
          radius: 5,
          color: cWhite,
          weight: 2,
          fillColor: cRail,
          fillOpacity: 1,
        })
          .bindTooltip(conference.localTransit.expressName, { direction: "bottom" })
          .addTo(group);
        bounds.push(stopPt);
      }

      currentBoundsRef.current = bounds;
      return;
    }

    // Global or Domestic route geometry
    const bounds: Array<[number, number]> = [];
    segments.forEach((seg) => {
      const p1 = conference.points[seg.from];
      const p2 = conference.points[seg.to];
      if (!p1 || !p2) return;

      const isRet = seg.mode === "flight_return" || seg.mode === "rail_return" || seg.label.startsWith("返程");
      const segHemi: "pacific" | "atlantic" = isRet ? retHemi : outHemi;
      let coords: Array<[number, number]>;
      let opts: import("leaflet").PolylineOptions;

      if (seg.mode === "flight" || seg.mode === "flight_return") {
        coords = useAmapTiles
          ? [projectCoord(p1.lat, p1.lng), projectCoord(p2.lat, p2.lng)]
          : greatCirclePoints(p1, p2, segHemi, 42);
        if (seg.mode === "flight_return" && !useAmapTiles) {
          coords = coords.map((pt, idx) =>
            idx === 0 || idx === coords.length - 1
              ? pt
              : [pt[0] - 2.0 * Math.sin((idx / (coords.length - 1)) * Math.PI), pt[1]]
          );
        }
        const isFocus = seg.mode === "flight_return" ? editingLeg === "return" : editingLeg === "outbound";
        opts = {
          color: seg.mode === "flight_return" ? cReturn : cBrand,
          weight: isFocus ? 3.5 : 2.3,
          dashArray: isFocus ? undefined : "6 5",
          opacity: isFocus ? 0.96 : 0.8,
        };
      } else if (seg.mode === "rail" || seg.mode === "rail_return") {
        const off = seg.mode === "rail_return" ? 0.12 : 0;
        const a = projectCoord(p1.lat - off, p1.lng + off, segHemi);
        const b = projectCoord(p2.lat - off, p2.lng + off, segHemi);
        coords = [a, b];
        L.polyline(coords, { color: cWhite, weight: 6, opacity: 0.9 }).addTo(group);
        opts = { color: cRail, weight: 3.5, opacity: 0.96 };
      } else {
        coords = [projectCoord(p1.lat, p1.lng, segHemi), projectCoord(p2.lat, p2.lng, segHemi)];
        opts = { color: cBrand, weight: 2.6, dashArray: "5 5" };
      }

      const line = L.polyline(coords, opts).addTo(group);
      line.bindTooltip(seg.label, { sticky: true });
      if (resolvedViewport === "global") bounds.push(...coords);
    });

    const transferIds = new Set(["GZN_RAIL", "SHQ_RAIL", "XJL_RAIL", "SZB_RAIL"]);
    const returnOnlyNodes = new Set<string>();
    const outboundNodes = new Set<string>();
    segments.forEach((s) => {
      const isRet = s.mode === "flight_return" || s.mode === "rail_return" || s.label.startsWith("返程");
      if (isRet) {
        returnOnlyNodes.add(s.from);
        returnOnlyNodes.add(s.to);
      } else {
        outboundNodes.add(s.from);
        outboundNodes.add(s.to);
      }
    });

    nodeIds.forEach((nid) => {
      const pt = conference.points[nid];
      if (!pt) return;
      const nodeHemi = !outboundNodes.has(nid) && returnOnlyNodes.has(nid) ? retHemi : hemi;
      const [lat, lng] = projectCoord(pt.lat, pt.lng, nodeHemi);
      const fill =
        pt.kind === "origin" || pt.kind === "station"
          ? cRail
          : pt.kind === "destination" || pt.kind === "hotel" || pt.kind === "venue"
            ? cVenue
            : cBrand;

      const marker = L.circleMarker([lat, lng], {
        radius: pt.kind === "venue" || pt.kind === "destination" ? 7 : 5.5,
        color: cWhite,
        weight: 2,
        fillColor: fill,
        fillOpacity: 1,
      }).addTo(group);

      const showPerm = resolvedViewport === "domestic" ? true : !transferIds.has(nid);
      const label = `${pt.code} ${pt.cityZh}`;
      if (showPerm) {
        marker.bindTooltip(label, {
          permanent: true,
          direction: pt.lat > 43 ? "top" : "bottom",
          offset: [0, pt.lat > 43 ? -6 : 6],
          className: "map-node-label",
        });
      } else {
        marker.bindTooltip(pt.nameZh);
      }

      if (resolvedViewport === "global") bounds.push([lat, lng]);
      else if (resolvedViewport === "domestic" && pt.lng >= 73 && pt.lng <= 136 && pt.lat >= 17 && pt.lat <= 54) {
        bounds.push([lat, lng]);
      }
    });

    currentBoundsRef.current = bounds;
  }, [
    conference,
    direction,
    editingLeg,
    hemi,
    hotels,
    isDomesticCn,
    mapReadyTick,
    nodeIds,
    outHemi,
    resolvedViewport,
    retHemi,
    segments,
    useAmapTiles,
    useVector,
  ]);

  // 4. Update hotel price bubble DOM states without rebuilding markers
  useEffect(() => {
    if (useVector || resolvedViewport !== "local") return;
    hotelMarkersRef.current.forEach(({ marker, hotel }) => {
      const effUsd = hotel.avgNightlyUsd / effectiveDivisor;
      const effCny = Math.round(effUsd * fxUsdRate);
      const over = effUsd > hotelCapUsdApprox;
      const active = hotel.id === selectedHotelId;
      const statusLabel = over ? "超标" : "合规";
      const priceLabel = `¥${effCny}`;

      marker.setZIndexOffset(active ? 700 : 300);
      const btn = marker.getElement()?.querySelector<HTMLButtonElement>(".hx-price-bubble");
      if (btn) {
        btn.dataset.active = String(active);
        btn.dataset.over = String(over);
        const priceSpan = btn.querySelector(".hx-pb-price");
        const tagSpan = btn.querySelector(".hx-price-bubble-tag");
        if (priceSpan) priceSpan.textContent = priceLabel;
        if (tagSpan) tagSpan.textContent = statusLabel;
      }
    });
  }, [effectiveDivisor, fxUsdRate, hotelCapUsdApprox, resolvedViewport, selectedHotelId, useVector]);

  // 5. Fit camera smoothly
  useEffect(() => {
    if (useVector || !leafletRef.current) return;
    const raf = window.requestAnimationFrame(() => {
      if (!leafletRef.current) return;
      const { map } = leafletRef.current;
      map.stop();
      map.invalidateSize({ animate: false });

      const bounds = currentBoundsRef.current;
      const maxZoom = resolvedViewport === "local" ? 15 : resolvedViewport === "domestic" ? 7 : 5;
      const animateMove = hasFittedOnceRef.current && !reduced;
      hasFittedOnceRef.current = true;

      if (bounds.length >= 2) {
        map.fitBounds(bounds, { padding: [36, 36], maxZoom, animate: animateMove, duration: 0.4 });
      } else if (resolvedViewport === "local") {
        const pt = useAmapTiles
          ? wgs84ToGcj02(conference.venueLat, conference.venueLng)
          : ([conference.venueLat, conference.venueLng] as [number, number]);
        map.setView(pt, 15, { animate: animateMove, duration: 0.4 });
      }
    });
    return () => window.cancelAnimationFrame(raf);
  }, [
    conference.id,
    conference.venueLat,
    conference.venueLng,
    mapReadyTick,
    reduced,
    resolvedViewport,
    segments,
    useAmapTiles,
    useVector,
  ]);

  const renderVectorFallback = () => {
    const project = (lat: number, lng: number): [number, number] => {
      const u = unwrapLng(lng, hemi);
      const minLng = hemi === "pacific" ? 65 : -140;
      const maxLng = hemi === "pacific" ? 310 : 145;
      return [((u - minLng) / (maxLng - minLng)) * 900, ((78 - lat) / 86) * 520];
    };
    return (
      <svg viewBox="0 0 900 520" preserveAspectRatio="xMidYMid slice" style={{ width: "100%", height: "100%", background: "var(--p-map-canvas)" }}>
        {WORLD_POLYS.map((poly, idx) => (
          <polygon
            key={idx}
            points={poly.map(([la, ln]) => project(la, ln).join(",")).join(" ")}
            fill="var(--bg-surface)"
            stroke="var(--border)"
            strokeWidth={1.2}
          />
        ))}
        {segments.map((seg, idx) => {
          const p1 = conference.points[seg.from];
          const p2 = conference.points[seg.to];
          if (!p1 || !p2) return null;
          const pts =
            seg.mode === "flight" || seg.mode === "flight_return"
              ? greatCirclePoints(p1, p2, hemi, 28)
              : [
                  [p1.lat, unwrapLng(p1.lng, hemi)] as [number, number],
                  [p2.lat, unwrapLng(p2.lng, hemi)] as [number, number],
                ];
          const d = pts.map(([la, ln], i) => `${i === 0 ? "M" : "L"}${project(la, ln).join(" ")}`).join(" ");
          return (
            <path
              key={idx}
              d={d}
              fill="none"
              stroke={seg.mode.includes("rail") ? "var(--map-rail)" : seg.mode === "flight_return" ? "var(--map-return)" : "var(--map-flight)"}
              strokeWidth={3}
              strokeDasharray={seg.mode === "flight_return" ? "6 5" : undefined}
            />
          );
        })}
      </svg>
    );
  };

  return (
    <div
      className={cn(
        "flex flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-[var(--sh-sm)]",
        fullscreen && "hx-map-fs fixed inset-4 z-[200] shadow-[0_0_0_9999px_rgba(15,23,42,0.52),var(--sh-lg)]"
      )}
    >
      {/* Clean Top Map Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-surface px-4 py-3">
        <span className="rounded-full bg-brand-soft px-2.5 py-1 text-[11.5px] font-semibold text-brand">
          {useVector
            ? "离线矢量简图"
            : useAmapTiles
              ? "国内加速：高德中文瓦片 · GCJ-02"
              : "海外高精国际底图 · WGS-84"}
        </span>

        <div className="inline-flex flex-wrap items-center gap-1.5">
          <SlidingTabs
            items={isDomesticCn ? DOMESTIC_VP_ITEMS : GLOBAL_VP_ITEMS}
            value={resolvedViewport}
            onChange={onViewportChange}
            layoutId="hx-v3-map-vp"
            ariaLabel="地图模式切换"
            className="seg-group"
            buttonStyle={{ padding: "4px 10px", fontSize: 12 }}
          />
          <button
            type="button"
            className="h-7 rounded-lg px-2.5 text-[12px] font-medium text-ink-2 transition-colors hover:bg-subtle hover:text-ink"
            onClick={() => setUseVector((v) => !v)}
          >
            {useVector ? "在线底图" : "矢量图"}
          </button>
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

      {/* Embedded Map Canvas */}
      <div
        className={cn("hx-map-frame", fullscreen && "!h-auto flex-1 min-h-[420px]")}
        data-invert-dark={useAmapTiles ? "true" : "false"}
        aria-label="定票与路线双模交互地图"
      >
        {useVector ? renderVectorFallback() : <div ref={mapDivRef} className="h-full w-full" />}

        <AnimatePresence>
          {!useVector && tilesLoading ? (
            <motion.div
              key="v3-map-load"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={TRANSITION.fade}
              className="pointer-events-none absolute inset-0 z-[500] grid place-items-center"
            >
              <div className="inline-flex items-center gap-2 rounded-full border border-line bg-surface/95 px-3.5 py-1.5 text-[12px] font-medium text-ink-2 shadow-[var(--sh-sm)] backdrop-blur-sm">
                <InlineSpinner size={13} />
                <span>{useAmapTiles ? "加载国内高德加速瓦片…" : "加载海外高精底图…"}</span>
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>

      {/* Quiet Bottom Legend Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line bg-surface px-4 py-2.5 text-[12px] text-ink-3">
        <div className="inline-flex flex-wrap items-center gap-3.5">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-[3px] w-3 rounded-full bg-ok" />
            <span>国内高铁接驳</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-[3px] w-3 rounded-full bg-brand" />
            <span>去程航班</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-[3px] w-3 rounded-full bg-accent" />
            <span>返程航班</span>
          </span>
        </div>
        <span>
          {resolvedViewport === "local"
            ? "点击地图酒店气泡可直接切换计入预算"
            : "切至「会场步行圈」可查看酒店距离并点击切换预算"}
        </span>
      </div>
    </div>
  );
}
