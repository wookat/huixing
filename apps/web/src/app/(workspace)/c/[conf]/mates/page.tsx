"use client";

import React, { useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  Bell,
  CheckCircle2,
  Mail,
  MessageSquare,
  Plus,
  ShieldCheck,
  Sparkles,
  Users,
  Wrench,
} from "lucide-react";
import {
  PERK_CATALOG,
  PERK_LABEL_MAP,
  SERVICE_CATALOG,
  SQUAD_TAG_CATALOG,
} from "@anchorpass/domain";
import type { MatchProfileDto, MatePostDto } from "@anchorpass/server/types";
import { AdaptiveModal } from "@/components/AdaptiveModal";
import { SlidingTabs, type SlidingTabItem } from "@/components/MotionPrimitives";
import { CreateSquadModal } from "@/components/squads/CreateSquadModal";
import { MatchProfileDrawer } from "@/components/squads/MatchProfileDrawer";
import { SquadCard } from "@/components/squads/SquadCard";
import { SquadChatPanel } from "@/components/squads/SquadChatPanel";
import { Button } from "@/components/ui/button";
import {
  useMatchProfileQuery,
  useMatesPlazaQuery,
  useMySquadsQuery,
} from "@/lib/query-provider";
import { useTrip, type MateCardItem } from "@/lib/trip-store";
import { cn } from "@/lib/cn";

type ChannelId = "companions" | "mutual_aid" | "my_squads";

export default function MatesPage() {
  const queryClient = useQueryClient();
  const {
    auth,
    ctx,
    intent,
    identity,
    refreshAuth,
    selectUniversity,
    addCustomScheduleSlot,
    showToast,
  } = useTrip();

  const conf = ctx.conference;
  const [channel, setChannel] = useState<ChannelId>("companions");
  const [tagFilter, setTagFilter] = useState<string>("all");
  const [perkFilter, setPerkFilter] = useState<string>("all");
  const [genderFilter, setGenderFilter] = useState<"all" | "M" | "F">("all");
  const [serviceFilter, setServiceFilter] = useState<string>("all");
  const [directionFilter, setDirectionFilter] = useState<"all" | "seeking" | "offering">("all");

  const [profileOpen, setProfileOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [createDefaultMode, setCreateDefaultMode] = useState<"squad" | "service">("squad");
  const [selectedSquadId, setSelectedSquadId] = useState<string | null>(null);

  // Join/Apply modal state
  const [applyTarget, setApplyTarget] = useState<MateCardItem | null>(null);
  const [applyMessage, setApplyMessage] = useState("");
  const [applyGender, setApplyGender] = useState<"M" | "F" | "U">("U");
  const [busyId, setBusyId] = useState<string | null>(null);

  // Inline .edu OTP verification state
  const [eduEmail, setEduEmail] = useState("");
  const [eduCode, setEduCode] = useState("");
  const [eduSent, setEduSent] = useState(false);
  const [eduBusy, setEduBusy] = useState(false);

  const matesQuery = useMatesPlazaQuery(conf.id, {
    departCityCode: intent.departCityCode,
    checkin: conf.recommendedCheckin,
    checkout: conf.recommendedCheckout,
  });
  const profileQuery = useMatchProfileQuery(auth.authenticated && auth.eduVerified);
  const mySquadsQuery = useMySquadsQuery(auth.authenticated && auth.eduVerified);

  const profile = profileQuery.data ?? null;
  const viewerPaperVerified = matesQuery.data?.viewerPaperVerified ?? false;
  const mySquads = mySquadsQuery.data?.items ?? [];
  const totalUnread = mySquadsQuery.data?.totalUnread ?? 0;

  const allPosts: MateCardItem[] = useMemo(() => {
    const serverItems = (matesQuery.data?.items ?? []) as MatePostDto[];
    return serverItems.map((it) => ({ ...it }));
  }, [matesQuery.data?.items]);

  const companionPosts = useMemo(() => {
    return allPosts.filter((p) => {
      if (p.channel === "mutual_aid") return false;
      if (tagFilter !== "all" && !(p.squadTags ?? []).includes(tagFilter)) return false;
      if (perkFilter !== "all" && !(p.authorPerks ?? []).includes(perkFilter)) return false;
      if (genderFilter === "M" && (p.maleQuota ?? 0) === 0 && (p.anyQuota ?? 0) === 0) return false;
      if (genderFilter === "F" && (p.femaleQuota ?? 0) === 0 && (p.anyQuota ?? 0) === 0) return false;
      return true;
    });
  }, [allPosts, genderFilter, perkFilter, tagFilter]);

  const recommendedPosts = useMemo(
    () => companionPosts.filter((p) => p.isRecommended && p.status === "open" && p.slotEligible !== false).slice(0, 3),
    [companionPosts]
  );

  const servicePosts = useMemo(() => {
    return allPosts.filter((p) => {
      if (p.channel !== "mutual_aid") return false;
      if (serviceFilter !== "all" && p.postType !== serviceFilter) return false;
      if (directionFilter !== "all" && p.helpDirection !== directionFilter) return false;
      return true;
    });
  }, [allPosts, directionFilter, serviceFilter]);

  const channelTabs: ReadonlyArray<SlidingTabItem<ChannelId>> = useMemo(
    () => [
      { id: "companions", label: `找搭子组队 (${companionPosts.length})` },
      { id: "mutual_aid", label: `会场服务 · 7类 (${servicePosts.length})` },
      {
        id: "my_squads",
        label: totalUnread > 0 ? `我的小队与群聊 (${totalUnread} 未读)` : `我的小队与群聊 (${mySquads.length})`,
      },
    ],
    [companionPosts.length, mySquads.length, servicePosts.length, totalUnread]
  );

  const refreshAll = () => {
    void queryClient.invalidateQueries({ queryKey: ["mates"] });
    void queryClient.invalidateQueries({ queryKey: ["my-squads"] });
    void queryClient.invalidateQueries({ queryKey: ["match-profile"] });
  };

  const handleSendEduOtp = async () => {
    if (!eduEmail.trim()) {
      showToast("请输入高校或科研院所邮箱");
      return;
    }
    setEduBusy(true);
    try {
      const res = await fetch("/api/auth/edu/send-code", {
        method: "POST",
        credentials: "include",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: eduEmail.trim() }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        showToast(json?.error?.message || "验证码发送失败");
        return;
      }
      if (json.data?.schoolId && json.data.schoolId !== "cn-mof-default") {
        selectUniversity(json.data.schoolId, { bindCity: true });
      }
      setEduSent(true);
      showToast("6 位学术核验码已发往您的校邮，10 分钟内有效");
    } catch {
      showToast("网络异常，请稍后重试");
    } finally {
      setEduBusy(false);
    }
  };

  const handleVerifyEduOtp = async () => {
    if (eduCode.trim().length !== 6) {
      showToast("请输入 6 位数字验证码");
      return;
    }
    setEduBusy(true);
    try {
      const res = await fetch("/api/auth/edu/verify-code", {
        method: "POST",
        credentials: "include",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: eduEmail.trim(), code: eduCode.trim() }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        showToast(json?.error?.message || "核验失败");
        return;
      }
      if (json.data?.schoolId && json.data.schoolId !== "cn-mof-default") {
        selectUniversity(json.data.schoolId, { bindCity: true });
      }
      await refreshAuth();
      refreshAll();
      setEduCode("");
      setEduSent(false);
      showToast("高校邮箱登录完成，现在可保存云端档案、发布搭子互助并进入站内群聊");
    } catch {
      showToast("网络异常");
    } finally {
      setEduBusy(false);
    }
  };

  const handleOpenCreate = (mode: "squad" | "service") => {
    if (!auth.authenticated || !auth.eduVerified) {
      showToast("仅高校 / 科研院所邮箱登录后方可发布搭子与会场互助，请先在下方完成校邮验证");
      document.getElementById("mates-edu-gate")?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    setCreateDefaultMode(mode);
    setCreateOpen(true);
  };

  const handleJoinOrApply = async (item: MateCardItem) => {
    if (!auth.authenticated || !auth.eduVerified) {
      showToast("请先通过高校 / 科研院所邮箱验证码登录后，再申请加入小队或参与互助");
      document.getElementById("mates-edu-gate")?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    if (item.joinMode === "instant_if_eligible") {
      setBusyId(item.id);
      try {
        const res = await fetch(`/api/mates/${encodeURIComponent(item.id)}/request`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            message: "符合条件免审直进，很高兴同行！",
            requesterGender: profile?.gender ?? "U",
          }),
        });
        const json = await res.json();
        if (!res.ok || !json.ok) {
          showToast(json?.error?.message || "加入失败");
          if (json?.error?.code === "GENDER_REQUIRED") setProfileOpen(true);
          return;
        }
        showToast("已成功加入小队，正在打开站内群聊");
        refreshAll();
        setSelectedSquadId(item.id);
        setChannel("my_squads");
      } finally {
        setBusyId(null);
      }
      return;
    }

    setApplyTarget(item);
    setApplyGender(profile?.gender ?? "U");
    setApplyMessage("");
  };

  const submitApplyModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!applyTarget) return;
    setBusyId(applyTarget.id);
    try {
      const res = await fetch(`/api/mates/${encodeURIComponent(applyTarget.id)}/request`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          message: applyMessage.trim() || "你好，行程吻合，希望能一起组队交流！",
          requesterGender: applyGender,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        showToast(json?.error?.message || "申请提交失败");
        return;
      }
      showToast(
        json.joinedInstant
          ? "已直接加入小队，正在打开群聊"
          : "入组申请已发出，队长同意后将自动进入站内小队群聊"
      );
      setApplyTarget(null);
      refreshAll();
      if (json.joinedInstant) {
        setSelectedSquadId(applyTarget.id);
        setChannel("my_squads");
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleReportPost = async (item: MateCardItem) => {
    try {
      const res = await fetch(`/api/mates/${encodeURIComponent(item.id)}/report`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ reason: "疑似商业中介、违规换汇或虚假信息" }),
      });
      const json = await res.json();
      showToast(json?.message || "举报已记录");
      if (json?.autoCollapsed) refreshAll();
    } catch {
      showToast("举报提交失败");
    }
  };

  const handleDeleteOwn = async (item: MateCardItem) => {
    try {
      const res = await fetch(`/api/mates?id=${encodeURIComponent(item.id)}`, { method: "DELETE" });
      if (res.ok) {
        showToast("卡片已下架归档");
        refreshAll();
      }
    } catch {
      showToast("操作失败");
    }
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Top Header Strip */}
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-surface px-5 py-4 shadow-[var(--sh-sm)]">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-[19px] font-bold tracking-tight text-ink">
              {conf.shortName} · 搭子组队与会场互助
            </h1>
            <span className="rounded-full bg-ok-bg px-2.5 py-0.5 text-[11.5px] font-semibold text-ok">
              全员 .edu 实名 · 站内群聊 · 零图片防广告
            </span>
          </div>
          <p className="mt-1 text-[13px] text-ink-2">
            支持 2–8 人组合搭子（拼房/游玩/约饭/拼车/听会/签证）与精确男女配额，以及 7 类会场互助服务（无商业换汇）。
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {auth.authenticated && auth.eduVerified ? (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setProfileOpen(true)}
              className="min-h-[42px] gap-1.5"
            >
              <Sparkles className="h-4 w-4 text-brand" />
              <span>我的优势名片</span>
              {profile?.radarDispatchReady ? (
                <Bell className="h-3.5 w-3.5 text-ok" />
              ) : null}
            </Button>
          ) : null}
          <Button
            type="button"
            size="sm"
            onClick={() => handleOpenCreate(channel === "mutual_aid" ? "service" : "squad")}
            className="min-h-[42px] gap-1.5 px-4"
          >
            <Plus className="h-4 w-4" />
            <span>{channel === "mutual_aid" ? "发布互助服务" : "发起搭子组"}</span>
          </Button>
        </div>
      </section>

      {/* Inline .edu OTP Verification Gate (when not verified) */}
      {!auth.authenticated || !auth.eduVerified ? (
        <section
          id="mates-edu-gate"
          className="flex flex-col gap-3 rounded-2xl border border-brand-border bg-brand-soft/60 p-4 sm:p-5"
        >
          <div className="flex items-start gap-2.5">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-brand" />
            <div className="min-w-0">
              <strong className="text-[14px] text-ink">
                仅高校 / 科研院所邮箱登录后可发布搭子互助、申请入组与保存档案（一次登录 30 天有效）
              </strong>
              <p className="mt-0.5 text-[12.5px] text-ink-2">
                仅保存不可逆哈希与院校后缀（如 <code>@zju.edu.cn</code>），不收集证件原图；登录后即可建组、免审进群、开启站内群聊并保存云端参会档案。
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-[220px] flex-1">
              <Mail className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-3" />
              <input
                type="email"
                value={eduEmail}
                onChange={(e) => setEduEmail(e.target.value)}
                placeholder="输入你的高校/科研院所邮箱（.edu.cn / .edu / .ac.uk / .hk）"
                className="h-10 w-full rounded-xl border border-line-strong bg-surface pr-3 pl-9 text-[13px] text-ink outline-none focus:border-brand"
              />
            </div>
            <Button
              type="button"
              size="sm"
              disabled={eduBusy}
              onClick={handleSendEduOtp}
              className="min-h-[40px]"
            >
              {eduBusy ? "发送中…" : eduSent ? "重发验证码" : "发送 6 位验证码"}
            </Button>
          </div>
          {eduSent ? (
            <div className="flex flex-wrap items-center gap-2">
              <input
                value={eduCode}
                onChange={(e) => setEduCode(e.target.value)}
                maxLength={6}
                placeholder="输入邮件中的 6 位数字验证码"
                className="num h-10 w-48 rounded-xl border border-line-strong bg-surface px-3 text-[14px] tracking-widest text-ink outline-none focus:border-brand"
              />
              <Button
                type="button"
                size="sm"
                disabled={eduBusy}
                onClick={handleVerifyEduOtp}
                className="min-h-[40px]"
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>确认核验</span>
              </Button>
            </div>
          ) : null}
        </section>
      ) : (
        /* Compact Personal Perks & Radar Strip */
        <section className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-line bg-surface px-4 py-3 text-[12.5px]">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-ok-bg px-2.5 py-0.5 font-semibold text-ok">
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>已核验：{auth.schoolShortZh || auth.eduDomain}</span>
            </span>
            {profile && (profile.perks.length > 0 || profile.customPerks.length > 0) ? (
              <div className="flex flex-wrap items-center gap-1">
                {[...profile.perks, ...profile.customPerks].slice(0, 4).map((p) => (
                  <span key={p} className="rounded-full bg-subtle px-2 py-0.5 text-[11.5px] text-ink-2">
                    {PERK_LABEL_MAP[p] ?? p}
                  </span>
                ))}
              </div>
            ) : (
              <span className="text-ink-3">完善个人优势标签（如会拍照、会当地语言、I/E倾向）解锁更精准的自动匹配推荐</span>
            )}
          </div>
          <button
            type="button"
            onClick={() => setProfileOpen(true)}
            className="text-[12.5px] font-semibold text-brand hover:underline"
          >
            {profile?.radarDispatchReady ? "编辑名片 · 雷达运行中" : "编辑优势卡 / 开匹配雷达 →"}
          </button>
        </section>
      )}

      {/* 3-Channel Tabs */}
      <div className="overflow-x-auto pb-1">
        <SlidingTabs
          layoutId="hx-v4-mates-channels"
          ariaLabel="搭子与群聊频道"
          items={channelTabs}
          value={channel}
          onChange={setChannel}
        />
      </div>

      {/* CHANNEL 1: Multi-Type Squads Plaza */}
      {channel === "companions" ? (
        <div className="flex flex-col gap-5">
          {/* Auto-Matched Recommended Strip (ZERO numeric scores!) */}
          {recommendedPosts.length > 0 ? (
            <section className="flex flex-col gap-3 rounded-2xl border border-brand/25 bg-brand-soft/35 p-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-[14px] font-bold text-ink">
                  <Sparkles className="h-4 w-4 text-brand" />
                  <span>为你自动匹配（仅展示有余位且性别配额兼容的小队）</span>
                </div>
              </div>
              <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
                {recommendedPosts.map((item) => (
                  <SquadCard
                    key={`rec-${item.id}`}
                    item={item}
                    busy={busyId === item.id}
                    onJoinOrApply={handleJoinOrApply}
                    onOpenChat={(id) => {
                      setSelectedSquadId(id);
                      setChannel("my_squads");
                    }}
                    onReport={handleReportPost}
                    onDeleteOwn={handleDeleteOwn}
                  />
                ))}
              </div>
            </section>
          ) : null}

          {/* Filters */}
          <div className="flex flex-col gap-2.5 rounded-2xl border border-line bg-surface p-3.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-[12px] font-semibold text-ink-3">搭子类型：</span>
              <button
                type="button"
                onClick={() => setTagFilter("all")}
                className={cn(
                  "rounded-full px-3 py-1 text-[12px] font-semibold",
                  tagFilter === "all" ? "bg-brand text-white" : "bg-subtle text-ink-2"
                )}
              >
                全部
              </button>
              {SQUAD_TAG_CATALOG.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTagFilter(t.id)}
                  className={cn(
                    "rounded-full px-3 py-1 text-[12px] font-semibold",
                    tagFilter === t.id ? "bg-brand text-white" : "bg-subtle text-ink-2 hover:text-ink"
                  )}
                >
                  {t.shortZh}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2 border-t border-line/60 pt-2.5">
              <div className="flex items-center gap-1.5">
                <span className="text-[12px] font-semibold text-ink-3">可报名席位：</span>
                {(
                  [
                    { id: "all", label: "全部" },
                    { id: "F", label: "有女位/不限" },
                    { id: "M", label: "有男位/不限" },
                  ] as const
                ).map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setGenderFilter(g.id)}
                    className={cn(
                      "rounded-full px-2.5 py-1 text-[11.5px] font-semibold",
                      genderFilter === g.id ? "bg-ink text-surface" : "bg-subtle text-ink-2"
                    )}
                  >
                    {g.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-1.5">
                <span className="text-[12px] font-semibold text-ink-3">队友优势：</span>
                <select
                  value={perkFilter}
                  onChange={(e) => setPerkFilter(e.target.value)}
                  className="h-8 rounded-lg border border-line-strong bg-surface px-2.5 text-[12px] text-ink"
                >
                  <option value="all">不限优势</option>
                  {PERK_CATALOG.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.labelZh}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Squad Cards Grid */}
          {companionPosts.length === 0 ? (
            <div className="flex flex-col items-center gap-3 rounded-2xl border border-line bg-surface px-6 py-12 text-center">
              <Users className="h-8 w-8 text-ink-3" />
              <div className="text-[15px] font-bold text-ink">
                {conf.shortName} 暂无符合当前筛选条件的搭子小队
              </div>
              <p className="max-w-md text-[13px] text-ink-2">
                成为第一个发起拼房、结伴游玩或接机拼车小队的同学吧，开启「匹配雷达」还能在有新搭子时第一时间收到邮件提醒。
              </p>
              <Button type="button" onClick={() => handleOpenCreate("squad")} className="min-h-[42px] gap-1.5">
                <Plus className="h-4 w-4" />
                <span>发起 {conf.shortName} 搭子组</span>
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {companionPosts.map((item) => (
                <SquadCard
                  key={item.id}
                  item={item}
                  busy={busyId === item.id}
                  onJoinOrApply={handleJoinOrApply}
                  onOpenChat={(id) => {
                    setSelectedSquadId(id);
                    setChannel("my_squads");
                  }}
                  onReport={handleReportPost}
                  onDeleteOwn={handleDeleteOwn}
                />
              ))}
            </div>
          )}
        </div>
      ) : null}

      {/* CHANNEL 2: 7 Clean Mutual-Aid Service Categories */}
      {channel === "mutual_aid" ? (
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-2.5 rounded-2xl border border-line bg-surface p-3.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-[12px] font-semibold text-ink-3">7 类服务：</span>
              <button
                type="button"
                onClick={() => setServiceFilter("all")}
                className={cn(
                  "rounded-full px-3 py-1 text-[12px] font-semibold",
                  serviceFilter === "all" ? "bg-brand text-white" : "bg-subtle text-ink-2"
                )}
              >
                全部服务
              </button>
              {SERVICE_CATALOG.map((svc) => (
                <button
                  key={svc.id}
                  type="button"
                  onClick={() => setServiceFilter(svc.id)}
                  className={cn(
                    "rounded-full px-3 py-1 text-[12px] font-semibold",
                    serviceFilter === svc.id ? "bg-brand text-white" : "bg-subtle text-ink-2"
                  )}
                >
                  {svc.shortZh}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1.5 border-t border-line/60 pt-2.5">
              <span className="mr-1 text-[12px] font-semibold text-ink-3">供需方向：</span>
              {(
                [
                  { id: "all", label: "全部" },
                  { id: "seeking", label: "求助贴" },
                  { id: "offering", label: "可帮贴" },
                ] as const
              ).map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => setDirectionFilter(d.id)}
                  className={cn(
                    "rounded-full px-3 py-1 text-[12px] font-semibold",
                    directionFilter === d.id ? "bg-ink text-surface" : "bg-subtle text-ink-2"
                  )}
                >
                  {d.label}
                </button>
              ))}
            </div>
          </div>

          {serviceFilter === "payment_help" ? (
            <div className="flex items-start gap-2 rounded-2xl border border-brand-border bg-brand-soft/60 px-4 py-3 text-[12.5px] leading-relaxed text-ink">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
              <span>
                <strong>跨校 / 同校注册费代付互助规则：</strong>
                支持跨校与同校实名学者对接官方注册费或酒店账单（发帖可选「跨校可互助」或「仅同校」）。<strong>发起「我可以帮代付」须通过本届参会且论文录用认证</strong>；平台不经手任何资金、禁止商业换汇与加价，强烈建议双方对接后通过<strong>闲鱼等第三方担保渠道</strong>私下完成结算（核验官网 Paid Invoice 凭证后再确认收货），2 人独立举报即自动折叠。
              </span>
            </div>
          ) : null}

          {servicePosts.length === 0 ? (
            <div className="flex flex-col items-center gap-3 rounded-2xl border border-line bg-surface px-6 py-12 text-center">
              <Wrench className="h-8 w-8 text-ink-3" />
              <div className="text-[15px] font-bold text-ink">暂无符合筛选条件的会场互助服务</div>
              <p className="max-w-md text-[13px] text-ink-2">
                无论是找同学帮拍 Poster、录 Oral、代贴海报、Mock 试讲互练，还是跨校/同校官方注册费原币代付（建议走闲鱼担保私下结算），都可以在这里发起实名 1 对 1 互助。
              </p>
              <Button type="button" onClick={() => handleOpenCreate("service")} className="min-h-[42px] gap-1.5">
                <Plus className="h-4 w-4" />
                <span>发布会场互助服务</span>
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {servicePosts.map((item) => (
                <SquadCard
                  key={item.id}
                  item={item}
                  busy={busyId === item.id}
                  onJoinOrApply={handleJoinOrApply}
                  onOpenChat={(id) => {
                    setSelectedSquadId(id);
                    setChannel("my_squads");
                  }}
                  onReport={handleReportPost}
                  onDeleteOwn={handleDeleteOwn}
                />
              ))}
            </div>
          )}
        </div>
      ) : null}

      {/* CHANNEL 3: My Squads & Real-Time SSE Group Chat */}
      {channel === "my_squads" ? (
        !auth.eduVerified ? (
          <div className="flex flex-col items-center gap-2 rounded-2xl border border-line bg-surface px-6 py-12 text-center">
            <MessageSquare className="h-8 w-8 text-ink-3" />
            <div className="text-[15px] font-bold text-ink">完成高校邮箱核验后解锁站内实时群聊</div>
            <p className="text-[13px] text-ink-2">请先在页面上方完成 6 位高校邮箱验证码认证。</p>
          </div>
        ) : (
          <SquadChatPanel
            conference={conf}
            squads={mySquads}
            selectedPostId={selectedSquadId}
            onSelectPostId={setSelectedSquadId}
            profile={profile}
            onRefreshSquads={refreshAll}
            onAddPoiToSchedule={(poi) => {
              addCustomScheduleSlot(
                {
                  dayKey: conf.startDate,
                  timeLabel: "18:30",
                  category: "sightseeing",
                  textZh: `与搭子同游：${poi.nameZh}`,
                  poiId: poi.poiId,
                  nameZh: poi.nameZh,
                  lat: poi.lat,
                  lng: poi.lng,
                  transitZh: poi.transitTipZh,
                },
                `已将「${poi.nameZh}」加入你的 ${conf.shortName} 参会日程`
              );
            }}
            showToast={showToast}
          />
        )
      ) : null}

      {/* Modals & Drawers */}
      <MatchProfileDrawer
        open={profileOpen}
        onClose={() => setProfileOpen(false)}
        conferenceId={conf.id}
        conferenceShortName={conf.shortName}
        profile={profile}
        onSaved={(next: MatchProfileDto) => {
          queryClient.setQueryData(["match-profile"], next);
          void queryClient.invalidateQueries({ queryKey: ["mates"] });
        }}
        showToast={showToast}
      />

      <CreateSquadModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        defaultMode={createDefaultMode}
        conferenceId={conf.id}
        conferenceShortName={conf.shortName}
        defaultCheckin={conf.recommendedCheckin}
        defaultCheckout={conf.recommendedCheckout}
        departCityCode={intent.departCityCode}
        profile={profile}
        viewerPaperVerified={viewerPaperVerified}
        defaultPaperTitle={identity.paperTitle}
        defaultPaperId={identity.paperId}
        onCreated={(created) => {
          refreshAll();
          setSelectedSquadId(created.id);
        }}
        showToast={showToast}
      />

      {/* Apply to Join Modal (Optional WeChat — NEVER mandatory!) */}
      <AdaptiveModal
        open={Boolean(applyTarget)}
        onClose={() => setApplyTarget(null)}
        title={`申请加入：${applyTarget?.titleZh || applyTarget?.name || ""}`}
        subtitle="无需填写微信号；队长批准后双方自动进入站内实时群聊。"
        maxWidth={480}
      >
        <form onSubmit={submitApplyModal} className="flex flex-col gap-3.5">
          <div>
            <div className="mb-1.5 text-[12px] font-semibold text-ink">本人性别（用于小队男女席位核对）</div>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: "M", label: "男生" },
                  { id: "F", label: "女生" },
                  { id: "U", label: "暂不填" },
                ] as const
              ).map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setApplyGender(g.id)}
                  className={cn(
                    "min-h-[40px] rounded-xl border text-[13px] font-semibold",
                    applyGender === g.id
                      ? "border-brand bg-brand-soft text-brand"
                      : "border-line bg-surface text-ink-2"
                  )}
                >
                  {g.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-[12px] font-semibold text-ink">给队长的简短自我介绍与同行计划</label>
            <textarea
              value={applyMessage}
              onChange={(e) => setApplyMessage(e.target.value)}
              rows={3}
              maxLength={200}
              placeholder="例如：同方向在读博士，出发日期完全重合，带微单相机可互拍，作息规律。"
              className="w-full rounded-xl border border-line-strong bg-surface p-3 text-[13px] text-ink outline-none focus:border-brand"
            />
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setApplyTarget(null)} className="min-h-[42px]">
              取消
            </Button>
            <Button type="submit" disabled={Boolean(busyId)} className="min-h-[42px] px-5">
              {busyId ? "提交中…" : "发送入组申请"}
            </Button>
          </div>
        </form>
      </AdaptiveModal>
    </div>
  );
}
