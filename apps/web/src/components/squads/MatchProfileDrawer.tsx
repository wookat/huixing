"use client";

import React, { useEffect, useState } from "react";
import { Bell, Check, Lock, Plus, Sparkles, X } from "lucide-react";
import {
  PERK_CATALOG,
  SOCIAL_VIBE_OPTIONS,
  SQUAD_TAG_CATALOG,
  type SocialVibe,
} from "@anchorpass/domain";
import type { MatchProfileDto } from "@anchorpass/server/types";
import { AdaptiveModal } from "@/components/AdaptiveModal";
import { Button } from "@/components/ui/button";
import { AppleSwitch } from "@/components/ui/switch";
import { cn } from "@/lib/cn";

const TRACK_OPTIONS = [
  { id: "llm", label: "大模型与推理" },
  { id: "cv", label: "视觉与多模态" },
  { id: "robotics", label: "具身与机器人" },
  { id: "safety", label: "安全与智能体" },
  { id: "datamining", label: "图学习与挖掘" },
];

const PERK_GROUPS = [
  { id: "language", label: "语言力" },
  { id: "skill_gear", label: "技能与装备" },
  { id: "local_exp", label: "当地经验" },
  { id: "vibe_bonus", label: "氛围与福利" },
] as const;

interface MatchProfileDrawerProps {
  open: boolean;
  onClose: () => void;
  conferenceId: string;
  conferenceShortName: string;
  profile: MatchProfileDto | null;
  onSaved: (next: MatchProfileDto) => void;
  showToast: (msg: string) => void;
}

export function MatchProfileDrawer({
  open,
  onClose,
  conferenceId,
  conferenceShortName,
  profile,
  onSaved,
  showToast,
}: MatchProfileDrawerProps) {
  const [gender, setGender] = useState<"M" | "F" | "U">("U");
  const [socialVibe, setSocialVibe] = useState<SocialVibe>("ambivert");
  const [tracks, setTracks] = useState<string[]>([]);
  const [perks, setPerks] = useState<string[]>([]);
  const [customPerks, setCustomPerks] = useState<string[]>([]);
  const [customInput, setCustomInput] = useState("");
  const [languagesText, setLanguagesText] = useState("");
  const [bioZh, setBioZh] = useState("");
  const [wechatPlain, setWechatPlain] = useState("");

  const [radarEnabled, setRadarEnabled] = useState(false);
  const [radarWantedTypes, setRadarWantedTypes] = useState<string[]>([]);
  const [radarWantedPerks, setRadarWantedPerks] = useState<string[]>([]);
  const [notifyEmail, setNotifyEmail] = useState("");
  const [radarCode, setRadarCode] = useState("");
  const [radarCodeSent, setRadarCodeSent] = useState(false);

  const [saving, setSaving] = useState(false);
  const [sendingCode, setSendingCode] = useState(false);
  const [verifyingCode, setVerifyingCode] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !profile) return;
    setGender(profile.gender);
    setSocialVibe(profile.socialVibe);
    setTracks(profile.tracks);
    setPerks(profile.perks);
    setCustomPerks(profile.customPerks);
    setLanguagesText(profile.languages.join("、"));
    setBioZh(profile.bioZh);
    setRadarEnabled(profile.radarEnabled);
    setRadarWantedTypes(profile.radarWantedTypes);
    setRadarWantedPerks(profile.radarWantedPerks);
    setWechatPlain("");
    setErrorMsg(null);
  }, [open, profile]);

  const toggleItem = (list: string[], setList: (v: string[]) => void, id: string) => {
    setList(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  };

  const addCustomPerk = () => {
    const clean = customInput.trim();
    if (!clean) return;
    if (customPerks.length >= 3) {
      setErrorMsg("最多添加 3 个自定义优势标签");
      return;
    }
    if (clean.length > 16) {
      setErrorMsg("单个自定义标签请控制在 16 字以内");
      return;
    }
    if (!customPerks.includes(clean)) {
      setCustomPerks([...customPerks, clean]);
    }
    setCustomInput("");
    setErrorMsg(null);
  };

  const handleSave = async () => {
    setSaving(true);
    setErrorMsg(null);
    try {
      const languages = languagesText
        .split(/[,，、/\s]+/)
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 6);

      const radarConferenceIds = radarEnabled
        ? Array.from(new Set([...(profile?.radarConferenceIds ?? []), conferenceId]))
        : profile?.radarConferenceIds ?? [];

      const res = await fetch("/api/profile/match", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          gender,
          socialVibe,
          tracks,
          perks,
          customPerks,
          languages,
          bioZh,
          ...(wechatPlain.trim() ? { wechatPlain: wechatPlain.trim() } : {}),
          radarEnabled,
          radarConferenceIds,
          radarWantedTypes,
          radarWantedPerks,
          ...(notifyEmail.trim() ? { notifyEmail: notifyEmail.trim() } : {}),
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setErrorMsg(json?.error?.message || "保存失败，请检查填写内容");
        return;
      }
      onSaved(json.profile as MatchProfileDto);
      showToast("个人优势名片已更新，自动匹配推荐已实时刷新");
      onClose();
    } catch {
      setErrorMsg("网络异常，请稍后重试");
    } finally {
      setSaving(false);
    }
  };

  const handleSendRadarOtp = async () => {
    if (!notifyEmail.trim()) {
      setErrorMsg("请先填写接收提醒的邮箱");
      return;
    }
    setSendingCode(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/profile/radar/send-code", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: notifyEmail.trim() }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setErrorMsg(json?.error?.message || "验证码发送失败");
        return;
      }
      setRadarCodeSent(true);
      showToast("6 位雷达验证码已发出，请查收邮箱");
    } catch {
      setErrorMsg("发送失败，请稍后重试");
    } finally {
      setSendingCode(false);
    }
  };

  const handleVerifyRadarOtp = async () => {
    setVerifyingCode(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/profile/radar/verify-code", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: notifyEmail.trim(), code: radarCode.trim() }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setErrorMsg(json?.error?.message || "验证码核验失败");
        return;
      }
      onSaved(json.profile as MatchProfileDto);
      setRadarCode("");
      setRadarCodeSent(false);
      showToast("提醒邮箱核验成功，匹配雷达已就绪");
    } catch {
      setErrorMsg("核验失败，请稍后重试");
    } finally {
      setVerifyingCode(false);
    }
  };

  return (
    <AdaptiveModal
      open={open}
      onClose={onClose}
      title="我的优势名片与自动匹配雷达"
      subtitle="填一次即可在全部 967 届会议复用，用于透明推荐契合搭子，绝不展示黑盒匹配分。"
      maxWidth={680}
    >
      <div className="flex flex-col gap-5">
        {errorMsg ? (
          <div className="rounded-xl border border-err-border bg-err-bg px-3.5 py-2.5 text-[13px] font-medium text-err-ink">
            {errorMsg}
          </div>
        ) : null}

        {/* Gender & Social Vibe */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <div className="mb-1.5 text-[12.5px] font-semibold text-ink">本人性别（用于匹配男女席位配额）</div>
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
                  onClick={() => setGender(g.id)}
                  className={cn(
                    "min-h-[44px] rounded-xl border text-[13px] font-semibold transition-colors",
                    gender === g.id
                      ? "border-brand bg-brand-soft text-brand"
                      : "border-line bg-surface text-ink-2 hover:bg-subtle"
                  )}
                >
                  {g.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="mb-1.5 text-[12.5px] font-semibold text-ink">社交氛围（I人 / E人）</div>
            <div className="grid grid-cols-3 gap-1.5">
              {SOCIAL_VIBE_OPTIONS.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setSocialVibe(v.id)}
                  className={cn(
                    "min-h-[44px] rounded-xl border px-2 text-[12.5px] font-semibold transition-colors",
                    socialVibe === v.id
                      ? "border-brand bg-brand-soft text-brand"
                      : "border-line bg-surface text-ink-2 hover:bg-subtle"
                  )}
                >
                  {v.shortZh}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Research Tracks */}
        <div>
          <div className="mb-1.5 text-[12.5px] font-semibold text-ink">研究方向（多选，用于同方向听会/Poster 推荐）</div>
          <div className="flex flex-wrap gap-1.5">
            {TRACK_OPTIONS.map((t) => {
              const active = tracks.includes(t.id);
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => toggleItem(tracks, setTracks, t.id)}
                  className={cn(
                    "inline-flex min-h-[36px] items-center gap-1 rounded-full border px-3 text-[12.5px] font-medium transition-colors",
                    active
                      ? "border-brand bg-brand-soft text-brand"
                      : "border-line bg-surface text-ink-2 hover:bg-subtle"
                  )}
                >
                  {active ? <Check className="h-3.5 w-3.5" /> : null}
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 16 Structured Perks */}
        <div className="flex flex-col gap-3 rounded-2xl border border-line bg-subtle/40 p-4">
          <div className="flex items-center gap-1.5 text-[13px] font-bold text-ink">
            <Sparkles className="h-4 w-4 text-brand" />
            <span>我的优势标签（16 项内置，可多选）</span>
          </div>
          {PERK_GROUPS.map((grp) => (
            <div key={grp.id}>
              <div className="mb-1.5 text-[11.5px] font-semibold text-ink-3">{grp.label}</div>
              <div className="flex flex-wrap gap-1.5">
                {PERK_CATALOG.filter((p) => p.group === grp.id).map((p) => {
                  const active = perks.includes(p.id);
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => toggleItem(perks, setPerks, p.id)}
                      className={cn(
                        "inline-flex min-h-[34px] items-center gap-1 rounded-full border px-3 text-[12px] font-medium transition-colors",
                        active
                          ? "border-brand bg-brand text-white"
                          : "border-line bg-surface text-ink-2 hover:border-line-strong"
                      )}
                    >
                      {active ? <Check className="h-3 w-3" /> : null}
                      <span>{p.labelZh}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}

          {/* Custom Perks (<=3) */}
          <div className="border-t border-line pt-3">
            <div className="mb-1.5 text-[12px] font-semibold text-ink">
              自定义优势标签（最多 3 个，如：熟京都拉面、会法语点单）
            </div>
            <div className="flex flex-wrap gap-1.5 mb-2">
              {customPerks.map((cp) => (
                <span
                  key={cp}
                  className="inline-flex items-center gap-1 rounded-full bg-brand-soft px-2.5 py-1 text-[12px] font-medium text-brand"
                >
                  <span>{cp}</span>
                  <button
                    type="button"
                    aria-label={`删除 ${cp}`}
                    onClick={() => setCustomPerks(customPerks.filter((x) => x !== cp))}
                    className="rounded-full p-0.5 hover:bg-brand/15"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
            {customPerks.length < 3 ? (
              <div className="flex gap-2">
                <input
                  value={customInput}
                  onChange={(e) => setCustomInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addCustomPerk();
                    }
                  }}
                  maxLength={16}
                  placeholder="输入自定义优势（≤16字）"
                  className="h-10 flex-1 rounded-xl border border-line-strong bg-surface px-3 text-[13px] text-ink outline-none focus:border-brand"
                />
                <Button type="button" variant="secondary" size="sm" onClick={addCustomPerk} className="h-10">
                  <Plus className="h-4 w-4" />
                  <span>添加</span>
                </Button>
              </div>
            ) : null}
          </div>
        </div>

        {/* Languages, Bio & Optional Encrypted WeChat */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-[12px] font-semibold text-ink">掌握语言（选填）</label>
            <input
              value={languagesText}
              onChange={(e) => setLanguagesText(e.target.value)}
              placeholder="如：中文、英语、日语、法语"
              className="h-10 w-full rounded-xl border border-line-strong bg-surface px-3 text-[13px] text-ink outline-none focus:border-brand"
            />
          </div>
          <div>
            <label className="mb-1 flex items-center gap-1 text-[12px] font-semibold text-ink">
              <Lock className="h-3.5 w-3.5 text-ok" />
              <span>微信号加密备用（选填）</span>
            </label>
            <input
              value={wechatPlain}
              onChange={(e) => setWechatPlain(e.target.value)}
              placeholder={profile?.hasWechatSaved ? "已加密保存（留空保持不变）" : "选填，仅在你群内主动点共享时发给队友"}
              className="h-10 w-full rounded-xl border border-line-strong bg-surface px-3 text-[13px] text-ink outline-none focus:border-brand"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-[12px] font-semibold text-ink">一句话介绍（选填，≤140字）</label>
          <input
            value={bioZh}
            onChange={(e) => setBioZh(e.target.value)}
            maxLength={140}
            placeholder="例如：作息规律不打鼾，爱逛博物馆与探店，带 Sony A7C2 可帮拍 Poster 打卡照"
            className="h-10 w-full rounded-xl border border-line-strong bg-surface px-3 text-[13px] text-ink outline-none focus:border-brand"
          />
        </div>

        {/* Verified Match Radar */}
        <div className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-4">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[13.5px] font-bold text-ink">
                <Bell className="h-4 w-4 text-brand" />
                <span>开启 {conferenceShortName} 匹配雷达邮件提醒</span>
              </div>
              <p className="mt-0.5 text-[12px] text-ink-3">
                出现契合新搭子组时自动发信提醒（仅发至已验证邮箱，每日上限 3 封，支持一键退订）。
              </p>
            </div>
            <AppleSwitch checked={radarEnabled} onCheckedChange={setRadarEnabled} />
          </div>

          {radarEnabled ? (
            <div className="flex flex-col gap-3 border-t border-line pt-3">
              <div>
                <div className="mb-1.5 text-[12px] font-semibold text-ink">想找的搭子类型</div>
                <div className="flex flex-wrap gap-1.5">
                  {SQUAD_TAG_CATALOG.map((t) => {
                    const active = radarWantedTypes.includes(t.id);
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => toggleItem(radarWantedTypes, setRadarWantedTypes, t.id)}
                        className={cn(
                          "rounded-full border px-2.5 py-1 text-[12px] font-medium",
                          active
                            ? "border-brand bg-brand-soft text-brand"
                            : "border-line bg-subtle/50 text-ink-2"
                        )}
                      >
                        {t.shortZh}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="mb-1.5 text-[12px] font-semibold text-ink">偏好的队友优势</div>
                <div className="flex flex-wrap gap-1.5">
                  {PERK_CATALOG.slice(0, 10).map((p) => {
                    const active = radarWantedPerks.includes(p.id);
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => toggleItem(radarWantedPerks, setRadarWantedPerks, p.id)}
                        className={cn(
                          "rounded-full border px-2.5 py-1 text-[11.5px] font-medium",
                          active
                            ? "border-ok bg-ok-bg text-ok"
                            : "border-line bg-subtle/50 text-ink-2"
                        )}
                      >
                        {p.labelZh}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-col gap-2 rounded-xl bg-subtle/60 p-3">
                <div className="flex flex-wrap items-center gap-1.5 text-[12px] font-semibold text-ink">
                  <span>接收提醒邮箱（默认复用登录的高校邮箱，也可改绑其他常用邮箱）</span>
                  {profile?.notifyEmailVerified && profile?.notifyEmailHint ? (
                    <span className="rounded-full bg-ok-bg px-2 py-0.5 text-[11px] text-ok">
                      当前已核验 {profile.notifyEmailHint}
                    </span>
                  ) : null}
                </div>
                <div className="flex flex-wrap gap-2">
                  <input
                    type="email"
                    value={notifyEmail}
                    onChange={(e) => setNotifyEmail(e.target.value)}
                    placeholder="如需改用其他邮箱接收提醒，输入后验证（如 name@qq.com / gmail.com）"
                    className="h-9 min-w-[200px] flex-1 rounded-lg border border-line-strong bg-surface px-3 text-[12.5px] text-ink outline-none focus:border-brand"
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    disabled={sendingCode}
                    onClick={handleSendRadarOtp}
                    className="h-9"
                  >
                    {sendingCode ? "发送中…" : "发验证码"}
                  </Button>
                </div>
                {radarCodeSent ? (
                  <div className="flex gap-2">
                    <input
                      value={radarCode}
                      onChange={(e) => setRadarCode(e.target.value)}
                      maxLength={6}
                      placeholder="输入 6 位数字验证码"
                      className="num h-9 w-40 rounded-lg border border-line-strong bg-surface px-3 text-[13px] tracking-widest text-ink outline-none focus:border-brand"
                    />
                    <Button
                      type="button"
                      size="sm"
                      disabled={verifyingCode}
                      onClick={handleVerifyRadarOtp}
                      className="h-9"
                    >
                      {verifyingCode ? "核验中…" : "确认核验"}
                    </Button>
                  </div>
                ) : null}
              </div>
            </div>
          ) : null}
        </div>

        <div className="flex justify-end gap-2 border-t border-line pt-3">
          <Button type="button" variant="secondary" onClick={onClose} className="min-h-[44px]">
            取消
          </Button>
          <Button type="button" disabled={saving} onClick={handleSave} className="min-h-[44px] px-5">
            {saving ? "保存中…" : "保存优势名片"}
          </Button>
        </div>
      </div>
    </AdaptiveModal>
  );
}
