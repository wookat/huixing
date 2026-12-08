"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRightLeft,
  Banknote,
  Building2,
  CheckCircle2,
  CreditCard,
  Receipt,
  ShieldCheck,
  Smartphone,
} from "lucide-react";
import { SlidingTabs, PageStageTransition, type SlidingTabItem } from "@/components/MotionPrimitives";
import { ChecklistItem } from "@/components/ui/checklist-item";
import {
  FX_CONVERSION_STEPS,
  resolveDestinationMoneyProfile,
  RMB_ABROAD_METHODS,
  type SupportedFxCurrency,
} from "@/lib/fx-spending-guide";
import { useTrip } from "@/lib/trip-store";
import { cn } from "@/lib/cn";

type MoneyTabId = "fx_flow" | "cards" | "checklist";

const CARD_CHANNELS = [
  {
    name: "中国银行长城跨境通国际借记卡（Visa / Mastercard）",
    tag: "在校生零门槛 · 无需收入证明",
    fxBadge: "须先在手机银行购汇（选现汇）存入",
    tagCls: "bg-ok-bg text-ok",
    annualFee: "免年费与账户管理费",
    fxFee: "0% 货币转换费（支持近 20 种外币原币扣账）",
    summary: "国际借记卡，不查工作收入证明，年满 18 岁高校本硕博学生凭身份证到中行境内网点即可当日开卡。",
    tips: [
      "手机银行「结售汇」直接人民币买对应外币现汇（美元/加元/欧元/英镑/日元/澳元等）存入，刷卡自动原币扣款",
      "可顺畅缴国际会议注册费、IRCC/美领馆网申签证费与海外机票",
      "借记卡入住欧美酒店前台刷押金时冻结真实现金且解冻较慢（15–30 天），建议出国前再配一张授信芯片信用卡兜底",
    ],
  },
  {
    name: "工商银行宇宙星座信用卡（校园版 · 1+1 套卡）",
    tag: "在校大学生友好 · 终身免年费",
    fxBadge: "0 额度须先购汇或存人民币溢缴款",
    tagCls: "bg-brand-soft text-brand",
    annualFee: "有效期内免年费（校园版终身免）",
    fxFee: "0% 外汇兑换手续费（Visa 单标外币卡）",
    summary: "面向高校在校生的「银联 + Visa 多币种」1+1 双卡组合（支持 10 种外币直接入账），线上缴费与网点批卡快。",
    tips: [
      "在校生可通过工行校园专属通道合规申请，无须工作单位证明，有效期内免年费",
      "校园版初始通常为 0 额度（须提前在工行 App 购汇存入对应外币或人民币溢缴款后使用）；刷酒店前台押金建议配家长附属卡",
      "持卡人英文拼音须与护照一致，10 种外币以外的交易同样 0% 外汇兑换手续费",
    ],
  },
  {
    name: "中国银行卓隽留学信用卡 / 招行全币种国际卡",
    tag: "家长主卡 + 学生附属卡最稳",
    fxBadge: "免提前购汇 · 刷卡后人民币还款",
    tagCls: "bg-brand-soft text-brand",
    annualFee: "有效期内免年费",
    fxFee: "免收 1.5% 货币转换手续费",
    summary: "若在校暂无独立授信额度，由父母开立主卡并挂靠「本人姓名」附属外币卡是最稳妥合规方案，住酒店刷押金零压力。",
    tips: [
      "招行全币种统一自动人民币入账还款，省去手工购汇；中行卓隽多币种记得在 App 开启「自动购汇还款」防漏还外币",
      "附属卡卡面印制学生本人护照拼音，酒店入住登记、刷押金与开分拆水单零障碍",
      "线上交早鸟注册费急用时亦可先由导师/家长代付，保存完整 Paid Invoice 即可",
    ],
  },
  {
    name: "建设银行龙卡畅享 MUSE 信用卡（Visa 单标）",
    tag: "应届/青年跨境消费常用",
    fxBadge: "免提前购汇 · 人民币入账还款",
    tagCls: "bg-subtle text-ink-2",
    annualFee: "有效期内免年费",
    fxFee: "0% 外汇兑换手续费（人民币入账）",
    summary: "面向高校毕业生与年轻跨境群体的 Visa 芯片单标卡，适合外币消费人民币直接还款。",
    tips: [
      "支持境外非接拍卡（Tap to Pay），适合伦敦地铁、旧金山 BART、悉尼轻轨与新加坡 MRT 直接拍卡进出站",
      "在校尚未毕业学生申领前请先在建行 App 核对当地校园批核政策，或优先选中行跨境通/工行校园版",
    ],
  },
];

const PRE_TRIP_CHECKLIST = [
  {
    id: "card-roaming",
    title: "提前免费开通国内手机号「国际及港澳台漫游」（收银行 3DS 支付验证码！）",
    sub: "移动/联通/电信开通国际漫游功能本身免费、海外仅收验证短信免费；落地后把国内卡的数据流量漫游关掉，上网另用海外 eSIM/流量包。",
  },
  {
    id: "card-cnp",
    title: "在手机银行开启「境外无卡/网上支付」与「境外实体刷卡权限」",
    sub: "新卡常默认关闭境外无卡交易，导致会议注册、签证官网或 Uber 绑卡直接扣款失败。",
  },
  {
    id: "card-limit",
    title: "调高单笔与单日境外限额至 ¥10,000 以上，并尽量带「2 卡 + 少量零钞」",
    sub: "覆盖会议注册费、签证费与酒店押金；两张不同银行/卡组织芯片卡互为备份，防单卡突发风控锁卡。",
  },
  {
    id: "card-dcc",
    title: "境外 POS 刷卡与 ATM 取现一律选「当地原币种」结算（坚决拒选 CNY / DCC）",
    sub: "刷卡机弹出「用 CNY 还是 CAD/USD/EUR/JPY 结算」时务必选当地币种，避免被收单行吃掉 3%–8% 隐性汇损。",
  },
  {
    id: "card-vpn-avs",
    title: "线上付会议注册费卡顿先关 VPN；遇「AVS mismatch」先核账单再重试",
    sub: "海外支付网关开代理易超时；报错 AVS mismatch 时银行仍可能已扣一笔临时预授权，核对未重复扣款后再换卡或重试。",
  },
];

const POST_TRIP_CHECKLIST = [
  {
    id: "post-autorepay",
    title: "回国后第一时间检查外币账单，多币种信用卡务必开通「自动购汇还款」",
    sub: "防止只还了人民币账单却漏还几美元/加元外币欠款，产生高额循环利息并影响个人征信。",
  },
  {
    id: "post-reimburse-proof",
    title: "留齐高校公费报销 3 件套：英文原版 Invoice/Folio + 刷卡小票 + 银行扣款人民币账单截图",
    sub: "高校财务处通常按刷卡当日银行实际扣款折算的人民币金额核销，务必保留带有交易日期与实扣人民币的银行电子账单。",
  },
  {
    id: "post-cash-leftover",
    title: "剩余小额当地纸币尽量在机场免税店/餐饮花掉或留作下次用",
    sub: "银行回收外币纸币的「现钞买入价」比现汇低 1%–3%，且多数网点不收外币硬币，尽量别带回大把零钱再换回人民币。",
  },
];

const FX_CURRENCIES: readonly SupportedFxCurrency[] = [
  "USD",
  "CAD",
  "EUR",
  "GBP",
  "JPY",
  "AUD",
  "BRL",
  "HKD",
  "SGD",
];

export default function ForeignCardsChannelPage() {
  const { ctx, fxRates, checkState, toggleCheck } = useTrip();
  const conf = ctx.conference;

  const moneyProfile = useMemo(() => resolveDestinationMoneyProfile(conf), [conf]);
  const [activeTab, setActiveTab] = useState<MoneyTabId>("fx_flow");
  const [fxCur, setFxCur] = useState<SupportedFxCurrency>(
    moneyProfile.isDomesticNoFx ? "USD" : moneyProfile.currency
  );
  const [fxAmount, setFxAmount] = useState(
    moneyProfile.isDomesticNoFx
      ? String(conf.registrationUsd.studentEarly)
      : String(moneyProfile.quickCashAmount || conf.registrationUsd.studentEarly)
  );

  // Sync currency defaults cleanly when user switches conferences
  useEffect(() => {
    if (!moneyProfile.isDomesticNoFx) {
      setFxCur(moneyProfile.currency);
      setFxAmount(String(moneyProfile.quickCashAmount || 200));
    } else {
      setFxCur("USD");
      setFxAmount(String(conf.registrationUsd.studentEarly));
    }
  }, [conf.id, conf.registrationUsd.studentEarly, moneyProfile.currency, moneyProfile.isDomesticNoFx, moneyProfile.quickCashAmount]);

  const rate = fxRates.cnyPerUnit[fxCur] ?? fxRates.cnyPerUnit.USD;
  const convertedCny = Math.round((Number(fxAmount) || 0) * rate);

  const totalChecklist = PRE_TRIP_CHECKLIST.length + POST_TRIP_CHECKLIST.length;
  const doneChecklist =
    PRE_TRIP_CHECKLIST.filter((i) => checkState[`v2-card-${i.id}`]).length +
    POST_TRIP_CHECKLIST.filter((i) => checkState[`v2-card-${i.id}`]).length;

  const tabItems: ReadonlyArray<SlidingTabItem<MoneyTabId>> = useMemo(
    () => [
      { id: "fx_flow", label: "人民币怎么去国外用 · 换汇与约现钞" },
      { id: "cards", label: `学生外币卡办理 (${CARD_CHANNELS.length})` },
      { id: "checklist", label: `行前设置与回国报销 (${doneChecklist}/${totalChecklist})` },
    ],
    [doneChecklist, totalChecklist]
  );

  return (
    <div className="flex flex-col gap-5">
      {/* Calm Header Strip */}
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-surface px-5 py-4 shadow-[var(--sh-sm)]">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="flex items-center gap-2 text-[19px] font-bold tracking-tight text-ink">
              <CreditCard className="h-5 w-5 shrink-0 text-brand" />
              <span>学生外币卡与换汇用钱全流程</span>
            </h1>
            <span className="rounded-full bg-brand-soft px-2.5 py-0.5 text-[11.5px] font-semibold text-brand">
              {conf.shortName} · {conf.cityZh}（{moneyProfile.currencyNameZh}）
            </span>
          </div>
          <p className="mt-1 text-[13px] text-ink-2">
            从办理外币卡、手机银行合规购汇与预约取零钞、免费开国际漫游收验证码，到境外拒选 DCC 与回国还款报销全闭环。
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <span className="rounded-full bg-warn-bg px-3 py-1 text-[12px] font-semibold text-warn-ink">
            实体卡提前 2–3 周 · 取现钞提前 1–3 天约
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

      {/* Live ECB Multi-Currency Quick Calculator with One-Click Conference Presets */}
      <section className="flex flex-col gap-3 rounded-2xl border border-line bg-surface px-5 py-4 shadow-[var(--sh-sm)]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-[14px] font-bold text-ink">
            <ArrowRightLeft className="h-4 w-4 text-brand" />
            <span>实时购汇与扣款换算（{fxRates.sourceLabelZh}）</span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              aria-label="选择外币币种"
              value={fxCur}
              onChange={(e) => setFxCur(e.target.value as SupportedFxCurrency)}
              className="h-9 rounded-lg border border-line-strong bg-surface px-2.5 text-[13px] font-semibold text-ink outline-none focus:border-brand"
            >
              {FX_CURRENCIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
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
              <span className="ml-1.5 text-[11.5px] text-ink-3">
                （1 {fxCur} ≈ ¥{rate.toFixed(fxCur === "JPY" ? 4 : 3)}）
              </span>
            </span>
          </div>
        </div>

        {/* One-Click Presets */}
        <div className="flex flex-wrap items-center gap-1.5 border-t border-line pt-2.5 text-[12px]">
          <span className="text-ink-3">常用速算：</span>
          <button
            type="button"
            onClick={() => {
              setFxCur("USD");
              setFxAmount(String(conf.registrationUsd.studentEarly));
            }}
            className="hx-tactile rounded-full border border-line bg-subtle/50 px-2.5 py-0.5 font-medium text-ink-2 hover:border-brand hover:text-brand"
          >
            {conf.shortName} 学生早鸟注册 USD ${conf.registrationUsd.studentEarly}
          </button>
          {!moneyProfile.isDomesticNoFx && moneyProfile.quickCashAmount > 0 ? (
            <button
              type="button"
              onClick={() => {
                setFxCur(moneyProfile.currency);
                setFxAmount(String(moneyProfile.quickCashAmount));
              }}
              className="hx-tactile rounded-full border border-line bg-subtle/50 px-2.5 py-0.5 font-medium text-ink-2 hover:border-brand hover:text-brand"
            >
              {conf.cityZh}建议应急现金 {moneyProfile.currency} {moneyProfile.quickCashAmount.toLocaleString("en-US")}
            </button>
          ) : null}
          {conf.countryCode === "CA" ? (
            <button
              type="button"
              onClick={() => {
                setFxCur("CAD");
                setFxAmount("185");
              }}
              className="hx-tactile rounded-full border border-line bg-subtle/50 px-2.5 py-0.5 font-medium text-ink-2 hover:border-brand hover:text-brand"
            >
              加签官费 + 指纹 CAD $185
            </button>
          ) : null}
        </div>
      </section>

      {/* Main Clean 3-Tab Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SlidingTabs
          items={tabItems}
          value={activeTab}
          onChange={setActiveTab}
          layoutId="hx-cards-fx-tabs"
          ariaLabel="外币卡与换汇模块切换"
          className="seg-group"
          buttonStyle={{ padding: "6px 14px", fontSize: 13 }}
        />
      </div>

      <PageStageTransition transitionKey={activeTab} direction={0}>
        {/* ===============================================================
            TAB 1: 人民币怎么去国外用 · 换汇与约现钞全流程
           =============================================================== */}
        {activeTab === "fx_flow" ? (
          <div className="flex flex-col gap-5">
            {/* Destination-Specific Money Advice Card */}
            <section className="rounded-2xl border border-brand/25 bg-brand-soft/35 p-5 shadow-[var(--sh-sm)]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Banknote className="h-5 w-5 text-brand" />
                  <h2 className="text-[15.5px] font-bold text-ink">
                    当前目标会议（{conf.shortName} · {conf.cityZh}）用钱与带现金建议
                  </h2>
                </div>
                <span className="rounded-full bg-surface px-2.5 py-0.5 text-[11.5px] font-bold text-brand ring-1 ring-brand/25">
                  {moneyProfile.currencyNameZh}
                </span>
              </div>

              <div className="mt-3.5 grid grid-cols-1 gap-3 md:grid-cols-2">
                <div className="rounded-xl border border-line bg-surface p-3.5 text-[12.5px]">
                  <div className="font-bold text-ink">建议随身应急现金</div>
                  <p className="mt-1 font-semibold text-brand">{moneyProfile.recommendedCashLabelZh}</p>
                  <p className="mt-1 leading-relaxed text-ink-2">{moneyProfile.cashDenominationTipZh}</p>
                </div>
                <div className="rounded-xl border border-line bg-surface p-3.5 text-[12.5px]">
                  <div className="font-bold text-ink">刷卡环境与支付宝/微信覆盖</div>
                  <p className="mt-1 leading-relaxed text-ink-2">{moneyProfile.cardCoverageZh}</p>
                  <p className="mt-1 leading-relaxed text-ink-3">{moneyProfile.alipayWechatNoteZh}</p>
                </div>
                <div className="rounded-xl border border-line bg-surface p-3.5 text-[12.5px]">
                  <div className="font-bold text-ink">酒店押金与当地消费贴士</div>
                  <p className="mt-1 leading-relaxed text-ink-2">{moneyProfile.hotelDepositHintZh}</p>
                  <p className="mt-1 leading-relaxed text-ink-3">{moneyProfile.localPaymentTipZh}</p>
                </div>
                <div className="rounded-xl border border-line bg-surface p-3.5 text-[12.5px]">
                  <div className="font-bold text-ink">出入境携钞免申报红线</div>
                  <p className="mt-1 leading-relaxed text-ink-2">{moneyProfile.customsEntryCapZh}</p>
                  <p className="mt-1 text-warn-ink">
                    超额携钞未申报面临罚款或没收；短期参会带 ¥1,000–3,000 等值零钞完全在安全范围内。
                  </p>
                </div>
              </div>
            </section>

            {/* 4 Legal Ways to Spend RMB Abroad */}
            <section className="rounded-2xl border border-line bg-surface p-5 shadow-[var(--sh-sm)]">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-[15.5px] font-bold text-ink">人民币怎么去国外花？（4 种合规方式对比）</h2>
                  <p className="mt-0.5 text-[12.5px] text-ink-2">
                    不同卡片决定「要不要自己先换汇」——看清手里的卡属于哪一类，出门就不会刷卡失败。
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {RMB_ABROAD_METHODS.map((m) => (
                  <div
                    key={m.id}
                    className="flex flex-col justify-between gap-2 rounded-xl border border-line bg-subtle/35 p-4 text-[12.5px]"
                  >
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <strong className="text-[14px] text-ink">{m.methodZh}</strong>
                        <span
                          className={cn(
                            "rounded-full px-2 py-0.5 text-[10.5px] font-semibold",
                            m.needManualFxTone === "ok"
                              ? "bg-ok-bg text-ok"
                              : m.needManualFxTone === "warn"
                                ? "bg-warn-bg text-warn-ink"
                                : "bg-brand-soft text-brand"
                          )}
                        >
                          {m.needManualFxZh}
                        </span>
                      </div>
                      <p className="mt-1.5 leading-relaxed text-ink-2">{m.howItWorksZh}</p>
                    </div>
                    <div className="rounded-lg bg-surface px-2.5 py-1.5 text-[12px] text-ink-2 ring-1 ring-line">
                      <strong className="text-ink">最适合：</strong>
                      {m.bestForZh}
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* 3-Step Mobile Banking FX + Cash Reservation Flow */}
            <section className="rounded-2xl border border-line bg-surface p-5 shadow-[var(--sh-sm)]">
              <div className="mb-3 flex items-center gap-2">
                <Building2 className="h-4.5 w-4.5 text-brand" />
                <h2 className="text-[15.5px] font-bold text-ink">需要换汇 / 取外币现金怎么走流程？（3 步搞定）</h2>
              </div>

              <div className="flex flex-col gap-3">
                {FX_CONVERSION_STEPS.map((st) => (
                  <article
                    key={st.step}
                    className="rounded-xl border border-line bg-subtle/30 p-4 text-[12.5px]"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-md bg-brand px-2 py-0.5 text-[11px] font-bold text-white">
                          {st.step}
                        </span>
                        <h3 className="text-[14px] font-bold text-ink">{st.titleZh}</h3>
                      </div>
                      <span className="rounded-full bg-surface px-2.5 py-0.5 text-[11px] font-semibold text-ink-2 ring-1 ring-line">
                        {st.badgeZh}
                      </span>
                    </div>
                    <ul className="mt-2 flex list-disc flex-col gap-1.5 pl-5 leading-relaxed text-ink-2">
                      {st.bulletsZh.map((b) => (
                        <li key={b}>{b}</li>
                      ))}
                    </ul>
                  </article>
                ))}
              </div>

              {/* Anti-Fraud Private FX Red Line */}
              <div className="mt-3.5 flex items-start gap-2.5 rounded-xl border border-err-border bg-err-bg/55 p-3.5 text-[12.5px] leading-relaxed text-ink-2">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-err-ink" />
                <div>
                  <strong className="text-err-ink">合规防骗红线（严禁私人/群聊换汇）：</strong>
                  请务必只通过国内正规商业银行 App 结售汇与网点取钞，切勿在微信群、贴吧或小红书找陌生人「私下对敲换汇」——极易卷入涉诈资金链导致国内银行卡被司法冻结，且违反外汇管理规定。
                </div>
              </div>
            </section>
          </div>
        ) : null}

        {/* ===============================================================
            TAB 2: 学生外币卡办理专区
           =============================================================== */}
        {activeTab === "cards" ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {CARD_CHANNELS.map((c) => (
              <article
                key={c.name}
                className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-5 shadow-[var(--sh-sm)]"
              >
                <div className="flex flex-col items-start gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className={cn("rounded-full px-2.5 py-0.5 text-[11.5px] font-semibold", c.tagCls)}>
                      {c.tag}
                    </span>
                    <span className="rounded-full bg-subtle px-2.5 py-0.5 text-[11px] font-semibold text-ink-2">
                      {c.fxBadge}
                    </span>
                  </div>
                  <h2 className="text-[15.5px] font-bold leading-snug text-ink">{c.name}</h2>
                </div>
                <div className="flex flex-wrap gap-2 text-[12px]">
                  <span className="rounded-lg bg-subtle px-2.5 py-1 text-ink-2">
                    <strong className="text-ink">年费：</strong>
                    {c.annualFee}
                  </span>
                  <span className="rounded-lg bg-subtle px-2.5 py-1 text-ink-2">
                    <strong className="text-ink">货转费：</strong>
                    {c.fxFee}
                  </span>
                </div>
                <p className="text-[13px] leading-relaxed text-ink-2">{c.summary}</p>
                <ul className="mt-1 flex list-disc flex-col gap-1.5 pl-4 text-[12.5px] leading-relaxed text-ink-2">
                  {c.tips.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        ) : null}

        {/* ===============================================================
            TAB 3: 行前设置与回国还款/报销清单
           =============================================================== */}
        {activeTab === "checklist" ? (
          <div className="flex flex-col gap-4">
            <section className="rounded-2xl border border-line bg-surface p-5 shadow-[var(--sh-sm)]">
              <div className="mb-2 flex items-center justify-between gap-2 px-1">
                <div className="flex items-center gap-2">
                  <Smartphone className="h-4.5 w-4.5 text-brand" />
                  <h2 className="text-[15.5px] font-bold text-ink">一、出发前必检 5 项设置（含免费国际漫游与拒选 DCC）</h2>
                </div>
                <span className="num text-[12px] font-semibold text-brand">
                  {PRE_TRIP_CHECKLIST.filter((i) => checkState[`v2-card-${i.id}`]).length} / {PRE_TRIP_CHECKLIST.length}
                </span>
              </div>
              <div className="divide-y divide-line">
                {PRE_TRIP_CHECKLIST.map((item) => {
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

            <section className="rounded-2xl border border-line bg-surface p-5 shadow-[var(--sh-sm)]">
              <div className="mb-2 flex items-center justify-between gap-2 px-1">
                <div className="flex items-center gap-2">
                  <Receipt className="h-4.5 w-4.5 text-ok" />
                  <h2 className="text-[15.5px] font-bold text-ink">二、回国还款与高校财务报销收尾（3 项）</h2>
                </div>
                <span className="num text-[12px] font-semibold text-ok">
                  {POST_TRIP_CHECKLIST.filter((i) => checkState[`v2-card-${i.id}`]).length} / {POST_TRIP_CHECKLIST.length}
                </span>
              </div>
              <div className="divide-y divide-line">
                {POST_TRIP_CHECKLIST.map((item) => {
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
              <div className="mt-3 flex items-center gap-2 rounded-xl bg-ok-bg/50 px-3.5 py-2.5 text-[12px] text-ink-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-ok" />
                <span>
                  所有勾选进度会自动保存在当前浏览器中，方便临行前与回国报销时逐项核对。
                </span>
              </div>
            </section>

            <div className="flex items-center gap-2 rounded-xl border border-line bg-subtle/40 px-4 py-3 text-[12px] text-ink-3">
              <ShieldCheck className="h-4 w-4 shrink-0 text-brand" />
              <span>
                以上各银行卡片政策、购汇限额与机场/地铁拍卡规则请以发卡行手机银行与国家外汇管理局当季最新公告为准。
              </span>
            </div>
          </div>
        ) : null}
      </PageStageTransition>
    </div>
  );
}
