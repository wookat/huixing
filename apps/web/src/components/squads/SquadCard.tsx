"use client";

import React from "react";
import {
  Calendar,
  CheckCircle2,
  Flag,
  MessageSquare,
  ShieldCheck,
  Sparkles,
  Trash2,
  Users,
  Zap,
} from "lucide-react";
import {
  PERK_LABEL_MAP,
  SERVICE_CATALOG,
  SOCIAL_VIBE_OPTIONS,
  SQUAD_TAG_CATALOG,
} from "@anchorpass/domain";
import type { MateCardItem } from "@/stores/trip-store";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";

const TAG_MAP = new Map<string, string>(SQUAD_TAG_CATALOG.map((t) => [t.id, t.shortZh]));
const SERVICE_MAP = new Map<string, string>(SERVICE_CATALOG.map((s) => [s.id, s.shortZh]));
const VIBE_MAP = new Map<string, string>(SOCIAL_VIBE_OPTIONS.map((v) => [v.id, v.shortZh]));

interface SquadCardProps {
  item: MateCardItem;
  demoScenarioTagZh?: string;
  onJoinOrApply: (item: MateCardItem) => void;
  onOpenChat: (postId: string) => void;
  onReport: (item: MateCardItem) => void;
  onDeleteOwn?: (item: MateCardItem) => void;
  onPreviewDemo?: (item: MateCardItem) => void;
  onCloneDemo?: (item: MateCardItem) => void;
  busy?: boolean;
}

export function SquadCard({
  item,
  demoScenarioTagZh,
  onJoinOrApply,
  onOpenChat,
  onReport,
  onDeleteOwn,
  onPreviewDemo,
  onCloneDemo,
  busy = false,
}: SquadCardProps) {
  const isService = item.channel === "mutual_aid";
  const status = item.status ?? "open";
  const isOpen = status === "open";
  const isFull = status === "full";
  const isPaused = status === "paused";
  const isUnlimited = !isService && item.maxMembers === 0;
  const slotEligible = item.slotEligible !== false && isOpen;
  const joinMode = item.joinMode ?? "approval_required";
  const reasons = (item.matchReasonsZh ?? []).slice(0, 3);
  const perks = (item.authorPerks ?? []).slice(0, 5);
  const wantedPerks = (item.wantedPerks ?? []).slice(0, 3);
  const squadTags = item.squadTags ?? [];
  const members = item.memberSummaries ?? [];
  const slotLabel =
    item.slotSummaryZh ||
    (isUnlimited
      ? `已入 ${item.filledCount ?? 1} 人 · 不限人数 · 男女不限`
      : `${item.filledCount ?? 1}/${item.maxMembers ?? 2}${isFull ? " · 已满员" : ""}`);

  return (
    <article
      className={cn(
        "flex flex-col justify-between gap-3.5 rounded-2xl border bg-surface p-4 shadow-[var(--sh-sm)] transition-[border-color,box-shadow] duration-200 hover:border-line-strong hover:shadow-[var(--sh-md)] sm:p-5",
        item.isDemo
          ? "border-dashed border-line-strong/90 bg-surface/95"
          : item.isRecommended && isOpen
            ? "border-brand/40 ring-1 ring-brand/15"
            : "border-line"
      )}
    >
      <div className="flex flex-col gap-3">
        {/* Top Row: Tags / Service Type + Live Slot Pill */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {item.isDemo ? (
              <span className="rounded-full border border-line-strong bg-subtle px-2 py-0.5 text-[11px] font-bold text-ink-2">
                {demoScenarioTagZh ? `示范案例 · ${demoScenarioTagZh}` : "示范案例"}
              </span>
            ) : null}
            {isService ? (
              <>
                <span className="rounded-full bg-brand-soft px-2.5 py-0.5 text-[11.5px] font-bold text-brand">
                  {SERVICE_MAP.get(item.postType) ?? "会场互助"}
                </span>
                <span
                  className={cn(
                    "rounded-full px-2 py-0.5 text-[11px] font-semibold",
                    item.helpDirection === "offering"
                      ? "bg-ok-bg text-ok"
                      : "bg-warn-bg text-warn-ink"
                  )}
                >
                  {item.helpDirection === "offering" ? "我可帮" : "求助"}
                </span>
              </>
            ) : (
              (squadTags.length > 0 ? squadTags : ["roommate"]).map((tag) => (
                <span
                  key={tag}
                  className="rounded-full bg-brand-soft px-2.5 py-0.5 text-[11.5px] font-semibold text-brand"
                >
                  {TAG_MAP.get(tag) ?? tag}
                </span>
              ))
            )}

            {item.sameSchoolOnly ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-accent-bg px-2 py-0.5 text-[11px] font-semibold text-accent">
                <ShieldCheck className="h-3 w-3" />
                <span>仅同校可见</span>
              </span>
            ) : item.postType === "payment_help" ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-brand-soft/80 px-2 py-0.5 text-[11px] font-semibold text-brand">
                <ShieldCheck className="h-3 w-3" />
                <span>跨校可互助</span>
              </span>
            ) : null}

            {item.postType === "payment_help" && item.helpDirection === "offering" && item.paperVerified ? (
              <span className="inline-flex items-center gap-0.5 rounded-full bg-ok-bg px-2 py-0.5 text-[11px] font-semibold text-ok">
                <CheckCircle2 className="h-3 w-3" />
                <span>已核录用参会</span>
              </span>
            ) : null}

            {!isService && joinMode === "instant_if_eligible" && isOpen ? (
              <span className="inline-flex items-center gap-0.5 rounded-full bg-ok-bg px-2 py-0.5 text-[11px] font-semibold text-ok">
                <Zap className="h-3 w-3" />
                <span>免审直进</span>
              </span>
            ) : null}
          </div>

          <span
            className={cn(
              "num inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11.5px] font-bold",
              isUnlimited && isOpen
                ? "bg-ok-bg text-ok"
                : isOpen
                  ? "bg-subtle text-ink"
                  : isFull
                    ? "bg-warn-bg text-warn-ink"
                    : "bg-subtle text-ink-3"
            )}
          >
            <Users className="h-3 w-3" />
            <span>
              {isPaused
                ? isUnlimited
                  ? `已入 ${item.filledCount ?? 1} 人 · 暂停招募`
                  : `${item.filledCount ?? 1}/${item.maxMembers ?? 2} · 暂停招募`
                : slotLabel}
            </span>
          </span>
        </div>

        {/* Explainable Plain-Chinese Match Reasons (ZERO numeric scores!) */}
        {reasons.length > 0 ? (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-ok">
              <Sparkles className="h-3 w-3" />
              <span>契合：</span>
            </span>
            {reasons.map((r) => (
              <span
                key={r}
                className="rounded-md bg-ok-bg/80 px-2 py-0.5 text-[11.5px] font-medium text-ok"
              >
                {r}
              </span>
            ))}
          </div>
        ) : null}

        {/* Title & Author Verification */}
        <div>
          {item.titleZh ? (
            <h3 className="text-[15.5px] font-bold leading-snug text-ink">{item.titleZh}</h3>
          ) : null}
          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12.5px] text-ink-2">
            <span className="font-semibold text-ink">{item.name}</span>
            <span className="text-ink-3">·</span>
            <span>{item.schoolShortZh}</span>
            <span className="inline-flex items-center gap-0.5 rounded bg-subtle px-1.5 py-0.5 text-[11px] text-ink-2">
              <CheckCircle2 className="h-3 w-3 text-ok" />
              <span>{item.verifiedLabelZh}</span>
            </span>
            {item.socialVibe ? (
              <span className="rounded bg-subtle px-1.5 py-0.5 text-[11px] text-ink-2">
                {VIBE_MAP.get(item.socialVibe) ?? "I/E百搭"}
              </span>
            ) : null}
          </div>
        </div>

        {/* Note Body */}
        <p className="text-[13.5px] leading-relaxed text-ink-2">{item.noteZh}</p>

        {item.postType === "payment_help" ? (
          <div className="flex items-start gap-1.5 rounded-xl border border-line bg-subtle/60 px-3 py-2 text-[11.5px] leading-relaxed text-ink-2">
            <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand" />
            <span>
              平台不经手资金，建议对接后私下走<strong>闲鱼等第三方担保渠道</strong>结算，核验官方注册 Paid Invoice 凭证后再确认收货。
            </span>
          </div>
        ) : null}

        {/* Perks & Wanted Perks */}
        {perks.length > 0 || wantedPerks.length > 0 ? (
          <div className="flex flex-wrap items-center gap-1.5">
            {perks.map((p) => (
              <span
                key={p}
                className="rounded-full border border-line bg-subtle/60 px-2.5 py-0.5 text-[11.5px] font-medium text-ink-2"
              >
                {PERK_LABEL_MAP[p] ?? p}
              </span>
            ))}
            {wantedPerks.length > 0 ? (
              <span className="text-[11.5px] text-ink-3">
                期待队友：{wantedPerks.map((p) => PERK_LABEL_MAP[p] ?? p).join("、")}
              </span>
            ) : null}
          </div>
        ) : null}

        {/* Member Bubbles + Metadata */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line/70 pt-2.5 text-[12px] text-ink-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="num inline-flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5" />
              <span>
                {item.checkin} → {item.checkout}
              </span>
            </span>
            {item.needSplitFolio ? (
              <span className="rounded bg-brand-soft/70 px-1.5 py-0.5 text-[11px] font-medium text-brand">
                需分拆水单
              </span>
            ) : null}
            {item.compensationNoteZh ? (
              <span className="rounded bg-subtle px-1.5 py-0.5 text-[11px] text-ink-2">
                {item.compensationNoteZh}
              </span>
            ) : null}
          </div>

          {members.length > 0 ? (
            <div className="flex flex-wrap items-center gap-1">
              {members.slice(0, 4).map((m, idx) => (
                <span
                  key={`${m.displayName}-${idx}`}
                  className="rounded-full bg-subtle px-2 py-0.5 text-[11px] text-ink-2"
                  title={`${m.displayName} · ${m.schoolShortZh}`}
                >
                  {m.schoolShortZh.slice(0, 6)}
                  {m.gender === "M" ? "·男" : m.gender === "F" ? "·女" : ""}
                </span>
              ))}
              {members.length > 4 ? (
                <span className="text-[11px] text-ink-3">+{members.length - 4}</span>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>

      {/* Footer CTA Row */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <div className="flex items-center gap-1.5">
          {item.isDemo ? (
            <span className="text-[11.5px] text-ink-3">模拟演示卡片 · 支持直接查看群聊示例</span>
          ) : null}
          {!item.isOwner && !item.isDemo ? (
            <button
              type="button"
              onClick={() => onReport(item)}
              className="inline-flex min-h-[36px] items-center gap-1 rounded-lg px-2 text-[12px] text-ink-3 transition-colors hover:bg-subtle hover:text-ink"
              title="举报违规中介或虚假信息"
            >
              <Flag className="h-3.5 w-3.5" />
              <span>举报</span>
            </button>
          ) : null}
          {item.isOwner && onDeleteOwn ? (
            <button
              type="button"
              onClick={() => onDeleteOwn(item)}
              className="inline-flex min-h-[36px] items-center gap-1 rounded-lg px-2 text-[12px] text-err-ink transition-colors hover:bg-err-bg"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>下架归档</span>
            </button>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {item.isDemo ? (
            <>
              {onPreviewDemo ? (
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() => onPreviewDemo(item)}
                  className="min-h-[38px] px-3"
                >
                  查看案例详情
                </Button>
              ) : null}
              {onCloneDemo ? (
                <Button
                  type="button"
                  size="sm"
                  onClick={() => onCloneDemo(item)}
                  className="min-h-[38px] px-3.5"
                >
                  照此发起同款
                </Button>
              ) : null}
            </>
          ) : item.viewerIsMember ? (
            <Button
              type="button"
              size="sm"
              onClick={() => onOpenChat(item.id)}
              className="min-h-[40px] gap-1.5 px-4"
            >
              <MessageSquare className="h-4 w-4" />
              <span>进入小队群聊</span>
            </Button>
          ) : !isOpen ? (
            <Button type="button" size="sm" variant="secondary" disabled className="min-h-[40px]">
              {isFull ? "已满员" : "暂停招募"}
            </Button>
          ) : !slotEligible ? (
            <Button type="button" size="sm" variant="secondary" disabled className="min-h-[40px]">
              性别席位不匹配
            </Button>
          ) : (
            <Button
              type="button"
              size="sm"
              disabled={busy}
              onClick={() => onJoinOrApply(item)}
              className="min-h-[40px] px-4"
            >
              {joinMode === "instant_if_eligible" ? "立即进组" : "申请加入"}
            </Button>
          )}
        </div>
      </div>
    </article>
  );
}
