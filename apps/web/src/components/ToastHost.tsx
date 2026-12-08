"use client";

import React from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion, type PanInfo } from "motion/react";
import { SPRING, TRANSITION } from "@anchorpass/ui";
import { useTripStore } from "@/stores/trip-store";

export function ToastHost() {
  const toast = useTripStore((s) => s.toast);
  const dismissToast = useTripStore((s) => s.dismissToast);
  const pauseToast = useTripStore((s) => s.pauseToast);
  const resumeToast = useTripStore((s) => s.resumeToast);
  const reduced = useReducedMotion();

  const handleDragEnd = (_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (info.offset.y < -20 || info.velocity.y < -260) {
      dismissToast();
    }
  };

  return (
    <div role="status" aria-live="polite">
      <AnimatePresence>
        {toast ? (
          <motion.div
            key={toast.id}
            className="toast-capsule"
            drag={reduced ? false : "y"}
            dragConstraints={{ top: -48, bottom: 0 }}
            dragElastic={{ top: 0.35, bottom: 0.08 }}
            onDragEnd={handleDragEnd}
            onMouseEnter={pauseToast}
            onMouseLeave={resumeToast}
            initial={reduced ? { opacity: 0, x: "-50%" } : { opacity: 0, y: -14, scale: 0.94, x: "-50%" }}
            animate={reduced ? { opacity: 1, x: "-50%" } : { opacity: 1, y: 0, scale: 1, x: "-50%" }}
            exit={reduced ? { opacity: 0, x: "-50%" } : { opacity: 0, y: -12, scale: 0.96, x: "-50%" }}
            transition={reduced ? TRANSITION.reduced : SPRING.smooth}
          >
            <span className="leading-snug">{toast.message}</span>
            {toast.actionHref && toast.actionLabel ? (
              <Link
                href={toast.actionHref}
                onClick={() => dismissToast()}
                className="hx-tactile whitespace-nowrap rounded-full bg-brand px-2.5 py-1 text-[12px] font-semibold text-white no-underline"
              >
                {toast.actionLabel}
              </Link>
            ) : null}
            {toast.undoLabel && toast.onUndo ? (
              <button
                type="button"
                className="hx-tactile whitespace-nowrap rounded-full bg-white/18 px-2.5 py-1 text-[12px] font-semibold text-white hover:bg-white/25"
                onClick={() => {
                  toast.onUndo?.();
                  dismissToast();
                }}
              >
                {toast.undoLabel}
              </button>
            ) : null}
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
