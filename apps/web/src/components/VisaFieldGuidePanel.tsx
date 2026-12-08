"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  ExternalLink,
  FileSearch,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import {
  AAAI_2027_COMMUNITY_FIELD_NOTES,
  AGENCY_COPYABLE_WECHAT_PROMPT,
  AGENCY_FIVE_RED_LINES,
  CANADA_FOUR_CODES_TABLE,
  CANADA_SECURE_ACCOUNT_SLOTS,
  FIELD_GUIDE_ATTRIBUTIONS,
  STUDENT_VISA_PITFALLS,
  type ConferencePlaybook,
  type PitfallCategory,
} from "@anchorpass/playbooks";
import { CopyButton } from "@/components/CopyButton";
import { cn } from "@/lib/cn";

type GuideTabId = "ca_protocol" | "pitfalls" | "agency" | "aaai_intel";

const PITFALL_CATEGORY_LABELS: Record<PitfallCategory | "all", string> = {
  all: "全部高频坑",
  forms_scans: "通道/表格/扫描",
  identity_hukou: "户籍/护照/家庭",
  funding_chain: "资金链/父母资助",
  internship_agency: "实习/成绩单",
};

interface VisaFieldGuidePanelProps {
  conference: ConferencePlaybook;
  className?: string;
}

export function VisaFieldGuidePanel({ conference, className }: VisaFieldGuidePanelProps) {
  const isCanada = conference.countryCode === "CA";
  const isAaai27 = conference.id === "aaai-2027";

  const tabs = useMemo<Array<{ id: GuideTabId; label: string }>>(() => {
    const list: Array<{ id: GuideTabId; label: string }> = [];
    if (isCanada) {
      list.push({ id: "ca_protocol", label: "加签通道与 4 大编号" });
    }
    list.push({
      id: "pitfalls",
      label: `学生高频避坑 (${isCanada ? STUDENT_VISA_PITFALLS.length : STUDENT_VISA_PITFALLS.filter((p) => p.appliesToCountries === "ALL_OVERSEAS").length})`,
    });
    list.push({ id: "agency", label: "DIY / 中介 5 条红线" });
    if (isAaai27) {
      list.push({ id: "aaai_intel", label: "AAAI-27 群聊实战情报" });
    }
    return list;
  }, [isAaai27, isCanada]);

  const [activeTab, setActiveTab] = useState<GuideTabId>(isCanada ? "ca_protocol" : "pitfalls");
  const [pitfallCat, setPitfallCat] = useState<PitfallCategory | "all">("all");
  const [slotsExpanded, setSlotsExpanded] = useState(false);

  // Keep activeTab valid when switching conferences dynamically
  const resolvedTab = tabs.some((t) => t.id === activeTab) ? activeTab : tabs[0]!.id;

  const visiblePitfalls = useMemo(() => {
    return STUDENT_VISA_PITFALLS.filter((p) => {
      if (!isCanada && p.appliesToCountries === "CA_ONLY") return false;
      if (pitfallCat !== "all" && p.category !== pitfallCat) return false;
      return true;
    });
  }, [isCanada, pitfallCat]);

  return (
    <section
      className={cn(
        "flex flex-col gap-4 rounded-2xl border border-line bg-surface p-5 shadow-[var(--sh-sm)]",
        className
      )}
    >
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <BookOpen className="h-4.5 w-4.5 shrink-0 text-brand" />
            <h2 className="text-[15.5px] font-bold text-ink">
              中国本硕博签证实战手册与避坑索引
            </h2>
            <span className="rounded-full bg-brand-soft px-2.5 py-0.5 text-[11px] font-semibold text-brand">
              官方硬规 × 社区开源实战
            </span>
          </div>
          <p className="mt-1 text-[12.5px] leading-relaxed text-ink-2">
            严格区分<strong className="text-ink">「官方硬规」</strong>与<strong className="text-ink">「社区实操经验」</strong>；每条均可直接落地核查，不堆空话。
          </p>
        </div>

        <Link
          href={`/c/${conference.id}/visa`}
          className="hx-tactile inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-brand/35 bg-brand-soft/60 px-3 text-[12px] font-semibold text-brand no-underline hover:bg-brand-soft"
        >
          <FileSearch className="h-3.5 w-3.5" />
          <span>去用本地材料预检器</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {/* Clean Tab Strip */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-line pb-3">
        {tabs.map((tab) => {
          const active = resolvedTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "hx-tactile h-8 rounded-lg border px-3 text-[12.5px] font-semibold transition-colors",
                active
                  ? "border-brand bg-brand text-white"
                  : "border-line bg-subtle/40 text-ink-2 hover:bg-subtle hover:text-ink"
              )}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: Canada Channel & 4 Codes & 9 Slots */}
      {resolvedTab === "ca_protocol" && isCanada ? (
        <div className="flex flex-col gap-4">
          <div className="rounded-xl border border-warn-border bg-warn-bg/55 p-3.5 text-[12.5px] leading-relaxed">
            <div className="flex items-center gap-1.5 font-bold text-warn-ink">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <span>官方硬规：切勿走错网申通道与漏填 Special Event Code</span>
            </div>
            <ul className="mt-1.5 flex flex-col gap-1 pl-5 text-ink-2 list-disc">
              <li>
                <strong className="text-ink">通道铁律：</strong>
                {isAaai27
                  ? "AAAI-27 官方 IRCC Info-Letter 明确指示走 IRCC Secure Account（GCKey / Sign-In Partner），不要顺着 canada.ca 通用导航误进新版 IRCC Portal。"
                  : "请严格对照大会官方 IRCC Info-Letter 确认走 IRCC Secure Account（GCKey）还是新版 Portal。"}
              </li>
              <li>
                <strong className="text-ink">IMM 5257 必填：</strong>
                问卷目的选 <code className="rounded bg-surface px-1 py-0.5 font-mono text-[11.5px]">Other</code>；在 IMM 5257 的{" "}
                <code className="rounded bg-surface px-1 py-0.5 font-mono text-[11.5px]">DETAILS OF VISIT TO CANADA</code> 填{" "}
                <strong className="text-ink">1a) Other</strong>、
                <strong className="text-ink">1b) {conference.specialEventCode || "大会 Special Event Code"}</strong>（仅在解释信里提不能替代 1b！）。
              </li>
              <li>
                <strong className="text-ink">XFA 官表防废：</strong>
                必须用<strong className="text-ink">桌面版 Adobe Acrobat Reader</strong> 填完点 <code className="rounded bg-surface px-1 py-0.5 font-mono text-[11.5px]">Validate</code> 生成条码页保存；浏览器/macOS 预览只显示 1 页 <code className="font-mono text-[11.5px]">Please wait...</code>，切勿 Print-to-PDF 压平！
              </li>
            </ul>
          </div>

          {/* 4 Codes Anti-Confusion Table */}
          <div>
            <h3 className="mb-2 text-[13.5px] font-bold text-ink">
              加拿大备案会议 4 大编号防混淆对照表
            </h3>
            <div className="overflow-x-auto rounded-xl border border-line">
              <table className="w-full border-collapse text-left text-[12px]">
                <thead>
                  <tr className="border-b border-line bg-subtle/60 text-ink">
                    <th className="px-3 py-2 font-bold">编号名称</th>
                    <th className="px-3 py-2 font-bold">示例</th>
                    <th className="px-3 py-2 font-bold">用途与避坑</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {CANADA_FOUR_CODES_TABLE.map((row) => (
                    <tr key={row.codeNameEn} className="align-top">
                      <td className="px-3 py-2.5 font-semibold text-ink">
                        <div className="font-mono text-[11.5px] text-brand">{row.codeNameEn}</div>
                        <div className="mt-0.5 text-[11.5px] text-ink-2">{row.codeNameZh}</div>
                      </td>
                      <td className="num px-3 py-2.5 font-mono text-[11.5px] font-semibold text-ink">
                        {row.example}
                      </td>
                      <td className="px-3 py-2.5 leading-relaxed text-ink-2">
                        <div>
                          <strong className="text-ink">用途：</strong>
                          {row.whereUsedZh}
                        </div>
                        <div className="mt-0.5 text-warn-ink">
                          <strong>避坑：</strong>
                          {row.pitfallZh}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Collapsible 9-Slot Secure Account Quick Map */}
          <div className="rounded-xl border border-line bg-subtle/30 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-[13px] font-bold text-ink">
                  IRCC Secure Account 常见 9 栏上传槽位速查（单栏 ≤ 4,000,000 B · 禁 .zip）
                </div>
                <div className="text-[11.5px] text-ink-3">
                  实际槽位以你本人回答 IRCC 问卷后生成的 Document Checklist 为准
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSlotsExpanded((v) => !v)}
                className="hx-tactile rounded-lg border border-line-strong bg-surface px-2.5 py-1 text-[12px] font-semibold text-brand hover:bg-subtle"
              >
                {slotsExpanded ? "收起 9 栏速查" : "展开 9 栏映射表"}
              </button>
            </div>

            {slotsExpanded ? (
              <div className="mt-3 grid grid-cols-1 gap-2">
                {CANADA_SECURE_ACCOUNT_SLOTS.map((slot, idx) => (
                  <div
                    key={slot.slotNameEn}
                    className="rounded-lg border border-line bg-surface p-2.5 text-[12px]"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="num rounded bg-brand-soft px-1.5 py-0.5 font-mono text-[10.5px] font-bold text-brand">
                        槽位 {idx + 1}
                      </span>
                      <strong className="text-ink">{slot.slotNameZh}</strong>
                      <span className="font-mono text-[11px] text-ink-3">{slot.slotNameEn}</span>
                      <span
                        className={cn(
                          "rounded-full px-1.5 py-0.5 text-[10px] font-semibold",
                          slot.required ? "bg-brand-soft text-brand" : "bg-subtle text-ink-3"
                        )}
                      >
                        {slot.required ? "常规必传" : "按清单/可选"}
                      </span>
                    </div>
                    <p className="mt-1 leading-relaxed text-ink-2">{slot.whatToUploadZh}</p>
                    <p className="mt-0.5 text-[11.5px] text-warn-ink">注意：{slot.cautionZh}</p>
                  </div>
                ))}
              </div>
            ) : null}
          </div>
        </div>
      ) : null}

      {/* TAB 2: 13 High-Frequency Student Visa Pitfalls */}
      {resolvedTab === "pitfalls" ? (
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {(Object.keys(PITFALL_CATEGORY_LABELS) as Array<PitfallCategory | "all">).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setPitfallCat(cat)}
                className={cn(
                  "hx-tactile h-7 rounded-full border px-2.5 text-[11.5px] font-semibold transition-colors",
                  pitfallCat === cat
                    ? "border-brand bg-brand-soft text-brand"
                    : "border-line bg-surface text-ink-2 hover:bg-subtle"
                )}
              >
                {PITFALL_CATEGORY_LABELS[cat]}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-2.5">
            {visiblePitfalls.map((p, idx) => (
              <article
                key={p.id}
                className="rounded-xl border border-line bg-subtle/30 p-3.5 text-[12.5px]"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="num rounded bg-surface px-1.5 py-0.5 font-mono text-[11px] font-bold text-ink-2 ring-1 ring-line">
                    #{String(idx + 1).padStart(2, "0")}
                  </span>
                  <span
                    className={cn(
                      "rounded-full px-2 py-0.5 text-[10.5px] font-semibold",
                      p.sourceKind === "official"
                        ? "bg-ok-bg text-ok"
                        : "bg-brand-soft text-brand"
                    )}
                  >
                    {p.sourceKind === "official" ? "官方硬规" : "社区实操"}
                  </span>
                  <h3 className="font-bold text-ink">{p.titleZh}</h3>
                </div>
                <p className="mt-1.5 leading-relaxed text-ink-3">
                  <strong className="text-ink-2">常见踩坑：</strong>
                  {p.symptomZh}
                </p>
                <p className="mt-1 leading-relaxed text-ink-2">
                  <strong className="text-ok">正确做法：</strong>
                  {p.fixZh}
                </p>
              </article>
            ))}
          </div>
        </div>
      ) : null}

      {/* TAB 3: DIY vs Agency 5 Red Lines + Copyable WeChat Prompt */}
      {resolvedTab === "agency" ? (
        <div className="flex flex-col gap-3.5">
          <div className="rounded-xl border border-brand/25 bg-brand-soft/45 p-3.5 text-[12.5px] leading-relaxed text-ink-2">
            <strong className="text-ink">什么时候 DIY vs 找中介？</strong>
            材料清晰、自己能用桌面版 Adobe Reader 填表并用本平台预检器自查的本硕博同学，
            <strong className="text-ink">完全可以 DIY</strong>（省下 ¥1,500–3,000 服务费且 100% 掌控账户与 VAN）。
            若因课业/截稿实在没精力而委托中介，请务必书面守住以下 <strong className="text-ink">5 条红线</strong>：
          </div>

          <div className="grid grid-cols-1 gap-2">
            {AGENCY_FIVE_RED_LINES.map((item) => (
              <div
                key={item.id}
                className="flex items-start gap-2.5 rounded-xl border border-line bg-subtle/30 p-3 text-[12.5px]"
              >
                <span className="mt-0.5 shrink-0 rounded-md bg-err-bg px-2 py-0.5 text-[11px] font-bold text-err-ink">
                  {item.number}
                </span>
                <div className="min-w-0 flex-1 leading-relaxed">
                  <div className="font-bold text-ink">{item.titleZh}</div>
                  <p className="mt-0.5 text-ink-2">{item.detailZh}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="rounded-xl border border-line bg-subtle/40 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-[13px] font-bold text-ink">
                <ShieldAlert className="h-4 w-4 text-brand" />
                <span>可直接发给中介的微信文字确认话术</span>
              </div>
              <CopyButton
                text={AGENCY_COPYABLE_WECHAT_PROMPT}
                label="一键复制话术"
                toastLabel="中介把关沟通话术"
              />
            </div>
            <p className="mt-2 whitespace-pre-line rounded-lg border border-line bg-surface p-3 text-[12px] leading-relaxed text-ink-2">
              {AGENCY_COPYABLE_WECHAT_PROMPT}
            </p>
          </div>
        </div>
      ) : null}

      {/* TAB 4: AAAI-27 Real Community Field Intel */}
      {resolvedTab === "aaai_intel" && isAaai27 ? (
        <div className="flex flex-col gap-3.5">
          {/* Exact 5-milestone horizontal/grid timeline strip */}
          {conference.keyMilestones && conference.keyMilestones.length > 0 ? (
            <div className="rounded-xl border border-brand/25 bg-brand-soft/35 p-3.5">
              <div className="mb-2 flex items-center gap-1.5 text-[13px] font-bold text-brand">
                <Sparkles className="h-4 w-4" />
                <span>AAAI-27 真实核验关键死线（已自动写入「导出日历 .ics」）</span>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {conference.keyMilestones.map((m) => (
                  <div
                    key={`${m.date}-${m.labelZh}`}
                    className="rounded-lg border border-line bg-surface p-2.5 text-[12px]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <strong className="num font-mono text-brand">{m.date}</strong>
                      <span className="font-bold text-ink">{m.labelZh}</span>
                    </div>
                    <p className="mt-1 leading-relaxed text-ink-2">{m.detailZh}</p>
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          <div className="grid grid-cols-1 gap-2.5">
            {AAAI_2027_COMMUNITY_FIELD_NOTES.map((tip) => (
              <article
                key={tip.id}
                className="rounded-xl border border-line bg-subtle/30 p-3.5 text-[12.5px]"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-md bg-surface px-2 py-0.5 text-[11px] font-bold text-ink ring-1 ring-line">
                    {tip.topicZh}
                  </span>
                  <span
                    className={cn(
                      "rounded-full px-2 py-0.5 text-[10.5px] font-semibold",
                      tip.sourceKind === "official"
                        ? "bg-ok-bg text-ok"
                        : "bg-brand-soft text-brand"
                    )}
                  >
                    {tip.sourceKind === "official" ? "官方口径" : "群聊实战经验"}
                  </span>
                  <h3 className="font-bold text-ink">{tip.titleZh}</h3>
                </div>
                <ul className="mt-2 flex flex-col gap-1.5 pl-4 leading-relaxed text-ink-2 list-disc">
                  {tip.bulletsZh.map((b) => (
                    <li key={b}>{b}</li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </div>
      ) : null}

      {/* Transparent Open-Source Repository Citations & Copyright Attribution */}
      <div className="rounded-xl border border-line bg-subtle/40 p-3.5 text-[12px]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 font-bold text-ink">
            <ShieldCheck className="h-4 w-4 shrink-0 text-ok" />
            <span>参考仓库引用、版权归属与开源致谢</span>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-[11.5px]">
            <Link
              href="/about#open-source-notices"
              className="font-semibold text-brand no-underline hover:underline"
            >
              完整开源声明与许可 ↗
            </Link>
            <a
              href="https://github.com/wookat/huixing"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-medium text-ink-2 no-underline hover:text-brand hover:underline"
            >
              <span>本站 GitHub：wookat/huixing</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </div>

        <p className="mt-1.5 text-[11.5px] leading-relaxed text-ink-3">
          本模块充分尊重原作者知识产权。以下为本站梳理与设计所参考的官方来源、社区开源仓库链接及权利说明（推荐直接访问原仓库阅读完整版本并 Star 支持原作者；实际递签一切以目的国官方实时清单为准）：
        </p>

        <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
          {FIELD_GUIDE_ATTRIBUTIONS.map((attr) => (
            <div
              key={attr.id}
              className="flex flex-col gap-1 rounded-lg border border-line bg-surface p-2.5 text-[11.5px]"
            >
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                {attr.url ? (
                  <a
                    href={attr.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-bold text-brand no-underline hover:underline"
                  >
                    <span>{attr.repoSlug || attr.nameZh}</span>
                    <ExternalLink className="h-3 w-3 shrink-0" />
                  </a>
                ) : (
                  <strong className="font-bold text-ink">{attr.nameZh}</strong>
                )}
                <span className="rounded-full bg-subtle px-2 py-0.5 text-[10px] font-semibold text-ink-2">
                  {attr.licenseOrTypeZh}
                </span>
              </div>
              <div className="text-ink-2">
                作者：{attr.author}
                {attr.copyrightNotice ? ` · ${attr.copyrightNotice}` : ""}
              </div>
              <div className="leading-relaxed text-ink-3">{attr.contributionZh}</div>
              {attr.url ? (
                <a
                  href={attr.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="truncate font-mono text-[10.5px] text-ink-3 no-underline hover:text-brand hover:underline"
                >
                  {attr.url}
                </a>
              ) : null}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
