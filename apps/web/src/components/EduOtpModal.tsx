"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, Mail, ShieldCheck } from "lucide-react";
import { AdaptiveModal } from "@/components/AdaptiveModal";
import { ErrorShakeAlert, LoadingButton } from "@/components/MotionPrimitives";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api-client";
import { useTrip } from "@/lib/trip-store";

interface EduOtpModalProps {
  open: boolean;
  onClose: () => void;
  onVerified?: () => void;
  contextHintZh?: string;
}

export function EduOtpModal({
  open,
  onClose,
  onVerified,
  contextHintZh,
}: EduOtpModalProps) {
  const { auth, refreshAuth, refreshMates, selectUniversity, showToast } = useTrip();

  const [step, setStep] = useState<"email" | "code">("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [sending, setSending] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [matchedSchoolZh, setMatchedSchoolZh] = useState("");
  const [devHintCode, setDevHintCode] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [shakeKey, setShakeKey] = useState(0);

  useEffect(() => {
    if (!open) {
      setErrorMsg("");
      setDevHintCode(null);
      return;
    }
    if (auth.eduVerified) {
      onClose();
    }
  }, [auth.eduVerified, onClose, open]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = window.setTimeout(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => window.clearTimeout(t);
  }, [cooldown]);

  const handleSendCode = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const cleaned = email.trim().toLowerCase();
    if (!cleaned || !cleaned.includes("@")) {
      setErrorMsg("请输入你的高校或科研院所官方邮箱（如 name@tsinghua.edu.cn / @hku.hk / @cas.cn）");
      setShakeKey((k) => k + 1);
      return;
    }
    setSending(true);
    setErrorMsg("");
    try {
      const res = await api.auth.edu["send-code"].$post({
        json: { email: cleaned },
      });
      const json = (await res.json()) as {
        ok?: boolean;
        data?: { schoolShortZh?: string; devHintCode?: string };
        error?: { message?: string };
      };
      if (!res.ok || !json.ok) {
        setErrorMsg(json.error?.message || "验证码发送失败，请核对是否为高校/院所邮箱");
        setShakeKey((k) => k + 1);
        return;
      }
      setMatchedSchoolZh(json.data?.schoolShortZh || "");
      setDevHintCode(json.data?.devHintCode ?? null);
      setStep("code");
      setCooldown(60);
      showToast("6 位验证码已发送至你的高校邮箱，请注意查收（含垃圾邮件箱）");
    } catch {
      setErrorMsg("网络连接异常，请稍后重试");
      setShakeKey((k) => k + 1);
    } finally {
      setSending(false);
    }
  };

  const handleVerifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = code.trim();
    if (!/^\d{6}$/.test(cleanCode)) {
      setErrorMsg("请输入邮件中收到的 6 位数字验证码");
      setShakeKey((k) => k + 1);
      return;
    }
    setVerifying(true);
    setErrorMsg("");
    try {
      const res = await api.auth.edu["verify-code"].$post({
        json: { email: email.trim().toLowerCase(), code: cleanCode },
      });
      const json = (await res.json()) as {
        ok?: boolean;
        data?: { schoolId?: string; schoolShortZh?: string; domain?: string };
        error?: { message?: string };
      };
      if (!res.ok || !json.ok) {
        setErrorMsg(json.error?.message || "验证码不正确或已过期，请核对后重试");
        setShakeKey((k) => k + 1);
        return;
      }
      if (json.data?.schoolId && json.data.schoolId !== "cn-mof-default") {
        selectUniversity(json.data.schoolId, { bindCity: false });
      }
      await Promise.all([refreshAuth(), refreshMates()]);
      showToast(`已通过高校邮箱认证（${json.data?.schoolShortZh || json.data?.domain || "高校学者"}）`);
      setStep("email");
      setCode("");
      onClose();
      onVerified?.();
    } catch {
      setErrorMsg("网络连接异常，请稍后重试");
      setShakeKey((k) => k + 1);
    } finally {
      setVerifying(false);
    }
  };

  return (
    <AdaptiveModal
      open={open}
      onClose={onClose}
      title="高校 / 科研院所邮箱认证"
      subtitle={
        contextHintZh ||
        "保障所有搭子与会场互助均为真实在校本硕博师生，认证一次有效 30 天。"
      }
      maxWidth={440}
    >
      <div className="flex flex-col gap-4">
        <div className="flex items-start gap-2.5 rounded-xl border border-line bg-subtle/60 p-3 text-[12px] leading-relaxed text-ink-2">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-ok" />
          <div>
            支持全国及港澳台、海外 512+ 高校与科研院所官方邮箱（.edu.cn / .edu.hk / .edu / cas.cn / pjlab.org.cn 等）。
            系统仅保留单向哈希与学校域名，绝不公开你的完整邮箱前缀。
          </div>
        </div>

        {step === "email" ? (
          <form onSubmit={handleSendCode} className="flex flex-col gap-3.5">
            <div>
              <label htmlFor="otp-edu-email" className="field-label">
                你的学校或院所邮箱
              </label>
              <div className="relative">
                <input
                  id="otp-edu-email"
                  type="email"
                  autoComplete="email"
                  spellCheck={false}
                  required
                  className="field"
                  placeholder="name@university.edu.cn"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (errorMsg) setErrorMsg("");
                  }}
                />
              </div>
            </div>

            <ErrorShakeAlert message={errorMsg} shakeKey={shakeKey} />

            <div className="flex justify-end gap-2 pt-1">
              <Button variant="secondary" onClick={onClose}>
                暂不验证
              </Button>
              <LoadingButton
                type="submit"
                className="btn btn-primary"
                loading={sending}
                loadingLabel="正在发送…"
              >
                <Mail className="h-3.5 w-3.5" />
                <span>发送 6 位验证码</span>
              </LoadingButton>
            </div>
          </form>
        ) : (
          <form onSubmit={handleVerifyCode} className="flex flex-col gap-3.5">
            <div className="flex items-center justify-between gap-2 rounded-xl bg-brand-soft/60 px-3.5 py-2.5 text-[12.5px]">
              <div className="min-w-0 truncate text-ink">
                已发至 <strong>{email}</strong>
                {matchedSchoolZh ? <span className="ml-1.5 text-brand">({matchedSchoolZh})</span> : null}
              </div>
              <button
                type="button"
                onClick={() => {
                  setStep("email");
                  setCode("");
                  setErrorMsg("");
                }}
                className="shrink-0 text-[12px] font-semibold text-brand hover:underline"
              >
                换邮箱
              </button>
            </div>

            {devHintCode ? (
              <div className="num rounded-lg bg-warn-bg px-3 py-2 text-[12px] text-warn-ink">
                开发测试模式验证码：<strong>{devHintCode}</strong>
              </div>
            ) : null}

            <div>
              <label htmlFor="otp-edu-code" className="field-label">
                邮件中的 6 位数字验证码
              </label>
              <input
                id="otp-edu-code"
                type="text"
                inputMode="numeric"
                maxLength={6}
                autoComplete="one-time-code"
                required
                className="field num text-center text-[18px] font-bold tracking-[0.3em]"
                placeholder="000000"
                value={code}
                onChange={(e) => {
                  setCode(e.target.value.replace(/\D/g, "").slice(0, 6));
                  if (errorMsg) setErrorMsg("");
                }}
              />
            </div>

            <ErrorShakeAlert message={errorMsg} shakeKey={shakeKey} />

            <div className="flex items-center justify-between gap-2 pt-1">
              <button
                type="button"
                disabled={cooldown > 0 || sending}
                onClick={() => handleSendCode()}
                className="text-[12.5px] font-medium text-ink-2 hover:text-brand disabled:opacity-50"
              >
                {cooldown > 0 ? `${cooldown} 秒后可重发` : "重新发送验证码"}
              </button>
              <LoadingButton
                type="submit"
                className="btn btn-primary"
                loading={verifying}
                loadingLabel="核验中…"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>完成验证并解锁</span>
              </LoadingButton>
            </div>
          </form>
        )}
      </div>
    </AdaptiveModal>
  );
}
