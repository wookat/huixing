import React from "react";
import Link from "next/link";
import { ExternalLink, Scale } from "lucide-react";
import {
  CCF_CATALOG_STATS,
  CHINA_CITIES,
  FIELD_GUIDE_ATTRIBUTIONS,
  OFFICIAL_COUNTRY_STANDARDS,
  UNIVERSITY_CATALOG_STATS,
} from "@anchorpass/playbooks";
import { FeedbackTriggerButton } from "@/components/FeedbackWidget";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { SystemStatusBoard } from "@/components/SystemStatusBoard";
import { DEV_CONTACT } from "@/lib/dev-contact";

export const metadata = {
  title: "关于会行 · HuiXing — 开源仓库说明、版权致谢与实时数据监控",
  description: "了解会行（HuiXing）的 GitHub 开源仓库、所引用的第三方开源仓库链接与知识产权声明，以及实时官方数据监控。",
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

        <section
          id="open-source-notices"
          className="flex flex-col gap-5 rounded-2xl border border-line bg-surface p-6 shadow-[var(--sh-sm)] scroll-mt-24"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <Scale className="h-4.5 w-4.5 text-brand" />
                <h2 className="text-[17px] font-bold text-ink">
                  开源仓库说明、第三方引用与知识产权声明
                </h2>
              </div>
              <p className="mt-1 text-[13px] leading-relaxed text-ink-2">
                会行（HuiXing）以 <strong className="text-ink">MIT License</strong> 开源，并严格尊重所有上游开源项目与社区作者的知识产权。下表完整列明本站核心代码仓库及所有参考引用的外部仓库链接、许可证与版权归属：
              </p>
            </div>
            <a
              href="https://github.com/wookat/huixing"
              target="_blank"
              rel="noopener noreferrer"
              className="hx-tactile inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-brand px-3.5 text-[13px] font-semibold text-white no-underline hover:bg-brand-hover"
            >
              <span>访问本站 GitHub：wookat/huixing</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>

          {/* 1. 本站开源仓库说明 */}
          <div className="rounded-xl border border-brand/25 bg-brand-soft/35 p-4 text-[13px]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <a
                href="https://github.com/wookat/huixing"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-bold text-brand no-underline hover:underline"
              >
                <span>wookat/huixing — 会行（HuiXing）官方开源仓库</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
              <span className="rounded-full bg-surface px-2.5 py-0.5 text-[11px] font-semibold text-brand ring-1 ring-brand/25">
                MIT License · Copyright (c) 2026 wookat &amp; HuiXing Contributors
              </span>
            </div>
            <p className="mt-1.5 leading-relaxed text-ink-2">
              包含完整前后端源码、第三方许可文件（
              <a
                href="https://github.com/wookat/huixing/blob/main/THIRD_PARTY_NOTICES.md"
                target="_blank"
                rel="noopener noreferrer"
                className="font-mono text-[12px] font-semibold text-brand no-underline hover:underline"
              >
                THIRD_PARTY_NOTICES.md
              </a>
              ）与各模块数据出处说明，欢迎提交 Issue 勘误高校表格、会议信息或提出版权/署名建议。
            </p>
          </div>

          {/* 2. 签证实战与学术参会社区参考仓库（含明确链接与版权声明） */}
          <div className="flex flex-col gap-2.5">
            <h3 className="text-[14.5px] font-bold text-ink">
              一、签证实战指南、避坑与本地预检参考仓库引用
            </h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {FIELD_GUIDE_ATTRIBUTIONS.map((attr) => (
                <div
                  key={attr.id}
                  className="flex flex-col justify-between gap-2 rounded-xl border border-line bg-subtle/40 p-4"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      {attr.url ? (
                        <a
                          href={attr.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[14px] font-bold text-brand no-underline hover:underline"
                        >
                          <span>{attr.repoSlug || attr.nameZh}</span>
                          <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                        </a>
                      ) : (
                        <strong className="text-[14px] text-ink">{attr.nameZh}</strong>
                      )}
                      <span className="rounded-full bg-surface px-2 py-0.5 text-[10.5px] font-semibold text-ink-2 ring-1 ring-line">
                        {attr.licenseOrTypeZh}
                      </span>
                    </div>
                    <div className="mt-1 text-[12px] font-medium text-ink-2">
                      作者：{attr.author}
                      {attr.copyrightNotice ? ` · ${attr.copyrightNotice}` : ""}
                    </div>
                    <p className="mt-1.5 text-[12.5px] leading-relaxed text-ink-2">
                      {attr.contributionZh}
                    </p>
                  </div>
                  {attr.url ? (
                    <a
                      href={attr.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="truncate font-mono text-[11.5px] text-ink-3 no-underline hover:text-brand hover:underline"
                    >
                      {attr.url}
                    </a>
                  ) : null}
                </div>
              ))}
            </div>
          </div>

          {/* 3. 核心开源基础数据集与官方接口 */}
          <div className="flex flex-col gap-2.5">
            <h3 className="text-[14.5px] font-bold text-ink">
              二、会议目录、高校名录与官方数据接口溯源
            </h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="flex flex-col justify-between gap-2 rounded-xl border border-line bg-subtle/40 p-4">
                <div>
                  <a
                    href="https://github.com/ccfddl/ccf-deadlines"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[14px] font-bold text-brand no-underline hover:underline"
                  >
                    <span>ccfddl/ccf-deadlines (MIT)</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                  <p className="mt-1.5 text-[12.5px] leading-relaxed text-ink-2">
                    覆盖十大领域 {CCF_CATALOG_STATS.uniqueVenues} 个会议、{CCF_CATALOG_STATS.totalEditions} 个年度届次（含 CCF-A/B/C 及 COLM/CoRL/RSS/MLSys 等前沿顶会），并支持在线增量核验同步。
                  </p>
                </div>
                <span className="truncate font-mono text-[11px] text-ink-3">
                  https://github.com/ccfddl/ccf-deadlines
                </span>
              </div>

              <div className="flex flex-col justify-between gap-2 rounded-xl border border-line bg-subtle/40 p-4">
                <div>
                  <a
                    href="https://github.com/roy-tian/cn-universities"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[14px] font-bold text-brand no-underline hover:underline"
                  >
                    <span>roy-tian/cn-universities (Apache-2.0)</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                  <p className="mt-1.5 text-[12.5px] leading-relaxed text-ink-2">
                    结合{" "}
                    <a
                      href="https://github.com/Hipo/university-domains-list"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-semibold text-brand no-underline hover:underline"
                    >
                      Hipo/university-domains-list (MIT)
                    </a>
                    、教育部高校名单、港澳高校与中科院院所，覆盖 {UNIVERSITY_CATALOG_STATS.total} 所机构与 {UNIVERSITY_CATALOG_STATS.verifiedDomainsCount} 个验证学术邮箱域名。
                  </p>
                </div>
                <span className="truncate font-mono text-[11px] text-ink-3">
                  https://github.com/roy-tian/cn-universities
                </span>
              </div>

              <div className="flex flex-col justify-between gap-2 rounded-xl border border-line bg-subtle/40 p-4">
                <div>
                  <strong className="text-[14px] text-ink">财政部差标与全球政府/地理接口</strong>
                  <p className="mt-1.5 text-[12.5px] leading-relaxed text-ink-2">
                    锚定《财行〔2013〕516 号》《财行〔2017〕434 号》，实时直连欧洲央行 ECB 汇率、加拿大 IRCC 官签周期、Open-Meteo 气象/空气质量、OpenStreetMap 与 Nager.Date 节假日。
                  </p>
                </div>
                <span className="font-mono text-[11px] text-ink-3">
                  canada.ca · frankfurter.app · osm.org
                </span>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-warn-border bg-warn-bg/45 p-3.5 text-[12.5px] leading-relaxed text-ink-2">
            <strong className="text-warn-ink">知识产权尊重与权利响应声明：</strong>
            上述外部开源仓库与社区整理文档的版权分别归其各自原作者与贡献者所有。对于 MIT / Apache-2.0 协议仓库，本站均严格保留版权声明、许可协议与原仓库直链；对于未声明开源协议的社区公开仓库与群聊整理文档，本站仅基于公开官方规则与结构化思路进行独立梳理，并显式标注出处与链接。如任何原作者认为署名、引用范围或表述需调整，请随时在{" "}
            <a
              href="https://github.com/wookat/huixing/issues"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-brand underline"
            >
              github.com/wookat/huixing/issues
            </a>{" "}
            联系，我们将在第一时间核实并按原作者意愿修改或下架。
          </div>
        </section>

        <section className="flex flex-col gap-4 rounded-2xl border border-line bg-surface px-6 py-5 shadow-[var(--sh-sm)]">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <strong className="text-[15px] text-ink">
                开发期直连与建议反馈 · 发现高校表格、会议勘误或有新想法？
              </strong>
              <p className="mt-1 text-[13px] text-ink-2">
                会行正处于持续快速迭代期，欢迎无需登录直接在线提建议，或直接添加开发者微信 / 发邮件交流。
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <FeedbackTriggerButton label="在线提交建议反馈" />
              <Link
                href="/wiki/policies"
                className="hx-tactile inline-flex h-9 items-center rounded-lg border border-line-strong bg-surface px-3.5 text-[13px] font-semibold text-ink no-underline hover:bg-subtle"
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
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-line pt-3.5 text-[12.5px] text-ink-2">
            <span>
              开发者微信：<strong className="num font-mono text-ink">{DEV_CONTACT.wechat}</strong>（{DEV_CONTACT.wechatNoteZh}）
            </span>
            <span>
              联系邮箱：
              <a
                href={`mailto:${DEV_CONTACT.email}`}
                className="num font-mono font-semibold text-brand no-underline hover:underline"
              >
                {DEV_CONTACT.email}
              </a>
            </span>
            <a
              href={DEV_CONTACT.githubIssuesUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-semibold text-brand no-underline hover:underline"
            >
              <span>GitHub Issues 反馈</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
