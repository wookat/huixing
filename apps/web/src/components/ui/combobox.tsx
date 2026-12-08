"use client";

import React, { useMemo, useState } from "react";
import { Command } from "cmdk";
import { Check, ChevronDown, Compass, GraduationCap, MapPin, Search } from "lucide-react";
import {
  CCF_CATALOG,
  CCF_CATALOG_STATS,
  CHINA_CITIES,
  CONFERENCES,
  resolveConferencePlaybook,
  resolvePolicy,
  resolveUniversityCampus,
  UNIVERSITY_CATALOG_STATS,
  UNIVERSITY_POLICIES,
  type UniversityCampus,
} from "@anchorpass/playbooks";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/cn";

/* =====================================================================
   1. ConferenceCombobox — Instant searchable CCF & Frontier + Flagship picker
   ===================================================================== */
interface ConferenceComboboxProps {
  value: string;
  onChange: (conferenceId: string) => void;
  variant?: "searchbar" | "field" | "compact";
  className?: string;
}

export function ConferenceCombobox({
  value,
  onChange,
  variant = "field",
  className,
}: ConferenceComboboxProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  const selected = useMemo(() => resolveConferencePlaybook(value), [value]);

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      const flagshipIds = new Set(CONFERENCES.map((c) => c.id));
      return [
        ...CONFERENCES.map((c) => ({
          id: c.id,
          shortName: c.shortName,
          fullName: c.fullName,
          cityZh: c.cityZh,
          dateLabel: `${c.startDate.slice(5)}–${c.endDate.slice(5)}`,
          ccfRank: c.ccfRank,
          isFlagship: true,
        })),
        ...CCF_CATALOG.filter((c) => !flagshipIds.has(c.id))
          .slice(0, 32)
          .map((c) => ({
            id: c.id,
            shortName: c.shortName,
            fullName: c.fullName,
            cityZh: c.cityZh,
            dateLabel: c.dateLabel,
            ccfRank: c.ccfRank,
            isFlagship: false,
          })),
      ];
    }
    return CCF_CATALOG.filter(
      (c) =>
        c.shortName.toLowerCase().includes(q) ||
        c.venueBase.toLowerCase().includes(q) ||
        c.fullName.toLowerCase().includes(q) ||
        c.cityZh.toLowerCase().includes(q) ||
        c.subLabelZh.toLowerCase().includes(q)
    )
      .slice(0, 50)
      .map((c) => ({
        id: c.id,
        shortName: c.shortName,
        fullName: c.fullName,
        cityZh: c.cityZh,
        dateLabel: c.dateLabel,
        ccfRank: c.ccfRank,
        isFlagship: CONFERENCES.some((f) => f.id === c.id),
      }));
  }, [query]);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        {variant === "searchbar" ? (
          <button
            type="button"
            className={cn(
              "group flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left transition-colors duration-150 hover:bg-subtle/80 focus-visible:outline-2 focus-visible:outline-brand",
              className
            )}
            aria-label="选择目标国际学术会议"
          >
            <Compass className="h-4 w-4 shrink-0 text-brand" strokeWidth={1.75} />
            <div className="min-w-0 flex-1">
              <div className="text-[11px] font-medium text-ink-3">目标学术会议</div>
              <div className="truncate text-[14.5px] font-semibold text-ink">
                {selected.shortName} · {selected.cityZh}
              </div>
            </div>
            <ChevronDown className="h-4 w-4 shrink-0 text-ink-3 transition-transform duration-200 group-data-[state=open]:rotate-180" />
          </button>
        ) : (
          <button
            type="button"
            className={cn(
              "group flex w-full items-center justify-between gap-2 rounded-[10px] border border-line-strong bg-surface px-3 text-left text-[13.5px] text-ink transition-colors hover:border-brand/60",
              variant === "compact" ? "h-8 text-[12.5px]" : "h-10",
              className
            )}
          >
            <span className="flex min-w-0 items-center gap-2 truncate font-medium">
              <Compass className="h-3.5 w-3.5 shrink-0 text-brand" />
              <span className="truncate">
                {selected.shortName} · {selected.cityZh}
              </span>
            </span>
            <ChevronDown className="h-3.5 w-3.5 shrink-0 text-ink-3 transition-transform duration-200 group-data-[state=open]:rotate-180" />
          </button>
        )}
      </PopoverTrigger>

      <PopoverContent className="w-[min(92vw,420px)] overflow-hidden p-0">
        <Command shouldFilter={false} className="flex flex-col">
          <div className="flex items-center gap-2 border-b border-line px-3.5 py-2.5">
            <Search className="h-4 w-4 shrink-0 text-ink-3" />
            <Command.Input
              value={query}
              onValueChange={setQuery}
              placeholder="搜会议简称、全称或城市（如 AAAI / CVPR / ICLR / 维也纳）…"
              className="w-full bg-transparent text-[13.5px] text-ink outline-none placeholder:text-ink-3"
            />
          </div>
          <Command.List className="max-h-[300px] overflow-y-auto p-1.5">
            {items.length === 0 ? (
              <div className="py-8 text-center text-[13px] text-ink-3">未找到匹配的会议</div>
            ) : (
              items.map((c) => {
                const isSelected = c.id === value;
                return (
                  <Command.Item
                    key={c.id}
                    value={c.id}
                    onSelect={() => {
                      onChange(c.id);
                      setOpen(false);
                      setQuery("");
                    }}
                    className={cn(
                      "flex cursor-pointer items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition-colors",
                      isSelected ? "bg-brand-soft text-brand" : "hover:bg-subtle data-[selected=true]:bg-subtle"
                    )}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className={cn("text-[13.5px] font-semibold", isSelected ? "text-brand" : "text-ink")}>
                          {c.shortName}
                        </span>
                        <span className="text-[12.5px] text-ink-2">· {c.cityZh}</span>
                        <span className="rounded-full bg-subtle px-1.5 py-0.5 text-[10.5px] font-semibold text-ink-2">
                          {c.ccfRank === "N" ? "前沿" : `CCF-${c.ccfRank}`}
                        </span>
                      </div>
                      <div className="mt-0.5 truncate text-[11.5px] text-ink-3">
                        {c.fullName}
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className="num text-[11.5px] text-ink-3">{c.dateLabel}</span>
                      {isSelected ? <Check className="h-4 w-4 text-brand" /> : null}
                    </div>
                  </Command.Item>
                );
              })
            )}
          </Command.List>
          <div className="border-t border-line bg-subtle/50 px-3.5 py-2 text-[11.5px] text-ink-3">
            已收录全部 {CCF_CATALOG_STATS.totalEditions} 届 CCF 与前沿国际会议（覆盖 {CCF_CATALOG_STATS.uniqueVenues} 个会议）
          </div>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

/* =====================================================================
   2. SchoolCombobox — Equal Universities & Multi-Campus Picker
   ===================================================================== */
interface SchoolComboboxProps {
  value: string;
  campusId?: string;
  onChange: (schoolId: string, campusId?: string) => void;
  variant?: "searchbar" | "field" | "compact";
  className?: string;
}

interface SchoolListEntry {
  key: string;
  schoolId: string;
  campusId?: string;
  labelZh: string;
  cityMetaZh: string;
  isMultiCampusParent?: boolean;
  campusCount?: number;
}

export function SchoolCombobox({
  value,
  campusId,
  onChange,
  variant = "field",
  className,
}: SchoolComboboxProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  const selectedPolicy = useMemo(() => resolvePolicy(value), [value]);
  const activeCampus = useMemo(
    () => resolveUniversityCampus(selectedPolicy, campusId),
    [selectedPolicy, campusId]
  );
  const hasRealSchool = selectedPolicy.scopeLevel === "university" && selectedPolicy.id !== "cn-mof-default";
  const displayLabel = hasRealSchool
    ? activeCampus && (selectedPolicy.campuses?.length ?? 0) > 1
      ? `${selectedPolicy.universityNameZh} · ${activeCampus.nameZh}`
      : selectedPolicy.universityNameZh
    : "选择所在学校";

  const entries = useMemo<SchoolListEntry[]>(() => {
    const q = query.trim().toLowerCase();
    const out: SchoolListEntry[] = [];
    for (const u of UNIVERSITY_POLICIES) {
      if (u.id === "cn-mof-default") continue;
      const campuses = u.campuses ?? [];
      const hasMultiple = campuses.length > 1;
      const schoolMatches =
        !q ||
        u.universityNameZh.toLowerCase().includes(q) ||
        u.shortNameZh.toLowerCase().includes(q) ||
        u.provinceZh.toLowerCase().includes(q) ||
        (u.cityZh && u.cityZh.toLowerCase().includes(q)) ||
        (u.abbr && u.abbr.toLowerCase().includes(q));

      const matchedCampuses = hasMultiple
        ? campuses.filter(
            (c) =>
              c.nameZh.toLowerCase().includes(q) ||
              c.cityZh.toLowerCase().includes(q) ||
              c.provinceZh.toLowerCase().includes(q) ||
              `${u.universityNameZh}${c.nameZh}`.toLowerCase().includes(q) ||
              `${u.shortNameZh}${c.nameZh}`.toLowerCase().includes(q)
          )
        : [];

      if (q && hasMultiple && (schoolMatches || matchedCampuses.length > 0)) {
        const listToShow = schoolMatches ? campuses : matchedCampuses;
        for (const c of listToShow) {
          out.push({
            key: `${u.id}::${c.id}`,
            schoolId: u.id,
            campusId: c.id,
            labelZh: `${u.universityNameZh} · ${c.nameZh}`,
            cityMetaZh: `${c.cityZh} · ${c.provinceZh}`,
          });
        }
      } else if (schoolMatches) {
        const cityMeta = [u.cityZh, u.provinceZh].filter(Boolean).join(" · ");
        out.push({
          key: u.id,
          schoolId: u.id,
          campusId: campuses.find((c) => c.isMain)?.id ?? campuses[0]?.id,
          labelZh: u.universityNameZh,
          cityMetaZh: hasMultiple ? `${cityMeta}（${campuses.length} 校区）` : cityMeta,
          isMultiCampusParent: hasMultiple,
          campusCount: campuses.length,
        });
      }
      if (out.length >= 64) break;
    }
    return out;
  }, [query]);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        {variant === "searchbar" ? (
          <button
            type="button"
            className={cn(
              "group flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left transition-colors duration-150 hover:bg-subtle/80 focus-visible:outline-2 focus-visible:outline-brand",
              className
            )}
            aria-label="选择所在学校与校区"
          >
            <GraduationCap className="h-4 w-4 shrink-0 text-brand" strokeWidth={1.75} />
            <div className="min-w-0 flex-1">
              <div className="text-[11px] font-medium text-ink-3">所在学校与校区（自动配城市与领区）</div>
              <div className={cn("truncate text-[14.5px] font-semibold", hasRealSchool ? "text-ink" : "text-ink-2")}>
                {displayLabel}
              </div>
            </div>
            <ChevronDown className="h-4 w-4 shrink-0 text-ink-3 transition-transform duration-200 group-data-[state=open]:rotate-180" />
          </button>
        ) : (
          <button
            type="button"
            className={cn(
              "group flex w-full items-center justify-between gap-2 rounded-[10px] border border-line-strong bg-surface px-3 text-left text-[13.5px] text-ink transition-colors hover:border-brand/60",
              variant === "compact" ? "h-8 text-[12.5px]" : "h-10",
              className
            )}
          >
            <span className="flex min-w-0 items-center gap-2 truncate font-medium">
              <GraduationCap className="h-3.5 w-3.5 shrink-0 text-brand" />
              <span className="truncate">{displayLabel}</span>
            </span>
            <ChevronDown className="h-3.5 w-3.5 shrink-0 text-ink-3 transition-transform duration-200 group-data-[state=open]:rotate-180" />
          </button>
        )}
      </PopoverTrigger>

      <PopoverContent className="w-[min(92vw,420px)] overflow-hidden p-0">
        <Command shouldFilter={false} className="flex flex-col">
          <div className="flex items-center gap-2 border-b border-line px-3.5 py-2.5">
            <Search className="h-4 w-4 shrink-0 text-ink-3" />
            <Command.Input
              value={query}
              onValueChange={setQuery}
              placeholder="输入校名、简称或异地校区城市（如 江西师大 / 深圳 / 珠海 / 苏州）…"
              className="w-full bg-transparent text-[13.5px] text-ink outline-none placeholder:text-ink-3"
            />
          </div>
          <Command.List className="max-h-[300px] overflow-y-auto p-1.5">
            {entries.length === 0 ? (
              <div className="py-8 text-center text-[13px] text-ink-3">未找到匹配的高校或校区</div>
            ) : (
              entries.map((entry) => {
                const isSelected =
                  entry.schoolId === value &&
                  (!entry.campusId || !activeCampus || entry.campusId === activeCampus.id);
                return (
                  <Command.Item
                    key={entry.key}
                    value={entry.key}
                    onSelect={() => {
                      onChange(entry.schoolId, entry.campusId);
                      setOpen(false);
                      setQuery("");
                    }}
                    className={cn(
                      "flex cursor-pointer items-center justify-between gap-2 rounded-xl px-3 py-2 text-left transition-colors",
                      isSelected ? "bg-brand-soft text-brand" : "hover:bg-subtle data-[selected=true]:bg-subtle"
                    )}
                  >
                    <span className={cn("truncate text-[13.5px] font-medium", isSelected ? "font-semibold text-brand" : "text-ink")}>
                      {entry.labelZh}
                    </span>
                    <span className="flex shrink-0 items-center gap-1.5 text-[11.5px] text-ink-3">
                      <span>{entry.cityMetaZh}</span>
                      {isSelected ? <Check className="h-3.5 w-3.5 text-brand" /> : null}
                    </span>
                  </Command.Item>
                );
              })
            )}
          </Command.List>
          <div className="border-t border-line bg-subtle/50 px-3.5 py-2 text-[11.5px] text-ink-3">
            已收录全国 {UNIVERSITY_CATALOG_STATS.total.toLocaleString("en-US")} 所高校与异地多校区 · 选定校区自动同步城市与签证领区
          </div>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

/* =====================================================================
   2b. CampusSelectorPills — Inline Multi-Campus Switcher
   ===================================================================== */
interface CampusSelectorPillsProps {
  schoolId: string;
  campusId?: string;
  onSelectCampus: (campus: UniversityCampus) => void;
  className?: string;
}

export function CampusSelectorPills({
  schoolId,
  campusId,
  onSelectCampus,
  className,
}: CampusSelectorPillsProps) {
  const policy = useMemo(() => resolvePolicy(schoolId), [schoolId]);
  const campuses = policy.campuses ?? [];
  const active = useMemo(() => resolveUniversityCampus(policy, campusId), [policy, campusId]);

  if (campuses.length <= 1) return null;

  return (
    <div className={cn("flex flex-wrap items-center gap-1.5", className)}>
      <span className="text-[11.5px] font-medium text-ink-3">选择校区：</span>
      {campuses.map((c) => {
        const isSelected = active?.id === c.id;
        return (
          <button
            key={c.id}
            type="button"
            onClick={() => onSelectCampus(c)}
            className={cn(
              "hx-tactile inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11.5px] font-medium transition-colors",
              isSelected
                ? "border-brand bg-brand-soft font-semibold text-brand"
                : "border-line bg-surface text-ink-2 hover:border-line-strong hover:text-ink"
            )}
          >
            <MapPin className="h-3 w-3 shrink-0" />
            <span>{c.nameZh}</span>
            <span className="text-[10.5px] opacity-75">({c.cityZh.replace(/市$/, "")})</span>
          </button>
        );
      })}
    </div>
  );
}

/* =====================================================================
   3. CityCombobox — 42 Chinese Departure & Return Hubs
   ===================================================================== */
interface CityComboboxProps {
  value: string;
  onChange: (cityCode: string) => void;
  prefixLabel?: string;
  className?: string;
}

export function CityCombobox({ value, onChange, prefixLabel, className }: CityComboboxProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  const current = useMemo(
    () => CHINA_CITIES.find((c) => c.code === value) ?? CHINA_CITIES[0]!,
    [value]
  );

  const cities = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return CHINA_CITIES;
    return CHINA_CITIES.filter(
      (c) =>
        c.nameZh.toLowerCase().includes(q) ||
        c.provinceZh.toLowerCase().includes(q) ||
        c.code.toLowerCase().includes(q)
    );
  }, [query]);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          className={cn(
            "group flex h-9 w-full items-center justify-between gap-2 rounded-[10px] border border-line-strong bg-surface px-3 text-left text-[13px] font-medium text-ink transition-colors hover:border-brand/60",
            className
          )}
        >
          <span className="flex min-w-0 items-center gap-1.5 truncate">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-brand" />
            <span className="truncate">
              {prefixLabel ? `${prefixLabel}${current.nameZh}` : `${current.nameZh}（${current.provinceZh}）`}
            </span>
          </span>
          <ChevronDown className="h-3.5 w-3.5 shrink-0 text-ink-3 transition-transform duration-200 group-data-[state=open]:rotate-180" />
        </button>
      </PopoverTrigger>

      <PopoverContent className="w-[min(90vw,300px)] overflow-hidden p-0">
        <Command shouldFilter={false} className="flex flex-col">
          <div className="flex items-center gap-2 border-b border-line px-3 py-2">
            <Search className="h-3.5 w-3.5 shrink-0 text-ink-3" />
            <Command.Input
              value={query}
              onValueChange={setQuery}
              placeholder="搜城市或省份（如 北京 / 成都 / 武汉）…"
              className="w-full bg-transparent text-[13px] text-ink outline-none placeholder:text-ink-3"
            />
          </div>
          <Command.List className="max-h-[250px] overflow-y-auto p-1">
            {cities.map((c) => {
              const isSelected = c.code === value;
              return (
                <Command.Item
                  key={c.code}
                  value={c.code}
                  onSelect={() => {
                    onChange(c.code);
                    setOpen(false);
                    setQuery("");
                  }}
                  className={cn(
                    "flex cursor-pointer items-center justify-between rounded-lg px-2.5 py-2 text-[13px] transition-colors",
                    isSelected ? "bg-brand-soft font-semibold text-brand" : "hover:bg-subtle data-[selected=true]:bg-subtle"
                  )}
                >
                  <span>{c.nameZh}</span>
                  <span className="flex items-center gap-1.5 text-[11.5px] text-ink-3">
                    <span>{c.provinceZh}</span>
                    {isSelected ? <Check className="h-3.5 w-3.5 text-brand" /> : null}
                  </span>
                </Command.Item>
              );
            })}
          </Command.List>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
