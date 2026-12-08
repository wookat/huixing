"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, GraduationCap, Mail, ShieldCheck } from "lucide-react";
import { findPolicyByEduDomain, isAllowedAcademicDomain } from "@anchorpass/playbooks";
import { ErrorShakeAlert, LoadingButton, PageStageTransition } from "@/components/MotionPrimitives";
import { useTrip } from "@/lib/trip-store";

export interface EduLoginCardProps {
  title?: string;
  subtitle?: string;
  compact?: boolean;
  onSuccess?: (info: { schoolId?: string; schoolShortZh?: string; domain?: string }) => void;
}

export function EduLoginCard({
  title = "高校 / 科研院所邮箱验证码登录",
  subtitle = "仅需高校或科研院所官方邮箱（支持 512+ .edu.cn / .edu.hk / .edu / cas.cn / pjlab.org.cn 等域名），6 位验证码直登，一次核验 30 天有效。",
  compact = false,
  onSuccess,
}: EduLoginCardProps) {
  const queryClient = useQueryClient();
  const { refreshAuth, selectUniversity, showToast } = useTrip();

  const [step, setStep] = useState<0 | 1>(0);
  const [stepDir, setStepDir] = useState<1 | -1 | 0>(0);
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [busy, setBusy] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [err, setErr] = useState("");
  const [errShakeKey, setErrShakeKey] = useState(0);
  const [sentNote, setSentNote] = useState("");
  const [matchedSchoolZh, setMatchedSchoolZh] = useState("");

  const emailRef = useRef<HTMLInputElement | null>(null);
  const otpRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setTimeout(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  const liveDomainRecognition = useMemo(() => {
    const cleaned = email.trim().toLowerCase();
    const parts = cleaned.split("@");
    if (parts.length !== 2) return null;
    const domain = parts[1]?.trim() ?? "";
    if (!domain || !domain.includes(".")) return null;
    const allowed = isAllowedAcademicDomain(domain);
    if (!allowed) {
      return { allowed: false as const, domain, schoolShortZh: null };
    }
    const policy = findPolicyByEduDomain(domain);
    return {
      allowed: true as const,
      domain,
      schoolShortZh: policy && policy.id !== "cn-mof-default" ? policy.shortNameZh : null,
    };
  }, [email]);

  const goStep = (next: 0 | 1) => {
    setStepDir(next > step ? 1 : next < step ? -1 : 0);
    setStep(next);
  };

  const triggerErr = (msg: string, focusEl?: HTMLInputElement | null) => {
    setErr(msg);
    setErrShakeKey((k) => k + 1);
    focusEl?.focus();
  };

  const sendOtpCode = async () => {
    const cleaned = email.trim().toLowerCase();
    const domain = cleaned.split("@")[1] ?? "";
    if (!cleaned || !cleaned.includes("@")) {
      triggerErr("请输入完整的高校或科研院所官方邮箱（例如 name@zju.edu.cn / @cas.cn）。", emailRef.current);
      return;
    }

    setBusy(true);
    setErr("");
    try {
      const res = await fetch("/api/auth/edu/send-code", {
        method: "POST",
        credentials: "include",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: cleaned }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        triggerErr(
          data.error?.message ||
            "当前仅支持高校与科研院所官方邮箱（如 .edu.cn / .edu.hk / .edu / cas.cn 等），暂不支持个人商业邮箱。",
          emailRef.current
        );
        return;
      }

      if (data.data?.schoolId && data.data.schoolId !== "cn-mof-default") {
        selectUniversity(data.data.schoolId, { bindCity: true });
      }
      setMatchedSchoolZh(data.data?.schoolShortZh || "");
      setCooldown(60);
      goStep(1);

      if (data.data?.sentViaMail) {
        setSentNote(`6 位验证码已发送至 ${cleaned}（10 分钟内有效，如未收到请检查垃圾邮件箱）`);
        showToast("高校邮箱 6 位验证码已发送");
      } else if (data.data?.devHintCode) {
        setSentNote(`本地测试验证码：${data.data.devHintCode}`);
        showToast("已生成本地测试验证码");
      } else {
        setSentNote(`验证码已发送至 ${cleaned}（10 分钟内有效）`);
      }
      window.setTimeout(() => otpRef.current?.focus(), 60);
    } catch {
      triggerErr(
        !isAllowedAcademicDomain(domain)
          ? "请输入有效的高校或科研院所官方邮箱。"
          : "网络请求中断，您输入的邮箱已保留，请稍后重试。",
        emailRef.current
      );
    } finally {
      setBusy(false);
    }
  };

  const handleSendSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await sendOtpCode();
  };

  const handleVerifySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedCode = otp.trim();
    if (!/^\d{6}$/.test(cleanedCode)) {
      triggerErr("请输入邮件收到的完整 6 位数字验证码。", otpRef.current);
      return;
    }

    setBusy(true);
    setErr("");
    try {
      const res = await fetch("/api/auth/edu/verify-code", {
        method: "POST",
        credentials: "include",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: email.trim().toLowerCase(), code: cleanedCode }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        triggerErr(data.error?.message || "验证码不正确或已过期，请核对后重试。", otpRef.current);
        return;
      }

      if (data.data?.schoolId && data.data.schoolId !== "cn-mof-default") {
        selectUniversity(data.data.schoolId, { bindCity: true });
      }

      await refreshAuth();
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["workflows"] }),
        queryClient.invalidateQueries({ queryKey: ["my-squads"] }),
        queryClient.invalidateQueries({ queryKey: ["match-profile"] }),
        queryClient.invalidateQueries({ queryKey: ["mates"] }),
      ]);

      const label = data.data?.schoolShortZh || data.data?.domain || "认证高校";
      showToast(`已通过高校邮箱登录（${label}），已解锁云端档案与搭子互助`);
      setOtp("");
      onSuccess?.({
        schoolId: data.data?.schoolId,
        schoolShortZh: data.data?.schoolShortZh,
        domain: data.data?.domain,
      });
    } catch {
      triggerErr("核验请求失败，请稍后重试。", otpRef.current);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className={
        compact
          ? "flex flex-col gap-3 rounded-2xl border border-line bg-surface p-4 shadow-[var(--sh-sm)]"
          : "flex flex-col gap-4 rounded-2xl border border-line bg-surface p-5 shadow-[var(--sh-sm)] sm:p-6"
      }
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex items-start gap-2.5">
          <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand">
            <GraduationCap className="h-4.5 w-4.5" />
          </span>
          <div className="min-w-0">
            <h2 className="text-[15.5px] font-bold text-ink">{title}</h2>
            <p className="mt-0.5 text-[12.5px] leading-relaxed text-ink-2">{subtitle}</p>
          </div>
        </div>
      </div>

      <PageStageTransition transitionKey={step} direction={stepDir}>
        {step === 0 ? (
          <form onSubmit={handleSendSubmit} noValidate className="flex flex-col gap-3">
            <div>
              <label htmlFor="hx-edu-email-input" className="field-label">
                高校或科研院所官方邮箱
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-3" />
                <input
                  ref={emailRef}
                  id="hx-edu-email-input"
                  type="email"
                  autoComplete="email"
                  spellCheck={false}
                  aria-invalid={Boolean(err)}
                  className="field"
                  style={{ paddingLeft: 38 }}
                  placeholder="name@tsinghua.edu.cn / @zju.edu.cn / @cas.cn"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (err) setErr("");
                  }}
                />
              </div>

              {liveDomainRecognition ? (
                <div className="mt-2 flex items-center gap-1.5 text-[12px]">
                  {liveDomainRecognition.allowed ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-ok-bg px-2.5 py-0.5 font-medium text-ok">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>
                        {liveDomainRecognition.schoolShortZh
                          ? `已识别高校：${liveDomainRecognition.schoolShortZh}（@${liveDomainRecognition.domain}）`
                          : `已通过学术域名校验（@${liveDomainRecognition.domain}）`}
                      </span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-err-bg px-2.5 py-0.5 font-medium text-err-ink">
                      <span>@{liveDomainRecognition.domain} 不在高校/科研院所白名单内，请换用校邮</span>
                    </span>
                  )}
                </div>
              ) : null}
            </div>

            <ErrorShakeAlert message={err} shakeKey={errShakeKey} />

            <LoadingButton
              type="submit"
              loading={busy}
              loadingLabel="正在发送验证码…"
              className="btn btn-primary w-full"
            >
              发送 6 位邮箱验证码
            </LoadingButton>

            <div className="flex items-start gap-2 rounded-xl bg-subtle/60 px-3 py-2.5 text-[12px] leading-relaxed text-ink-2">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-ok" />
              <span>
                服务端仅保存加盐单向哈希与院校后缀（用于识别本校差标），对外绝不公开您的完整邮箱前缀，也绝不收集证件原图。
              </span>
            </div>
          </form>
        ) : (
          <form onSubmit={handleVerifySubmit} noValidate className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-brand-soft/60 px-3.5 py-2.5 text-[12.5px]">
              <div className="min-w-0 truncate text-ink">
                已发往 <strong>{email.trim().toLowerCase()}</strong>
                {matchedSchoolZh ? (
                  <span className="ml-1.5 font-semibold text-brand">（{matchedSchoolZh}）</span>
                ) : null}
              </div>
              <button
                type="button"
                className="shrink-0 text-[12px] font-semibold text-brand hover:underline"
                onClick={() => {
                  goStep(0);
                  setOtp("");
                  setErr("");
                }}
              >
                更换邮箱
              </button>
            </div>

            {sentNote ? <div className="text-[12px] text-ink-2">{sentNote}</div> : null}

            <div>
              <label htmlFor="hx-edu-otp-input" className="field-label">
                输入邮件中收到的 6 位数字验证码
              </label>
              <input
                ref={otpRef}
                id="hx-edu-otp-input"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                spellCheck={false}
                aria-invalid={Boolean(err)}
                maxLength={6}
                placeholder="000000"
                value={otp}
                onChange={(e) => {
                  setOtp(e.target.value.replace(/\D/g, "").slice(0, 6));
                  if (err) setErr("");
                }}
                className="field num min-h-[44px] text-center text-[18px] font-bold tracking-[0.32em]"
              />
            </div>

            <ErrorShakeAlert message={err} shakeKey={errShakeKey} />

            <LoadingButton
              type="submit"
              loading={busy}
              loadingLabel="正在校验登录…"
              className="btn btn-primary w-full"
            >
              完成登录并同步本校标准
            </LoadingButton>

            <div className="flex items-center justify-between text-[12px] text-ink-3">
              <span>验证码 10 分钟内有效</span>
              <button
                type="button"
                disabled={cooldown > 0 || busy}
                onClick={() => void sendOtpCode()}
                className="font-semibold text-brand hover:underline disabled:opacity-50"
              >
                {cooldown > 0 ? `${cooldown} 秒后可重发` : "重新发送验证码"}
              </button>
            </div>
          </form>
        )}
      </PageStageTransition>
    </div>
  );
}
