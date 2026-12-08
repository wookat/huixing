import React from "react";
import type { Metadata } from "next";
import { MotionConfig } from "motion/react";
import "./globals.css";
import "leaflet/dist/leaflet.css";
import { CCF_CATALOG_STATS, UNIVERSITY_CATALOG_STATS } from "@anchorpass/playbooks";
import { QueryProvider } from "@/lib/query-provider";
import { ThemeProvider } from "@/lib/theme-store";
import { TripProvider } from "@/lib/trip-store";
import { AppShellRouter } from "@/components/AppShellRouter";
import { FeedbackWidget } from "@/components/FeedbackWidget";
import { ToastHost } from "@/components/ToastHost";

export const metadata: Metadata = {
  metadataBase: new URL("https://huixing.zalize.com"),
  title: "会行 · HuiXing — 学术会议旅居与全流程出行平台",
  description: `覆盖 ${CCF_CATALOG_STATS.totalEditions} 届 CCF 与前沿国际学术会议及全国 ${UNIVERSITY_CATALOG_STATS.total.toLocaleString("en-US")} 所本科高校、港澳院校与科研院所：免费取消酒店实时比价、签证材料包与官方递签实时周期、出签机票与国内高德+海外双模地图、按天参会游玩排期与认证搭子。`,
};

const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem('hx-theme');var dark=t==='dark'||((!t||t==='system')&&window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches);if(t==='dark'||t==='light'){document.documentElement.dataset.theme=t;}if(dark){document.documentElement.classList.add('dark');}}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN" suppressHydrationWarning>
      <head>
        <meta name="color-scheme" content="light dark" />
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="bg-app text-ink antialiased">
        <MotionConfig reducedMotion="user">
          <QueryProvider>
            <ThemeProvider>
              <TripProvider>
                <AppShellRouter>{children}</AppShellRouter>
                <FeedbackWidget />
                <ToastHost />
              </TripProvider>
            </ThemeProvider>
          </QueryProvider>
        </MotionConfig>
      </body>
    </html>
  );
}
