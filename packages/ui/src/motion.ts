/**
 * 会行 · HuiXing — Unified Apple-Grade Motion Language & 3-Tier Performance Governor
 * Single source of truth for springs, curves, durations, and hardware degradation.
 */
export type DeviceTier = 0 | 1 | 2;

export const EASING = {
  /** Core Apple HIG deceleration curve (drawers, sheets, view transitions) */
  apple: [0.32, 0.72, 0, 1] as const,
  /** Primary ease alias mapped to Apple curve for consistency */
  ease: [0.32, 0.72, 0, 1] as const,
  /** Crisp reveal & expansion deceleration */
  easeOut: [0.22, 1, 0.36, 1] as const,
  /** Fast exit acceleration */
  easeIn: [0.4, 0, 1, 1] as const,
  /** Legacy compatibility spring-like bezier */
  spring: [0.2, 0.9, 0.25, 1.02] as const,
  /** Gentle long-distance glide */
  glide: [0.16, 1, 0.3, 1] as const,
};

export const DURATION = {
  instant: 0.09,
  fast: 0.15,
  base: 0.22,
  slow: 0.32,
  reduced: 0.12,
} as const;

/**
 * Interruptible physical springs (Motion/React).
 * Inherit pointer velocity automatically and re-target cleanly mid-flight.
 */
export const SPRING = {
  /** Segmented tabs slider, tactile press rebound, checkboxes, badges, price bubbles */
  snappy: { type: "spring" as const, stiffness: 520, damping: 36, mass: 0.8 },
  /** Popovers, desktop modals, drawer handoff, toast capsule */
  smooth: { type: "spring" as const, stiffness: 360, damping: 32, mass: 0.9 },
  /** Animated numeric interpolation, progress fill, smooth collapsibles */
  gentle: { type: "spring" as const, stiffness: 240, damping: 28, mass: 1.0 },
  /** Mobile 3-detent sheet inertial snap */
  sheet: { type: "spring" as const, stiffness: 380, damping: 36, mass: 0.95 },
} as const;

export const TRANSITION = {
  fade: { duration: 0.16, ease: EASING.apple },
  reduced: { duration: 0.12, ease: EASING.apple },
  stage: { duration: 0.22, ease: EASING.apple },
  shake: {
    duration: 0.36,
    times: [0, 0.2, 0.4, 0.6, 0.8, 1] as number[],
    ease: "easeInOut" as const,
  },
};

export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function detectStartTier(): DeviceTier {
  if (typeof window === "undefined") return 1;
  if (prefersReducedMotion()) return 2;

  try {
    const c = document.createElement("canvas");
    const gl = c.getContext("webgl") || c.getContext("experimental-webgl");
    if (!gl) return 1;
    const ext = (gl as WebGLRenderingContext).getExtension("WEBGL_debug_renderer_info");
    const renderer = ext
      ? String((gl as WebGLRenderingContext).getParameter(ext.UNMASKED_RENDERER_WEBGL))
      : "";
    if (/swiftshader|llvmpipe|basic render|software/i.test(renderer)) return 1;
  } catch {
    return 1;
  }

  const cores = navigator.hardwareConcurrency || 8;
  const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory || 8;
  if (cores <= 2 || mem <= 2) return 1;
  return 0;
}

export function createRuntimeTierWatch(
  getTier: () => DeviceTier,
  setTier: (next: DeviceTier) => void
): (now: number) => void {
  const buf: number[] = [];
  let last = 0;
  const warmUntil = (typeof performance !== "undefined" ? performance.now() : 0) + 1200;

  return function onFrame(now: number) {
    if (last && now > warmUntil) {
      buf.push(now - last);
      if (buf.length >= 40) {
        const sorted = buf.slice().sort((a, b) => a - b);
        const median = sorted[20] ?? 16;
        buf.length = 0;
        const current = getTier();
        if (current === 0 && median > 24) setTier(1);
        else if (current === 1 && median > 45) setTier(2);
      }
    }
    last = now;
  };
}
