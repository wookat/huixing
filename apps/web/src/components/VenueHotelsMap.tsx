"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Expand, MapPin, Minimize2 } from "lucide-react";
import type { ConferencePlaybook } from "@anchorpass/playbooks";
import { TRANSITION } from "@anchorpass/ui";
import { wgs84ToGcj02 } from "@/components/HybridRouteMap";
import { InlineSpinner } from "@/components/MotionPrimitives";
import { useTheme } from "@/lib/theme-store";
import { cn } from "@/lib/cn";

export interface VenueMapHotelPin {
  id: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
  walkMeters: number;
  walkMinutes: number;
  nightlyCny: number;
  isWithinCap: boolean;
  isCurated?: boolean;
  stars?: string;
  website?: string;
  bookingUrl?: string;
}

interface VenueHotelsMapProps {
  conference: ConferencePlaybook;
  hotels: VenueMapHotelPin[];
  selectedHotelId: string;
  onSelectHotel: (hotelId: string) => void;
  splitRoom: boolean;
  roommatesCount?: number;
  className?: string;
}

function escapeHtml(v: string): string {
  return v
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function VenueHotelsMap({
  conference,
  hotels,
  selectedHotelId,
  onSelectHotel,
  splitRoom,
  roommatesCount,
  className,
}: VenueHotelsMapProps) {
  const effectiveDivisor = Math.max(1, roommatesCount ?? (splitRoom ? 2 : 1));
  const { resolvedTheme } = useTheme();
  const mapDivRef = useRef<HTMLDivElement | null>(null);
  const leafletRef = useRef<{
    L: typeof import("leaflet");
    map: import("leaflet").Map;
    group: import("leaflet").LayerGroup;
    tileLayers: import("leaflet").TileLayer[];
  } | null>(null);
  const onSelectRef = useRef(onSelectHotel);
  onSelectRef.current = onSelectHotel;

  const [mapReadyTick, setMapReadyTick] = useState(0);
  const [tilesLoading, setTilesLoading] = useState(true);
  const [fullscreen, setFullscreen] = useState(false);

  const useAmapTiles = conference.countryCode === "CN";
  const useDarkNativeTiles = !useAmapTiles && resolvedTheme === "dark";

  const validHotels = useMemo(
    () => hotels.filter((h) => Number.isFinite(h.lat) && Number.isFinite(h.lng) && (h.lat !== 0 || h.lng !== 0)),
    [hotels]
  );

  // Close fullscreen on Esc
  useEffect(() => {
    if (!fullscreen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setFullscreen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [fullscreen]);

  // Invalidate map size when toggling fullscreen
  useEffect(() => {
    const t = window.setTimeout(() => {
      leafletRef.current?.map.invalidateSize({ animate: false });
    }, 80);
    return () => window.clearTimeout(t);
  }, [fullscreen]);

  // 1. Initialize Leaflet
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
        zoom: 15,
        minZoom: 11,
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

  // 2. Tile layers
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

  // 3. Render venue + all real nearby hotel pins
  useEffect(() => {
    if (!leafletRef.current) return;
    const { L, map, group } = leafletRef.current;
    group.clearLayers();

    const toPt = (lat: number, lng: number): [number, number] =>
      useAmapTiles ? wgs84ToGcj02(lat, lng) : [lat, lng];

    const venuePt = toPt(conference.venueLat, conference.venueLng);

    // 500m & 1200m walking rings around conference venue
    L.circle(venuePt, {
      radius: 500,
      color: "#0078f2",
      weight: 1.5,
      dashArray: "5 5",
      fillColor: "#0078f2",
      fillOpacity: 0.06,
    }).addTo(group);
    L.circle(venuePt, {
      radius: 1200,
      color: "#64748b",
      weight: 1,
      dashArray: "4 6",
      fillOpacity: 0,
    }).addTo(group);

    const venueIcon = L.divIcon({
      className: "hx-div-icon",
      html: `<div class="hx-venue-pin">主会场 · ${escapeHtml(conference.shortName)}</div>`,
      iconSize: [0, 0],
    });
    L.marker(venuePt, { icon: venueIcon, zIndexOffset: 900 })
      .bindPopup(
        `<div style="min-width:190px;font-size:12.5px;line-height:1.5"><strong>${escapeHtml(conference.venueName)}</strong><br/><span style="color:#64748b">${escapeHtml(conference.venueAddress)}</span></div>`
      )
      .addTo(group);

    const bounds: Array<[number, number]> = [venuePt];

    for (const h of validHotels) {
      const pt = toPt(h.lat, h.lng);
      bounds.push(pt);
      const isSelected = h.id === selectedHotelId;
      const shownCny = Math.round(h.nightlyCny / effectiveDivisor);
      const html = `<button type="button" class="hx-price-bubble" data-active="${isSelected}" data-over="${!h.isWithinCap}" aria-label="${escapeHtml(h.name)}"><span class="hx-pb-price">¥${shownCny}</span><span class="hx-price-bubble-tag">${h.walkMinutes}分</span></button>`;
      const icon = L.divIcon({ className: "hx-div-icon", html, iconSize: [0, 0] });
      const marker = L.marker(pt, { icon, zIndexOffset: isSelected ? 800 : h.isCurated ? 500 : 300 }).addTo(group);
      marker.on("click", () => onSelectRef.current(h.id));
      marker.bindPopup(
        `<div style="min-width:210px;font-size:12.5px;line-height:1.55">
          <strong>${escapeHtml(h.name)}</strong>${h.stars ? ` <span style="color:#d97706">★${escapeHtml(h.stars)}</span>` : ""}
          <div style="color:#64748b;margin-top:2px">${escapeHtml(h.address)}</div>
          <div style="margin-top:4px">距主会场步行约 <strong>${h.walkMinutes} 分钟</strong>（${h.walkMeters}m）</div>
          <div>${effectiveDivisor > 1 ? `${effectiveDivisor} 人均摊参考` : "参考房价"}：<strong>¥${shownCny}/晚</strong>${h.isWithinCap ? "（差标内）" : "（略超单住差标）"}</div>
          ${
            h.bookingUrl
              ? `<div style="margin-top:6px"><a href="${escapeHtml(h.bookingUrl)}" target="_blank" rel="noopener noreferrer" style="color:#0078f2;font-weight:600">Booking 查实时免费取消价 →</a></div>`
              : ""
          }
        </div>`
      );
      if (isSelected) {
        L.polyline([venuePt, pt], {
          color: "#0078f2",
          weight: 2.5,
          dashArray: "6 5",
          opacity: 0.85,
        }).addTo(group);
      }
    }

    const raf = window.requestAnimationFrame(() => {
      map.invalidateSize({ animate: false });
      if (bounds.length >= 2) {
        map.fitBounds(bounds, { padding: [44, 44], maxZoom: 15, animate: false });
      } else {
        map.setView(venuePt, 14, { animate: false });
      }
    });
    return () => window.cancelAnimationFrame(raf);
  }, [conference, effectiveDivisor, mapReadyTick, selectedHotelId, useAmapTiles, validHotels]);

  return (
    <div
      className={cn(
        "flex flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-[var(--sh-sm)]",
        fullscreen && "hx-map-fs fixed inset-4 z-[200] shadow-[0_0_0_9999px_rgba(15,23,42,0.52),var(--sh-lg)]",
        className
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-surface px-4 py-3">
        <div className="flex min-w-0 items-center gap-2">
          <MapPin className="h-4 w-4 shrink-0 text-brand" />
          <span className="truncate text-[13.5px] font-bold text-ink">
            {conference.cityZh}会场周边实景酒店地图
          </span>
          <span className="num rounded-full bg-brand-soft px-2 py-0.5 text-[11px] font-semibold text-brand">
            已标注 {validHotels.length} 家真实酒店
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="hidden text-[11.5px] text-ink-3 sm:inline">
            虚线圆圈：500m / 1.2km 步行圈 · 点击价签切换酒店
          </span>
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

      <div
        className={cn(
          "relative w-full bg-[var(--p-map-canvas)] overflow-hidden",
          fullscreen ? "flex-1 min-h-[420px]" : "h-[460px] lg:h-[520px]"
        )}
        data-invert-dark={useAmapTiles ? "true" : "false"}
      >
        <div ref={mapDivRef} className="h-full w-full" />
        <AnimatePresence>
          {tilesLoading ? (
            <motion.div
              key="hotel-map-loading"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={TRANSITION.fade}
              className="pointer-events-none absolute top-3 left-3 z-[500]"
            >
              <div className="inline-flex items-center gap-2 rounded-full border border-line bg-surface/95 px-3 py-1 text-[11.5px] font-medium text-ink-2 shadow-[var(--sh-sm)]">
                <InlineSpinner size={12} />
                <span>加载真实地图瓦片…</span>
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </div>
  );
}
