"use client";

import React, { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import {
  animate,
  AnimatePresence,
  LayoutGroup,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useSpring,
} from "motion/react";
import { SPRING, TRANSITION } from "@anchorpass/ui";
import { useTheme, type ThemeMode } from "@/lib/theme-store";

/* =====================================================================
   1. AnimatedNumber — 0 React re-render spring number interpolation
   ===================================================================== */
interface AnimatedNumberProps {
  value: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  format?: (v: number) => string;
  className?: string;
  style?: React.CSSProperties;
}

export function AnimatedNumber({
  value,
  prefix = "",
  suffix = "",
  decimals = 0,
  format,
  className,
  style,
}: AnimatedNumberProps) {
  const reduced = useReducedMotion();
  const spanRef = useRef<HTMLSpanElement | null>(null);
  const mv = useMotionValue(value);
  const spring = useSpring(mv, SPRING.gentle);

  const renderText = useCallback(
    (n: number) => {
      if (format) return `${prefix}${format(n)}${suffix}`;
      if (decimals > 0) {
        return `${prefix}${n.toFixed(decimals)}${suffix}`;
      }
      return `${prefix}${Math.round(n).toLocaleString("en-US")}${suffix}`;
    },
    [decimals, format, prefix, suffix]
  );

  useEffect(() => {
    if (reduced) {
      mv.jump(value);
      spring.jump(value);
      if (spanRef.current) spanRef.current.textContent = renderText(value);
      return;
    }
    mv.set(value);
  }, [mv, reduced, renderText, spring, value]);

  useMotionValueEvent(spring, "change", (latest) => {
    if (spanRef.current) {
      spanRef.current.textContent = renderText(latest);
    }
  });

  return (
    <span ref={spanRef} className={className ? `num ${className}` : "num"} style={style}>
      {renderText(value)}
    </span>
  );
}

/* =====================================================================
   2. SlidingTabs — Apple UISegmentedControl / TabBar shared-element pill
   ===================================================================== */
export interface SlidingTabItem<T extends string> {
  id: T;
  label: React.ReactNode;
  disabled?: boolean;
}

interface SlidingTabsProps<T extends string> {
  items: ReadonlyArray<SlidingTabItem<T>>;
  value: T;
  onChange: (id: T) => void;
  layoutId?: string;
  variant?: "seg" | "chip";
  ariaLabel: string;
  autoScrollActive?: boolean;
  className?: string;
  style?: React.CSSProperties;
  buttonStyle?: React.CSSProperties;
}

export function SlidingTabs<T extends string>({
  items,
  value,
  onChange,
  layoutId,
  variant = "seg",
  ariaLabel,
  autoScrollActive = false,
  className,
  style,
  buttonStyle,
}: SlidingTabsProps<T>) {
  const autoId = useId();
  const resolvedId = layoutId ? `${layoutId}-${autoId}` : `hx-tabs-${autoId}`;
  const reduced = useReducedMotion();
  const activeBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!autoScrollActive || !activeBtnRef.current) return;
    activeBtnRef.current.scrollIntoView({
      behavior: reduced ? "auto" : "smooth",
      inline: "center",
      block: "nearest",
    });
  }, [autoScrollActive, reduced, value]);

  const isChip = variant === "chip";

  return (
    <LayoutGroup id={resolvedId}>
      <div
        role="group"
        aria-label={ariaLabel}
        className={className ?? (isChip ? undefined : "seg-group")}
        style={
          isChip
            ? { display: "flex", alignItems: "center", gap: 6, flexWrap: "nowrap", ...style }
            : style
        }
      >
        {items.map((item) => {
          const active = item.id === value;
          return (
            <button
              key={item.id}
              ref={active ? activeBtnRef : undefined}
              type="button"
              disabled={item.disabled}
              className={isChip ? "hx-chip" : "seg-btn"}
              data-active={active}
              data-sliding="true"
              onClick={() => onChange(item.id)}
              style={{
                position: "relative",
                ...buttonStyle,
              }}
            >
              {active ? (
                <motion.span
                  layoutId={`${resolvedId}-indicator`}
                  className={isChip ? "hx-sliding-pill-brand" : "hx-sliding-pill"}
                  transition={reduced ? TRANSITION.reduced : SPRING.snappy}
                  aria-hidden="true"
                />
              ) : null}
              <span style={{ position: "relative", zIndex: 1 }}>{item.label}</span>
            </button>
          );
        })}
      </div>
    </LayoutGroup>
  );
}

/* =====================================================================
   3. Collapsible — Zero-reflow CSS Grid 0fr -> 1fr + smooth opacity
   ===================================================================== */
interface CollapsibleProps {
  open: boolean;
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}

export function Collapsible({ open, children, className, style }: CollapsibleProps) {
  return (
    <div
      className={className ? `fold-grid ${className}` : "fold-grid"}
      data-open={open}
      aria-hidden={!open}
      style={{
        pointerEvents: open ? "auto" : "none",
        ...style,
      }}
    >
      <div className="fold-inner">{children}</div>
    </div>
  );
}

/* =====================================================================
   4. AnimatedCheck — Tactile spring checkmark with native a11y input
   ===================================================================== */
interface AnimatedCheckProps {
  checked: boolean;
  onChange: () => void;
  label: React.ReactNode;
  id?: string;
  strikethrough?: boolean;
  style?: React.CSSProperties;
}

export function AnimatedCheck({
  checked,
  onChange,
  label,
  id,
  strikethrough = true,
  style,
}: AnimatedCheckProps) {
  const reduced = useReducedMotion();

  return (
    <label
      htmlFor={id}
      style={{
        display: "flex",
        alignItems: "flex-start",
        gap: 10,
        cursor: "pointer",
        userSelect: "none",
        ...style,
      }}
    >
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={onChange}
        style={{
          position: "absolute",
          opacity: 0,
          width: 1,
          height: 1,
          pointerEvents: "none",
        }}
      />
      <motion.span
        aria-hidden="true"
        animate={
          reduced
            ? { scale: 1 }
            : checked
              ? { scale: [1, 0.86, 1.06, 1] }
              : { scale: 1 }
        }
        transition={reduced ? TRANSITION.reduced : { duration: 0.24, ease: [0.32, 0.72, 0, 1] }}
        style={{
          width: 18,
          height: 18,
          marginTop: 2,
          borderRadius: 6,
          border: `1.5px solid ${checked ? "var(--brand)" : "var(--border-strong)"}`,
          background: checked ? "var(--brand)" : "var(--bg-surface)",
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          flexShrink: 0,
          transition: "background-color var(--dur-fast) var(--ease-apple), border-color var(--dur-fast) var(--ease-apple)",
        }}
      >
        <svg width="12" height="12" viewBox="0 0 14 14" fill="none">
          <motion.path
            d="M2.6 7.3L5.6 10.3L11.4 3.8"
            stroke="var(--p-white)"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={false}
            animate={{ pathLength: checked ? 1 : 0, opacity: checked ? 1 : 0 }}
            transition={reduced ? TRANSITION.reduced : { duration: 0.19, ease: [0.22, 1, 0.36, 1] }}
          />
        </svg>
      </motion.span>
      <span
        style={{
          fontSize: 13.5,
          lineHeight: 1.55,
          color: checked ? "var(--ink-3)" : "var(--ink)",
          textDecoration: checked && strikethrough ? "line-through" : "none",
          transition: "color var(--dur-fast) var(--ease-apple), opacity var(--dur-fast) var(--ease-apple)",
        }}
      >
        {label}
      </span>
    </label>
  );
}

/* =====================================================================
   5. StatusPill — Smooth micro-morph for compliance / state badges
   ===================================================================== */
interface StatusPillProps {
  statusKey: string;
  tone: "ok" | "accent" | "warn" | "err" | "brand" | "info" | "neutral";
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}

export function StatusPill({ statusKey, tone, children, className, style }: StatusPillProps) {
  const reduced = useReducedMotion();
  return (
    <motion.span
      key={statusKey}
      initial={reduced ? { opacity: 0.7 } : { opacity: 0.75, scale: 0.93 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={reduced ? TRANSITION.reduced : SPRING.snappy}
      className={`badge badge-${tone}${className ? ` ${className}` : ""}`}
      style={style}
    >
      {children}
    </motion.span>
  );
}

/* =====================================================================
   6. PageStageTransition — Directional horizontal cross-slide for tabs/views
   ===================================================================== */
interface PageStageTransitionProps {
  transitionKey: string | number;
  direction?: 1 | -1 | 0;
  children: React.ReactNode;
  style?: React.CSSProperties;
}

export function PageStageTransition({
  transitionKey,
  direction = 0,
  children,
  style,
}: PageStageTransitionProps) {
  const reduced = useReducedMotion();
  const offset = reduced || direction === 0 ? 0 : direction * 14;

  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={transitionKey}
        initial={{ opacity: 0, x: offset }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: -offset * 0.6 }}
        transition={reduced ? TRANSITION.reduced : TRANSITION.stage}
        style={style}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
}

/* =====================================================================
   7. InlineSpinner & LoadingButton & ChevronIcon & ShakeBlock
   ===================================================================== */
export function InlineSpinner({ size = 14 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      className="hx-spinner"
      aria-hidden="true"
      style={{ flexShrink: 0 }}
    >
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.25" strokeWidth="2.6" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  );
}

export function ChevronIcon({ open, size = 13 }: { open: boolean; size?: number }) {
  return (
    <span className="hx-chevron" data-open={open} aria-hidden="true">
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <path d="m6 9 6 6 6-6" />
      </svg>
    </span>
  );
}

interface LoadingButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  loading?: boolean;
  loadingLabel?: string;
}

export function LoadingButton({
  loading = false,
  loadingLabel,
  disabled,
  children,
  className = "btn btn-primary",
  style,
  ...rest
}: LoadingButtonProps) {
  return (
    <button
      {...rest}
      disabled={disabled || loading}
      aria-busy={loading}
      className={className}
      style={{
        display: "inline-grid",
        placeItems: "center",
        ...style,
      }}
    >
      <span
        style={{
          gridArea: "1 / 1",
          visibility: loading ? "hidden" : "visible",
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 6,
        }}
      >
        {children}
      </span>
      <span
        style={{
          gridArea: "1 / 1",
          visibility: loading ? "visible" : "hidden",
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 6,
        }}
      >
        <InlineSpinner size={14} />
        {loadingLabel ? <span>{loadingLabel}</span> : null}
      </span>
    </button>
  );
}

export function ErrorShakeAlert({
  message,
  shakeKey,
}: {
  message: string;
  shakeKey: number;
}) {
  const reduced = useReducedMotion();
  return (
    <Collapsible open={Boolean(message)}>
      {message ? (
        <motion.div
          key={shakeKey}
          role="alert"
          initial={reduced ? { opacity: 0 } : { opacity: 0, x: 0 }}
          animate={reduced ? { opacity: 1 } : { opacity: 1, x: [0, -6, 6, -4, 4, 0] }}
          transition={reduced ? TRANSITION.reduced : TRANSITION.shake}
          style={{
            padding: "8px 11px",
            borderRadius: "var(--r-sm)",
            background: "var(--err-bg)",
            border: "1px solid var(--err-border)",
            color: "var(--err-ink)",
            fontSize: 12.5,
            lineHeight: 1.5,
          }}
        >
          {message}
        </motion.div>
      ) : null}
    </Collapsible>
  );
}

/* =====================================================================
   8. ThemeSwitcher & Compact ThemeToggleButton (Light / Dark / System)
   ===================================================================== */
const THEME_OPTIONS: ReadonlyArray<SlidingTabItem<ThemeMode>> = [
  { id: "system", label: "跟随系统" },
  { id: "light", label: "浅色" },
  { id: "dark", label: "深色" },
];

export function ThemeSwitcher({ layoutId = "hx-theme-seg" }: { layoutId?: string }) {
  const { mode, setMode } = useTheme();
  return (
    <SlidingTabs
      items={THEME_OPTIONS}
      value={mode}
      onChange={setMode}
      layoutId={layoutId}
      ariaLabel="界面外观深浅色切换"
    />
  );
}

export function ThemeToggleButton({ className = "btn btn-sm btn-ghost", style }: { className?: string; style?: React.CSSProperties }) {
  const { mode, resolvedTheme, cycleMode } = useTheme();
  const label = mode === "system" ? "外观：跟随系统（点击切换深浅色）" : mode === "dark" ? "外观：深色模式（点击切回系统）" : "外观：浅色模式（点击切深色）";

  return (
    <button
      type="button"
      onClick={cycleMode}
      aria-label={label}
      title={label}
      className={className}
      style={{ padding: "0 9px", ...style }}
    >
      <AnimatePresence mode="wait" initial={false}>
        {resolvedTheme === "dark" ? (
          <motion.svg
            key="moon"
            width="15"
            height="15"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={{ opacity: 0, rotate: -35, scale: 0.8 }}
            animate={{ opacity: 1, rotate: 0, scale: 1 }}
            exit={{ opacity: 0, rotate: 35, scale: 0.8 }}
            transition={TRANSITION.reduced}
            aria-hidden="true"
          >
            <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
          </motion.svg>
        ) : (
          <motion.svg
            key="sun"
            width="15"
            height="15"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            initial={{ opacity: 0, rotate: 35, scale: 0.8 }}
            animate={{ opacity: 1, rotate: 0, scale: 1 }}
            exit={{ opacity: 0, rotate: -35, scale: 0.8 }}
            transition={TRANSITION.reduced}
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="4.5" />
            <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
          </motion.svg>
        )}
      </AnimatePresence>
    </button>
  );
}

/* =====================================================================
   9. MobileDetentSheet — 60fps GPU translateY 3-Detent Apple Maps Sheet
      • Zero height reflow (fixed full height + GPU transform)
      • Real-time pointer/touch drag + rubber-band resistance
      • Velocity-projected inertial spring snap + mid-flight interruption
      • Zero conflict with inner body scrolling (scrollTop === 0 handoff)
      • Keeps children mounted in mini mode (never loses scroll position)
   ===================================================================== */
export type SheetDetent = "mini" | "half" | "full";

interface MobileDetentSheetProps {
  mode: SheetDetent;
  onModeChange: (mode: SheetDetent) => void;
  title: string;
  isMainActive?: boolean;
  miniPreview: React.ReactNode;
  children: React.ReactNode;
}

const SHEET_DETENT_ITEMS: ReadonlyArray<SlidingTabItem<SheetDetent>> = [
  { id: "mini", label: "看全图" },
  { id: "half", label: "半屏" },
  { id: "full", label: "全屏" },
];

export function MobileDetentSheet({
  mode,
  onModeChange,
  title,
  isMainActive = false,
  miniPreview,
  children,
}: MobileDetentSheetProps) {
  const reduced = useReducedMotion();
  const sheetRef = useRef<HTMLElement | null>(null);
  const bodyRef = useRef<HTMLElement | null>(null);
  const [fullH, setFullH] = useState<number>(0);
  const y = useMotionValue(260);
  const draggingRef = useRef(false);
  const handledByDragModeRef = useRef<SheetDetent | null>(null);
  const measuredOnceRef = useRef(false);
  const touchSessionRef = useRef<{
    active: boolean;
    source: "head" | "body";
    startX: number;
    startY: number;
    startSheetY: number;
    lastY: number;
    lastTime: number;
    velocityY: number;
    claimed: boolean;
  }>({
    active: false,
    source: "head",
    startX: 0,
    startY: 0,
    startSheetY: 0,
    lastY: 0,
    lastTime: 0,
    velocityY: 0,
    claimed: false,
  });

  // Measure actual fixed full height without per-frame layout reads
  useLayoutEffect(() => {
    const el = sheetRef.current;
    if (!el) return;
    const measure = () => {
      const h = el.getBoundingClientRect().height;
      if (h > 120) setFullH(h);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    window.addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);

  const snapYFor = useCallback(
    (m: SheetDetent): number => {
      const effectiveH = fullH > 120 ? fullH : 640;
      const miniVisible = 136;
      const halfVisible = Math.min(effectiveH - 72, Math.max(miniVisible + 120, Math.round(effectiveH * 0.56)));
      if (m === "full") return 0;
      if (m === "half") return Math.max(0, effectiveH - halfVisible);
      return Math.max(0, effectiveH - miniVisible);
    },
    [fullH]
  );

  // Animate smoothly to target detent ONLY after real height is measured, and never clobber velocity-inherited drag snaps
  useEffect(() => {
    if (fullH <= 120 || draggingRef.current) return;
    const target = snapYFor(mode);
    if (!measuredOnceRef.current || reduced) {
      measuredOnceRef.current = true;
      handledByDragModeRef.current = null;
      y.jump(target);
      return;
    }
    if (handledByDragModeRef.current === mode) {
      handledByDragModeRef.current = null;
      return;
    }
    const controls = animate(y, target, SPRING.sheet);
    return () => controls.stop();
  }, [fullH, mode, reduced, snapYFor, y]);

  const finishDrag = useCallback(
    (velocityY: number) => {
      const curY = y.get();
      const yFull = snapYFor("full");
      const yHalf = snapYFor("half");
      const yMini = snapYFor("mini");

      // Apple-style velocity projection (~180ms inertia horizon)
      const projected = curY + velocityY * 0.18;
      const candidates: Array<{ m: SheetDetent; val: number }> = [
        { m: "full", val: yFull },
        { m: "half", val: yHalf },
        { m: "mini", val: yMini },
      ];
      candidates.sort((a, b) => Math.abs(a.val - projected) - Math.abs(b.val - projected));
      const best = candidates[0]!;

      draggingRef.current = false;
      if (reduced) {
        y.jump(best.val);
      } else {
        animate(y, best.val, { ...SPRING.sheet, velocity: velocityY });
      }
      if (best.m !== mode) {
        handledByDragModeRef.current = best.m;
        onModeChange(best.m);
      }
    },
    [mode, onModeChange, reduced, snapYFor, y]
  );

  const applyRubberBand = useCallback(
    (rawY: number) => {
      const minY = 0;
      const maxY = snapYFor("mini");
      if (rawY < minY) return rawY * 0.22;
      if (rawY > maxY) return maxY + (rawY - maxY) * 0.22;
      return rawY;
    },
    [snapYFor]
  );

  // Pointer drag on header/grabber (works seamlessly on touch + mouse)
  const onHeadPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    // Allow clicks on segmented buttons inside header without hijacking
    if ((e.target as HTMLElement).closest("button")) return;
    y.stop();
    draggingRef.current = true;
    touchSessionRef.current = {
      active: true,
      source: "head",
      startX: e.clientX,
      startY: e.clientY,
      startSheetY: y.get(),
      lastY: e.clientY,
      lastTime: performance.now(),
      velocityY: 0,
      claimed: true,
    };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const onHeadPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const s = touchSessionRef.current;
    if (!s.active || s.source !== "head") return;
    const now = performance.now();
    const dt = Math.max(1, now - s.lastTime);
    const instVel = ((e.clientY - s.lastY) / dt) * 1000;
    s.velocityY = s.velocityY * 0.35 + instVel * 0.65;
    s.lastY = e.clientY;
    s.lastTime = now;

    const nextY = applyRubberBand(s.startSheetY + (e.clientY - s.startY));
    y.set(nextY);
  };

  const onHeadPointerUp = () => {
    const s = touchSessionRef.current;
    if (!s.active || s.source !== "head") return;
    s.active = false;
    finishDrag(s.velocityY);
  };

  // Native touch handoff on scrollable body:
  // If sheet is NOT full, or if full AND body.scrollTop <= 0 pulling downward -> claim sheet drag!
  useEffect(() => {
    const bodyEl = bodyRef.current;
    if (!bodyEl) return;

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length !== 1) return;
      const t = e.touches[0]!;
      touchSessionRef.current = {
        active: true,
        source: "body",
        startX: t.clientX,
        startY: t.clientY,
        startSheetY: y.get(),
        lastY: t.clientY,
        lastTime: performance.now(),
        velocityY: 0,
        claimed: false,
      };
    };

    const onTouchMove = (e: TouchEvent) => {
      const s = touchSessionRef.current;
      if (!s.active || s.source !== "body" || e.touches.length !== 1) return;
      const t = e.touches[0]!;
      const dx = t.clientX - s.startX;
      const dy = t.clientY - s.startY;
      const atTop = bodyEl.scrollTop <= 1;

      if (!s.claimed) {
        // Decide gesture owner after 6px deadzone; immediately release horizontal swipes (e.g. stage tabs / chip rows)
        if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
        if (Math.abs(dx) > Math.abs(dy)) {
          s.active = false;
          return;
        }
        const pullingDownFromTop = dy > 0 && atTop;
        const pushingUpWhileNotFull = dy < 0 && y.get() > 2;
        const pullingDownWhileNotFull = dy > 0 && y.get() > 2 && atTop;
        if (pullingDownFromTop || pushingUpWhileNotFull || pullingDownWhileNotFull) {
          s.claimed = true;
          draggingRef.current = true;
          y.stop();
          s.startY = t.clientY;
          s.startSheetY = y.get();
          s.lastY = t.clientY;
          s.lastTime = performance.now();
        } else {
          // Hand off entirely to native inner scroll
          s.active = false;
          return;
        }
      }

      if (s.claimed) {
        if (e.cancelable) e.preventDefault();
        const now = performance.now();
        const dt = Math.max(1, now - s.lastTime);
        const instVel = ((t.clientY - s.lastY) / dt) * 1000;
        s.velocityY = s.velocityY * 0.35 + instVel * 0.65;
        s.lastY = t.clientY;
        s.lastTime = now;

        const nextY = applyRubberBand(s.startSheetY + (t.clientY - s.startY));
        y.set(nextY);
      }
    };

    const onTouchEnd = () => {
      const s = touchSessionRef.current;
      if (!s.active || s.source !== "body") return;
      const wasClaimed = s.claimed;
      s.active = false;
      s.claimed = false;
      if (wasClaimed) {
        finishDrag(s.velocityY);
      }
    };

    bodyEl.addEventListener("touchstart", onTouchStart, { passive: true });
    bodyEl.addEventListener("touchmove", onTouchMove, { passive: false });
    bodyEl.addEventListener("touchend", onTouchEnd, { passive: true });
    bodyEl.addEventListener("touchcancel", onTouchEnd, { passive: true });
    return () => {
      bodyEl.removeEventListener("touchstart", onTouchStart);
      bodyEl.removeEventListener("touchmove", onTouchMove);
      bodyEl.removeEventListener("touchend", onTouchEnd);
      bodyEl.removeEventListener("touchcancel", onTouchEnd);
    };
  }, [applyRubberBand, finishDrag, y]);

  return (
    <motion.section
      ref={sheetRef}
      className="hx-mobile-sheet"
      data-mode={mode}
      aria-label="移动端内容抽屉"
      style={{ y }}
    >
      <div
        className="hx-mobile-sheet-head"
        onPointerDown={onHeadPointerDown}
        onPointerMove={onHeadPointerMove}
        onPointerUp={onHeadPointerUp}
        onPointerCancel={onHeadPointerUp}
      >
        <div className="hx-sheet-grabber" />
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
          <strong
            style={{
              fontSize: 13.5,
              color: "var(--ink)",
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
            }}
          >
            {title}
          </strong>
          <SlidingTabs
            items={SHEET_DETENT_ITEMS}
            value={mode}
            onChange={onModeChange}
            layoutId="hx-mobile-detent-seg"
            ariaLabel="抽屉高度切换"
            buttonStyle={{ padding: "3px 9px", fontSize: 11.5 }}
          />
        </div>
      </div>

      <main
        ref={bodyRef}
        id={isMainActive ? "main-content" : undefined}
        className="hx-mobile-sheet-body"
        style={{ overflowY: mode === "mini" ? "hidden" : "auto" }}
      >
        <AnimatePresence initial={false}>
          {mode === "mini" ? (
            <motion.div
              key="mini-bar"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={TRANSITION.fade}
              style={{
                position: "absolute",
                inset: "10px 14px auto 14px",
                zIndex: 2,
                background: "var(--bg-app)",
              }}
            >
              {miniPreview}
            </motion.div>
          ) : null}
        </AnimatePresence>

        {/* Keep children mounted across mini/half/full so list scroll position is never lost */}
        <div
          style={{
            opacity: mode === "mini" ? 0 : 1,
            pointerEvents: mode === "mini" ? "none" : "auto",
            transition: "opacity var(--dur-fast) var(--ease-apple)",
          }}
        >
          {children}
        </div>
      </main>
    </motion.section>
  );
}
