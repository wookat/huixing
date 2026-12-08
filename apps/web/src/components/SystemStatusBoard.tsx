"use client";

import React from "react";
import { useQuery } from "@tanstack/react-query";
import { Activity, Database, GitBranch, RefreshCw } from "lucide-react";
import type { SystemStatusPayload } from "@anchorpass/server/types";
import { api } from "@/lib/api-client";
import { cn } from "@/lib/cn";

const STATUS_BADGE: Record<
  SystemStatusPayload["liveApis"][number]["status"],
  { label: string; cls: string; dot: string }
> = {
  live: { label: "实时在线", cls: "bg-ok-bg text-ok", dot: "bg-ok" },
  configured: { label: "商业直连已激活", cls: "bg-ok-bg text-ok", dot: "bg-ok" },
  standby: { label: "零密钥模式运行", cls: "bg-brand-soft text-brand", dot: "bg-brand" },
  degraded: { label: "降级缓存保护", cls: "bg-warn-bg text-warn-ink", dot: "bg-warn" },
};

export function SystemStatusBoard() {
  const { data, isLoading, refetch, isFetching } = useQuery<SystemStatusPayload | null>({
    queryKey: ["system-status"],
    staleTime: 60_000,
    queryFn: async () => {
      const res = await api.system.status.$get();
      if (!res.ok) return null;
      const json = await res.json();
      return json.ok && json.status ? (json.status as SystemStatusPayload) : null;
    },
  });

  if (isLoading && !data) {
    return (
      <section className="rounded-2xl border border-line bg-surface p-6 shadow-[var(--sh-sm)]">
        <div className="flex items-center gap-2 text-[14px] font-semibold text-ink-2">
          <Activity className="h-4 w-4 text-brand" />
          <span>正在探测全部实时外部数据源与数据库缓存状态…</span>
        </div>
      </section>
    );
  }

  if (!data) return null;

  return (
    <section className="flex flex-col gap-4 rounded-2xl border border-line bg-surface p-6 shadow-[var(--sh-sm)]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-[17px] font-bold tracking-tight text-ink">
            <Activity className="h-4.5 w-4.5 text-brand" />
            <span>全站实时 API 与数据源运行监控</span>
          </h2>
          <p className="mt-1 text-[12.5px] text-ink-2">
            所有外部政府与地理接口均启用 L1 内存 + L2 PostgreSQL 双层持久缓存与熔断保护，重启不丢数据、上游波动自动降级。
          </p>
        </div>

        <button
          type="button"
          onClick={() => refetch()}
          disabled={isFetching}
          className="hx-tactile inline-flex h-8 items-center gap-1.5 rounded-lg border border-line-strong bg-surface px-3 text-[12px] font-semibold text-ink hover:bg-subtle disabled:opacity-60"
        >
          <RefreshCw className={cn("h-3.5 w-3.5", isFetching && "animate-spin")} />
          <span>重新巡检</span>
        </button>
      </div>

      {/* Infrastructure & Upstream Sync Strip */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-line bg-subtle/40 px-4 py-3">
          <div className="flex items-center gap-1.5 text-[11.5px] text-ink-3">
            <Database className="h-3.5 w-3.5 text-brand" />
            <span>PostgreSQL 持久化与 L2 缓存</span>
          </div>
          <div className="num mt-1 text-[14px] font-bold text-ink">
            {data.database === "connected" ? "数据库已连接" : "本地降级模式"} · L2 缓存 {data.cache.l2Entries} 条
          </div>
          <div className="num mt-0.5 text-[11.5px] text-ink-3">
            L1 热缓存 {data.cache.l1Entries} 条 · 熔断通道 {data.cache.openCircuits.length} 个
          </div>
        </div>

        <div className="rounded-xl border border-line bg-subtle/40 px-4 py-3">
          <div className="flex items-center gap-1.5 text-[11.5px] text-ink-3">
            <GitBranch className="h-3.5 w-3.5 text-brand" />
            <span>上游 ccfddl/ccf-deadlines 同步状态</span>
          </div>
          <div className="num mt-1 text-[14px] font-bold text-ink">
            当前内置 {data.catalog.bundledCcfSha}
            {data.upstreamCcf ? (
              <span className={cn("ml-1.5 text-[12px] font-semibold", data.upstreamCcf.isUpToDate ? "text-ok" : "text-warn-ink")}>
                {data.upstreamCcf.isUpToDate ? "（已与上游最新同步）" : `（上游最新 ${data.upstreamCcf.latestSha}）`}
              </span>
            ) : null}
          </div>
          <div className="mt-0.5 truncate text-[11.5px] text-ink-3">
            {data.upstreamCcf?.commitMessage || `同步日期 ${data.catalog.bundledCcfSyncedAt}`}
          </div>
        </div>

        <div className="rounded-xl border border-line bg-subtle/40 px-4 py-3">
          <div className="text-[11.5px] text-ink-3">已覆盖真实学术资源总量</div>
          <div className="num mt-1 text-[14px] font-bold text-ink">
            {data.catalog.conferencesTotal} 届会议 · {data.catalog.universitiesTotal} 所高校
          </div>
          <div className="num mt-0.5 text-[11.5px] text-ink-3">
            已核验学术邮箱域名 {data.catalog.verifiedEduDomains} 个 · {data.catalog.countriesCovered} 国差标
          </div>
        </div>
      </div>

      {/* All 7 Live API Rows */}
      <div className="divide-y divide-line rounded-xl border border-line">
        {data.liveApis.map((apiItem) => {
          const badge = STATUS_BADGE[apiItem.status];
          return (
            <div key={apiItem.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <strong className="text-[13.5px] font-semibold text-ink">{apiItem.nameZh}</strong>
                  <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-semibold", badge.cls)}>
                    <span className={cn("h-1.5 w-1.5 rounded-full", badge.dot)} aria-hidden="true" />
                    <span>{badge.label}</span>
                  </span>
                </div>
                <p className="mt-0.5 text-[12.5px] text-ink-2">{apiItem.detailZh}</p>
              </div>
              <span className="num shrink-0 text-[11.5px] text-ink-3">
                核验 {apiItem.updatedAt}
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
}
