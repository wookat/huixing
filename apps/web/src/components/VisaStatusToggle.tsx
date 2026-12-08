"use client";

import React from "react";
import { Check, CheckCircle2, FileClock } from "lucide-react";
import type { ConferenceVisaStatus } from "@anchorpass/domain";
import { cn } from "@/lib/cn";

export interface VisaStatusToggleProps {
  value: ConferenceVisaStatus;
  onChange: (next: ConferenceVisaStatus) => void;
  variant?: "pill" | "card";
  countryLabelZh?: string;
  className?: string;
}

export function VisaStatusToggle({
  value,
  onChange,
  variant = "pill",
  countryLabelZh,
  className,
}: VisaStatusToggleProps) {
  const isApproved = value === "approved";

  if (variant === "card") {
    return (
      <div
        role="radiogroup"
        aria-label={countryLabelZh ? `${countryLabelZh}签证办理状态` : "目的国签证办理状态"}
        className={cn("grid grid-cols-1 gap-2.5 sm:grid-cols-2", className)}
      >
        <button
          type="button"
          role="radio"
          aria-checked={!isApproved}
          onClick={() => onChange("not_ready")}
          className={cn(
            "hx-tactile flex items-start justify-between gap-2.5 rounded-xl border p-3.5 text-left transition-colors",
            !isApproved
              ? "border-warn-border bg-warn-bg/60 ring-1 ring-warn/20"
              : "border-line bg-surface hover:border-line-strong"
          )}
        >
          <div className="flex items-start gap-2.5">
            <FileClock
              className={cn("mt-0.5 h-4 w-4 shrink-0", !isApproved ? "text-warn-ink" : "text-ink-3")}
            />
            <div>
              <div className={cn("text-[13.5px] font-semibold", !isApproved ? "text-warn-ink" : "text-ink")}>
                未办好签证
              </div>
              <p className="mt-0.5 text-[12px] leading-relaxed text-ink-2">
                保留递签倒推、免费取消酒店提醒与官方签证费预算
              </p>
            </div>
          </div>
          {!isApproved ? <Check className="mt-0.5 h-4 w-4 shrink-0 text-warn-ink" /> : null}
        </button>

        <button
          type="button"
          role="radio"
          aria-checked={isApproved}
          onClick={() => onChange("approved")}
          className={cn(
            "hx-tactile flex items-start justify-between gap-2.5 rounded-xl border p-3.5 text-left transition-colors",
            isApproved
              ? "border-ok-border bg-ok-bg/70 ring-1 ring-ok/20"
              : "border-line bg-surface hover:border-line-strong"
          )}
        >
          <div className="flex items-start gap-2.5">
            <CheckCircle2
              className={cn("mt-0.5 h-4 w-4 shrink-0", isApproved ? "text-ok" : "text-ink-3")}
            />
            <div>
              <div className={cn("text-[13.5px] font-semibold", isApproved ? "text-ok" : "text-ink")}>
                已办好签证
              </div>
              <p className="mt-0.5 text-[12px] leading-relaxed text-ink-2">
                自动免计签证费、跳过递签步骤，直接锁机票与酒店
              </p>
            </div>
          </div>
          {isApproved ? <Check className="mt-0.5 h-4 w-4 shrink-0 text-ok" /> : null}
        </button>
      </div>
    );
  }

  return (
    <div
      role="radiogroup"
      aria-label={countryLabelZh ? `${countryLabelZh}签证办理状态` : "目的国签证办理状态"}
      className={cn(
        "inline-flex items-center rounded-full border border-line bg-subtle/80 p-0.5 text-[12px]",
        className
      )}
    >
      <button
        type="button"
        role="radio"
        aria-checked={!isApproved}
        onClick={() => onChange("not_ready")}
        className={cn(
          "hx-tactile inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-semibold transition-all",
          !isApproved
            ? "bg-warn-bg text-warn-ink shadow-xs ring-1 ring-warn-border"
            : "text-ink-3 hover:text-ink"
        )}
      >
        <FileClock className="h-3.5 w-3.5" />
        <span>未办好签证</span>
      </button>
      <button
        type="button"
        role="radio"
        aria-checked={isApproved}
        onClick={() => onChange("approved")}
        className={cn(
          "hx-tactile inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-semibold transition-all",
          isApproved
            ? "bg-ok-bg text-ok shadow-xs ring-1 ring-ok-border"
            : "text-ink-3 hover:text-ink"
        )}
      >
        <CheckCircle2 className="h-3.5 w-3.5" />
        <span>已办好签证</span>
      </button>
    </div>
  );
}
