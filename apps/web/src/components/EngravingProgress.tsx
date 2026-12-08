"use client";

import React, { useEffect, useState } from "react";
import { animate, AnimatePresence, motion, useMotionValue, useMotionValueEvent, useReducedMotion } from "motion/react";
import { EASING, SPRING, TRANSITION } from "@anchorpass/ui";
import { InlineSpinner } from "@/components/MotionPrimitives";

export type VerifyPhase = "idle" | "running" | "done" | "error";

interface EngravingProgressProps {
  phase: VerifyPhase;
  buttonLabel: string;
  onStart: () => void;
  resultHeadline?: string;
  resultDetail?: string;
  errorHeadline?: string;
  errorConsequence?: string;
}

const STAGES = [
  "校验高校邮箱域名归属",
  "交叉核验公开论文与会议方向特征",
  "生成脱敏学术身份徽章",
];

export function EngravingProgress({
  phase,
  buttonLabel,
  onStart,
  resultHeadline,
  resultDetail,
  errorHeadline,
  errorConsequence,
}: EngravingProgressProps) {
  const reduced = useReducedMotion();
  const progressMv = useMotionValue(0);
  const [pctDisplay, setPctDisplay] = useState(0);
  const [stageIdx, setStageIdx] = useState(0);

  useEffect(() => {
    if (phase === "idle") {
      progressMv.jump(0);
      setPctDisplay(0);
      setStageIdx(0);
      return;
    }
    if (phase === "running") {
      progressMv.jump(0.06);
      const controls = animate(progressMv, 0.92, {
        duration: reduced ? 0.15 : 1.35,
        ease: EASING.glide,
      });
      return () => controls.stop();
    }
    if (phase === "done") {
      const controls = animate(progressMv, 1, reduced ? TRANSITION.reduced : SPRING.smooth);
      return () => controls.stop();
    }
  }, [phase, progressMv, reduced]);

  useMotionValueEvent(progressMv, "change", (latest) => {
    const pct = Math.min(100, Math.round(latest * 100));
    setPctDisplay((prev) => (prev === pct ? prev : pct));
    const idx = Math.min(STAGES.length - 1, Math.floor(latest * STAGES.length));
    setStageIdx((prev) => (prev === idx ? prev : idx));
  });

  if (phase === "idle") {
    return (
      <button type="button" className="btn btn-primary btn-lg" onClick={onStart} style={{ width: "100%" }}>
        {buttonLabel}
      </button>
    );
  }

  const borderColor =
    phase === "done" ? "var(--ok-border)" : phase === "error" ? "var(--err-border)" : "var(--brand-border)";
  const bg =
    phase === "done" ? "var(--ok-bg)" : phase === "error" ? "var(--err-bg)" : "var(--brand-soft)";
  const barColor =
    phase === "done" ? "var(--ok)" : phase === "error" ? "var(--err)" : "var(--brand)";

  return (
    <motion.div
      initial={reduced ? { opacity: 0.7 } : { opacity: 0.85, y: 6, scale: 0.99 }}
      animate={
        phase === "error" && !reduced
          ? { opacity: 1, y: 0, scale: 1, x: [0, -6, 6, -4, 4, 0] }
          : { opacity: 1, y: 0, scale: 1, x: 0 }
      }
      transition={phase === "error" && !reduced ? TRANSITION.shake : SPRING.smooth}
      style={{
        borderRadius: "var(--r-md)",
        padding: "14px 16px",
        background: bg,
        border: `1px solid ${borderColor}`,
        display: "flex",
        flexDirection: "column",
        gap: 10,
        transition: "background-color var(--dur-base) var(--ease-apple), border-color var(--dur-base) var(--ease-apple)",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
        <div style={{ minWidth: 0, flex: 1 }}>
          <AnimatePresence mode="wait" initial={false}>
            <motion.strong
              key={phase === "running" ? `st-${stageIdx}` : phase}
              initial={reduced ? { opacity: 0 } : { opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduced ? { opacity: 0 } : { opacity: 0, y: -5 }}
              transition={TRANSITION.reduced}
              style={{ fontSize: 14, color: "var(--ink)", display: "flex", alignItems: "center", gap: 7 }}
            >
              {phase === "running" ? <InlineSpinner size={14} /> : null}
              <span>
                {phase === "running"
                  ? STAGES[stageIdx]
                  : phase === "done"
                    ? resultHeadline || "学术方向核验完成"
                    : errorHeadline || "核验未通过"}
              </span>
            </motion.strong>
          </AnimatePresence>
          <div className="caption" style={{ color: "var(--ink-2)", marginTop: 2 }}>
            {phase === "running"
              ? "正在实时匹配高校域名与论文方向特征，不留存任何敏感证件原图"
              : phase === "done"
                ? resultDetail
                : errorConsequence || "您填写的内容已保留，修改后可再次提交。"}
          </div>
        </div>

        {phase === "error" ? (
          <button type="button" className="btn btn-sm btn-secondary" onClick={onStart}>
            重新核验
          </button>
        ) : (
          <span className="num" style={{ fontSize: 12.5, fontWeight: 700, color: barColor, flexShrink: 0 }}>
            {pctDisplay}%
          </span>
        )}
      </div>

      {/* GPU scaleX progress bar (zero width reflow!) */}
      <div style={{ height: 5, borderRadius: 99, background: "var(--track-subtle)", overflow: "hidden" }}>
        <motion.div
          style={{
            height: "100%",
            width: "100%",
            transformOrigin: "left center",
            scaleX: progressMv,
            background: barColor,
            transition: "background-color var(--dur-fast) var(--ease-apple)",
          }}
        />
      </div>
    </motion.div>
  );
}
