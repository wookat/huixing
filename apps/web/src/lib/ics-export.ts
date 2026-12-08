import type { ConferencePlaybook } from "@anchorpass/playbooks";

function fmtIcsDate(iso: string): string {
  return iso.replace(/-/g, "");
}

function addDaysIso(iso: string, delta: number): string {
  const d = new Date(iso + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + delta);
  return d.toISOString().slice(0, 10);
}

export interface CalendarEventItem {
  uid: string;
  dt: string;
  dtEnd?: string;
  summary: string;
  desc: string;
}

const VISA_FREE_COUNTRIES = new Set(["BR", "SG", "TH", "MY", "AE", "MA"]);

export function buildConferenceCalendarEvents(conf: ConferencePlaybook): CalendarEventItem[] {
  const hotelCancelDeadline = addDaysIso(conf.recommendedCheckin, -3);
  const cc = conf.countryCode;

  const events: CalendarEventItem[] = [
    {
      uid: `${conf.id}-early@anchorpass`,
      dt: conf.earlyBirdDeadline,
      summary: `[${conf.shortName}] 早鸟注册缴费截止`,
      desc: `完成 ${conf.shortName} 注册并保存官方注册收据/邀请函。`,
    },
  ];

  // Append verified conference-specific milestones (e.g. AAAI-27 Camera-Ready, VAN reporting, Underline.io)
  if (conf.keyMilestones && conf.keyMilestones.length > 0) {
    conf.keyMilestones.forEach((m, idx) => {
      if (m.category === "registration" && m.date === conf.earlyBirdDeadline) {
        return;
      }
      events.push({
        uid: `${conf.id}-ms-${idx}@anchorpass`,
        dt: m.date,
        summary: `[${conf.shortName}] ${m.labelZh}`,
        desc: m.detailZh,
      });
    });
  }

  if (cc === "CN") {
    events.push({
      uid: `${conf.id}-approval@anchorpass`,
      dt: addDaysIso(conf.startDate, -10),
      summary: `[${conf.shortName}] 完成校内国内出差审批`,
      desc: "国内参会无需签证，出发前提交校内出差审批并确认高铁/航班与增值税发票抬头。",
    });
  } else if (VISA_FREE_COUNTRIES.has(cc)) {
    events.push({
      uid: `${conf.id}-entry@anchorpass`,
      dt: addDaysIso(conf.startDate, cc === "SG" ? -3 : -14),
      summary:
        cc === "SG"
          ? `[${conf.shortName}] 填写新加坡 SGAC 电子入境卡（免签）`
          : `[${conf.shortName}] 核验护照有效期与免签入境材料`,
      desc:
        cc === "SG"
          ? "新加坡免签 30 天，抵新前 72 小时内在 ICA 官网免费填写 SGAC 电子入境卡，公费出访同步办妥校内批件。"
          : "中国普通护照免签入境，出发前核验护照有效期 ≥ 6 个月并备好往返机酒单与会议邀请函。",
    });
  } else if (cc === "HK" || cc === "MO") {
    events.push({
      uid: `${conf.id}-visa@anchorpass`,
      dt: addDaysIso(conf.startDate, -35),
      summary: `[${conf.shortName}] 提交校港澳台办因公批件与${cc === "MO" ? "赴澳" : "赴港"}学术签注`,
      desc: "高校公费参会须办理《因公往来港澳通行证》及学术签注，切勿混用个人旅游签注。",
    });
  } else if (cc === "TW") {
    events.push({
      uid: `${conf.id}-visa@anchorpass`,
      dt: addDaysIso(conf.startDate, -55),
      summary: `[${conf.shortName}] 启动赴台批件、台湾通行证与专业入台证`,
      desc: "赴台学术交流须经校港澳台办/省级台办及邀请方申请入台证，周期约 4–8 周。",
    });
  } else if (cc === "US" || cc === "CA") {
    events.push({
      uid: `${conf.id}-visa@anchorpass`,
      dt: addDaysIso(conf.startDate, -90),
      summary: `[${conf.shortName}] 建议最晚启动网申递签与${cc === "US" ? "面签预约" : "VFS 录指纹"}`,
      desc:
        cc === "US"
          ? "美签面签排期与理工科 221g Check 常需 3–8 周，请务必提前 90 天以上锁定预约。"
          : "加拿大 IRCC 审理周期与贴签波动较大，建议至少提前 90 天完成网申并预约 VFS 录指纹。",
    });
  } else if (cc === "JP" || cc === "KR") {
    events.push({
      uid: `${conf.id}-visa@anchorpass`,
      dt: addDaysIso(conf.startDate, -35),
      summary: `[${conf.shortName}] 经指定代办/签证中心递交${cc === "JP" ? "日本" : "韩国"}签证`,
      desc: "常规审理约 7–10 个工作日，按高校所在领区递交在读/在职证明与邀请函。",
    });
  } else {
    events.push({
      uid: `${conf.id}-visa@anchorpass`,
      dt: addDaysIso(conf.startDate, -60),
      summary: `[${conf.shortName}] 建议最晚完成网申递签与材料提交`,
      desc: "留足使领馆审理与签证中心预约余量，防临期耽误出行。",
    });
  }

  events.push(
    {
      uid: `${conf.id}-hotel@anchorpass`,
      dt: hotelCancelDeadline,
      summary: `[${conf.shortName}] 酒店免费取消最后窗口`,
      desc: "确认签证与航班落定，必要时在截止前调整房型。",
    },
    {
      uid: `${conf.id}-conf@anchorpass`,
      dt: conf.startDate,
      dtEnd: addDaysIso(conf.endDate, 1),
      summary: `[${conf.shortName}] ${conf.cityZh} 会议期间`,
      desc: `会场：${conf.venueName}（${conf.venueAddress}）`,
    }
  );

  return events;
}

/**
 * Generates an RFC 5545 `.ics` calendar file for early-bird registration,
 * country-aware visa/approval window, free-cancel hotel deadline, and conference dates.
 */
export function downloadConferenceCalendar(conf: ConferencePlaybook): void {
  const events = buildConferenceCalendarEvents(conf);

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//HuiXing//Academic Conference Calendar//CN",
  ];

  for (const ev of events) {
    lines.push(
      "BEGIN:VEVENT",
      `UID:${ev.uid}`,
      `DTSTART;VALUE=DATE:${fmtIcsDate(ev.dt)}`,
      `DTEND;VALUE=DATE:${fmtIcsDate(ev.dtEnd ?? addDaysIso(ev.dt, 1))}`,
      `SUMMARY:${ev.summary}`,
      `DESCRIPTION:${ev.desc}`,
      "END:VEVENT"
    );
  }

  lines.push("END:VCALENDAR");
  const blob = new Blob([lines.join("\r\n")], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${conf.id}-schedule.ics`;
  a.click();
  URL.revokeObjectURL(url);
}
