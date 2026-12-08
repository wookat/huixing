"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle, Check, CheckCircle2, FileCheck2, ShieldCheck, Users, Wrench } from "lucide-react";
import {
  PERK_CATALOG,
  SERVICE_CATALOG,
  SOCIAL_VIBE_OPTIONS,
  SQUAD_TAG_CATALOG,
  type ServiceCategoryId,
  type SocialVibe,
} from "@anchorpass/domain";
import type { MatchProfileDto, MatePostDto } from "@anchorpass/server/types";
import { AdaptiveModal } from "@/components/AdaptiveModal";
import { Button } from "@/components/ui/button";
import type { CreateSquadPrefill } from "@/lib/mate-demo-cases";
import { cn } from "@/lib/cn";

interface CreateSquadModalProps {
  open: boolean;
  onClose: () => void;
  defaultMode: "squad" | "service";
  prefill?: CreateSquadPrefill | null;
  conferenceId: string;
  conferenceShortName: string;
  defaultCheckin: string;
  defaultCheckout: string;
  departCityCode: string;
  profile: MatchProfileDto | null;
  viewerPaperVerified?: boolean;
  defaultPaperTitle?: string;
  defaultPaperId?: string;
  onCreated: (item: MatePostDto) => void;
  showToast: (msg: string) => void;
}

export function CreateSquadModal({
  open,
  onClose,
  defaultMode,
  prefill = null,
  conferenceId,
  conferenceShortName,
  defaultCheckin,
  defaultCheckout,
  departCityCode,
  profile,
  viewerPaperVerified = false,
  defaultPaperTitle = "",
  defaultPaperId = "",
  onCreated,
  showToast,
}: CreateSquadModalProps) {
  const [mode, setMode] = useState<"squad" | "service">(defaultMode);
  const [gender, setGender] = useState<"M" | "F" | "U">(profile?.gender ?? "U");
  const [socialVibe, setSocialVibe] = useState<SocialVibe>(profile?.socialVibe ?? "ambivert");

  // Squad mode state: default to 不限人数 · 男女不限 (maxMembers = 0)
  const [squadTags, setSquadTags] = useState<string[]>(["conference", "dining"]);
  const [capacityMode, setCapacityMode] = useState<"unlimited" | "fixed">("unlimited");
  const [genderRuleMode, setGenderRuleMode] = useState<"any" | "custom">("any");
  const [maxMembers, setMaxMembers] = useState<number>(4);
  const [maleQuota, setMaleQuota] = useState<number>(0);
  const [femaleQuota, setFemaleQuota] = useState<number>(0);
  const [anyQuota, setAnyQuota] = useState<number>(4);
  const [joinMode, setJoinMode] = useState<"approval_required" | "instant_if_eligible">("instant_if_eligible");
  const [wantedPerks, setWantedPerks] = useState<string[]>([]);
  const [needSplitFolio, setNeedSplitFolio] = useState(false);

  // Service mode state (7 categories — NO cash_swap)
  const [serviceType, setServiceType] = useState<ServiceCategoryId>("photo_video");
  const [helpDirection, setHelpDirection] = useState<"seeking" | "offering">("seeking");
  const [schoolScope, setSchoolScope] = useState<"all" | "same_school">("all");
  const [compensationNoteZh, setCompensationNoteZh] = useState("互助免费 / 请喝咖啡答谢");
  const [riskAck, setRiskAck] = useState(false);
  const [attendingConfirmed, setAttendingConfirmed] = useState(false);
  const [paperTitle, setPaperTitle] = useState(defaultPaperTitle);
  const [paperId, setPaperId] = useState(defaultPaperId);
  const [openreviewUrl, setOpenreviewUrl] = useState("");

  // Shared fields
  const [titleZh, setTitleZh] = useState("");
  const [checkin, setCheckin] = useState(defaultCheckin);
  const [checkout, setCheckout] = useState(defaultCheckout);
  const [noteZh, setNoteZh] = useState("");
  const [contactWechat, setContactWechat] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setCheckin(defaultCheckin);
    setCheckout(defaultCheckout);
    if (profile) {
      setGender(profile.gender);
      setSocialVibe(profile.socialVibe);
    }
    setRiskAck(false);
    setAttendingConfirmed(false);
    setPaperTitle(defaultPaperTitle);
    setPaperId(defaultPaperId);
    setOpenreviewUrl("");
    setErrorMsg(null);

    if (prefill) {
      setMode(prefill.mode);
      if (prefill.mode === "squad") {
        setSquadTags(prefill.squadTags?.length ? prefill.squadTags : ["conference", "dining"]);
        const isFixed = prefill.capacityMode === "fixed" || (typeof prefill.maxMembers === "number" && prefill.maxMembers > 0);
        setCapacityMode(isFixed ? "fixed" : "unlimited");
        const nextMax = isFixed ? Math.min(100, Math.max(2, prefill.maxMembers ?? 4)) : 4;
        setMaxMembers(nextMax);
        const mQ = prefill.maleQuota ?? 0;
        const fQ = prefill.femaleQuota ?? 0;
        const aQ = isFixed ? (prefill.anyQuota ?? (mQ + fQ === 0 ? nextMax : 0)) : nextMax;
        setMaleQuota(mQ);
        setFemaleQuota(fQ);
        setAnyQuota(aQ);
        setGenderRuleMode(isFixed && (mQ > 0 || fQ > 0) ? "custom" : "any");
        setJoinMode(prefill.joinMode ?? (isFixed ? "approval_required" : "instant_if_eligible"));
        setNeedSplitFolio(Boolean(prefill.needSplitFolio));
        if (prefill.socialVibe) setSocialVibe(prefill.socialVibe);
        setWantedPerks(prefill.wantedPerks ?? []);
      } else {
        setServiceType(prefill.serviceType ?? "photo_video");
        setHelpDirection(prefill.helpDirection ?? "seeking");
        setSchoolScope(prefill.schoolScope ?? "all");
        setCompensationNoteZh(prefill.compensationNoteZh ?? "互助免费 / 请喝咖啡答谢");
      }
      setTitleZh(prefill.titleZh ?? "");
      setNoteZh(prefill.noteZh ?? "");
    } else {
      setMode(defaultMode);
      setSquadTags(["conference", "dining"]);
      setCapacityMode("unlimited");
      setGenderRuleMode("any");
      setMaxMembers(4);
      setMaleQuota(0);
      setFemaleQuota(0);
      setAnyQuota(4);
      setJoinMode("instant_if_eligible");
      setNeedSplitFolio(false);
      setWantedPerks([]);
      setSchoolScope("all");
      setTitleZh("");
      setNoteZh("");
    }
  }, [open, defaultMode, prefill, defaultCheckin, defaultCheckout, defaultPaperId, defaultPaperTitle, profile]);

  const applyGenderPreset = (nextMax: number, preset: "any" | "female_only" | "male_only") => {
    if (preset === "female_only") {
      setGenderRuleMode("custom");
      setMaleQuota(0);
      setFemaleQuota(nextMax);
      setAnyQuota(0);
    } else if (preset === "male_only") {
      setGenderRuleMode("custom");
      setMaleQuota(nextMax);
      setFemaleQuota(0);
      setAnyQuota(0);
    } else {
      setGenderRuleMode("any");
      setMaleQuota(0);
      setFemaleQuota(0);
      setAnyQuota(nextMax);
    }
  };

  const handleMaxMembersChange = (nextMax: number) => {
    const clamped = Math.min(100, Math.max(2, nextMax));
    setMaxMembers(clamped);
    if (genderRuleMode === "any") {
      setMaleQuota(0);
      setFemaleQuota(0);
      setAnyQuota(clamped);
    } else if (maleQuota > 0 && femaleQuota === 0 && anyQuota === 0) {
      setMaleQuota(clamped);
    } else if (femaleQuota > 0 && maleQuota === 0 && anyQuota === 0) {
      setFemaleQuota(clamped);
    } else {
      const rest = Math.max(0, clamped - maleQuota - femaleQuota);
      setAnyQuota(rest);
    }
  };

  const toggleSquadTag = (tagId: string) => {
    const next = squadTags.includes(tagId)
      ? squadTags.filter((x) => x !== tagId)
      : [...squadTags, tagId];
    if (next.length === 0) return;
    setSquadTags(next);
    if (next.includes("roommate") && !squadTags.includes("roommate")) {
      setNeedSplitFolio(true);
    }
  };

  const effectiveMaxMembers = capacityMode === "unlimited" ? 0 : maxMembers;
  const effectiveMaleQuota = capacityMode === "unlimited" ? 0 : genderRuleMode === "any" ? 0 : maleQuota;
  const effectiveFemaleQuota = capacityMode === "unlimited" ? 0 : genderRuleMode === "any" ? 0 : femaleQuota;
  const effectiveAnyQuota = capacityMode === "unlimited" ? 0 : genderRuleMode === "any" ? maxMembers : anyQuota;

  const quotaSum = effectiveMaleQuota + effectiveFemaleQuota + effectiveAnyQuota;
  const quotaMismatch = mode === "squad" && capacityMode === "fixed" && quotaSum !== effectiveMaxMembers;
  const hasRoommateMixedWarning =
    mode === "squad" &&
    squadTags.includes("roommate") &&
    (capacityMode === "unlimited" ||
      (effectiveMaleQuota > 0 && effectiveFemaleQuota > 0) ||
      effectiveAnyQuota > 0);

  const selectedServiceMeta = SERVICE_CATALOG.find((s) => s.id === serviceType)!;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (mode === "squad") {
      if (capacityMode === "fixed") {
        if (quotaMismatch) {
          setErrorMsg(
            `男位(${effectiveMaleQuota}) + 女位(${effectiveFemaleQuota}) + 不限(${effectiveAnyQuota}) 须等于总人数(${effectiveMaxMembers})`
          );
          return;
        }
        if (gender === "U" && effectiveAnyQuota === 0) {
          setErrorMsg("当前仅设限定性别席位，请先选择您本人的性别（男/女），或改选「男女不限」");
          return;
        }
      }
    } else {
      if (serviceType === "payment_help" && helpDirection === "offering") {
        if (!attendingConfirmed) {
          setErrorMsg("发起「帮代付」须勾选确认本人已录用并将参加本届会议");
          return;
        }
        if (
          !viewerPaperVerified &&
          (paperTitle.trim().length < 10 || (paperId.trim().length < 2 && openreviewUrl.trim().length < 8))
        ) {
          setErrorMsg("发起「帮代付」须先完成本届论文录用认证：请填写完整论文标题（≥10字）并附 Paper ID 或 OpenReview / arXiv / DOI 链接");
          return;
        }
      }
      if (selectedServiceMeta.requiresRiskAck && !riskAck) {
        setErrorMsg("请先勾选下方合规与私下担保交易安全须知确认");
        return;
      }
    }

    if (noteZh.trim().length < 6) {
      setErrorMsg("请填写至少 6 个字的具体说明（日期、偏好或互助细节）");
      return;
    }

    setSubmitting(true);
    try {
      const payload =
        mode === "squad"
          ? {
              conferenceId,
              postType: "squad" as const,
              titleZh: titleZh.trim() || `${conferenceShortName} 搭子组`,
              noteZh: noteZh.trim(),
              contactWechat: contactWechat.trim(),
              checkin,
              checkout,
              gender,
              needSplitFolio: squadTags.includes("roommate") ? needSplitFolio : false,
              squadTags,
              maxMembers: effectiveMaxMembers,
              maleQuota: effectiveMaleQuota,
              femaleQuota: effectiveFemaleQuota,
              anyQuota: effectiveAnyQuota,
              joinMode,
              wantedPerks,
              socialVibe,
              departCityCode,
            }
          : {
              conferenceId,
              postType: serviceType,
              helpDirection,
              titleZh: titleZh.trim() || `${selectedServiceMeta.shortZh}（${helpDirection === "seeking" ? "求助" : "可帮"}）`,
              noteZh: noteZh.trim(),
              contactWechat: contactWechat.trim(),
              checkin,
              checkout,
              gender,
              compensationNoteZh:
                serviceType === "payment_help"
                  ? "按原币实付，建议私下走闲鱼等第三方担保渠道结算"
                  : compensationNoteZh.trim(),
              schoolScope: serviceType === "payment_help" ? schoolScope : "all",
              riskAck,
              ...(serviceType === "payment_help" && helpDirection === "offering"
                ? {
                    attendingConfirmed,
                    paperTitle: paperTitle.trim(),
                    paperId: paperId.trim(),
                    openreviewUrl: openreviewUrl.trim(),
                  }
                : {}),
              maxMembers: 2,
              maleQuota: 0,
              femaleQuota: 0,
              anyQuota: 2,
              joinMode: "approval_required",
              departCityCode,
            };

      const res = await fetch("/api/mates", {
        method: "POST",
        credentials: "include",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setErrorMsg(json?.error?.message || "发布失败，请检查填写信息");
        return;
      }
      onCreated(json.item as MatePostDto);
      showToast(mode === "squad" ? "搭子小队已发布并自动创建站内群聊" : "会场互助服务已发布");
      setTitleZh("");
      setNoteZh("");
      onClose();
    } catch {
      setErrorMsg("网络异常，请稍后重试");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AdaptiveModal
      open={open}
      onClose={onClose}
      title={mode === "squad" ? `发起 ${conferenceShortName} 搭子组` : `发布 ${conferenceShortName} 会场互助服务`}
      subtitle="微信号改为完全选填；队友入组后可直接进入站内实时群聊沟通，按需再主动共享联系方式。"
      maxWidth={660}
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        {/* Mode Switch */}
        <div className="grid grid-cols-2 gap-2 rounded-xl bg-subtle p-1">
          <button
            type="button"
            onClick={() => setMode("squad")}
            className={cn(
              "inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg text-[13px] font-semibold transition-all",
              mode === "squad" ? "bg-surface text-brand shadow-xs" : "text-ink-2"
            )}
          >
            <Users className="h-4 w-4" />
            <span>发起搭子组（可不限人数）</span>
          </button>
          <button
            type="button"
            onClick={() => setMode("service")}
            className={cn(
              "inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg text-[13px] font-semibold transition-all",
              mode === "service" ? "bg-surface text-brand shadow-xs" : "text-ink-2"
            )}
          >
            <Wrench className="h-4 w-4" />
            <span>会场互助服务（7 类）</span>
          </button>
        </div>

        {errorMsg ? (
          <div className="rounded-xl border border-err-border bg-err-bg px-3.5 py-2.5 text-[13px] font-medium text-err-ink">
            {errorMsg}
          </div>
        ) : null}

        {mode === "squad" ? (
          <>
            {/* Multi-Select Squad Tags */}
            <div>
              <div className="mb-1.5 text-[12.5px] font-semibold text-ink">搭子类型（可多选组合）</div>
              <div className="flex flex-wrap gap-1.5">
                {SQUAD_TAG_CATALOG.map((t) => {
                  const active = squadTags.includes(t.id);
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => toggleSquadTag(t.id)}
                      className={cn(
                        "inline-flex min-h-[36px] items-center gap-1 rounded-full border px-3 text-[12.5px] font-semibold transition-colors",
                        active
                          ? "border-brand bg-brand text-white"
                          : "border-line bg-surface text-ink-2 hover:border-line-strong"
                      )}
                    >
                      {active ? <Check className="h-3.5 w-3.5" /> : null}
                      <span>{t.labelZh}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Flexible Capacity: Default Unlimited & Any Gender, Optional Fixed Size & Gender Quotas */}
            <div className="flex flex-col gap-3 rounded-2xl border border-line bg-subtle/40 p-4">
              <div>
                <div className="mb-1.5 text-[12px] font-semibold text-ink">人数与性别规则</div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => {
                      setCapacityMode("unlimited");
                      setGenderRuleMode("any");
                    }}
                    className={cn(
                      "rounded-xl border px-3 py-2.5 text-left transition-colors",
                      capacityMode === "unlimited"
                        ? "border-ok bg-ok-bg/70 text-ok"
                        : "border-line bg-surface text-ink-2 hover:bg-subtle"
                    )}
                  >
                    <div className="text-[12.5px] font-bold">不限人数 · 男女不限（推荐）</div>
                    <div className="mt-0.5 text-[11px] opacity-85">
                      不设人数上限、不限性别，适合听会、聚餐、逛城、拼机大群
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCapacityMode("fixed");
                      if (maxMembers < 2) setMaxMembers(4);
                    }}
                    className={cn(
                      "rounded-xl border px-3 py-2.5 text-left transition-colors",
                      capacityMode === "fixed"
                        ? "border-brand bg-brand-soft text-brand"
                        : "border-line bg-surface text-ink-2 hover:bg-subtle"
                    )}
                  >
                    <div className="text-[12.5px] font-bold">自定义人数（2–100 人）</div>
                    <div className="mt-0.5 text-[11px] opacity-85">
                      适合 2 人拼房、4 人拼车或按需指定男女席位的小团
                    </div>
                  </button>
                </div>
              </div>

              {capacityMode === "fixed" ? (
                <>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <div className="mb-1 flex items-center justify-between text-[12px] font-semibold text-ink">
                        <span>总人数上限（含自己）</span>
                        <span className="num text-brand">{maxMembers} 人</span>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {[2, 3, 4, 6, 8, 12].map((n) => (
                          <button
                            key={n}
                            type="button"
                            onClick={() => handleMaxMembersChange(n)}
                            className={cn(
                              "num min-h-[36px] min-w-[38px] flex-1 rounded-lg border text-[12.5px] font-bold",
                              maxMembers === n
                                ? "border-brand bg-brand text-white"
                                : "border-line bg-surface text-ink-2"
                            )}
                          >
                            {n}
                          </button>
                        ))}
                        <input
                          type="number"
                          min={2}
                          max={100}
                          value={maxMembers}
                          onChange={(e) => {
                            const v = Number(e.target.value);
                            if (Number.isFinite(v) && v >= 2 && v <= 100) {
                              handleMaxMembersChange(Math.trunc(v));
                            }
                          }}
                          aria-label="自定义总人数（2-100人）"
                          className="num h-9 w-16 rounded-lg border border-line-strong bg-surface px-2 text-center text-[12.5px] font-bold text-ink outline-none focus:border-brand"
                        />
                      </div>
                    </div>

                    <div>
                      <div className="mb-1 text-[12px] font-semibold text-ink">性别要求</div>
                      <div className="grid grid-cols-3 gap-1.5">
                        <button
                          type="button"
                          onClick={() => applyGenderPreset(maxMembers, "any")}
                          className={cn(
                            "min-h-[36px] rounded-lg border px-2 text-[12px] font-semibold",
                            genderRuleMode === "any"
                              ? "border-ok bg-ok-bg text-ok"
                              : "border-line bg-surface text-ink-2"
                          )}
                        >
                          男女不限
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setGender("F");
                            applyGenderPreset(maxMembers, "female_only");
                          }}
                          className={cn(
                            "min-h-[36px] rounded-lg border px-2 text-[12px] font-semibold",
                            genderRuleMode === "custom" && femaleQuota === maxMembers
                              ? "border-brand bg-brand-soft text-brand"
                              : "border-line bg-surface text-ink-2"
                          )}
                        >
                          仅限女生
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setGender("M");
                            applyGenderPreset(maxMembers, "male_only");
                          }}
                          className={cn(
                            "min-h-[36px] rounded-lg border px-2 text-[12px] font-semibold",
                            genderRuleMode === "custom" && maleQuota === maxMembers
                              ? "border-brand bg-brand-soft text-brand"
                              : "border-line bg-surface text-ink-2"
                          )}
                        >
                          仅限男生
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => setGenderRuleMode((v) => (v === "custom" ? "any" : "custom"))}
                        className="mt-1.5 text-[11.5px] font-medium text-brand hover:underline"
                      >
                        {genderRuleMode === "custom" ? "切回「男女不限」" : "需要精确分配男/女/不限席位？点击展开"}
                      </button>
                    </div>
                  </div>

                  {genderRuleMode === "custom" ? (
                    <div className="flex flex-col gap-2.5 rounded-xl border border-line bg-surface/80 p-3">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[12px]">
                        <span className="font-semibold text-ink">
                          发起人性别 & 席位细配（合计须等于 {maxMembers}）
                        </span>
                        <span className={cn("num font-bold", quotaMismatch ? "text-err-ink" : "text-ok")}>
                          当前合计 {quotaSum}/{maxMembers}
                        </span>
                      </div>
                      <div className="grid grid-cols-3 gap-1.5">
                        {(
                          [
                            { id: "M", label: "本人：男" },
                            { id: "F", label: "本人：女" },
                            { id: "U", label: "本人：保密" },
                          ] as const
                        ).map((g) => (
                          <button
                            key={g.id}
                            type="button"
                            onClick={() => setGender(g.id)}
                            className={cn(
                              "min-h-[34px] rounded-lg border text-[12px] font-semibold",
                              gender === g.id
                                ? "border-brand bg-brand-soft text-brand"
                                : "border-line bg-surface text-ink-2"
                            )}
                          >
                            {g.label}
                          </button>
                        ))}
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        {[
                          { label: "男位", value: maleQuota, setter: setMaleQuota },
                          { label: "女位", value: femaleQuota, setter: setFemaleQuota },
                          { label: "不限位", value: anyQuota, setter: setAnyQuota },
                        ].map((item) => (
                          <div
                            key={item.label}
                            className="flex items-center justify-between rounded-xl border border-line bg-surface px-2.5 py-2"
                          >
                            <span className="text-[12px] font-medium text-ink-2">{item.label}</span>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => item.setter(Math.max(0, item.value - 1))}
                                className="flex h-7 w-7 items-center justify-center rounded-md border border-line bg-subtle text-[14px] font-bold text-ink"
                              >
                                -
                              </button>
                              <span className="num w-5 text-center text-[13px] font-bold text-ink">{item.value}</span>
                              <button
                                type="button"
                                onClick={() => item.setter(Math.min(maxMembers, item.value + 1))}
                                className="flex h-7 w-7 items-center justify-center rounded-md border border-line bg-subtle text-[14px] font-bold text-ink"
                              >
                                +
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : null}
                </>
              ) : null}

              {hasRoommateMixedWarning ? (
                <div className="flex items-start gap-2 rounded-xl border border-warn-border bg-warn-bg px-3 py-2 text-[12px] text-warn-ink">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>
                    提示：当前已选「拼房」且开放男女不限/多人入群——适合找同酒店大群再分组；同住一间房请遵循同性拼房原则，也可在上方切换「自定义人数（2 人）+ 仅限同性」。
                  </span>
                </div>
              ) : null}

              {/* Join Mode + Vibe */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <div className="mb-1 text-[12px] font-semibold text-ink">入组方式</div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      onClick={() => setJoinMode("approval_required")}
                      className={cn(
                        "min-h-[38px] rounded-lg border px-2 text-[12px] font-semibold",
                        joinMode === "approval_required"
                          ? "border-brand bg-brand-soft text-brand"
                          : "border-line bg-surface text-ink-2"
                      )}
                    >
                      需队长审批
                    </button>
                    <button
                      type="button"
                      onClick={() => setJoinMode("instant_if_eligible")}
                      className={cn(
                        "min-h-[38px] rounded-lg border px-2 text-[12px] font-semibold",
                        joinMode === "instant_if_eligible"
                          ? "border-ok bg-ok-bg text-ok"
                          : "border-line bg-surface text-ink-2"
                      )}
                    >
                      校邮+名额直进
                    </button>
                  </div>
                </div>
                <div>
                  <div className="mb-1 text-[12px] font-semibold text-ink">小队氛围</div>
                  <div className="grid grid-cols-3 gap-1">
                    {SOCIAL_VIBE_OPTIONS.map((v) => (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => setSocialVibe(v.id)}
                        className={cn(
                          "min-h-[38px] rounded-lg border text-[11.5px] font-semibold",
                          socialVibe === v.id
                            ? "border-brand bg-brand-soft text-brand"
                            : "border-line bg-surface text-ink-2"
                        )}
                      >
                        {v.shortZh}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {squadTags.includes("roommate") ? (
                <label className="flex cursor-pointer items-center gap-2 text-[12.5px] text-ink-2">
                  <input
                    type="checkbox"
                    checked={needSplitFolio}
                    onChange={(e) => setNeedSplitFolio(e.target.checked)}
                  />
                  <span>需要酒店开具双人独立分拆水单（Split Folio，高校报销必备）</span>
                </label>
              ) : null}
            </div>

            {/* Wanted Perks */}
            <div>
              <div className="mb-1.5 text-[12px] font-semibold text-ink">希望队友具备的优势（选填，助力精准推荐）</div>
              <div className="flex flex-wrap gap-1.5">
                {PERK_CATALOG.slice(0, 12).map((p) => {
                  const active = wantedPerks.includes(p.id);
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() =>
                        setWantedPerks(
                          active ? wantedPerks.filter((x) => x !== p.id) : [...wantedPerks, p.id].slice(0, 6)
                        )
                      }
                      className={cn(
                        "rounded-full border px-2.5 py-1 text-[11.5px] font-medium",
                        active
                          ? "border-brand bg-brand-soft text-brand"
                          : "border-line bg-surface text-ink-2"
                      )}
                    >
                      {p.labelZh}
                    </button>
                  );
                })}
              </div>
            </div>
          </>
        ) : (
          /* 7-Category Mutual-Aid Services (ZERO cash_swap) */
          <div className="flex flex-col gap-3 rounded-2xl border border-line bg-subtle/40 p-4">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setHelpDirection("seeking")}
                className={cn(
                  "min-h-[40px] rounded-xl border text-[13px] font-semibold",
                  helpDirection === "seeking"
                    ? "border-brand bg-brand text-white"
                    : "border-line bg-surface text-ink-2"
                )}
              >
                我需要帮忙（求助）
              </button>
              <button
                type="button"
                onClick={() => setHelpDirection("offering")}
                className={cn(
                  "min-h-[40px] rounded-xl border text-[13px] font-semibold",
                  helpDirection === "offering"
                    ? "border-ok bg-ok text-white"
                    : "border-line bg-surface text-ink-2"
                )}
              >
                我可以提供帮助
              </button>
            </div>

            <div>
              <div className="mb-1.5 text-[12px] font-semibold text-ink">选择会场服务类别（7 大合规类，不设换汇）</div>
              <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                {SERVICE_CATALOG.map((svc) => (
                  <button
                    key={svc.id}
                    type="button"
                    onClick={() => {
                      setServiceType(svc.id);
                      setRiskAck(false);
                    }}
                    className={cn(
                      "flex flex-col items-start rounded-xl border p-2.5 text-left transition-colors",
                      serviceType === svc.id
                        ? "border-brand bg-brand-soft"
                        : "border-line bg-surface hover:bg-subtle"
                    )}
                  >
                    <span className="text-[12.5px] font-bold text-ink">{svc.labelZh}</span>
                    <span className="mt-0.5 text-[11px] leading-snug text-ink-3">{svc.descriptionZh}</span>
                  </button>
                ))}
              </div>
            </div>

            {serviceType === "payment_help" ? (
              <div className="flex flex-col gap-3">
                {/* Cross-School vs Same-School Optional Scope */}
                <div>
                  <div className="mb-1.5 text-[12px] font-semibold text-ink">可见院校范围（支持跨校 / 异校互助）</div>
                  <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => setSchoolScope("all")}
                      className={cn(
                        "rounded-xl border px-3 py-2 text-left transition-colors",
                        schoolScope === "all"
                          ? "border-brand bg-brand-soft text-brand"
                          : "border-line bg-surface text-ink-2 hover:bg-subtle"
                      )}
                    >
                      <div className="text-[12.5px] font-bold">跨校 + 同校（推荐）</div>
                      <div className="mt-0.5 text-[11px] opacity-85">所有高校校邮认证学者可见，本校人少也能快速对接</div>
                    </button>
                    <button
                      type="button"
                      onClick={() => setSchoolScope("same_school")}
                      className={cn(
                        "rounded-xl border px-3 py-2 text-left transition-colors",
                        schoolScope === "same_school"
                          ? "border-brand bg-brand-soft text-brand"
                          : "border-line bg-surface text-ink-2 hover:bg-subtle"
                      )}
                    >
                      <div className="text-[12.5px] font-bold">仅限同校校友可见</div>
                      <div className="mt-0.5 text-[11px] opacity-85">仅与您同校邮箱后缀的认证校友可见与申请</div>
                    </button>
                  </div>
                </div>

                {/* Private Escrow Guidance */}
                <div className="flex items-start gap-2 rounded-xl border border-brand-border bg-brand-soft px-3 py-2.5 text-[12px] leading-relaxed text-brand">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>
                    <strong>私下担保交易提示：</strong>
                    平台仅提供实名学者对接、不经手任何资金；建议对接后双方通过<strong>闲鱼等第三方担保渠道</strong>私下完成结算，核验官方注册成功凭证（Paid Invoice）后再确认收货。本类固定开启「仅队长审批」且 2 人独立举报自动折叠。
                  </span>
                </div>

                {/* Mandatory Accepted Attendee Verification Gate when Offering Payment Help */}
                {helpDirection === "offering" ? (
                  <div className="flex flex-col gap-2.5 rounded-xl border border-ok-border bg-ok-bg/50 p-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 text-[12.5px] font-bold text-ink">
                        <FileCheck2 className="h-4 w-4 text-ok" />
                        <span>帮代付前置认证：本届参会且论文录用核验（必填）</span>
                      </div>
                      {viewerPaperVerified ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-ok-bg px-2 py-0.5 text-[11px] font-semibold text-ok">
                          <CheckCircle2 className="h-3 w-3" />
                          <span>已核验本届录用</span>
                        </span>
                      ) : (
                        <Link
                          href="/verify"
                          onClick={onClose}
                          className="text-[11.5px] font-semibold text-brand no-underline hover:underline"
                        >
                          或去论文核验页认证 →
                        </Link>
                      )}
                    </div>

                    {!viewerPaperVerified ? (
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <div className="sm:col-span-2">
                          <label className="mb-1 block text-[11.5px] font-semibold text-ink-2">
                            本届录用论文完整标题（必填，≥10字）
                          </label>
                          <input
                            value={paperTitle}
                            onChange={(e) => setPaperTitle(e.target.value)}
                            maxLength={160}
                            placeholder={`例如：${conferenceShortName} Accepted Paper Full Title`}
                            className="h-9 w-full rounded-lg border border-line-strong bg-surface px-3 text-[12.5px] text-ink outline-none focus:border-brand"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-[11.5px] font-semibold text-ink-2">
                            Paper ID / 录用编号（与右侧二选一）
                          </label>
                          <input
                            value={paperId}
                            onChange={(e) => setPaperId(e.target.value)}
                            maxLength={80}
                            placeholder="例如：AAAI-27 #1234"
                            className="h-9 w-full rounded-lg border border-line-strong bg-surface px-3 text-[12.5px] text-ink outline-none focus:border-brand"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-[11.5px] font-semibold text-ink-2">
                            OpenReview / arXiv / DOI 链接
                          </label>
                          <input
                            value={openreviewUrl}
                            onChange={(e) => setOpenreviewUrl(e.target.value)}
                            maxLength={300}
                            placeholder="https://openreview.net/forum?id=..."
                            className="h-9 w-full rounded-lg border border-line-strong bg-surface px-3 text-[12.5px] text-ink outline-none focus:border-brand"
                          />
                        </div>
                      </div>
                    ) : null}

                    <label className="flex cursor-pointer items-start gap-2 text-[12px] font-medium text-ink">
                      <input
                        type="checkbox"
                        checked={attendingConfirmed}
                        onChange={(e) => setAttendingConfirmed(e.target.checked)}
                        className="mt-0.5"
                      />
                      <span>
                        我确认本人为 <strong>{conferenceShortName}</strong> 已录用作者并计划参会（仅限参会录用学者发起帮代付，防止校外中介冒充）。
                      </span>
                    </label>
                  </div>
                ) : null}
              </div>
            ) : null}

            {selectedServiceMeta.requiresRiskAck ? (
              <label className="flex cursor-pointer items-start gap-2 rounded-xl border border-warn-border bg-warn-bg p-3 text-[12px] font-medium text-warn-ink">
                <input
                  type="checkbox"
                  checked={riskAck}
                  onChange={(e) => setRiskAck(e.target.checked)}
                  className="mt-0.5"
                />
                <span>{selectedServiceMeta.riskAckLabelZh}</span>
              </label>
            ) : null}

            {serviceType !== "payment_help" ? (
              <div>
                <label className="mb-1 block text-[12px] font-semibold text-ink">互助答谢方式</label>
                <input
                  value={compensationNoteZh}
                  onChange={(e) => setCompensationNoteZh(e.target.value)}
                  maxLength={100}
                  className="h-10 w-full rounded-xl border border-line-strong bg-surface px-3 text-[13px] text-ink outline-none focus:border-brand"
                />
              </div>
            ) : null}
          </div>
        )}

        {/* Shared Fields */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="mb-1 block text-[12px] font-semibold text-ink">标题（选填）</label>
            <input
              value={titleZh}
              onChange={(e) => setTitleZh(e.target.value)}
              maxLength={100}
              placeholder={
                mode === "squad"
                  ? `例如：${conferenceShortName} 拼房+周末逛城 4 人小队，可带微单互拍`
                  : `例如：${selectedServiceMeta.shortZh} · 会场东门交接`
              }
              className="h-10 w-full rounded-xl border border-line-strong bg-surface px-3 text-[13px] text-ink outline-none focus:border-brand"
            />
          </div>
          <div>
            <label className="mb-1 block text-[12px] font-semibold text-ink">到达/开始日期</label>
            <input
              type="date"
              value={checkin}
              onChange={(e) => setCheckin(e.target.value)}
              className="num h-10 w-full rounded-xl border border-line-strong bg-surface px-3 text-[13px] text-ink outline-none focus:border-brand"
            />
          </div>
          <div>
            <label className="mb-1 block text-[12px] font-semibold text-ink">离开/截止日期</label>
            <input
              type="date"
              value={checkout}
              onChange={(e) => setCheckout(e.target.value)}
              className="num h-10 w-full rounded-xl border border-line-strong bg-surface px-3 text-[13px] text-ink outline-none focus:border-brand"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-[12px] font-semibold text-ink">具体需求与行程说明（必填，≥6字）</label>
          <textarea
            value={noteZh}
            onChange={(e) => setNoteZh(e.target.value)}
            rows={3}
            maxLength={260}
            required
            placeholder="例如：已订会场附近可免费取消双床房，希望找作息规律的同学分摊住宿；会后打算顺路逛两天市区与吃当地美食。"
            className="w-full rounded-xl border border-line-strong bg-surface p-3 text-[13px] leading-relaxed text-ink outline-none focus:border-brand"
          />
        </div>

        <div>
          <label className="mb-1 block text-[12px] font-semibold text-ink">
            备用微信号（选填 — 推荐留空，入组后在站内群聊按需主动发送加密卡片）
          </label>
          <input
            value={contactWechat}
            onChange={(e) => setContactWechat(e.target.value)}
            maxLength={64}
            placeholder="可不填；若填写也绝不在广场公开展示"
            className="h-10 w-full rounded-xl border border-line-strong bg-surface px-3 text-[13px] text-ink outline-none focus:border-brand"
          />
        </div>

        <div className="flex justify-end gap-2 border-t border-line pt-3">
          <Button type="button" variant="secondary" onClick={onClose} className="min-h-[44px]">
            取消
          </Button>
          <Button type="submit" disabled={submitting} className="min-h-[44px] px-5">
            {submitting ? "发布中…" : mode === "squad" ? "创建小队并开群" : "发布互助服务"}
          </Button>
        </div>
      </form>
    </AdaptiveModal>
  );
}
