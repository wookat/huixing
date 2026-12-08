import React from "react";
import Link from "next/link";
import { CCF_CATALOG_STATS, CHINA_CITIES, OFFICIAL_COUNTRY_STANDARDS, UNIVERSITY_CATALOG_STATS } from "@anchorpass/playbooks";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { SystemStatusBoard } from "@/components/SystemStatusBoard";

export const metadata = {
  title: "关于会行 · HuiXing — 实时数据源监控与开源致谢",
  description: "了解会行（HuiXing）如何聚合最新国际会议目录、全国及港澳高校名录、多路实时官方 API 与可持续运行状态。",
};

export default function AboutPage() {
  const countryCount = Object.keys(OFFICIAL_COUNTRY_STANDARDS).filter((k) => k !== "XX").length;

  return (
    <div className="flex min-h-dvh flex-col bg-app text-ink">
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-[980px] flex-1 flex-col gap-6 px-5 py-8 pb-16">
        <section className="rounded-2xl border border-line bg-surface p-6 shadow-[var(--sh-sm)] sm:p-7">
          <div className="text-[12px] font-bold tracking-wide text-brand">ABOUT HUIXING · 关于会行</div>
          <h1 className="mt-2 text-[24px] font-bold leading-snug tracking-tight text-ink">
            让每一位中国高校研究者，在论文中稿后都能从容走到国际会场
          </h1>
          <p className="mt-2.5 max-w-[740px] text-[14.5px] leading-relaxed text-ink-2">
            中一篇国际会议论文原本是科研路上最值得庆祝的瞬间，但紧随其后的注册邀请函、免费取消锁房与预算核算、高拒签风险签证材料包、校内审批表、录指纹与出签等待、机票转机路线及当地吃住游玩，往往耗费数周拼凑碎片攻略。「会行（huixing.zalize.com）」把这些真实痛点沉淀为按时间窗口组织、全链路实时数据驱动的一体化工作台。
          </p>
        </section>

        <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { value: `${CCF_CATALOG_STATS.totalEditions} 届`, label: `覆盖 ${CCF_CATALOG_STATS.uniqueVenues} 个 CCF 与前沿顶会` },
            { value: `${UNIVERSITY_CATALOG_STATS.total} 所`, label: `全国及港澳高校与科研院所（${UNIVERSITY_CATALOG_STATS.verifiedDomainsCount} 校邮域名）` },
            { value: `${countryCount} 国`, label: "财政部原币种差标与电源/应急参数" },
            { value: `${CHINA_CITIES.length} 城`, label: "全国主要出发与返程高铁航空枢纽" },
          ].map((stat) => (
            <div key={stat.label} className="rounded-2xl border border-line bg-surface p-4 shadow-[var(--sh-sm)]">
              <div className="num text-[24px] font-bold text-brand">{stat.value}</div>
              <div className="mt-1 text-[12.5px] leading-snug text-ink-2">{stat.label}</div>
            </div>
          ))}
        </section>

        {/* Live Real-Time APIs & Infrastructure Status Monitor */}
        <SystemStatusBoard />

        <section className="flex flex-col gap-4 rounded-2xl border border-line bg-surface p-6 shadow-[var(--sh-sm)]">
          <h2 className="text-[17px] font-bold text-ink">开源数据集与官方实时数据溯源</h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-line bg-subtle/40 p-4">
              <strong className="text-[14px] text-ink">ccfddl/ccf-deadlines (MIT)</strong>
              <p className="mt-1.5 text-[12.5px] leading-relaxed text-ink-2">
                覆盖十大领域 {CCF_CATALOG_STATS.uniqueVenues} 个会议、{CCF_CATALOG_STATS.totalEditions} 个年度届次（含 CCF-A/B/C 及 COLM/CoRL/RSS/MLSys 等前沿顶会），并支持在线增量核验同步。
              </p>
            </div>
            <div className="rounded-xl border border-line bg-subtle/40 p-4">
              <strong className="text-[14px] text-ink">教育部高校名单 + Hipo 域名库</strong>
              <p className="mt-1.5 text-[12.5px] leading-relaxed text-ink-2">
                融合 roy-tian/cn-universities、港澳研究型大学、中科院/国家实验室及 Hipo 开源高校域名库，覆盖 {UNIVERSITY_CATALOG_STATS.total} 所机构与 {UNIVERSITY_CATALOG_STATS.verifiedDomainsCount} 个验证学术邮箱域名。
              </p>
            </div>
            <div className="rounded-xl border border-line bg-subtle/40 p-4">
              <strong className="text-[14px] text-ink">财政部差标与全球政府/地理接口</strong>
              <p className="mt-1.5 text-[12.5px] leading-relaxed text-ink-2">
                锚定《财行〔2013〕516 号》《财行〔2017〕434 号》，实时直连欧洲央行 ECB 汇率、加拿大 IRCC 官签周期、Open-Meteo 气象/空气质量、OpenStreetMap 与 Nager.Date 节假日。
              </p>
            </div>
          </div>
        </section>

        <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-surface px-6 py-5 shadow-[var(--sh-sm)]">
          <div>
            <strong className="text-[15px] text-ink">发现某校政策更新或会议地点勘误？</strong>
            <p className="mt-1 text-[13px] text-ink-2">
              欢迎在「法定差标库」补充反馈，或查阅全部服务协议与隐私承诺。
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/wiki/policies"
              className="hx-tactile inline-flex h-9 items-center rounded-lg bg-brand px-3.5 text-[13px] font-semibold text-white no-underline hover:bg-brand-hover"
            >
              查看法定差标
            </Link>
            <Link
              href="/legal/terms"
              className="hx-tactile inline-flex h-9 items-center rounded-lg border border-line-strong bg-surface px-3.5 text-[13px] font-semibold text-ink no-underline hover:bg-subtle"
            >
              用户协议
            </Link>
            <Link
              href="/legal/privacy"
              className="hx-tactile inline-flex h-9 items-center rounded-lg border border-line-strong bg-surface px-3.5 text-[13px] font-semibold text-ink no-underline hover:bg-subtle"
            >
              隐私政策
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
