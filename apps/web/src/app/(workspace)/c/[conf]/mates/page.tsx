"use client";

import React, { useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  Bell,
  CheckCircle2,
  ChevronDown,
  Eye,
  EyeOff,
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
  buildMateDemoCases,
  type CreateSquadPrefill,
  type MateDemoCaseItem,
} from "@/lib/mate-demo-cases";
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
  const [genderFilter, setGenderFilter] = useState<"all" | "unlimited" | "M" | "F">("all");
  const [serviceFilter, setServiceFilter] = useState<string>("all");
  const [directionFilter, setDirectionFilter] = useState<"all" | "seeking" | "offering">("all");
  const [showDemoCases, setShowDemoCases] = useState(true);
  const [previewDemo, setPreviewDemo] = useState<MateDemoCaseItem | null>(null);

  const [profileOpen, setProfileOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [createDefaultMode, setCreateDefaultMode] = useState<"squad" | "service">("squad");
  const [createPrefill, setCreatePrefill] = useState<CreateSquadPrefill | null>(null);
  const [selectedSquadId, setSelectedSquadId] = useState<string | null>(null);

  // Join/Apply modal state
  const [applyTarget, setApplyTarget] = useState<MateCardItem | null>(null);
  const [applyMessage, setApplyMessage] = useState("");
  const [applyGender, setApplyGender] = useState<"M" | "F" | "U">("U");
  const [busyId, setBusyId] = useState<string | null>(null);

  // Collapsible slim .edu OTP verification state (starts compact so plaza cards show above the fold!)
  const [eduGateExpanded, setEduGateExpanded] = useState(false);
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

  const demoCases = useMemo(() => buildMateDemoCases(conf), [conf]);

  const matchesCompanionFilters = (p: MateCardItem): boolean => {
    if (p.channel === "mutual_aid") return false;
    if (tagFilter !== "all" && !(p.squadTags ?? []).includes(tagFilter)) return false;
    if (perkFilter !== "all" && !(p.authorPerks ?? []).includes(perkFilter)) return false;
    const isUnlimited = p.maxMembers === 0;
    if (genderFilter === "unlimited" && !isUnlimited) return false;
    if (genderFilter === "M" && !isUnlimited && (p.maleQuota ?? 0) === 0 && (p.anyQuota ?? 0) === 0) return false;
    if (genderFilter === "F" && !isUnlimited && (p.femaleQuota ?? 0) === 0 && (p.anyQuota ?? 0) === 0) return false;
    return true;
  };

  const companionPosts = useMemo(
    () => allPosts.filter(matchesCompanionFilters),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [allPosts, genderFilter, perkFilter, tagFilter]
  );

  const demoCompanionPosts = useMemo(
    () => demoCases.filter(matchesCompanionFilters),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [demoCases, genderFilter, perkFilter, tagFilter]
  );

  const recommendedPosts = useMemo(
    () => companionPosts.filter((p) => p.isRecommended && p.status === "open" && p.slotEligible !== false).slice(0, 3),
    [companionPosts]
  );

  const matchesServiceFilters = (p: MateCardItem): boolean => {
    if (p.channel !== "mutual_aid") return false;
    if (serviceFilter !== "all" && p.postType !== serviceFilter) return false;
    if (directionFilter !== "all" && p.helpDirection !== directionFilter) return false;
    return true;
  };

  const servicePosts = useMemo(
    () => allPosts.filter(matchesServiceFilters),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [allPosts, directionFilter, serviceFilter]
  );

  const demoServicePosts = useMemo(
    () => demoCases.filter(matchesServiceFilters),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [demoCases, directionFilter, serviceFilter]
  );

  const channelTabs: ReadonlyArray<SlidingTabItem<ChannelId>> = useMemo(
    () => [
      {
        id: "companions",
        label:
          companionPosts.length > 0
            ? `找搭子组队 (${companionPosts.length})`
            : `找搭子组队 (${demoCompanionPosts.length} 示范)`,
      },
      {
        id: "mutual_aid",
        label:
          servicePosts.length > 0
            ? `会场服务 · 7类 (${servicePosts.length})`
            : `会场服务 · 7类 (${demoServicePosts.length} 示范)`,
      },
      {
        id: "my_squads",
        label: totalUnread > 0 ? `我的小队与群聊 (${totalUnread} 未读)` : `我的小队与群聊 (${mySquads.length})`,
      },
    ],
    [companionPosts.length, demoCompanionPosts.length, demoServicePosts.length, mySquads.length, servicePosts.length, totalUnread]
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

  const promptEduLogin = (toastText: string) => {
    setEduGateExpanded(true);
    showToast(toastText);
    window.setTimeout(() => {
      document.getElementById("mates-edu-gate")?.scrollIntoView({ behavior: "smooth", block: "center" });
      document.getElementById("mates-edu-email-input")?.focus();
    }, 60);
  };

  const handleOpenCreate = (mode: "squad" | "service", prefill: CreateSquadPrefill | null = null) => {
    if (!auth.authenticated || !auth.eduVerified) {
      promptEduLogin("请先在上方展开的校邮验证栏完成 6 位验证码登录，即可立即发起搭子或互助");
      return;
    }
    setCreateDefaultMode(mode);
    setCreatePrefill(prefill);
    setCreateOpen(true);
  };

  const handleCloneDemo = (item: MateCardItem) => {
    const demo = demoCases.find((d) => d.id === item.id);
    setPreviewDemo(null);
    if (!demo) {
      handleOpenCreate(item.channel === "mutual_aid" ? "service" : "squad", null);
      return;
    }
    handleOpenCreate(demo.prefill.mode, demo.prefill);
  };

  const handleJoinOrApply = async (item: MateCardItem) => {
    if (!auth.authenticated || !auth.eduVerified) {
      promptEduLogin("请先通过高校 / 科研院所邮箱验证码登录后，再申请加入小队或参与互助");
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
            支持不限人数、男女不限自由组队（也可自定义 2–100 人与同性拼房），外加 7 类会场互助服务（无商业换汇）。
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

      {/* Slim Collapsible .edu OTP Verification Strip (starts compact so plaza cards appear above the fold) */}
      {!auth.authenticated || !auth.eduVerified ? (
        <section
          id="mates-edu-gate"
          className="flex flex-col gap-3 rounded-2xl border border-brand-border bg-brand-soft/55 px-4 py-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex min-w-0 items-center gap-2">
              <ShieldCheck className="h-4 w-4 shrink-0 text-brand" />
              <span className="text-[13px] text-ink">
                <strong>免登录可直接浏览广场与示范案例</strong>；发起组队、加入真实小队或开启站内群聊需高校邮箱认证（一次登录 30 天有效）。
              </span>
            </div>
            <button
              type="button"
              onClick={() => setEduGateExpanded((v) => !v)}
              className="hx-tactile inline-flex h-8 shrink-0 items-center gap-1 rounded-lg bg-brand px-3 text-[12px] font-semibold text-white hover:bg-brand-hover"
            >
              <span>{eduGateExpanded ? "收起登录栏" : "校邮快速登录"}</span>
              <ChevronDown className={cn("h-3.5 w-3.5 transition-transform", eduGateExpanded && "rotate-180")} />
            </button>
          </div>

          {eduGateExpanded ? (
            <div className="flex flex-col gap-2.5 border-t border-brand-border/50 pt-3">
              <p className="text-[12px] text-ink-2">
                仅保存不可逆哈希与院校后缀（如 <code>@zju.edu.cn</code>），不收集证件原图；支持 <code>.edu.cn / .edu / .ac.uk / .hk</code> 等高校与科研院所邮箱。
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative min-w-[220px] flex-1">
                  <Mail className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-3" />
                  <input
                    id="mates-edu-email-input"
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

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line/60 pt-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[12px] font-semibold text-ink-3">人数与席位：</span>
                  {(
                    [
                      { id: "all", label: "全部" },
                      { id: "unlimited", label: "不限人数" },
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

              <button
                type="button"
                onClick={() => setShowDemoCases((v) => !v)}
                className="inline-flex items-center gap-1 rounded-lg border border-line bg-subtle/60 px-2.5 py-1 text-[11.5px] font-medium text-ink-2 hover:text-ink"
              >
                {showDemoCases ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                <span>{showDemoCases ? "隐藏示范案例" : "显示示范案例"}</span>
              </button>
            </div>
          </div>

          {/* Real .edu Squad Cards Grid */}
          {companionPosts.length > 0 ? (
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
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-surface px-4 py-3.5">
              <div className="flex min-w-0 items-center gap-2.5">
                <Users className="h-5 w-5 shrink-0 text-brand" />
                <div className="min-w-0">
                  <div className="text-[13.5px] font-bold text-ink">
                    当前 {conf.shortName} 暂无符合筛选的校邮实名搭子小队
                  </div>
                  <p className="text-[12px] text-ink-3">
                    可先浏览下方真实场景示范案例（支持点开看群聊示例），或直接发起第一个不限人数/拼房小队。
                  </p>
                </div>
              </div>
              <Button type="button" size="sm" onClick={() => handleOpenCreate("squad")} className="min-h-[38px] gap-1.5">
                <Plus className="h-4 w-4" />
                <span>发起 {conf.shortName} 搭子组</span>
              </Button>
            </div>
          )}

          {/* Realistic Browsable Demo Showcase Cases (Clearly labeled 示范案例) */}
          {showDemoCases && demoCompanionPosts.length > 0 ? (
            <section className="flex flex-col gap-3" aria-label="搭子组队示范参考案例">
              <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-subtle px-2.5 py-0.5 text-[11.5px] font-bold text-ink">
                    参考示范案例 · 模拟展示 ({demoCompanionPosts.length})
                  </span>
                  <span className="text-[12px] text-ink-3">
                    真实参会场景示例，点击「查看案例详情」可预览站内群聊与 AA 分账卡，点「照此发起同款」一键预填。
                  </span>
                </div>
              </div>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {demoCompanionPosts.map((demo) => (
                  <SquadCard
                    key={demo.id}
                    item={demo}
                    demoScenarioTagZh={demo.demoScenarioTagZh}
                    onJoinOrApply={handleJoinOrApply}
                    onOpenChat={() => setPreviewDemo(demo)}
                    onReport={handleReportPost}
                    onPreviewDemo={() => setPreviewDemo(demo)}
                    onCloneDemo={handleCloneDemo}
                  />
                ))}
              </div>
            </section>
          ) : null}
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

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line/60 pt-2.5">
              <div className="flex flex-wrap items-center gap-1.5">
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
              <button
                type="button"
                onClick={() => setShowDemoCases((v) => !v)}
                className="inline-flex items-center gap-1 rounded-lg border border-line bg-subtle/60 px-2.5 py-1 text-[11.5px] font-medium text-ink-2 hover:text-ink"
              >
                {showDemoCases ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                <span>{showDemoCases ? "隐藏示范案例" : "显示示范案例"}</span>
              </button>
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

          {servicePosts.length > 0 ? (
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
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-surface px-4 py-3.5">
              <div className="flex min-w-0 items-center gap-2.5">
                <Wrench className="h-5 w-5 shrink-0 text-brand" />
                <div className="min-w-0">
                  <div className="text-[13.5px] font-bold text-ink">暂无符合筛选的实名会场互助服务</div>
                  <p className="text-[12px] text-ink-3">
                    可查看下方示范案例了解拍照、Mock 试讲、Poster 代取与注册费担保代付流程，或直接发起互助。
                  </p>
                </div>
              </div>
              <Button type="button" size="sm" onClick={() => handleOpenCreate("service")} className="min-h-[38px] gap-1.5">
                <Plus className="h-4 w-4" />
                <span>发布会场互助服务</span>
              </Button>
            </div>
          )}

          {showDemoCases && demoServicePosts.length > 0 ? (
            <section className="flex flex-col gap-3" aria-label="会场互助示范参考案例">
              <div className="flex flex-wrap items-center gap-2 px-1">
                <span className="rounded-full bg-subtle px-2.5 py-0.5 text-[11.5px] font-bold text-ink">
                  参考示范案例 · 模拟展示 ({demoServicePosts.length})
                </span>
                <span className="text-[12px] text-ink-3">
                  涵盖拍照/录 Oral、Mock 试讲互练、Poster 代取与跨校担保代付，点击可直接查看互助对话与交接示例。
                </span>
              </div>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {demoServicePosts.map((demo) => (
                  <SquadCard
                    key={demo.id}
                    item={demo}
                    demoScenarioTagZh={demo.demoScenarioTagZh}
                    onJoinOrApply={handleJoinOrApply}
                    onOpenChat={() => setPreviewDemo(demo)}
                    onReport={handleReportPost}
                    onPreviewDemo={() => setPreviewDemo(demo)}
                    onCloneDemo={handleCloneDemo}
                  />
                ))}
              </div>
            </section>
          ) : null}
        </div>
      ) : null}

      {/* CHANNEL 3: My Squads & Real-Time SSE Group Chat */}
      {channel === "my_squads" ? (
        !auth.eduVerified ? (
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-line bg-surface px-6 py-12 text-center">
            <MessageSquare className="h-8 w-8 text-ink-3" />
            <div className="text-[15px] font-bold text-ink">完成高校邮箱核验后解锁站内实时群聊</div>
            <p className="text-[13px] text-ink-2">登录后即可加入任意搭子小队、与认证同学实时沟通并发送 AA 分账与景点卡片。</p>
            <Button
              type="button"
              size="sm"
              onClick={() => promptEduLogin("请在上方输入高校邮箱获取 6 位验证码完成登录")}
              className="min-h-[40px] px-4"
            >
              立即校邮登录
            </Button>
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
        onClose={() => {
          setCreateOpen(false);
          setCreatePrefill(null);
        }}
        defaultMode={createDefaultMode}
        prefill={createPrefill}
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

      {/* Interactive Demo Case Detail & Simulated Squad Chat Preview Modal */}
      <AdaptiveModal
        open={Boolean(previewDemo)}
        onClose={() => setPreviewDemo(null)}
        title={previewDemo?.titleZh || "示范案例详情"}
        subtitle={
          previewDemo
            ? `示范案例（${previewDemo.demoScenarioTagZh}）· 以下为模拟演示数据，用于展示真实组队、群聊与交接流程`
            : ""
        }
        maxWidth={640}
      >
        {previewDemo ? (
          <div className="flex flex-col gap-4">
            {/* Summary Badges */}
            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-line bg-subtle/40 px-3.5 py-2.5 text-[12px]">
              <span className="font-bold text-ink">
                {previewDemo.name} · {previewDemo.schoolShortZh}
              </span>
              <span className="text-ink-3">({previewDemo.eduDomainHint})</span>
              <span className="rounded-full bg-ok-bg px-2 py-0.5 font-semibold text-ok">
                {previewDemo.slotSummaryZh}
              </span>
              <span className="num text-ink-3">
                {previewDemo.checkin} → {previewDemo.checkout}
              </span>
            </div>

            {/* Full Note & Announcement */}
            <div className="flex flex-col gap-2">
              <p className="text-[13.5px] leading-relaxed text-ink">{previewDemo.noteZh}</p>
              {previewDemo.announcement ? (
                <div className="rounded-xl border border-brand-border bg-brand-soft/50 px-3 py-2 text-[12px] text-ink">
                  <strong className="text-brand">模拟群公告：</strong>
                  <span>{previewDemo.announcement}</span>
                </div>
              ) : null}
            </div>

            {/* Highlights */}
            <div className="rounded-xl border border-line bg-surface p-3.5">
              <div className="mb-2 text-[12.5px] font-bold text-ink">这个互助/组队模式怎么用？</div>
              <ul className="flex flex-col gap-1.5 text-[12.5px] leading-relaxed text-ink-2">
                {previewDemo.demoHighlightsZh.map((hl) => (
                  <li key={hl} className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ok" />
                    <span>{hl}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Simulated Member Bubbles */}
            {previewDemo.memberSummaries && previewDemo.memberSummaries.length > 0 ? (
              <div>
                <div className="mb-1.5 text-[12px] font-semibold text-ink-2">
                  模拟成员列表（共 {previewDemo.memberSummaries.length} 人）
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {previewDemo.memberSummaries.map((m, idx) => (
                    <span
                      key={`${m.displayName}-${idx}`}
                      className="rounded-full border border-line bg-subtle/60 px-2.5 py-0.5 text-[11.5px] font-medium text-ink"
                    >
                      {m.displayName} · {m.schoolShortZh}
                      {m.role === "leader" ? "（队长）" : ""}
                    </span>
                  ))}
                </div>
              </div>
            ) : null}

            {/* Simulated In-Site Squad Chat Preview */}
            <div className="rounded-2xl border border-line bg-subtle/35 p-3.5">
              <div className="mb-2.5 flex items-center justify-between text-[12px]">
                <span className="inline-flex items-center gap-1.5 font-bold text-ink">
                  <MessageSquare className="h-3.5 w-3.5 text-brand" />
                  <span>站内小队群聊效果预览（模拟对话）</span>
                </span>
                <span className="text-[11px] text-ink-3">支持纯文本 + 5 类结构化协作卡片</span>
              </div>
              <div className="flex flex-col gap-2.5">
                {previewDemo.demoSampleMessages.map((msg, idx) => (
                  <div key={idx} className="flex flex-col gap-1 rounded-xl border border-line bg-surface p-3">
                    <div className="flex items-center justify-between gap-2 text-[11.5px]">
                      <span className="font-semibold text-ink">
                        {msg.sender} <span className="font-normal text-ink-3">· {msg.schoolShortZh}</span>
                      </span>
                      <span className="num text-ink-3">{msg.time}</span>
                    </div>
                    <p className="text-[12.5px] leading-relaxed text-ink-2">{msg.text}</p>
                    {msg.cardTag && msg.cardDetail ? (
                      <div className="mt-1 rounded-lg border border-brand-border bg-brand-soft/45 px-2.5 py-2 text-[12px]">
                        <span className="mr-1.5 rounded bg-brand px-1.5 py-0.5 text-[10.5px] font-bold text-white">
                          {msg.cardTag}
                        </span>
                        <span className="text-ink">{msg.cardDetail}</span>
                      </div>
                    ) : null}
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 border-t border-line pt-3">
              <Button type="button" variant="secondary" onClick={() => setPreviewDemo(null)} className="min-h-[40px]">
                关闭预览
              </Button>
              <Button type="button" onClick={() => handleCloneDemo(previewDemo)} className="min-h-[40px] gap-1.5 px-4">
                <Plus className="h-4 w-4" />
                <span>照此模板发起真实{previewDemo.channel === "mutual_aid" ? "互助" : "搭子组"}</span>
              </Button>
            </div>
          </div>
        ) : null}
      </AdaptiveModal>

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
