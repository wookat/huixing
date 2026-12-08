"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowUpRight,
  Compass,
  Expand,
  LocateFixed,
  MapPin,
  Minimize2,
  Navigation,
  TrainFront,
} from "lucide-react";
import type { RankedVisaCenter } from "@anchorpass/playbooks";
import { TRANSITION } from "@anchorpass/ui";
import { wgs84ToGcj02 } from "@/components/HybridRouteMap";
import { InlineSpinner } from "@/components/MotionPrimitives";
import { api } from "@/lib/api-client";
import { cn } from "@/lib/cn";

export interface VisaOriginPoint {
  labelZh: string;
  cityZh: string;
  provinceZh: string;
  lat: number;
  lng: number;
  source: "school_campus" | "gps" | "manual_city";
}

interface VisaCenterMapProps {
  countryNameZh: string;
  origin: VisaOriginPoint;
  centers: RankedVisaCenter[];
  selectedCenterId: string;
  onSelectCenter: (centerId: string) => void;
  onRequestGps: () => void;
  gpsLoading?: boolean;
  onResetOriginToSchool?: () => void;
}

function escapeHtml(v: string): string {
  return v
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function curvedRouteArc(
  from: [number, number],
  to: [number, number],
  steps = 28
): Array<[number, number]> {
  const [lat1, lng1] = from;
  const [lat2, lng2] = to;
  const dLat = lat2 - lat1;
  const dLng = lng2 - lng1;
  const dist = Math.hypot(dLat, dLng);
  if (dist < 0.02) return [from, to];
  const bend = Math.min(1.4, dist * 0.14);
  const perpLat = -dLng / dist;
  const perpLng = dLat / dist;
  const pts: Array<[number, number]> = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const arch = Math.sin(t * Math.PI) * bend;
    pts.push([lat1 + dLat * t + perpLat * arch, lng1 + dLng * t + perpLng * arch]);
  }
  return pts;
}

export function VisaCenterMap({
  countryNameZh,
  origin,
  centers,
  selectedCenterId,
  onSelectCenter,
  onRequestGps,
  gpsLoading,
  onResetOriginToSchool,
}: VisaCenterMapProps) {
  const mapDivRef = useRef<HTMLDivElement | null>(null);
  const leafletRef = useRef<{
    L: typeof import("leaflet");
    map: import("leaflet").Map;
    group: import("leaflet").LayerGroup;
  } | null>(null);
  const onSelectRef = useRef(onSelectCenter);
  onSelectRef.current = onSelectCenter;

  const [mapReadyTick, setMapReadyTick] = useState(0);
  const [tilesLoading, setTilesLoading] = useState(true);
  const [fullscreen, setFullscreen] = useState(false);
  const [osrmPath, setOsrmPath] = useState<Array<[number, number]> | null>(null);
  const [osrmStats, setOsrmStats] = useState<{ km: number; mins: number } | null>(null);

  const selectedCenter = useMemo(
    () => centers.find((c) => c.id === selectedCenterId) ?? centers[0] ?? null,
    [centers, selectedCenterId]
  );

  // Esc exits fullscreen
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

  // Fetch real OSRM road route when origin -> selectedCenter <= 950km
  useEffect(() => {
    if (!selectedCenter || selectedCenter.distanceKm > 950) {
      setOsrmPath(null);
      setOsrmStats(null);
      return;
    }
    let cancelled = false;
    api["destination-intel"].route
      .$post({
        json: {
          points: [
            { lat: origin.lat, lng: origin.lng },
            { lat: selectedCenter.lat, lng: selectedCenter.lng },
          ],
          mode: "driving",
        },
      })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        if (cancelled) return;
        if (j?.ok && j.route?.liveRouting && Array.isArray(j.route.geometry) && j.route.geometry.length >= 2) {
          setOsrmPath(j.route.geometry);
          setOsrmStats({ km: j.route.totalDistanceKm, mins: j.route.totalDurationMins });
        } else {
          setOsrmPath(null);
          setOsrmStats(null);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setOsrmPath(null);
          setOsrmStats(null);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [origin.lat, origin.lng, selectedCenter]);

  // 1. Initialize Leaflet with Amap Chinese Vector Tiles
  useEffect(() => {
    if (!mapDivRef.current) return;
    let cancelled = false;
    import("leaflet").then((L) => {
      if (cancelled || !mapDivRef.current || leafletRef.current) return;
      const center = wgs84ToGcj02(origin.lat, origin.lng);
      const map = L.map(mapDivRef.current, {
        center,
        zoom: 6,
        minZoom: 4,
        maxZoom: 18,
        zoomControl: false,
      });
      L.control.zoom({ position: "bottomright" }).addTo(map);
      const tile = L.tileLayer(
        "https://webrd0{s}.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=1&style=8&x={x}&y={y}&z={z}",
        { subdomains: ["1", "2", "3", "4"], maxZoom: 18, attribution: "&copy; 高德地图" }
      );
      tile.on("tileload", () => {
        if (!cancelled) setTilesLoading(false);
      });
      tile.on("load", () => {
        if (!cancelled) setTilesLoading(false);
      });
      tile.addTo(map);
      const group = L.layerGroup().addTo(map);
      leafletRef.current = { L, map, group };
      setMapReadyTick((t) => t + 1);
    });

    const el = mapDivRef.current;
    const ro = new ResizeObserver(() => {
      leafletRef.current?.map.invalidateSize({ animate: false });
    });
    ro.observe(el);

    const watchdog = window.setTimeout(() => {
      if (!cancelled) setTilesLoading(false);
    }, 1800);

    return () => {
      cancelled = true;
      ro.disconnect();
      window.clearTimeout(watchdog);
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

  // 2. Plot User Origin, All Embassies/VACs, and Route Line
  useEffect(() => {
    if (!leafletRef.current) return;
    const { L, map, group } = leafletRef.current;
    group.clearLayers();

    const originPt = wgs84ToGcj02(origin.lat, origin.lng);
    const bounds: Array<[number, number]> = [originPt];

    // Draw route line to selected center
    if (selectedCenter) {
      const targetPt = wgs84ToGcj02(selectedCenter.lat, selectedCenter.lng);
      bounds.push(targetPt);

      const lineCoords =
        osrmPath && osrmPath.length >= 2
          ? osrmPath.map(([lat, lng]) => wgs84ToGcj02(lat, lng))
          : curvedRouteArc(originPt, targetPt);

      // White halo + vivid brand dashed/solid route line
      L.polyline(lineCoords, { color: "#ffffff", weight: 7, opacity: 0.9 }).addTo(group);
      L.polyline(lineCoords, {
        color: "#0078f2",
        weight: 4,
        dashArray: osrmPath ? undefined : "8 6",
        opacity: 0.95,
      })
        .bindTooltip(
          `${origin.cityZh} → ${selectedCenter.cityZh}（${selectedCenter.travelHintZh}）`,
          { sticky: true }
        )
        .addTo(group);
    }

    // Plot all visa centers
    for (const c of centers) {
      const pt = wgs84ToGcj02(c.lat, c.lng);
      const isSelected = selectedCenter?.id === c.id;
      const badge = isSelected ? "★ " : c.isRecommended ? "最近 · " : "";
      const html = `<button type="button" class="hx-visa-pin" data-selected="${isSelected}" data-eligible="${c.inJurisdiction}">${escapeHtml(badge + c.cityZh)}</button>`;
      const icon = L.divIcon({ className: "hx-div-icon", html, iconSize: [0, 0] });
      const marker = L.marker(pt, {
        icon,
        zIndexOffset: isSelected ? 900 : c.isRecommended ? 700 : 400,
      }).addTo(group);
      marker.on("click", () => onSelectRef.current(c.id));
      marker.bindPopup(
        `<div style="min-width:220px;font-size:12.5px;line-height:1.55">
          <strong>${escapeHtml(c.nameZh)}</strong>
          <div style="color:#475569;margin-top:2px">${escapeHtml(c.addressZh)}</div>
          <div style="margin-top:4px;color:#0078f2;font-weight:600">${escapeHtml(c.travelHintZh)}</div>
          <div style="color:#64748b;font-size:11.5px;margin-top:2px">${escapeHtml(c.hoursZh)}</div>
          <div style="margin-top:6px"><a href="${escapeHtml(c.bookingUrl)}" target="_blank" rel="noopener noreferrer" style="color:#0078f2;font-weight:600">打开官方预约门户 →</a></div>
        </div>`
      );
      if (isSelected || centers.length <= 6) {
        bounds.push(pt);
      }
    }

    // Plot User Origin Marker (Green highlight; nudge slightly when same-city <2km so pins never overlap)
    const isNearSelected = Boolean(selectedCenter && selectedCenter.distanceKm <= 2);
    const originIcon = L.divIcon({
      className: "hx-div-icon",
      html: `<div class="hx-origin-pin" style="${isNearSelected ? "transform:translate(-50%,-155%);" : ""}">我的位置 · ${escapeHtml(origin.cityZh.replace(/市$/, ""))}</div>`,
      iconSize: [0, 0],
    });
    L.marker(originPt, { icon: originIcon, zIndexOffset: 950 })
      .bindPopup(
        `<div style="font-size:12.5px;line-height:1.5"><strong>当前出发/所在位置</strong><br/>${escapeHtml(origin.labelZh)}</div>`
      )
      .addTo(group);

    const raf = window.requestAnimationFrame(() => {
      map.invalidateSize({ animate: false });
      if (bounds.length >= 2) {
        map.fitBounds(bounds, { padding: [54, 54], maxZoom: 12, animate: false });
      } else {
        map.setView(originPt, 7, { animate: false });
      }
    });
    return () => window.cancelAnimationFrame(raf);
  }, [centers, mapReadyTick, origin, osrmPath, selectedCenter]);

  const amapNavUrl = useMemo(() => {
    if (!selectedCenter) return null;
    const [oLat, oLng] = wgs84ToGcj02(origin.lat, origin.lng);
    const [dLat, dLng] = wgs84ToGcj02(selectedCenter.lat, selectedCenter.lng);
    return `https://uri.amap.com/navigation?from=${oLng.toFixed(5)},${oLat.toFixed(5)},${encodeURIComponent(origin.labelZh)}&to=${dLng.toFixed(5)},${dLat.toFixed(5)},${encodeURIComponent(selectedCenter.nameZh)}&mode=car&callnative=0`;
  }, [origin.labelZh, origin.lat, origin.lng, selectedCenter]);

  return (
    <div
      className={cn(
        "flex flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-[var(--sh-sm)]",
        fullscreen && "hx-map-fs fixed inset-4 z-[200] shadow-[0_0_0_9999px_rgba(15,23,42,0.52),var(--sh-lg)]"
      )}
    >
      {/* Top Map Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-surface px-4 py-3">
        <div className="flex min-w-0 items-center gap-2">
          <Compass className="h-4 w-4 shrink-0 text-brand" />
          <span className="truncate text-[14px] font-bold text-ink">
            {countryNameZh}驻华办签地点与路线图
          </span>
          <span className="num rounded-full bg-brand-soft px-2 py-0.5 text-[11px] font-semibold text-brand">
            {centers.length} 处官方点位
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={onRequestGps}
            disabled={gpsLoading}
            className="hx-tactile inline-flex h-7 items-center gap-1 rounded-lg border border-line-strong bg-surface px-2.5 text-[12px] font-medium text-ink hover:border-brand/50 hover:text-brand disabled:opacity-60"
            title="调用浏览器定位，按当前真实位置规划最近办签路线"
          >
            <LocateFixed className="h-3.5 w-3.5 text-brand" />
            <span>{gpsLoading ? "定位中…" : "用当前定位"}</span>
          </button>
          {origin.source !== "school_campus" && onResetOriginToSchool ? (
            <button
              type="button"
              onClick={onResetOriginToSchool}
              className="hx-tactile inline-flex h-7 items-center rounded-lg border border-line bg-subtle px-2 text-[11.5px] font-medium text-ink-2 hover:text-ink"
            >
              回到学校位置
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => setFullscreen((v) => !v)}
            className="hx-tactile inline-flex h-7 items-center gap-1 rounded-lg border border-line-strong bg-surface px-2.5 text-[12px] font-medium text-ink hover:bg-subtle"
            aria-label={fullscreen ? "收起全屏地图" : "全屏放大办签地图"}
          >
            {fullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Expand className="h-3.5 w-3.5" />}
            <span>{fullscreen ? "收起全屏" : "全屏地图"}</span>
          </button>
        </div>
      </div>

      {/* Large Interactive Map Canvas */}
      <div
        className={cn(
          "relative w-full bg-[var(--p-map-canvas)] overflow-hidden",
          fullscreen ? "flex-1 min-h-[460px]" : "h-[520px] xl:h-[600px]"
        )}
        data-invert-dark="true"
        aria-label={`${countryNameZh}驻华使领馆及签证中心分布与路线地图`}
      >
        <div ref={mapDivRef} className="h-full w-full" />

        {/* Origin & Route Floating Pill */}
        <div className="pointer-events-none absolute top-3 left-3 z-[450] flex flex-wrap gap-2">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface/95 px-3 py-1 text-[11.5px] font-semibold text-ink shadow-[var(--sh-sm)] backdrop-blur-sm">
            <span className="h-2 w-2 rounded-full bg-ok" />
            <span>起点：{origin.labelZh}</span>
          </div>
          {selectedCenter ? (
            <div className="num inline-flex items-center gap-1.5 rounded-full border border-brand/30 bg-surface/95 px-3 py-1 text-[11.5px] font-semibold text-brand shadow-[var(--sh-sm)] backdrop-blur-sm">
              <TrainFront className="h-3.5 w-3.5" />
              <span>
                → {selectedCenter.cityZh}（
                {selectedCenter.distanceKm <= 35
                  ? `同城约 ${osrmStats ? Math.max(1, Math.round(osrmStats.km)) : Math.max(1, selectedCenter.distanceKm)} km · 地铁/驾车约 ${
                      osrmStats ? Math.max(8, Math.round(osrmStats.mins)) : Math.max(15, Math.round(selectedCenter.distanceKm * 2.5))
                    } 分钟`
                  : osrmStats && osrmStats.mins >= 30
                    ? `约 ${Math.round(osrmStats.km)} km · 驾车约 ${(osrmStats.mins / 60).toFixed(1)}h / 高铁约 ${selectedCenter.estHsrHours}h`
                    : `约 ${selectedCenter.distanceKm} km · 高铁约 ${selectedCenter.estHsrHours}h`}
                ）
              </span>
            </div>
          ) : null}
        </div>

        <AnimatePresence>
          {tilesLoading ? (
            <motion.div
              key="visa-map-loading"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={TRANSITION.fade}
              className="pointer-events-none absolute bottom-3 left-3 z-[500]"
            >
              <div className="inline-flex items-center gap-2 rounded-full border border-line bg-surface/95 px-3 py-1 text-[11.5px] font-medium text-ink-2 shadow-[var(--sh-sm)]">
                <InlineSpinner size={12} />
                <span>加载高德实景底图…</span>
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>

      {/* Selected Center Detail Footer */}
      {selectedCenter ? (
        <div className="flex flex-col gap-2.5 border-t border-line bg-subtle/40 px-4 py-3.5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <MapPin className="h-4 w-4 shrink-0 text-brand" />
                <strong className="text-[14px] font-bold text-ink">{selectedCenter.nameZh}</strong>
                {selectedCenter.isRecommended ? (
                  <span className="rounded-full bg-ok-bg px-2 py-0.5 text-[11px] font-semibold text-ok">
                    {selectedCenter.inJurisdiction ? "推荐最近" : "最近点位"}
                  </span>
                ) : null}
                {!selectedCenter.inJurisdiction ? (
                  <span className="rounded-full bg-warn-bg px-2 py-0.5 text-[11px] font-semibold text-warn-ink">
                    非当前所属领区
                  </span>
                ) : null}
              </div>
              <p className="mt-1 text-[12.5px] text-ink-2">{selectedCenter.addressZh}</p>
              <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11.5px] text-ink-3">
                <span>{selectedCenter.travelHintZh}</span>
                <span>· {selectedCenter.hoursZh}</span>
              </div>
              {selectedCenter.noteZh ? (
                <p className="mt-1 text-[11.5px] text-ink-3">{selectedCenter.noteZh}</p>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {amapNavUrl ? (
                <a
                  href={amapNavUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hx-tactile inline-flex h-8 items-center gap-1 rounded-lg border border-line-strong bg-surface px-3 text-[12px] font-semibold text-ink no-underline hover:bg-subtle"
                >
                  <Navigation className="h-3.5 w-3.5 text-brand" />
                  <span>高德路线导航</span>
                </a>
              ) : null}
              <a
                href={selectedCenter.bookingUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hx-tactile inline-flex h-8 items-center gap-1 rounded-lg bg-brand px-3 text-[12px] font-semibold text-white no-underline hover:bg-brand-hover"
              >
                <span>官网预约</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
