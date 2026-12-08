import type { ConferencePlaybook } from "@anchorpass/playbooks";

export type ConferencePhaseTone = "tutorial" | "main" | "workshop";

export interface ConferenceScheduleDay {
  iso: string;
  shortDate: string; // MM-DD
  weekdayZh: string;
  dayNumber: number; // 1-based within conference
  shortTagZh: string; // Compact 2-4 char badge inside calendar cell
  titleZh: string;
  detailZh: string;
  tone: ConferencePhaseTone;
}

export interface StayPresetOption {
  id: "recommended" | "core_only" | "early_jetlag" | "post_explore";
  labelZh: string;
  sublabelZh: string;
  checkin: string;
  checkout: string;
  nights: number;
}

export interface CalendarMonthCell {
  iso: string;
  day: number;
  inMonth: boolean;
}

const WEEKDAYS_ZH = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"] as const;

export function parseIsoDateUtc(iso: string): number {
  const ms = Date.parse(`${iso}T00:00:00Z`);
  return Number.isNaN(ms) ? Date.parse("2027-02-15T00:00:00Z") : ms;
}

export function addDaysIso(iso: string, deltaDays: number): string {
  const ms = parseIsoDateUtc(iso) + deltaDays * 86_400_000;
  return new Date(ms).toISOString().slice(0, 10);
}

export function diffDaysIso(startIso: string, endIso: string): number {
  return Math.round((parseIsoDateUtc(endIso) - parseIsoDateUtc(startIso)) / 86_400_000);
}

export function weekdayLabelZh(iso: string): string {
  const d = new Date(parseIsoDateUtc(iso));
  return WEEKDAYS_ZH[d.getUTCDay()] ?? "";
}

/**
 * Generates an honest, phase-labeled conference schedule timeline across `[conf.startDate, conf.endDate]`
 * for any of the 967 CCF / frontier conferences.
 */
export function buildConferenceScheduleDays(conf: ConferencePlaybook): ConferenceScheduleDay[] {
  const startMs = parseIsoDateUtc(conf.startDate);
  const endMs = Math.max(startMs, parseIsoDateUtc(conf.endDate));
  const totalDays = Math.min(14, Math.max(1, Math.round((endMs - startMs) / 86_400_000) + 1));

  const out: ConferenceScheduleDay[] = [];
  for (let i = 0; i < totalDays; i++) {
    const iso = new Date(startMs + i * 86_400_000).toISOString().slice(0, 10);
    const dayNumber = i + 1;

    let shortTagZh: string;
    let titleZh: string;
    let detailZh: string;
    let tone: ConferencePhaseTone;

    if (totalDays === 1) {
      shortTagZh = "主会";
      titleZh = "全天主会与汇报";
      detailZh = "开幕、主题报告、论文汇报与闭幕";
      tone = "main";
    } else if (totalDays <= 3) {
      if (i === 0) {
        shortTagZh = "开幕";
        titleZh = "报到领胸牌 · 开幕与主会";
        detailZh = "现场领 Badge、开幕式与首日议程";
        tone = "main";
      } else if (i === totalDays - 1) {
        shortTagZh = "闭幕";
        titleZh = "主会汇报 · 闭幕收官";
        detailZh = "压轴议程、Poster 交流与闭幕式";
        tone = "workshop";
      } else {
        shortTagZh = "主会";
        titleZh = "主会 Oral / Poster 核心日";
        detailZh = "Keynote、分组报告与海报交流";
        tone = "main";
      }
    } else if (totalDays <= 6) {
      if (i === 0) {
        shortTagZh = "报到";
        titleZh = "报到注册 · Tutorial / 欢迎酒会";
        detailZh = "领取胸牌，参加前置 Tutorial 或专题活动";
        tone = "tutorial";
      } else if (i === totalDays - 1) {
        shortTagZh = "WS/闭幕";
        titleZh = "Workshop 研讨会 · 会议闭幕";
        detailZh = "如不参加末尾 Workshop，可在前一日晚或当日提前退房";
        tone = "workshop";
      } else if (i === 1) {
        shortTagZh = "开幕";
        titleZh = "主会开幕 · Keynote / Oral";
        detailZh = "主会正式开幕，密集主会场与 Poster 环节";
        tone = "main";
      } else {
        shortTagZh = "主会";
        titleZh = "主会 Oral / Poster 交流";
        detailZh = "主会核心议程，按本人汇报日期灵活安排";
        tone = "main";
      }
    } else {
      // 7+ day major mega-conferences (e.g., AAAI-27 Feb 16–23, 8 days)
      if (i <= 1) {
        shortTagZh = "前序";
        titleZh = i === 0 ? "报到注册 · Tutorial / 前置研讨" : "Tutorial · 专题论坛 / 欢迎招待";
        detailZh = "不听前置 Tutorial 可适当晚到 1–2 天";
        tone = "tutorial";
      } else if (i === 2) {
        shortTagZh = "开幕";
        titleZh = "主会开幕 · Keynote 与主会场";
        detailZh = "主会正式开幕，大会主旨报告与首轮 Poster";
        tone = "main";
      } else if (i >= totalDays - 2) {
        shortTagZh = i === totalDays - 1 ? "闭幕" : "WS";
        titleZh = i === totalDays - 1 ? "Workshop 尾声 · 会议闭幕" : "专题 Workshop / 联合研讨";
        detailZh = "不参加末尾 Workshop 可提前退房返程";
        tone = "workshop";
      } else {
        shortTagZh = "主会";
        titleZh = "主会 Oral / Poster 核心议程";
        detailZh = "主会场核心论文汇报、Poster 展示与招聘社交";
        tone = "main";
      }
    }

    out.push({
      iso,
      shortDate: iso.slice(5),
      weekdayZh: weekdayLabelZh(iso),
      dayNumber,
      shortTagZh,
      titleZh,
      detailZh,
      tone,
    });
  }

  return out;
}

/**
 * Provides 4 flexible one-click stay presets (early arrival, core-only, full stay, post-trip explore)
 * as convenient shortcuts while still allowing completely free date-range clicking.
 */
export function buildStayPresets(conf: ConferencePlaybook): StayPresetOption[] {
  const confSpan = Math.max(1, diffDaysIso(conf.startDate, conf.endDate));
  const recNights = Math.max(1, diffDaysIso(conf.recommendedCheckin, conf.recommendedCheckout));

  // Core-only preset: skip pre-conference tutorial / trailing workshop when conf is >= 5 days
  const coreCheckin = confSpan >= 6 ? addDaysIso(conf.startDate, 1) : conf.startDate;
  const coreCheckout = confSpan >= 5 ? addDaysIso(conf.endDate, -1) : conf.endDate;
  const safeCoreCheckout = diffDaysIso(coreCheckin, coreCheckout) >= 1 ? coreCheckout : addDaysIso(coreCheckin, 1);
  const coreNights = Math.max(1, diffDaysIso(coreCheckin, safeCoreCheckout));

  const earlyCheckin = addDaysIso(conf.startDate, -2);
  const earlyCheckout = conf.recommendedCheckout;
  const earlyNights = Math.max(1, diffDaysIso(earlyCheckin, earlyCheckout));

  const postCheckin = conf.recommendedCheckin;
  const postCheckout = addDaysIso(conf.endDate, 3);
  const postNights = Math.max(1, diffDaysIso(postCheckin, postCheckout));

  return [
    {
      id: "recommended",
      labelZh: "全会期推荐",
      sublabelZh: `${conf.recommendedCheckin.slice(5)}–${conf.recommendedCheckout.slice(5)} · ${recNights}晚`,
      checkin: conf.recommendedCheckin,
      checkout: conf.recommendedCheckout,
      nights: recNights,
    },
    {
      id: "core_only",
      labelZh: "仅主会精简",
      sublabelZh: `${coreCheckin.slice(5)}–${safeCoreCheckout.slice(5)} · ${coreNights}晚`,
      checkin: coreCheckin,
      checkout: safeCoreCheckout,
      nights: coreNights,
    },
    {
      id: "early_jetlag",
      labelZh: "提前 2 天倒时差",
      sublabelZh: `${earlyCheckin.slice(5)}–${earlyCheckout.slice(5)} · ${earlyNights}晚`,
      checkin: earlyCheckin,
      checkout: earlyCheckout,
      nights: earlyNights,
    },
    {
      id: "post_explore",
      labelZh: "会后多逛 2 天",
      sublabelZh: `${postCheckin.slice(5)}–${postCheckout.slice(5)} · ${postNights}晚`,
      checkin: postCheckin,
      checkout: postCheckout,
      nights: postNights,
    },
  ];
}

/**
 * Summarizes how a chosen `[checkin, checkout]` stay aligns with the conference dates:
 * early arrival, late arrival, early checkout, or post-conference buffer.
 */
export function describeStayCoverage(
  conf: ConferencePlaybook,
  checkin: string,
  checkout: string
): {
  nights: number;
  coveredConfDays: number;
  totalConfDays: number;
  checkinNoteZh: string;
  checkoutNoteZh: string;
  summaryZh: string;
} {
  const nights = Math.max(1, diffDaysIso(checkin, checkout));
  const confDays = buildConferenceScheduleDays(conf);
  const totalConfDays = confDays.length;
  const coveredConfDays = confDays.filter((d) => d.iso >= checkin && d.iso <= checkout).length;

  const arrivalDiff = diffDaysIso(checkin, conf.startDate); // >0 means arrived before startDate
  const checkinNoteZh =
    arrivalDiff > 0
      ? `会前 ${arrivalDiff} 天抵达`
      : arrivalDiff === 0
        ? "开会首日抵达"
        : `晚到 ${Math.abs(arrivalDiff)} 天（第 ${Math.abs(arrivalDiff) + 1} 天）`;

  const departDiff = diffDaysIso(conf.endDate, checkout); // >0 means leaving after endDate
  const checkoutNoteZh =
    departDiff > 0
      ? `会后多留 ${departDiff} 天`
      : departDiff === 0
        ? "闭幕当日退房"
        : `提前 ${Math.abs(departDiff)} 天退房`;

  const parts: string[] = [
    coveredConfDays === totalConfDays
      ? `覆盖全部 ${totalConfDays} 天会期`
      : `覆盖 ${coveredConfDays}/${totalConfDays} 天会期`,
    checkinNoteZh,
    checkoutNoteZh,
  ];

  return {
    nights,
    coveredConfDays,
    totalConfDays,
    checkinNoteZh,
    checkoutNoteZh,
    summaryZh: parts.join(" · "),
  };
}

/**
 * Builds a Monday-first 6x7 (or 5x7) calendar month matrix for `(year, month1Based)`.
 */
export function buildMonthGrid(year: number, month1Based: number): CalendarMonthCell[] {
  const firstDay = new Date(Date.UTC(year, month1Based - 1, 1));
  const daysInMonth = new Date(Date.UTC(year, month1Based, 0)).getUTCDate();
  // Monday = 0, ..., Sunday = 6
  const startOffset = (firstDay.getUTCDay() + 6) % 7;
  const totalCells = Math.ceil((startOffset + daysInMonth) / 7) * 7;

  const cells: CalendarMonthCell[] = [];
  for (let idx = 0; idx < totalCells; idx++) {
    const dayNum = idx - startOffset + 1;
    const d = new Date(Date.UTC(year, month1Based - 1, dayNum));
    cells.push({
      iso: d.toISOString().slice(0, 10),
      day: d.getUTCDate(),
      inMonth: dayNum >= 1 && dayNum <= daysInMonth,
    });
  }
  return cells;
}
