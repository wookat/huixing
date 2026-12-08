"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, RotateCcw, Search } from "lucide-react";
import {
  OFFICIAL_COUNTRY_STANDARDS,
  resolveConsulateDistrict,
  UNIVERSITY_CATALOG_STATS,
  UNIVERSITY_POLICIES,
} from "@anchorpass/playbooks";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { Button } from "@/components/ui/button";
import { useTrip } from "@/lib/trip-store";
import { cn } from "@/lib/cn";

export default function UniversitiesDirectoryPage() {
  const router = useRouter();
  const { intent, ctx, selectUniversity, showToast } = useTrip();

  const [query, setQuery] = useState("");
  const [provinceFilter, setProvinceFilter] = useState<string>("all");
  const [visibleCount, setVisibleCount] = useState(40);

  useEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    const q = sp.get("q");
    if (q) setQuery(q);
  }, []);

  const countryCount = Object.keys(OFFICIAL_COUNTRY_STANDARDS).filter((c) => c !== "XX").length;
  const schoolsOnly = useMemo(
    () => UNIVERSITY_POLICIES.filter((p) => p.id !== "cn-mof-default"),
    []
  );

  const provinces = useMemo(() => {
    const set = new Set<string>();
    for (const u of schoolsOnly) {
      if (u.provinceZh) set.add(u.provinceZh);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, "zh-CN"));
  }, [schoolsOnly]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return schoolsOnly.filter((u) => {
      if (provinceFilter !== "all" && u.provinceZh !== provinceFilter) return false;
      if (!q) return true;
      return (
        u.universityNameZh.toLowerCase().includes(q) ||
        u.shortNameZh.toLowerCase().includes(q) ||
        u.provinceZh.toLowerCase().includes(q) ||
        (u.cityZh && u.cityZh.toLowerCase().includes(q)) ||
        (u.abbr && u.abbr.toLowerCase().includes(q))
      );
    });
  }, [provinceFilter, query, schoolsOnly]);

  const shown = filtered.slice(0, visibleCount);
  const currentSchoolLabel =
    ctx.policy.scopeLevel === "university" && ctx.policy.id !== "cn-mof-default"
      ? ctx.policy.universityNameZh
      : "尚未选定具体学校";

  return (
    <div className="flex min-h-dvh flex-col bg-app text-ink">
      <SiteHeader />

      <main className="mx-auto flex w-full max-w-[1200px] flex-1 flex-col gap-6 px-5 py-8 pb-16">
        <section className="rounded-2xl border border-line bg-surface p-6 shadow-[var(--sh-sm)]">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="text-[22px] font-bold tracking-tight text-ink">
                全国高校与科研院所名录（{UNIVERSITY_CATALOG_STATS.total.toLocaleString("en-US")} 所）
              </h1>
              <p className="mt-1 text-[13.5px] text-ink-2">
                覆盖教育部全部公办/民办本科院校、港澳高校及中国科学院与头部 AI 实验室。设为本校后自动绑定出发城市、对应领区与参考审批稿。
              </p>
            </div>
            <Link
              href="/wiki/policies"
              className="inline-flex items-center gap-1 text-[13.5px] font-semibold text-brand no-underline hover:underline"
            >
              <span>查看 {countryCount} 国法定差标明细</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <div className="relative min-w-[260px] flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-ink-3" />
              <input
                type="search"
                aria-label="搜索全国高校"
                placeholder="输入校名、简称或所在城市（如 武汉大学 / 江西师范大学 / 杭州 / 深圳）…"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setVisibleCount(40);
                }}
                className="h-10 w-full rounded-xl border border-line-strong bg-surface pr-3.5 pl-10 text-[13.5px] text-ink outline-none transition-colors focus:border-brand focus:ring-2 focus:ring-brand-soft"
              />
            </div>

            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                className="hx-chip"
                data-active={provinceFilter === "all"}
                onClick={() => {
                  setProvinceFilter("all");
                  setVisibleCount(40);
                }}
              >
                全部地区
              </button>
              {["北京", "上海", "广东", "江苏", "浙江", "湖北", "四川", "陕西", "香港", "澳门"].map((shortProv) => {
                const matchedProv = provinces.find((p) => p.startsWith(shortProv));
                if (!matchedProv) return null;
                return (
                  <button
                    key={matchedProv}
                    type="button"
                    className="hx-chip"
                    data-active={provinceFilter === matchedProv}
                    onClick={() => {
                      setProvinceFilter(provinceFilter === matchedProv ? "all" : matchedProv);
                      setVisibleCount(40);
                    }}
                  >
                    {shortProv}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        <div className="flex flex-wrap items-center justify-between gap-2 text-[13px] text-ink-2">
          <span>
            匹配 <strong className="num text-ink">{filtered.length}</strong> 所高校 · 当前生效：
            <strong className="text-brand">{currentSchoolLabel}</strong>
          </span>
          {query || provinceFilter !== "all" ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setQuery("");
                setProvinceFilter("all");
                setVisibleCount(40);
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>重置筛选</span>
            </Button>
          ) : null}
        </div>

        <div className="data-table-wrap shadow-[var(--sh-sm)]">
          <table className="data-table">
            <thead>
              <tr>
                <th>高校名称</th>
                <th>所在城市（自动出发地）</th>
                <th>对应驻华签证领区</th>
                <th>政采机票提示</th>
                <th className="text-right">操作</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((u) => {
                const isSelected = intent.schoolId === u.id;
                const consulate = resolveConsulateDistrict(ctx.conference.countryCode, u.provinceZh);
                return (
                  <tr key={u.id} className={cn(isSelected ? "bg-brand-soft/60" : "hover:bg-subtle/40")}>
                    <td className="min-w-[210px]">
                      <div className="text-[14px] font-semibold text-ink">{u.universityNameZh}</div>
                      {u.abbr ? <div className="num text-[11.5px] text-ink-3">{u.abbr}</div> : null}
                    </td>
                    <td className="whitespace-nowrap">
                      <div className="font-medium text-ink">{u.cityZh || u.provinceZh}</div>
                      <div className="text-[12px] text-ink-3">{u.provinceZh}</div>
                    </td>
                    <td className="max-w-[220px]">
                      <div className="text-[13px] font-medium text-ink">{consulate.districtNameZh}</div>
                      <div className="text-[12px] text-ink-3">{consulate.cityZh}</div>
                    </td>
                    <td>
                      {u.requireGovProcurement ? (
                        <span className="rounded-full bg-warn-bg px-2.5 py-0.5 text-[11.5px] font-medium text-warn-ink">
                          需核对政采机票网
                        </span>
                      ) : (
                        <span className="rounded-full bg-ok-bg px-2.5 py-0.5 text-[11.5px] font-medium text-ok">
                          常规电子客票
                        </span>
                      )}
                    </td>
                    <td className="whitespace-nowrap text-right">
                      <Button
                        size="sm"
                        variant={isSelected ? "primary" : "secondary"}
                        onClick={() => {
                          if (isSelected) {
                            router.push(`/c/${intent.conferenceId}`);
                            return;
                          }
                          selectUniversity(u.id, { bindCity: true });
                          showToast(`已设为「${u.universityNameZh}」，自动绑定城市与参考审批稿`, {
                            actionLabel: "进入工作台 →",
                            actionHref: `/c/${intent.conferenceId}`,
                          });
                        }}
                      >
                        {isSelected ? (
                          <>
                            <Check className="h-3.5 w-3.5" />
                            <span>当前本校 · 去工作台</span>
                          </>
                        ) : (
                          <span>设为本校</span>
                        )}
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {filtered.length > shown.length ? (
          <div className="flex justify-center pt-2">
            <Button variant="secondary" pill onClick={() => setVisibleCount((v) => v + 60)}>
              加载更多高校（剩余 {filtered.length - shown.length} 所）
            </Button>
          </div>
        ) : null}
      </main>

      <SiteFooter />
    </div>
  );
}
