"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, CreditCard, Menu, Moon, Sun, User, Users, X } from "lucide-react";
import { LayoutGroup, motion, useReducedMotion } from "motion/react";
import { BrandMark, SPRING, TRANSITION } from "@anchorpass/ui";
import { Collapsible } from "@/components/MotionPrimitives";
import { Button } from "@/components/ui/button";
import { useTheme } from "@/lib/theme-store";
import { useTrip } from "@/lib/trip-store";
import { cn } from "@/lib/cn";

export function SiteHeader() {
  const pathname = usePathname() || "/";
  const { auth, intent } = useTrip();
  const { resolvedTheme, cycleMode } = useTheme();
  const reduced = useReducedMotion();
  const [menuOpen, setMenuOpen] = useState(false);

  const confId = intent.conferenceId || "aaai-2027";
  const matesHref = `/c/${confId}/mates`;
  const cardsHref = `/c/${confId}/cards`;

  const navLinks: Array<{
    href: string;
    label: string;
    active: boolean;
    icon?: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  }> = [
    { href: "/", label: "首页", active: pathname === "/" },
    { href: "/conferences", label: "CCF 会议", active: pathname.startsWith("/conferences") },
    {
      href: "/universities",
      label: "高校名录",
      active: pathname.startsWith("/universities") || pathname.startsWith("/wiki/policies"),
    },
    {
      href: matesHref,
      label: "搭子互助",
      active: pathname.endsWith("/mates"),
      icon: Users,
    },
    {
      href: cardsHref,
      label: "外币卡",
      active: pathname.endsWith("/cards") || pathname.startsWith("/wiki/finance"),
      icon: CreditCard,
    },
    { href: "/my", label: "我的档案", active: pathname === "/my" },
    { href: "/start", label: "快速定制", active: pathname === "/start" },
  ];

  return (
    <header className="sticky top-0 z-50 border-b border-line bg-surface/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between gap-2 px-4 sm:gap-3 sm:px-5">
        {/* Brand */}
        <Link
          href="/"
          className="hx-tactile flex shrink-0 items-center gap-2 text-ink no-underline sm:gap-2.5"
        >
          <BrandMark size={30} />
          <div className="flex items-baseline gap-1.5">
            <span className="text-[16.5px] font-bold tracking-tight text-ink sm:text-[17px]">会行</span>
            <span className="hidden text-[12px] font-medium text-ink-3 sm:inline">HuiXing</span>
          </div>
        </Link>

        {/* Direct Mobile / Tablet Quick Pills so 搭子互助 & 外币卡 are visible in the top bar without logging in or opening menu */}
        <div className="flex items-center gap-1.5 lg:hidden" aria-label="快捷入口">
          <Link
            href={matesHref}
            className={cn(
              "hx-tactile inline-flex h-8 items-center gap-1 whitespace-nowrap rounded-lg px-2.5 text-[12.5px] font-semibold no-underline transition-colors",
              pathname.endsWith("/mates")
                ? "bg-brand-soft text-brand"
                : "bg-subtle/80 text-ink hover:bg-subtle"
            )}
          >
            <Users className="h-3.5 w-3.5 shrink-0 text-brand" strokeWidth={2} />
            <span>搭子互助</span>
          </Link>
          <Link
            href={cardsHref}
            className={cn(
              "hx-tactile inline-flex h-8 items-center gap-1 whitespace-nowrap rounded-lg px-2.5 text-[12.5px] font-semibold no-underline transition-colors",
              pathname.endsWith("/cards")
                ? "bg-brand-soft text-brand"
                : "bg-subtle/80 text-ink hover:bg-subtle"
            )}
          >
            <CreditCard className="h-3.5 w-3.5 shrink-0 text-brand" strokeWidth={2} />
            <span>外币卡</span>
          </Link>
        </div>

        {/* Desktop Nav */}
        <LayoutGroup id="hx-v3-site-nav">
          <nav className="hidden items-center gap-0.5 lg:flex xl:gap-1" aria-label="官网导航">
            {navLinks.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "relative inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-2 text-[13.5px] no-underline transition-colors duration-150 xl:px-3 xl:text-[14px]",
                    item.active ? "font-semibold text-brand" : "font-medium text-ink-2 hover:text-ink"
                  )}
                >
                  {item.active ? (
                    <motion.span
                      layoutId="hx-v3-site-pill"
                      transition={reduced ? TRANSITION.reduced : SPRING.snappy}
                      aria-hidden="true"
                      className="absolute inset-0 rounded-lg bg-brand-soft"
                    />
                  ) : null}
                  {Icon ? (
                    <Icon
                      className={cn(
                        "relative z-10 h-3.5 w-3.5 shrink-0",
                        item.active ? "text-brand" : "text-ink-3"
                      )}
                      strokeWidth={1.9}
                    />
                  ) : null}
                  <span className="relative z-10">{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </LayoutGroup>

        {/* Actions */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <Button
            variant="ghost"
            size="icon"
            onClick={cycleMode}
            aria-label={resolvedTheme === "dark" ? "切换浅色模式" : "切换深色模式"}
            title="切换深浅外观"
          >
            {resolvedTheme === "dark" ? (
              <Sun className="h-4 w-4 text-ink-2" strokeWidth={1.75} />
            ) : (
              <Moon className="h-4 w-4 text-ink-2" strokeWidth={1.75} />
            )}
          </Button>

          <Link
            href="/auth"
            className={cn(
              "hidden h-9 items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 text-[13.5px] font-medium no-underline transition-colors sm:inline-flex xl:px-3",
              auth.authenticated && auth.eduVerified
                ? "bg-ok-bg/70 font-semibold text-ok hover:bg-ok-bg"
                : "text-ink-2 hover:bg-subtle hover:text-ink"
            )}
          >
            {auth.authenticated && auth.eduVerified ? (
              <span className="h-2 w-2 rounded-full bg-ok" aria-hidden="true" />
            ) : (
              <User className="h-4 w-4" strokeWidth={1.75} />
            )}
            <span className="max-w-[96px] truncate">
              {auth.authenticated && auth.eduVerified
                ? auth.schoolShortZh || "已认证"
                : "校邮登录"}
            </span>
          </Link>

          <Link
            href={`/c/${confId}`}
            className="hx-tactile hidden h-9 items-center gap-1.5 whitespace-nowrap rounded-[10px] bg-brand px-3.5 text-[13.5px] font-semibold text-white no-underline shadow-[0_1px_2px_rgba(0,108,228,0.2)] hover:bg-brand-hover sm:inline-flex"
          >
            <span>进入工作台</span>
            <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} />
          </Link>

          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            aria-label={menuOpen ? "收起菜单" : "展开菜单"}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((v) => !v)}
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </Button>
        </div>
      </div>

      {/* Mobile Nav Collapse */}
      <Collapsible open={menuOpen}>
        <nav
          aria-label="移动端导航"
          className="flex flex-wrap items-center gap-2 border-t border-line bg-surface px-5 py-3.5 lg:hidden"
        >
          {navLinks.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMenuOpen(false)}
              className={cn(
                "rounded-full px-3.5 py-1.5 text-[13px] font-medium no-underline transition-colors",
                item.active ? "bg-brand text-white" : "bg-subtle text-ink-2"
              )}
            >
              {item.label}
            </Link>
          ))}
          <Link
            href={`/c/${confId}`}
            onClick={() => setMenuOpen(false)}
            className="rounded-full bg-brand px-4 py-1.5 text-[13px] font-semibold text-white no-underline"
          >
            进入工作台
          </Link>
          <Link
            href="/auth"
            onClick={() => setMenuOpen(false)}
            className={cn(
              "rounded-full border px-3.5 py-1.5 text-[13px] font-medium no-underline",
              auth.authenticated && auth.eduVerified
                ? "border-ok-border bg-ok-bg text-ok font-semibold"
                : "border-line-strong bg-surface text-ink"
            )}
          >
            {auth.authenticated && auth.eduVerified
              ? `${auth.schoolShortZh || "已认证"}`
              : "校邮登录"}
          </Link>
        </nav>
      </Collapsible>
    </header>
  );
}
