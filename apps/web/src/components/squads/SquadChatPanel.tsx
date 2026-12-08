"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  Building2,
  CalendarPlus,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Flag,
  Lock,
  LogOut,
  MapPin,
  Plus,
  Receipt,
  Send,
  ShieldAlert,
  UserMinus,
  Users,
  Wifi,
  X,
} from "lucide-react";
import { PERK_LABEL_MAP } from "@anchorpass/domain";
import { resolveCityDeepGuide, type ConferencePlaybook } from "@anchorpass/playbooks";
import type {
  ChatCardPayload,
  MatchProfileDto,
  SquadDetailDto,
  SquadMessageDto,
  SquadSummaryDto,
} from "@anchorpass/server/types";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";

type ComposerCardKind = "poi_card" | "hotel_card" | "split_bill" | "service_confirm" | "contact_share";

interface SquadChatPanelProps {
  conference: ConferencePlaybook;
  squads: SquadSummaryDto[];
  selectedPostId: string | null;
  onSelectPostId: (id: string | null) => void;
  profile: MatchProfileDto | null;
  onRefreshSquads: () => void;
  onAddPoiToSchedule: (poi: {
    poiId: string;
    nameZh: string;
    categoryZh: string;
    durationLabel: string;
    transitTipZh?: string;
    lat?: number;
    lng?: number;
  }) => void;
  showToast: (msg: string) => void;
}

export function SquadChatPanel({
  conference,
  squads,
  selectedPostId,
  onSelectPostId,
  profile,
  onRefreshSquads,
  onAddPoiToSchedule,
  showToast,
}: SquadChatPanelProps) {
  const [detail, setDetail] = useState<SquadDetailDto | null>(null);
  const [messages, setMessages] = useState<SquadMessageDto[]>([]);
  const [loadingRoom, setLoadingRoom] = useState(false);
  const [streamMode, setStreamMode] = useState<"sse" | "polling" | "idle">("idle");
  const [showMembers, setShowMembers] = useState(false);

  const [textInput, setTextInput] = useState("");
  const [sending, setSending] = useState(false);
  const [cardPickerOpen, setCardPickerOpen] = useState(false);
  const [activeCardKind, setActiveCardKind] = useState<ComposerCardKind | null>(null);

  // Card form states
  const cityGuide = useMemo(() => resolveCityDeepGuide(conference), [conference]);
  const [pickedPoiId, setPickedPoiId] = useState("");
  const [pickedHotelId, setPickedHotelId] = useState(conference.hotels[0]?.id ?? "");
  const [billTitle, setBillTitle] = useState("机场拼车 / 聚餐 AA");
  const [billTotal, setBillTotal] = useState("120");
  const [billCurrency, setBillCurrency] = useState<"CNY" | "USD" | "CAD" | "EUR" | "GBP" | "JPY" | "HKD">("CNY");
  const [billSplitCount, setBillSplitCount] = useState("3");
  const [billNote, setBillNote] = useState("按实付小票均摊");

  const [svcLabel, setSvcLabel] = useState("会场帮拍 Poster / 录 Oral");
  const [svcTime, setSvcTime] = useState(`${conference.startDate} 14:00`);
  const [svcLoc, setSvcLoc] = useState(conference.venueName);
  const [svcStage, setSvcStage] = useState<"proposed" | "confirmed" | "completed">("proposed");

  const [shareWechatInput, setShareWechatInput] = useState("");
  const [useSavedWechat, setUseSavedWechat] = useState(Boolean(profile?.hasWechatSaved));
  const [shareWechatNote, setShareWechatNote] = useState("仅本组队友联络使用");

  // Leader edit state
  const [annDraft, setAnnDraft] = useState("");
  const [updatingMeta, setUpdatingMeta] = useState(false);

  const lastIdRef = useRef<number>(0);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!selectedPostId && squads.length > 0) {
      onSelectPostId(squads[0]!.postId);
    }
  }, [onSelectPostId, selectedPostId, squads]);

  const markRead = useCallback(async (postId: string, msgId: number) => {
    if (msgId <= 0) return;
    try {
      await fetch(`/api/squads/${encodeURIComponent(postId)}/read`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ lastReadMsgId: msgId }),
      });
    } catch {
      // non-fatal
    }
  }, []);

  const fetchDetailAndMessages = useCallback(
    async (postId: string, initial: boolean) => {
      if (initial) setLoadingRoom(true);
      try {
        const [detailRes, msgRes] = await Promise.all([
          fetch(`/api/squads/${encodeURIComponent(postId)}`),
          fetch(`/api/squads/${encodeURIComponent(postId)}/messages?afterId=0&limit=60`),
        ]);
        if (detailRes.ok) {
          const dj = await detailRes.json();
          if (dj.ok && dj.squad) {
            setDetail(dj.squad as SquadDetailDto);
            setAnnDraft((dj.squad as SquadDetailDto).announcement || "");
          }
        }
        if (msgRes.ok) {
          const mj = await msgRes.json();
          if (mj.ok && Array.isArray(mj.messages)) {
            const list = mj.messages as SquadMessageDto[];
            setMessages(list);
            const maxId = list.reduce((acc, m) => Math.max(acc, m.id), 0);
            lastIdRef.current = maxId;
            if (maxId > 0) void markRead(postId, maxId);
          }
        }
      } catch {
        // fallback gracefully
      } finally {
        if (initial) setLoadingRoom(false);
      }
    },
    [markRead]
  );

  // SSE stream with automatic 3s cursor-polling fallback (Scheme A)
  useEffect(() => {
    if (!selectedPostId) {
      setDetail(null);
      setMessages([]);
      setStreamMode("idle");
      return;
    }

    let cancelled = false;
    let es: EventSource | null = null;
    let pollTimer: number | null = null;
    let consecutiveErrors = 0;

    const startPolling = () => {
      if (cancelled) return;
      setStreamMode("polling");
      if (pollTimer) window.clearInterval(pollTimer);
      pollTimer = window.setInterval(async () => {
        if (cancelled || document.hidden) return;
        try {
          const res = await fetch(
            `/api/squads/${encodeURIComponent(selectedPostId)}/messages?afterId=${lastIdRef.current}&limit=50`
          );
          if (!res.ok) return;
          const json = await res.json();
          if (json.ok && Array.isArray(json.messages) && json.messages.length > 0) {
            const incoming = json.messages as SquadMessageDto[];
            setMessages((prev) => {
              const seen = new Set(prev.map((m) => m.id));
              const merged = [...prev, ...incoming.filter((m) => !seen.has(m.id))];
              return merged;
            });
            const maxId = incoming.reduce((acc, m) => Math.max(acc, m.id), lastIdRef.current);
            lastIdRef.current = maxId;
            void markRead(selectedPostId, maxId);
          }
        } catch {
          // ignore transient poll error
        }
      }, 3000);
    };

    const connect = async () => {
      await fetchDetailAndMessages(selectedPostId, true);
      if (cancelled) return;

      if (typeof EventSource === "undefined") {
        startPolling();
        return;
      }

      const openSse = () => {
        if (cancelled) return;
        es = new EventSource(
          `/api/squads/${encodeURIComponent(selectedPostId)}/stream?afterId=${lastIdRef.current}`
        );
        setStreamMode("sse");

        es.addEventListener("message", (ev: MessageEvent) => {
          consecutiveErrors = 0;
          try {
            const msg = JSON.parse(ev.data) as SquadMessageDto;
            setMessages((prev) => {
              if (prev.some((m) => m.id === msg.id)) return prev;
              return [...prev, msg];
            });
            if (msg.id > lastIdRef.current) {
              lastIdRef.current = msg.id;
              void markRead(selectedPostId, msg.id);
            }
          } catch {
            // ignore parse
          }
        });

        es.addEventListener("message_deleted", (ev: MessageEvent) => {
          try {
            const payload = JSON.parse(ev.data) as { messageId: number };
            setMessages((prev) =>
              prev.map((m) =>
                m.id === payload.messageId
                  ? { ...m, isDeleted: true, bodyText: "该消息因收到多人举报已被自动折叠屏蔽", card: null }
                  : m
              )
            );
          } catch {
            // ignore
          }
        });

        es.addEventListener("member_update", () => {
          // Re-fetch both squad roster AND messages so any departed sender's contact_share revokes immediately
          void fetchDetailAndMessages(selectedPostId, false);
          onRefreshSquads();
        });

        es.addEventListener("announcement_update", (ev: MessageEvent) => {
          try {
            const payload = JSON.parse(ev.data) as { announcement: string };
            setDetail((prev) => (prev ? { ...prev, announcement: payload.announcement } : prev));
          } catch {
            // ignore
          }
        });

        es.onerror = () => {
          consecutiveErrors++;
          if (consecutiveErrors > 2) {
            es?.close();
            es = null;
            startPolling();
          }
        };
      };

      openSse();
    };

    void connect();

    return () => {
      cancelled = true;
      es?.close();
      if (pollTimer) window.clearInterval(pollTimer);
    };
  }, [fetchDetailAndMessages, markRead, onRefreshSquads, selectedPostId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages.length]);

  const sendPayload = async (body: { messageType: string; bodyText?: string; card?: ChatCardPayload }) => {
    if (!selectedPostId) return;
    setSending(true);
    try {
      const res = await fetch(`/api/squads/${encodeURIComponent(selectedPostId)}/messages`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        showToast(json?.error?.message || "发送失败");
        return false;
      }
      const created = json.message as SquadMessageDto;
      setMessages((prev) => (prev.some((m) => m.id === created.id) ? prev : [...prev, created]));
      if (created.id > lastIdRef.current) lastIdRef.current = created.id;
      return true;
    } catch {
      showToast("网络异常，消息未发出");
      return false;
    } finally {
      setSending(false);
    }
  };

  const handleSendText = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = textInput.trim();
    if (!text) return;
    setTextInput("");
    const ok = await sendPayload({ messageType: "text", bodyText: text });
    if (!ok) setTextInput(text);
  };

  const handleSendStructuredCard = async () => {
    if (!activeCardKind) return;
    let card: ChatCardPayload | null = null;
    if (activeCardKind === "poi_card") {
      const poi = cityGuide?.pois.find((p) => p.id === pickedPoiId) ?? cityGuide?.pois[0];
      if (!poi) {
        showToast("当前城市暂无内置攻略地标");
        return;
      }
      card = {
        kind: "poi_card",
        poiId: poi.id,
        nameZh: poi.nameZh,
        categoryZh: poi.category,
        durationLabel: `${poi.durationMins} 分钟`,
        transitTipZh: poi.transitZh.slice(0, 120),
        lat: poi.lat,
        lng: poi.lng,
      };
    } else if (activeCardKind === "hotel_card") {
      const h = conference.hotels.find((x) => x.id === pickedHotelId) ?? conference.hotels[0];
      if (!h) return;
      card = {
        kind: "hotel_card",
        hotelId: h.id,
        hotelName: h.name,
        commuteLabelZh: h.commuteLabelZh ?? `步行约 ${h.walkMinutes} 分钟`,
        nightlyCnyEst: Math.round(h.avgNightlyUsd * 6.67),
        needSplitFolio: true,
      };
    } else if (activeCardKind === "split_bill") {
      const total = Number(billTotal) || 0;
      const count = Math.max(2, Math.round(Number(billSplitCount) || 2));
      if (total <= 0) {
        showToast("请填写大于 0 的账单总金额");
        return;
      }
      card = {
        kind: "split_bill",
        titleZh: billTitle.trim() || "AA 分摊",
        totalAmount: total,
        currency: billCurrency,
        splitCount: count,
        perPersonAmount: Number((total / count).toFixed(2)),
        noteZh: billNote.trim() || undefined,
      };
    } else if (activeCardKind === "service_confirm") {
      card = {
        kind: "service_confirm",
        serviceLabelZh: svcLabel.trim() || "会场互助约定",
        agreedTimeZh: svcTime.trim() || conference.startDate,
        locationZh: svcLoc.trim() || conference.venueName,
        stage: svcStage,
      };
    } else if (activeCardKind === "contact_share") {
      card = {
        kind: "contact_share",
        ...(useSavedWechat && profile?.hasWechatSaved
          ? { useSavedProfileWechat: true }
          : { wechatPlain: shareWechatInput.trim() }),
        noteZh: shareWechatNote.trim() || undefined,
      };
    }

    if (!card) return;
    const ok = await sendPayload({ messageType: activeCardKind, card });
    if (ok) {
      setActiveCardKind(null);
      setCardPickerOpen(false);
      setShareWechatInput("");
    }
  };

  const handleReportMessage = async (msgId: number) => {
    if (!selectedPostId) return;
    try {
      const res = await fetch(
        `/api/squads/${encodeURIComponent(selectedPostId)}/messages/${msgId}/report`,
        {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ reason: "疑似中介广告或不当信息" }),
        }
      );
      const json = await res.json();
      showToast(json?.message || "已提交举报");
    } catch {
      showToast("举报提交失败");
    }
  };

  const handleLeaderStatus = async (status: "open" | "paused" | "closed") => {
    if (!selectedPostId) return;
    setUpdatingMeta(true);
    try {
      const res = await fetch(`/api/squads/${encodeURIComponent(selectedPostId)}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const json = await res.json();
      if (res.ok && json.ok) {
        setDetail(json.squad as SquadDetailDto);
        onRefreshSquads();
        showToast(
          status === "closed"
            ? "小队已归档关闭，群聊转为只读模式"
            : status === "paused"
              ? "已暂停对外招募（群聊继续可用）"
              : "已重新开放招募"
        );
      }
    } finally {
      setUpdatingMeta(false);
    }
  };

  const handleSaveAnnouncement = async () => {
    if (!selectedPostId) return;
    setUpdatingMeta(true);
    try {
      const res = await fetch(`/api/squads/${encodeURIComponent(selectedPostId)}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ announcement: annDraft }),
      });
      const json = await res.json();
      if (res.ok && json.ok) {
        setDetail(json.squad as SquadDetailDto);
        showToast("群公告已更新并通知全组成员");
      } else {
        showToast(json?.error?.message || "群公告更新失败");
      }
    } finally {
      setUpdatingMeta(false);
    }
  };

  const handleRespondPending = async (requestId: string, action: "accept" | "decline") => {
    try {
      const res = await fetch(`/api/mates/requests/${encodeURIComponent(requestId)}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        showToast(json?.error?.message || "处理申请失败");
        return;
      }
      showToast(action === "accept" ? "已批准入组，新成员现已进入群聊" : "已婉拒该申请");
      if (selectedPostId) void fetchDetailAndMessages(selectedPostId, false);
      onRefreshSquads();
    } catch {
      showToast("操作失败");
    }
  };

  const handleRemoveMember = async (userId: string) => {
    if (!selectedPostId) return;
    try {
      const res = await fetch(
        `/api/squads/${encodeURIComponent(selectedPostId)}/members/${encodeURIComponent(userId)}`,
        { method: "DELETE" }
      );
      if (res.ok) {
        showToast("已移出该成员，席位已释放且其联系方式卡片已自动失效");
        void fetchDetailAndMessages(selectedPostId, false);
        onRefreshSquads();
      }
    } catch {
      showToast("操作失败");
    }
  };

  const handleLeaveSquad = async () => {
    if (!selectedPostId) return;
    try {
      const res = await fetch(`/api/squads/${encodeURIComponent(selectedPostId)}/leave`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({}),
      });
      const json = await res.json();
      if (res.ok && json.ok) {
        showToast(
          json.action === "transfer_leader"
            ? "已退出小队，队长权限已自动顺位交接"
            : json.action === "close_squad"
              ? "已退出并自动归档关闭小队"
              : "已退出小队，您的联系方式卡片已实时失效"
        );
        onSelectPostId(null);
        onRefreshSquads();
      }
    } catch {
      showToast("退出失败");
    }
  };

  if (squads.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-line bg-surface px-6 py-14 text-center">
        <Users className="h-9 w-9 text-ink-3" />
        <h3 className="text-[16px] font-bold text-ink">还没有已加入的小队或服务单</h3>
        <p className="max-w-md text-[13px] leading-relaxed text-ink-2">
          在「找搭子组队」发起多人小队或申请加入契合小队后，站内实时群聊将自动开启，无需提前交换微信号。
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[290px_minmax(0,1fr)]">
      {/* LEFT: My Squads List (hidden on mobile when a room is active) */}
      <aside
        className={cn(
          "flex flex-col gap-2 rounded-2xl border border-line bg-surface p-3 shadow-[var(--sh-sm)]",
          selectedPostId ? "hidden lg:flex" : "flex"
        )}
      >
        <div className="px-2 py-1 text-[12px] font-bold text-ink-3">我的小队与服务房 ({squads.length})</div>
        {squads.map((sq) => {
          const active = sq.postId === selectedPostId;
          return (
            <button
              key={sq.postId}
              type="button"
              onClick={() => onSelectPostId(sq.postId)}
              className={cn(
                "flex flex-col gap-1 rounded-xl border p-3 text-left transition-colors",
                active
                  ? "border-brand bg-brand-soft/70"
                  : "border-transparent bg-subtle/40 hover:bg-subtle"
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-[13.5px] font-bold text-ink">{sq.titleZh}</span>
                {sq.unreadCount > 0 ? (
                  <span className="num flex h-5 min-w-[20px] items-center justify-center rounded-full bg-brand px-1.5 text-[11px] font-bold text-white">
                    {sq.unreadCount}
                  </span>
                ) : null}
              </div>
              <div className="flex items-center justify-between gap-2 text-[11.5px] text-ink-3">
                <span>
                  {sq.conferenceShortName} · {sq.slotSummaryZh}
                </span>
                {sq.status === "closed" ? <span className="text-warn-ink">只读</span> : null}
              </div>
              <p className="truncate text-[12px] text-ink-2">{sq.lastMessagePreview}</p>
            </button>
          );
        })}
      </aside>

      {/* RIGHT: Active Squad Chat Room */}
      <section
        className={cn(
          "flex min-h-[540px] flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-[var(--sh-sm)]",
          !selectedPostId ? "hidden lg:flex" : "flex"
        )}
      >
        {loadingRoom || !detail ? (
          <div className="flex flex-1 items-center justify-center p-10 text-[13px] text-ink-3">
            正在连接小队群聊…
          </div>
        ) : (
          <>
            {/* Room Header */}
            <header className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-surface px-4 py-3">
              <div className="flex min-w-0 items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => onSelectPostId(null)}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-line bg-subtle text-ink lg:hidden"
                  aria-label="返回小队列表"
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="truncate text-[15px] font-bold text-ink">{detail.titleZh}</h3>
                    <span className="num shrink-0 rounded-full bg-subtle px-2 py-0.5 text-[11px] font-semibold text-ink-2">
                      {detail.slotSummaryZh}
                    </span>
                  </div>
                  <div className="mt-0.5 flex items-center gap-2 text-[11.5px] text-ink-3">
                    <span className="inline-flex items-center gap-1 text-ok">
                      <Wifi className="h-3 w-3" />
                      <span>{streamMode === "sse" ? "实时连接" : "自动同步"}</span>
                    </span>
                    <span>·</span>
                    <span>仅纯文本与 5 类结构化卡片</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <Button
                  type="button"
                  size="sm"
                  variant={showMembers ? "primary" : "secondary"}
                  onClick={() => setShowMembers((v) => !v)}
                  className="min-h-[38px] gap-1"
                >
                  <Users className="h-3.5 w-3.5" />
                  <span>
                    成员与管理 ({detail.members.length}
                    {detail.pendingRequests.length > 0 ? ` · ${detail.pendingRequests.length}待审` : ""})
                  </span>
                </Button>
              </div>
            </header>

            {/* Announcement Strip */}
            {detail.announcement ? (
              <div className="border-b border-line bg-brand-soft/50 px-4 py-2 text-[12.5px] text-ink">
                <strong className="mr-1.5 text-brand">群公告：</strong>
                <span>{detail.announcement}</span>
              </div>
            ) : null}

            {/* Collapsible Member Wall & Leader Controls */}
            {showMembers ? (
              <div className="flex flex-col gap-3 border-b border-line bg-subtle/40 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <strong className="text-[13px] text-ink">当前活跃成员 ({detail.members.length})</strong>
                  <Button
                    type="button"
                    size="xs"
                    variant="secondary"
                    onClick={handleLeaveSquad}
                    className="gap-1 text-err-ink"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span>{detail.role === "leader" ? "退出并顺位交接队长" : "退出小队"}</span>
                  </Button>
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {detail.members.map((m) => (
                    <div
                      key={m.userId}
                      className="flex items-center justify-between gap-2 rounded-xl border border-line bg-surface p-2.5"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-[13px] font-semibold text-ink">
                          <span className="truncate">{m.displayName}</span>
                          {m.role === "leader" ? (
                            <span className="rounded bg-brand-soft px-1.5 py-0.5 text-[10.5px] font-bold text-brand">
                              队长
                            </span>
                          ) : null}
                          <span className="text-[11px] text-ink-3">
                            {m.memberGender === "M" ? "男" : m.memberGender === "F" ? "女" : "不限"}
                          </span>
                        </div>
                        <div className="text-[11.5px] text-ink-3">
                          {m.schoolShortZh} · {m.eduDomainHint}
                        </div>
                        {m.perks.length > 0 ? (
                          <div className="mt-1 flex flex-wrap gap-1">
                            {m.perks.slice(0, 3).map((p) => (
                              <span key={p} className="rounded bg-subtle px-1.5 py-0.5 text-[10.5px] text-ink-2">
                                {PERK_LABEL_MAP[p] ?? p}
                              </span>
                            ))}
                          </div>
                        ) : null}
                      </div>
                      {detail.role === "leader" && m.userId !== detail.viewerUserId ? (
                        <button
                          type="button"
                          onClick={() => handleRemoveMember(m.userId)}
                          className="rounded-lg p-2 text-ink-3 hover:bg-err-bg hover:text-err-ink"
                          title="移出小队（同时失效其联系方式卡片）"
                        >
                          <UserMinus className="h-4 w-4" />
                        </button>
                      ) : null}
                    </div>
                  ))}
                </div>

                {/* Leader Pending Join Requests */}
                {detail.role === "leader" && detail.pendingRequests.length > 0 ? (
                  <div className="flex flex-col gap-2 border-t border-line pt-3">
                    <strong className="text-[12.5px] text-brand">
                      待审批入组申请 ({detail.pendingRequests.length})
                    </strong>
                    {detail.pendingRequests.map((req) => (
                      <div
                        key={req.requestId}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-brand/25 bg-surface p-2.5"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="text-[12.5px] font-bold text-ink">
                            {req.displayName} · {req.schoolShortZh} ({req.eduDomainHint})
                          </div>
                          <p className="text-[12px] text-ink-2">{req.message}</p>
                        </div>
                        <div className="flex gap-1.5">
                          <Button
                            type="button"
                            size="xs"
                            onClick={() => handleRespondPending(req.requestId, "accept")}
                          >
                            同意进组
                          </Button>
                          <Button
                            type="button"
                            size="xs"
                            variant="secondary"
                            onClick={() => handleRespondPending(req.requestId, "decline")}
                          >
                            婉拒
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : null}

                {/* Leader Announcement & Status Controls */}
                {detail.role === "leader" ? (
                  <div className="flex flex-col gap-2 border-t border-line pt-3">
                    <div className="flex gap-2">
                      <input
                        value={annDraft}
                        onChange={(e) => setAnnDraft(e.target.value)}
                        maxLength={280}
                        placeholder="设置小队群公告（如：已订酒店、集合时间或分拆水单约定）"
                        className="h-9 flex-1 rounded-lg border border-line-strong bg-surface px-3 text-[12.5px] text-ink outline-none focus:border-brand"
                      />
                      <Button
                        type="button"
                        size="sm"
                        disabled={updatingMeta}
                        onClick={handleSaveAnnouncement}
                        className="h-9"
                      >
                        发布公告
                      </Button>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {detail.status !== "open" && detail.status !== "closed" ? (
                        <Button
                          type="button"
                          size="xs"
                          variant="secondary"
                          disabled={updatingMeta}
                          onClick={() => handleLeaderStatus("open")}
                        >
                          恢复对外招募
                        </Button>
                      ) : null}
                      {detail.status === "open" ? (
                        <Button
                          type="button"
                          size="xs"
                          variant="secondary"
                          disabled={updatingMeta}
                          onClick={() => handleLeaderStatus("paused")}
                        >
                          提前暂停招募（群聊照常可用）
                        </Button>
                      ) : null}
                      {detail.status !== "closed" ? (
                        <Button
                          type="button"
                          size="xs"
                          variant="secondary"
                          disabled={updatingMeta}
                          onClick={() => handleLeaderStatus("closed")}
                          className="text-err-ink"
                        >
                          归档关闭小队（转只读）
                        </Button>
                      ) : null}
                    </div>
                  </div>
                ) : null}
              </div>
            ) : null}

            {/* Message Feed */}
            <div className="flex max-h-[440px] flex-1 flex-col gap-3 overflow-y-auto p-4">
              {messages.map((msg) => {
                if (msg.messageType === "system") {
                  return (
                    <div key={msg.id} className="my-1 flex justify-center">
                      <span className="rounded-full bg-subtle px-3 py-1 text-center text-[11.5px] text-ink-3">
                        {msg.bodyText}
                      </span>
                    </div>
                  );
                }

                const card = msg.card as Record<string, unknown> | null;

                return (
                  <div
                    key={msg.id}
                    className={cn("flex flex-col gap-1", msg.isMine ? "items-end" : "items-start")}
                  >
                    <div className="flex items-center gap-1.5 text-[11px] text-ink-3">
                      <span className="font-semibold text-ink-2">{msg.senderName}</span>
                      {msg.senderSchool ? <span>· {msg.senderSchool}</span> : null}
                      <span className="num">
                        {new Date(msg.createdAt).toLocaleTimeString("zh-CN", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                      {!msg.isMine && !msg.isDeleted ? (
                        <button
                          type="button"
                          onClick={() => handleReportMessage(msg.id)}
                          className="rounded p-0.5 hover:bg-subtle hover:text-err-ink"
                          title="举报该消息"
                        >
                          <Flag className="h-3 w-3" />
                        </button>
                      ) : null}
                    </div>

                    {/* Message Bubble / Structured Card */}
                    {msg.isDeleted ? (
                      <div className="rounded-xl border border-line bg-subtle/60 px-3 py-2 text-[12.5px] italic text-ink-3">
                        {msg.bodyText}
                      </div>
                    ) : msg.messageType === "text" ? (
                      <div
                        className={cn(
                          "max-w-[85%] rounded-2xl px-3.5 py-2.5 text-[13.5px] leading-relaxed whitespace-pre-wrap break-words",
                          msg.isMine
                            ? "rounded-tr-sm bg-brand text-white"
                            : "rounded-tl-sm border border-line bg-subtle/60 text-ink"
                        )}
                      >
                        {msg.bodyText}
                      </div>
                    ) : msg.messageType === "poi_card" && card ? (
                      <div className="w-full max-w-[340px] rounded-2xl border border-line bg-surface p-3.5 shadow-xs">
                        <div className="flex items-center gap-1.5 text-[11.5px] font-bold text-brand">
                          <MapPin className="h-3.5 w-3.5" />
                          <span>景点日程卡片 · {String(card.categoryZh || "")}</span>
                        </div>
                        <div className="mt-1 text-[14px] font-bold text-ink">{String(card.nameZh || "")}</div>
                        <div className="mt-0.5 text-[12px] text-ink-2">
                          建议游玩 {String(card.durationLabel || "")}
                          {card.transitTipZh ? ` · ${String(card.transitTipZh)}` : ""}
                        </div>
                        <Button
                          type="button"
                          size="xs"
                          variant="secondary"
                          onClick={() =>
                            onAddPoiToSchedule({
                              poiId: String(card.poiId || ""),
                              nameZh: String(card.nameZh || ""),
                              categoryZh: String(card.categoryZh || "sightseeing"),
                              durationLabel: String(card.durationLabel || "2 小时"),
                              transitTipZh: card.transitTipZh ? String(card.transitTipZh) : undefined,
                              lat: typeof card.lat === "number" ? card.lat : undefined,
                              lng: typeof card.lng === "number" ? card.lng : undefined,
                            })
                          }
                          className="mt-2.5 w-full gap-1"
                        >
                          <CalendarPlus className="h-3.5 w-3.5" />
                          <span>一键加入我的参会日程</span>
                        </Button>
                      </div>
                    ) : msg.messageType === "hotel_card" && card ? (
                      <div className="w-full max-w-[340px] rounded-2xl border border-line bg-surface p-3.5 shadow-xs">
                        <div className="flex items-center gap-1.5 text-[11.5px] font-bold text-brand">
                          <Building2 className="h-3.5 w-3.5" />
                          <span>酒店参考卡片</span>
                        </div>
                        <div className="mt-1 text-[14px] font-bold text-ink">{String(card.hotelName || "")}</div>
                        <div className="mt-0.5 text-[12px] text-ink-2">{String(card.commuteLabelZh || "")}</div>
                        <div className="num mt-1.5 flex items-center justify-between text-[12.5px]">
                          <span className="font-bold text-ink">参考 ¥{String(card.nightlyCnyEst || "")}/晚</span>
                          {card.needSplitFolio ? (
                            <span className="rounded bg-brand-soft px-1.5 py-0.5 text-[11px] font-semibold text-brand">
                              支持分拆水单
                            </span>
                          ) : null}
                        </div>
                      </div>
                    ) : msg.messageType === "split_bill" && card ? (
                      <div className="w-full max-w-[340px] rounded-2xl border border-line bg-surface p-3.5 shadow-xs">
                        <div className="flex items-center gap-1.5 text-[11.5px] font-bold text-ok">
                          <Receipt className="h-3.5 w-3.5" />
                          <span>AA 分摊记账条</span>
                        </div>
                        <div className="mt-1 text-[14px] font-bold text-ink">{String(card.titleZh || "")}</div>
                        <div className="num mt-1 flex items-baseline justify-between rounded-xl bg-subtle/60 px-3 py-2">
                          <span className="text-[12px] text-ink-2">
                            总计 {String(card.currency)} {String(card.totalAmount)} ÷ {String(card.splitCount)} 人
                          </span>
                          <span className="text-[14px] font-bold text-ok">
                            人均 {String(card.currency)} {String(card.perPersonAmount)}
                          </span>
                        </div>
                        {card.noteZh ? (
                          <div className="mt-1.5 text-[11.5px] text-ink-3">{String(card.noteZh)}</div>
                        ) : null}
                      </div>
                    ) : msg.messageType === "service_confirm" && card ? (
                      <div className="w-full max-w-[340px] rounded-2xl border border-line bg-surface p-3.5 shadow-xs">
                        <div className="flex items-center justify-between gap-2 text-[11.5px] font-bold text-brand">
                          <span className="inline-flex items-center gap-1">
                            <ClipboardCheck className="h-3.5 w-3.5" />
                            <span>会场服务约定卡</span>
                          </span>
                          <span className="rounded-full bg-ok-bg px-2 py-0.5 text-[10.5px] text-ok">
                            {card.stage === "completed"
                              ? "已完成"
                              : card.stage === "confirmed"
                                ? "已双方确认"
                                : "待确认"}
                          </span>
                        </div>
                        <div className="mt-1 text-[14px] font-bold text-ink">{String(card.serviceLabelZh || "")}</div>
                        <div className="mt-1 text-[12px] text-ink-2">
                          时间：{String(card.agreedTimeZh || "")} · 地点：{String(card.locationZh || "")}
                        </div>
                      </div>
                    ) : msg.messageType === "contact_share" && card ? (
                      <div
                        className={cn(
                          "w-full max-w-[340px] rounded-2xl border p-3.5 shadow-xs",
                          card.revoked
                            ? "border-line bg-subtle/50"
                            : "border-ok-border bg-ok-bg/50"
                        )}
                      >
                        <div className="flex items-center gap-1.5 text-[11.5px] font-bold text-ink">
                          <Lock className="h-3.5 w-3.5 text-ok" />
                          <span>加密微信号卡片</span>
                        </div>
                        {card.revoked ? (
                          <p className="mt-1 text-[12.5px] text-ink-3">
                            {String(card.displayText || "成员已离组，联系方式已自动失效")}
                          </p>
                        ) : (
                          <>
                            <div className="mt-1.5 flex items-center justify-between rounded-lg bg-surface px-3 py-2">
                              <code className="font-mono text-[13.5px] font-bold text-ink">
                                {String(card.wechat || "")}
                              </code>
                              <button
                                type="button"
                                onClick={() => {
                                  navigator.clipboard?.writeText(String(card.wechat || ""));
                                  showToast("微信号已复制");
                                }}
                                className="rounded-md bg-brand-soft px-2 py-1 text-[11.5px] font-semibold text-brand"
                              >
                                复制
                              </button>
                            </div>
                            <p className="mt-1 text-[11px] text-ink-3">
                              {card.noteZh ? `${String(card.noteZh)} · ` : ""}仅当前活跃成员可见，离组即时失效
                            </p>
                          </>
                        )}
                      </div>
                    ) : (
                      <div className="rounded-xl border border-line bg-subtle px-3 py-2 text-[13px] text-ink">
                        {msg.bodyText}
                      </div>
                    )}
                  </div>
                );
              })}
              <div ref={bottomRef} />
            </div>

            {/* Structured Card Composer Drawer (5 Card Types ONLY — ZERO Image Upload!) */}
            {cardPickerOpen && detail.status !== "closed" ? (
              <div className="border-t border-line bg-subtle/50 p-3.5">
                <div className="mb-2.5 flex items-center justify-between">
                  <span className="text-[12.5px] font-bold text-ink">插入结构化互动卡片（不开放图片上传）</span>
                  <button
                    type="button"
                    onClick={() => {
                      setCardPickerOpen(false);
                      setActiveCardKind(null);
                    }}
                    className="rounded p-1 text-ink-3 hover:bg-subtle"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      { id: "poi_card", label: "景点日程" },
                      { id: "hotel_card", label: "酒店参考" },
                      { id: "split_bill", label: "AA 分摊" },
                      { id: "service_confirm", label: "服务确认" },
                      { id: "contact_share", label: "共享我的加密微信" },
                    ] as const
                  ).map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setActiveCardKind(c.id)}
                      className={cn(
                        "rounded-full border px-3 py-1.5 text-[12px] font-semibold transition-colors",
                        activeCardKind === c.id
                          ? "border-brand bg-brand text-white"
                          : "border-line bg-surface text-ink-2 hover:border-line-strong"
                      )}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>

                {activeCardKind === "poi_card" ? (
                  <div className="mt-3 flex flex-wrap gap-2">
                    <select
                      value={pickedPoiId || cityGuide?.pois[0]?.id || ""}
                      onChange={(e) => setPickedPoiId(e.target.value)}
                      className="h-9 flex-1 rounded-lg border border-line-strong bg-surface px-2.5 text-[12.5px] text-ink"
                    >
                      {(cityGuide?.pois ?? []).map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.nameZh}（{p.durationMins}分钟）
                        </option>
                      ))}
                    </select>
                    <Button type="button" size="sm" disabled={sending} onClick={handleSendStructuredCard}>
                      发送景点卡
                    </Button>
                  </div>
                ) : null}

                {activeCardKind === "hotel_card" ? (
                  <div className="mt-3 flex flex-wrap gap-2">
                    <select
                      value={pickedHotelId}
                      onChange={(e) => setPickedHotelId(e.target.value)}
                      className="h-9 flex-1 rounded-lg border border-line-strong bg-surface px-2.5 text-[12.5px] text-ink"
                    >
                      {conference.hotels.map((h) => (
                        <option key={h.id} value={h.id}>
                          {h.name}（{h.commuteLabelZh ?? `步行${h.walkMinutes}分`}）
                        </option>
                      ))}
                    </select>
                    <Button type="button" size="sm" disabled={sending} onClick={handleSendStructuredCard}>
                      发送酒店卡
                    </Button>
                  </div>
                ) : null}

                {activeCardKind === "split_bill" ? (
                  <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                    <input
                      value={billTitle}
                      onChange={(e) => setBillTitle(e.target.value)}
                      placeholder="分摊项目"
                      className="col-span-2 h-9 rounded-lg border border-line-strong bg-surface px-2.5 text-[12.5px] text-ink"
                    />
                    <input
                      type="number"
                      value={billTotal}
                      onChange={(e) => setBillTotal(e.target.value)}
                      placeholder="总金额"
                      className="num h-9 rounded-lg border border-line-strong bg-surface px-2.5 text-[12.5px] text-ink"
                    />
                    <select
                      value={billCurrency}
                      onChange={(e) => setBillCurrency(e.target.value as typeof billCurrency)}
                      className="h-9 rounded-lg border border-line-strong bg-surface px-2 text-[12.5px] text-ink"
                    >
                      {["CNY", "USD", "CAD", "EUR", "GBP", "JPY", "HKD"].map((cur) => (
                        <option key={cur} value={cur}>
                          {cur}
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      min={2}
                      max={12}
                      value={billSplitCount}
                      onChange={(e) => setBillSplitCount(e.target.value)}
                      placeholder="分摊人数"
                      className="num h-9 rounded-lg border border-line-strong bg-surface px-2.5 text-[12.5px] text-ink"
                    />
                    <input
                      value={billNote}
                      onChange={(e) => setBillNote(e.target.value)}
                      placeholder="备注"
                      className="col-span-2 h-9 rounded-lg border border-line-strong bg-surface px-2.5 text-[12.5px] text-ink"
                    />
                    <Button type="button" size="sm" disabled={sending} onClick={handleSendStructuredCard}>
                      发送 AA 卡
                    </Button>
                  </div>
                ) : null}

                {activeCardKind === "service_confirm" ? (
                  <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-4">
                    <input
                      value={svcLabel}
                      onChange={(e) => setSvcLabel(e.target.value)}
                      placeholder="约定服务内容"
                      className="h-9 rounded-lg border border-line-strong bg-surface px-2.5 text-[12.5px] text-ink"
                    />
                    <input
                      value={svcTime}
                      onChange={(e) => setSvcTime(e.target.value)}
                      placeholder="约定时间"
                      className="h-9 rounded-lg border border-line-strong bg-surface px-2.5 text-[12.5px] text-ink"
                    />
                    <input
                      value={svcLoc}
                      onChange={(e) => setSvcLoc(e.target.value)}
                      placeholder="会场地点"
                      className="h-9 rounded-lg border border-line-strong bg-surface px-2.5 text-[12.5px] text-ink"
                    />
                    <div className="flex gap-1.5">
                      <select
                        value={svcStage}
                        onChange={(e) => setSvcStage(e.target.value as typeof svcStage)}
                        className="h-9 flex-1 rounded-lg border border-line-strong bg-surface px-2 text-[12px] text-ink"
                      >
                        <option value="proposed">待确认</option>
                        <option value="confirmed">已确认</option>
                        <option value="completed">已完成</option>
                      </select>
                      <Button type="button" size="sm" disabled={sending} onClick={handleSendStructuredCard}>
                        发送
                      </Button>
                    </div>
                  </div>
                ) : null}

                {activeCardKind === "contact_share" ? (
                  <div className="mt-3 flex flex-col gap-2">
                    {profile?.hasWechatSaved ? (
                      <label className="flex cursor-pointer items-center gap-2 text-[12px] text-ink">
                        <input
                          type="checkbox"
                          checked={useSavedWechat}
                          onChange={(e) => setUseSavedWechat(e.target.checked)}
                        />
                        <span>直接使用我已在「优势名片」中加密留存的微信号</span>
                      </label>
                    ) : null}
                    {!useSavedWechat || !profile?.hasWechatSaved ? (
                      <input
                        value={shareWechatInput}
                        onChange={(e) => setShareWechatInput(e.target.value)}
                        placeholder="输入向本组主动共享的微信号（AES-256-GCM 加密，离组立即失效）"
                        className="h-9 rounded-lg border border-line-strong bg-surface px-3 text-[12.5px] text-ink"
                      />
                    ) : null}
                    <div className="flex gap-2">
                      <input
                        value={shareWechatNote}
                        onChange={(e) => setShareWechatNote(e.target.value)}
                        placeholder="附言（如：备注 AAAI 同行）"
                        className="h-9 flex-1 rounded-lg border border-line-strong bg-surface px-3 text-[12.5px] text-ink"
                      />
                      <Button type="button" size="sm" disabled={sending} onClick={handleSendStructuredCard}>
                        <Lock className="h-3.5 w-3.5" />
                        <span>加密发送</span>
                      </Button>
                    </div>
                  </div>
                ) : null}
              </div>
            ) : null}

            {/* Composer Bar or Read-Only Banner */}
            {detail.status === "closed" ? (
              <div className="flex items-center justify-center gap-2 border-t border-line bg-subtle/60 px-4 py-3 text-[12.5px] text-ink-3">
                <ShieldAlert className="h-4 w-4" />
                <span>该小队已归档关闭，群聊已转为只读留档模式。</span>
              </div>
            ) : (
              <form
                onSubmit={handleSendText}
                className="flex items-center gap-2 border-t border-line bg-surface p-3"
              >
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => setCardPickerOpen((v) => !v)}
                  className="min-h-[42px] shrink-0 gap-1 px-3"
                  title="插入景点、酒店、AA 分摊、服务确认或加密微信卡片"
                >
                  <Plus className="h-4 w-4" />
                  <span className="hidden sm:inline">卡片</span>
                </Button>
                <input
                  value={textInput}
                  onChange={(e) => setTextInput(e.target.value)}
                  maxLength={600}
                  placeholder="发条消息给队友（支持纯文本，点左侧 + 可插 5 类卡片）…"
                  className="min-h-[42px] min-w-0 flex-1 rounded-xl border border-line-strong bg-subtle/30 px-3.5 text-[13.5px] text-ink outline-none focus:border-brand focus:bg-surface"
                />
                <Button
                  type="submit"
                  disabled={sending || !textInput.trim()}
                  className="min-h-[42px] shrink-0 gap-1 px-4"
                >
                  <Send className="h-4 w-4" />
                  <span className="hidden sm:inline">发送</span>
                </Button>
              </form>
            )}
          </>
        )}
      </section>
    </div>
  );
}
