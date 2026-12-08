"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRightLeft, CreditCard, ShieldCheck } from "lucide-react";
import { ChecklistItem } from "@/components/ui/checklist-item";
import { useTrip } from "@/lib/trip-store";
import { cn } from "@/lib/cn";

const CARD_CHANNELS = [
  {
    name: "中国银行长城跨境通国际借记卡（Visa / Mastercard）",
    tag: "在校生零门槛 · 无需收入证明",
    tagCls: "bg-ok-bg text-ok",
    annualFee: "免年费与账户管理费",
    fxFee: "0% 货币转换费（支持近 20 种外币原币扣账）",
    summary: "国际借记卡，不查工作收入证明，年满 18 岁高校本硕博学生凭身份证到中行境内网点即可当日开卡。",
    tips: [
      "手机银行直接人民币购汇存入（美元/加元/欧元/英镑/日元/澳元等），刷卡自动原币扣款",
      "可顺畅缴国际会议注册费、IRCC/美领馆网申签证费与海外机票",
      "借记卡入住欧美酒店前台刷押金时解冻较慢，建议出国前再配一张芯片信用卡兜底",
    ],
  },
  {
    name: "工商银行宇宙星座信用卡（校园版 · 1+1 套卡）",
    tag: "在校大学生友好 · 终身免年费",
    tagCls: "bg-brand-soft text-brand",
    annualFee: "有效期内免年费（校园版终身免）",
    fxFee: "0% 外汇兑换手续费（Visa 单标外币卡）",
    summary: "面向高校在校生的「银联 + Visa 多币种」1+1 双卡组合（支持 10 种外币直接入账），适合线上缴费与境外刷卡。",
    tips: [
      "在校生可通过工行校园专属通道合规申请，无须工作单位证明，有效期内免年费",
      "校园版初始通常为 0 额度（须提前在工行 App 购汇存入对应外币或人民币溢缴款后使用）；若需信用额度刷海外酒店前台押金，请提前确认授信或配家长附属卡",
      "持卡人英文拼音须与护照一致，10 种外币以外的交易同样 0% 外汇兑换手续费",
    ],
  },
  {
    name: "中国银行卓隽留学信用卡 / 招行全币种国际卡",
    tag: "家长主卡 + 学生附属卡最稳",
    tagCls: "bg-brand-soft text-brand",
    annualFee: "有效期内免年费",
    fxFee: "免收 1.5% 货币转换手续费",
    summary: "若在校暂无独立授信额度，由父母开立主卡并挂靠「本人姓名」附属外币卡是最稳妥合规方案。",
    tips: [
      "中行卓隽支持美元/英镑/欧元/澳元等对应币种直联入账；招行全币种统一自动人民币入账还款",
      "附属卡卡面印制学生本人护照拼音，酒店入住登记、刷押金与开分拆水单零障碍",
      "线上交早鸟注册费急用时亦可先由导师/家长代付，保存完整 Paid Invoice 即可",
    ],
  },
  {
    name: "建设银行龙卡畅享 MUSE 信用卡（Visa 单标）",
    tag: "应届/青年跨境消费常用",
    tagCls: "bg-subtle text-ink-2",
    annualFee: "有效期内免年费",
    fxFee: "0% 外汇兑换手续费（人民币入账）",
    summary: "面向高校毕业生与年轻跨境群体的 Visa 芯片单标卡，适合外币消费人民币直接还款。",
    tips: [
      "支持境外非接拍卡（Tap to Pay），适合伦敦地铁、旧金山 BART、悉尼轻轨等直接拍卡进出站",
      "在校尚未毕业学生申领前请先在建行 App 核对当地校园批核政策，或优先选中行跨境通/工行校园版",
    ],
  },
];

const CARD_CHECKLIST = [
  {
    id: "card-cnp",
    title: "在手机银行开启「境外无卡支付 / 境外网上支付」",
    sub: "新卡常默认关闭境外无卡交易，导致会议注册或签证官网扣款直接失败。",
  },
  {
    id: "card-limit",
    title: "调高单笔与单日境外限额至 ¥10,000 以上",
    sub: "覆盖会议注册费、签证费与机票单笔支出，避免触发风控拦截。",
  },
  {
    id: "card-dcc",
    title: "境外 POS 刷卡与取现一律选择「当地原币种」结算（拒绝 DCC 动态人民币结算）",
    sub: "刷卡机弹出「用 CNY 还是当地货币结算」时务必选当地币种（USD/CAD/EUR/JPY 等），避免 3%–8% 隐性汇损。",
  },
  {
    id: "card-chip",
    title: "确认实体卡带芯片且免外币转换费（勿只靠单标银联或纯虚拟卡）",
    sub: "海外会议网关多拒收单标银联；纯虚拟预付卡在酒店前台大概率无法刷押金。",
  },
  {
    id: "card-vpn-avs",
    title: "付会议注册费若卡顿先关 VPN，遇「AVS mismatch」先查账单再重试",
    sub: "AAA/IEEE 等海外支付网关开代理易超时；报错 AVS mismatch 时银行仍可能已扣临时预授权，核对未重复扣款后再切换卡种或联系银行核实账单地址。",
  },
];

const FX_CURRENCIES = ["USD", "CAD", "EUR", "GBP", "JPY", "AUD", "BRL", "HKD", "SGD"] as const;

export default function ForeignCardsChannelPage() {
  const { ctx, fxRates, checkState, toggleCheck } = useTrip();
  const conf = ctx.conference;
  const [fxCur, setFxCur] = useState<(typeof FX_CURRENCIES)[number]>("USD");
  const [fxAmount, setFxAmount] = useState(String(conf.registrationUsd.studentEarly));

  const rate = fxRates.cnyPerUnit[fxCur] ?? fxRates.cnyPerUnit.USD;
  const convertedCny = Math.round((Number(fxAmount) || 0) * rate);

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-surface px-5 py-4 shadow-[var(--sh-sm)]">
        <div>
          <h1 className="flex items-center gap-2 text-[19px] font-bold tracking-tight text-ink">
            <CreditCard className="h-5 w-5 text-brand" />
            <span>学生外币卡办理专区（2026 核验细则）</span>
          </h1>
          <p className="mt-1 text-[13px] text-ink-2">
            覆盖会议早鸟注册、使领馆网申签证与海外酒店前台押金；下方实时汇率同步自 {fxRates.sourceLabelZh}（{fxRates.updatedAt}）。
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <span className="rounded-full bg-warn-bg px-3 py-1 text-[12px] font-semibold text-warn-ink">
            建议提前 2–3 周办理实体卡
          </span>
          <Link
            href={`/c/${conf.id}`}
            className="hx-tactile inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-line-strong bg-surface px-3.5 text-[13px] font-semibold text-ink no-underline hover:bg-subtle"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>返回备料工作台</span>
          </Link>
        </div>
      </section>

      {/* Live ECB Multi-Currency Quick Calculator */}
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-surface px-5 py-4 shadow-[var(--sh-sm)]">
        <div className="flex items-center gap-2 text-[14px] font-bold text-ink">
          <ArrowRightLeft className="h-4 w-4 text-brand" />
          <span>实时购汇与扣款换算（{fxRates.sourceLabelZh}）</span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="选择外币币种"
            value={fxCur}
            onChange={(e) => setFxCur(e.target.value as (typeof FX_CURRENCIES)[number])}
            className="h-9 rounded-lg border border-line-strong bg-surface px-2.5 text-[13px] font-semibold text-ink outline-none focus:border-brand"
          >
            {FX_CURRENCIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <input
            aria-label="外币金额"
            type="number"
            min={0}
            value={fxAmount}
            onChange={(e) => setFxAmount(e.target.value)}
            className="num h-9 w-28 rounded-lg border border-line-strong bg-surface px-3 text-[13.5px] font-semibold text-ink outline-none focus:border-brand"
          />
          <span className="num text-[14px] text-ink-2">
            ≈ <strong className="text-[16px] font-bold text-brand">¥{convertedCny.toLocaleString("en-US")}</strong>
            <span className="ml-1.5 text-[11.5px] text-ink-3">（1 {fxCur} ≈ ¥{rate.toFixed(fxCur === "JPY" ? 4 : 3)}）</span>
          </span>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {CARD_CHANNELS.map((c) => (
          <article
            key={c.name}
            className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-5 shadow-[var(--sh-sm)]"
          >
            <div className="flex flex-col items-start gap-2">
              <span className={cn("rounded-full px-2.5 py-0.5 text-[11.5px] font-semibold", c.tagCls)}>
                {c.tag}
              </span>
              <h2 className="text-[15.5px] font-bold leading-snug text-ink">{c.name}</h2>
            </div>
            <div className="flex flex-wrap gap-2 text-[12px]">
              <span className="rounded-lg bg-subtle px-2.5 py-1 text-ink-2">
                <strong className="text-ink">年费：</strong>{c.annualFee}
              </span>
              <span className="rounded-lg bg-subtle px-2.5 py-1 text-ink-2">
                <strong className="text-ink">货转费：</strong>{c.fxFee}
              </span>
            </div>
            <p className="text-[13px] leading-relaxed text-ink-2">{c.summary}</p>
            <ul className="mt-1 flex flex-col gap-1.5 pl-4 text-[12.5px] leading-relaxed text-ink-2 list-disc">
              {c.tips.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          </article>
        ))}
      </div>

      <section className="rounded-2xl border border-line bg-surface p-5 shadow-[var(--sh-sm)]">
        <div className="mb-2 flex items-center gap-2 px-1">
          <ShieldCheck className="h-4 w-4 text-brand" />
          <h2 className="text-[15.5px] font-bold text-ink">首次境外刷卡前必检 4 项设置</h2>
        </div>
        <div className="divide-y divide-line">
          {CARD_CHECKLIST.map((item) => {
            const key = `v2-card-${item.id}`;
            return (
              <ChecklistItem
                key={item.id}
                checked={Boolean(checkState[key])}
                onToggle={() => toggleCheck(key)}
                title={item.title}
                description={item.sub}
              />
            );
          })}
        </div>
      </section>
    </div>
  );
}
