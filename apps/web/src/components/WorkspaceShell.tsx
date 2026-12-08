"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams, usePathname, useRouter } from "next/navigation";
import {
  CalendarCheck,
  Check,
  ChevronDown,
  Clock,
  CreditCard,
  FolderKanban,
  MapPin,
  Moon,
  Plane,
  Sun,
  User,
  Users,
} from "lucide-react";
import { LayoutGroup, motion, useReducedMotion } from "motion/react";
import {
  CCF_CATALOG,
  CCF_CATALOG_STATS,
  CONFERENCES,
  resolveConferencePlaybook,
  UNIVERSITY_CATALOG_STATS,
} from "@anchorpass/playbooks";
import { BrandMark, SPRING, TRANSITION } from "@anchorpass/ui";
import { AdaptiveModal } from "@/components/AdaptiveModal";
import { PageStageTransition } from "@/components/MotionPrimitives";
import { VisaStatusToggle } from "@/components/VisaStatusToggle";
import { Button } from "@/components/ui/button";
import { CampusSelectorPills, CityCombobox, ConferenceCombobox, SchoolCombobox } from "@/components/ui/combobox";
import { AppleSwitch } from "@/components/ui/switch";
import { useTheme } from "@/lib/theme-store";
import { useTrip } from "@/lib/trip-store";
import { cn } from "@/lib/cn";

function getWindowOrder(pathname: string): number {
  if (pathname.endsWith("/visa")) return 1;
  if (pathname.endsWith("/trip")) return 2;
  if (pathname.endsWith("/plan")) return 3;
  if (pathname.endsWith("/mates")) return 4;
  if (pathname.endsWith("/cards")) return 5;
  return 0;
}

export function WorkspaceShell({ children }: { children: React.ReactNode }) {
  const params = useParams<{ conf?: string }>();
  const pathname = usePathname() || "/";
  const router = useRouter();
  const reduced = useReducedMotion();
  const { resolvedTheme, cycleMode } = useTheme();

  const { auth, intent, updateIntent, selectUniversity, selectCampus, visaStatus, setVisaStatus, ctx, showToast } = useTrip();
  const [switcherOpen, setSwitcherOpen] = useState(false);

  const currentOrder = getWindowOrder(pathname);
  const prevOrderRef = useRef<number>(currentOrder);
  const stageDirection: 1 | -1 | 0 =
    currentOrder > prevOrderRef.current ? 1 : currentOrder < prevOrderRef.current ? -1 : 0;
  useEffect(() => {
    prevOrderRef.current = currentOrder;
  }, [currentOrder]);

  useEffect(() => {
    if (params?.conf && params.conf !== intent.conferenceId) {
      const valid =
        CONFERENCES.some((c) => c.id === params.conf) ||
        CCF_CATALOG.some((c) => c.id === params.conf);
      if (valid) updateIntent({ conferenceId: params.conf });
    }
  }, [params?.conf, intent.conferenceId, updateIntent]);

  const confId = intent.conferenceId;
  const hasUsVisa = intent.visasHeld.includes("US");
  const needsVisa = !ctx.isDomesticChina && !ctx.isOnlineOrTbd && !ctx.isVisaFreeCountry;
  const isVisaApproved = needsVisa && visaStatus === "approved";

  const windowTabs = [
    {
      num: "1",
      href: `/c/${confId}`,
      label: "备料与预算",
      mobileLabel: "备料",
      icon: CalendarCheck,
      done: false,
      active:
        pathname === `/c/${confId}` ||
        pathname.endsWith("/prep") ||
        pathname.endsWith("/budget"),
    },
    {
      num: "2",
      href: `/c/${confId}/visa`,
      label: isVisaApproved ? "递签(已办)" : "递签与等待",
      mobileLabel: isVisaApproved ? "已出签" : "递签",
      icon: Clock,
      done: isVisaApproved,
      active: pathname.endsWith("/visa") || pathname.startsWith("/wiki/visa"),
    },
    {
      num: "3",
      href: `/c/${confId}/trip`,
      label: "定票与路线",
      mobileLabel: "定票",
      icon: Plane,
      done: false,
      active: pathname.endsWith("/trip"),
    },
    {
      num: "4",
      href: `/c/${confId}/plan`,
      label: "参会与游玩",
      mobileLabel: "参会",
      icon: MapPin,
      done: false,
      active: pathname.endsWith("/plan"),
    },
  ];

  const utilTabs = [
    {
      href: `/c/${confId}/mates`,
      label: "搭子互助",
      mobileLabel: "搭子",
      icon: Users,
      active: pathname.endsWith("/mates"),
    },
    {
      href: `/c/${confId}/cards`,
      label: "外币卡",
      mobileLabel: "外币卡",
      icon: CreditCard,
      active: pathname.endsWith("/cards") || pathname.startsWith("/wiki/finance"),
    },
  ];

  const switchConference = (nextConf: string) => {
    if (nextConf === intent.conferenceId) return;
    const prevConf = intent.conferenceId;
    const prevShort = ctx.conference.shortName;
    updateIntent({ conferenceId: nextConf });
    if (pathname.startsWith("/c/")) {
      const segs = pathname.split("/");
      const sub = segs[3] ? `/${segs[3]}` : "";
      router.push(`/c/${nextConf}${sub}`);
    } else {
      router.push(`/c/${nextConf}`);
    }
    const target = resolveConferencePlaybook(nextConf);
    showToast(`已切换至 ${target.shortName} · ${target.cityZh}`, {
      label: `切回 ${prevShort}`,
      action: () => {
        updateIntent({ conferenceId: prevConf });
        router.push(`/c/${prevConf}`);
      },
    });
  };

  const hasRealSchool =
    ctx.policy.scopeLevel === "university" && ctx.policy.id !== "cn-mof-default";
  const schoolDisplayLabel = hasRealSchool
    ? ctx.activeCampus && (ctx.policy.campuses?.length ?? 0) > 1
      ? `${ctx.policy.shortNameZh}(${ctx.activeCampus.cityZh.replace(/市$/, "")})`
      : ctx.policy.shortNameZh
    : "选所在学校";

  return (
    <div className="flex min-h-dvh flex-col bg-app text-ink">
      <a href="#main-content" className="skip-link">
        跳至主内容
      </a>

      {/* Quiet 64px Consumer Travel Top Navigation Bar */}
      <header className="sticky top-0 z-50 border-b border-line bg-surface/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-6">
          {/* Left: Brand + Compact Context Switcher Pill */}
          <div className="flex min-w-0 items-center gap-3">
            <Link
              href="/"
              className="hx-tactile flex shrink-0 items-center gap-2 text-ink no-underline"
              aria-label="会行首页"
            >
              <BrandMark size={28} />
              <span className="hidden text-[16px] font-bold tracking-tight sm:inline">会行</span>
            </Link>

            <button
              type="button"
              onClick={() => setSwitcherOpen(true)}
              className="hx-tactile flex max-w-[230px] items-center gap-1.5 rounded-full border border-line bg-subtle/80 px-3 py-1.5 text-[12.5px] font-medium text-ink transition-colors hover:border-line-strong hover:bg-subtle sm:max-w-[280px]"
              title="切换当前会议、所在学校或出发城市"
            >
              <span className="truncate font-semibold text-ink">{ctx.conference.shortName}</span>
              <span className="text-ink-3">·</span>
              <span className={cn("truncate", hasRealSchool ? "text-ink-2" : "text-brand")}>
                {schoolDisplayLabel}
              </span>
              <ChevronDown className="h-3.5 w-3.5 shrink-0 text-ink-3" />
            </button>
          </div>

          {/* Center: 4 Time-Window Tabs with Apple Sliding Indicator */}
          <LayoutGroup id="hx-v3-ws-tabs">
            <nav
              className="hidden h-16 items-stretch gap-1 lg:flex"
              aria-label="4 大时间窗口视图"
            >
              {windowTabs.map((t) => (
                <Link
                  key={t.href}
                  href={t.href}
                  className={cn(
                    "relative inline-flex items-center gap-2 px-3.5 text-[13.5px] no-underline transition-colors duration-150",
                    t.active ? "font-semibold text-brand" : "font-medium text-ink-2 hover:text-ink"
                  )}
                >
                  <span
                    className={cn(
                      "num flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-bold transition-colors",
                      t.done
                        ? "bg-ok text-white"
                        : t.active
                          ? "bg-brand text-white"
                          : "bg-subtle text-ink-3"
                    )}
                  >
                    {t.done ? <Check className="h-3 w-3" strokeWidth={2.8} /> : t.num}
                  </span>
                  <span>{t.label}</span>
                  {t.active ? (
                    <motion.span
                      layoutId="hx-v3-ws-underline"
                      transition={reduced ? TRANSITION.reduced : SPRING.snappy}
                      aria-hidden="true"
                      className="absolute inset-x-2 bottom-0 h-[2.5px] rounded-full bg-brand"
                    />
                  ) : null}
                </Link>
              ))}
            </nav>
          </LayoutGroup>

          {/* Right: Quiet Utilities + Theme + Account */}
          <div className="flex shrink-0 items-center gap-1">
            {utilTabs.map((u) => {
              const Icon = u.icon;
              return (
                <Link
                  key={u.href}
                  href={u.href}
                  className={cn(
                    "hidden h-9 items-center gap-1.5 rounded-lg px-2.5 text-[13px] font-medium no-underline transition-colors md:inline-flex",
                    u.active
                      ? "bg-brand-soft font-semibold text-brand"
                      : "text-ink-2 hover:bg-subtle hover:text-ink"
                  )}
                >
                  <Icon className="h-3.5 w-3.5" strokeWidth={1.8} />
                  <span>{u.label}</span>
                </Link>
              );
            })}

            <Button
              variant="ghost"
              size="icon"
              onClick={cycleMode}
              aria-label={resolvedTheme === "dark" ? "切换浅色模式" : "切换深色模式"}
            >
              {resolvedTheme === "dark" ? (
                <Sun className="h-4 w-4 text-ink-2" strokeWidth={1.75} />
              ) : (
                <Moon className="h-4 w-4 text-ink-2" strokeWidth={1.75} />
              )}
            </Button>

            <Link
              href="/my"
              className={cn(
                "inline-flex h-9 items-center gap-1.5 rounded-lg px-2 text-[13px] font-medium no-underline transition-colors sm:px-2.5",
                pathname === "/my"
                  ? "bg-brand-soft font-semibold text-brand"
                  : "text-ink-2 hover:bg-subtle hover:text-ink"
              )}
              title="我的参会档案"
            >
              <FolderKanban className="h-4 w-4 sm:h-3.5 sm:w-3.5" strokeWidth={1.8} />
              <span className="hidden md:inline">我的档案</span>
            </Link>

            <Link
              href="/auth"
              className={cn(
                "inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-[13px] font-medium no-underline transition-colors",
                auth.authenticated && auth.eduVerified
                  ? "bg-ok-bg/70 font-semibold text-ok hover:bg-ok-bg"
                  : pathname === "/auth"
                    ? "text-brand hover:bg-brand-soft"
                    : "text-ink-2 hover:bg-subtle hover:text-ink"
              )}
              title={
                auth.authenticated && auth.eduVerified
                  ? `已通过高校邮箱登录：${auth.schoolShortZh || auth.eduDomain || "已认证"}`
                  : "使用高校 / 科研院所邮箱登录"
              }
            >
              {auth.authenticated && auth.eduVerified ? (
                <span className="h-2 w-2 rounded-full bg-ok" aria-hidden="true" />
              ) : (
                <User className="h-4 w-4" strokeWidth={1.75} />
              )}
              <span className="hidden max-w-[84px] truncate sm:inline">
                {auth.authenticated && auth.eduVerified
                  ? auth.schoolShortZh || "已认证"
                  : "校邮登录"}
              </span>
            </Link>
          </div>
        </div>
      </header>

      {/* Main Spacious Canvas */}
      <main
        id="main-content"
        className="mx-auto w-full min-w-0 max-w-[1440px] flex-1 overflow-x-clip px-4 pt-6 pb-24 sm:px-6 lg:pb-14"
      >
        <PageStageTransition transitionKey={pathname} direction={stageDirection}>
          {children}
        </PageStageTransition>
      </main>

      {/* Mobile Bottom Tab Bar (Zero Horizontal Overflow) */}
      <nav
        aria-label="移动端时间窗口导航"
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-6 border-t border-line bg-surface/96 px-1 pt-1.5 pb-[max(8px,env(safe-area-inset-bottom))] backdrop-blur-md lg:hidden"
      >
        {windowTabs.map((t) => {
          const Icon = t.icon;
          return (
            <Link
              key={t.href}
              href={t.href}
              className={cn(
                "flex flex-col items-center justify-center gap-0.5 rounded-lg py-1 text-[10.5px] font-medium no-underline transition-colors",
                t.active ? "font-semibold text-brand" : "text-ink-3"
              )}
            >
              <Icon className="h-[18px] w-[18px]" strokeWidth={t.active ? 2.1 : 1.75} />
              <span>{t.mobileLabel}</span>
            </Link>
          );
        })}
        {utilTabs.map((u) => {
          const Icon = u.icon;
          return (
            <Link
              key={u.href}
              href={u.href}
              className={cn(
                "flex flex-col items-center justify-center gap-0.5 rounded-lg py-1 text-[10.5px] font-medium no-underline transition-colors",
                u.active ? "font-semibold text-brand" : "text-ink-3"
              )}
            >
              <Icon className="h-[18px] w-[18px]" strokeWidth={u.active ? 2.1 : 1.75} />
              <span>{u.mobileLabel}</span>
            </Link>
          );
        })}
      </nav>

      {/* Unified In-Place Context Switcher (Never interrupts progress or dumps directory clutter!) */}
      <AdaptiveModal
        open={switcherOpen}
        onClose={() => setSwitcherOpen(false)}
        title="切换会议、学校与出行偏好"
        subtitle="修改后立即同步当前视图、出发城市与预算口径。"
        maxWidth={540}
        footer={
          <Button onClick={() => setSwitcherOpen(false)}>完成</Button>
        }
      >
        <div className="flex flex-col gap-5">
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-[12.5px] font-semibold text-ink-2">
                目标学术会议（{CCF_CATALOG_STATS.totalEditions} 届）
              </span>
              <Link
                href="/conferences"
                onClick={() => setSwitcherOpen(false)}
                className="text-[12px] font-medium text-brand no-underline hover:underline"
              >
                浏览总目录 →
              </Link>
            </div>
            <ConferenceCombobox value={intent.conferenceId} onChange={switchConference} />
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-[12.5px] font-semibold text-ink-2">
                所在高校与院所（{UNIVERSITY_CATALOG_STATS.total.toLocaleString("en-US")} 所）
              </span>
              <Link
                href="/universities"
                onClick={() => setSwitcherOpen(false)}
                className="text-[12px] font-medium text-brand no-underline hover:underline"
              >
                完整名录 →
              </Link>
            </div>
            <SchoolCombobox
              value={intent.schoolId}
              campusId={intent.campusId}
              onChange={(schoolId, campusId) => {
                selectUniversity(schoolId, { bindCity: true, campusId });
                showToast("已切换学校/校区并自动匹配出发城市与领区");
              }}
            />
            <CampusSelectorPills
              schoolId={intent.schoolId}
              campusId={intent.campusId}
              onSelectCampus={(c) => {
                selectCampus(c.id, { bindCity: true });
                showToast(`已切换至 ${c.nameZh}（${c.cityZh}），自动更新出发城市与签证领区`);
              }}
              className="mt-2.5"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <div className="mb-1.5 text-[12.5px] font-semibold text-ink-2">去程出发城市</div>
              <CityCombobox
                value={intent.departCityCode}
                onChange={(code) => updateIntent({ departCityCode: code })}
              />
            </div>
            <div>
              <div className="mb-1.5 text-[12.5px] font-semibold text-ink-2">返程返回城市（支持异地）</div>
              <CityCombobox
                value={intent.returnCityCode}
                onChange={(code) => updateIntent({ returnCityCode: code })}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            {(
              [
                { id: "reimbursed", label: "公费 / 导师经费" },
                { id: "self", label: "个人自费参会" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => updateIntent({ fundingMode: opt.id })}
                className={cn(
                  "hx-tactile h-10 rounded-[10px] border text-[13px] font-semibold transition-colors",
                  intent.fundingMode === opt.id
                    ? "border-brand bg-brand-soft text-brand"
                    : "border-line-strong bg-surface text-ink-2 hover:bg-subtle"
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {needsVisa ? (
            <div>
              <div className="mb-1.5 text-[12.5px] font-semibold text-ink-2">
                目的国签证状态（{ctx.cityStandard.countryNameZh}）
              </div>
              <VisaStatusToggle
                variant="card"
                value={visaStatus}
                countryLabelZh={ctx.cityStandard.countryNameZh}
                onChange={(next) => {
                  setVisaStatus(next);
                  showToast(
                    next === "approved"
                      ? `已标记 ${ctx.conference.shortName} 为「已办好签证」，预算签证费已免计`
                      : `已切回「未办好签证」，已恢复递签倒推与签证费估算`
                  );
                }}
              />
            </div>
          ) : null}

          {!ctx.isDomesticChina ? (
            <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-line bg-subtle/50 px-4 py-3 text-[13px] text-ink-2">
              <span>我持有有效美国签证（未开启时自动屏蔽经美国转机航班）</span>
              <AppleSwitch
                checked={hasUsVisa}
                onCheckedChange={(checked) => {
                  const next = checked
                    ? Array.from(new Set([...intent.visasHeld, "US" as const]))
                    : intent.visasHeld.filter((v) => v !== "US");
                  updateIntent({ visasHeld: next });
                }}
              />
            </label>
          ) : null}
        </div>
      </AdaptiveModal>
    </div>
  );
}
