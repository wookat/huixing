"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  CalendarCheck,
  Clock,
  CreditCard,
  MapPin,
  Plane,
  ShieldCheck,
  Users,
} from "lucide-react";
import {
  CCF_CATALOG_STATS,
  CONFERENCES,
  resolveConferencePlaybook,
  UNIVERSITY_CATALOG_STATS,
} from "@anchorpass/playbooks";
import { ConferenceDateRangePicker } from "@/components/ConferenceDateRangePicker";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { Button } from "@/components/ui/button";
import { CampusSelectorPills, ConferenceCombobox, SchoolCombobox } from "@/components/ui/combobox";
import { getConferencePhoto } from "@/components/ui/travel-media";
import { useTrip } from "@/lib/trip-store";

const JOURNEY_STEPS = [
  {
    num: "01",
    icon: CalendarCheck,
    title: "备料与预算",
    desc: "免费取消酒店比价、签证核心材料包、学校参考表在同一页并行协同。",
    subHref: "",
  },
  {
    num: "02",
    icon: Clock,
    title: "递签与等待",
    desc: "规避网申系统入口坑，按就近领区倒推录指纹时间与出签止损分支。",
    subHref: "/visa",
  },
  {
    num: "03",
    icon: Plane,
    title: "定票与路线",
    desc: "出签后再付款：自动避开无美签经美转机，配国内高德 + 海外双模地图。",
    subHref: "/trip",
  },
  {
    num: "04",
    icon: MapPin,
    title: "参会与游玩",
    desc: "把汇报日程、机场线、当地饮食穿搭与半日逛城装进按天执行看板。",
    subHref: "/plan",
  },
];

export default function HomePage() {
  const router = useRouter();
  const {
    hasSavedPlan,
    intent,
    ctx,
    fxRates,
    tripDateRangeByConf,
    setTripDateRange,
    resetTripDateRange,
    updateIntent,
    selectUniversity,
    markPlanStarted,
  } = useTrip();

  const [confId, setConfId] = useState(intent.conferenceId);
  const [schoolId, setSchoolId] = useState(intent.schoolId);
  const [campusId, setCampusId] = useState<string | undefined>(intent.campusId);

  const previewConf = useMemo(() => resolveConferencePlaybook(confId), [confId]);
  const savedRangeForPreview = tripDateRangeByConf[confId];
  const previewStart = savedRangeForPreview?.startDate ?? previewConf.recommendedCheckin;
  const previewEnd = savedRangeForPreview?.endDate ?? previewConf.recommendedCheckout;
  const previewIsCustom = Boolean(
    savedRangeForPreview &&
      (savedRangeForPreview.startDate !== previewConf.recommendedCheckin ||
        savedRangeForPreview.endDate !== previewConf.recommendedCheckout)
  );

  const handleLaunch = (e: React.FormEvent) => {
    e.preventDefault();
    updateIntent({ conferenceId: confId });
    if (schoolId !== intent.schoolId || campusId !== intent.campusId) {
      selectUniversity(schoolId, { bindCity: true, campusId });
    }
    if (savedRangeForPreview) {
      setTripDateRange(savedRangeForPreview.startDate, savedRangeForPreview.endDate, confId);
    }
    markPlanStarted();
    router.push(`/c/${confId}`);
  };

  return (
    <div className="flex min-h-dvh flex-col bg-app text-ink">
      <SiteHeader />

      {/* =================================================================
          1. Sunlit Waterfront Convention Editorial Hero + Floating Search Bar
         ================================================================= */}
      <section className="relative">
        <div className="relative h-[400px] w-full overflow-hidden sm:h-[440px]">
          <img
            src="/images/hero-convention.jpg"
            alt="晴空清晨的国际会展中心与滨水步道"
            className="absolute inset-0 h-full w-full object-cover object-right"
          />
          {/* Calm Daylight Scrim: preserves crisp typography legibility on left while keeping sunlit architecture crystal-clear on right */}
          <div className="absolute inset-0 bg-gradient-to-r from-[#f5f7fa]/96 via-[#f5f7fa]/90 to-[#f5f7fa]/55 sm:via-[#f5f7fa]/82 sm:to-[#f5f7fa]/12 dark:from-[#0b0f17]/96 dark:via-[#0b0f17]/88 dark:to-[#0b0f17]/55 sm:dark:via-[#0b0f17]/82 sm:dark:to-[#0b0f17]/20" />
          <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-app to-transparent" />

          <div className="relative z-10 mx-auto flex h-full max-w-[1200px] flex-col justify-center px-5 pb-12">
            <div className="max-w-[580px]">
              <div className="inline-flex items-center gap-2 rounded-full border border-line bg-surface/85 px-3 py-1 text-[12px] font-medium text-ink-2 backdrop-blur-sm">
                <ShieldCheck className="h-3.5 w-3.5 text-brand" strokeWidth={2} />
                <span>
                  {CCF_CATALOG_STATS.totalEditions} 届 CCF 与前沿顶会 · 全国 {UNIVERSITY_CATALOG_STATS.total.toLocaleString("en-US")} 所高校与科研院所
                </span>
              </div>

              <h1 className="mt-4 text-[clamp(24px,4.2vw,42px)] font-bold leading-[1.2] tracking-[-0.025em] text-ink">
                论文录用之后，
                <br />
                像订一次好旅行一样安排参会
              </h1>

              <p className="mt-3.5 max-w-[500px] text-[15px] leading-[1.68] text-ink-2">
                从免费取消酒店、签证材料包与递签倒推，到出签定票双模地图和落地按天日程——把繁琐规则留在系统里，每一步只看此刻要做的事。
              </p>

              {hasSavedPlan ? (
                <div className="mt-5 flex flex-wrap items-center gap-3">
                  <Link
                    href={`/c/${intent.conferenceId}`}
                    className="hx-tactile inline-flex h-10 items-center gap-2 rounded-full bg-surface px-4 text-[13.5px] font-semibold text-brand no-underline shadow-[var(--sh-sm)] ring-1 ring-line hover:bg-brand-soft"
                  >
                    <span>继续我的 {ctx.conference.shortName} · {ctx.conference.cityZh} 行程</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              ) : null}
            </div>
          </div>
        </div>

        {/* Floating Trip.com / Booking.com Unified Search Bar */}
        <div className="relative z-10 mx-auto -mt-12 max-w-[1200px] px-5">
          <form
            onSubmit={handleLaunch}
            className="grid grid-cols-1 items-center gap-1.5 rounded-2xl border border-line bg-surface p-2 shadow-[var(--sh-lg)] lg:grid-cols-[1.25fr_1.15fr_0.85fr_auto]"
          >
            <div className="lg:border-r lg:border-line lg:pr-2">
              <ConferenceCombobox value={confId} onChange={setConfId} variant="searchbar" />
            </div>

            <div className="lg:border-r lg:border-line lg:pr-2">
              <SchoolCombobox
                value={schoolId}
                campusId={campusId}
                onChange={(nextSchool, nextCampus) => {
                  setSchoolId(nextSchool);
                  setCampusId(nextCampus);
                }}
                variant="searchbar"
              />
            </div>

            <div className="min-w-0">
              <ConferenceDateRangePicker
                conference={previewConf}
                startDate={previewStart}
                endDate={previewEnd}
                isCustom={previewIsCustom}
                variant="searchbar"
                onChange={(start, end) => setTripDateRange(start, end, confId)}
                onReset={() => resetTripDateRange(confId)}
              />
            </div>

            <Button type="submit" size="lg" className="h-12 w-full rounded-xl px-7 text-[15px] lg:w-auto">
              <span>开始规划</span>
              <ArrowRight className="h-4 w-4" strokeWidth={2} />
            </Button>
          </form>
          <CampusSelectorPills
            schoolId={schoolId}
            campusId={campusId}
            onSelectCampus={(c) => setCampusId(c.id)}
            className="mt-2.5 rounded-xl border border-line bg-surface/95 px-3.5 py-2 shadow-[var(--sh-sm)]"
          />
        </div>
      </section>

      <main className="mx-auto flex w-full max-w-[1200px] flex-1 flex-col gap-14 px-5 pt-12 pb-20">
        {/* =================================================================
            2. Flagship Conference Destinations (Booking.com / Trip.com Photo Cards)
           ================================================================= */}
        <section>
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-[21px] font-bold tracking-tight text-ink">近期热门国际顶会目的地</h2>
              <p className="mt-1 text-[13.5px] text-ink-2">
                已预置会场步行圈免费取消酒店、领区签证周期与双模航线地图，点击直达工作台
              </p>
            </div>
            <Link
              href="/conferences"
              className="inline-flex items-center gap-1 text-[13.5px] font-semibold text-brand no-underline hover:underline"
            >
              <span>浏览全部 {CCF_CATALOG_STATS.totalEditions} 届 CCF 会议</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {CONFERENCES.slice(0, 6).map((c) => {
              const photo = getConferencePhoto(c);
              const refNightCny = Math.round((c.hotels[0]?.avgNightlyUsd ?? 160) * fxRates.cnyPerUnit.USD);
              return (
                <Link
                  key={c.id}
                  href={`/c/${c.id}`}
                  onClick={() => {
                    updateIntent({ conferenceId: c.id });
                    markPlanStarted();
                  }}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-surface text-ink no-underline shadow-[var(--sh-sm)] transition-[transform,box-shadow,border-color] duration-200 ease-[cubic-bezier(0.32,0.72,0,1)] hover:-translate-y-0.5 hover:border-line-strong hover:shadow-[var(--sh-md)]"
                >
                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-subtle">
                    <img
                      src={photo.src}
                      alt={photo.altZh}
                      className="h-full w-full object-cover transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:scale-[1.04]"
                    />
                    <span className="absolute top-3 left-3 rounded-full bg-slate-950/65 px-2.5 py-0.5 text-[11px] font-semibold text-white backdrop-blur-sm">
                      {c.ccfRank === "N" ? "前沿顶会" : `CCF-${c.ccfRank}`}
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-4">
                    <div>
                      <div className="flex items-baseline justify-between gap-2">
                        <strong className="text-[16px] font-bold tracking-tight text-ink group-hover:text-brand transition-colors">
                          {c.shortName}
                        </strong>
                        <span className="text-[13px] font-medium text-ink-2">{c.cityZh}</span>
                      </div>
                      <p className="mt-1 truncate text-[12.5px] text-ink-3">{c.venueName}</p>
                    </div>

                    <div className="mt-4 flex items-end justify-between border-t border-line pt-3">
                      <span className="num text-[12px] text-ink-3">
                        {c.startDate.slice(5)} – {c.endDate.slice(5)}
                      </span>
                      <div className="text-right">
                        <span className="text-[11px] text-ink-3">步行圈 参考 </span>
                        <strong className="num text-[14.5px] font-bold text-ink">
                          ¥{refNightCny.toLocaleString("en-US")}
                        </strong>
                        <span className="text-[11px] text-ink-3">/晚</span>
                      </div>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        {/* =================================================================
            3. Four Time Windows Consumer Itinerary Overview + 2 Utilities
           ================================================================= */}
        <section>
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-[21px] font-bold tracking-tight text-ink">按真实时间窗口推进，告别一团乱麻</h2>
              <p className="mt-1 text-[13.5px] text-ink-2">
                只在需要看航线和会场步行圈时加载双模地图，其余阶段全屏专注处理手头的事
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href={`/c/${intent.conferenceId}/mates`}
                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line-strong bg-surface px-3.5 text-[13px] font-medium text-ink no-underline transition-colors hover:bg-subtle"
              >
                <Users className="h-3.5 w-3.5 text-brand" />
                <span>常驻：同会找搭子 / 拼房</span>
              </Link>
              <Link
                href={`/c/${intent.conferenceId}/cards`}
                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line-strong bg-surface px-3.5 text-[13px] font-medium text-ink no-underline transition-colors hover:bg-subtle"
              >
                <CreditCard className="h-3.5 w-3.5 text-brand" />
                <span>常驻：学生外币卡专区</span>
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {JOURNEY_STEPS.map((step) => {
              const Icon = step.icon;
              return (
                <Link
                  key={step.num}
                  href={`/c/${intent.conferenceId}${step.subHref}`}
                  className="group flex flex-col justify-between rounded-2xl border border-line bg-surface p-5 text-ink no-underline shadow-[var(--sh-sm)] transition-[border-color,box-shadow] duration-150 hover:border-brand/45 hover:shadow-[var(--sh-md)]"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-soft text-brand">
                        <Icon className="h-4 w-4" strokeWidth={1.85} />
                      </span>
                      <span className="num text-[12px] font-semibold text-ink-3">{step.num}</span>
                    </div>
                    <h3 className="mt-4 text-[15.5px] font-bold text-ink group-hover:text-brand transition-colors">
                      {step.title}
                    </h3>
                    <p className="mt-1.5 text-[13px] leading-relaxed text-ink-2">{step.desc}</p>
                  </div>
                  <div className="mt-4 inline-flex items-center gap-1 text-[12.5px] font-semibold text-brand">
                    <span>打开此视图</span>
                    <ArrowRight className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5" />
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        {/* =================================================================
            4. Quiet Equal University & Standard Directory Banner
           ================================================================= */}
        <section className="flex flex-col items-start justify-between gap-5 rounded-2xl border border-line bg-surface p-6 shadow-[var(--sh-sm)] sm:flex-row sm:items-center">
          <div className="max-w-[640px]">
            <h2 className="text-[17px] font-bold text-ink">
              覆盖全国 {UNIVERSITY_CATALOG_STATS.total.toLocaleString("en-US")} 所本科高校、港澳院校与科研院所
            </h2>
            <p className="mt-1 text-[13.5px] leading-relaxed text-ink-2">
              选定学校后自动关联出发城市、对应驻华领区与预填通用参考审批稿，且选定即收起目录入口，绝不干扰后续规划。
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2.5">
            <Link
              href="/universities"
              className="hx-tactile inline-flex h-10 items-center rounded-[10px] border border-line-strong bg-surface px-4 text-[13.5px] font-semibold text-ink no-underline hover:bg-subtle"
            >
              查阅高校名录
            </Link>
            <Link
              href="/wiki/policies"
              className="hx-tactile inline-flex h-10 items-center rounded-[10px] bg-brand-soft px-4 text-[13.5px] font-semibold text-brand no-underline hover:bg-brand/15"
            >
              财政部法定差标对照
            </Link>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
