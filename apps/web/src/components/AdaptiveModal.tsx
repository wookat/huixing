"use client";

import React, { useEffect, useState } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { Drawer } from "vaul";
import { X } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { SPRING, TRANSITION } from "@anchorpass/ui";
import { cn } from "@/lib/cn";

interface AdaptiveModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  maxWidth?: number;
  footer?: React.ReactNode;
  children: React.ReactNode;
}

/**
 * Responsive Apple-grade Modal & Physical Gesture Sheet:
 * - Desktop (>= 768px): Radix Dialog with keyboard Esc/focus-trap & crisp scale+fade entrance
 * - Mobile (< 768px): Vaul 1:1 finger-tracking bottom drawer with velocity-projected spring snap
 */
export function AdaptiveModal({
  open,
  onClose,
  title,
  subtitle,
  maxWidth = 520,
  footer,
  children,
}: AdaptiveModalProps) {
  const reduced = useReducedMotion();
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  if (isMobile) {
    return (
      <Drawer.Root open={open} onOpenChange={(next) => !next && onClose()}>
        <Drawer.Portal>
          <Drawer.Overlay className="fixed inset-0 z-[105] bg-slate-950/45 backdrop-blur-[2px]" />
          <Drawer.Content className="fixed inset-x-0 bottom-0 z-[110] flex max-h-[88dvh] flex-col rounded-t-[20px] border-t border-line bg-surface text-ink outline-none shadow-[var(--sh-lg)]">
            <div className="mx-auto mt-3 mb-1.5 h-1.5 w-10 shrink-0 rounded-full bg-line-strong" />
            <div className="flex items-start justify-between gap-3 border-b border-line px-5 pt-2 pb-3.5">
              <div className="min-w-0">
                <Drawer.Title className="text-[16px] font-bold tracking-tight text-ink">
                  {title}
                </Drawer.Title>
                {subtitle ? (
                  <Drawer.Description className="mt-0.5 text-[12.5px] text-ink-3">
                    {subtitle}
                  </Drawer.Description>
                ) : null}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="关闭弹窗"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-ink-3 transition-colors hover:bg-subtle hover:text-ink"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>

            {footer ? (
              <div className="flex items-center justify-end gap-2 border-t border-line bg-subtle/40 px-5 py-3.5 pb-[max(14px,env(safe-area-inset-bottom))]">
                {footer}
              </div>
            ) : null}
          </Drawer.Content>
        </Drawer.Portal>
      </Drawer.Root>
    );
  }

  return (
    <DialogPrimitive.Root open={open} onOpenChange={(next) => !next && onClose()}>
      <AnimatePresence>
        {open ? (
          <DialogPrimitive.Portal forceMount>
            <DialogPrimitive.Overlay asChild forceMount>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.16, ease: [0.32, 0.72, 0, 1] }}
                className="fixed inset-0 z-[105] bg-slate-950/42 backdrop-blur-[2px]"
              />
            </DialogPrimitive.Overlay>

            <DialogPrimitive.Content asChild forceMount>
              <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 pointer-events-none">
                <motion.div
                  initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 8 }}
                  animate={reduced ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }}
                  exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: 4 }}
                  transition={reduced ? TRANSITION.reduced : SPRING.smooth}
                  style={{ maxWidth }}
                  className={cn(
                    "pointer-events-auto flex max-h-[86dvh] w-full flex-col overflow-hidden rounded-2xl border border-line bg-surface text-ink shadow-[var(--sh-lg)] outline-none"
                  )}
                >
                  <div className="flex items-start justify-between gap-4 border-b border-line px-6 py-4">
                    <div className="min-w-0">
                      <DialogPrimitive.Title className="text-[16px] font-bold tracking-tight text-ink">
                        {title}
                      </DialogPrimitive.Title>
                      {subtitle ? (
                        <DialogPrimitive.Description className="mt-1 text-[12.5px] text-ink-3">
                          {subtitle}
                        </DialogPrimitive.Description>
                      ) : null}
                    </div>
                    <DialogPrimitive.Close asChild>
                      <button
                        type="button"
                        aria-label="关闭弹窗"
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-ink-3 transition-colors hover:bg-subtle hover:text-ink"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </DialogPrimitive.Close>
                  </div>

                  <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>

                  {footer ? (
                    <div className="flex items-center justify-end gap-2.5 border-t border-line bg-subtle/40 px-6 py-3.5">
                      {footer}
                    </div>
                  ) : null}
                </motion.div>
              </div>
            </DialogPrimitive.Content>
          </DialogPrimitive.Portal>
        ) : null}
      </AnimatePresence>
    </DialogPrimitive.Root>
  );
}
