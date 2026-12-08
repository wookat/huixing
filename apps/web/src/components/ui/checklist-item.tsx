"use client";

import React from "react";
import { motion, useReducedMotion } from "motion/react";
import { TRANSITION } from "@anchorpass/ui";
import { cn } from "@/lib/cn";

interface ChecklistItemProps {
  checked: boolean;
  onToggle: () => void;
  title: React.ReactNode;
  description?: React.ReactNode;
  badge?: React.ReactNode;
  className?: string;
}

/**
 * Apple Reminders-inspired interactive checklist row:
 * - Tactile circle check with SVG pathLength draw animation
 * - Smooth text muting on completion; click again to reverse effortlessly
 */
export function ChecklistItem({
  checked,
  onToggle,
  title,
  description,
  badge,
  className,
}: ChecklistItemProps) {
  const reduced = useReducedMotion();

  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      onClick={onToggle}
      className={cn(
        "group flex w-full items-start gap-3.5 rounded-xl px-3.5 py-3 text-left transition-colors duration-150 ease-[cubic-bezier(0.32,0.72,0,1)]",
        "hover:bg-subtle/70 active:scale-[0.995]",
        className
      )}
    >
      <motion.span
        aria-hidden="true"
        animate={
          reduced
            ? { scale: 1 }
            : checked
              ? { scale: [1, 0.86, 1.07, 1] }
              : { scale: 1 }
        }
        transition={reduced ? TRANSITION.reduced : { duration: 0.22, ease: [0.32, 0.72, 0, 1] }}
        className={cn(
          "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-[1.5px] transition-colors duration-150",
          checked
            ? "border-brand bg-brand text-white"
            : "border-line-strong bg-surface group-hover:border-brand/60"
        )}
      >
        <svg width="11" height="11" viewBox="0 0 14 14" fill="none">
          <motion.path
            d="M2.6 7.3L5.6 10.3L11.4 3.8"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={false}
            animate={{ pathLength: checked ? 1 : 0, opacity: checked ? 1 : 0 }}
            transition={reduced ? TRANSITION.reduced : { duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
          />
        </svg>
      </motion.span>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={cn(
              "text-[14px] font-medium leading-snug transition-colors duration-150",
              checked ? "text-ink-3 line-through" : "text-ink"
            )}
          >
            {title}
          </span>
          {badge}
        </div>
        {description ? (
          <p
            className={cn(
              "mt-1 text-[12.5px] leading-relaxed transition-colors duration-150",
              checked ? "text-ink-3/80" : "text-ink-2"
            )}
          >
            {description}
          </p>
        ) : null}
      </div>
    </button>
  );
}
