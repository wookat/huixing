"use client";

import React, { useEffect, useRef, useState } from "react";
import { Copy } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { TRANSITION } from "@anchorpass/ui";
import { useTripStore } from "@/stores/trip-store";
import { cn } from "@/lib/cn";

interface CopyButtonProps {
  text: string;
  label?: string;
  copiedLabel?: string;
  toastLabel?: string;
  className?: string;
  style?: React.CSSProperties;
}

function fallbackCopy(text: string): boolean {
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

export function CopyButton({
  text,
  label = "一键复制",
  copiedLabel = "已复制",
  toastLabel,
  className,
  style,
}: CopyButtonProps) {
  const showToast = useTripStore((s) => s.showToast);
  const reduced = useReducedMotion();
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  const handleClick = async () => {
    let ok = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        ok = true;
      } else {
        ok = fallbackCopy(text);
      }
    } catch {
      ok = fallbackCopy(text);
    }

    if (ok) {
      setCopied(true);
      if (toastLabel) showToast(`已复制${toastLabel}`);
      if (timerRef.current) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => {
        setCopied(false);
        timerRef.current = null;
      }, 2000);
    } else {
      showToast("浏览器限制自动复制，请长按文本手动复制");
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      style={style}
      className={cn(
        "inline-grid h-8 shrink-0 place-items-center whitespace-nowrap rounded-[9px] border px-3 text-[12.5px] font-semibold transition-[transform,background-color,border-color,color] duration-150 active:scale-[0.97]",
        copied
          ? "border-ok bg-ok text-white"
          : "border-line-strong bg-surface text-ink hover:bg-subtle",
        className
      )}
    >
      <span
        aria-hidden={copied}
        className="col-start-1 row-start-1 inline-flex items-center justify-center gap-1.5 transition-all duration-150 pointer-events-none"
        style={{
          opacity: copied ? 0 : 1,
          transform: copied && !reduced ? "scale(0.92)" : "scale(1)",
        }}
      >
        <Copy className="h-3.5 w-3.5" strokeWidth={1.8} />
        <span>{label}</span>
      </span>

      <span
        aria-hidden={!copied}
        className="col-start-1 row-start-1 inline-flex items-center justify-center gap-1 transition-all duration-150 pointer-events-none"
        style={{
          opacity: copied ? 1 : 0,
          transform: copied || reduced ? "scale(1)" : "scale(0.9)",
        }}
      >
        <svg width="13" height="13" viewBox="0 0 14 14" fill="none" aria-hidden="true">
          <motion.path
            d="M2.5 7.2L5.5 10.2L11.5 3.8"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={false}
            animate={{ pathLength: copied ? 1 : 0 }}
            transition={reduced ? TRANSITION.reduced : { duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
          />
        </svg>
        <span>{copiedLabel}</span>
      </span>
    </button>
  );
}
