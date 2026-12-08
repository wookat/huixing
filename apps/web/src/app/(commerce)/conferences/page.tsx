"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Calendar, MapPin, RotateCcw, Search } from "lucide-react";
import {
  CCF_CATALOG,
  CCF_CATALOG_STATS,
  CCF_SUBFIELD_LIST,
  classifyConferenceStatus,
  OFFICIAL_COUNTRY_STANDARDS,
  resolveCityAdjustedStandard,
  type CcfSubfield,
  type ConferenceLifecycleStatus,
} from "@anchorpass/playbooks";
import { SlidingTabs } from "@/components/MotionPrimitives";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { Button } from "@/components/ui/button";
import { useTrip } from "@/lib/trip-store";
import { cn } from "@/lib/cn";

const STATUS_META: Record<ConferenceLifecycleStatus, { label: string; cls: string }> = {
  active_prep: { label: "审稿与录用筹备中", cls: "bg-ok-bg text-ok" },
  upcoming: { label: "即将截稿 / 未来年度", cls: "bg-brand-soft text-brand" },
  past: { label: "已闭幕归档", cls: "bg-subtle text-ink-3" },
};

export default function ConferencesDirectoryPage() {
  const { updateIntent, markPlanStarted } = useTrip();

  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | ConferenceLifecycleStatus>("all");
  const [rankFilter, setRankFilter] = useState<"all" | "A" | "B" | "C" | "N">("all");
  const [subFilter, setSubFilter] = useState<"all" | CcfSubfield>("all");
  const [yearFilter, setYearFilter] = useState<string>("all");
  const [visibleCount, setVisibleCount] = useState(36);

  const availableYears = useMemo(() => {
    const yrs = Array.from(new Set(CCF_CATALOG.map((c) => c.year))).sort((a, b) => b - a);
    return yrs.filter((y) => y >= 2025).map(String);
  }, []);

  useEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    const sub = sp.get("sub") as CcfSubfield | null;
    const q = sp.get("q");
    const st = sp.get("status") as ConferenceLifecycleStatus | null;
    if (sub && CCF_SUBFIELD_LIST.some((x) => x.id === sub)) setSubFilter(sub);
    if (q) setQuery(q);
    if (st && (st === "active_prep" || st === "upcoming" || st === "past")) setStatusFilter(st);
  }, []);

  const enriched = useMemo(() => {
    return CCF_CATALOG.map((c) => ({
      ...c,
      lifecycle: classifyConferenceStatus(c),
      countryNameZh: OFFICIAL_COUNTRY_STANDARDS[c.countryCode]?.countryNameZh ?? c.countryCode,
    }));
  }, []);

  const statusCounts = useMemo(() => {
    let active_prep = 0;
    let upcoming = 0;
    let past = 0;
    for (const c of enriched) {
      if (c.lifecycle === "active_prep") active_prep++;
      else if (c.lifecycle === "upcoming") upcoming++;
      else past++;
    }
    return { all: enriched.length, active_prep, upcoming, past };
  }, [enriched]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return enriched.filter((c) => {
      if (statusFilter !== "all" && c.lifecycle !== statusFilter) return false;
      if (rankFilter !== "all" && c.ccfRank !== rankFilter) return false;
      if (subFilter !== "all" && c.sub !== subFilter) return false;
      if (yearFilter === "older") {
        if (c.year >= 2025) return false;
      } else if (yearFilter !== "all" && String(c.year) !== yearFilter) {
        return false;
      }
      if (!q) return true;
      return (
        c.shortName.toLowerCase().includes(q) ||
        c.venueBase.toLowerCase().includes(q) ||
        c.fullName.toLowerCase().includes(q) ||
        c.cityZh.toLowerCase().includes(q) ||
        c.placeRaw.toLowerCase().includes(q) ||
        c.countryNameZh.toLowerCase().includes(q) ||
        c.subLabelZh.toLowerCase().includes(q)
      );
    });
  }, [enriched, query, rankFilter, statusFilter, subFilter, yearFilter]);

  const shown = filtered.slice(0, visibleCount);
  const hasFilters = Boolean(
    query || statusFilter !== "all" || rankFilter !== "all" || subFilter !== "all" || yearFilter !== "all"
  );

  return (
    <div className="flex min-h-dvh flex-col bg-app text-ink">
      <SiteHeader />

      <main className="mx-auto flex w-full max-w-[1200px] flex-1 flex-col gap-6 px-5 py-8 pb-16">
        <section className="rounded-2xl border border-line bg-surface p-6 shadow-[var(--sh-sm)]">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="text-[22px] font-bold tracking-tight text-ink">
                CCF 与前沿国际学术会议目录（{CCF_CATALOG_STATS.totalEditions} 届）
              </h1>
              <p className="mt-1 text-[13.5px] text-ink-2">
                实时同步 ccfddl/ccf-deadlines，覆盖 CCF-A ({CCF_CATALOG_STATS.ccfA}) / B ({CCF_CATALOG_STATS.ccfB}) / C ({CCF_CATALOG_STATS.ccfC}) 及前沿顶会 ({CCF_CATALOG_STATS.ccfN}，含 COLM / CoRL / RSS / MLSys / WACV)；点开任意一届即进入工作台。
              </p>
            </div>
            <Link
              href="/start"
              className="hx-tactile inline-flex h-9 items-center rounded-full bg-brand px-4 text-[13px] font-semibold text-white no-underline hover:bg-brand-hover"
            >
              3 步定制行程
            </Link>
          </div>

          {/* Search + Rank + Year */}
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <div className="relative min-w-[260px] flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-ink-3" />
              <input
                type="search"
                aria-label="搜索 CCF 会议"
                placeholder="搜会议简称、英文全称、主办城市或国家（如 AAAI / SIGMOD / CHI / 维也纳）…"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setVisibleCount(36);
                }}
                className="h-10 w-full rounded-xl border border-line-strong bg-surface pr-3.5 pl-10 text-[13.5px] text-ink outline-none transition-colors focus:border-brand focus:ring-2 focus:ring-brand-soft"
              />
            </div>

            <SlidingTabs
              items={[
                { id: "all", label: "全等级" },
                { id: "A", label: "CCF-A" },
                { id: "B", label: "CCF-B" },
                { id: "C", label: "CCF-C" },
                { id: "N", label: "前沿顶会" },
              ]}
              value={rankFilter}
              onChange={(r) => {
                setRankFilter(r);
                setVisibleCount(36);
              }}
              layoutId="hx-v3-conf-rank"
              ariaLabel="按 CCF 等级筛选"
            />

            <SlidingTabs
              items={["all", ...availableYears, "older"].map((yr) => ({
                id: yr,
                label: yr === "all" ? "全年份" : yr === "older" ? "更早" : yr,
              }))}
              value={yearFilter}
              onChange={(yr) => {
                setYearFilter(yr);
                setVisibleCount(36);
              }}
              layoutId="hx-v3-conf-year"
              ariaLabel="按年份筛选"
            />
          </div>

          {/* Lifecycle + Subfields */}
          <div className="mt-4 flex flex-wrap gap-2">
            {(
              [
                { id: "all", label: `全部 (${statusCounts.all})` },
                { id: "active_prep", label: `筹备中 (${statusCounts.active_prep})` },
                { id: "upcoming", label: `未来年度 (${statusCounts.upcoming})` },
                { id: "past", label: `已闭幕 (${statusCounts.past})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                className="hx-chip"
                data-active={statusFilter === tab.id}
                onClick={() => {
                  setStatusFilter(tab.id);
                  setVisibleCount(36);
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="mt-2.5 flex flex-wrap gap-1.5">
            <button
              type="button"
              className="hx-chip"
              data-active={subFilter === "all"}
              onClick={() => {
                setSubFilter("all");
                setVisibleCount(36);
              }}
            >
              全部领域
            </button>
            {CCF_SUBFIELD_LIST.map((sf) => (
              <button
                key={sf.id}
                type="button"
                className="hx-chip"
                data-active={subFilter === sf.id}
                onClick={() => {
                  setSubFilter(sf.id);
                  setVisibleCount(36);
                }}
              >
                {sf.labelZh}
              </button>
            ))}
          </div>
        </section>

        <div className="flex flex-wrap items-center justify-between gap-2 text-[13px] text-ink-2">
          <span>
            共找到 <strong className="num text-ink">{filtered.length}</strong> 届会议
            {filtered.length > shown.length ? `（已展示前 ${shown.length} 届）` : ""}
          </span>
          {hasFilters ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setQuery("");
                setStatusFilter("all");
                setRankFilter("all");
                setSubFilter("all");
                setYearFilter("all");
                setVisibleCount(36);
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>重置筛选</span>
            </Button>
          ) : null}
        </div>

        {shown.length === 0 ? (
          <div className="rounded-2xl border border-line bg-surface p-12 text-center">
            <p className="text-[15px] font-semibold text-ink">未找到符合条件的会议</p>
            <p className="mt-1 text-[13px] text-ink-3">请尝试切换年份或清空关键词</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {shown.map((c) => {
              const std = resolveCityAdjustedStandard(c.countryCode, c.cityZh, c.placeRaw);
              const stMeta = STATUS_META[c.lifecycle];
              return (
                <article
                  key={c.id}
                  className="flex flex-col justify-between rounded-2xl border border-line bg-surface p-5 shadow-[var(--sh-sm)] transition-[border-color,box-shadow] duration-150 hover:border-line-strong hover:shadow-[var(--sh-md)]"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <strong className="text-[16px] font-bold text-ink">{c.shortName}</strong>
                        <span className="rounded-full bg-brand-soft px-2 py-0.5 text-[11px] font-semibold text-brand">
                          {c.ccfRank === "N" ? "前沿顶会" : `CCF-${c.ccfRank}`}
                        </span>
                      </div>
                      <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium", stMeta.cls)}>
                        {stMeta.label}
                      </span>
                    </div>

                    <p className="mt-1.5 line-clamp-2 text-[12.5px] leading-relaxed text-ink-3" title={c.fullName}>
                      {c.fullName}
                    </p>

                    <div className="mt-3 flex flex-col gap-1.5 text-[13px] text-ink-2">
                      <div className="flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-ink-3" />
                        <span className="truncate">
                          {c.cityZh}（{c.countryNameZh}）
                        </span>
                      </div>
                      <div className="num flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 shrink-0 text-ink-3" />
                        <span>
                          {c.startDate} – {c.endDate}
                        </span>
                      </div>
                    </div>

                    <div className="mt-3 flex flex-wrap gap-1.5">
                      <span className="rounded-full bg-subtle px-2.5 py-0.5 text-[11.5px] text-ink-2">
                        {c.subLabelZh}
                      </span>
                      {std ? (
                        <span className="num rounded-full bg-ok-bg px-2.5 py-0.5 text-[11.5px] font-medium text-ok">
                          法定宿限 {std.currencySymbol}
                          {std.lodging.toLocaleString("en-US")}/晚
                        </span>
                      ) : null}
                    </div>
                  </div>

                  <div className="mt-4 flex items-center gap-2 border-t border-line pt-3.5">
                    <Link
                      href={`/c/${c.id}`}
                      onClick={() => {
                        updateIntent({ conferenceId: c.id });
                        markPlanStarted();
                      }}
                      className="hx-tactile flex h-8 flex-1 items-center justify-center rounded-[9px] bg-brand text-[12.5px] font-semibold text-white no-underline hover:bg-brand-hover"
                    >
                      进入工作台
                    </Link>
                    <Link
                      href={`/c/${c.id}/trip`}
                      onClick={() => {
                        updateIntent({ conferenceId: c.id });
                        markPlanStarted();
                      }}
                      className="hx-tactile flex h-8 items-center justify-center rounded-[9px] border border-line-strong bg-surface px-3 text-[12.5px] font-medium text-ink no-underline hover:bg-subtle"
                    >
                      机票与地图
                    </Link>
                    {c.officialUrl ? (
                      <a
                        href={c.officialUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`${c.shortName} 官方主页`}
                        className="flex h-8 w-8 items-center justify-center rounded-[9px] text-ink-3 transition-colors hover:bg-subtle hover:text-ink"
                      >
                        <ArrowUpRight className="h-4 w-4" />
                      </a>
                    ) : null}
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {filtered.length > shown.length ? (
          <div className="flex justify-center pt-2">
            <Button variant="secondary" pill onClick={() => setVisibleCount((v) => v + 48)}>
              加载更多会议（剩余 {filtered.length - shown.length} 届）
            </Button>
          </div>
        ) : null}
      </main>

      <SiteFooter />
    </div>
  );
}
