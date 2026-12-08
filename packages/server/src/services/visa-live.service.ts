import type { CountryCode } from "@anchorpass/playbooks";
import {
  clearDurableL1ForTests,
  getOrFetchDurable,
  isCircuitOpen,
  recordProviderFailure,
  recordProviderSuccess,
} from "../lib/durable-cache";
import { getLiveFxSnapshot } from "./fx.service";

export interface VisaLivePayload {
  countryCode: string;
  isLiveOfficial: boolean;
  isVisaFreeOrDomestic: boolean;
  sourceLabelZh: string;
  sourceUrl: string;
  officialUpdatedAt: string;
  processingDays: number | null;
  processingLabelZh: string;
  officialFeeLocal: string;
  officialFeeCnyEst: number;
  policyNoteZh: string;
  waitTimesCheckUrl?: string;
}

interface IrccSnapshot {
  cnRaw: string;
  days: number | null;
  lastUpdated: string;
}

export function clearVisaLiveCacheForTests() {
  clearDurableL1ForTests();
}

function parseDaysNumber(raw: string): number | null {
  const m = String(raw || "").match(/(\d+)\s*days?/i);
  if (m?.[1]) return Number(m[1]);
  const w = String(raw || "").match(/(\d+)\s*weeks?/i);
  if (w?.[1]) return Number(w[1]) * 7;
  return null;
}

async function fetchLiveIrccChina(): Promise<IrccSnapshot | null> {
  return getOrFetchDurable<IrccSnapshot>({
    key: "visa:ircc:visitor_outside_cn",
    namespace: "visa",
    ttlMs: 6 * 60 * 60 * 1000,
    sourceLabel: "IRCC Canada Official JSON",
    fetcher: async () => {
      if (isCircuitOpen("visa_ircc")) return null;
      try {
        const res = await fetch(
          "https://www.canada.ca/content/dam/ircc/documents/json/data-ptime-en.json",
          {
            signal: AbortSignal.timeout(5_500),
            headers: { accept: "application/json", "user-agent": "HuiXing-AcademicTravel/3.2" },
          }
        );
        if (res.ok) {
          const json = (await res.json()) as {
            "visitor-outside-canada"?: Record<string, string>;
          };
          const table = json["visitor-outside-canada"];
          const cnRaw = table?.CN;
          const lastUpdated = table?.lastupdated || new Date().toISOString().slice(0, 10);
          if (cnRaw && !/no processing time/i.test(cnRaw)) {
            recordProviderSuccess("visa_ircc");
            return {
              data: {
                cnRaw,
                days: parseDaysNumber(cnRaw),
                lastUpdated,
              },
            };
          }
        }
        recordProviderFailure("visa_ircc");
      } catch {
        recordProviderFailure("visa_ircc");
      }
      return null;
    },
  });
}

const SCHENGEN_SET = new Set([
  "AT", "DE", "FR", "IT", "ES", "NL", "CH", "BE", "PT", "SE", "DK", "FI", "CZ", "PL", "GR", "HU", "HR", "NO", "IS", "EE",
  "RO", "LT", "LU", "SI", "SK", "MT",
]);

export async function getLiveVisaStatus(countryCodeRaw: string): Promise<VisaLivePayload> {
  const cc = (String(countryCodeRaw || "CA").trim().toUpperCase() || "CA") as CountryCode;
  const fx = await getLiveFxSnapshot();
  const r = fx.cnyPerUnit;

  if (cc === "CA") {
    const live = await fetchLiveIrccChina();
    const cadFee = 185; // CAD $100 application + CAD $85 biometrics
    const feeCny = Math.round(cadFee * r.CAD);
    if (live) {
      const weeks = live.days ? (live.days / 7).toFixed(1) : null;
      return {
        countryCode: "CA",
        isLiveOfficial: true,
        isVisaFreeOrDomestic: false,
        sourceLabelZh: "加拿大移民部 IRCC 官网实时接口",
        sourceUrl: "https://www.canada.ca/en/immigration-refugees-citizenship/services/application/check-processing-times.html",
        officialUpdatedAt: live.lastUpdated,
        processingDays: live.days,
        processingLabelZh: live.days
          ? `IRCC 官网实时（中国大陆递交）：${live.days} 天（约 ${weeks} 周）`
          : `IRCC 官网实时：${live.cnRaw}`,
        officialFeeLocal: "CAD $185（签证费 $100 + 指纹 $85）",
        officialFeeCnyEst: feeCny,
        policyNoteZh:
          "该审理天数为 IRCC 每周实时发布之中国大陆 Visitor Visa 官方统计（不含指纹预约与贴签快递时间），建议额外预留 10–14 天余量。",
      };
    }

    return {
      countryCode: "CA",
      isLiveOfficial: false,
      isVisaFreeOrDomestic: false,
      sourceLabelZh: "加拿大移民部 IRCC 政策基准",
      sourceUrl: "https://www.canada.ca/en/immigration-refugees-citizenship/services/visit-canada.html",
      officialUpdatedAt: fx.updatedAt,
      processingDays: 43,
      processingLabelZh: "常规约 4–7 周（另预留 VFS 采指纹与贴签 1–2 周）",
      officialFeeLocal: "CAD $185（签证费 $100 + 指纹 $85）",
      officialFeeCnyEst: feeCny,
      policyNoteZh: "当前 IRCC 官网暂不可达，已按最新汇率与近期实测周期展示。",
    };
  }

  if (cc === "US") {
    return {
      countryCode: "US",
      isLiveOfficial: false,
      isVisaFreeOrDomestic: false,
      sourceLabelZh: "美国国务院官方收费标准 + 实时汇率",
      sourceUrl: "https://ceac.state.gov/genniv/",
      waitTimesCheckUrl: "https://travel.state.gov/content/travel/en/us-visas/visa-information-resources/wait-times.html",
      officialUpdatedAt: fx.updatedAt,
      processingDays: 42,
      processingLabelZh: "过签常规 5–7 工作日；AI/CS 方向 221g Check 常达 3–8 周",
      officialFeeLocal: "USD $185（MRV 申请费；另留意 2026 签发环节 $250 诚信费落地动态与十年签 EVUS $30.75）",
      officialFeeCnyEst: Math.round(185 * r.USD),
      policyNoteZh:
        "美领馆面签排队天数按北京/上海/广州/沈阳/武汉实时放号波动，建议点右侧直达国务院 Global Visa Wait Times 查询当日空位；2026 年起十年 B1/B2 签 EVUS 每次登记官费已通胀调整为 $30.75，实际缴费以预约及领馆官网为准。",
    };
  }

  if (cc === "BR") {
    return {
      countryCode: "BR",
      isLiveOfficial: false,
      isVisaFreeOrDomestic: true,
      sourceLabelZh: "巴西外交部官方互免公告（延至 2028-12-31）",
      sourceUrl: "https://www.gov.br/mre/en",
      officialUpdatedAt: "2026-12",
      processingDays: 0,
      processingLabelZh: "中国普通护照免签入境 ≤ 30 天（学术会议/商务适用）",
      officialFeeLocal: "免签证费（超 30 天领馆签 USD $80）",
      officialFeeCnyEst: 0,
      policyNoteZh:
        "持有效期 ≥ 6 个月中国普通护照赴巴西参加学术会议免签停留最长 30 天（不可延期）；转机请避开需要过境签的美国机场。",
    };
  }

  if (cc === "GB") {
    return {
      countryCode: "GB",
      isLiveOfficial: false,
      isVisaFreeOrDomestic: false,
      sourceLabelZh: "英国 GOV.UK 官方标准（数字 eVisa）+ 实时汇率",
      sourceUrl: "https://www.gov.uk/standard-visitor",
      officialUpdatedAt: fx.updatedAt,
      processingDays: 21,
      processingLabelZh: "录指纹后常规 15 个工作日（约 3 周）· 已切换数字 eVisa",
      officialFeeLocal: "GBP £135（2026-04-08 调价后 6 个月及中国大陆 2 年多次特惠同享）",
      officialFeeCnyEst: Math.round(135 * r.GBP),
      policyNoteZh:
        "英国已全面转向 UKVI 账户绑定数字 eVisa（中国普通护照仍须办理 Standard Visitor Visa，不适用免签 ETA）；支持全国 15 城 VFS 中心采指纹。",
    };
  }

  if (cc === "AU") {
    const aud = r.AUD ?? 4.39;
    return {
      countryCode: "AU",
      isLiveOfficial: false,
      isVisaFreeOrDomestic: false,
      sourceLabelZh: "澳大利亚内政部 Home Affairs 官方标准 + 实时汇率",
      sourceUrl: "https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing/visitor-600",
      waitTimesCheckUrl: "https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-processing-times/global-visa-processing-times",
      officialUpdatedAt: fx.updatedAt,
      processingDays: 28,
      processingLabelZh: "全程网申免寄护照，常规约 3–5 周出签",
      officialFeeLocal: "AUD $250（Subclass 600 境外申请）",
      officialFeeCnyEst: Math.round(250 * aud),
      policyNoteZh: "Subclass 600 访客签全程通过 ImmiAccount 在线递交，建议提前 6–8 周提交申请。",
    };
  }

  if (cc === "NZ") {
    const nzd = r.NZD ?? 3.92;
    return {
      countryCode: "NZ",
      isLiveOfficial: false,
      isVisaFreeOrDomestic: false,
      sourceLabelZh: "新西兰移民局 INZ 官方标准（含 IVL 税）+ 实时汇率",
      sourceUrl: "https://www.immigration.govt.nz/new-zealand-visas/visas/visa/visitor-visa",
      officialUpdatedAt: fx.updatedAt,
      processingDays: 28,
      processingLabelZh: "在线网申常规 3–5 周（旺季建议提前 6–8 周）",
      officialFeeLocal: "NZD $441（含 NZD $100 国际游客税 IVL）",
      officialFeeCnyEst: Math.round(441 * nzd),
      policyNoteZh: "新西兰访客签证总费用已包含强制性 NZD $100 国际游客保护和旅游税（IVL），全程在线提交无需寄护照。",
    };
  }

  if (cc === "JP") {
    return {
      countryCode: "JP",
      isLiveOfficial: false,
      isVisaFreeOrDomestic: false,
      sourceLabelZh: "日本外务省官方标准（含最新调价）",
      sourceUrl: "https://www.mofa.go.jp/j_info/visit/visa/",
      officialUpdatedAt: fx.updatedAt,
      processingDays: 12,
      processingLabelZh: "指定代办递交常规约 7–10 个工作日",
      officialFeeLocal: "单次基准官费 ¥715 CNY（另加代办服务费）",
      officialFeeCnyEst: 850,
      policyNoteZh: "须按高校所在领区经指定代办旅行社或校外事处递交，抵日前提前在 Visit Japan Web 填写电子入境码。",
    };
  }

  if (cc === "KR") {
    return {
      countryCode: "KR",
      isLiveOfficial: false,
      isVisaFreeOrDomestic: false,
      sourceLabelZh: "大韩民国签证门户（C-3-1 / C-3-4）+ 实时汇率",
      sourceUrl: "https://www.visa.go.kr/",
      officialUpdatedAt: fx.updatedAt,
      processingDays: 10,
      processingLabelZh: "经 KVAC 签证中心递交常规 7–10 个工作日",
      officialFeeLocal: "官费约 USD $40 等值（另加 KVAC 签证中心服务费）",
      officialFeeCnyEst: Math.round(40 * r.USD) + 140,
      policyNoteZh: "学术会议常规申请 C-3-1（短期一般）或 C-3-4（短期商务），在读学生附学信网在线验证报告与会议邀请函。",
    };
  }

  if (SCHENGEN_SET.has(cc)) {
    return {
      countryCode: cc,
      isLiveOfficial: false,
      isVisaFreeOrDomestic: false,
      sourceLabelZh: "欧盟申根统一标准（含 2026 EES 生物识别入境）+ 实时汇率",
      sourceUrl: "https://home-affairs.ec.europa.eu/policies/schengen/visa-policy_en",
      officialUpdatedAt: fx.updatedAt,
      processingDays: 15,
      processingLabelZh: "递交后常规 15 个自然日（旺季抢号预留 4–6 周）",
      officialFeeLocal: "EUR €90（另加签证中心服务费）",
      officialFeeCnyEst: Math.round(90 * r.EUR) + 220,
      policyNoteZh:
        "欧盟申根成人签证费为 €90；欧盟 EES（出入境生物识别系统）已于 2026-04-10 在 29 国全面启用（免费），首次入境机场需在自助亭采人脸与指纹并留足转机时间。强制要求医疗保额 ≥ €30,000 保单。",
    };
  }

  if (cc === "SG" || cc === "TH" || cc === "MY" || cc === "AE" || cc === "MA") {
    return {
      countryCode: cc,
      isLiveOfficial: false,
      isVisaFreeOrDomestic: true,
      sourceLabelZh: "中国护照互免/单免入境政策",
      sourceUrl: cc === "SG" ? "https://eservices.ica.gov.sg/sgarrivalcard/" : "https://cs.mfa.gov.cn/",
      officialUpdatedAt: fx.updatedAt,
      processingDays: 0,
      processingLabelZh: "持普通护照免签入境（常规 ≤ 30 天）",
      officialFeeLocal: "免签证费",
      officialFeeCnyEst: 0,
      policyNoteZh: cc === "SG"
        ? "新加坡免签 30 天，抵新前 72 小时内免费在线填写 SGAC 电子入境卡；公费出访仍须完成校内审批。"
        : "免办贴纸签，出发前核验护照有效期 ≥ 6 个月，公费出访须提前办妥校内批件。",
    };
  }

  if (cc === "HK") {
    return {
      countryCode: "HK",
      isLiveOfficial: false,
      isVisaFreeOrDomestic: false,
      sourceLabelZh: "国家移民管理局 / 高校外事港澳签注标准",
      sourceUrl: "https://s.nia.gov.cn/",
      officialUpdatedAt: fx.updatedAt,
      processingDays: 18,
      processingLabelZh: "因公赴港澳批件与签注常规 2–4 周",
      officialFeeLocal: "签注费约 ¥80–120 CNY",
      officialFeeCnyEst: 100,
      policyNoteZh: "走高校公费报销须办理《因公往来港澳通行证》及赴港学术签注，切勿混用个人旅游签注。",
    };
  }

  if (cc === "MO") {
    return {
      countryCode: "MO",
      isLiveOfficial: false,
      isVisaFreeOrDomestic: false,
      sourceLabelZh: "国家移民管理局 / 高校外事赴澳门签注标准",
      sourceUrl: "https://s.nia.gov.cn/",
      officialUpdatedAt: fx.updatedAt,
      processingDays: 18,
      processingLabelZh: "因公赴澳门批件与签注常规 2–4 周",
      officialFeeLocal: "签注费约 ¥80–120 CNY",
      officialFeeCnyEst: 100,
      policyNoteZh: "走高校公费报销须经校港澳台办办理《因公往来港澳通行证》及赴澳门学术签注，不可与个人旅游签注混用。",
    };
  }

  if (cc === "TW") {
    return {
      countryCode: "TW",
      isLiveOfficial: false,
      isVisaFreeOrDomestic: false,
      sourceLabelZh: "国台办 / 高校港澳台办赴台学术交流标准",
      sourceUrl: "https://s.nia.gov.cn/",
      officialUpdatedAt: fx.updatedAt,
      processingDays: 45,
      processingLabelZh: "赴台批件 + 大陆居民往来台湾通行证 + 入台证常规 4–8 周",
      officialFeeLocal: "通行证签注 + 入台证合计约 ¥300–500 CNY",
      officialFeeCnyEst: 400,
      policyNoteZh:
        "中国内地师生赴台湾地区参加国际学术会议须由邀请单位向台方申请“专业/学术交流入台证”，并同步经校港澳台办与省级台办申领《大陆居民往来台湾通行证》及学术签注（Y 签），切勿使用护照直飞。",
    };
  }

  if (cc === "CN") {
    return {
      countryCode: "CN",
      isLiveOfficial: false,
      isVisaFreeOrDomestic: true,
      sourceLabelZh: "中国内地办会 · 无需签证",
      sourceUrl: "https://www.ccf.org.cn/",
      officialUpdatedAt: fx.updatedAt,
      processingDays: 0,
      processingLabelZh: "国内参会免签，会前 1–2 周完成校内出差审批即可",
      officialFeeLocal: "¥0",
      officialFeeCnyEst: 0,
      policyNoteZh: "凭身份证参会并开具含高校税号的增值税电子普通发票。",
    };
  }

  return {
    countryCode: cc,
    isLiveOfficial: false,
    isVisaFreeOrDomestic: false,
    sourceLabelZh: "目的国驻华使领馆参考标准",
    sourceUrl: "https://cs.mfa.gov.cn/",
    officialUpdatedAt: fx.updatedAt,
    processingDays: 25,
    processingLabelZh: "常规约 2–5 周（建议提前 6–8 周启动递签）",
    officialFeeLocal: "以使领馆官网最新收费为准",
    officialFeeCnyEst: Math.round(100 * r.USD),
    policyNoteZh: "请以目的国驻华使领馆官网或指定签证中心最新公告为准。",
  };
}
