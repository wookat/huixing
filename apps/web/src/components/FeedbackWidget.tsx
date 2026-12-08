"use client";

import React, { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import {
  CheckCircle2,
  ExternalLink,
  Loader2,
  Mail,
  MessageSquarePlus,
  Send,
} from "lucide-react";
import { AdaptiveModal } from "@/components/AdaptiveModal";
import { CopyButton } from "@/components/CopyButton";
import { Button } from "@/components/ui/button";
import { DEV_CONTACT } from "@/lib/dev-contact";
import { useTrip } from "@/lib/trip-store";
import { cn } from "@/lib/cn";

export type FeedbackCategoryId = "feature" | "school_form" | "visa_conf" | "bug" | "other";

const FEEDBACK_CATEGORIES: Array<{ id: FeedbackCategoryId; label: string; placeholder: string }> = [
  {
    id: "feature",
    label: "功能建议",
    placeholder: "例如：希望新增某项实用功能、优化某个流程，或者哪里用起来不够顺手…",
  },
  {
    id: "school_form",
    label: "高校表格补充",
    placeholder: "例如：补充某所高校的 .edu.cn 官方出国审批表链接、多校区信息或差标细则…",
  },
  {
    id: "visa_conf",
    label: "会议与签证勘误",
    placeholder: "例如：某届会议日期/场馆/注册费有更新，或某国签证通道/材料要求有变动…",
  },
  {
    id: "bug",
    label: "Bug 反馈",
    placeholder: "请简述遇到的异常现象与操作步骤，我们会第一时间复现修复…",
  },
  {
    id: "other",
    label: "其他交流",
    placeholder: "欢迎分享任何想法、合作建议或使用体验…",
  },
];

const OPEN_FEEDBACK_EVENT = "hx:open-feedback";

export function openFeedbackModal(category?: FeedbackCategoryId) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(OPEN_FEEDBACK_EVENT, { detail: { category } }));
}

export function FeedbackTriggerButton({
  label = "提交建议反馈",
  category,
  variant = "primary",
  size = "sm",
  className,
}: {
  label?: string;
  category?: FeedbackCategoryId;
  variant?: "primary" | "secondary" | "ghost" | "soft";
  size?: "xs" | "sm" | "md";
  className?: string;
}) {
  return (
    <Button
      type="button"
      variant={variant}
      size={size}
      className={className}
      onClick={() => openFeedbackModal(category)}
    >
      <MessageSquarePlus className="h-3.5 w-3.5" />
      <span>{label}</span>
    </Button>
  );
}

export function FeedbackWidget() {
  const pathname = usePathname() || "/";
  const { ctx, intent, showToast } = useTrip();

  const [open, setOpen] = useState(false);
  const [category, setCategory] = useState<FeedbackCategoryId>("feature");
  const [content, setContent] = useState("");
  const [contactReply, setContactReply] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submittedResult, setSubmittedResult] = useState<{
    id: string;
    emailNotified: boolean;
    messageZh: string;
  } | null>(null);

  useEffect(() => {
    const handler = (ev: Event) => {
      const custom = ev as CustomEvent<{ category?: FeedbackCategoryId }>;
      if (custom.detail?.category) {
        setCategory(custom.detail.category);
      }
      setSubmittedResult(null);
      setErrorMsg(null);
      setOpen(true);
    };
    window.addEventListener(OPEN_FEEDBACK_EVENT, handler);
    return () => window.removeEventListener(OPEN_FEEDBACK_EVENT, handler);
  }, []);

  const activeCategory =
    FEEDBACK_CATEGORIES.find((c) => c.id === category) ?? FEEDBACK_CATEGORIES[0]!;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = content.trim();
    if (trimmed.length < 5) {
      setErrorMsg("请至少输入 5 个字，方便我们准确理解你的建议");
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          category,
          content: trimmed,
          contactReply: contactReply.trim() || undefined,
          pagePath: pathname,
          conferenceId: intent.conferenceId || undefined,
          schoolId: intent.schoolId !== "cn-mof-default" ? intent.schoolId : undefined,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        id?: string;
        emailNotified?: boolean;
        messageZh?: string;
        error?: { message?: string };
      };
      if (!res.ok || !json.ok) {
        setErrorMsg(json.error?.message || "提交失败，请稍后重试或直接通过微信/邮箱联系开发者");
        return;
      }
      setSubmittedResult({
        id: json.id || "fb_ok",
        emailNotified: Boolean(json.emailNotified),
        messageZh: json.messageZh || "感谢反馈！你的建议已成功收录。",
      });
      setContent("");
      showToast("建议反馈已提交，感谢你帮助会行变得更好！");
    } catch {
      setErrorMsg("网络连接异常，请稍后重试或直接发邮件至 wookat@qq.com");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      {/* Calm Floating Feedback Trigger (stays above mobile bottom tab bar; auto-hides in fullscreen maps) */}
      <button
        type="button"
        onClick={() => {
          setSubmittedResult(null);
          setErrorMsg(null);
          setOpen(true);
        }}
        aria-label="打开建议反馈与开发者联系方式"
        className="hx-feedback-fab hx-tactile fixed right-4 bottom-20 z-40 inline-flex h-10 items-center gap-1.5 rounded-full border border-line-strong bg-surface/95 px-3.5 text-[13px] font-semibold text-ink shadow-[var(--sh-md)] backdrop-blur-md hover:border-brand hover:text-brand sm:right-5 sm:bottom-5"
      >
        <MessageSquarePlus className="h-4 w-4 text-brand" />
        <span>建议反馈</span>
      </button>

      <AdaptiveModal
        open={open}
        onClose={() => setOpen(false)}
        title="建议反馈与联系开发者"
        subtitle="会行（HuiXing）当前处于快速迭代开发期，无需登录即可直接提建议，或通过下方微信/邮箱直连开发者。"
        maxWidth={560}
      >
        <div className="flex flex-col gap-4">
          {/* Developer Direct Contact Card (Dev Period) */}
          <div className="rounded-xl border border-brand/25 bg-brand-soft/40 p-3.5 text-[12.5px]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <strong className="text-[13px] font-bold text-ink">开发期开发者直连方式</strong>
              <span className="rounded-full bg-surface px-2 py-0.5 text-[10.5px] font-semibold text-brand ring-1 ring-brand/25">
                开发迭代中 · 欢迎随时沟通
              </span>
            </div>

            <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {/* WeChat */}
              <div className="flex items-center justify-between gap-2 rounded-lg border border-line bg-surface px-3 py-2">
                <div className="min-w-0">
                  <div className="text-[11px] text-ink-3">开发者微信（{DEV_CONTACT.wechatNoteZh}）</div>
                  <div className="num mt-0.5 font-mono text-[13px] font-bold text-ink">
                    {DEV_CONTACT.wechat}
                  </div>
                </div>
                <CopyButton text={DEV_CONTACT.wechat} label="复制" toastLabel="开发者微信号" />
              </div>

              {/* Email */}
              <div className="flex items-center justify-between gap-2 rounded-lg border border-line bg-surface px-3 py-2">
                <div className="min-w-0">
                  <div className="text-[11px] text-ink-3">开发者邮箱（新建议自动提醒）</div>
                  <a
                    href={`mailto:${DEV_CONTACT.email}?subject=${encodeURIComponent("[会行 · HuiXing] 使用建议反馈")}`}
                    className="num mt-0.5 block truncate font-mono text-[13px] font-bold text-brand no-underline hover:underline"
                  >
                    {DEV_CONTACT.email}
                  </a>
                </div>
                <CopyButton text={DEV_CONTACT.email} label="复制" toastLabel="开发者邮箱" />
              </div>
            </div>

            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11.5px] text-ink-3">
              <span>也可以直接在开源仓库公开讨论或提交 PR：</span>
              <a
                href={DEV_CONTACT.githubIssuesUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-brand no-underline hover:underline"
              >
                <span>GitHub Issues (wookat/huixing)</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>

          {/* Online Feedback Submission Form or Confirmation State */}
          {submittedResult ? (
            <div className="flex flex-col items-center gap-3 rounded-xl border border-ok-border bg-ok-bg/55 px-5 py-6 text-center">
              <CheckCircle2 className="h-9 w-9 text-ok" />
              <div>
                <h3 className="text-[15.5px] font-bold text-ok">建议已收到，非常感谢！</h3>
                <p className="mt-1 text-[13px] leading-relaxed text-ink-2">
                  {submittedResult.messageZh}
                </p>
                <div className="num mt-1.5 font-mono text-[11.5px] text-ink-3">
                  反馈编号：{submittedResult.id}
                  {submittedResult.emailNotified ? ` · 已邮件通知 ${DEV_CONTACT.email}` : ""}
                </div>
              </div>
              <div className="mt-1 flex flex-wrap items-center justify-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() => setSubmittedResult(null)}
                >
                  再提一条建议
                </Button>
                <Button type="button" size="sm" onClick={() => setOpen(false)}>
                  完成关闭
                </Button>
              </div>
            </div>
          ) : (
            <form onSubmit={(e) => void handleSubmit(e)} className="flex flex-col gap-3.5">
              {/* Category Pills */}
              <div>
                <div className="mb-1.5 text-[12.5px] font-semibold text-ink">反馈类型</div>
                <div className="flex flex-wrap gap-1.5">
                  {FEEDBACK_CATEGORIES.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setCategory(item.id)}
                      className={cn(
                        "hx-tactile h-8 rounded-lg border px-2.5 text-[12px] font-semibold transition-colors",
                        category === item.id
                          ? "border-brand bg-brand text-white"
                          : "border-line bg-subtle/45 text-ink-2 hover:bg-subtle hover:text-ink"
                      )}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Feedback Content */}
              <div>
                <div className="mb-1.5 flex items-center justify-between text-[12.5px]">
                  <label htmlFor="hx-feedback-content" className="font-semibold text-ink">
                    建议或问题描述 <span className="text-err-ink">*</span>
                  </label>
                  <span className="num text-[11px] text-ink-3">{content.length} / 1200</span>
                </div>
                <textarea
                  id="hx-feedback-content"
                  rows={4}
                  maxLength={1200}
                  value={content}
                  onChange={(e) => {
                    setContent(e.target.value);
                    if (errorMsg) setErrorMsg(null);
                  }}
                  placeholder={activeCategory.placeholder}
                  className="w-full resize-y rounded-xl border border-line-strong bg-surface p-3 text-[13.5px] leading-relaxed text-ink outline-none placeholder:text-ink-3 focus:border-brand focus:ring-2 focus:ring-brand-soft"
                />
              </div>

              {/* Optional User Contact for Follow-up */}
              <div>
                <label
                  htmlFor="hx-feedback-contact"
                  className="mb-1.5 flex items-center gap-1.5 text-[12.5px] font-semibold text-ink"
                >
                  <Mail className="h-3.5 w-3.5 text-ink-3" />
                  <span>你的联系方式（选填，方便我们修复或上线后回复你）</span>
                </label>
                <input
                  id="hx-feedback-contact"
                  type="text"
                  maxLength={120}
                  value={contactReply}
                  onChange={(e) => setContactReply(e.target.value)}
                  placeholder="微信号、邮箱或 GitHub 账号（留空也可匿名提交）"
                  className="field"
                />
              </div>

              {/* Auto-attached Context Note */}
              <div className="rounded-lg bg-subtle/55 px-3 py-2 text-[11.5px] text-ink-3">
                提交时将自动附带当前页面上下文（<span className="font-mono">{pathname}</span>
                {ctx.conference ? ` · ${ctx.conference.shortName}` : ""}），无需手动截图路径。
              </div>

              {errorMsg ? (
                <div className="rounded-lg border border-err-border bg-err-bg/60 px-3 py-2 text-[12.5px] font-medium text-err-ink">
                  {errorMsg}
                </div>
              ) : null}

              <div className="flex items-center justify-end gap-2 pt-1">
                <Button type="button" variant="ghost" size="sm" onClick={() => setOpen(false)}>
                  取消
                </Button>
                <Button type="submit" size="sm" disabled={submitting}>
                  {submitting ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Send className="h-3.5 w-3.5" />
                  )}
                  <span>{submitting ? "正在提交…" : "提交建议反馈"}</span>
                </Button>
              </div>
            </form>
          )}
        </div>
      </AdaptiveModal>
    </>
  );
}
