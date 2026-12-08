import type { ConferencePlaybook, CountryCode } from "@anchorpass/playbooks";

export type SupportedFxCurrency =
  | "USD"
  | "CAD"
  | "EUR"
  | "GBP"
  | "JPY"
  | "AUD"
  | "BRL"
  | "HKD"
  | "SGD";

export interface DestinationMoneyProfile {
  currency: SupportedFxCurrency;
  currencyNameZh: string;
  isDomesticNoFx: boolean;
  recommendedCashLabelZh: string;
  quickCashAmount: number;
  hotelDepositHintZh: string;
  customsEntryCapZh: string;
  cardCoverageZh: string;
  alipayWechatNoteZh: string;
  cashDenominationTipZh: string;
  localPaymentTipZh: string;
}

const EURO_COUNTRIES = new Set<CountryCode>([
  "AT", "DE", "FR", "IT", "ES", "NL", "BE", "PT", "IE", "FI", "GR", "HR", "EE", "LT", "LU", "SI", "SK", "MT", "CY",
]);

export function resolveDestinationMoneyProfile(
  conference: Pick<ConferencePlaybook, "countryCode" | "cityZh" | "localTransit">
): DestinationMoneyProfile {
  const cc = conference.countryCode;

  if (cc === "CN") {
    return {
      currency: "USD",
      currencyNameZh: "人民币（CNY，无需换汇）",
      isDomesticNoFx: true,
      recommendedCashLabelZh: "无需换外币（国内直接使用微信/支付宝/银联卡）",
      quickCashAmount: 0,
      hotelDepositHintZh: "国内酒店押金可用微信/支付宝信用住或普通储蓄卡/信用卡",
      customsEntryCapZh: "中国内地办会，不涉及跨境携钞申报",
      cardCoverageZh: "全程使用人民币支付，无需办理外币卡或手机银行购汇。",
      alipayWechatNoteZh: "微信支付与支付宝全场景覆盖。",
      cashDenominationTipZh: "无需预约外币纸币。",
      localPaymentTipZh: "如需学校公费报销，优先使用本人公务卡或保留合规增值税电子发票与支付记录。",
    };
  }

  if (cc === "CA") {
    return {
      currency: "CAD",
      currencyNameZh: "加拿大元（CAD）",
      isDomesticNoFx: false,
      recommendedCashLabelZh: "CAD $150–300（约 ¥780–1,550 应急即可）",
      quickCashAmount: 200,
      hotelDepositHintZh: "入住刷押金约 CAD $200–250（优先用授信信用卡预授权，退房解冻快）",
      customsEntryCapZh: "加拿大入境免申报上限 CAD $10,000（中国出境免申报上限等值 USD $5,000）",
      cardCoverageZh: "Visa / Mastercard 实体芯片卡 + Apple Pay / Google Pay 覆盖 95%+ 商户、地铁票机与 Uber。",
      alipayWechatNoteZh: "蒙特利尔/温哥华/多伦多唐人街与机场部分商户支持，但常规餐厅、地铁与酒店押金仍须外币卡。",
      cashDenominationTipZh: "预约网点取钞时请备注选 CAD $10 / $20 小面额零钞，避免全领 $100 大钞小店找不开。",
      localPaymentTipZh: "魁北克标价不含 14.975% 消费税，堂食刷卡机通常会弹出 15%/18% 小费选项（按税前金额计算）；POS 机一律选 CAD 结算，拒选 CNY（防 DCC 汇损）。",
    };
  }

  if (cc === "US") {
    return {
      currency: "USD",
      currencyNameZh: "美元（USD）",
      isDomesticNoFx: false,
      recommendedCashLabelZh: "USD $150–300（约 ¥1,050–2,100 应急即可）",
      quickCashAmount: 200,
      hotelDepositHintZh: "北美酒店前台通常刷 USD $100–250/次 预授权押金，务必带实体芯片信用卡",
      customsEntryCapZh: "美国入境免申报上限 USD $10,000（中国出境免申报上限等值 USD $5,000）",
      cardCoverageZh: "Visa / Mastercard 与非接手机钱包覆盖几乎全部酒店、交通、餐厅与打车 App。",
      alipayWechatNoteZh: "仅部分华人餐厅、机场免税店与商圈支持，日常出行必须依赖实体外币卡。",
      cashDenominationTipZh: "取美元纸币优先要 $10 / $20 与少量 $1 / $5 零钞（便于给行李/酒店小费），勿全拿 $100。",
      localPaymentTipZh: "美国餐厅账单常先刷一笔预授权再加填小费，账单最终入账金额会以加完小费的实付为准；刷卡一律选 USD 原币结算。",
    };
  }

  if (cc === "JP") {
    return {
      currency: "JPY",
      currencyNameZh: "日元（JPY）",
      isDomesticNoFx: false,
      recommendedCashLabelZh: "JPY ¥20,000–40,000（约 ¥950–1,900，小店现金需求高于欧美）",
      quickCashAmount: 30000,
      hotelDepositHintZh: "多数日本商务酒店不收高额押金或仅需低额刷卡登记，刷芯片卡顺畅",
      customsEntryCapZh: "日本入境免申报上限 JPY ¥1,000,000（中国出境免申报上限等值 USD $5,000）",
      cardCoverageZh: "大商场、连锁酒店与便利店均支持外币卡与 Apple Pay；但部分老牌拉面馆、神社寺庙门票与郊区巴士仍只收现金。",
      alipayWechatNoteZh: "便利店（7-11/Lawson/FamilyMart）、药妆店与大百货支付宝/微信覆盖极高且常有汇率优惠。",
      cashDenominationTipZh: "国内银行换汇常多为 10,000 日元大钞，落地机场或便利店买瓶水即可破开零钱。",
      localPaymentTipZh: "强烈推荐 iPhone 用户出发前直接在「钱包」App 免费开虚拟 Suica / ICOCA 交通卡，直接用绑定银联/外币卡充值，坐地铁巴士与便利店一碰即付！",
    };
  }

  if (cc === "GB") {
    return {
      currency: "GBP",
      currencyNameZh: "英镑（GBP）",
      isDomesticNoFx: false,
      recommendedCashLabelZh: "GBP £80–150（约 ¥740–1,400，英国高度无现金化）",
      quickCashAmount: 100,
      hotelDepositHintZh: "酒店押金一般刷 £50–150 信用卡预授权",
      customsEntryCapZh: "英国入境免申报上限 GBP £10,000（中国出境免申报上限等值 USD $5,000）",
      cardCoverageZh: "高度无现金化，伦敦地铁/公交直接用带非接芯片的 Visa/Mastercard 或 Apple Pay 拍卡进出站（每日自动封顶）。",
      alipayWechatNoteZh: "伦敦商圈与唐人街部分支持，日常通勤与绝大多数餐厅依赖外币芯片卡。",
      cashDenominationTipZh: "取 £10 / £20 面额纸币即可，部分小店拒收 £50 大钞。",
      localPaymentTipZh: "进出地铁站务必始终用同一张实体卡或同一个手机设备（不要进站刷手机、出站刷实体卡，否则按最高单程扣费）。",
    };
  }

  if (EURO_COUNTRIES.has(cc)) {
    return {
      currency: "EUR",
      currencyNameZh: "欧元（EUR）",
      isDomesticNoFx: false,
      recommendedCashLabelZh: "EUR €100–200（约 ¥780–1,560 应急即可）",
      quickCashAmount: 150,
      hotelDepositHintZh: "欧洲酒店押金常为 €50–150，另有城市旅游税（City Tax）通常需到店另付",
      customsEntryCapZh: "欧盟入境免申报上限 EUR €10,000（中国出境免申报上限等值 USD $5,000）",
      cardCoverageZh: "主要城市交通、酒店与商超广泛支持 Visa / Mastercard 芯片卡（带 PIN 码更稳）；德奥部分小餐馆/面包店可能偏好现金。",
      alipayWechatNoteZh: "大型免税店、机场与热门景点周边支持，普通市集与餐饮仍需卡或欧元现金。",
      cashDenominationTipZh: "预约取现钞务必选 €10 / €20 / €50，尽量不要 €200 / €500 大面额纸币。",
      localPaymentTipZh: "部分欧洲自助票机刷芯片卡需要输入 4–6 位交易密码（PIN），出发前记清你的卡片消费密码；POS 机一律选 EUR 原币结算。",
    };
  }

  if (cc === "HK" || cc === "MO") {
    return {
      currency: "HKD",
      currencyNameZh: "港币（HKD）",
      isDomesticNoFx: false,
      recommendedCashLabelZh: "HKD $500–1,000（约 ¥460–920，茶餐厅与的士常用现金）",
      quickCashAmount: 600,
      hotelDepositHintZh: "香港酒店押金通常刷 HKD $500–1,000/晚，可用银联/Visa 信用卡预授权",
      customsEntryCapZh: "香港入境免申报上限 HKD $120,000（中国内地出境免申报上限等值 USD $5,000）",
      cardCoverageZh: "银联卡、Visa/Mastercard 与八达通广泛通用；部分老字号茶餐厅与市区的士仍只收港币现金或八达通。",
      alipayWechatNoteZh: "支付宝/微信支付覆盖度极高（港铁、巴士、便利店与商场均可直接扫码扣人民币），可同步在「旅客八达通」App 手机开卡。",
      cashDenominationTipZh: "换 HKD $100 / $500 面额即可，尽量避免 HKD $1,000 大钞（许多小店拒收）。",
      localPaymentTipZh: "支付宝/微信在港铁扫码扣款体验极佳；大额酒店房费与会议注册建议仍以 Visa/Mastercard 或银联信用卡结算并保存水单。",
    };
  }

  if (cc === "SG") {
    return {
      currency: "SGD",
      currencyNameZh: "新加坡元（SGD）",
      isDomesticNoFx: false,
      recommendedCashLabelZh: "SGD $100–200（约 ¥540–1,080，小贩中心熟食常用现金）",
      quickCashAmount: 150,
      hotelDepositHintZh: "酒店押金约 SGD $100–200，信用卡预授权即可",
      customsEntryCapZh: "新加坡入境免申报上限 SGD $20,000（中国出境免申报上限等值 USD $5,000）",
      cardCoverageZh: "新加坡地铁（MRT）与公交直接刷非接 Visa/Mastercard 或 Apple Pay（SimplyGo），商场餐厅刷卡率极高。",
      alipayWechatNoteZh: "商圈、机场与大量本地商户支持支付宝/微信支付，但老牌熟食中心（Hawker Centre）摊位多只收新币现金或本地 PayNow。",
      cashDenominationTipZh: "预约取钞选 SGD $10 / $50 面额，吃小贩中心非常方便。",
      localPaymentTipZh: "地铁直接拍外币非接卡即可，免买实体 EZ-Link 卡；刷卡一律选 SGD 原币种结算。",
    };
  }

  if (cc === "AU") {
    return {
      currency: "AUD",
      currencyNameZh: "澳元（AUD）",
      isDomesticNoFx: false,
      recommendedCashLabelZh: "AUD $100–200（约 ¥460–920，澳洲高度无现金化）",
      quickCashAmount: 150,
      hotelDepositHintZh: "酒店前台押金通常 AUD $100–200 信用卡预授权",
      customsEntryCapZh: "澳大利亚入境免申报上限 AUD $10,000（中国出境免申报上限等值 USD $5,000）",
      cardCoverageZh: "悉尼/墨尔本等城市刷卡与手机非接覆盖率超 95%，悉尼公交地铁可直接拍卡进出站。",
      alipayWechatNoteZh: "华人区与免税店常见，普通餐厅与交通依赖 Visa/Mastercard。",
      cashDenominationTipZh: "取 AUD $20 / $50 塑料钞备用即可（部分商户周末刷卡收 1%–1.5% 手续费，现金无手续费）。",
      localPaymentTipZh: "澳大利亚刷卡消费一律选择 AUD 结算，拒绝 DCC 人民币折算。",
    };
  }

  if (cc === "BR") {
    return {
      currency: "BRL",
      currencyNameZh: "巴西雷亚尔（BRL）",
      isDomesticNoFx: false,
      recommendedCashLabelZh: "国内难直接换 BRL：建议带 USD $200 应急 + 全程主刷 Visa/Mastercard",
      quickCashAmount: 400,
      hotelDepositHintZh: "里约酒店押金与刷卡普遍支持 Visa/Mastercard 芯片卡",
      customsEntryCapZh: "巴西入境免申报上限等值 USD $10,000（中国出境免申报上限等值 USD $5,000）",
      cardCoverageZh: "巴西（里约/圣保罗）刷卡渗透率极高，连海滩小贩与 Uber 均广泛支持 Visa/Mastercard 芯片卡与非接支付。",
      alipayWechatNoteZh: "本地几乎不支持支付宝/微信支付，务必带齐 2 张不同银行的 Visa/Mastercard 实体芯片卡。",
      cashDenominationTipZh: "国内银行通常无 BRL 现钞库存：可带少量美元新钞（$20/$50）应急，或落地机场正规银行 ATM（如 Banco24Horas/Bradesco）用带芯片的国际借记卡少量取现。",
      localPaymentTipZh: "街头刷卡务必亲自核对 POS 屏幕金额后再拍卡/输密码，坚决选择 BRL 原币结算。",
    };
  }

  return {
    currency: "USD",
    currencyNameZh: "美元 / 当地流通货币",
    isDomesticNoFx: false,
    recommendedCashLabelZh: "等值 USD $150–300（约 ¥1,050–2,100 小面额应急）",
    quickCashAmount: 200,
    hotelDepositHintZh: "海外酒店押金优先使用本人姓名或家长附属 Visa/Mastercard 信用卡预授权",
    customsEntryCapZh: "中国出境携外币现钞免申报上限等值 USD $5,000（目的国通常等值 USD/EUR 10,000）",
    cardCoverageZh: "海外国际会议注册、酒店与跨国交通均以 Visa / Mastercard 芯片卡为主力。",
    alipayWechatNoteZh: "仅部分旅游热门商圈与机场免税店支持，务必以实体外币卡为主、现金作兜底。",
    cashDenominationTipZh: "如需携带小币种现金，若国内支行无库存，可购汇美元新钞（$20/$50）落地正规银行兑换或 ATM 小额取现。",
    localPaymentTipZh: "刷卡或 ATM 取现遇到提示选择 CNY 还是当地货币时，一律选择当地原币种，避免 3%–8% DCC 隐性汇损。",
  };
}

export interface RmbAbroadMethod {
  id: string;
  methodZh: string;
  needManualFxZh: string;
  needManualFxTone: "ok" | "warn" | "brand";
  howItWorksZh: string;
  bestForZh: string;
}

export const RMB_ABROAD_METHODS: RmbAbroadMethod[] = [
  {
    id: "fx-credit-card",
    methodZh: "1. 全币种授信信用卡（含家长附属卡）",
    needManualFxZh: "消费时免手工购汇",
    needManualFxTone: "ok",
    howItWorksZh: "境外刷卡按卡组织实时汇率自动折算人民币记账（或记外币账单，回国在银行 App 一键用人民币购汇还款）。",
    bestForZh: "酒店前台预授权押金、会议注册缴费、海外机票与日常刷卡主力。",
  },
  {
    id: "fx-debit-zero-card",
    methodZh: "2. 国际借记卡 / 0 额度校园外币卡",
    needManualFxZh: "须先在银行 App 购汇存入",
    needManualFxTone: "warn",
    howItWorksZh: "先在手机银行「结售汇」买对应外币（选「现汇」即可）存入卡内，线上或 POS 刷卡自动扣对应外币余额。",
    bestForZh: "无独立信用额度的高校本硕博学生，零门槛缴注册费、签证费与日常消费。",
  },
  {
    id: "fx-cash",
    methodZh: "3. 少量外币现钞（纸币）",
    needManualFxZh: "须购汇 + 提前 1–3 天约网点取钞",
    needManualFxTone: "brand",
    howItWorksZh: "在手机银行购汇后通过「外币现钞预约取款」选大支行与中小面额纸币，带身份证与银行卡到柜台领取。",
    bestForZh: "落地应急打车、现金小店、小费与单卡突发风控时的兜底现金。",
  },
  {
    id: "alipay-wechat",
    methodZh: "4. 支付宝 / 微信支付跨境扫码",
    needManualFxZh: "免手工购汇（直接扣人民币）",
    needManualFxTone: "ok",
    howItWorksZh: "合作海外商户直接扫二维码，按平台实时汇率扣人民币余额/储蓄卡，常有笔笔减活动。",
    bestForZh: "港澳、新加坡、日本便利店药妆店及北美唐人街/机场免税店辅助支付（不可替代欧美外币卡）。",
  },
];

export interface FxStepItem {
  step: string;
  titleZh: string;
  badgeZh: string;
  bulletsZh: string[];
}

export const FX_CONVERSION_STEPS: FxStepItem[] = [
  {
    step: "步骤 1",
    titleZh: "手机银行购汇（1 分钟搞定 · 每年等值 $50,000 额度）",
    badgeZh: "外管局个人便利化额度",
    bulletsZh: [
      "打开中/工/建/农/招等国内正规银行 App → 搜索「结售汇 / 外汇购汇」→ 选择目的国货币（如 CAD / USD / EUR / JPY）。",
      "购汇用途如实勾选「因私旅游」或「出国留学/学术交流」，严禁通过微信群、小红书或陌生人私下对敲换汇（极易触发司法冻卡）。",
      "区分「现汇」与「现钞」：留在国际借记卡里刷卡/线上付费直接买【现汇】；准备去柜台拿纸币带出国买【现钞】。",
    ],
  },
  {
    step: "步骤 2",
    titleZh: "预约网点领外币零钞（务必提前 1–3 个工作日！）",
    badgeZh: "别直接空跑柜台",
    bulletsZh: [
      "除美元/港币外，加元（CAD）、澳元、欧元、日元在普通小网点常无现货库存，务必在手机银行搜「外币现钞预约取款」提前预约。",
      "预约时尽量挑选或备注「中小面额零钞」（如 CAD/USD 的 $10/$20、EUR €10/€20），避免全领 $100/€200 大钞在国外小店找不开。",
      "不要换太多用不完的纸币：剩余外币纸币回国再换回人民币时，银行「现钞买入价」比现汇低约 1%–3%，会白亏汇差。",
    ],
  },
  {
    step: "步骤 3",
    titleZh: "核对出入境携钞红线 + 开通手机免费国际漫游收验证码",
    badgeZh: "行前防卡死",
    bulletsZh: [
      "出中国海关携带外币现钞折合 USD $5,000（含）以内直接放行；入境目的国免申报线多为当地货币/美元 10,000（学生带 ¥1,000–3,000 等值绝对安全）。",
      "在移动/联通/电信 App 提前免费开通「国际及港澳台漫游」（仅收银行 3DS 支付验证码短信完全免费，落地把国内卡数据漫游关掉即可）。",
      "组合配置最稳：1 张主力 Visa/Mastercard + 1 张备用卡（不同银行/卡组织）+ Apple Pay/Google Pay 绑卡 + 少量当地小面额现金。",
    ],
  },
];
