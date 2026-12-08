"use client";

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { createRuntimeTierWatch, detectStartTier, type DeviceTier } from "@anchorpass/ui";

export type ThemeMode = "system" | "light" | "dark";
export type ResolvedTheme = "light" | "dark";

interface ThemeContextValue {
  mode: ThemeMode;
  resolvedTheme: ResolvedTheme;
  setMode: (next: ThemeMode) => void;
  cycleMode: () => void;
  perfTier: DeviceTier;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);
const STORAGE_KEY = "hx-theme";

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [mode, setModeState] = useState<ThemeMode>("system");
  const [systemDark, setSystemDark] = useState<boolean>(false);
  const [perfTier, setPerfTier] = useState<DeviceTier>(0);
  const switchTimerRef = useRef<number | null>(null);
  const perfTierRef = useRef<DeviceTier>(0);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    setSystemDark(mq.matches);

    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved === "light" || saved === "dark" || saved === "system") {
        setModeState(saved);
      }
    } catch {
      // Ignore storage restrictions
    }

    const onChange = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  const resolvedTheme: ResolvedTheme =
    mode === "system" ? (systemDark ? "dark" : "light") : mode;

  // Sync both `data-theme` and `.dark` class so Tailwind v4 dark:* + CSS tokens stay 100% deterministic
  useEffect(() => {
    const root = document.documentElement;
    if (mode === "light" || mode === "dark") {
      root.dataset.theme = mode;
    } else {
      delete root.dataset.theme;
    }
    root.classList.toggle("dark", resolvedTheme === "dark");
  }, [mode, resolvedTheme]);

  // 3-Tier hardware governor
  useEffect(() => {
    const initial = detectStartTier();
    perfTierRef.current = initial;
    setPerfTier(initial);
    document.documentElement.dataset.perfTier = String(initial);

    if (initial >= 2) return;

    let rafId = 0;
    const endWatch = performance.now() + 5000;
    const watcher = createRuntimeTierWatch(
      () => perfTierRef.current,
      (next) => {
        perfTierRef.current = next;
        setPerfTier(next);
        document.documentElement.dataset.perfTier = String(next);
      }
    );

    const tick = (now: number) => {
      watcher(now);
      if (now < endWatch && perfTierRef.current < 2) {
        rafId = window.requestAnimationFrame(tick);
      }
    };
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const setMode = useCallback((next: ThemeMode) => {
    const root = document.documentElement;
    root.dataset.themeSwitching = "true";
    if (switchTimerRef.current) window.clearTimeout(switchTimerRef.current);
    switchTimerRef.current = window.setTimeout(() => {
      delete root.dataset.themeSwitching;
      switchTimerRef.current = null;
    }, 260);

    setModeState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore
    }
  }, []);

  const cycleMode = useCallback(() => {
    setMode(mode === "system" ? (systemDark ? "light" : "dark") : mode === "light" ? "dark" : "system");
  }, [mode, setMode, systemDark]);

  return (
    <ThemeContext.Provider value={{ mode, resolvedTheme, setMode, cycleMode, perfTier }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    return {
      mode: "system" as ThemeMode,
      resolvedTheme: "light" as ResolvedTheme,
      setMode: () => {},
      cycleMode: () => {},
      perfTier: 0 as DeviceTier,
    };
  }
  return ctx;
}
