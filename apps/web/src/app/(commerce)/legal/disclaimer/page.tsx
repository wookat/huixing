import React from "react";
import Link from "next/link";
import {
  CCF_CATALOG_STATS,
  OFFICIAL_COUNTRY_STANDARDS,
  UNIVERSITY_CATALOG_STATS,
} from "@anchorpass/playbooks";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

export const metadata = {
  title: "数据溯源与免责声明 — 会行 · HuiXing",
  description: "会行（HuiXing）差旅报销标准、驻华使领馆签证指引、实时汇率与机票酒店估算的数据溯源与免责声明。",
};

export default function DisclaimerPage() {
  const countryCount = Object.keys(OFFICIAL_COUNTRY_STANDARDS).filter((k) => k !== "XX").length;

  return (
    <div className="flex min-h-dvh flex-col bg-app text-ink">
      <SiteHeader />
      <main className="mx-auto w-full max-w-[860px] flex-1 px-5 py-8 pb-16">
        <article className="flex flex-col gap-6 rounded-2xl border border-line bg-surface p-7 shadow-[var(--sh-sm)]">
          <div className="border-b border-line pb-5">
            <span className="inline-flex rounded-full bg-warn-bg px-2.5 py-0.5 text-[11.5px] font-semibold text-warn-ink">
              权威溯源与风险告知
            </span>
            <h1 className="mt-2.5 text-[22px] font-bold tracking-tight text-ink">
              差旅标准、签证与费用信息溯源与免责声明
            </h1>
            <p className="mt-1.5 text-[12.5px] text-ink-3">
              生效日期：2026 年 12 月 8 日 · 透明标明每一条实时与静态数据源，拒绝虚构或误导性承诺
            </p>
          </div>

          <section className="flex flex-col gap-2 text-[14px] leading-relaxed text-ink-2">
            <h2 className="text-[16px] font-bold text-ink">一、高校因公出国差旅与报销标准</h2>
            <p>
              本平台内置的全球 {countryCount} 个国家/地区住宿上限、伙食补助与公杂费均以中国财政部《因公临时出国经费管理办法》（<strong className="text-ink">财行〔2013〕516 号</strong>）及《财政部 外交部关于调整因公临时出国住宿费标准等有关事项的通知》（<strong className="text-ink">财行〔2017〕434 号</strong>）法定原币种（USD / EUR / GBP / JPY / HKD / CNY）为基准，并按分城标准自动校准。
            </p>
            <p>
              全国 {UNIVERSITY_CATALOG_STATS.total.toLocaleString("en-US")} 所本科高校、港澳院校与科研院所在执行时，不同身份（本科生、硕士、博士、博士后/教职工）与不同经费来源（国家自然科学基金纵向项目、横向课题、学院/研院定额资助、留学基金委公派等）在「是否强制政府采购机票」「学生伙食公杂费折算比例」「双人合住拆分水单（Split Folio）要求」上存在差异。<strong className="text-ink">实际报销口径务必以您所在高校财务处、国际处当季最新红头文件与事前审批意见为准。</strong>
            </p>
          </section>

          <section className="flex flex-col gap-2 text-[14px] leading-relaxed text-ink-2">
            <h2 className="text-[16px] font-bold text-ink">二、出入境审批、党员报备与使领馆签证</h2>
            <ul className="flex list-disc flex-col gap-1.5 pl-5">
              <li>校内因公出国审批流程及中共党员因公/因私出国（境）向党支部书面请假备案或政审审批要求，各地各校组织部与院系党委可能随政策动态更新，请务必在购票前提前向学院辅导员、党支部书记及国际处确认。</li>
              <li>各国驻华使领馆领区划分、材料清单、签证费、2026 申根 EES / 英国 eVisa 等数字入境制度及行政审查（如美签 221g Check）周期均由目的国政府独立决定。加拿大签证周期对接 IRCC 官方实时接口，其余国家请以使领馆及官方签证中心（IRCC / VFS / TLScontact / UKVI / Home Affairs）最新通告为准。</li>
            </ul>
          </section>

          <section className="flex flex-col gap-2 text-[14px] leading-relaxed text-ink-2">
            <h2 className="text-[16px] font-bold text-ink">三、会议日期、实时外部接口与费用估算</h2>
            <p>
              全量 {CCF_CATALOG_STATS.totalEditions} 届 CCF 与前沿国际会议目录同步自开源社区 <code className="rounded bg-subtle px-1.5 py-0.5 text-[12.5px]">ccfddl/ccf-deadlines</code>，并支持在线增量同步；实时汇率来自 ECB Frankfurter / Open ER-API，天气/空气质量/历史会期气候来自 Open-Meteo，节假日来自 Nager.Date，地图底图与步行/驾车路径来自高德地图（Amap）、Esri、OpenStreetMap Overpass 与 OSRM。机票与酒店价格随淡旺季实时波动，建议严格遵守「<strong className="text-ink">出签前仅订免费取消酒店、出签后再锁定正式往返机票</strong>」的风险控制原则。
            </p>
          </section>

          <section className="flex flex-col gap-2 text-[14px] leading-relaxed text-ink-2">
            <h2 className="text-[16px] font-bold text-ink">四、开源仓库引用、第三方许可与知识产权声明</h2>
            <p>
              会行（HuiXing）在 <a href="https://github.com/wookat/huixing" target="_blank" rel="noopener noreferrer" className="font-semibold text-brand hover:underline">github.com/wookat/huixing</a> 以 MIT 协议开源，严格遵守上游开源许可协议并尊重所有社区作者的知识产权：
            </p>
            <ul className="flex list-disc flex-col gap-1.5 pl-5">
              <li>
                <strong className="text-ink">加拿大参会签证与本地预检参考仓库：</strong>
                <a href="https://github.com/Yuwangzhi/canada-conference-visa-skill" target="_blank" rel="noopener noreferrer" className="font-semibold text-brand hover:underline">
                  Yuwangzhi/canada-conference-visa-skill
                </a>{" "}
                （MIT License，Copyright (c) 2026 canada-conference-visa-skill contributors）与{" "}
                <a href="https://github.com/Taron0323/canada-visitor-visa-skill" target="_blank" rel="noopener noreferrer" className="font-semibold text-brand hover:underline">
                  Taron0323/canada-visitor-visa-skill
                </a>{" "}
                （原作者 @Taron0323 鹈鹕哥版权所有，本站仅作公开知识参考与显式链接引用），以及 <strong className="text-ink">@pZ7vk</strong> 及 AAAI-27 参会群同学整理的《AAAI-27 参会群聊信息整理（2026-12-03）》。
              </li>
              <li>
                <strong className="text-ink">基础开源数据集：</strong>
                <a href="https://github.com/ccfddl/ccf-deadlines" target="_blank" rel="noopener noreferrer" className="font-semibold text-brand hover:underline">
                  ccfddl/ccf-deadlines
                </a>{" "}
                (MIT)、
                <a href="https://github.com/roy-tian/cn-universities" target="_blank" rel="noopener noreferrer" className="font-semibold text-brand hover:underline">
                  roy-tian/cn-universities
                </a>{" "}
                (Apache-2.0) 与{" "}
                <a href="https://github.com/Hipo/university-domains-list" target="_blank" rel="noopener noreferrer" className="font-semibold text-brand hover:underline">
                  Hipo/university-domains-list
                </a>{" "}
                (MIT)。完整第三方许可全文载于仓库根目录{" "}
                <a href="https://github.com/wookat/huixing/blob/main/THIRD_PARTY_NOTICES.md" target="_blank" rel="noopener noreferrer" className="font-mono text-[12.5px] font-semibold text-brand hover:underline">
                  THIRD_PARTY_NOTICES.md
                </a>{" "}
                与 <Link href="/about#open-source-notices" className="font-semibold text-brand hover:underline">关于会行 · 开源声明</Link>。
              </li>
              <li>
                如任何权利人或原作者对署名方式、链接展示或内容范围有任何意见，欢迎通过 GitHub Issue（<a href="https://github.com/wookat/huixing/issues" target="_blank" rel="noopener noreferrer" className="font-semibold text-brand hover:underline">wookat/huixing/issues</a>）联系我们，我们将在第一时间尊重并按要求修订或移除。
              </li>
            </ul>
          </section>

          <div className="flex flex-wrap gap-2.5 pt-2">
            <Link
              href="/wiki/policies"
              className="hx-tactile inline-flex h-9 items-center rounded-full bg-brand px-4 text-[13px] font-semibold text-white no-underline hover:bg-brand-hover"
            >
              查看 {countryCount} 国法定差标明细
            </Link>
            <Link
              href="/about"
              className="hx-tactile inline-flex h-9 items-center rounded-full border border-line-strong bg-surface px-4 text-[13px] font-semibold text-ink no-underline hover:bg-subtle"
            >
              查看实时数据与 API 状态
            </Link>
            <Link
              href="/conferences"
              className="hx-tactile inline-flex h-9 items-center rounded-full border border-line-strong bg-surface px-4 text-[13px] font-semibold text-ink no-underline hover:bg-subtle"
            >
              浏览全部 {CCF_CATALOG_STATS.totalEditions} 届会议
            </Link>
          </div>
        </article>
      </main>
      <SiteFooter />
    </div>
  );
}
