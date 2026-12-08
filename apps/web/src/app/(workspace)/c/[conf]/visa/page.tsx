"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  CalendarClock,
  CheckCircle2,
  Clock,
  Download,
  Eye,
  FileText,
  LocateFixed,
  MapPin,
  ShieldAlert,
} from "lucide-react";
import {
  CANADA_POST_SUBMISSION_CHECKLIST,
  CHINA_CITIES,
  rankVisaCentersFromOrigin,
  resolveConsulateDistrict,
  resolveVisaWindowPlaybook,
} from "@anchorpass/playbooks";
import { DocumentPreviewModal } from "@/components/DocumentPreviewModal";
import { VisaCenterMap, type VisaOriginPoint } from "@/components/VisaCenterMap";
import { VisaStatusToggle } from "@/components/VisaStatusToggle";
import { VisaUploadPreflightTool } from "@/components/VisaUploadPreflightTool";
import { Button } from "@/components/ui/button";
import { ChecklistItem } from "@/components/ui/checklist-item";
import { CityCombobox } from "@/components/ui/combobox";
import {
  downloadDocumentAsPdf,
  downloadDocumentAsWord,
  type DocumentExportInput,
} from "@/lib/document-export";
import { useTrip } from "@/lib/trip-store";
import { cn } from "@/lib/cn";

export default function Window2VisaWaitingPage() {
  const router = useRouter();
  const {
    intent,
    ctx,
    visaLive,
    destinationIntel,
    visaStatus,
    setVisaStatus,
    selectedHotel,
    selectedRoute,
    routePlan,
    budget,
    identity,
    isPartyMember,
    tripDateRange,
    checkState,
    toggleCheck,
    showToast,
  } = useTrip();
  const conf = ctx.conference;

  // Origin state: defaults to selected university/campus or departure city; user can switch to Browser GPS or manual city!
  const [originOverride, setOriginOverride] = useState<VisaOriginPoint | null>(null);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [selectedCenterId, setSelectedCenterId] = useState<string>("");
  const [previewOpen, setPreviewOpen] = useState(false);

  const defaultOrigin = useMemo<VisaOriginPoint>(() => {
    const hasRealSchool = ctx.policy.scopeLevel === "university" && ctx.policy.id !== "cn-mof-default";
    if (hasRealSchool && ctx.activeCampus) {
      return {
        labelZh: `${ctx.policy.shortNameZh} · ${ctx.activeCampus.nameZh}`,
        cityZh: ctx.activeCampus.cityZh,
        provinceZh: ctx.activeCampus.provinceZh,
        lat: ctx.activeCampus.lat,
        lng: ctx.activeCampus.lng,
        source: "school_campus",
      };
    }
    return {
      labelZh: hasRealSchool ? `${ctx.policy.shortNameZh}（${ctx.departCity.nameZh}）` : `${ctx.departCity.nameZh}出发`,
      cityZh: ctx.departCity.nameZh,
      provinceZh: ctx.departCity.provinceZh,
      lat: ctx.departCity.lat,
      lng: ctx.departCity.lng,
      source: "school_campus",
    };
  }, [ctx.activeCampus, ctx.departCity, ctx.policy]);

  const activeOrigin = originOverride ?? defaultOrigin;

  const consulate = useMemo(
    () => resolveConsulateDistrict(conf.countryCode, activeOrigin.provinceZh),
    [conf.countryCode, activeOrigin.provinceZh]
  );
  const visaPb = useMemo(
    () => resolveVisaWindowPlaybook(conf, consulate.districtNameZh),
    [conf, consulate.districtNameZh]
  );

  const rankedCenters = useMemo(
    () =>
      rankVisaCentersFromOrigin({
        countryCode: conf.countryCode,
        originLat: activeOrigin.lat,
        originLng: activeOrigin.lng,
        originProvinceZh: activeOrigin.provinceZh,
        originCityZh: activeOrigin.cityZh,
      }),
    [activeOrigin.cityZh, activeOrigin.lat, activeOrigin.lng, activeOrigin.provinceZh, conf.countryCode]
  );

  // Always auto-focus the nearest jurisdiction-eligible center whenever origin or country changes
  const originCenterKey = `${conf.countryCode}:${activeOrigin.provinceZh}:${activeOrigin.lat.toFixed(3)},${activeOrigin.lng.toFixed(3)}`;
  useEffect(() => {
    if (rankedCenters.length === 0) {
      setSelectedCenterId("");
      return;
    }
    setSelectedCenterId(rankedCenters[0]!.id);
  }, [originCenterKey, rankedCenters]);

  const activeCenter = useMemo(
    () => rankedCenters.find((c) => c.id === selectedCenterId) ?? rankedCenters[0] ?? null,
    [rankedCenters, selectedCenterId]
  );

  const chinaHolidayAlerts = useMemo(
    () => (destinationIntel?.holidayConflicts ?? []).filter((h) => h.scope === "china_visa_window"),
    [destinationIntel?.holidayConflicts]
  );

  const needsVisa = !ctx.isDomesticChina && !ctx.isOnlineOrTbd && !ctx.isVisaFreeCountry && !visaPb.isVisaFreeOrDomestic;
  const isVisaApproved = needsVisa && visaStatus === "approved";
  const hasVisaMap = rankedCenters.length > 0 && needsVisa;

  const handleRequestGps = () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      showToast("当前浏览器不支持定位，请直接从下拉框选择您所在城市");
      return;
    }
    setGpsLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        // Find nearest Chinese city to infer province/city label accurately
        let nearest = CHINA_CITIES[0]!;
        let minD = Infinity;
        for (const c of CHINA_CITIES) {
          const d = Math.hypot(c.lat - latitude, c.lng - longitude);
          if (d < minD) {
            minD = d;
            nearest = c;
          }
        }
        setOriginOverride({
          labelZh: `实时定位（近${nearest.nameZh}）`,
          cityZh: nearest.nameZh,
          provinceZh: nearest.provinceZh,
          lat: latitude,
          lng: longitude,
          source: "gps",
        });
        setGpsLoading(false);
        showToast(`已获取您的当前位置（近 ${nearest.nameZh}），已重新推荐最近办签点`);
      },
      () => {
        setGpsLoading(false);
        showToast("未能获取浏览器定位权限，您也可以手动切换所在城市");
      },
      { enableHighAccuracy: false, timeout: 8000 }
    );
  };

  const handleManualCityChange = (cityCode: string) => {
    const city = CHINA_CITIES.find((c) => c.code === cityCode);
    if (!city) return;
    setOriginOverride({
      labelZh: `${city.nameZh}（手动选定）`,
      cityZh: city.nameZh,
      provinceZh: city.provinceZh,
      lat: city.lat,
      lng: city.lng,
      source: "manual_city",
    });
    showToast(`已将办签出发位置切换为 ${city.nameZh}（${city.provinceZh}）`);
  };

  const checklistExportInput = useMemo<DocumentExportInput>(
    () => ({
      kind: "visa_checklist_pack",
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
      nearestVisaCenterLabel: activeCenter ? `${activeCenter.nameZh}（${activeCenter.addressZh}）` : undefined,
    }),
    [
      activeCenter,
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

  return (
    <div className="flex flex-col gap-5">
      {/* Calm Editorial Window Header */}
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-surface px-5 py-4 shadow-[var(--sh-sm)]">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-[19px] font-bold tracking-tight text-ink">
              递签提交与审理等待 · 办签路线与节点倒推
            </h1>
            <span className="rounded-full bg-brand-soft px-2.5 py-0.5 text-[12px] font-semibold text-brand">
              {consulate.districtNameZh}
            </span>
            {needsVisa ? (
              <VisaStatusToggle
                value={visaStatus}
                countryLabelZh={ctx.cityStandard.countryNameZh}
                onChange={(next) => {
                  setVisaStatus(next);
                  showToast(
                    next === "approved"
                      ? `已标记为「已办好签证」，可跳过递签直接去定票与路线`
                      : `已切换为「未办好签证」，继续按下方节点倒推递签`
                  );
                }}
              />
            ) : null}
          </div>
          <p className="mt-1 text-[13px] text-ink-2">
            {isVisaApproved
              ? `你已标记为「已办好 ${ctx.cityStandard.countryNameZh} 签证」，可直接跳往第 3 步定票与路线；下方完整使领馆地图与递签时间轴保留供查阅。`
              : "基于所在学校校区或实时定位自动推荐最近办签点，在右侧地图查看大使馆/签证中心实景地址与路线。"}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="num inline-flex items-center gap-1.5 rounded-lg bg-subtle px-3 py-1.5 text-[12.5px] text-ink-2">
            <Clock className="h-3.5 w-3.5 text-brand" />
            <span>{visaLive?.isLiveOfficial ? "官网实时审理" : "周期参考"}</span>
            <strong className="text-ink">
              {visaLive?.processingLabelZh || visaPb.cycleSummaryZh}
            </strong>
          </span>
          <a
            href={visaPb.officialPortalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="hx-tactile inline-flex h-9 items-center gap-1.5 rounded-[10px] bg-brand px-3.5 text-[13px] font-semibold text-white no-underline hover:bg-brand-hover"
          >
            <span>{visaPb.officialPortalLabel}</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
        </div>
      </section>

      {/* Visa Approved Skip-Ahead Banner */}
      {isVisaApproved ? (
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-ok-border bg-ok-bg/70 px-5 py-4">
          <div className="flex min-w-0 items-start gap-2.5">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-ok" />
            <div className="min-w-0">
              <strong className="text-[14.5px] font-bold text-ok">
                已办好 {ctx.cityStandard.countryNameZh} 签证 · 本步骤已完成
              </strong>
              <p className="mt-0.5 text-[13px] leading-relaxed text-ink-2">
                系统已自动免计官方签证费并点亮第 2 步完成标记。你现在可以直接进入定票与路线页锁机票、或转往搭子广场找室友。
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`/c/${conf.id}/trip`}
              className="hx-tactile inline-flex h-9 items-center gap-1.5 rounded-[10px] bg-ok px-4 text-[13px] font-semibold text-white no-underline hover:opacity-95"
            >
              <span>直接去定票与路线</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <button
              type="button"
              onClick={() => {
                setVisaStatus("not_ready");
                showToast("已切回「未办好签证」状态");
              }}
              className="inline-flex h-9 items-center rounded-[10px] border border-ok-border bg-surface px-3 text-[12.5px] font-medium text-ink-2 hover:text-ink"
            >
              改回未办好签证
            </button>
          </div>
        </section>
      ) : null}

      {/* Main Responsive Split: Left Timeline + Centers + Checklist | Right Large Sticky Embassy/VAC Map */}
      <div
        className={cn(
          "grid grid-cols-1 items-start gap-5",
          hasVisaMap && "lg:grid-cols-[minmax(0,520px)_1fr] xl:grid-cols-[minmax(0,560px)_1fr]"
        )}
      >
        {/* LEFT COLUMN */}
        <div className="flex min-w-0 flex-col gap-4">
          {/* Live Official Visa Intelligence Card */}
          {visaLive ? (
            <section className="flex flex-col gap-3 rounded-2xl border border-line bg-surface px-5 py-4 shadow-[var(--sh-sm)]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  {visaLive.isLiveOfficial ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-ok-bg px-2.5 py-0.5 text-[11.5px] font-semibold text-ok">
                      <span className="h-1.5 w-1.5 rounded-full bg-ok" aria-hidden="true" />
                      <span>官网实时接口</span>
                    </span>
                  ) : (
                    <span className="rounded-full bg-brand-soft px-2.5 py-0.5 text-[11.5px] font-semibold text-brand">
                      2026 官方核验
                    </span>
                  )}
                  <strong className="text-[14px] font-bold text-ink">{visaLive.sourceLabelZh}</strong>
                </div>
                <div className="num text-[13.5px] font-bold text-ink">
                  {visaLive.officialFeeLocal}
                  {visaLive.officialFeeCnyEst > 0 ? (
                    <span className="ml-1 text-[12px] font-normal text-ink-2">
                      ≈ ¥{visaLive.officialFeeCnyEst}
                    </span>
                  ) : null}
                </div>
              </div>
              <p className="text-[12.5px] leading-relaxed text-ink-2">{visaLive.policyNoteZh}</p>
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-2.5">
                <span className="text-[11.5px] text-ink-3">
                  清单来源：{visaPb.officialChecklistSourceZh}
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  <Button variant="secondary" size="xs" onClick={() => setPreviewOpen(true)}>
                    <Eye className="h-3.5 w-3.5" />
                    <span>预览核对清单</span>
                  </Button>
                  <Button
                    variant="secondary"
                    size="xs"
                    onClick={() => {
                      void downloadDocumentAsWord(checklistExportInput).then(() =>
                        showToast("已导出官方签证材料核对清单 (.docx)")
                      );
                    }}
                  >
                    <FileText className="h-3.5 w-3.5" />
                    <span>Word</span>
                  </Button>
                  <Button
                    size="xs"
                    onClick={() => {
                      void downloadDocumentAsPdf(checklistExportInput).then(() =>
                        showToast("已导出官方签证材料核对清单 (.pdf)")
                      );
                    }}
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>PDF</span>
                  </Button>
                </div>
              </div>
            </section>
          ) : null}

          {/* Real Nager.Date Holiday Conflict Alert */}
          {chinaHolidayAlerts.length > 0 && !visaPb.isVisaFreeOrDomestic ? (
            <section className="flex flex-col gap-1.5 rounded-2xl border border-err-border bg-err-bg/60 px-4 py-3.5 text-[12.5px]">
              <div className="flex items-center gap-2 font-bold text-err-ink">
                <CalendarClock className="h-4 w-4 shrink-0" />
                <span>实测节假日冲突提醒（Nager.Date 核验）</span>
              </div>
              <div className="flex flex-col gap-1 pl-6 text-ink-2">
                {chinaHolidayAlerts.map((h) => (
                  <div key={`${h.scope}-${h.date}`}>
                    <strong className="num text-ink">{h.date} · {h.localName}</strong>：{h.impactZh}
                  </div>
                ))}
              </div>
            </section>
          ) : null}

          {/* Origin Control + Recommended Nearest Visa Centers Selector */}
          {hasVisaMap ? (
            <section className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-4 shadow-[var(--sh-sm)]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-[14.5px] font-bold text-ink">
                    我的办签起点与就近官方点位推荐
                  </h2>
                  <p className="mt-0.5 text-[12px] text-ink-3">
                    当前起点：<strong className="text-ink">{activeOrigin.labelZh}</strong>（点击下方城市可在右侧地图切换路线）
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleRequestGps}
                  disabled={gpsLoading}
                  className="hx-tactile inline-flex h-8 items-center gap-1 rounded-lg border border-brand/35 bg-brand-soft/60 px-2.5 text-[12px] font-semibold text-brand hover:bg-brand-soft disabled:opacity-60"
                >
                  <LocateFixed className="h-3.5 w-3.5" />
                  <span>{gpsLoading ? "定位中…" : "获取当前定位"}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_auto] sm:items-center">
                <CityCombobox
                  value={
                    CHINA_CITIES.find((c) => c.nameZh === activeOrigin.cityZh.replace(/市$/, ""))?.code ??
                    intent.departCityCode
                  }
                  prefixLabel="或手动切换所在城市："
                  onChange={handleManualCityChange}
                />
                {originOverride ? (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setOriginOverride(null);
                      showToast("已恢复按所选学校/校区位置推荐");
                    }}
                  >
                    恢复学校位置
                  </Button>
                ) : null}
              </div>

              <div className="grid max-h-[260px] grid-cols-1 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
                {rankedCenters.map((center) => {
                  const isActive = activeCenter?.id === center.id;
                  return (
                    <button
                      key={center.id}
                      type="button"
                      onClick={() => setSelectedCenterId(center.id)}
                      className={cn(
                        "hx-tactile flex flex-col gap-1 rounded-xl border p-3 text-left transition-colors",
                        isActive
                          ? "border-brand bg-brand-soft/55 ring-1 ring-brand/20"
                          : "border-line bg-subtle/30 hover:border-line-strong hover:bg-surface"
                      )}
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="flex min-w-0 items-center gap-1 text-[13px] font-bold text-ink">
                          <MapPin className={cn("h-3.5 w-3.5 shrink-0", isActive ? "text-brand" : "text-ink-3")} />
                          <span className="truncate">{center.cityZh} · {center.operatorZh}</span>
                        </span>
                        {center.isRecommended ? (
                          <span className="shrink-0 rounded-full bg-ok-bg px-1.5 py-0.5 text-[10px] font-bold text-ok">
                            推荐最近
                          </span>
                        ) : !center.inJurisdiction ? (
                          <span className="shrink-0 rounded-full bg-warn-bg px-1.5 py-0.5 text-[10px] font-semibold text-warn-ink">
                            跨领区
                          </span>
                        ) : null}
                      </div>
                      <div className="num text-[11.5px] font-semibold text-brand">
                        {center.travelHintZh}
                      </div>
                      <div className="line-clamp-1 text-[11px] text-ink-3">{center.addressZh}</div>
                    </button>
                  );
                })}
              </div>
            </section>
          ) : null}

          {/* Deadline & Official Rule Callout */}
          <section className="flex flex-col gap-1.5 rounded-2xl border border-warn-border bg-warn-bg/60 px-4 py-3.5 text-[12.5px]">
            <div className="flex items-start gap-2 font-semibold text-warn-ink">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
              <span>关键时间提醒：{visaPb.deadlineHintZh}</span>
            </div>
            <p className="pl-6 text-ink-2">{visaPb.fileRuleZh}</p>
          </section>

          {/* 100% Browser-Local Visa Upload Preflight Scanner (Zero file upload to server!) */}
          {needsVisa ? (
            <VisaUploadPreflightTool
              defaultProfile={conf.countryCode === "CA" ? "ircc_secure" : "general_pack"}
            />
          ) : null}

          {/* Clean Vertical Timeline */}
          <div className="relative flex flex-col gap-3.5 pl-6 before:absolute before:top-4 before:bottom-4 before:left-[9px] before:w-[2px] before:bg-line">
            {visaPb.timelineNodes.map((node, idx) => {
              const doneKey = `v2-tl-${conf.id}-${node.id}`;
              const done = Boolean(checkState[doneKey]);
              const isLast = idx === visaPb.timelineNodes.length - 1;

              const badgeCls =
                node.badgeTone === "warn"
                  ? "bg-warn-bg text-warn-ink"
                  : node.badgeTone === "ok"
                    ? "bg-ok-bg text-ok"
                    : node.badgeTone === "brand"
                      ? "bg-brand-soft text-brand"
                      : "bg-subtle text-ink-2";

              return (
                <article
                  key={node.id}
                  className="relative rounded-2xl border border-line bg-surface p-4 shadow-[var(--sh-sm)]"
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      "absolute top-5 -left-[22px] h-3.5 w-3.5 rounded-full border-2 border-surface ring-2",
                      done
                        ? "bg-ok ring-ok/30"
                        : node.badgeTone === "warn"
                          ? "bg-warn ring-warn/30"
                          : "bg-brand ring-brand/30"
                    )}
                  />

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="-ml-3 flex-1">
                      <ChecklistItem
                        checked={done}
                        onToggle={() => toggleCheck(doneKey)}
                        title={<span className="text-[14.5px] font-bold">{node.stepLabel}</span>}
                        className="!py-1"
                      />
                    </div>
                    <span className={cn("rounded-full px-2.5 py-0.5 text-[11px] font-semibold", badgeCls)}>
                      {node.badgeText}
                    </span>
                  </div>

                  <p className="mt-2 text-[13px] leading-relaxed text-ink-2">{node.bodyZh}</p>

                  {node.highlightsZh.length > 0 ? (
                    <ul className="mt-2.5 flex flex-col gap-1 pl-4 text-[12.5px] text-ink-2 list-disc">
                      {node.highlightsZh.map((h) => (
                        <li key={h}>{h}</li>
                      ))}
                    </ul>
                  ) : null}

                  {isLast ? (
                    <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div className="flex flex-col justify-between gap-2.5 rounded-xl border border-ok-border bg-ok-bg/60 p-3.5">
                        <div>
                          <strong className="text-[13px] font-bold text-ok">
                            分支 A · 获批出签（正式买票）
                          </strong>
                          <p className="mt-1 text-[12px] leading-relaxed text-ink-2">
                            {visaPb.approvalBranchZh}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setVisaStatus("approved");
                            showToast(`恭喜出签！已将 ${conf.shortName} 标记为「已办好签证」`);
                            router.push(`/c/${conf.id}/trip`);
                          }}
                          className="hx-tactile inline-flex h-8 w-fit items-center gap-1 rounded-[9px] bg-brand px-3 text-[12px] font-semibold text-white hover:bg-brand-hover"
                        >
                          <span>标记已出签并去定票</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <div className="rounded-xl border border-err-border bg-err-bg/60 p-3.5">
                        <strong className="text-[13px] font-bold text-err-ink">
                          分支 B · 临期未出签 / 无损止损
                        </strong>
                        <p className="mt-1 text-[12px] leading-relaxed text-ink-2">
                          {visaPb.lossCutBranchZh}
                        </p>
                      </div>
                    </div>
                  ) : null}
                </article>
              );
            })}
          </div>

          {/* Canada Post-Submission 5-Evidence Closing Checklist */}
          {conf.countryCode === "CA" ? (
            <section className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-4 shadow-[var(--sh-sm)] sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-[14.5px] font-bold text-ink">
                    网申递交当天 · 5 大必存凭证核对单（DIY 与中介代办通用）
                  </h2>
                  <p className="mt-0.5 text-[12px] text-ink-2">
                    切勿因刚提交显示 <code className="rounded bg-subtle px-1 font-mono text-[11px]">Biometrics: Not applicable</code> 而漏录指纹；拿齐 5 证才算真正闭环。
                  </p>
                </div>
                <span className="num rounded-full bg-brand-soft px-2.5 py-0.5 text-[11.5px] font-semibold text-brand">
                  {CANADA_POST_SUBMISSION_CHECKLIST.filter((e) => checkState[`v2-ca-ev-${conf.id}-${e.id}`]).length} /{" "}
                  {CANADA_POST_SUBMISSION_CHECKLIST.length}
                </span>
              </div>
              <div className="divide-y divide-line">
                {CANADA_POST_SUBMISSION_CHECKLIST.map((ev) => {
                  const key = `v2-ca-ev-${conf.id}-${ev.id}`;
                  return (
                    <ChecklistItem
                      key={ev.id}
                      checked={Boolean(checkState[key])}
                      onToggle={() => toggleCheck(key)}
                      title={
                        <span className="flex flex-wrap items-center gap-1.5 text-[13px] font-semibold">
                          <span>{ev.titleZh}</span>
                          <span className="num rounded bg-subtle px-1.5 py-0.5 font-mono text-[10.5px] text-ink-3">
                            {ev.codeHintEn}
                          </span>
                        </span>
                      }
                      description={`${ev.whyCriticalZh} 行动：${ev.actionZh}`}
                    />
                  );
                })}
              </div>
            </section>
          ) : null}
        </div>

        {/* RIGHT COLUMN: Large Sticky Interactive Embassy / VAC Route Map */}
        {hasVisaMap ? (
          <div className="lg:sticky lg:top-[84px] has-[.hx-map-fs]:static">
            <VisaCenterMap
              countryNameZh={ctx.cityStandard.countryNameZh}
              origin={activeOrigin}
              centers={rankedCenters}
              selectedCenterId={selectedCenterId}
              onSelectCenter={setSelectedCenterId}
              onRequestGps={handleRequestGps}
              gpsLoading={gpsLoading}
              onResetOriginToSchool={
                originOverride
                  ? () => {
                      setOriginOverride(null);
                      showToast("已恢复按所选学校/校区位置规划路线");
                    }
                  : undefined
              }
            />
          </div>
        ) : null}
      </div>

      {/* Footer Step Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <Link
          href={`/c/${conf.id}`}
          className="hx-tactile inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-line-strong bg-surface px-3.5 text-[13px] font-semibold text-ink no-underline hover:bg-subtle"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>返回备料与预算</span>
        </Link>
        <Link
          href={`/c/${conf.id}/trip`}
          className="hx-tactile inline-flex h-9 items-center gap-1.5 rounded-[10px] bg-brand px-4 text-[13px] font-semibold text-white no-underline hover:bg-brand-hover"
        >
          <span>下一步：进入定票与路线</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      <DocumentPreviewModal
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        exportInput={checklistExportInput}
        onDownloaded={(fmt) =>
          showToast(`已导出官方签证材料核对清单 (${fmt === "docx" ? "Word .docx" : "PDF .pdf"})`)
        }
      />
    </div>
  );
}
