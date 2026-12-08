"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  Building2,
  CalendarClock,
  CalendarPlus,
  Check,
  CheckCircle2,
  ChevronDown,
  CreditCard,
  Download,
  ExternalLink,
  Eye,
  FileText,
  Globe,
  Loader2,
  Map as MapIcon,
  MapPin,
  RefreshCw,
  Search,
  ShieldCheck,
  Star,
} from "lucide-react";
import {
  buildOfficialEduFormSearchUrl,
  findOfficialSchoolForms,
  resolveConsulateDistrict,
  resolveVisaWindowPlaybook,
} from "@anchorpass/playbooks";
import { BudgetPanel } from "@/components/BudgetPanel";
import { ConferenceDateRangePicker } from "@/components/ConferenceDateRangePicker";
import { DocumentPreviewModal } from "@/components/DocumentPreviewModal";
import { VenueHotelsMap, type VenueMapHotelPin } from "@/components/VenueHotelsMap";
import { VisaFieldGuidePanel } from "@/components/VisaFieldGuidePanel";
import { VisaStatusToggle } from "@/components/VisaStatusToggle";
import {
  Collapsible,
  PageStageTransition,
  SlidingTabs,
  type SlidingTabItem,
} from "@/components/MotionPrimitives";
import { Button } from "@/components/ui/button";
import { ChecklistItem } from "@/components/ui/checklist-item";
import { CampusSelectorPills } from "@/components/ui/combobox";
import { AppleSwitch } from "@/components/ui/switch";
import {
  downloadDocumentAsPdf,
  downloadDocumentAsWord,
  getSchoolAuxDocCatalog,
  VISA_DOCUMENT_CATALOG,
  type DocumentExportInput,
  type ExportableDocKind,
} from "@/lib/document-export";
import { downloadConferenceCalendar } from "@/lib/ics-export";
import { useOfficialSchoolFormsQuery } from "@/lib/query-provider";
import { useTrip } from "@/lib/trip-store";
import { cn } from "@/lib/cn";

type PrepSubView = "hotels" | "docs" | "forms";
type HotelFilterKey = "all" | "walk10" | "within_cap" | "curated";

function formatCoord(lat: number, lng: number): string {
  const ns = lat >= 0 ? "N" : "S";
  const ew = lng >= 0 ? "E" : "W";
  return `${Math.abs(lat).toFixed(4)}°${ns}, ${Math.abs(lng).toFixed(4)}°${ew}`;
}

export default function Window1PrepBudgetPage() {
  const {
    intent,
    ctx,
    fxRates,
    liveQuotes,
    destinationIntel,
    allAvailableHotels,
    selectedHotel,
    setSelectedHotelId,
    selectedRoute,
    routePlan,
    selectCampus,
    nights,
    roommatesCount,
    splitRoom,
    tripDateRange,
    hasCustomDateRange,
    setTripDateRange,
    resetTripDateRange,
    isPartyMember,
    setIsPartyMember,
    visaStatus,
    setVisaStatus,
    customHotelNightlyCny,
    setCustomHotelNightlyCny,
    budget,
    identity,
    updateIdentity,
    checkState,
    toggleCheck,
    showToast,
  } = useTrip();

  const [subView, setSubView] = useState<PrepSubView>("hotels");
  const [hotelQuery, setHotelQuery] = useState("");
  const [hotelFilter, setHotelFilter] = useState<HotelFilterKey>("all");
  const [hotelMapOpen, setHotelMapOpen] = useState(true);
  const [showAllHotels, setShowAllHotels] = useState(false);
  const [brokenPhotoIds, setBrokenPhotoIds] = useState<Record<string, boolean>>({});
  const [backfillOpen, setBackfillOpen] = useState(Boolean(customHotelNightlyCny));
  const [identityOpen, setIdentityOpen] = useState(false);
  const [docGroupTab, setDocGroupTab] = useState<"core" | "advanced">("core");
  const [previewKind, setPreviewKind] = useState<ExportableDocKind | null>(null);
  const [busyDocKey, setBusyDocKey] = useState<string | null>(null);

  const conf = ctx.conference;
  const isDomestic = ctx.isDomesticChina;
  const needsVisa = !isDomestic && !ctx.isOnlineOrTbd && !ctx.isVisaFreeCountry;
  const isVisaApproved = needsVisa && visaStatus === "approved";
  const hasRealSchool =
    ctx.policy.scopeLevel === "university" && ctx.policy.id !== "cn-mof-default";

  // Multi-campus aware consular district resolution!
  const consulate = useMemo(
    () => resolveConsulateDistrict(conf.countryCode, ctx.effectiveProvinceZh),
    [conf.countryCode, ctx.effectiveProvinceZh]
  );
  const visaPb = useMemo(
    () => resolveVisaWindowPlaybook(conf, consulate.districtNameZh),
    [conf, consulate.districtNameZh]
  );

  // Real verified official .edu.cn school forms directory:
  // Layer 1 (0ms static pre-verified directory) + Layer 2 (real-time live .edu.cn crawler for ALL 1,451 universities!)
  const staticSchoolDir = useMemo(
    () =>
      hasRealSchool
        ? findOfficialSchoolForms(ctx.policy.id, ctx.activeCampus?.id)
        : null,
    [ctx.activeCampus?.id, ctx.policy.id, hasRealSchool]
  );

  const liveFormsQuery = useOfficialSchoolFormsQuery(
    ctx.policy.id,
    ctx.activeCampus?.id,
    hasRealSchool && (!staticSchoolDir || subView === "forms")
  );
  const [liveRefreshBusy, setLiveRefreshBusy] = useState(false);
  const [manualLivePayload, setManualLivePayload] = useState<NonNullable<typeof liveFormsQuery.data> | null>(null);

  const activeLivePayload =
    manualLivePayload &&
    manualLivePayload.schoolId === ctx.policy.id &&
    (manualLivePayload.campusId ?? "") === (ctx.activeCampus?.id ?? "")
      ? manualLivePayload
      : liveFormsQuery.data;

  const officialSchoolDir = activeLivePayload?.directory ?? staticSchoolDir;
  const isLiveDiscoveredDir =
    !staticSchoolDir &&
    Boolean(activeLivePayload?.directory) &&
    (activeLivePayload?.mode === "live_discovered" || activeLivePayload?.mode === "live_portals_only");
  const isScanningLiveForms = hasRealSchool && !officialSchoolDir && (liveFormsQuery.isLoading || liveRefreshBusy);

  const handleForceLiveScan = async () => {
    if (!hasRealSchool || liveRefreshBusy) return;
    setLiveRefreshBusy(true);
    try {
      const qs = new URLSearchParams({
        schoolId: ctx.policy.id,
        refresh: "1",
        ...(ctx.activeCampus?.id ? { campusId: ctx.activeCampus.id } : {}),
      });
      const res = await fetch(`/api/school-forms?${qs.toString()}`);
      if (res.ok) {
        const data = await res.json();
        if (data?.ok) {
          setManualLivePayload(data);
          const count = data.directory?.files?.length ?? 0;
          showToast(
            count > 0
              ? `已实时直连 ${data.rootEduDomain || "本校官网"} 核验到 ${count} 份真实官方表/入口`
              : `已完成 ${data.rootEduDomain || "本校官网"} 实时扫描，已更新最新官网入口`
          );
        }
      }
    } finally {
      setLiveRefreshBusy(false);
    }
  };

  const auxDocsCatalog = useMemo(() => getSchoolAuxDocCatalog(ctx.role), [ctx.role]);

  const regItems = useMemo(
    () =>
      isDomestic
        ? [
            {
              key: `v2-reg-${conf.id}-1`,
              title: `完成官网早鸟注册并保存电子发票（截止 ${conf.earlyBirdDeadline}）`,
              sub: "核对学校开票抬头与税号，保留官方录用通知邮件。",
            },
            {
              key: `v2-reg-${conf.id}-2`,
              title: "锁定免费取消酒店与往返高铁/航班时刻",
              sub: "国内参会无需邀请函办签证，订好可退酒店后即可提交校内出差申请。",
            },
          ]
        : conf.id === "aaai-2027"
          ? [
              {
                key: `v2-reg-${conf.id}-cr`,
                title: "12/14 (AoE) 前在 proceedings.aaai.org 提交 Camera-Ready（非 OpenReview）",
                sub: "正文 7 页 + 致谢/参考文献 ≤ 2 页；禁 Type 3 字体与 \\resizebox；无 Appendix（完整版放 arXiv）。",
              },
              {
                key: `v2-reg-${conf.id}-1`,
                title: `12/15 前完成早鸟注册（学生 $${conf.registrationUsd.studentEarly} 含会员，逾期 +$125）并存「注册 3 件套」`,
                sub: "必存：① Paid Invoice；② 确认邮件打印 PDF（打印前必点「显示图片」出 Logo 与 QR Ticket！）；③ 账户摘要。若付款转圈请先关 VPN。",
              },
              {
                key: `v2-reg-${conf.id}-2`,
                title: "申请官方签证邀请函并逐字核对护照拼音与 27AAAI（严禁私改/PS 邀请函！）",
                sub: "需填免费取消酒店与入住退房日期；如信息有误须走大会官方表单重开。递签拿到 V3 开头 VAN 后务必于 2027-01-10 前报送 AAAI Wufoo 表单。",
              },
            ]
          : [
              {
                key: `v2-reg-${conf.id}-1`,
                title: `完成早鸟注册并保存 Paid Invoice（学生早鸟 $${conf.registrationUsd.studentEarly}）`,
                sub: "外币网关通常只认实体 Visa / Mastercard；若支付页超时请暂时关闭网络代理重试。",
              },
              {
                key: `v2-reg-${conf.id}-2`,
                title: "提交官方签证邀请函申请并核对护照拼音、Paper ID 与准确会期",
                sub: "收到 PDF 后立即核对姓名拼音、场馆地址与会期，发现拼写误差第一时间联系组委会更正，严禁私改官方文件。",
              },
            ],
    [conf.earlyBirdDeadline, conf.id, conf.registrationUsd.studentEarly, isDomestic]
  );

  const mandatoryVisaDocs = useMemo(
    () => visaPb.hardcoreDocs.filter((d) => d.tier === "official_mandatory"),
    [visaPb.hardcoreDocs]
  );
  const supportVisaDocs = useMemo(
    () => visaPb.hardcoreDocs.filter((d) => d.tier === "recommended_support"),
    [visaPb.hardcoreDocs]
  );

  const totalDocsCount = regItems.length + visaPb.hardcoreDocs.length;
  const doneDocsCount =
    regItems.filter((it) => checkState[it.key]).length +
    visaPb.hardcoreDocs.filter((d) => checkState[`v2-visa-doc-${conf.id}-${d.id}`]).length;

  const hotelQuoteMap = useMemo(() => {
    const m = new Map<string, NonNullable<typeof liveQuotes>["hotels"][number]>();
    liveQuotes?.hotels.forEach((h) => m.set(h.hotelId, h));
    return m;
  }, [liveQuotes]);

  // Unified real hotel list: curated conference-area hotels + up to 24 real nearby OSM hotels
  const displayHotels = useMemo(() => {
    const curatedIds = new Set(conf.hotels.map((h) => h.id));
    return allAvailableHotels.map((h) => {
      const q = hotelQuoteMap.get(h.id);
      const refCny = q?.nightlyCnyRef ?? Math.round(h.avgNightlyUsd * fxRates.cnyPerUnit.USD);
      const isCurated = q?.isCurated ?? curatedIds.has(h.id);
      const isWithinCap = refCny <= budget.hotelCapCnyPerNight;
      return {
        id: h.id,
        name: h.name,
        address: q?.address || h.address,
        lat: q?.lat ?? h.lat,
        lng: q?.lng ?? h.lng,
        walkMeters: q?.walkMeters ?? h.walkMeters,
        walkMinutes: q?.walkMinutes ?? h.walkMinutes,
        commuteLabelZh: q?.commuteLabelZh ?? h.commuteLabelZh,
        freeCancelNoteZh: q?.freeCancelNoteZh ?? h.freeCancelNoteZh,
        includesBreakfast: q?.includesBreakfast ?? h.includesBreakfast,
        depositNoteZh: q?.depositNoteZh ?? h.depositNoteZh,
        stars: q?.stars,
        brand: q?.brand,
        website: q?.website,
        photoUrl: q?.photoUrl,
        photoAttribution: q?.photoAttribution,
        isCurated,
        refCny,
        isWithinCap,
        quote: q,
      };
    });
  }, [allAvailableHotels, budget.hotelCapCnyPerNight, conf.hotels, fxRates.cnyPerUnit.USD, hotelQuoteMap]);

  const curatedCount = useMemo(
    () => displayHotels.filter((h) => h.isCurated).length,
    [displayHotels]
  );

  const filteredHotels = useMemo(() => {
    const q = hotelQuery.trim().toLowerCase();
    return displayHotels.filter((h) => {
      if (hotelFilter === "walk10" && h.walkMinutes > 10) return false;
      if (hotelFilter === "within_cap" && !h.isWithinCap) return false;
      if (hotelFilter === "curated" && !h.isCurated) return false;
      if (q) {
        const hay = `${h.name} ${h.address} ${h.brand ?? ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [displayHotels, hotelFilter, hotelQuery]);

  const visibleHotels = useMemo(() => {
    if (showAllHotels || hotelQuery.trim() || hotelFilter !== "all") {
      return filteredHotels;
    }
    return filteredHotels.slice(0, 8);
  }, [filteredHotels, hotelFilter, hotelQuery, showAllHotels]);

  const mapHotelPins = useMemo<VenueMapHotelPin[]>(() => {
    const activeCheckin = tripDateRange.startDate;
    const activeCheckout = tripDateRange.endDate;
    return filteredHotels.map((h) => ({
      id: h.id,
      name: h.name,
      address: h.address,
      lat: h.lat,
      lng: h.lng,
      walkMeters: h.walkMeters,
      walkMinutes: h.walkMinutes,
      nightlyCny: h.refCny,
      isWithinCap: h.isWithinCap,
      isCurated: h.isCurated,
      stars: h.stars,
      website: h.website,
      bookingUrl:
        !hasCustomDateRange && h.quote?.bookingFreeCancelUrl
          ? h.quote.bookingFreeCancelUrl
          : `https://www.booking.com/searchresults.zh-cn.html?ss=${encodeURIComponent(`${h.name}, ${conf.cityEn}`)}&checkin=${activeCheckin}&checkout=${activeCheckout}&nflt=fc%3D2`,
    }));
  }, [conf.cityEn, filteredHotels, hasCustomDateRange, tripDateRange.endDate, tripDateRange.startDate]);

  const subTabItems: ReadonlyArray<SlidingTabItem<PrepSubView>> = useMemo(
    () => [
      {
        id: "hotels",
        label: `${isDomestic || isVisaApproved ? "会场周边酒店" : "免费取消酒店"} (${displayHotels.length})`,
      },
      { id: "docs", label: `注册与官方材料 (${doneDocsCount}/${totalDocsCount})` },
      {
        id: "forms",
        label: officialSchoolDir
          ? `学校官方表与文档 (${officialSchoolDir.files.length + auxDocsCatalog.length})`
          : `学校官方表与文档`,
      },
    ],
    [auxDocsCatalog.length, displayHotels.length, doneDocsCount, isDomestic, isVisaApproved, officialSchoolDir, totalDocsCount]
  );

  const buildExportInput = (kind: ExportableDocKind): DocumentExportInput => ({
    kind,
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
  });

  const previewExportInput = useMemo<DocumentExportInput | null>(
    () => (previewKind ? buildExportInput(previewKind) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      previewKind,
      ctx,
      intent.fundingMode,
      selectedHotel,
      selectedRoute,
      routePlan.routes,
      budget,
      identity,
      isPartyMember,
      tripDateRange.startDate,
      tripDateRange.endDate,
    ]
  );

  const handleQuickExport = async (kind: ExportableDocKind, fmt: "docx" | "pdf", label: string) => {
    const key = `${kind}:${fmt}`;
    setBusyDocKey(key);
    try {
      const payload = buildExportInput(kind);
      if (fmt === "docx") {
        await downloadDocumentAsWord(payload);
        showToast(`已下载 Word 文档：${label} (.docx)`);
      } else {
        await downloadDocumentAsPdf(payload);
        showToast(`已下载 PDF 文档：${label} (.pdf)`);
      }
    } finally {
      setBusyDocKey(null);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      {/* =================================================================
          1. Calm Consumer Trip Context Strip
         ================================================================= */}
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-surface px-5 py-4 shadow-[var(--sh-sm)]">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-[19px] font-bold tracking-tight text-ink">
              {conf.cityZh} · {conf.shortName}
            </h1>
            <ConferenceDateRangePicker
              conference={conf}
              startDate={tripDateRange.startDate}
              endDate={tripDateRange.endDate}
              isCustom={hasCustomDateRange}
              variant="pill"
              onChange={(start, end) => {
                setTripDateRange(start, end);
                showToast(`已更新入住退房日期：${start.slice(5)} – ${end.slice(5)}`);
              }}
              onReset={() => resetTripDateRange()}
            />
            {needsVisa ? (
              <VisaStatusToggle
                value={visaStatus}
                countryLabelZh={ctx.cityStandard.countryNameZh}
                onChange={(next) => {
                  setVisaStatus(next);
                  showToast(
                    next === "approved"
                      ? `已标记 ${conf.shortName} 为「已办好签证」，预算签证费已自动免计`
                      : `已切换 ${conf.shortName} 为「未办好签证」，已恢复递签提醒与签证费估算`
                  );
                }}
              />
            ) : null}
          </div>
          <p className="mt-1 text-[13px] text-ink-2">
            {isDomestic
              ? "国内会议免签：优先锁定会场周边酒店、完成注册发票并推进校内出差审批。"
              : isVisaApproved
                ? "已办好目的国签证：预算已免计签证费，可直接锁定机票与高性价比酒店，无需走递签流程。"
                : "递签前并行窗口：先从会场周边实景酒店锁定免费取消地址，再按官方清单备齐材料并下载本校官方审批表。"}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 text-[12.5px] text-ink-2">
          <span className="num rounded-lg bg-subtle px-2.5 py-1.5">
            早鸟截止 <strong className="text-ink">{conf.earlyBirdDeadline}</strong>
          </span>
          <span
            className="num rounded-lg bg-subtle px-2.5 py-1.5"
            title={`数据来源：${fxRates.sourceLabelZh}（${fxRates.updatedAt}）`}
          >
            {fxRates.source === "live_ecb_frankfurter" ? "ECB 实时" : "实时汇率"} · 1 USD ≈{" "}
            <strong className="text-ink">¥{fxRates.cnyPerUnit.USD.toFixed(2)}</strong>
          </span>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              downloadConferenceCalendar(conf);
              showToast(`已导出 ${conf.shortName} 关键节点日历 (.ics)`);
            }}
          >
            <CalendarPlus className="h-3.5 w-3.5" />
            <span>导出日历</span>
          </Button>
        </div>
      </section>

      {/* Visa Approved Fast-Track Strip */}
      {isVisaApproved ? (
        <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-ok-border bg-ok-bg/60 px-5 py-3.5 text-[13px]">
          <div className="flex min-w-0 items-center gap-2.5">
            <CheckCircle2 className="h-4.5 w-4.5 shrink-0 text-ok" />
            <div className="min-w-0 text-ink-2">
              <strong className="text-ok">已办好 {ctx.cityStandard.countryNameZh} 签证：</strong>
              右侧总预算已自动免计官方签证费（¥0），可跳过第 2 步递签等待，直接锁定机票与会场周边酒店。
            </div>
          </div>
          <Link
            href={`/c/${conf.id}/trip`}
            className="hx-tactile inline-flex h-8 shrink-0 items-center gap-1 rounded-lg bg-ok px-3 text-[12.5px] font-semibold text-white no-underline hover:opacity-95"
          >
            <span>跳过递签，去定票与路线</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </section>
      ) : null}

      {/* Real Nager.Date Holiday Conflict Strip */}
      {destinationIntel && destinationIntel.holidayConflicts.length > 0 ? (
        <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-warn-border bg-warn-bg/65 px-5 py-3.5 text-[13px]">
          <div className="flex min-w-0 items-start gap-2.5">
            <CalendarClock className="mt-0.5 h-4 w-4 shrink-0 text-warn-ink" />
            <div className="min-w-0 leading-relaxed text-ink-2">
              <strong className="text-warn-ink">节假日排期实测提醒：</strong>
              {destinationIntel.holidayConflicts.slice(0, 2).map((h, i, arr) => (
                <span key={`${h.scope}-${h.date}`}>
                  {i > 0 ? "；" : ""}
                  <span className="num font-semibold text-ink">
                    {h.date} {h.localName}
                  </span>{" "}
                  — {h.impactZh.replace(/[。；;]+$/, "")}
                  {i === arr.length - 1 ? "。" : ""}
                </span>
              ))}
            </div>
          </div>
          <span className="shrink-0 rounded-full bg-surface px-2.5 py-0.5 text-[11px] font-medium text-ink-3 ring-1 ring-line">
            Nager.Date 实时核验
          </span>
        </section>
      ) : null}

      {/* =================================================================
          2. 2-Column Workspace Split (Expanded canvas up to 1440px)
         ================================================================= */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[1fr_348px]">
        {/* LEFT COLUMN */}
        <div className="flex min-w-0 flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <SlidingTabs
              items={subTabItems}
              value={subView}
              onChange={setSubView}
              layoutId="hx-v3-prep-sub"
              ariaLabel="备料子视图切换"
              className="seg-group"
              buttonStyle={{ padding: "6px 14px", fontSize: 13 }}
            />

            {!isDomestic ? (
              <Link
                href={`/c/${conf.id}/cards`}
                className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-ink-2 no-underline transition-colors hover:text-brand"
              >
                <CreditCard className="h-3.5 w-3.5" />
                <span>没有外币卡？去外币卡专区</span>
              </Link>
            ) : null}
          </div>

          <PageStageTransition transitionKey={subView} direction={0}>
            {/* ===========================================================
                SUB-VIEW A: Expanded Real Hotels + Interactive Venue Map
                (Zero fake stock room photos!)
               =========================================================== */}
            {subView === "hotels" ? (
              <div className="flex flex-col gap-4">
                {/* Real Data Provenance + Search & Filter Toolbar */}
                <div className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-4 shadow-[var(--sh-sm)]">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-ink-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 rounded-full bg-ok-bg px-2.5 py-0.5 text-[11px] font-semibold text-ok">
                        <ShieldCheck className="h-3.5 w-3.5" />
                        <span>真实地理数据 · 共 {displayHotels.length} 家酒店</span>
                      </span>
                      {liveQuotes ? (
                        <span className="text-ink-3">
                          来源：{liveQuotes.dataSources.join(" · ")}
                        </span>
                      ) : null}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setHotelMapOpen((v) => !v)}
                        className={cn(
                          "hx-tactile inline-flex h-7 items-center gap-1.5 rounded-lg border px-2.5 text-[12px] font-semibold transition-colors",
                          hotelMapOpen
                            ? "border-brand bg-brand-soft text-brand"
                            : "border-line-strong bg-surface text-ink hover:bg-subtle"
                        )}
                      >
                        <MapIcon className="h-3.5 w-3.5" />
                        <span>{hotelMapOpen ? "收起酒店地图" : "展开实景酒店地图"}</span>
                      </button>
                      <a
                        href={
                          hasCustomDateRange || !liveQuotes?.cityBookingUrl
                            ? `https://www.booking.com/searchresults.zh-cn.html?ss=${encodeURIComponent(`${conf.venueName}, ${conf.cityEn}`)}&checkin=${tripDateRange.startDate}&checkout=${tripDateRange.endDate}&nflt=fc%3D2`
                            : liveQuotes.cityBookingUrl
                        }
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-brand no-underline hover:underline"
                      >
                        <span>Booking 查全城实时价</span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </a>
                    </div>
                  </div>

                  {/* Search & Filter Row */}
                  <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="relative flex-1">
                      <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-ink-3" />
                      <input
                        type="search"
                        value={hotelQuery}
                        onChange={(e) => setHotelQuery(e.target.value)}
                        placeholder={`搜索 ${conf.cityZh} 酒店名称、街道或连锁品牌…`}
                        className="h-9 w-full rounded-xl border border-line-strong bg-subtle/40 pr-3 pl-9 text-[13px] text-ink outline-none placeholder:text-ink-3 focus:border-brand focus:bg-surface focus:ring-2 focus:ring-brand-soft"
                      />
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {(
                        [
                          { id: "all" as const, label: `全部 (${displayHotels.length})` },
                          { id: "walk10" as const, label: "步行 ≤ 10 分钟" },
                          { id: "within_cap" as const, label: "单住差标内" },
                          ...(curatedCount > 0
                            ? [{ id: "curated" as const, label: `核心核验 (${curatedCount})` }]
                            : []),
                        ] as const
                      ).map((f) => (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => setHotelFilter(f.id)}
                          className={cn(
                            "hx-tactile h-8 rounded-lg border px-2.5 text-[12px] font-medium transition-colors",
                            hotelFilter === f.id
                              ? "border-brand bg-brand-soft font-semibold text-brand"
                              : "border-line bg-surface text-ink-2 hover:bg-subtle"
                          )}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Interactive Venue Hotels Map (with 1-click Fullscreen Expand) */}
                {hotelMapOpen && mapHotelPins.length > 0 ? (
                  <VenueHotelsMap
                    conference={conf}
                    hotels={mapHotelPins}
                    selectedHotelId={selectedHotel.id}
                    splitRoom={splitRoom}
                    roommatesCount={roommatesCount}
                    onSelectHotel={(id) => {
                      setSelectedHotelId(id);
                      setCustomHotelNightlyCny(null);
                      const target = displayHotels.find((x) => x.id === id);
                      if (target) {
                        showToast(`已选中「${target.name}」并同步右侧预算`);
                      }
                    }}
                  />
                ) : null}

                {/* Hotel Cards List */}
                {visibleHotels.length === 0 ? (
                  <div className="rounded-2xl border border-line bg-surface p-8 text-center">
                    <p className="text-[14px] font-semibold text-ink">当前筛选条件下暂无匹配酒店</p>
                    <p className="mt-1 text-[12.5px] text-ink-3">
                      可清空搜索词或切换为「全部」查看会场周边全部 {displayHotels.length} 家实景定位酒店。
                    </p>
                    <Button
                      size="sm"
                      variant="secondary"
                      className="mt-3"
                      onClick={() => {
                        setHotelQuery("");
                        setHotelFilter("all");
                      }}
                    >
                      重置筛选条件
                    </Button>
                  </div>
                ) : (
                  visibleHotels.map((h) => {
                    const q = h.quote;
                    const displayNightCny = Math.round(h.refCny / Math.max(1, roommatesCount));
                    const isPicked = selectedHotel.id === h.id && customHotelNightlyCny === null;
                    const hasVerifiedRealPhoto = Boolean(h.photoUrl && !brokenPhotoIds[h.id]);

                    const activeCheckin = tripDateRange.startDate;
                    const activeCheckout = tripDateRange.endDate;
                    const bookingUrl =
                      !hasCustomDateRange && q?.bookingFreeCancelUrl
                        ? q.bookingFreeCancelUrl
                        : `https://www.booking.com/searchresults.zh-cn.html?ss=${encodeURIComponent(`${h.name}, ${conf.cityEn}`)}&checkin=${activeCheckin}&checkout=${activeCheckout}&nflt=fc%3D2`;
                    const ctripUrl =
                      !hasCustomDateRange && q?.ctripHotelUrl
                        ? q.ctripHotelUrl
                        : `https://www.trip.com/hotels/list?cityName=${encodeURIComponent(conf.cityEn)}&checkin=${activeCheckin}&checkout=${activeCheckout}&freeCancel=1&keyword=${encodeURIComponent(h.name)}`;

                    return (
                      <article
                        key={h.id}
                        className={cn(
                          "group flex flex-col overflow-hidden rounded-2xl border bg-surface shadow-[var(--sh-sm)] transition-[border-color,box-shadow] duration-200 sm:flex-row",
                          isPicked
                            ? "border-brand ring-1 ring-brand/25 shadow-[var(--sh-md)]"
                            : "border-line hover:border-line-strong hover:shadow-[var(--sh-md)]"
                        )}
                      >
                        {/* Left Visual Slot: ONLY real Wikimedia photo if verified; otherwise clean Real Geo Card (Zero fake stock photos!) */}
                        {hasVerifiedRealPhoto ? (
                          <div className="relative h-44 w-full shrink-0 overflow-hidden bg-subtle sm:h-auto sm:w-[220px]">
                            <img
                              src={h.photoUrl}
                              alt={`${h.name} 实景外观`}
                              loading="lazy"
                              onError={() =>
                                setBrokenPhotoIds((prev) => ({ ...prev, [h.id]: true }))
                              }
                              className="h-full w-full object-cover transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:scale-[1.03]"
                            />
                            <span className="absolute right-2 bottom-2 rounded-md bg-slate-950/70 px-2 py-0.5 text-[10px] font-medium text-white backdrop-blur-sm">
                              {h.photoAttribution || "Wikimedia 实景"}
                            </span>
                            {isPicked ? (
                              <span className="absolute top-3 left-3 inline-flex items-center gap-1 rounded-full bg-brand px-2.5 py-0.5 text-[11px] font-semibold text-white shadow-sm">
                                <Check className="h-3 w-3" strokeWidth={2.4} />
                                <span>已计入预算</span>
                              </span>
                            ) : h.isCurated ? (
                              <span className="absolute top-3 left-3 rounded-full bg-slate-950/70 px-2.5 py-0.5 text-[10.5px] font-semibold text-white backdrop-blur-sm">
                                核验精选
                              </span>
                            ) : null}
                          </div>
                        ) : (
                          <div className="relative flex min-h-[146px] w-full shrink-0 flex-col justify-between bg-gradient-to-br from-subtle via-subtle/70 to-brand-soft/45 p-4 sm:w-[220px]">
                            <div className="flex flex-wrap items-center justify-between gap-1.5">
                              {isPicked ? (
                                <span className="inline-flex items-center gap-1 rounded-full bg-brand px-2.5 py-0.5 text-[11px] font-semibold text-white">
                                  <Check className="h-3 w-3" strokeWidth={2.4} />
                                  <span>已计入预算</span>
                                </span>
                              ) : h.isCurated ? (
                                <span className="rounded-full bg-surface px-2.5 py-0.5 text-[10.5px] font-semibold text-brand ring-1 ring-brand/25">
                                  核心核验酒店
                                </span>
                              ) : (
                                <span className="rounded-full bg-surface px-2.5 py-0.5 text-[10.5px] font-semibold text-ink-2 ring-1 ring-line">
                                  OSM 实景定位
                                </span>
                              )}
                              {h.stars ? (
                                <span className="inline-flex items-center gap-0.5 rounded-full bg-warn-bg px-2 py-0.5 text-[10.5px] font-bold text-warn-ink">
                                  <Star className="h-3 w-3 fill-current" />
                                  <span>{h.stars}</span>
                                </span>
                              ) : null}
                            </div>

                            <div className="my-2">
                              <div className="num text-[21px] font-extrabold tracking-tight text-ink">
                                步行 {h.walkMinutes} 分钟
                              </div>
                              <div className="num mt-0.5 text-[12px] font-medium text-ink-2">
                                距主会场约 {h.walkMeters >= 1000 ? `${(h.walkMeters / 1000).toFixed(2)} km` : `${h.walkMeters} m`}
                              </div>
                            </div>

                            <div className="flex flex-col gap-1 text-[11px] text-ink-3">
                              {h.brand ? (
                                <span className="inline-flex items-center gap-1 truncate font-medium text-ink-2">
                                  <Building2 className="h-3 w-3 shrink-0 text-brand" />
                                  <span className="truncate">{h.brand}</span>
                                </span>
                              ) : null}
                              <span className="num truncate font-mono text-[10.5px]">
                                {formatCoord(h.lat, h.lng)}
                              </span>
                            </div>
                          </div>
                        )}

                        {/* Hotel Details & Right Price Column */}
                        <div className="flex min-w-0 flex-1 flex-col justify-between gap-4 p-4 sm:flex-row sm:p-5">
                          <div className="flex min-w-0 flex-1 flex-col justify-between gap-2.5">
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <h2 className="text-[16px] font-bold leading-snug text-ink">
                                  {h.name}
                                </h2>
                                {h.isWithinCap ? (
                                  <span className="rounded-full bg-ok-bg px-2 py-0.5 text-[10.5px] font-semibold text-ok">
                                    单住差标内
                                  </span>
                                ) : null}
                              </div>
                              <div className="mt-1 flex items-center gap-1.5 text-[12.5px] text-ink-3">
                                <MapPin className="h-3.5 w-3.5 shrink-0" />
                                <span className="truncate">
                                  {h.commuteLabelZh ?? `步行约 ${h.walkMinutes} 分钟`} · {h.address}
                                </span>
                              </div>
                            </div>

                            <div className="flex flex-col gap-1 text-[12.5px]">
                              <div className="flex items-center gap-1.5 font-medium text-ok">
                                <Check className="h-3.5 w-3.5 shrink-0" strokeWidth={2.2} />
                                <span>{h.freeCancelNoteZh}</span>
                              </div>
                              {h.includesBreakfast ? (
                                <div className="flex items-center gap-1.5 text-ink-2">
                                  <Check className="h-3.5 w-3.5 shrink-0 text-ok" strokeWidth={2.2} />
                                  <span>含双人早餐 · 递签零扣款风险</span>
                                </div>
                              ) : (
                                <div className="text-ink-3">{h.depositNoteZh}</div>
                              )}
                            </div>

                            {/* Quiet Secondary External Links */}
                            <div className="flex flex-wrap items-center gap-3 pt-1 text-[12.5px]">
                              <a
                                href={bookingUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 font-semibold text-brand no-underline hover:underline"
                              >
                                <span>Booking 查实价</span>
                                <ArrowUpRight className="h-3.5 w-3.5" />
                              </a>
                              <a
                                href={ctripUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 font-medium text-ink-2 no-underline hover:text-ink hover:underline"
                              >
                                <span>携程查房</span>
                                <ArrowUpRight className="h-3.5 w-3.5" />
                              </a>
                              {h.website ? (
                                <a
                                  href={h.website}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 font-medium text-ink-2 no-underline hover:text-ink hover:underline"
                                >
                                  <Globe className="h-3.5 w-3.5" />
                                  <span>酒店官网</span>
                                </a>
                              ) : null}
                            </div>
                          </div>

                          {/* Right-Aligned Price & Single Primary Action */}
                          <div className="flex flex-row items-end justify-between border-t border-line pt-3 sm:w-[156px] sm:flex-col sm:border-t-0 sm:border-l sm:pt-0 sm:pl-4">
                            <div className="sm:text-right">
                              <div className="text-[11px] text-ink-3">
                                {q?.isLivePrice
                                  ? "实时免费取消价"
                                  : roommatesCount > 1
                                    ? `${roommatesCount} 人拼房人均`
                                    : "实时汇率参考"}
                              </div>
                              <div className="num mt-0.5 text-[22px] font-bold tracking-tight text-ink">
                                ¥{displayNightCny.toLocaleString("en-US")}
                              </div>
                              <div className="num text-[11.5px] text-ink-3">
                                {nights} 晚约 ¥{(displayNightCny * nights).toLocaleString("en-US")}
                              </div>
                            </div>

                            <Button
                              size="sm"
                              variant={isPicked ? "soft" : "primary"}
                              className="sm:w-full"
                              onClick={() => {
                                setSelectedHotelId(h.id);
                                setCustomHotelNightlyCny(null);
                                showToast(`已按「${h.name}」同步右侧总预算与地图标注`);
                              }}
                            >
                              {isPicked ? "当前选中" : "选入预算"}
                            </Button>
                          </div>
                        </div>
                      </article>
                    );
                  })
                )}

                {/* Expand All Real Hotels Toggle */}
                {!showAllHotels &&
                !hotelQuery.trim() &&
                hotelFilter === "all" &&
                filteredHotels.length > visibleHotels.length ? (
                  <Button
                    variant="secondary"
                    className="w-full"
                    onClick={() => setShowAllHotels(true)}
                  >
                    <span>
                      展开全部 {filteredHotels.length} 家会场周边实景酒店（还有{" "}
                      {filteredHotels.length - visibleHotels.length} 家）
                    </span>
                    <ChevronDown className="h-4 w-4" />
                  </Button>
                ) : null}

                {/* Progressive Disclosure: Actual Locked Price Backfill */}
                <div className="rounded-2xl border border-line bg-surface px-5 py-3.5 shadow-[var(--sh-sm)]">
                  <button
                    type="button"
                    aria-expanded={backfillOpen}
                    onClick={() => setBackfillOpen((v) => !v)}
                    className="flex w-full items-center justify-between gap-2 text-left text-[13.5px] font-medium text-ink"
                  >
                    <span>
                      已在 Booking / 携程锁好免费取消房？
                      <span className="ml-1.5 text-brand">回填真实单晚成交价</span>
                    </span>
                    <ChevronDown
                      className={cn(
                        "h-4 w-4 text-ink-3 transition-transform duration-200",
                        backfillOpen && "rotate-180"
                      )}
                    />
                  </button>

                  <Collapsible open={backfillOpen}>
                    <div className="mt-3.5 flex flex-wrap items-center gap-3 border-t border-line pt-3.5">
                      <label htmlFor="v3-hotel-backfill" className="text-[13px] text-ink-2">
                        实际每晚整房含税价（¥）：
                      </label>
                      <input
                        id="v3-hotel-backfill"
                        type="number"
                        min={0}
                        step={10}
                        placeholder={String(budget.hotelRoomNightlyCny)}
                        value={customHotelNightlyCny ?? ""}
                        onChange={(e) => {
                          const trimmed = e.target.value.trim();
                          if (trimmed === "") {
                            setCustomHotelNightlyCny(null);
                            return;
                          }
                          const raw = Number(trimmed);
                          setCustomHotelNightlyCny(Number.isFinite(raw) && raw >= 0 ? raw : null);
                        }}
                        className="num h-9 w-32 rounded-[9px] border border-line-strong bg-surface px-3 text-[13.5px] font-semibold text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand-soft"
                      />
                      {customHotelNightlyCny !== null ? (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setCustomHotelNightlyCny(null)}
                        >
                          恢复参考价
                        </Button>
                      ) : (
                        <span className="text-[12px] text-ink-3">
                          输入后立即覆盖估算并更新右侧账单
                        </span>
                      )}
                    </div>
                  </Collapsible>
                </div>
              </div>
            ) : null}

            {/* ===========================================================
                SUB-VIEW B: Authoritative Official Visa Checklist + Word/PDF Center
                (Zero invented "高权重" tags, Zero raw <pre> walls!)
               =========================================================== */}
            {subView === "docs" ? (
              <div className="flex flex-col gap-5">
                {/* 1. Conference Registration & Official Invitation */}
                <section className="rounded-2xl border border-line bg-surface p-5 shadow-[var(--sh-sm)]">
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2 px-1">
                    <h2 className="text-[15.5px] font-bold text-ink">会议注册与官方邀请函</h2>
                    <span className="text-[12px] text-ink-3">
                      建议在订好免费取消酒店后立即推进
                    </span>
                  </div>
                  <div className="divide-y divide-line">
                    {regItems.map((it) => (
                      <ChecklistItem
                        key={it.key}
                        checked={Boolean(checkState[it.key])}
                        onToggle={() => toggleCheck(it.key)}
                        title={it.title}
                        description={it.sub}
                      />
                    ))}
                  </div>
                </section>

                {/* 2. Authoritative Embassy-Verified Checklist */}
                <section className="rounded-2xl border border-line bg-surface p-5 shadow-[var(--sh-sm)]">
                  <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-[15.5px] font-bold text-ink">
                          {isDomestic
                            ? "国内参会证件核对"
                            : `${ctx.cityStandard.countryNameZh}官方签证材料清单（${consulate.districtNameZh}）`}
                        </h2>
                        <span className="inline-flex items-center gap-1 rounded-full bg-ok-bg px-2 py-0.5 text-[11px] font-semibold text-ok">
                          <ShieldCheck className="h-3 w-3" />
                          <span>官方口径核验</span>
                        </span>
                      </div>
                      <p className="mt-1 text-[12.5px] leading-relaxed text-ink-2">
                        {visaPb.fileRuleZh}
                      </p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-3 text-[12px]">
                        <a
                          href={visaPb.officialChecklistUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-semibold text-brand no-underline hover:underline"
                        >
                          <span>权威依据：{visaPb.officialChecklistSourceZh}</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                        {!isDomestic ? (
                          <Link
                            href={`/c/${conf.id}/visa`}
                            className="inline-flex items-center gap-1 font-semibold text-ink-2 no-underline hover:text-brand"
                          >
                            <span>查看使领馆地图与办签路线</span>
                            <ArrowRight className="h-3.5 w-3.5" />
                          </Link>
                        ) : null}
                      </div>
                    </div>
                  </div>

                  {/* Group 1: Official Mandatory Items */}
                  <div className="mt-4">
                    <div className="mb-2 flex items-center justify-between gap-2 rounded-lg bg-brand-soft/60 px-3 py-1.5">
                      <span className="text-[12.5px] font-bold text-brand">
                        一、目的国官方必交项（共 {mandatoryVisaDocs.length} 项）
                      </span>
                      <span className="text-[11.5px] text-ink-3">缺项可能导致拒收或拒签</span>
                    </div>
                    <div className="divide-y divide-line">
                      {mandatoryVisaDocs.map((doc) => {
                        const key = `v2-visa-doc-${conf.id}-${doc.id}`;
                        const checked = Boolean(checkState[key]);
                        return (
                          <div key={doc.id} className="flex items-start gap-3 py-3.5">
                            <button
                              type="button"
                              role="checkbox"
                              aria-checked={checked}
                              aria-label={`标记 ${doc.titleZh}`}
                              onClick={() => toggleCheck(key)}
                              className={cn(
                                "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-[1.5px] transition-colors",
                                checked
                                  ? "border-brand bg-brand text-white"
                                  : "border-line-strong bg-surface hover:border-brand"
                              )}
                            >
                              {checked ? <Check className="h-3 w-3" strokeWidth={2.6} /> : null}
                            </button>
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span
                                  className={cn(
                                    "text-[14px] font-semibold leading-snug",
                                    checked ? "text-ink-3 line-through" : "text-ink"
                                  )}
                                >
                                  {doc.titleZh}
                                </span>
                                <span className="rounded-full bg-brand-soft px-2 py-0.5 text-[10.5px] font-semibold text-brand">
                                  官方必交
                                </span>
                                {doc.officialCode ? (
                                  <span className="num rounded-md bg-subtle px-1.5 py-0.5 font-mono text-[11px] font-semibold text-ink-2">
                                    {doc.officialCode}
                                  </span>
                                ) : null}
                              </div>
                              <p className="mt-1 text-[12.5px] leading-relaxed text-ink-2">
                                {doc.detailZh}
                              </p>
                              {doc.cautionZh ? (
                                <div className="mt-2 flex items-start gap-1.5 rounded-lg border border-warn-border bg-warn-bg/55 px-2.5 py-1.5 text-[12px] text-warn-ink">
                                  <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                                  <span>{doc.cautionZh}</span>
                                </div>
                              ) : null}
                              <div className="mt-1.5 text-[11.5px]">
                                <a
                                  href={doc.sourceUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-ink-3 no-underline hover:text-brand hover:underline"
                                >
                                  <span>出处：{doc.sourceRefZh}</span>
                                  <ArrowUpRight className="h-3 w-3" />
                                </a>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Group 2: Recommended Support Items for Academic Students/Faculty */}
                  {supportVisaDocs.length > 0 ? (
                    <div className="mt-5">
                      <div className="mb-2 flex items-center justify-between gap-2 rounded-lg bg-subtle px-3 py-1.5">
                        <span className="text-[12.5px] font-bold text-ink">
                          二、本硕博 / 学术参会补充参考项（共 {supportVisaDocs.length} 项）
                        </span>
                        <span className="text-[11.5px] text-ink-3">按个人情况选附，增强行程与归国可信度</span>
                      </div>
                      <div className="divide-y divide-line">
                        {supportVisaDocs.map((doc) => {
                          const key = `v2-visa-doc-${conf.id}-${doc.id}`;
                          const checked = Boolean(checkState[key]);
                          return (
                            <div key={doc.id} className="flex items-start gap-3 py-3.5">
                              <button
                                type="button"
                                role="checkbox"
                                aria-checked={checked}
                                aria-label={`标记 ${doc.titleZh}`}
                                onClick={() => toggleCheck(key)}
                                className={cn(
                                  "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-[1.5px] transition-colors",
                                  checked
                                    ? "border-brand bg-brand text-white"
                                    : "border-line-strong bg-surface hover:border-brand"
                                )}
                              >
                                {checked ? <Check className="h-3 w-3" strokeWidth={2.6} /> : null}
                              </button>
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span
                                    className={cn(
                                      "text-[14px] font-medium leading-snug",
                                      checked ? "text-ink-3 line-through" : "text-ink"
                                    )}
                                  >
                                    {doc.titleZh}
                                  </span>
                                  <span className="rounded-full bg-subtle px-2 py-0.5 text-[10.5px] font-medium text-ink-2">
                                    补充参考
                                  </span>
                                  {doc.officialCode ? (
                                    <span className="num rounded-md bg-subtle px-1.5 py-0.5 font-mono text-[11px] text-ink-3">
                                      {doc.officialCode}
                                    </span>
                                  ) : null}
                                </div>
                                <p className="mt-1 text-[12.5px] leading-relaxed text-ink-2">
                                  {doc.detailZh}
                                </p>
                                {doc.cautionZh ? (
                                  <div className="mt-2 flex items-start gap-1.5 rounded-lg border border-warn-border bg-warn-bg/55 px-2.5 py-1.5 text-[12px] text-warn-ink">
                                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                                    <span>{doc.cautionZh}</span>
                                  </div>
                                ) : null}
                                <div className="mt-1.5 text-[11.5px]">
                                  <a
                                    href={doc.sourceUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 text-ink-3 no-underline hover:text-brand hover:underline"
                                  >
                                    <span>参考依据：{doc.sourceRefZh}</span>
                                    <ArrowUpRight className="h-3 w-3" />
                                  </a>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ) : null}
                </section>

                {/* 3. Visual Word (.docx) & PDF (.pdf) Document Export Center (Replaces raw <pre> dumps!) */}
                {!isDomestic ? (
                  <section className="rounded-2xl border border-line bg-surface p-5 shadow-[var(--sh-sm)]">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h2 className="text-[15.5px] font-bold text-ink">
                          可下载签证参考文档（标准 Word .docx &amp; PDF .pdf）
                        </h2>
                        <p className="mt-1 text-[12.5px] text-ink-2">
                          所有说明信、英文行程单与核对清单均可直接预览 A4 排版，并导出为可编辑 Word (`.docx`) 或直接打印/上传的 PDF (`.pdf`)。最终提交请以您的真实信息及官方最新要求为准。
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setIdentityOpen((v) => !v)}
                        className="hx-tactile inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-line-strong bg-surface px-3 text-[12px] font-semibold text-ink hover:bg-subtle"
                      >
                        <span>{identityOpen ? "收起个人信息填项" : "填入姓名/论文号自动写入文档"}</span>
                        <ChevronDown
                          className={cn(
                            "h-3.5 w-3.5 text-ink-3 transition-transform duration-200",
                            identityOpen && "rotate-180"
                          )}
                        />
                      </button>
                    </div>

                    <Collapsible open={identityOpen}>
                      <div className="mt-3.5 grid grid-cols-1 gap-2.5 rounded-xl border border-line bg-subtle/40 p-3.5 sm:grid-cols-3">
                        <input
                          className="field"
                          placeholder="本人中文名（仅存本机）"
                          value={identity.fullNameZh}
                          onChange={(e) => updateIdentity({ fullNameZh: e.target.value })}
                        />
                        <input
                          className="field"
                          placeholder="护照拼音（如 ZHANG San）"
                          value={identity.fullNameEn}
                          onChange={(e) => updateIdentity({ fullNameEn: e.target.value })}
                        />
                        <input
                          className="field"
                          placeholder="Paper ID（如 #33032）"
                          value={identity.paperId}
                          onChange={(e) => updateIdentity({ paperId: e.target.value })}
                        />
                        <input
                          className="field"
                          placeholder="录用论文标题"
                          value={identity.paperTitle}
                          onChange={(e) => updateIdentity({ paperTitle: e.target.value })}
                        />
                        <input
                          className="field"
                          placeholder="导师姓名"
                          value={identity.advisorName || ""}
                          onChange={(e) => updateIdentity({ advisorName: e.target.value })}
                        />
                        <input
                          className="field"
                          placeholder="课题经费号（选填）"
                          value={identity.grantCode || ""}
                          onChange={(e) => updateIdentity({ grantCode: e.target.value })}
                        />
                      </div>
                    </Collapsible>

                    {/* Group Switcher: Core 4 vs Advanced Student/Sponsor/Agency 4 (zero scroll bloat!) */}
                    <div className="mt-4 flex flex-wrap items-center gap-1.5">
                      {(
                        [
                          {
                            id: "core" as const,
                            label: `核心必用文档 (${VISA_DOCUMENT_CATALOG.filter((d) => (d.group ?? "core") === "core").length})`,
                          },
                          {
                            id: "advanced" as const,
                            label: `父母资助 / 资金链 / 实习 / 中介红线 (${VISA_DOCUMENT_CATALOG.filter((d) => d.group === "advanced").length})`,
                          },
                        ] as const
                      ).map((tab) => (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setDocGroupTab(tab.id)}
                          className={cn(
                            "hx-tactile h-8 rounded-lg border px-3 text-[12px] font-semibold transition-colors",
                            docGroupTab === tab.id
                              ? "border-brand bg-brand-soft text-brand"
                              : "border-line bg-subtle/40 text-ink-2 hover:bg-subtle hover:text-ink"
                          )}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>

                    <div className="mt-3 grid grid-cols-1 gap-3">
                      {VISA_DOCUMENT_CATALOG.filter(
                        (d) => (d.group ?? "core") === docGroupTab
                      ).map((doc) => {
                        const busyDocx = busyDocKey === `${doc.kind}:docx`;
                        const busyPdf = busyDocKey === `${doc.kind}:pdf`;
                        return (
                          <div
                            key={doc.kind}
                            className="flex flex-col justify-between gap-3 rounded-xl border border-line bg-subtle/35 p-4 sm:flex-row sm:items-center"
                          >
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="rounded-md bg-brand-soft px-2 py-0.5 text-[11px] font-semibold text-brand">
                                  {doc.badgeZh}
                                </span>
                                <h3 className="text-[14px] font-bold text-ink">{doc.titleZh}</h3>
                              </div>
                              <p className="mt-1 text-[12.5px] leading-relaxed text-ink-2">
                                {doc.subtitleZh}
                              </p>
                            </div>
                            <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                              <Button
                                size="xs"
                                variant="ghost"
                                onClick={() => setPreviewKind(doc.kind)}
                              >
                                <Eye className="h-3.5 w-3.5" />
                                <span>预览</span>
                              </Button>
                              <Button
                                size="xs"
                                variant="secondary"
                                disabled={busyDocKey !== null}
                                onClick={() => void handleQuickExport(doc.kind, "docx", doc.titleZh)}
                              >
                                {busyDocx ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                ) : (
                                  <FileText className="h-3.5 w-3.5" />
                                )}
                                <span>Word (.docx)</span>
                              </Button>
                              <Button
                                size="xs"
                                variant="primary"
                                disabled={busyDocKey !== null}
                                onClick={() => void handleQuickExport(doc.kind, "pdf", doc.titleZh)}
                              >
                                {busyPdf ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                ) : (
                                  <Download className="h-3.5 w-3.5" />
                                )}
                                <span>PDF (.pdf)</span>
                              </Button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </section>
                ) : null}

                {/* 4. Structured Field Guide, 13 Student Pitfalls, Agency Red Lines & AAAI-27 Intel */}
                {!isDomestic ? <VisaFieldGuidePanel conference={conf} /> : null}
              </div>
            ) : null}

            {/* ===========================================================
                SUB-VIEW C: Real Official .edu.cn School Forms + Word/PDF Aux Docs
               =========================================================== */}
            {subView === "forms" ? (
              <div className="flex flex-col gap-5">
                {/* SECTION A: Real Official .edu.cn University Forms */}
                <section className="rounded-2xl border border-line bg-surface p-5 shadow-[var(--sh-sm)]">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-[16px] font-bold text-ink">
                          {hasRealSchool
                            ? `${ctx.policy.universityNameZh}${ctx.activeCampus && (ctx.policy.campuses?.length ?? 0) > 1 ? ` · ${ctx.activeCampus.nameZh}` : ""} 官方出国与参会表格`
                            : "高校真实官方出国审批表查询"}
                        </h2>
                        {officialSchoolDir ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-ok-bg px-2.5 py-0.5 text-[11px] font-semibold text-ok">
                            <ShieldCheck className="h-3.5 w-3.5" />
                            <span>
                              {isLiveDiscoveredDir
                                ? `实时直连核验 · ${activeLivePayload?.rootEduDomain || ".edu.cn"}`
                                : `官网核验 · .edu.cn (${officialSchoolDir.verifiedAt})`}
                            </span>
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-1 text-[12.5px] text-ink-2">
                        校内因公出国/学术会议审批必须以本校国际处、研究生院或线上办事大厅的最新原表为准。
                      </p>
                    </div>
                    {hasRealSchool && (activeLivePayload?.rootEduDomain || ctx.policy.eduDomains.length > 0) ? (
                      <Button
                        size="xs"
                        variant="secondary"
                        disabled={liveRefreshBusy || liveFormsQuery.isFetching}
                        onClick={() => void handleForceLiveScan()}
                        className="shrink-0"
                      >
                        <RefreshCw
                          className={cn(
                            "h-3.5 w-3.5",
                            (liveRefreshBusy || liveFormsQuery.isFetching) && "animate-spin"
                          )}
                        />
                        <span>{liveRefreshBusy ? "正在直连官网扫描…" : "实时扫描本校官网附件"}</span>
                      </Button>
                    ) : null}
                  </div>

                  {/* Inline Multi-Campus Switcher whenever the selected university has campuses across cities */}
                  {hasRealSchool && (ctx.policy.campuses?.length ?? 0) > 1 ? (
                    <div className="mt-3 rounded-xl border border-line bg-subtle/40 px-3.5 py-3">
                      <div className="mb-1.5 text-[12px] font-semibold text-ink-2">
                        切换所在校区（自动同步对应校区官方表格、出发城市与签证领区）：
                      </div>
                      <CampusSelectorPills
                        schoolId={intent.schoolId}
                        campusId={intent.campusId}
                        onSelectCampus={(c) => {
                          selectCampus(c.id, { bindCity: true });
                          showToast(`已切换至 ${c.nameZh}（${c.cityZh}），已更新官方表格与签证领区`);
                        }}
                      />
                    </div>
                  ) : null}

                  {isScanningLiveForms ? (
                    <div className="mt-4 flex items-center gap-3 rounded-xl border border-brand/25 bg-brand-soft/45 p-4 text-[13px] text-ink">
                      <Loader2 className="h-4.5 w-4.5 shrink-0 animate-spin text-brand" />
                      <div>
                        <div className="font-semibold">
                          正在实时直连「{ctx.policy.universityNameZh}」官方 .edu.cn 服务器检索真实审批表…
                        </div>
                        <div className="mt-0.5 text-[12px] text-ink-2">
                          系统正自动访问本校国际合作与交流处及研究生院下载专区，提取真实的 .doc / .docx / .pdf 原表直链（约 2–4 秒）。
                        </div>
                      </div>
                    </div>
                  ) : officialSchoolDir ? (
                    <div className="mt-4 flex flex-col gap-3.5">
                      <div className="rounded-xl border border-ok-border bg-ok-bg/45 p-3.5 text-[12.5px] leading-relaxed text-ink-2">
                        <div className="font-semibold text-ink">
                          本校办理方式：{officialSchoolDir.workflowModeZh}
                        </div>
                        <p className="mt-1">{officialSchoolDir.summaryNoteZh}</p>
                        <div className="mt-2.5 flex flex-wrap items-center gap-2">
                          {officialSchoolDir.onlineSystemUrl ? (
                            <a
                              href={officialSchoolDir.onlineSystemUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="hx-tactile inline-flex h-8 items-center gap-1 rounded-lg bg-brand px-3 text-[12px] font-semibold text-white no-underline hover:bg-brand-hover"
                            >
                              <span>{officialSchoolDir.onlineSystemLabel || "前往校内线上审批系统"}</span>
                              <ExternalLink className="h-3.5 w-3.5" />
                            </a>
                          ) : null}
                          <a
                            href={officialSchoolDir.internationalOfficeUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="hx-tactile inline-flex h-8 items-center gap-1 rounded-lg border border-line-strong bg-surface px-3 text-[12px] font-medium text-ink no-underline hover:bg-subtle"
                          >
                            <span>国际合作与交流处官网</span>
                            <ArrowUpRight className="h-3.5 w-3.5" />
                          </a>
                          {officialSchoolDir.graduateOfficeUrl ? (
                            <a
                              href={officialSchoolDir.graduateOfficeUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="hx-tactile inline-flex h-8 items-center gap-1 rounded-lg border border-line-strong bg-surface px-3 text-[12px] font-medium text-ink no-underline hover:bg-subtle"
                            >
                              <span>研究生院官网</span>
                              <ArrowUpRight className="h-3.5 w-3.5" />
                            </a>
                          ) : null}
                        </div>
                      </div>

                      <div className="flex flex-col gap-2.5">
                        {officialSchoolDir.files.map((f) => (
                          <div
                            key={`${f.titleZh}-${f.pageUrl}`}
                            className="flex flex-col justify-between gap-3 rounded-xl border border-line bg-subtle/35 p-3.5 sm:flex-row sm:items-center"
                          >
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="rounded-md bg-brand-soft px-2 py-0.5 font-mono text-[10.5px] font-bold uppercase text-brand">
                                  {f.fileType === "portal" ? "官网页面" : `.${f.fileType}`}
                                </span>
                                <span className="text-[11.5px] font-medium text-ink-3">
                                  {f.departmentZh}
                                </span>
                              </div>
                              <div className="mt-1 text-[13.5px] font-semibold text-ink">
                                {f.titleZh}
                              </div>
                              {f.noteZh ? (
                                <p className="mt-0.5 text-[12px] text-ink-2">{f.noteZh}</p>
                              ) : null}
                            </div>

                            <div className="flex shrink-0 flex-wrap items-center gap-2">
                              {f.directFileUrl ? (
                                <>
                                  <a
                                    href={f.directFileUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="hx-tactile inline-flex h-8 items-center gap-1.5 rounded-lg bg-brand px-3 text-[12px] font-semibold text-white no-underline hover:bg-brand-hover"
                                  >
                                    <Download className="h-3.5 w-3.5" />
                                    <span>下载官方原表 (.{f.fileType})</span>
                                  </a>
                                  <a
                                    href={f.pageUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="hx-tactile inline-flex h-8 items-center gap-1 rounded-lg border border-line-strong bg-surface px-2.5 text-[12px] font-medium text-ink-2 no-underline hover:bg-subtle hover:text-ink"
                                  >
                                    <span>官网原页</span>
                                    <ArrowUpRight className="h-3.5 w-3.5" />
                                  </a>
                                </>
                              ) : (
                                <a
                                  href={f.pageUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="hx-tactile inline-flex h-8 items-center gap-1.5 rounded-lg border border-line-strong bg-surface px-3 text-[12px] font-semibold text-brand no-underline hover:bg-brand-soft/40"
                                >
                                  <span>打开官网原页</span>
                                  <ExternalLink className="h-3.5 w-3.5" />
                                </a>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>

                      <p className="text-[11.5px] text-ink-3">
                        提示：以上文件链接均直接指向本校 `.edu.cn` 官方服务器；如个别学校 WebPlus 附件触发跨站拦截，请点击右侧「官网原页」进入学校页面直接点击下载。
                      </p>
                    </div>
                  ) : (
                    <div className="mt-4 rounded-xl border border-line bg-subtle/40 p-4">
                      <div className="text-[13.5px] font-semibold text-ink">
                        {hasRealSchool
                          ? `暂未在公开页面检索到「${ctx.policy.universityNameZh}」的直链审批原表（部分高校需校内 VPN / 统一身份认证登录下载）`
                          : "请先在顶部切换栏选择您的所在高校"}
                      </div>
                      <p className="mt-1 text-[12.5px] leading-relaxed text-ink-2">
                        {hasRealSchool
                          ? "为避免通用假表误导校内审批，会行只展示经本校 .edu.cn 官网核验的真实表格；您可以点击上方「实时扫描本校官网附件」重试，或一键定向检索本校官网下载最新官方表。"
                          : "已内置全部 985 及主要 211/双一流/省属重点高校的真实 .edu.cn 审批表，其余 1,300+ 所高校在选定后会自动实时直连本校 .edu.cn 官网检索原表。"}
                      </p>
                      {hasRealSchool ? (
                        <div className="mt-3 flex flex-wrap items-center gap-2">
                          <a
                            href={buildOfficialEduFormSearchUrl(
                              ctx.policy.universityNameZh,
                              ctx.policy.eduDomains
                            )}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="hx-tactile inline-flex h-8 items-center gap-1.5 rounded-lg bg-brand px-3.5 text-[12.5px] font-semibold text-white no-underline hover:bg-brand-hover"
                          >
                            <Search className="h-3.5 w-3.5" />
                            <span>去本校 .edu.cn 官网检索真实审批表</span>
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                          {ctx.policy.eduDomains[0] ? (
                            <a
                              href={`https://www.${ctx.policy.eduDomains[0]}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="hx-tactile inline-flex h-8 items-center gap-1 rounded-lg border border-line-strong bg-surface px-3 text-[12.5px] font-medium text-ink no-underline hover:bg-subtle"
                            >
                              <span>访问 {ctx.policy.eduDomains[0]}</span>
                              <ArrowUpRight className="h-3.5 w-3.5" />
                            </a>
                          ) : null}
                        </div>
                      ) : null}
                    </div>
                  )}
                </section>

                {/* SECTION B: Structured Word (.docx) & PDF (.pdf) Personal Aux Documents */}
                <section className="rounded-2xl border border-line bg-surface p-5 shadow-[var(--sh-sm)]">
                  <div className="mb-3">
                    <h2 className="text-[15.5px] font-bold text-ink">
                      通用个人辅助与签证补充文档（支持预览 · Word .docx · PDF .pdf）
                    </h2>
                    <p className="mt-1 text-[12.5px] text-ink-2">
                      用于辅助填报校内线上审批系统、请学院盖章出具中英文证明或准备财务附件；最终正式审批请务必以本校官方表格为准。
                    </p>
                  </div>

                  <div className="flex flex-col gap-3">
                    {auxDocsCatalog.map((item) => {
                      const busyDocx = busyDocKey === `${item.kind}:docx`;
                      const busyPdf = busyDocKey === `${item.kind}:pdf`;
                      return (
                        <div
                          key={item.kind}
                          className="flex flex-col justify-between gap-3 rounded-xl border border-line bg-subtle/35 p-4 sm:flex-row sm:items-center"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="rounded-md bg-subtle px-2 py-0.5 text-[11px] font-semibold text-ink-2 ring-1 ring-line">
                                {item.badgeZh}
                              </span>
                              <div className="text-[14px] font-semibold text-ink">
                                {item.titleZh}
                              </div>
                            </div>
                            <p className="mt-1 text-[12.5px] text-ink-3">{item.subtitleZh}</p>
                          </div>
                          <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                            <Button
                              size="xs"
                              variant="ghost"
                              onClick={() => setPreviewKind(item.kind)}
                            >
                              <Eye className="h-3.5 w-3.5" />
                              <span>预览</span>
                            </Button>
                            <Button
                              size="xs"
                              variant="secondary"
                              disabled={busyDocKey !== null}
                              onClick={() => void handleQuickExport(item.kind, "docx", item.titleZh)}
                            >
                              {busyDocx ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <FileText className="h-3.5 w-3.5" />
                              )}
                              <span>Word (.docx)</span>
                            </Button>
                            <Button
                              size="xs"
                              variant="primary"
                              disabled={busyDocKey !== null}
                              onClick={() => void handleQuickExport(item.kind, "pdf", item.titleZh)}
                            >
                              {busyPdf ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <Download className="h-3.5 w-3.5" />
                              )}
                              <span>PDF (.pdf)</span>
                            </Button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Subtle Inline CPC Party Member Option */}
                  {!isDomestic ? (
                    <div className="mt-5 border-t border-line pt-4">
                      <label className="flex cursor-pointer items-center justify-between gap-3 text-[13px] text-ink-2">
                        <span>我是中共党员（开启后写入汇总表政治面貌，并展示支部报备提示）</span>
                        <AppleSwitch checked={isPartyMember} onCheckedChange={setIsPartyMember} />
                      </label>
                      <Collapsible open={isPartyMember}>
                        <div className="mt-3 rounded-xl border border-line bg-subtle/60 px-4 py-3 text-[12.5px] leading-relaxed text-ink-2">
                          短期学术参会（≤ 6 个月）出发前向所在党支部提交书面《出国（境）请假报备表》即可，回国后向支部销假，无需办理组织关系转接。
                        </div>
                      </Collapsible>
                    </div>
                  ) : null}
                </section>
              </div>
            ) : null}
          </PageStageTransition>
        </div>

        {/* =================================================================
            RIGHT COLUMN: Interactive Full-Custom Budget Summary Card
           ================================================================= */}
        <BudgetPanel />
      </div>

      {/* Unified A4 Document Preview + Genuine Word (.docx) & PDF (.pdf) Export Modal */}
      <DocumentPreviewModal
        open={previewKind !== null}
        onClose={() => setPreviewKind(null)}
        exportInput={previewExportInput}
        onDownloaded={(fmt, title) =>
          showToast(`已下载 ${fmt === "docx" ? "Word (.docx)" : "PDF (.pdf)"}：${title}`)
        }
      />
    </div>
  );
}
