import type { ConferencePlaybook } from "@anchorpass/playbooks";

function parseUtcMs(iso: string): number {
  const ms = Date.parse(`${iso}T00:00:00Z`);
  return Number.isNaN(ms) ? Date.parse("2027-02-15T00:00:00Z") : ms;
}

function addDaysIso(iso: string, deltaDays: number): string {
  return new Date(parseUtcMs(iso) + deltaDays * 86_400_000).toISOString().slice(0, 10);
}

function diffDaysIso(startIso: string, endIso: string): number {
  return Math.round((parseUtcMs(endIso) - parseUtcMs(startIso)) / 86_400_000);
}

export type HolidayScope = "china" | "local";
export type HolidayKind = "public_holiday" | "cultural_custom";

export interface CalendarHolidayItem {
  iso: string;
  shortTagZh: string;
  nameZh: string;
  nameEn?: string;
  scope: HolidayScope;
  kind: HolidayKind;
  tipZh: string;
  source: "curated" | "nager_live";
}

export interface LiveCalendarHolidayInput {
  date: string;
  localName: string;
  nameEn: string;
  scope: HolidayScope;
}

export interface RelevantHolidayItem extends CalendarHolidayItem {
  relationLabelZh: string;
  inSelectedStay: boolean;
  duringConference: boolean;
}

/** Exact Chinese Lunar New Year (正月初一) dates for 2024–2029 */
const CHINESE_NEW_YEAR_BY_YEAR: Record<number, string> = {
  2024: "2024-02-10",
  2025: "2025-01-29",
  2026: "2026-02-17",
  2027: "2027-02-06",
  2028: "2028-01-26",
  2029: "2029-02-13",
};

const QINGMING_BY_YEAR: Record<number, string> = {
  2024: "2024-04-04",
  2025: "2025-04-04",
  2026: "2026-04-05",
  2027: "2027-04-05",
  2028: "2028-04-04",
  2029: "2029-04-04",
};

const DRAGON_BOAT_BY_YEAR: Record<number, string> = {
  2024: "2024-06-10",
  2025: "2025-05-31",
  2026: "2026-06-19",
  2027: "2027-06-09",
  2028: "2028-05-28",
  2029: "2029-06-16",
};

const MID_AUTUMN_BY_YEAR: Record<number, string> = {
  2024: "2024-09-17",
  2025: "2025-10-06",
  2026: "2026-09-25",
  2027: "2027-09-15",
  2028: "2028-10-03",
  2029: "2029-09-22",
};

const DOUBLE_NINTH_BY_YEAR: Record<number, string> = {
  2024: "2024-10-11",
  2025: "2025-10-29",
  2026: "2026-10-18",
  2027: "2027-10-08",
  2028: "2028-10-26",
  2029: "2029-10-16",
};

const EASTER_SUNDAY_BY_YEAR: Record<number, string> = {
  2024: "2024-03-31",
  2025: "2025-04-20",
  2026: "2026-04-05",
  2027: "2027-03-28",
  2028: "2028-04-16",
  2029: "2029-04-01",
};

function nthWeekdayOfMonth(year: number, month1Based: number, weekday0Sun: number, nth: number): string {
  const firstDow = new Date(Date.UTC(year, month1Based - 1, 1)).getUTCDay();
  const offset = (weekday0Sun - firstDow + 7) % 7;
  const day = 1 + offset + (nth - 1) * 7;
  return new Date(Date.UTC(year, month1Based - 1, day)).toISOString().slice(0, 10);
}

function lastWeekdayOfMonth(year: number, month1Based: number, weekday0Sun: number): string {
  const lastDay = new Date(Date.UTC(year, month1Based, 0)).getUTCDate();
  const lastDow = new Date(Date.UTC(year, month1Based - 1, lastDay)).getUTCDay();
  const back = (lastDow - weekday0Sun + 7) % 7;
  return new Date(Date.UTC(year, month1Based - 1, lastDay - back)).toISOString().slice(0, 10);
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function buildChinaHolidaysForYear(year: number): CalendarHolidayItem[] {
  const out: CalendarHolidayItem[] = [
    {
      iso: `${year}-01-01`,
      shortTagZh: "元旦",
      nameZh: "元旦（国内公休）",
      nameEn: "New Year's Day",
      scope: "china",
      kind: "public_holiday",
      tipZh: "国内元旦假期，高校财务处、外事处及驻华使领馆休假 1–3 天，跨年递签与审批需留余量。",
      source: "curated",
    },
    {
      iso: `${year}-05-01`,
      shortTagZh: "五一",
      nameZh: "劳动节（五一黄金周）",
      nameEn: "Labour Day",
      scope: "china",
      kind: "public_holiday",
      tipZh: "国内五一小长假出境游高峰，国际机票与热门高铁车票极易涨价，建议提前锁定出发段。",
      source: "curated",
    },
    {
      iso: `${year}-10-01`,
      shortTagZh: "国庆",
      nameZh: "国庆节（十一黄金周）",
      nameEn: "National Day",
      scope: "china",
      kind: "public_holiday",
      tipZh: "国内国庆 7 天长假，10 月 1 日–7 日出境机票、港澳通关与快递均处于全年高峰，务必提前购票与办签。",
      source: "curated",
    },
  ];

  const cny = CHINESE_NEW_YEAR_BY_YEAR[year];
  if (cny) {
    out.push(
      {
        iso: addDaysIso(cny, -1),
        shortTagZh: "除夕",
        nameZh: "除夕（农历年三十 / 廿九）",
        nameEn: "Chinese New Year's Eve",
        scope: "china",
        kind: "cultural_custom",
        tipZh: "国内除夕团圆夜；高校财务/外事审批、签证中心及护照快递均已停运，行前纸质盖章务必节前办妥。",
        source: "curated",
      },
      {
        iso: cny,
        shortTagZh: "春节",
        nameZh: "春节（农历正月初一 · 春运黄金周）",
        nameEn: "Spring Festival",
        scope: "china",
        kind: "public_holiday",
        tipZh: "正月初一至初七为国内法定春节长假及返程春运高峰，国际线与机场高铁接驳价格走高，建议兼顾在家团聚与提前锁票。",
        source: "curated",
      },
      {
        iso: addDaysIso(cny, 14),
        shortTagZh: "元宵",
        nameZh: "元宵节（农历正月十五）",
        nameEn: "Lantern Festival",
        scope: "china",
        kind: "cultural_custom",
        tipZh: "国内传统元宵团圆节；若恰逢海外参会，当地唐人街常有舞狮、花灯或汤圆聚餐，可约搭子应景过节。",
        source: "curated",
      }
    );
  }

  const qm = QINGMING_BY_YEAR[year];
  if (qm) {
    out.push({
      iso: qm,
      shortTagZh: "清明",
      nameZh: "清明节（国内公休）",
      nameEn: "Qingming Festival",
      scope: "china",
      kind: "public_holiday",
      tipZh: "国内清明小长假，高铁返乡客流集中，若需经国内枢纽中转建议提前订好高铁衔接段。",
      source: "curated",
    });
  }

  const db = DRAGON_BOAT_BY_YEAR[year];
  if (db) {
    out.push({
      iso: db,
      shortTagZh: "端午",
      nameZh: "端午节（国内公休）",
      nameEn: "Dragon Boat Festival",
      scope: "china",
      kind: "public_holiday",
      tipZh: "国内端午 3 天假期，驻华领馆与快递短暂停运，6 月顶会（如 CVPR）行前寄护照请错峰。",
      source: "curated",
    });
  }

  const ma = MID_AUTUMN_BY_YEAR[year];
  if (ma) {
    out.push({
      iso: ma,
      shortTagZh: "中秋",
      nameZh: "中秋节（国内公休）",
      nameEn: "Mid-Autumn Festival",
      scope: "china",
      kind: "public_holiday",
      tipZh: "国内中秋团圆节，探亲客流集中；若在海外参会可提前安排家人联络或港澳/海外华埠赏月。",
      source: "curated",
    });
  }

  return out;
}

const WESTERN_VALENTINE_COUNTRIES = new Set([
  "CA",
  "US",
  "GB",
  "FR",
  "DE",
  "AT",
  "IT",
  "ES",
  "NL",
  "CH",
  "BE",
  "SE",
  "AU",
  "NZ",
  "JP",
  "HK",
  "SG",
]);

const SCHENGEN_COUNTRIES = new Set([
  "FR",
  "DE",
  "AT",
  "IT",
  "ES",
  "NL",
  "CH",
  "BE",
  "SE",
  "DK",
  "FI",
  "CZ",
  "PL",
  "PT",
  "GR",
  "NO",
]);

function buildLocalHolidaysForYear(conf: ConferencePlaybook, year: number): CalendarHolidayItem[] {
  const cc = conf.countryCode.toUpperCase();
  if (cc === "CN" || cc === "XX") return [];

  const cityEn = (conf.cityEn || "").toLowerCase();
  const cityZh = conf.cityZh || "";
  const out: CalendarHolidayItem[] = [];
  const easter = EASTER_SUNDAY_BY_YEAR[year];

  // Shared New Year's Day overseas
  out.push({
    iso: `${year}-01-01`,
    shortTagZh: "新年",
    nameZh: `${cityZh}当地新年公休`,
    nameEn: "New Year's Day",
    scope: "local",
    kind: "public_holiday",
    tipZh: "当地法定新年假期，绝大多数商场、银行与部分餐厅歇业，公交按节假日稀疏班次运行。",
    source: "curated",
  });

  if (WESTERN_VALENTINE_COUNTRIES.has(cc)) {
    out.push({
      iso: `${year}-02-14`,
      shortTagZh: "情人节",
      nameZh: `${cityZh}情人节（当地餐饮习俗）`,
      nameEn: "Valentine's Day",
      scope: "local",
      kind: "cultural_custom",
      tipZh:
        cc === "CA" || cc === "FR"
          ? `${cityZh}当地非常重视情人节晚餐，热门法餐/老港餐厅基本提前 1–2 周订满，当天聚餐请尽早预约。`
          : `${cityZh}当地热门餐厅晚间客流集中，若当天抵达或约饭建议提前线上订位。`,
      source: "curated",
    });
  }

  if (cc === "CA") {
    const familyDay = nthWeekdayOfMonth(year, 2, 1, 3); // 3rd Mon of Feb
    const thanksgiving = nthWeekdayOfMonth(year, 10, 1, 2); // 2nd Mon of Oct
    out.push(
      {
        iso: familyDay,
        shortTagZh: "家庭日",
        nameZh: "加拿大家庭日（安大略/BC 等省长周末）",
        nameEn: "Family Day",
        scope: "local",
        kind: "public_holiday",
        tipZh: cityEn.includes("montreal") || cityZh.includes("蒙特利尔")
          ? "魁北克省（蒙特利尔）虽照常办公，但多伦多/温哥华转机银行休假且同日叠加美国总统日，北美航线与边境客流偏高。"
          : "当地法定长周末假期，银行、政府机构及部分小店歇业，公共交通按周日/假日时刻表发车。",
        source: "curated",
      },
      {
        iso: `${year}-07-01`,
        shortTagZh: "国庆日",
        nameZh: "加拿大国庆日（Canada Day）",
        nameEn: "Canada Day",
        scope: "local",
        kind: "public_holiday",
        tipZh: "全国法定节假日，各地有烟花庆典与游行，老港/市中心封路人多，酒店需提前预订。",
        source: "curated",
      },
      {
        iso: thanksgiving,
        shortTagZh: "感恩节",
        nameZh: "加拿大感恩节（Thanksgiving）",
        nameEn: "Thanksgiving",
        scope: "local",
        kind: "public_holiday",
        tipZh: "加拿大法定长周末，多数商超和政府部门关闭，返程机票和城际火车票建议提前锁定。",
        source: "curated",
      },
      {
        iso: `${year}-12-25`,
        shortTagZh: "圣诞节",
        nameZh: "圣诞节（当地法定大假）",
        nameEn: "Christmas Day",
        scope: "local",
        kind: "public_holiday",
        tipZh: "几乎所有非紧急商户、超市与餐厅歇业，提前备好饮用水与简餐。",
        source: "curated",
      }
    );

    if (cityEn.includes("montreal") || cityZh.includes("蒙特利尔")) {
      // Montréal en Lumière / Nuit Blanche traditionally falls on the last Saturday of February
      const nuitBlanche = lastWeekdayOfMonth(year, 2, 6);
      out.push(
        {
          iso: nuitBlanche,
          shortTagZh: "灯光节",
          nameZh: "蒙特利尔灯光节 · 不眠之夜（Nuit Blanche）",
          nameEn: "Montréal en Lumière / Nuit Blanche",
          scope: "local",
          kind: "cultural_custom",
          tipZh: "蒙特利尔标志性冬季灯光与艺术通宵夜，老港与艺术区有免费室外灯光装置、滑冰与深夜地铁延长运营，会后多留 1–2 天非常值得体验。",
          source: "curated",
        },
        {
          iso: `${year}-06-24`,
          shortTagZh: "圣让节",
          nameZh: "魁北克省国庆日（Saint-Jean-Baptiste）",
          nameEn: "Fête nationale du Québec",
          scope: "local",
          kind: "public_holiday",
          tipZh: "魁北克省重要法定假日，商铺普遍歇业，市中心有法语音乐节庆与游行。",
          source: "curated",
        }
      );
    }
  } else if (cc === "US") {
    const mlk = nthWeekdayOfMonth(year, 1, 1, 3);
    const pres = nthWeekdayOfMonth(year, 2, 1, 3);
    const memorial = lastWeekdayOfMonth(year, 5, 1);
    const labor = nthWeekdayOfMonth(year, 9, 1, 1);
    const thanksgiving = nthWeekdayOfMonth(year, 11, 4, 4);
    out.push(
      {
        iso: mlk,
        shortTagZh: "马丁日",
        nameZh: "马丁·路德·金纪念日（美联邦假日）",
        nameEn: "Martin Luther King Jr. Day",
        scope: "local",
        kind: "public_holiday",
        tipZh: "美国联邦长周末，政府机构与银行休假，国内线机票及景区人流增加。",
        source: "curated",
      },
      {
        iso: pres,
        shortTagZh: "总统日",
        nameZh: "美国总统日（Presidents' Day）",
        nameEn: "Washington's Birthday",
        scope: "local",
        kind: "public_holiday",
        tipZh: "美国联邦 3 天长周末，北美航线客流偏高，银行与邮局停业，商场常见折扣促销。",
        source: "curated",
      },
      {
        iso: memorial,
        shortTagZh: "阵亡日",
        nameZh: "美国阵亡将士纪念日（Memorial Day）",
        nameEn: "Memorial Day",
        scope: "local",
        kind: "public_holiday",
        tipZh: "美国夏季出行开端长周末，机场安检排队明显变长，酒店和租车价格走高。",
        source: "curated",
      },
      {
        iso: `${year}-06-19`,
        shortTagZh: "六月节",
        nameZh: "美国六月节（Juneteenth 联邦假日）",
        nameEn: "Juneteenth",
        scope: "local",
        kind: "public_holiday",
        tipZh: "美国联邦公共假日，银行与政府机关休假；多数餐厅、景点及会场照常开放。",
        source: "curated",
      },
      {
        iso: `${year}-07-04`,
        shortTagZh: "独立日",
        nameZh: "美国独立日（Independence Day）",
        nameEn: "Independence Day",
        scope: "local",
        kind: "public_holiday",
        tipZh: "美国国庆烟花大假，滨水区晚间交通管制、酒店紧俏，建议提前订房。",
        source: "curated",
      },
      {
        iso: labor,
        shortTagZh: "劳工节",
        nameZh: "美国劳工节（Labor Day）",
        nameEn: "Labor Day",
        scope: "local",
        kind: "public_holiday",
        tipZh: "美国秋季长周末，机场及高速返程拥堵，建议预留充足去机场时间。",
        source: "curated",
      },
      {
        iso: thanksgiving,
        shortTagZh: "感恩节",
        nameZh: "美国感恩节（Thanksgiving）",
        nameEn: "Thanksgiving Day",
        scope: "local",
        kind: "public_holiday",
        tipZh: "美国全年最繁忙出行周，感恩节当日大量本地餐厅与商超停业（中餐厅与酒店餐饮多照常营业）。",
        source: "curated",
      },
      {
        iso: `${year}-12-25`,
        shortTagZh: "圣诞节",
        nameZh: "圣诞节（Christmas Day）",
        nameEn: "Christmas Day",
        scope: "local",
        kind: "public_holiday",
        tipZh: "绝大多数商超与餐厅歇业，公交按假日缩减班次运行。",
        source: "curated",
      }
    );
  } else if (cc === "JP") {
    const marineDay = nthWeekdayOfMonth(year, 7, 1, 3);
    out.push(
      {
        iso: `${year}-05-03`,
        shortTagZh: "黄金周",
        nameZh: "日本黄金周（宪法纪念日 / 绿之日 / 儿童节）",
        nameEn: "Golden Week",
        scope: "local",
        kind: "public_holiday",
        tipZh: "日本 4 月 29 日–5 月 5 日全年最大旅游高峰，新干线指定席与酒店房价飙升，务必提前 1–2 个月预订。",
        source: "curated",
      },
      {
        iso: marineDay,
        shortTagZh: "海之日",
        nameZh: "日本海之日（三连休法定假日）",
        nameEn: "Marine Day",
        scope: "local",
        kind: "public_holiday",
        tipZh: "日本夏季三连休，热门景点与新干线客流暴增，餐饮排队较长，建议提前预约餐厅与酒店。",
        source: "curated",
      },
      {
        iso: `${year}-08-15`,
        shortTagZh: "盂兰盆",
        nameZh: "日本盂兰盆节（Obon 返乡期）",
        nameEn: "Obon Holiday",
        scope: "local",
        kind: "cultural_custom",
        tipZh: "8 月 13 日–16 日为日本返乡祭祖周，部分老字号个人餐厅歇业，新干线实行全席指定制。",
        source: "curated",
      },
      {
        iso: `${year}-11-03`,
        shortTagZh: "文化日",
        nameZh: "日本文化之日（法定假日）",
        nameEn: "Culture Day",
        scope: "local",
        kind: "public_holiday",
        tipZh: "适逢红叶季前夕，博物馆常有特别展或免票活动，但热门寺社游客较多。",
        source: "curated",
      }
    );
    if (cityEn.includes("kyoto") || cityZh.includes("京都")) {
      out.push(
        {
          iso: `${year}-07-17`,
          shortTagZh: "祇园祭",
          nameZh: "京都祇园祭 · 前祭山鉾巡行（当地千年习俗）",
          nameEn: "Gion Matsuri Yamaboko Junko",
          scope: "local",
          kind: "cultural_custom",
          tipZh: "日本三大祭之首的高潮日！四条通/河原町一带大面积交通管制且酒店房价极高，会前或会期撞上可顺路观摩宵山夜市，出行优先搭地铁避开地面巴士。",
          source: "curated",
        },
        {
          iso: `${year}-07-24`,
          shortTagZh: "后祭",
          nameZh: "京都祇园祭 · 后祭山鉾巡行",
          nameEn: "Gion Matsuri Ato-Matsuri",
          scope: "local",
          kind: "cultural_custom",
          tipZh: "祇园祭后祭巡行，氛围比前祭更清幽传统，四条周边早间有短暂道路管制。",
          source: "curated",
        }
      );
    }
  } else if (cc === "HK") {
    const doubleNinth = DOUBLE_NINTH_BY_YEAR[year];
    out.push({
      iso: `${year}-07-01`,
      shortTagZh: "回归日",
      nameZh: "香港特区成立纪念日（公众假期）",
      nameEn: "HKSAR Establishment Day",
      scope: "local",
      kind: "public_holiday",
      tipZh: "香港法定公众假期，常有免费搭车/博物馆免费等惠民活动，维港周边人流较密。",
      source: "curated",
    });
    if (doubleNinth) {
      out.push({
        iso: doubleNinth,
        shortTagZh: "重阳节",
        nameZh: "香港重阳节（公众假期）",
        nameEn: "Chung Yeung Festival",
        scope: "local",
        kind: "public_holiday",
        tipZh: "香港法定红日，银行及政府机关休假，郊野公园登高人流较多，湾仔/尖沙咀商圈照常营业。",
        source: "curated",
      });
    }
    out.push({
      iso: `${year}-12-25`,
      shortTagZh: "圣诞节",
      nameZh: "香港圣诞节连假（12/25–26）",
      nameEn: "Christmas Holidays",
      scope: "local",
      kind: "public_holiday",
      tipZh: "维港两岸圣诞灯饰氛围极浓，酒店价格处于全年高位，建议尽早锁房。",
      source: "curated",
    });
  } else if (cc === "BR") {
    if (easter) {
      const carnivalTue = addDaysIso(easter, -47);
      out.push({
        iso: carnivalTue,
        shortTagZh: "狂欢节",
        nameZh: "巴西里约狂欢节（Carnival）",
        nameEn: "Rio Carnival",
        scope: "local",
        kind: "cultural_custom",
        tipZh: "全城盛大桑巴狂欢与街头巡游，银行停业、酒店价格暴涨且交通管制广泛。",
        source: "curated",
      });
    }
    out.push(
      {
        iso: `${year}-04-21`,
        shortTagZh: "英雄日",
        nameZh: "巴西蒂拉登特斯日（法定假日）",
        nameEn: "Tiradentes Day",
        scope: "local",
        kind: "public_holiday",
        tipZh: "全国公共假日，银行与部分市中心写字楼商户歇业，海滩休闲区照常热闹。",
        source: "curated",
      },
      {
        iso: `${year}-09-07`,
        shortTagZh: "独立日",
        nameZh: "巴西独立日（法定假日）",
        nameEn: "Independence Day",
        scope: "local",
        kind: "public_holiday",
        tipZh: "全国法定节假日，主干道有阅兵游行，出行建议优先地铁或打车避开封闭路段。",
        source: "curated",
      }
    );
  } else if (cc === "GB") {
    const earlyMay = nthWeekdayOfMonth(year, 5, 1, 1);
    const springBank = lastWeekdayOfMonth(year, 5, 1);
    const summerBank = lastWeekdayOfMonth(year, 8, 1);
    out.push(
      {
        iso: earlyMay,
        shortTagZh: "银行假",
        nameZh: "英国五月银行假日（Bank Holiday）",
        nameEn: "Early May Bank Holiday",
        scope: "local",
        kind: "public_holiday",
        tipZh: "英国法定三连休，火车易安排工程检修改道，出发前请用 National Rail 核对时刻。",
        source: "curated",
      },
      {
        iso: springBank,
        shortTagZh: "春假",
        nameZh: "英国春季银行假日",
        nameEn: "Spring Bank Holiday",
        scope: "local",
        kind: "public_holiday",
        tipZh: "英国长周末出行高峰，酒店与城际铁路票价上涨，建议提前购票。",
        source: "curated",
      },
      {
        iso: summerBank,
        shortTagZh: "夏假",
        nameZh: "英国夏季银行假日",
        nameEn: "Summer Bank Holiday",
        scope: "local",
        kind: "public_holiday",
        tipZh: "英格兰与威尔士法定长周末，银行停业，公交按假日时刻运行。",
        source: "curated",
      }
    );
  } else if (cc === "SG") {
    out.push({
      iso: `${year}-08-09`,
      shortTagZh: "国庆日",
      nameZh: "新加坡国庆日（National Day）",
      nameEn: "National Day",
      scope: "local",
      kind: "public_holiday",
      tipZh: "滨海湾一带举办国庆庆典与烟花彩排（7 月底至 8 月初周末亦有封路），酒店紧俏。",
      source: "curated",
    });
  } else if (cc === "AU" || cc === "NZ") {
    out.push({
      iso: `${year}-04-25`,
      shortTagZh: "澳新日",
      nameZh: "澳新军团日（ANZAC Day）",
      nameEn: "ANZAC Day",
      scope: "local",
      kind: "public_holiday",
      tipZh: "澳新重要法定纪念日，上午 13:00 前大量商超受法规限制不开门，早餐与便利补给建议提前准备。",
      source: "curated",
    });
  } else if (cc === "KR") {
    out.push(
      {
        iso: `${year}-08-15`,
        shortTagZh: "光复节",
        nameZh: "韩国光复节（法定公休日）",
        nameEn: "Liberation Day",
        scope: "local",
        kind: "public_holiday",
        tipZh: "韩国法定假日，银行及部分本地机构休假，热门商圈与博物馆照常开放。",
        source: "curated",
      },
      {
        iso: `${year}-10-03`,
        shortTagZh: "开天节",
        nameZh: "韩国开天节（法定公休日）",
        nameEn: "National Foundation Day",
        scope: "local",
        kind: "public_holiday",
        tipZh: "常与国内国庆假期重叠，中韩往返机票非常紧俏。",
        source: "curated",
      }
    );
  }

  // Shared Easter & European customs
  if (easter && (cc === "GB" || cc === "HK" || cc === "AU" || cc === "NZ" || cc === "CA" || SCHENGEN_COUNTRIES.has(cc))) {
    out.push(
      {
        iso: addDaysIso(easter, -2),
        shortTagZh: "受难日",
        nameZh: `${cityZh}耶稣受难日（复活节连假）`,
        nameEn: "Good Friday",
        scope: "local",
        kind: "public_holiday",
        tipZh: "当地复活节 4 天连假首日，欧洲/德语区超市与百货普遍停业，请提前备好日用品并查好公共交通假日班次。",
        source: "curated",
      },
      {
        iso: addDaysIso(easter, 1),
        shortTagZh: "复活节",
        nameZh: `${cityZh}复活节星期一（公共假期）`,
        nameEn: "Easter Monday",
        scope: "local",
        kind: "public_holiday",
        tipZh: "欧洲/英联邦法定连假尾声，绝大多数零售店关闭、火车客流大，餐厅建议提前确认营业时间。",
        source: "curated",
      }
    );
  }

  if (SCHENGEN_COUNTRIES.has(cc)) {
    out.push({
      iso: `${year}-05-01`,
      shortTagZh: "劳动节",
      nameZh: `${cityZh}欧洲国际劳动节（法定假日）`,
      nameEn: "Labour Day",
      scope: "local",
      kind: "public_holiday",
      tipZh: "欧洲各国法定假日，绝大多数商铺、超市关闭（巴黎/柏林等地部分区域有集会游行，出行请避开核心游行线路）。",
      source: "curated",
    });
    if (cc === "FR") {
      out.push({
        iso: `${year}-07-14`,
        shortTagZh: "国庆日",
        nameZh: "法国国庆日（Bastille Day）",
        nameEn: "Bastille Day",
        scope: "local",
        kind: "public_holiday",
        tipZh: "法国盛大阅兵与埃菲尔铁塔烟花夜，市中心部分地铁站临时封站、酒店价格高。",
        source: "curated",
      });
    } else if (cc === "DE") {
      out.push({
        iso: `${year}-10-03`,
        shortTagZh: "统一日",
        nameZh: "德国统一日（法定假日）",
        nameEn: "German Unity Day",
        scope: "local",
        kind: "public_holiday",
        tipZh: "德国严格执行周日与法定假日闭店法，除火车站/机场外几乎所有超市全天停业。",
        source: "curated",
      });
    } else if (cc === "AT") {
      out.push({
        iso: `${year}-10-26`,
        shortTagZh: "国庆日",
        nameZh: "奥地利国庆日（法定假日）",
        nameEn: "Austrian National Day",
        scope: "local",
        kind: "public_holiday",
        tipZh: "维也纳多家国家级博物馆开放免费/特惠参观，但常规超市停业。",
        source: "curated",
      });
    } else if (cc === "NL") {
      out.push({
        iso: `${year}-04-27`,
        shortTagZh: "国王节",
        nameZh: "荷兰国王节（King's Day）",
        nameEn: "King's Day",
        scope: "local",
        kind: "public_holiday",
        tipZh: "全城橙色狂欢与运河跳蚤市场，阿姆斯特丹市中心地面交通停运、住宿需极早预订。",
        source: "curated",
      });
    }
  }

  return out;
}

function compactShortTag(localName: string, nameEn: string): string {
  const clean = localName.trim();
  if (/[\u4e00-\u9fff]/.test(clean)) {
    return clean.replace(/[（(].*?[）)]/g, "").slice(0, 3);
  }
  const lower = `${localName} ${nameEn}`.toLowerCase();
  if (lower.includes("christmas")) return "圣诞";
  if (lower.includes("new year")) return "新年";
  if (lower.includes("easter")) return "复活节";
  if (lower.includes("good friday")) return "受难日";
  if (lower.includes("thanksgiving")) return "感恩节";
  if (lower.includes("independence") || lower.includes("national")) return "国庆";
  if (lower.includes("labour") || lower.includes("labor") || lower.includes("may day")) return "劳动节";
  if (lower.includes("ascension")) return "升天节";
  if (lower.includes("pentecost") || lower.includes("whit")) return "圣灵节";
  if (lower.includes("all saints")) return "万圣节";
  if (lower.includes("armistice") || lower.includes("remembrance") || lower.includes("veterans")) return "纪念日";
  if (lower.includes("family")) return "家庭日";
  if (lower.includes("deepavali") || lower.includes("diwali")) return "屠妖节";
  if (lower.includes("hari raya") || lower.includes("eid")) return "开斋节";
  return "公休";
}

/**
 * Merges zero-latency curated domestic & local cultural holidays (2024–2029)
 * with live Nager.Date public holidays for any of the 967 global conferences.
 */
export function buildDualRegionHolidays(input: {
  conference: ConferencePlaybook;
  years: number[];
  liveHolidays?: LiveCalendarHolidayInput[];
}): CalendarHolidayItem[] {
  const uniqueYears = Array.from(new Set(input.years.filter((y) => y >= 2024 && y <= 2030)));
  const byKey = new Map<string, CalendarHolidayItem>();

  for (const year of uniqueYears) {
    for (const h of buildChinaHolidaysForYear(year)) {
      byKey.set(`${h.scope}:${h.iso}`, h);
    }
    for (const h of buildLocalHolidaysForYear(input.conference, year)) {
      byKey.set(`${h.scope}:${h.iso}`, h);
    }
  }

  // Merge live Nager.Date public holidays (curated entries with richer tips win on same date+scope)
  if (Array.isArray(input.liveHolidays)) {
    const isDomestic = input.conference.countryCode === "CN";
    for (const lh of input.liveHolidays) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(lh.date)) continue;
      if (isDomestic && lh.scope === "local") continue;
      const key = `${lh.scope}:${lh.date}`;
      if (byKey.has(key)) continue;
      byKey.set(key, {
        iso: lh.date,
        shortTagZh: compactShortTag(lh.localName, lh.nameEn),
        nameZh:
          lh.scope === "china"
            ? `${lh.localName}（国内公休）`
            : `${lh.localName}${lh.nameEn && lh.nameEn !== lh.localName ? ` · ${lh.nameEn}` : ""}`,
        nameEn: lh.nameEn,
        scope: lh.scope,
        kind: "public_holiday",
        tipZh:
          lh.scope === "china"
            ? `国内法定公休假日（${lh.localName}），高校外事/财务及驻华签证中心可能顺延办理。`
            : `${input.conference.cityZh}当地公共假期（${lh.localName}），银行及部分商铺可能缩短营业，公共交通按假日班次运行。`,
        source: "nager_live",
      });
    }
  }

  return Array.from(byKey.values()).sort((a, b) => {
    if (a.iso !== b.iso) return a.iso.localeCompare(b.iso);
    return a.scope === "china" ? -1 : 1;
  });
}

function describeHolidayRelation(
  iso: string,
  confStart: string,
  confEnd: string,
  stayStart: string,
  stayEnd: string
): { labelZh: string; inSelectedStay: boolean; duringConference: boolean } {
  const inSelectedStay = iso >= stayStart && iso <= stayEnd;
  const duringConference = iso >= confStart && iso <= confEnd;

  if (duringConference) {
    return { labelZh: "会期中", inSelectedStay, duringConference };
  }
  if (inSelectedStay) {
    return { labelZh: "在行程内", inSelectedStay, duringConference };
  }
  const daysBeforeConf = diffDaysIso(iso, confStart);
  if (daysBeforeConf > 0) {
    return { labelZh: `会前 ${daysBeforeConf} 天`, inSelectedStay, duringConference };
  }
  const daysAfterConf = diffDaysIso(confEnd, iso);
  if (daysAfterConf > 0) {
    return { labelZh: `会后 ${daysAfterConf} 天`, inSelectedStay, duringConference };
  }
  return { labelZh: "近期节点", inSelectedStay, duringConference };
}

/**
 * Indexes all holidays by ISO date and selects the relevant dual-region holidays
 * around the conference window, user's selected stay, and currently displayed calendar month.
 */
export function collectRelevantTripHolidays(input: {
  allHolidays: CalendarHolidayItem[];
  confStart: string;
  confEnd: string;
  stayStart: string;
  stayEnd: string;
  viewYear: number;
  viewMonth: number;
}): {
  byIso: Map<string, CalendarHolidayItem[]>;
  relevantList: RelevantHolidayItem[];
  highlights: RelevantHolidayItem[];
} {
  const byIso = new Map<string, CalendarHolidayItem[]>();
  for (const h of input.allHolidays) {
    const arr = byIso.get(h.iso) ?? [];
    arr.push(h);
    byIso.set(h.iso, arr);
  }

  const earliestAnchor = input.stayStart < input.confStart ? input.stayStart : input.confStart;
  const latestAnchor = input.stayEnd > input.confEnd ? input.stayEnd : input.confEnd;
  const windowStart = addDaysIso(earliestAnchor, -18);
  const windowEnd = addDaysIso(latestAnchor, 12);
  const viewMonthPrefix = `${input.viewYear}-${pad2(input.viewMonth)}-`;

  const relevantList: RelevantHolidayItem[] = input.allHolidays
    .filter(
      (h) =>
        (h.iso >= windowStart && h.iso <= windowEnd) || h.iso.startsWith(viewMonthPrefix)
    )
    .map((h) => {
      const rel = describeHolidayRelation(
        h.iso,
        input.confStart,
        input.confEnd,
        input.stayStart,
        input.stayEnd
      );
      return {
        ...h,
        relationLabelZh: rel.labelZh,
        inSelectedStay: rel.inSelectedStay,
        duringConference: rel.duringConference,
      };
    });

  // Compact highlight bar: prioritize holidays inside stay, during conference, or <=14d before conference/stay
  const highlightStart = addDaysIso(earliestAnchor, -14);
  const highlightEnd = addDaysIso(latestAnchor, 5);
  const highlights = relevantList
    .filter((h) => h.iso >= highlightStart && h.iso <= highlightEnd)
    .slice(0, 4);

  return { byIso, relevantList, highlights };
}
