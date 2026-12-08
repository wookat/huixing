"use client";

import React from "react";
import Link from "next/link";
import { CCF_CATALOG_STATS, CHINA_CITIES, OFFICIAL_COUNTRY_STANDARDS, UNIVERSITY_CATALOG_STATS } from "@anchorpass/playbooks";
import { BrandMark } from "@anchorpass/ui";
import { openFeedbackModal } from "@/components/FeedbackWidget";
import { DEV_CONTACT } from "@/lib/dev-contact";

export function SiteFooter() {
  const countryCount = Object.keys(OFFICIAL_COUNTRY_STANDARDS).filter((k) => k !== "XX").length;

  return (
    <footer className="mt-auto border-t border-line bg-surface">
      <div className="mx-auto grid max-w-[1200px] grid-cols-1 gap-8 px-5 py-10 sm:grid-cols-2 lg:grid-cols-4">
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-2.5">
            <BrandMark size={28} />
            <span className="text-[15.5px] font-bold tracking-tight text-ink">会行 · HuiXing</span>
          </div>
          <p className="text-[13px] leading-relaxed text-ink-2">
            面向中国高校本硕博与青年学者的国际学术会议旅居规划平台：把复杂留在系统里，让每一步都从容清晰。
          </p>
          <p className="num text-[12px] text-ink-3">
            {CCF_CATALOG_STATS.totalEditions} 届国际会议 · {UNIVERSITY_CATALOG_STATS.total.toLocaleString("en-US")} 所高校与院所 ·{" "}
            {countryCount} 国法定差标 · {CHINA_CITIES.length} 城枢纽
          </p>
        </div>

        <div className="flex flex-col gap-2.5 text-[13px]">
          <strong className="font-semibold text-ink">产品导航</strong>
          <Link href="/conferences" className="text-ink-2 no-underline transition-colors hover:text-brand">
            CCF 与前沿会议目录（{CCF_CATALOG_STATS.totalEditions} 届）
          </Link>
          <Link href="/universities" className="text-ink-2 no-underline transition-colors hover:text-brand">
            全国高校与科研院所名录（{UNIVERSITY_CATALOG_STATS.total.toLocaleString("en-US")} 所）
          </Link>
          <Link href="/wiki/policies" className="text-ink-2 no-underline transition-colors hover:text-brand">
            {countryCount} 国法定原币种差标对照
          </Link>
          <Link href="/start" className="text-ink-2 no-underline transition-colors hover:text-brand">
            3 步定制参会行程
          </Link>
          <Link href="/c/aaai-2027" className="text-ink-2 no-underline transition-colors hover:text-brand">
            体验 AAAI-27 蒙特利尔工作台
          </Link>
        </div>

        <div className="flex flex-col gap-2.5 text-[13px]">
          <strong className="font-semibold text-ink">协议与隐私保护</strong>
          <Link href="/legal/terms" className="text-ink-2 no-underline transition-colors hover:text-brand">
            用户服务协议（Terms of Service）
          </Link>
          <Link href="/legal/privacy" className="text-ink-2 no-underline transition-colors hover:text-brand">
            隐私政策与个人信息保护（PIPL）
          </Link>
          <Link href="/legal/disclaimer" className="text-ink-2 no-underline transition-colors hover:text-brand">
            数据溯源与免责声明
          </Link>
          <Link href="/about" className="text-ink-2 no-underline transition-colors hover:text-brand">
            关于会行与实时数据状态
          </Link>
          <button
            type="button"
            onClick={() => openFeedbackModal()}
            className="w-fit text-left font-semibold text-brand transition-colors hover:underline"
          >
            建议反馈 / 联系开发者 →
          </button>
          <span className="num text-[12px] text-ink-3">
            开发期直连：微信 <strong className="font-mono text-ink-2">{DEV_CONTACT.wechat}</strong> ·{" "}
            <a href={`mailto:${DEV_CONTACT.email}`} className="font-mono text-ink-2 hover:text-brand hover:underline">
              {DEV_CONTACT.email}
            </a>
          </span>
        </div>

        <div className="flex flex-col gap-2 text-[12.5px] leading-relaxed text-ink-3">
          <strong className="text-[13px] font-semibold text-ink">开源仓库与数据引用</strong>
          <span>
            • 本站开源仓库：{" "}
            <a href="https://github.com/wookat/huixing" target="_blank" rel="noreferrer" className="text-brand hover:underline">
              wookat/huixing
            </a>{" "}
            (MIT)
          </span>
          <span>
            • 会议目录：{" "}
            <a href="https://github.com/ccfddl/ccf-deadlines" target="_blank" rel="noreferrer" className="text-brand hover:underline">
              ccfddl/ccf-deadlines
            </a>{" "}
            (MIT)
          </span>
          <span>
            • 高校名录：{" "}
            <a href="https://github.com/roy-tian/cn-universities" target="_blank" rel="noreferrer" className="text-brand hover:underline">
              roy-tian/cn-universities
            </a>{" "}
            (Apache-2.0)
          </span>
          <span>
            • 加签参考：{" "}
            <a href="https://github.com/Yuwangzhi/canada-conference-visa-skill" target="_blank" rel="noreferrer" className="text-brand hover:underline">
              Yuwangzhi
            </a>{" "}
            (MIT) ·{" "}
            <a href="https://github.com/Taron0323/canada-visitor-visa-skill" target="_blank" rel="noreferrer" className="text-brand hover:underline">
              Taron0323
            </a>
          </span>
          <Link href="/about#open-source-notices" className="text-ink-2 no-underline hover:text-brand hover:underline">
            查看完整开源致谢与知识产权声明 →
          </Link>
        </div>
      </div>

      <div className="border-t border-line px-5 py-4 text-center text-[12px] text-ink-3">
        © 2026–2027 会行 · HuiXing（huixing.zalize.com ·{" "}
        <a href="https://github.com/wookat/huixing" target="_blank" rel="noreferrer" className="text-brand hover:underline">
          GitHub
        </a>
        ）· 零护照原图收集 · 尊重开源与原作者知识产权 · 签证与费用以官方最新通告为准
      </div>
    </footer>
  );
}
