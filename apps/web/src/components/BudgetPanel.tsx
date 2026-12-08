"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ChevronDown,
  Minus,
  Pencil,
  Plus,
  RotateCcw,
  SlidersHorizontal,
} from "lucide-react";
import type { AllowanceMode } from "@anchorpass/domain";
import { AnimatedNumber, Collapsible } from "@/components/MotionPrimitives";
import { AppleSwitch } from "@/components/ui/switch";
import { useTrip } from "@/lib/trip-store";
import { cn } from "@/lib/cn";

type EditableSection =
  | null
  | "cap"
  | "registration"
  | "hotel"
  | "flight"
  | "misc"
  | "allowance"
  | "extras";

function parseNonNegInput(raw: string): number | null {
  const trimmed = raw.trim();
  if (trimmed === "") return null;
  const n = Number(trimmed);
  if (!Number.isFinite(n) || n < 0) return null;
  return Math.round(n);
}

function parsePosInput(raw: string): number | null {
  const trimmed = raw.trim();
  if (trimmed === "") return null;
  const n = Number(trimmed);
  if (!Number.isFinite(n) || n <= 0) return null;
  return Math.round(n);
}

export function BudgetPanel() {
  const {
    ctx,
    fxRates,
    selectedHotel,
    nights,
    setNights,
    roommatesCount,
    setRoommatesCount,
    volunteerWaiver,
    setVolunteerWaiver,
    allowanceMode,
    setAllowanceMode,
    visaStatus,
    setVisaStatus,
    customHotelNightlyCny,
    setCustomHotelNightlyCny,
    customFlightCny,
    setCustomFlightCny,
    customRegistrationCny,
    setCustomRegistrationCny,
    customVisaCny,
    setCustomVisaCny,
    customInsuranceCny,
    setCustomInsuranceCny,
    customLocalTransitCny,
    setCustomLocalTransitCny,
    customDailyAllowanceCny,
    setCustomDailyAllowanceCny,
    extraBufferCny,
    setExtraBufferCny,
    grantOffsetCny,
    setGrantOffsetCny,
    userBudgetCapCny,
    setUserBudgetCapCny,
    resetCustomBudgetOverrides,
    budget,
    showToast,
  } = useTrip();

  const [openSection, setOpenSection] = useState<EditableSection>(null);
  const toggleSection = (sec: Exclude<EditableSection, null>) => {
    setOpenSection((prev) => (prev === sec ? null : sec));
  };

  const conf = ctx.conference;
  const isDomestic = ctx.isDomesticChina;
  const needsVisa = !isDomestic && !ctx.isOnlineOrTbd && !ctx.isVisaFreeCountry;
  const isVisaApproved = needsVisa && visaStatus === "approved";

  const activeCap = userBudgetCapCny ?? budget.userBudgetCapCny;
  const [capInputText, setCapInputText] = useState<string | null>(null);
  const updateCap = (next: number | null) => {
    setCapInputText(null);
    setUserBudgetCapCny(next);
  };
  const overBudget = budget.budgetRemainingCny < 0;
  const progressRatio = Math.min(1, Math.max(0.04, budget.budgetUsagePct / 100));

  const sliderMin = isDomestic ? 1000 : 4000;
  const sliderBaseMax = isDomestic ? 25000 : 60000;
  const sliderMax = Math.max(sliderBaseMax, Math.ceil((activeCap + 5000) / 5000) * 5000);
  const sliderStep = isDomestic ? 500 : 1000;

  const suggestedTightCap = Math.max(
    sliderMin,
    Math.ceil((budget.grandTotalCny * 1.1) / 500) * 500
  );

  const capPresets = isDomestic
    ? [
        { cap: 4500, label: "¥4,500" },
        { cap: 6500, label: "¥6,500" },
        { cap: 9500, label: "¥9,500" },
        { cap: suggestedTightCap, label: `当前+10% (¥${suggestedTightCap.toLocaleString("en-US")})` },
      ]
    : [
        { cap: 18000, label: "¥18,000" },
        { cap: 22000, label: "¥22,000" },
        { cap: 28000, label: "¥28,000" },
        { cap: suggestedTightCap, label: `当前+10% (¥${suggestedTightCap.toLocaleString("en-US")})` },
      ];

  const studentRegCny = Math.round(conf.registrationUsd.studentEarly * fxRates.cnyPerUnit.USD);
  const regularRegCny = Math.round(conf.registrationUsd.regularEarly * fxRates.cnyPerUnit.USD);
  const hasVolunteerGrant = conf.grants.some((g) => g.type === "student_volunteer");

  const hasExtras = budget.extraBufferCny > 0 || budget.grantOffsetCny > 0;
  const hasAnyResettable = budget.customOverrideCount > 0 || userBudgetCapCny !== null;

  return (
    <aside
      aria-label="实时总预算账单"
      className="sticky top-[84px] flex flex-col gap-4 rounded-2xl border border-line bg-surface p-5 shadow-[var(--sh-sm)]"
    >
      {/* 1. Headline Total + Interactive Budget Ceiling */}
      <div>
        <div className="flex items-center justify-between gap-2">
          <span className="text-[12.5px] font-medium text-ink-2">
            {budget.grantOffsetCny > 0 ? "预计净支出（扣补贴后）" : "预计总花销"}
          </span>
          <span
            className={cn(
              "rounded-full px-2.5 py-0.5 text-[11.5px] font-semibold",
              overBudget ? "bg-err-bg text-err-ink" : "bg-ok-bg text-ok"
            )}
          >
            {overBudget
              ? `超预算 ¥${Math.abs(budget.budgetRemainingCny).toLocaleString("en-US")}`
              : "预算充裕"}
          </span>
        </div>

        <div className="num mt-1 text-[32px] font-bold tracking-tight text-ink">
          <AnimatedNumber value={budget.grandTotalCny} prefix="¥" />
        </div>

        {budget.grantOffsetCny > 0 ? (
          <div className="num mt-0.5 text-[11.5px] text-ink-3">
            账面总计 ¥{budget.grossTotalCny.toLocaleString("en-US")} − 补贴 ¥
            {budget.grantOffsetCny.toLocaleString("en-US")}
          </div>
        ) : null}

        {/* GPU-only scaleX Progress Track */}
        <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-subtle">
          <div
            className={cn(
              "h-full w-full origin-left rounded-full transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)]",
              overBudget ? "bg-err" : "bg-ok"
            )}
            style={{ transform: `scaleX(${progressRatio})` }}
          />
        </div>

        <div className="num mt-2 flex items-center justify-between gap-2 text-[12px]">
          <button
            type="button"
            aria-expanded={openSection === "cap"}
            onClick={() => toggleSection("cap")}
            className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 -ml-1.5 font-medium text-ink-2 transition-colors hover:bg-subtle hover:text-brand"
          >
            <span>上限 ¥{activeCap.toLocaleString("en-US")}</span>
            <Pencil className="h-3 w-3 text-brand" />
          </button>
          <span className={cn("font-medium", overBudget ? "text-err-ink" : "text-ink-3")}>
            {overBudget
              ? `超支 ¥${Math.abs(budget.budgetRemainingCny).toLocaleString("en-US")}`
              : `结余 ¥${budget.budgetRemainingCny.toLocaleString("en-US")}`}
          </span>
        </div>

        {/* Inline Free Budget Ceiling Editor */}
        <Collapsible open={openSection === "cap"}>
          <div className="mt-3 flex flex-col gap-3 rounded-xl border border-brand/25 bg-brand-soft/35 p-3 text-[12px]">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="hx-custom-budget-cap" className="font-semibold text-ink">
                自定义总预算上限（¥）
              </label>
              {userBudgetCapCny !== null ? (
                <button
                  type="button"
                  onClick={() => updateCap(null)}
                  className="text-[11.5px] font-medium text-brand hover:underline"
                >
                  恢复默认
                </button>
              ) : null}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                aria-label="减少预算上限 1000 元"
                onClick={() => updateCap(Math.max(1000, activeCap - 1000))}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-line-strong bg-surface text-ink-2 hover:text-ink"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <input
                id="hx-custom-budget-cap"
                type="number"
                min={500}
                max={500000}
                step={500}
                aria-label="自定义总预算上限金额"
                value={capInputText ?? String(activeCap)}
                onChange={(e) => {
                  const raw = e.target.value;
                  setCapInputText(raw);
                  const parsed = parsePosInput(raw);
                  if (parsed !== null) setUserBudgetCapCny(parsed);
                }}
                onBlur={() => setCapInputText(null)}
                className="num h-8 min-w-0 flex-1 rounded-lg border border-line-strong bg-surface px-2.5 text-center text-[13.5px] font-bold text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand-soft"
              />
              <button
                type="button"
                aria-label="增加预算上限 1000 元"
                onClick={() => updateCap(activeCap + 1000)}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-line-strong bg-surface text-ink-2 hover:text-ink"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="flex flex-col gap-1">
              <input
                type="range"
                aria-label="滑动调节总预算上限"
                min={sliderMin}
                max={sliderMax}
                step={sliderStep}
                value={Math.min(sliderMax, Math.max(sliderMin, activeCap))}
                onChange={(e) => updateCap(Number(e.target.value))}
                className="h-1.5 w-full cursor-pointer accent-[var(--brand)]"
              />
              <div className="num flex justify-between text-[10.5px] text-ink-3">
                <span>¥{sliderMin.toLocaleString("en-US")}</span>
                <span>¥{sliderMax.toLocaleString("en-US")}</span>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {capPresets.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => updateCap(p.cap)}
                  className={cn(
                    "num rounded-full border px-2 py-0.5 text-[11px] font-medium transition-colors",
                    activeCap === p.cap
                      ? "border-brand bg-brand text-white"
                      : "border-line bg-surface text-ink-2 hover:border-brand/50 hover:text-ink"
                  )}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>
        </Collapsible>
      </div>

      {/* 2. Always-Visible Roommates (1-4) & Nights (1-30) Strip */}
      <div className="flex flex-col gap-2.5 rounded-xl bg-subtle/70 p-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="text-[12.5px] font-semibold text-ink">房费分摊人数</div>
            <div className="num text-[11px] text-ok">
              {roommatesCount > 1
                ? `${roommatesCount} 人均摊已省 ¥${budget.splitRoomSavingsCny.toLocaleString("en-US")}`
                : `2 人拼房可省约 ¥${budget.splitRoomSavingsCny.toLocaleString("en-US")}`}
            </div>
          </div>
          <div className="inline-flex rounded-lg border border-line bg-surface p-0.5" role="group" aria-label="房费分摊人数">
            {[1, 2, 3, 4].map((cnt) => (
              <button
                key={cnt}
                type="button"
                onClick={() => setRoommatesCount(cnt)}
                className={cn(
                  "num rounded-md px-2 py-1 text-[11.5px] font-semibold transition-colors",
                  roommatesCount === cnt
                    ? "bg-brand text-white shadow-xs"
                    : "text-ink-2 hover:bg-subtle hover:text-ink"
                )}
              >
                {cnt === 1 ? "独住" : `${cnt}人`}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-line/70 pt-2.5">
          <span className="text-[12.5px] font-semibold text-ink">住宿晚数</span>
          <div className="inline-flex items-center rounded-lg border border-line-strong bg-surface">
            <button
              type="button"
              disabled={nights <= 1}
              onClick={() => setNights(nights - 1)}
              aria-label="减少一晚"
              className="flex h-7 w-7 items-center justify-center text-ink-2 hover:text-ink disabled:opacity-35"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <input
              type="number"
              min={1}
              max={30}
              aria-label="自定义住宿晚数"
              value={nights}
              onChange={(e) => {
                const n = Number(e.target.value);
                if (Number.isFinite(n) && n >= 1 && n <= 30) setNights(n);
              }}
              className="num h-7 w-10 bg-transparent text-center text-[12.5px] font-semibold text-ink outline-none"
            />
            <span className="pr-1 text-[11.5px] text-ink-3">晚</span>
            <button
              type="button"
              disabled={nights >= 30}
              onClick={() => setNights(nights + 1)}
              aria-label="增加一晚"
              className="flex h-7 w-7 items-center justify-center text-ink-2 hover:text-ink disabled:opacity-35"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* 3. Interactive Click-to-Edit Itemized Ledger */}
      <div className="flex flex-col gap-1 border-y border-line py-3">
        <div className="mb-1 flex items-center justify-between px-1.5 text-[11.5px] text-ink-3">
          <span className="inline-flex items-center gap-1">
            <SlidersHorizontal className="h-3 w-3" />
            <span>点击任意明细直接自定义</span>
          </span>
          {hasAnyResettable ? (
            <button
              type="button"
              onClick={() => {
                resetCustomBudgetOverrides();
                setOpenSection(null);
                showToast("已恢复当前会议全部默认估算口径");
              }}
              className="inline-flex items-center gap-1 font-medium text-brand hover:underline"
            >
              <RotateCcw className="h-3 w-3" />
              <span>全部重置</span>
            </button>
          ) : null}
        </div>

        {/* Row 1: Registration */}
        <div>
          <button
            type="button"
            aria-expanded={openSection === "registration"}
            onClick={() => toggleSection("registration")}
            className="flex w-full items-center justify-between gap-2 rounded-lg px-1.5 py-1.5 text-left text-[13px] transition-colors hover:bg-subtle/70"
          >
            <span className="flex min-w-0 items-center gap-1.5 text-ink-2">
              <span className="truncate">会议注册</span>
              {budget.usingCustomRegistration ? (
                <span className="shrink-0 rounded bg-brand-soft px-1.5 py-0.5 text-[10px] font-semibold text-brand">
                  自定义
                </span>
              ) : volunteerWaiver ? (
                <span className="shrink-0 rounded bg-ok-bg px-1.5 py-0.5 text-[10px] font-semibold text-ok">
                  志愿者免
                </span>
              ) : null}
            </span>
            <span className="inline-flex shrink-0 items-center gap-1">
              <strong className="num font-semibold text-ink">
                ¥{budget.registrationCny.toLocaleString("en-US")}
              </strong>
              <ChevronDown
                className={cn(
                  "h-3.5 w-3.5 text-ink-3 transition-transform",
                  openSection === "registration" && "rotate-180"
                )}
              />
            </span>
          </button>
          <Collapsible open={openSection === "registration"}>
            <div className="mt-1 mb-2 flex flex-col gap-2.5 rounded-xl border border-line bg-subtle/50 p-3 text-[12px]">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="hx-custom-reg" className="text-ink-2">
                  自定义注册费（¥，含加页/Workshop）
                </label>
                {budget.usingCustomRegistration ? (
                  <button
                    type="button"
                    onClick={() => setCustomRegistrationCny(null)}
                    className="text-[11px] font-medium text-brand hover:underline"
                  >
                    恢复
                  </button>
                ) : null}
              </div>
              <input
                id="hx-custom-reg"
                type="number"
                min={0}
                step={100}
                placeholder={String(budget.registrationCny)}
                value={customRegistrationCny ?? ""}
                onChange={(e) => setCustomRegistrationCny(parseNonNegInput(e.target.value))}
                className="num h-8 w-full rounded-lg border border-line-strong bg-surface px-2.5 text-[13px] font-semibold text-ink outline-none focus:border-brand"
              />
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setCustomRegistrationCny(studentRegCny)}
                  className="num rounded-md border border-line bg-surface px-2 py-0.5 text-[11px] text-ink-2 hover:border-brand hover:text-brand"
                >
                  学生早鸟 ¥{studentRegCny.toLocaleString("en-US")}
                </button>
                <button
                  type="button"
                  onClick={() => setCustomRegistrationCny(regularRegCny)}
                  className="num rounded-md border border-line bg-surface px-2 py-0.5 text-[11px] text-ink-2 hover:border-brand hover:text-brand"
                >
                  常规早鸟 ¥{regularRegCny.toLocaleString("en-US")}
                </button>
                <button
                  type="button"
                  onClick={() => setCustomRegistrationCny(0)}
                  className="rounded-md border border-line bg-surface px-2 py-0.5 text-[11px] text-ok hover:border-ok"
                >
                  全免 ¥0
                </button>
              </div>
              {hasVolunteerGrant ? (
                <label className="flex cursor-pointer items-center justify-between gap-2 border-t border-line/70 pt-2 text-ink-2">
                  <span>入选学生志愿者（免注册费）</span>
                  <AppleSwitch
                    checked={volunteerWaiver}
                    onCheckedChange={(checked) => {
                      setVolunteerWaiver(checked);
                      if (checked) setCustomRegistrationCny(null);
                    }}
                  />
                </label>
              ) : null}
            </div>
          </Collapsible>
        </div>

        {/* Row 2: Hotel */}
        <div>
          <button
            type="button"
            aria-expanded={openSection === "hotel"}
            onClick={() => toggleSection("hotel")}
            className="flex w-full items-center justify-between gap-2 rounded-lg px-1.5 py-1.5 text-left text-[13px] transition-colors hover:bg-subtle/70"
          >
            <span className="flex min-w-0 items-center gap-1.5 text-ink-2">
              <span className="truncate">
                {budget.usingCustomHotelPrice ? "自定住宿" : selectedHotel.name} · {nights} 晚
              </span>
              {budget.usingCustomHotelPrice ? (
                <span className="shrink-0 rounded bg-brand-soft px-1.5 py-0.5 text-[10px] font-semibold text-brand">
                  自定义
                </span>
              ) : null}
            </span>
            <span className="inline-flex shrink-0 items-center gap-1">
              <strong className="num font-semibold text-ink">
                ¥{budget.hotelCny.toLocaleString("en-US")}
              </strong>
              <ChevronDown
                className={cn(
                  "h-3.5 w-3.5 text-ink-3 transition-transform",
                  openSection === "hotel" && "rotate-180"
                )}
              />
            </span>
          </button>
          <Collapsible open={openSection === "hotel"}>
            <div className="mt-1 mb-2 flex flex-col gap-2 rounded-xl border border-line bg-subtle/50 p-3 text-[12px]">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="hx-custom-hotel" className="text-ink-2">
                  整房每晚含税价（¥）
                </label>
                {budget.usingCustomHotelPrice ? (
                  <button
                    type="button"
                    onClick={() => setCustomHotelNightlyCny(null)}
                    className="text-[11px] font-medium text-brand hover:underline"
                  >
                    恢复参考价
                  </button>
                ) : null}
              </div>
              <input
                id="hx-custom-hotel"
                type="number"
                min={0}
                step={20}
                placeholder={String(budget.hotelRoomNightlyCny)}
                value={customHotelNightlyCny ?? ""}
                onChange={(e) => setCustomHotelNightlyCny(parseNonNegInput(e.target.value))}
                className="num h-8 w-full rounded-lg border border-line-strong bg-surface px-2.5 text-[13px] font-semibold text-ink outline-none focus:border-brand"
              />
              <div className="num flex items-center justify-between text-[11px] text-ink-3">
                <span>
                  {roommatesCount > 1
                    ? `÷ ${roommatesCount} 人 = ¥${budget.hotelNightlyCny}/晚·人`
                    : `个人承担 ¥${budget.hotelNightlyCny}/晚`}
                </span>
                <button
                  type="button"
                  onClick={() => setCustomHotelNightlyCny(0)}
                  className="text-ink-2 hover:text-brand"
                >
                  借宿 ¥0
                </button>
              </div>
            </div>
          </Collapsible>
        </div>

        {/* Row 3: Flights / Rail */}
        <div>
          <button
            type="button"
            aria-expanded={openSection === "flight"}
            onClick={() => toggleSection("flight")}
            className="flex w-full items-center justify-between gap-2 rounded-lg px-1.5 py-1.5 text-left text-[13px] transition-colors hover:bg-subtle/70"
          >
            <span className="flex min-w-0 items-center gap-1.5 text-ink-2">
              <span className="truncate">
                {isDomestic ? "往返高铁/机票" : "往返机票与接驳"}
              </span>
              {budget.usingCustomFlightPrice ? (
                <span className="shrink-0 rounded bg-brand-soft px-1.5 py-0.5 text-[10px] font-semibold text-brand">
                  自定义
                </span>
              ) : null}
            </span>
            <span className="inline-flex shrink-0 items-center gap-1">
              <strong className="num font-semibold text-ink">
                ¥{budget.transportCny.toLocaleString("en-US")}
              </strong>
              <ChevronDown
                className={cn(
                  "h-3.5 w-3.5 text-ink-3 transition-transform",
                  openSection === "flight" && "rotate-180"
                )}
              />
            </span>
          </button>
          <Collapsible open={openSection === "flight"}>
            <div className="mt-1 mb-2 flex flex-col gap-2 rounded-xl border border-line bg-subtle/50 p-3 text-[12px]">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="hx-custom-flight" className="text-ink-2">
                  自定义往返大交通总价（¥）
                </label>
                {budget.usingCustomFlightPrice ? (
                  <button
                    type="button"
                    onClick={() => setCustomFlightCny(null)}
                    className="text-[11px] font-medium text-brand hover:underline"
                  >
                    恢复航线估算
                  </button>
                ) : null}
              </div>
              <input
                id="hx-custom-flight"
                type="number"
                min={0}
                step={100}
                placeholder={String(budget.transportCny)}
                value={customFlightCny ?? ""}
                onChange={(e) => setCustomFlightCny(parseNonNegInput(e.target.value))}
                className="num h-8 w-full rounded-lg border border-line-strong bg-surface px-2.5 text-[13px] font-semibold text-ink outline-none focus:border-brand"
              />
              <div className="flex items-center justify-between text-[11px] text-ink-3">
                <span>与第 3 步机票页双向实时同步</span>
                <button
                  type="button"
                  onClick={() => setCustomFlightCny(0)}
                  className="text-ink-2 hover:text-brand"
                >
                  本地/里程 ¥0
                </button>
              </div>
            </div>
          </Collapsible>
        </div>

        {/* Row 4: Visa, Insurance & Local Transit */}
        <div>
          <button
            type="button"
            aria-expanded={openSection === "misc"}
            onClick={() => toggleSection("misc")}
            className="flex w-full items-center justify-between gap-2 rounded-lg px-1.5 py-1.5 text-left text-[13px] transition-colors hover:bg-subtle/70"
          >
            <span className="flex min-w-0 items-center gap-1.5 text-ink-2">
              <span className="truncate">签证、保险与交通</span>
              {budget.visaWaivedByStatus ? (
                <span className="shrink-0 rounded bg-ok-bg px-1.5 py-0.5 text-[10px] font-semibold text-ok">
                  已出签 ¥0
                </span>
              ) : budget.usingCustomMisc ? (
                <span className="shrink-0 rounded bg-brand-soft px-1.5 py-0.5 text-[10px] font-semibold text-brand">
                  自定义
                </span>
              ) : null}
            </span>
            <span className="inline-flex shrink-0 items-center gap-1">
              <strong className="num font-semibold text-ink">
                ¥{budget.miscCny.toLocaleString("en-US")}
              </strong>
              <ChevronDown
                className={cn(
                  "h-3.5 w-3.5 text-ink-3 transition-transform",
                  openSection === "misc" && "rotate-180"
                )}
              />
            </span>
          </button>
          <Collapsible open={openSection === "misc"}>
            <div className="mt-1 mb-2 flex flex-col gap-2.5 rounded-xl border border-line bg-subtle/50 p-3 text-[12px]">
              <div className="flex items-center justify-between gap-2">
                <span className="font-medium text-ink">分项调节（支持置 0）</span>
                {budget.usingCustomMisc ? (
                  <button
                    type="button"
                    onClick={() => {
                      setCustomVisaCny(null);
                      setCustomInsuranceCny(null);
                      setCustomLocalTransitCny(null);
                    }}
                    className="text-[11px] font-medium text-brand hover:underline"
                  >
                    恢复估算
                  </button>
                ) : null}
              </div>

              <div className="flex items-center justify-between gap-2">
                <label htmlFor="hx-custom-visa" className="text-ink-2">
                  签证/签注费
                </label>
                <div className="flex items-center gap-1.5">
                  {needsVisa ? (
                    <button
                      type="button"
                      onClick={() => {
                        const next = isVisaApproved ? "not_ready" : "approved";
                        setVisaStatus(next);
                        if (next === "approved") setCustomVisaCny(null);
                        showToast(
                          next === "approved"
                            ? "已标记为「已办好签证」，签证费自动归零"
                            : "已切回「未办好签证」，恢复官方签证费估算"
                        );
                      }}
                      className={cn(
                        "rounded-md border px-1.5 py-0.5 text-[10.5px] font-medium transition-colors",
                        isVisaApproved || customVisaCny === 0
                          ? "border-ok bg-ok-bg text-ok"
                          : "border-line bg-surface text-ink-2 hover:border-ok hover:text-ok"
                      )}
                    >
                      {isVisaApproved ? "已办好签证 ¥0" : "已办好签证?"}
                    </button>
                  ) : null}
                  <input
                    id="hx-custom-visa"
                    type="number"
                    min={0}
                    step={50}
                    placeholder={String(budget.visaCny)}
                    value={customVisaCny ?? ""}
                    onChange={(e) => setCustomVisaCny(parseNonNegInput(e.target.value))}
                    className="num h-7 w-20 rounded-lg border border-line-strong bg-surface px-2 text-right text-[12.5px] font-semibold text-ink outline-none focus:border-brand"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between gap-2">
                <label htmlFor="hx-custom-ins" className="text-ink-2">
                  旅行可退保险
                </label>
                <input
                  id="hx-custom-ins"
                  type="number"
                  min={0}
                  step={50}
                  placeholder={String(budget.insuranceCny)}
                  value={customInsuranceCny ?? ""}
                  onChange={(e) => setCustomInsuranceCny(parseNonNegInput(e.target.value))}
                  className="num h-7 w-24 rounded-lg border border-line-strong bg-surface px-2 text-right text-[12.5px] font-semibold text-ink outline-none focus:border-brand"
                />
              </div>

              <div className="flex items-center justify-between gap-2">
                <label htmlFor="hx-custom-transit" className="text-ink-2">
                  机场线/当地交通
                </label>
                <input
                  id="hx-custom-transit"
                  type="number"
                  min={0}
                  step={20}
                  placeholder={String(budget.localTransitCny)}
                  value={customLocalTransitCny ?? ""}
                  onChange={(e) => setCustomLocalTransitCny(parseNonNegInput(e.target.value))}
                  className="num h-7 w-24 rounded-lg border border-line-strong bg-surface px-2 text-right text-[12.5px] font-semibold text-ink outline-none focus:border-brand"
                />
              </div>
            </div>
          </Collapsible>
        </div>

        {/* Row 5: Food & Daily Allowance */}
        <div>
          <button
            type="button"
            aria-expanded={openSection === "allowance"}
            onClick={() => toggleSection("allowance")}
            className="flex w-full items-center justify-between gap-2 rounded-lg px-1.5 py-1.5 text-left text-[13px] transition-colors hover:bg-subtle/70"
          >
            <span className="flex min-w-0 items-center gap-1.5 text-ink-2">
              <span className="truncate">
                餐饮与日常（¥{budget.dailyAllowanceCny}/天）
              </span>
              {budget.usingCustomAllowance ? (
                <span className="shrink-0 rounded bg-brand-soft px-1.5 py-0.5 text-[10px] font-semibold text-brand">
                  自定义
                </span>
              ) : null}
            </span>
            <span className="inline-flex shrink-0 items-center gap-1">
              <strong className="num font-semibold text-ink">
                ¥{budget.allowanceCny.toLocaleString("en-US")}
              </strong>
              <ChevronDown
                className={cn(
                  "h-3.5 w-3.5 text-ink-3 transition-transform",
                  openSection === "allowance" && "rotate-180"
                )}
              />
            </span>
          </button>
          <Collapsible open={openSection === "allowance"}>
            <div className="mt-1 mb-2 flex flex-col gap-2.5 rounded-xl border border-line bg-subtle/50 p-3 text-[12px]">
              <div className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    { id: "lean", label: "自费节俭" },
                    { id: "student_half", label: "学生 50% 折算" },
                    { id: "official_cap", label: "教职工全额" },
                    { id: "none_stipend", label: "不计食杂 ¥0" },
                  ] as Array<{ id: AllowanceMode; label: string }>
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setAllowanceMode(m.id)}
                    className={cn(
                      "rounded-lg border px-2 py-1 text-[11.5px] font-medium transition-colors",
                      !budget.usingCustomAllowance && allowanceMode === m.id
                        ? "border-brand bg-brand-soft text-brand"
                        : "border-line bg-surface text-ink-2 hover:bg-subtle"
                    )}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
              <div className="flex items-center justify-between gap-2 border-t border-line/70 pt-2">
                <label htmlFor="hx-custom-daily" className="text-ink-2">
                  自定义日均（¥/天 × {budget.tripDays}天）
                </label>
                <input
                  id="hx-custom-daily"
                  type="number"
                  min={0}
                  step={20}
                  placeholder={String(budget.dailyAllowanceCny)}
                  value={customDailyAllowanceCny ?? ""}
                  onChange={(e) => setCustomDailyAllowanceCny(parseNonNegInput(e.target.value))}
                  className="num h-7 w-24 rounded-lg border border-line-strong bg-surface px-2 text-right text-[12.5px] font-semibold text-ink outline-none focus:border-brand"
                />
              </div>
            </div>
          </Collapsible>
        </div>

        {/* Row 6: Extra Buffer & Travel Grant / School Subsidy Offset */}
        <div>
          <button
            type="button"
            aria-expanded={openSection === "extras"}
            onClick={() => toggleSection("extras")}
            className="flex w-full items-center justify-between gap-2 rounded-lg px-1.5 py-1.5 text-left text-[13px] transition-colors hover:bg-subtle/70"
          >
            <span className="truncate text-ink-2">
              {hasExtras ? "额外预留 / 补贴抵扣" : "+ 添加额外预算或补贴抵扣"}
            </span>
            <span className="inline-flex shrink-0 items-center gap-1">
              <strong
                className={cn(
                  "num text-[12.5px] font-semibold",
                  budget.grantOffsetCny > budget.extraBufferCny
                    ? "text-ok"
                    : hasExtras
                      ? "text-ink"
                      : "text-brand"
                )}
              >
                {hasExtras
                  ? `${budget.extraBufferCny - budget.grantOffsetCny >= 0 ? "+" : "−"}¥${Math.abs(
                      budget.extraBufferCny - budget.grantOffsetCny
                    ).toLocaleString("en-US")}`
                  : "设置"}
              </strong>
              <ChevronDown
                className={cn(
                  "h-3.5 w-3.5 text-ink-3 transition-transform",
                  openSection === "extras" && "rotate-180"
                )}
              />
            </span>
          </button>
          <Collapsible open={openSection === "extras"}>
            <div className="mt-1 mb-1 flex flex-col gap-2.5 rounded-xl border border-line bg-subtle/50 p-3 text-[12px]">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="hx-extra-buffer" className="text-ink-2">
                  额外预留（门票/打印/备用）
                </label>
                <input
                  id="hx-extra-buffer"
                  type="number"
                  min={0}
                  step={100}
                  placeholder="0"
                  value={extraBufferCny ?? ""}
                  onChange={(e) => setExtraBufferCny(parseNonNegInput(e.target.value))}
                  className="num h-7 w-24 rounded-lg border border-line-strong bg-surface px-2 text-right text-[12.5px] font-semibold text-ink outline-none focus:border-brand"
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="hx-grant-offset" className="text-ok">
                  补贴/Grant 抵扣（减项）
                </label>
                <input
                  id="hx-grant-offset"
                  type="number"
                  min={0}
                  step={200}
                  placeholder="0"
                  value={grantOffsetCny ?? ""}
                  onChange={(e) => setGrantOffsetCny(parseNonNegInput(e.target.value))}
                  className="num h-7 w-24 rounded-lg border border-ok/40 bg-surface px-2 text-right text-[12.5px] font-semibold text-ok outline-none focus:border-ok"
                />
              </div>
            </div>
          </Collapsible>
        </div>
      </div>

      {/* 4. Quiet Statutory MOF Lodging Cap Compliance Readout */}
      <div className="text-[12px] leading-relaxed text-ink-3">
        法定宿限参考：{ctx.cityStandard.cityScopeZh}{" "}
        <span className="num font-semibold text-ink">
          {budget.hotelCapCurrencySymbol}
          {budget.hotelCapOriginalAmount.toLocaleString("en-US")}/晚
        </span>{" "}
        (约 ¥{budget.hotelCapCnyPerNight.toLocaleString("en-US")}) ·{" "}
        {budget.hotelExceedsCapCny > 0 ? (
          <span className="font-semibold text-warn-ink">
            超标约 ¥{budget.hotelExceedsCapCny.toLocaleString("en-US")}/晚
          </span>
        ) : (
          <span className="font-semibold text-ok">符合标准</span>
        )}
      </div>

      {/* 5. Primary Next-Window CTA */}
      <Link
        href={isDomestic || ctx.isVisaFreeCountry || isVisaApproved ? `/c/${conf.id}/trip` : `/c/${conf.id}/visa`}
        className="hx-tactile flex h-11 w-full items-center justify-center gap-1.5 rounded-xl bg-brand text-[14px] font-semibold text-white no-underline shadow-[0_1px_2px_rgba(0,108,228,0.2)] hover:bg-brand-hover"
      >
        <span>
          {isDomestic
            ? "下一步：定车票与看地图"
            : isVisaApproved
              ? "已办好签证 · 去定票与路线"
              : "下一步：查看递签时间轴"}
        </span>
        <ArrowRight className="h-4 w-4" />
      </Link>
    </aside>
  );
}
