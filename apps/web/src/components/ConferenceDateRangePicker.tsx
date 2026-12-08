"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Calendar,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Globe2,
  Pencil,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import type { ConferencePlaybook } from "@anchorpass/playbooks";
import { AdaptiveModal } from "@/components/AdaptiveModal";
import { Button } from "@/components/ui/button";
import {
  addDaysIso,
  buildConferenceScheduleDays,
  buildMonthGrid,
  buildStayPresets,
  describeStayCoverage,
  diffDaysIso,
  weekdayLabelZh,
  type ConferencePhaseTone,
} from "@/lib/conference-schedule";
import {
  buildDualRegionHolidays,
  collectRelevantTripHolidays,
  type HolidayScope,
} from "@/lib/holiday-calendar";
import { useDestinationIntelQuery } from "@/lib/query-provider";
import { cn } from "@/lib/cn";

export interface ConferenceDateRangePickerProps {
  conference: ConferencePlaybook;
  startDate: string;
  endDate: string;
  isCustom?: boolean;
  onChange: (startDate: string, endDate: string) => void;
  onReset?: () => void;
  variant?: "searchbar" | "pill" | "button";
  className?: string;
}

const WEEKDAY_HEADERS = ["一", "二", "三", "四", "五", "六", "日"] as const;

const PHASE_DOT_CLASS: Record<ConferencePhaseTone, string> = {
  tutorial: "bg-amber-500",
  main: "bg-brand",
  workshop: "bg-emerald-500",
};

const PHASE_BADGE_CLASS: Record<ConferencePhaseTone, string> = {
  tutorial: "bg-warn-bg text-warn-ink",
  main: "bg-brand-soft text-brand",
  workshop: "bg-ok-bg text-ok",
};

function parseYearMonth(iso: string): { year: number; month: number } {
  const parts = iso.split("-").map(Number);
  const year = parts[0] && Number.isFinite(parts[0]) ? parts[0] : 2027;
  const month = parts[1] && parts[1] >= 1 && parts[1] <= 12 ? parts[1] : 2;
  return { year, month };
}

function shiftMonth(year: number, month: number, delta: number): { year: number; month: number } {
  const d = new Date(Date.UTC(year, month - 1 + delta, 1));
  return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1 };
}

export function ConferenceDateRangePicker({
  conference,
  startDate,
  endDate,
  isCustom = false,
  onChange,
  onReset,
  variant = "searchbar",
  className,
}: ConferenceDateRangePickerProps) {
  const [open, setOpen] = useState(false);
  const [draftStart, setDraftStart] = useState(startDate);
  const [draftEnd, setDraftEnd] = useState(endDate);
  const [picking, setPicking] = useState<"checkin" | "checkout">("checkin");
  const [hoverIso, setHoverIso] = useState<string | null>(null);
  const [rightTab, setRightTab] = useState<"schedule" | "holidays">("schedule");
  const [holidayScopeFilter, setHolidayScopeFilter] = useState<"all" | HolidayScope>("all");
  const [focusedHolidayKey, setFocusedHolidayKey] = useState<string | null>(null);

  const initialYm = parseYearMonth(startDate || conference.startDate);
  const [viewYear, setViewYear] = useState(initialYm.year);
  const [viewMonth, setViewMonth] = useState(initialYm.month);

  // Enrich with live Nager.Date public holidays when modal opens (zero-latency curated holidays render immediately!)
  const intelQuery = useDestinationIntelQuery(conference.id, open);

  useEffect(() => {
    setDraftStart(startDate);
    setDraftEnd(endDate);
  }, [startDate, endDate, conference.id]);

  const handleOpen = () => {
    setDraftStart(startDate);
    setDraftEnd(endDate);
    setPicking("checkin");
    setHoverIso(null);
    setRightTab("schedule");
    setHolidayScopeFilter("all");
    setFocusedHolidayKey(null);
    const ym = parseYearMonth(startDate || conference.startDate);
    setViewYear(ym.year);
    setViewMonth(ym.month);
    setOpen(true);
  };

  const scheduleDays = useMemo(() => buildConferenceScheduleDays(conference), [conference]);
  const scheduleByIso = useMemo(() => {
    const m = new Map<string, (typeof scheduleDays)[number]>();
    for (const d of scheduleDays) m.set(d.iso, d);
    return m;
  }, [scheduleDays]);

  const presets = useMemo(() => buildStayPresets(conference), [conference]);
  const monthCells = useMemo(() => buildMonthGrid(viewYear, viewMonth), [viewYear, viewMonth]);

  const confYm = parseYearMonth(conference.startDate);
  const viewingConfMonth = viewYear === confYm.year && viewMonth === confYm.month;
  const isDomesticChina = conference.countryCode === "CN";

  const allHolidays = useMemo(() => {
    const years = [confYm.year - 1, confYm.year, confYm.year + 1, viewYear];
    return buildDualRegionHolidays({
      conference,
      years,
      liveHolidays: intelQuery.data?.calendarHolidays,
    });
  }, [confYm.year, conference, intelQuery.data?.calendarHolidays, viewYear]);

  const holidayInfo = useMemo(
    () =>
      collectRelevantTripHolidays({
        allHolidays,
        confStart: conference.startDate,
        confEnd: conference.endDate,
        stayStart: draftStart,
        stayEnd: draftEnd,
        viewYear,
        viewMonth,
      }),
    [allHolidays, conference.endDate, conference.startDate, draftEnd, draftStart, viewMonth, viewYear]
  );

  const chinaHolidaysCount = useMemo(
    () => holidayInfo.relevantList.filter((h) => h.scope === "china").length,
    [holidayInfo.relevantList]
  );
  const localHolidaysCount = useMemo(
    () => holidayInfo.relevantList.filter((h) => h.scope === "local").length,
    [holidayInfo.relevantList]
  );

  const filteredHolidays = useMemo(
    () =>
      holidayScopeFilter === "all"
        ? holidayInfo.relevantList
        : holidayInfo.relevantList.filter((h) => h.scope === holidayScopeFilter),
    [holidayInfo.relevantList, holidayScopeFilter]
  );

  const committedNights = Math.max(1, diffDaysIso(startDate, endDate));
  const coverage = useMemo(
    () => describeStayCoverage(conference, draftStart, draftEnd),
    [conference, draftStart, draftEnd]
  );

  const differsFromRecommended =
    draftStart !== conference.recommendedCheckin || draftEnd !== conference.recommendedCheckout;

  // Compute effective highlight range (with hover preview when picking checkout)
  const previewEnd =
    picking === "checkout" && hoverIso && hoverIso > draftStart ? hoverIso : draftEnd;

  const handlePickDate = (iso: string) => {
    if (picking === "checkin") {
      setDraftStart(iso);
      if (iso >= draftEnd || diffDaysIso(iso, draftEnd) > 30) {
        setDraftEnd(addDaysIso(iso, 1));
      }
      setPicking("checkout");
      return;
    }

    if (iso <= draftStart) {
      setDraftStart(iso);
      setDraftEnd(addDaysIso(iso, 1));
      setPicking("checkout");
      return;
    }

    const span = diffDaysIso(draftStart, iso);
    if (span > 30) {
      setDraftEnd(addDaysIso(draftStart, 30));
    } else {
      setDraftEnd(iso);
    }
    setPicking("checkin");
  };

  const handleApplyPreset = (checkin: string, checkout: string) => {
    setDraftStart(checkin);
    setDraftEnd(checkout);
    setPicking("checkin");
    const ym = parseYearMonth(checkin);
    setViewYear(ym.year);
    setViewMonth(ym.month);
  };

  const handleJumpToHoliday = (iso: string, scope: HolidayScope) => {
    const ym = parseYearMonth(iso);
    setViewYear(ym.year);
    setViewMonth(ym.month);
    setRightTab("holidays");
    setHolidayScopeFilter("all");
    setFocusedHolidayKey(`${scope}:${iso}`);
  };

  const handleConfirm = () => {
    const safeEnd = draftEnd > draftStart ? draftEnd : addDaysIso(draftStart, 1);
    onChange(draftStart, safeEnd);
    setOpen(false);
  };

  const handleReset = () => {
    setDraftStart(conference.recommendedCheckin);
    setDraftEnd(conference.recommendedCheckout);
    setPicking("checkin");
    const ym = parseYearMonth(conference.recommendedCheckin);
    setViewYear(ym.year);
    setViewMonth(ym.month);
    if (onReset) {
      onReset();
      setOpen(false);
    } else {
      onChange(conference.recommendedCheckin, conference.recommendedCheckout);
      setOpen(false);
    }
  };

  const triggerNode =
    variant === "searchbar" ? (
      <button
        type="button"
        onClick={handleOpen}
        aria-label="选择入住与退房日期及查看会议日程与两地节日"
        className={cn(
          "group flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-left transition-colors hover:bg-subtle/75 focus:outline-none focus:ring-2 focus:ring-brand-soft",
          className
        )}
      >
        <div className="flex min-w-0 items-center gap-3">
          <Calendar className="h-4 w-4 shrink-0 text-brand" strokeWidth={1.75} />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-ink-3">
              <span>{isCustom ? "已选入住与退房" : "入住与退房（可自选）"}</span>
              {isCustom ? (
                <span className="rounded bg-brand-soft px-1.5 py-0.2 text-[10px] font-semibold text-brand">
                  自定义
                </span>
              ) : null}
            </div>
            <div className="num truncate text-[14px] font-semibold text-ink group-hover:text-brand">
              {startDate.slice(5)} – {endDate.slice(5)}（{committedNights} 晚）
            </div>
          </div>
        </div>
        <ChevronDown className="h-4 w-4 shrink-0 text-ink-3 transition-transform group-hover:text-ink" />
      </button>
    ) : variant === "pill" ? (
      <button
        type="button"
        onClick={handleOpen}
        aria-label="点击打开会议时间表与两地节日日历自定义入住与退房日期"
        className={cn(
          "num inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-brand-soft px-3 py-1 text-[12px] font-semibold text-brand transition-colors hover:bg-brand hover:text-white",
          className
        )}
      >
        <CalendarDays className="h-3.5 w-3.5 shrink-0" />
        <span>
          {startDate.slice(5)} – {endDate.slice(5)} · {committedNights} 晚
        </span>
        <Pencil className="h-3 w-3 opacity-80" />
      </button>
    ) : (
      <Button type="button" variant="secondary" size="sm" onClick={handleOpen} className={className}>
        <CalendarDays className="h-3.5 w-3.5" />
        <span>
          日历选起止日（{startDate.slice(5)}–{endDate.slice(5)}）
        </span>
      </Button>
    );

  return (
    <>
      {triggerNode}

      <AdaptiveModal
        open={open}
        onClose={() => setOpen(false)}
        title={`${conference.shortName} · 会议日程与入住退房选择`}
        subtitle={`官方会期 ${conference.startDate} – ${conference.endDate}（${conference.cityZh}），已同步标注国内及当地节日习俗，方便统筹两地奔波行程。`}
        maxWidth={840}
        footer={
          <div className="flex w-full flex-wrap items-center justify-between gap-2.5">
            <div>
              {differsFromRecommended || isCustom ? (
                <Button type="button" variant="ghost" size="sm" onClick={handleReset}>
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>恢复建议日期</span>
                </Button>
              ) : (
                <span className="text-[12px] text-ink-3">支持 1–30 晚自由选择 · 同步标注国内/当地节日</span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <Button type="button" variant="secondary" size="sm" onClick={() => setOpen(false)}>
                取消
              </Button>
              <Button type="button" size="sm" onClick={handleConfirm}>
                <Check className="h-3.5 w-3.5" />
                <span>确认入住与退房（{coverage.nights} 晚）</span>
              </Button>
            </div>
          </div>
        }
      >
        <div className="flex flex-col gap-3.5">
          {/* 1. Live Check-in / Check-out Selection Strip */}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <div
              role="button"
              tabIndex={0}
              onClick={() => setPicking("checkin")}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setPicking("checkin");
                }
              }}
              className={cn(
                "cursor-pointer rounded-xl border p-3 transition-colors",
                picking === "checkin"
                  ? "border-brand bg-brand-soft/45 ring-1 ring-brand/20"
                  : "border-line bg-subtle/40 hover:border-line-strong"
              )}
            >
              <div className="flex items-center justify-between gap-2 text-[11.5px]">
                <span className="font-bold text-brand">① 入住 / 行程开始</span>
                <span className="text-ink-3">{coverage.checkinNoteZh}</span>
              </div>
              <div className="mt-1.5 flex items-center justify-between gap-2">
                <span className="num text-[15px] font-bold text-ink">
                  {draftStart}（{weekdayLabelZh(draftStart)}）
                </span>
                <input
                  type="date"
                  aria-label="直接选择入住日期"
                  value={draftStart}
                  onClick={(e) => e.stopPropagation()}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (!/^\d{4}-\d{2}-\d{2}$/.test(val)) return;
                    setDraftStart(val);
                    if (val >= draftEnd || diffDaysIso(val, draftEnd) > 30) {
                      setDraftEnd(addDaysIso(val, 1));
                    }
                    const ym = parseYearMonth(val);
                    setViewYear(ym.year);
                    setViewMonth(ym.month);
                  }}
                  className="num h-7 rounded-md border border-line bg-surface px-1.5 text-[11.5px] text-ink-2 outline-none focus:border-brand"
                />
              </div>
            </div>

            <div
              role="button"
              tabIndex={0}
              onClick={() => setPicking("checkout")}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setPicking("checkout");
                }
              }}
              className={cn(
                "cursor-pointer rounded-xl border p-3 transition-colors",
                picking === "checkout"
                  ? "border-brand bg-brand-soft/45 ring-1 ring-brand/20"
                  : "border-line bg-subtle/40 hover:border-line-strong"
              )}
            >
              <div className="flex items-center justify-between gap-2 text-[11.5px]">
                <span className="font-bold text-brand">② 退房 / 行程结束</span>
                <span className="text-ink-3">{coverage.checkoutNoteZh}</span>
              </div>
              <div className="mt-1.5 flex items-center justify-between gap-2">
                <span className="num text-[15px] font-bold text-ink">
                  {draftEnd}（{weekdayLabelZh(draftEnd)}）
                </span>
                <input
                  type="date"
                  aria-label="直接选择退房日期"
                  value={draftEnd}
                  min={addDaysIso(draftStart, 1)}
                  max={addDaysIso(draftStart, 30)}
                  onClick={(e) => e.stopPropagation()}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (!/^\d{4}-\d{2}-\d{2}$/.test(val)) return;
                    if (val <= draftStart) {
                      setDraftEnd(addDaysIso(draftStart, 1));
                    } else if (diffDaysIso(draftStart, val) > 30) {
                      setDraftEnd(addDaysIso(draftStart, 30));
                    } else {
                      setDraftEnd(val);
                    }
                    const ym = parseYearMonth(val);
                    setViewYear(ym.year);
                    setViewMonth(ym.month);
                  }}
                  className="num h-7 rounded-md border border-line bg-surface px-1.5 text-[11.5px] text-ink-2 outline-none focus:border-brand"
                />
              </div>
            </div>
          </div>

          {/* Coverage summary & Dual-Region Holiday Highlight Strip */}
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-subtle/60 px-3.5 py-2 text-[12px]">
              <span className="font-medium text-ink">
                <strong className="num text-brand">{coverage.nights} 晚</strong>（{coverage.nights + 1} 天） ·{" "}
                {coverage.summaryZh}
              </span>
              <span className="text-[11.5px] text-ink-3">
                {picking === "checkin" ? "点击日历或右侧日程选择「入住日」" : "继续点击选择「退房日」"}
              </span>
            </div>

            {holidayInfo.highlights.length > 0 ? (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-surface px-3 py-2 text-[11.5px]">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 font-semibold text-ink">
                    <Sparkles className="h-3.5 w-3.5 text-rose-500" />
                    <span>两地节日节点：</span>
                  </span>
                  {holidayInfo.highlights.map((h) => (
                    <button
                      key={`${h.scope}:${h.iso}`}
                      type="button"
                      onClick={() => handleJumpToHoliday(h.iso, h.scope)}
                      title={h.tipZh}
                      className={cn(
                        "num inline-flex cursor-pointer items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold transition-opacity hover:opacity-85",
                        h.scope === "china"
                          ? "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-800/70 dark:bg-rose-950/40 dark:text-rose-300"
                          : "border-violet-200 bg-violet-50 text-violet-700 dark:border-violet-800/70 dark:bg-violet-950/40 dark:text-violet-300"
                      )}
                    >
                      <span>{h.scope === "china" ? "国内" : "当地"}</span>
                      <span>
                        {h.iso.slice(5)} {h.shortTagZh}
                      </span>
                      <span className="opacity-75">· {h.relationLabelZh}</span>
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => setRightTab("holidays")}
                  className="shrink-0 font-semibold text-brand hover:underline"
                >
                  看习俗与安排 →
                </button>
              </div>
            ) : null}
          </div>

          <div className="flex flex-wrap gap-1.5">
            {presets.map((p) => {
              const active = draftStart === p.checkin && draftEnd === p.checkout;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => handleApplyPreset(p.checkin, p.checkout)}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[12px] font-medium transition-colors",
                    active
                      ? "border-brand bg-brand text-white"
                      : "border-line bg-surface text-ink-2 hover:border-brand/50 hover:text-ink"
                  )}
                >
                  <span>{p.labelZh}</span>
                  <span className={cn("num text-[11px]", active ? "text-white/85" : "text-ink-3")}>
                    {p.nights}晚
                  </span>
                </button>
              );
            })}
          </div>

          {/* 2. Main 2-Column Interactive Calendar + Official Conference Schedule & Dual-Region Holidays */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.12fr_0.88fr]">
            {/* LEFT: Month Calendar with Conference Phases + Domestic & Local Holiday Tags */}
            <div className="rounded-xl border border-line bg-surface p-3.5">
              <div className="mb-3 flex items-center justify-between gap-2">
                <button
                  type="button"
                  aria-label="上一个月"
                  onClick={() => {
                    const prev = shiftMonth(viewYear, viewMonth, -1);
                    setViewYear(prev.year);
                    setViewMonth(prev.month);
                  }}
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-line text-ink-2 hover:bg-subtle hover:text-ink"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>

                <div className="flex items-center gap-2">
                  <strong className="num text-[14.5px] font-bold text-ink">
                    {viewYear} 年 {viewMonth} 月
                  </strong>
                  {!viewingConfMonth ? (
                    <button
                      type="button"
                      onClick={() => {
                        setViewYear(confYm.year);
                        setViewMonth(confYm.month);
                      }}
                      className="rounded-md bg-brand-soft px-2 py-0.5 text-[11px] font-semibold text-brand hover:bg-brand hover:text-white"
                    >
                      回到会期月
                    </button>
                  ) : null}
                </div>

                <button
                  type="button"
                  aria-label="下一个月"
                  onClick={() => {
                    const next = shiftMonth(viewYear, viewMonth, 1);
                    setViewYear(next.year);
                    setViewMonth(next.month);
                  }}
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-line text-ink-2 hover:bg-subtle hover:text-ink"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>

              {/* Weekday Headers */}
              <div className="mb-1 grid grid-cols-7 text-center text-[11px] font-semibold text-ink-3">
                {WEEKDAY_HEADERS.map((w) => (
                  <div key={w} className="py-1">
                    {w}
                  </div>
                ))}
              </div>

              {/* Day Cells */}
              <div
                className="grid grid-cols-7 gap-y-1"
                onMouseLeave={() => setHoverIso(null)}
              >
                {monthCells.map((cell) => {
                  const confDay = scheduleByIso.get(cell.iso);
                  const dayHolidays = holidayInfo.byIso.get(cell.iso) ?? [];
                  const primaryHoliday = dayHolidays[0] ?? null;
                  const hasChinaHoliday = dayHolidays.some((h) => h.scope === "china");
                  const hasLocalHoliday = dayHolidays.some((h) => h.scope === "local");
                  const isStart = cell.iso === draftStart;
                  const isEnd = cell.iso === previewEnd && previewEnd > draftStart;
                  const isInRange = cell.iso > draftStart && cell.iso < previewEnd;

                  const tooltipParts: string[] = [];
                  if (confDay) tooltipParts.push(`${conference.shortName}: ${confDay.titleZh}`);
                  for (const h of dayHolidays) {
                    tooltipParts.push(
                      `[${h.scope === "china" ? "国内" : `${conference.cityZh}当地`}] ${h.nameZh}：${h.tipZh}`
                    );
                  }

                  return (
                    <button
                      key={cell.iso}
                      type="button"
                      data-iso={cell.iso}
                      title={tooltipParts.length > 0 ? tooltipParts.join("\n") : undefined}
                      onMouseEnter={() => {
                        if (picking === "checkout") setHoverIso(cell.iso);
                      }}
                      onClick={() => handlePickDate(cell.iso)}
                      className={cn(
                        "relative flex h-[54px] flex-col items-center justify-center rounded-lg px-0.5 text-center transition-colors",
                        !cell.inMonth && "opacity-40",
                        isStart || isEnd
                          ? "bg-brand font-bold text-white shadow-xs"
                          : isInRange
                            ? "rounded-none bg-brand-soft text-brand font-semibold"
                            : confDay
                              ? "bg-subtle/80 text-ink hover:bg-brand-soft/60"
                              : primaryHoliday
                                ? primaryHoliday.scope === "china"
                                  ? "bg-rose-50/75 text-ink hover:bg-rose-100/75 dark:bg-rose-950/25 dark:hover:bg-rose-950/45"
                                  : "bg-violet-50/75 text-ink hover:bg-violet-100/75 dark:bg-violet-950/25 dark:hover:bg-violet-950/45"
                                : "text-ink hover:bg-subtle"
                      )}
                    >
                      {/* Top-right dual-region holiday corner dot when cell label is occupied by 入住/退房/会期 */}
                      {(isStart || isEnd || confDay) && primaryHoliday ? (
                        <span
                          aria-hidden="true"
                          className="absolute top-1 right-1 flex items-center gap-0.5"
                        >
                          {hasChinaHoliday ? (
                            <span
                              className={cn(
                                "h-1.5 w-1.5 rounded-full",
                                isStart || isEnd ? "bg-rose-200" : "bg-rose-500"
                              )}
                            />
                          ) : null}
                          {hasLocalHoliday ? (
                            <span
                              className={cn(
                                "h-1.5 w-1.5 rounded-full",
                                isStart || isEnd ? "bg-violet-200" : "bg-violet-500"
                              )}
                            />
                          ) : null}
                        </span>
                      ) : null}

                      <span className="num text-[13px] leading-none">{cell.day}</span>

                      {isStart ? (
                        <span className="mt-0.5 text-[9.5px] leading-none font-semibold text-white/95">
                          入住
                        </span>
                      ) : isEnd ? (
                        <span className="mt-0.5 text-[9.5px] leading-none font-semibold text-white/95">
                          退房
                        </span>
                      ) : confDay ? (
                        <span className="mt-0.5 inline-flex max-w-full items-center gap-0.5 text-[9.5px] leading-none font-medium">
                          <span
                            className={cn(
                              "h-1.5 w-1.5 shrink-0 rounded-full",
                              isInRange ? "bg-brand" : PHASE_DOT_CLASS[confDay.tone]
                            )}
                          />
                          <span className="truncate">{confDay.shortTagZh}</span>
                        </span>
                      ) : primaryHoliday ? (
                        <span
                          className={cn(
                            "mt-0.5 max-w-full truncate px-0.5 text-[9.5px] leading-none font-semibold",
                            isInRange
                              ? "text-brand"
                              : primaryHoliday.scope === "china"
                                ? "text-rose-600 dark:text-rose-400"
                                : "text-violet-600 dark:text-violet-400"
                          )}
                        >
                          {primaryHoliday.shortTagZh}
                        </span>
                      ) : (
                        <span className="mt-0.5 h-[10px]" aria-hidden="true" />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Compact Legend */}
              <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-line pt-2.5 text-[11px] text-ink-3">
                <span className="inline-flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-amber-500" />
                  报到/前序
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-brand" />
                  主会核心
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" />
                  Workshop/闭幕
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-rose-500" />
                  国内节日
                </span>
                {!isDomesticChina ? (
                  <span className="inline-flex items-center gap-1">
                    <span className="h-2 w-2 rounded-full bg-violet-500" />
                    {conference.cityZh}当地节日/习俗
                  </span>
                ) : null}
                <span className="inline-flex items-center gap-1">
                  <span className="h-2 w-2 rounded-sm bg-brand-soft ring-1 ring-brand/40" />
                  已选住店区间
                </span>
              </div>
            </div>

            {/* RIGHT: Tabbed Official Schedule & Dual-Region Holidays / Cultural Customs Panel */}
            <div className="flex flex-col rounded-xl border border-line bg-subtle/35 p-3.5">
              {/* Right Panel Switcher */}
              <div className="mb-2.5 grid grid-cols-2 gap-1 rounded-lg border border-line bg-surface p-0.5">
                <button
                  type="button"
                  onClick={() => setRightTab("schedule")}
                  className={cn(
                    "inline-flex items-center justify-center gap-1 rounded-md py-1.5 text-[12px] font-semibold transition-colors",
                    rightTab === "schedule"
                      ? "bg-brand-soft text-brand shadow-2xs"
                      : "text-ink-2 hover:text-ink"
                  )}
                >
                  <CalendarDays className="h-3.5 w-3.5" />
                  <span>会议日程 ({scheduleDays.length}天)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setRightTab("holidays")}
                  className={cn(
                    "inline-flex items-center justify-center gap-1 rounded-md py-1.5 text-[12px] font-semibold transition-colors",
                    rightTab === "holidays"
                      ? "bg-brand-soft text-brand shadow-2xs"
                      : "text-ink-2 hover:text-ink"
                  )}
                >
                  <Globe2 className="h-3.5 w-3.5" />
                  <span>两地节日 ({holidayInfo.relevantList.length})</span>
                </button>
              </div>

              {rightTab === "schedule" ? (
                <>
                  <div className="flex max-h-[280px] flex-col gap-1.5 overflow-y-auto pr-0.5">
                    {scheduleDays.map((d) => {
                      const inStay = d.iso >= draftStart && d.iso <= draftEnd;
                      const isCheckinDay = d.iso === draftStart;
                      const isCheckoutDay = d.iso === draftEnd;
                      const dayHolidays = holidayInfo.byIso.get(d.iso) ?? [];

                      return (
                        <button
                          key={d.iso}
                          type="button"
                          onClick={() => {
                            handlePickDate(d.iso);
                            const ym = parseYearMonth(d.iso);
                            setViewYear(ym.year);
                            setViewMonth(ym.month);
                          }}
                          className={cn(
                            "flex w-full items-start justify-between gap-2 rounded-lg border px-2.5 py-2 text-left transition-colors",
                            inStay
                              ? "border-brand/30 bg-surface shadow-[0_1px_1px_rgba(0,0,0,0.03)] hover:border-brand"
                              : "border-line bg-surface/55 opacity-70 hover:opacity-100 hover:border-line-strong"
                          )}
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="num text-[12px] font-bold text-ink">
                                {d.shortDate} {d.weekdayZh}
                              </span>
                              <span
                                className={cn(
                                  "rounded px-1.5 py-0.5 text-[10px] font-semibold",
                                  PHASE_BADGE_CLASS[d.tone]
                                )}
                              >
                                {d.shortTagZh}
                              </span>
                              {dayHolidays.map((h) => (
                                <span
                                  key={`${h.scope}:${h.iso}`}
                                  className={cn(
                                    "rounded px-1.5 py-0.5 text-[10px] font-semibold",
                                    h.scope === "china"
                                      ? "bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300"
                                      : "bg-violet-50 text-violet-700 dark:bg-violet-950/40 dark:text-violet-300"
                                  )}
                                >
                                  {h.scope === "china" ? "国内" : "当地"}·{h.shortTagZh}
                                </span>
                              ))}
                              {isCheckinDay ? (
                                <span className="rounded bg-brand px-1.5 py-0.5 text-[10px] font-semibold text-white">
                                  入住
                                </span>
                              ) : null}
                              {isCheckoutDay ? (
                                <span className="rounded bg-brand px-1.5 py-0.5 text-[10px] font-semibold text-white">
                                  退房
                                </span>
                              ) : null}
                            </div>
                            <div className="mt-0.5 text-[11.5px] font-medium text-ink-2">
                              {d.titleZh}
                            </div>
                          </div>
                          <span
                            className={cn(
                              "mt-0.5 shrink-0 text-[10.5px] font-medium",
                              inStay ? "text-ok" : "text-ink-3"
                            )}
                          >
                            {inStay ? "在行程内" : "未涵盖"}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <p className="mt-2.5 border-t border-line pt-2 text-[11px] leading-relaxed text-ink-3">
                    点击日程中任意一天同样可设为入住或退房日；切换至上方「两地节日」可查看国内与 {conference.cityZh} 当地节假日及习俗提醒。
                  </p>
                </>
              ) : (
                <>
                  {/* Scope Filter Pills */}
                  {!isDomesticChina ? (
                    <div className="mb-2 flex flex-wrap items-center gap-1.5 text-[11px]">
                      {(
                        [
                          { id: "all", label: `全部 (${holidayInfo.relevantList.length})` },
                          { id: "china", label: `国内 (${chinaHolidaysCount})` },
                          { id: "local", label: `${conference.cityZh}当地 (${localHolidaysCount})` },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setHolidayScopeFilter(opt.id)}
                          className={cn(
                            "rounded-full border px-2.5 py-0.5 font-semibold transition-colors",
                            holidayScopeFilter === opt.id
                              ? "border-brand bg-brand text-white"
                              : "border-line bg-surface text-ink-2 hover:text-ink"
                          )}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  ) : null}

                  <div className="flex max-h-[258px] flex-col gap-2 overflow-y-auto pr-0.5">
                    {filteredHolidays.length === 0 ? (
                      <div className="rounded-lg border border-line bg-surface/70 px-3 py-6 text-center text-[12px] text-ink-3">
                        当前月份与会期前后暂无重合的法定节假日，可翻动左侧月历查看前后月份。
                      </div>
                    ) : (
                      filteredHolidays.map((h) => {
                        const key = `${h.scope}:${h.iso}`;
                        const isFocused = focusedHolidayKey === key;
                        return (
                          <button
                            key={key}
                            type="button"
                            onClick={() => {
                              const ym = parseYearMonth(h.iso);
                              setViewYear(ym.year);
                              setViewMonth(ym.month);
                              setFocusedHolidayKey(key);
                            }}
                            className={cn(
                              "flex w-full flex-col gap-1 rounded-lg border px-2.5 py-2 text-left transition-colors",
                              isFocused
                                ? "border-brand bg-surface ring-1 ring-brand/25"
                                : "border-line bg-surface hover:border-line-strong"
                            )}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-1.5">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="num text-[12px] font-bold text-ink">
                                  {h.iso.slice(5)} {weekdayLabelZh(h.iso)}
                                </span>
                                <span
                                  className={cn(
                                    "rounded px-1.5 py-0.5 text-[10px] font-semibold",
                                    h.scope === "china"
                                      ? "bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300"
                                      : "bg-violet-50 text-violet-700 dark:bg-violet-950/40 dark:text-violet-300"
                                  )}
                                >
                                  {h.scope === "china" ? "国内节日" : `${conference.cityZh}当地`}
                                </span>
                                <span className="rounded bg-subtle px-1.5 py-0.5 text-[10px] text-ink-3">
                                  {h.kind === "cultural_custom" ? "习俗节点" : "法定公休"}
                                </span>
                              </div>
                              <span
                                className={cn(
                                  "num text-[10.5px] font-semibold",
                                  h.duringConference || h.inSelectedStay ? "text-brand" : "text-ink-3"
                                )}
                              >
                                {h.relationLabelZh}
                              </span>
                            </div>
                            <div className="text-[12px] font-bold text-ink">{h.nameZh}</div>
                            <p className="text-[11.5px] leading-relaxed text-ink-2">{h.tipZh}</p>
                          </button>
                        );
                      })
                    )}
                  </div>

                  <p className="mt-2.5 border-t border-line pt-2 text-[11px] leading-relaxed text-ink-3">
                    点击任意节日可定位对应月历；已结合内置两地文化习俗与 Nager.Date 实时全球公休假期，方便规划春运衔接与当地行程。
                  </p>
                </>
              )}
            </div>
          </div>
        </div>
      </AdaptiveModal>
    </>
  );
}
