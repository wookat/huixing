"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  CheckCircle2,
  ChevronDown,
  Download,
  Eye,
  FileClock,
  FileText,
  MapPin,
  Plane,
  RefreshCw,
} from "lucide-react";
import { DocumentPreviewModal } from "@/components/DocumentPreviewModal";
import { HybridRouteMap, type HybridViewport } from "@/components/HybridRouteMap";
import { AnimatedNumber, Collapsible, SlidingTabs } from "@/components/MotionPrimitives";
import { VisaStatusToggle } from "@/components/VisaStatusToggle";
import { Button } from "@/components/ui/button";
import { CityCombobox } from "@/components/ui/combobox";
import { AppleSwitch } from "@/components/ui/switch";
import {
  downloadDocumentAsPdf,
  downloadDocumentAsWord,
  type DocumentExportInput,
} from "@/lib/document-export";
import { useTrip } from "@/lib/trip-store";
import { cn } from "@/lib/cn";

const PRIORITY_ITEMS = [
  { id: "compliant", label: "综合最稳" },
  { id: "cheapest", label: "总价最低" },
  { id: "fastest", label: "耗时最短" },
] as const;

const DIRECTION_ITEMS = [
  { id: "both", label: "往返" },
  { id: "outbound", label: "去程" },
  { id: "return", label: "返程" },
] as const;

export default function Window3BookAndMapPage() {
  const {
    intent,
    updateIntent,
    ctx,
    fxRates,
    liveQuotes,
    legPool,
    selectedOutboundLeg,
    selectedReturnLeg,
    setSelectedOutboundLegId,
    setSelectedReturnLegId,
    syncReturnToOutbound,
    composedTrip,
    selectedRoute,
    routePlan,
    allAvailableHotels,
    selectedHotel,
    setSelectedHotelId,
    splitRoom,
    roommatesCount,
    visaStatus,
    setVisaStatus,
    budget,
    identity,
    isPartyMember,
    tripDateRange,
    hasCustomDateRange,
    customFlightCny,
    setCustomFlightCny,
    editingLeg,
    setEditingLeg,
    mapDirection,
    setMapDirection,
    showToast,
  } = useTrip();

  const conf = ctx.conference;
  const isDomestic = ctx.isDomesticChina;
  const needsVisa = !isDomestic && !ctx.isOnlineOrTbd && !ctx.isVisaFreeCountry;
  const isVisaApproved = needsVisa && visaStatus === "approved";
  const hasUsVisa = intent.visasHeld.includes("US");

  const [mapViewport, setMapViewport] = useState<HybridViewport>(isDomestic ? "domestic" : "global");
  const [flightBackfillOpen, setFlightBackfillOpen] = useState(Boolean(customFlightCny));
  const [oaPreviewOpen, setOaPreviewOpen] = useState(false);

  const oaExportInput = useMemo<DocumentExportInput>(
    () => ({
      kind: "foreign_carrier_oa",
      ctx,
      fundingMode: intent.fundingMode,
      hotel: selectedHotel,
      selectedRoute,
      allRoutes: routePlan.routes,
      budget,
      identity,
      isPartyMember,
      checkinDate: tripDateRange.startDate,
      checkoutDate: tripDateRange.endDate,
    }),
    [
      budget,
      ctx,
      identity,
      intent.fundingMode,
      isPartyMember,
      routePlan.routes,
      selectedHotel,
      selectedRoute,
      tripDateRange.endDate,
      tripDateRange.startDate,
    ]
  );

  const activeList = editingLeg === "outbound" ? legPool.outboundLegs : legPool.returnLegs;
  const activeLegId = editingLeg === "outbound" ? selectedOutboundLeg.legId : selectedReturnLeg.legId;
  const hotelCapUsdApprox = Math.round(budget.hotelCapCnyPerNight / Math.max(0.1, fxRates.cnyPerUnit.USD));

  const flightQuoteMap = useMemo(() => {
    const m = new Map<string, NonNullable<typeof liveQuotes>["flights"][number]>();
    liveQuotes?.flights.forEach((f) => m.set(f.routeId, f));
    return m;
  }, [liveQuotes]);

  const destAirport =
    conf.airportIata && !conf.airportIata.startsWith("DST_") && conf.airportIata !== "INT"
      ? conf.airportIata
      : conf.cityEn;

  return (
    <div className="flex flex-col gap-5">
      {/* Calm Window Header */}
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-surface px-5 py-4 shadow-[var(--sh-sm)]">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-[19px] font-bold tracking-tight text-ink">
              {isDomestic ? "国内出发 · 车票机票与会场地图" : "出签定票 · 航班时刻与双模航线地图"}
            </h1>
            {needsVisa ? (
              <VisaStatusToggle
                value={visaStatus}
                countryLabelZh={ctx.cityStandard.countryNameZh}
                onChange={(next) => {
                  setVisaStatus(next);
                  showToast(
                    next === "approved"
                      ? `已标记为「已办好签证」，可安心锁定早鸟机票`
                      : `已切换为「未办好签证」，建议暂仅比价模拟、出签后再付票款`
                  );
                }}
              />
            ) : null}
          </div>
          <p className="mt-1 text-[13px] text-ink-2">
            {isDomestic
              ? "选择往返高铁/航班方案，右侧地图自动展示国内接驳与会场动线。"
              : isVisaApproved
                ? "已办好目的国签证，可直接比价锁定早鸟往返机票；右侧双模地图自动切换国内与海外底图。"
                : "当前未办好签证，建议先在左侧比价模拟路线、暂勿付款买不可退机票；出签后再正式出票。"}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          {!isDomestic ? (
            <label className="flex cursor-pointer items-center gap-2 text-[12.5px] font-medium text-ink-2">
              <span>持有美签</span>
              <AppleSwitch
                checked={hasUsVisa}
                onCheckedChange={(checked) => {
                  const next = checked
                    ? Array.from(new Set([...intent.visasHeld, "US" as const]))
                    : intent.visasHeld.filter((v) => v !== "US");
                  updateIntent({ visasHeld: next });
                  showToast(checked ? "已显示经美国中转航班" : "已自动避开经美国转机航班");
                }}
              />
            </label>
          ) : null}

          <div className="rounded-xl bg-subtle px-3.5 py-2 text-right">
            <div className="text-[11px] text-ink-3">当前预计总花销</div>
            <div className="num text-[16px] font-bold text-ink">
              <AnimatedNumber value={budget.grandTotalCny} prefix="¥" />
            </div>
          </div>
        </div>
      </section>

      {/* Visa Status Readiness Strip on Booking Page */}
      {needsVisa ? (
        isVisaApproved ? (
          <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-ok-border bg-ok-bg/60 px-4 py-3 text-[12.5px]">
            <div className="flex items-center gap-2 text-ink-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-ok" />
              <span>
                <strong className="text-ok">已办好 {ctx.cityStandard.countryNameZh} 签证：</strong>
                可直接锁定不可退早鸟低价机票与会场周边酒店，并确认护照有效期不少于 6 个月。
              </span>
            </div>
          </section>
        ) : (
          <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-warn-border bg-warn-bg/65 px-4 py-3 text-[12.5px]">
            <div className="flex min-w-0 items-center gap-2 text-ink-2">
              <FileClock className="h-4 w-4 shrink-0 text-warn-ink" />
              <span>
                <strong className="text-warn-ink">当前处于「未办好签证」状态：</strong>
                建议先用下方方案测算费用与转机时间，待签证获批后再付款购买不可退机票。
              </span>
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <Link
                href={`/c/${conf.id}/visa`}
                className="font-semibold text-brand no-underline hover:underline"
              >
                去看递签进度 →
              </Link>
              <button
                type="button"
                onClick={() => {
                  setVisaStatus("approved");
                  showToast("已切换为「已办好签证」，总预算已同步免计签证费");
                }}
                className="rounded-lg border border-warn-border bg-surface px-2.5 py-1 text-[12px] font-semibold text-warn-ink hover:bg-warn-bg"
              >
                我已办好签证
              </button>
            </div>
          </section>
        )
      ) : null}

      {/* Main 2-Column Split: Trip.com Flight Timeline Cards + Hybrid Map */}
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[445px_1fr]">
        {/* LEFT COLUMN */}
        <div className="flex min-w-0 flex-col gap-4">
          {/* Dual Origin / Return Slots (Open-Jaw Ready) */}
          <section className="rounded-2xl border border-line bg-surface p-4 shadow-[var(--sh-sm)]">
            <div className="mb-3 flex items-center justify-between gap-2">
              <span className="text-[13.5px] font-bold text-ink">去返程出发与返回城市</span>
              {composedTrip.isSplitCombination ? (
                <button
                  type="button"
                  onClick={syncReturnToOutbound}
                  className="inline-flex items-center gap-1 text-[12px] font-semibold text-brand hover:underline"
                >
                  <RefreshCw className="h-3 w-3" />
                  <span>同步同航司往返</span>
                </button>
              ) : null}
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div
                onClick={() => setEditingLeg("outbound")}
                className={cn(
                  "cursor-pointer rounded-xl border p-3 transition-colors",
                  editingLeg === "outbound"
                    ? "border-brand bg-brand-soft/45"
                    : "border-line bg-subtle/40 hover:border-line-strong"
                )}
              >
                <div className="mb-2 flex items-center justify-between text-[11.5px]">
                  <span className="font-bold text-brand">① 去程</span>
                  <span className="text-ink-3">
                    {editingLeg === "outbound" ? "当前选线" : "点击切换"}
                  </span>
                </div>
                <div onClick={(e) => e.stopPropagation()}>
                  <CityCombobox
                    value={intent.departCityCode}
                    prefixLabel="出发："
                    onChange={(code) => {
                      updateIntent({ departCityCode: code });
                      setEditingLeg("outbound");
                    }}
                  />
                </div>
                <div className="mt-2 truncate text-[12px] font-semibold text-ink">
                  {selectedOutboundLeg.route.shortTitleZh}
                </div>
              </div>

              <div
                onClick={() => setEditingLeg("return")}
                className={cn(
                  "cursor-pointer rounded-xl border p-3 transition-colors",
                  editingLeg === "return"
                    ? "border-brand bg-brand-soft/45"
                    : "border-line bg-subtle/40 hover:border-line-strong"
                )}
              >
                <div className="mb-2 flex items-center justify-between text-[11.5px]">
                  <span className="font-bold text-accent">② 返程</span>
                  <span className="text-ink-3">
                    {editingLeg === "return" ? "当前选线" : "点击切换"}
                  </span>
                </div>
                <div onClick={(e) => e.stopPropagation()}>
                  <CityCombobox
                    value={intent.returnCityCode}
                    prefixLabel="返回："
                    onChange={(code) => {
                      updateIntent({ returnCityCode: code });
                      setEditingLeg("return");
                    }}
                  />
                </div>
                <div className="mt-2 truncate text-[12px] font-semibold text-ink">
                  {selectedReturnLeg.route.shortTitleZh}
                </div>
              </div>
            </div>
          </section>

          {/* Trip.com Flight Timeline Cards */}
          <section className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-4 shadow-[var(--sh-sm)]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-[14.5px] font-bold text-ink">
                {editingLeg === "outbound" ? "去程推荐航线" : "返程推荐航线"}
              </h2>
              <div className="flex flex-wrap gap-1.5">
                <SlidingTabs
                  items={PRIORITY_ITEMS}
                  value={intent.priority}
                  onChange={(v) => updateIntent({ priority: v })}
                  layoutId="hx-v3-flight-prio"
                  ariaLabel="航班排序"
                  className="seg-group"
                  buttonStyle={{ padding: "3px 8px", fontSize: 11.5 }}
                />
                <SlidingTabs
                  items={DIRECTION_ITEMS}
                  value={mapDirection}
                  onChange={setMapDirection}
                  layoutId="hx-v3-flight-dir"
                  ariaLabel="地图方向显示"
                  className="seg-group"
                  buttonStyle={{ padding: "3px 8px", fontSize: 11.5 }}
                />
              </div>
            </div>

            <div className="flex flex-col gap-2.5">
              {activeList.slice(0, 5).map((leg) => {
                const isActive = leg.legId === activeLegId;
                const q = flightQuoteMap.get(leg.route.id);
                const gw = leg.feeder.gateway || leg.route.gateway || "PVG";
                const activeDepart = tripDateRange.startDate;
                const activeReturn = tripDateRange.endDate;
                const ctripUrl =
                  !hasCustomDateRange && q?.ctripFlightUrl
                    ? q.ctripFlightUrl
                    : `https://www.trip.com/flights/showfarefirst?dcity=${gw.toLowerCase()}&acity=${destAirport.toLowerCase()}&ddate=${activeDepart}&rdate=${activeReturn}&triptype=rt&curr=CNY`;
                const gFlightsUrl =
                  !hasCustomDateRange && q?.googleFlightsUrl
                    ? q.googleFlightsUrl
                    : `https://www.google.com/travel/flights?q=${encodeURIComponent(`Flights from ${gw} to ${destAirport} on ${activeDepart} through ${activeReturn}`)}&curr=CNY`;

                const refRtCny = ctx.eligibleStudentFare
                  ? leg.route.priceStudentCny
                  : leg.route.priceStandardCny;
                const estDoorRtCny = leg.legTotalCny * 2;
                const domesticRtEst = leg.domesticCostCny * 2;
                const pathNodes =
                  editingLeg === "outbound" ? leg.route.outboundPath : leg.route.returnPath;
                const originCode = pathNodes[0] ?? gw;
                const destCode = pathNodes[pathNodes.length - 1] ?? destAirport;
                const stopCount = Math.max(0, pathNodes.length - 2);
                const durationLabel =
                  editingLeg === "outbound"
                    ? leg.route.outboundDurationLabel
                    : leg.route.returnDurationLabel;

                return (
                  <div
                    key={leg.legId}
                    role="button"
                    tabIndex={0}
                    onClick={() => {
                      if (editingLeg === "outbound") setSelectedOutboundLegId(leg.legId);
                      else setSelectedReturnLegId(leg.legId);
                      setCustomFlightCny(null);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        if (editingLeg === "outbound") setSelectedOutboundLegId(leg.legId);
                        else setSelectedReturnLegId(leg.legId);
                        setCustomFlightCny(null);
                      }
                    }}
                    className={cn(
                      "rounded-xl border p-3.5 transition-[border-color,background-color,box-shadow] duration-150",
                      isActive
                        ? "border-brand bg-brand-soft/50 ring-1 ring-brand/20"
                        : "border-line bg-surface hover:border-line-strong hover:bg-subtle/30"
                    )}
                  >
                    {/* Header Row: Title + Right Price */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-1.5">
                        {isActive ? <Check className="h-4 w-4 shrink-0 text-brand" strokeWidth={2.3} /> : null}
                        <strong className="truncate text-[13.5px] font-bold text-ink">
                          {leg.route.titleZh}
                        </strong>
                      </div>
                      <div className="shrink-0 text-right">
                        <div className="flex items-baseline justify-end gap-0.5">
                          <span className="num text-[16px] font-bold text-brand">
                            ¥{estDoorRtCny.toLocaleString("en-US")}
                          </span>
                          <span className="text-[11px] text-ink-3">门到门往返</span>
                        </div>
                        <div className="num text-[11px] text-ink-3">
                          机票 ¥{refRtCny.toLocaleString("en-US")}
                          {domesticRtEst > 0 ? ` + 国内接驳 ¥${domesticRtEst.toLocaleString("en-US")}` : "（本地直出）"}
                        </div>
                      </div>
                    </div>

                    {/* Visual Flight Timeline Strip */}
                    <div className="mt-2.5 flex items-center gap-2.5 rounded-lg bg-subtle/60 px-3 py-2">
                      <span className="num text-[13px] font-bold text-ink">{originCode}</span>
                      <div className="flex flex-1 flex-col items-center">
                        <span className="num text-[11px] font-medium text-ink-2">
                          {durationLabel} · {stopCount === 0 ? "直飞" : `${stopCount} 次中转`}
                        </span>
                        <div className="mt-1 flex w-full items-center gap-1">
                          <span className="h-1.5 w-1.5 rounded-full bg-brand" />
                          <span className="h-[1.5px] flex-1 border-b border-dashed border-line-strong" />
                          <Plane className="h-3 w-3 text-brand" />
                          <span className="h-[1.5px] flex-1 border-b border-dashed border-line-strong" />
                          <span className="h-1.5 w-1.5 rounded-full bg-brand" />
                        </div>
                      </div>
                      <span className="num text-[13px] font-bold text-ink">{destCode}</span>
                    </div>

                    <div className="mt-2 flex flex-wrap items-center justify-between gap-1.5 text-[12px] text-ink-3">
                      <span>
                        {leg.domesticModeLabelZh} · 单程门到门约{" "}
                        <strong className="num text-ink-2">{leg.doorHours.toFixed(1)}h</strong>
                      </span>
                      <span>{leg.route.visaSummaryZh}</span>
                    </div>

                    {/* Single-focus action buttons ONLY on active card (UX Law #2) */}
                    {isActive ? (
                      <div
                        className="mt-3 flex flex-wrap items-center gap-2 border-t border-line pt-3"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <a
                          href={ctripUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="hx-tactile inline-flex h-8 items-center gap-1 rounded-[9px] bg-brand px-3 text-[12.5px] font-semibold text-white no-underline hover:bg-brand-hover"
                        >
                          <span>去携程查实时余票</span>
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </a>
                        {!isDomestic ? (
                          <a
                            href={gFlightsUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="hx-tactile inline-flex h-8 items-center gap-1 rounded-[9px] border border-line-strong bg-surface px-3 text-[12.5px] font-medium text-ink no-underline hover:bg-subtle"
                          >
                            <span>Google Flights</span>
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          </a>
                        ) : null}
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>

            {/* Progressive Disclosure: Backfill Actual Flight Price */}
            <div className="border-t border-line pt-3">
              <button
                type="button"
                aria-expanded={flightBackfillOpen}
                onClick={() => setFlightBackfillOpen((v) => !v)}
                className="flex w-full items-center justify-between text-left text-[12.5px] font-medium text-ink-2 hover:text-ink"
              >
                <span>已出票？回填真实往返大交通成交价（¥）</span>
                <ChevronDown
                  className={cn(
                    "h-3.5 w-3.5 transition-transform duration-200",
                    flightBackfillOpen && "rotate-180"
                  )}
                />
              </button>
              <Collapsible open={flightBackfillOpen}>
                <div className="mt-2.5 flex flex-wrap items-center gap-2">
                  <input
                    type="number"
                    min={0}
                    step={50}
                    aria-label="真实往返大交通总价"
                    placeholder={String(budget.transportCny)}
                    value={customFlightCny ?? ""}
                    onChange={(e) => {
                      const trimmed = e.target.value.trim();
                      if (trimmed === "") {
                        setCustomFlightCny(null);
                        return;
                      }
                      const raw = Number(trimmed);
                      setCustomFlightCny(Number.isFinite(raw) && raw >= 0 ? raw : null);
                    }}
                    className="num h-8 w-32 rounded-lg border border-line-strong bg-surface px-2.5 text-[13px] font-semibold text-ink outline-none focus:border-brand"
                  />
                  {customFlightCny !== null ? (
                    <Button variant="ghost" size="xs" onClick={() => setCustomFlightCny(null)}>
                      恢复估算价
                    </Button>
                  ) : null}
                </div>
              </Collapsible>
            </div>

            {/* Foreign Carrier OA Justification Document Card (Word .docx + PDF .pdf) */}
            {!isDomestic && intent.fundingMode === "reimbursed" && selectedRoute.requiresForeignOa ? (
              <div className="border-t border-line pt-3">
                <div className="flex flex-col gap-2.5 rounded-xl border border-warn-border bg-warn-bg/45 p-3">
                  <div className="text-[12.5px] font-semibold text-warn-ink">
                    当前为外航 · 选乘境外航空公司航班事前说明（已自动代入比价差额）
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Button size="xs" variant="ghost" onClick={() => setOaPreviewOpen(true)}>
                      <Eye className="h-3.5 w-3.5" />
                      <span>预览 A4 稿</span>
                    </Button>
                    <Button
                      size="xs"
                      variant="secondary"
                      onClick={() => {
                        void downloadDocumentAsWord(oaExportInput).then(() =>
                          showToast("已下载《选乘境外航司事前说明》Word (.docx)")
                        );
                      }}
                    >
                      <FileText className="h-3.5 w-3.5" />
                      <span>Word (.docx)</span>
                    </Button>
                    <Button
                      size="xs"
                      variant="primary"
                      onClick={() => {
                        void downloadDocumentAsPdf(oaExportInput).then(() =>
                          showToast("已下载《选乘境外航司事前说明》PDF (.pdf)")
                        );
                      }}
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>PDF (.pdf)</span>
                    </Button>
                  </div>
                </div>
              </div>
            ) : null}
          </section>

          {/* Compact Hotel Lock Confirmation Card */}
          <section className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-4 shadow-[var(--sh-sm)]">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[13.5px] font-bold text-ink">最终住宿实付核对</div>
                <div className="mt-0.5 flex items-center gap-1 text-[12.5px] text-ink-2">
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-brand" />
                  <span className="truncate">
                    {selectedHotel.name} · {selectedHotel.commuteLabelZh ?? `步行 ${selectedHotel.walkMinutes} 分钟`}
                  </span>
                </div>
              </div>
              <Button variant="secondary" size="xs" onClick={() => setMapViewport("local")}>
                看会场步行圈
              </Button>
            </div>
            <p className="text-[12.5px] leading-relaxed text-ink-3">
              {selectedHotel.freeCancelNoteZh}；如需拼房分摊，请在免费取消截止日前敲定室友并登记双人护照拼音。
            </p>
            <div className="flex flex-wrap gap-2">
              <Link
                href={`/c/${conf.id}/mates`}
                className="hx-tactile inline-flex h-8 items-center rounded-[9px] border border-line-strong bg-surface px-3 text-[12.5px] font-medium text-ink no-underline hover:bg-subtle"
              >
                确认拼房搭子
              </Link>
              <Link
                href={`/c/${conf.id}/plan`}
                className="hx-tactile inline-flex h-8 items-center gap-1 rounded-[9px] bg-brand px-3.5 text-[12.5px] font-semibold text-white no-underline hover:bg-brand-hover"
              >
                <span>机酒就绪？排参会日程</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </section>
        </div>

        {/* RIGHT COLUMN: Clean Rounded-2xl Hybrid Amap + Esri Map */}
        <div className="lg:sticky lg:top-[84px] has-[.hx-map-fs]:static">
          <HybridRouteMap
            conference={conf}
            selectedRoute={selectedRoute}
            outboundHemisphere={selectedOutboundLeg.route.routingHemisphere}
            returnHemisphere={selectedReturnLeg.route.routingHemisphere}
            direction={mapDirection}
            editingLeg={editingLeg}
            viewport={mapViewport}
            onViewportChange={setMapViewport}
            hotels={allAvailableHotels}
            selectedHotelId={selectedHotel.id}
            onSelectHotel={(id) => {
              setSelectedHotelId(id);
              const h = allAvailableHotels.find((x) => x.id === id);
              if (h) showToast(`已切换锁定酒店为「${h.name}」`);
            }}
            splitRoom={splitRoom}
            roommatesCount={roommatesCount}
            hotelCapUsdApprox={hotelCapUsdApprox}
            fxUsdRate={fxRates.cnyPerUnit.USD}
          />
        </div>
      </div>
      <DocumentPreviewModal
        open={oaPreviewOpen}
        onClose={() => setOaPreviewOpen(false)}
        exportInput={oaExportInput}
        onDownloaded={(fmt, title) =>
          showToast(`已下载 ${fmt === "docx" ? "Word (.docx)" : "PDF (.pdf)"}：${title}`)
        }
      />
    </div>
  );
}
