import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { Document, Packer, Paragraph, TextRun } from "docx";
import { PDFDocument } from "pdf-lib";
import type { ConferencePlaybook } from "@anchorpass/playbooks";
import * as schoolForms from "./school-forms.ts";
import * as icsExport from "./ics-export.ts";
import * as confSchedule from "./conference-schedule.ts";
import * as holidayCalendar from "./holiday-calendar.ts";

function makeConf(countryCode: ConferencePlaybook["countryCode"], startDate = "2027-06-20"): ConferencePlaybook {
  return {
    id: `test-${countryCode.toLowerCase()}-2027`,
    shortName: `TEST-${countryCode}`,
    fullName: `Test Conference ${countryCode}`,
    discipline: "人工智能",
    ccfRank: "A",
    countryCode,
    cityZh: "测试城",
    cityEn: "Test City",
    venueName: "Test Venue",
    venueAddress: "123 Test St",
    venueLat: 0,
    venueLng: 0,
    airportIata: "TST",
    startDate,
    endDate: "2027-06-24",
    recommendedCheckin: "2027-06-19",
    recommendedCheckout: "2027-06-25",
    defaultNights: 6,
    earlyBirdDeadline: "2027-04-01",
    registrationUsd: { studentEarly: 500, studentLate: 700, regularEarly: 900 },
    climate: { avgLowC: 10, avgHighC: 22, seasonProfile: "mild_spring", dressCodeZh: "", summaryZh: "" },
    localTransit: {
      expressName: "Metro",
      fareLocal: 3,
      currency: "USD",
      durationLabel: "30m",
      perkZh: "",
      stopName: "Venue",
      stopLat: 0,
      stopLng: 0,
    },
    emergency: {
      police: "911",
      consulateName: "Consulate",
      consulatePhone: "+86-10-12308",
      mfaHotline: "+86-10-12308",
      safetyNoteZh: "",
      diningNoteZh: "",
    },
    grants: [],
    hotels: [],
    routes: [],
  } as unknown as ConferencePlaybook;
}

describe("Phase 0C web utilities", () => {
  it("adapts school form catalog titles & filenames by academic role (P1-07)", () => {
    const fn = (schoolForms as Record<string, unknown>).getSchoolFormCatalog as
      | ((role: "undergrad" | "master" | "phd" | "postdoc_faculty") => Array<{
          kind: string;
          titleZh: string;
          filenameSuffix: string;
        }>)
      | undefined;
    assert.equal(typeof fn, "function", "getSchoolFormCatalog should be exported");

    const ug = fn!("undergrad");
    assert.ok(ug[1]!.titleZh.includes("本科生"), "undergrad approval title should mention 本科生");
    assert.ok(!ug[1]!.titleZh.includes("研究生"), "undergrad approval title must not say 研究生");
    assert.ok(ug[1]!.filenameSuffix.includes("本科生"));

    const pf = fn!("postdoc_faculty");
    assert.ok(pf[2]!.titleZh.includes("在职"), "postdoc/faculty cert should mention 在职");
    assert.ok(!pf[2]!.titleZh.includes("在读"), "postdoc/faculty cert must not say 在读");
    assert.ok(pf[0]!.titleZh.includes("教职工") || pf[0]!.titleZh.includes("青年学者"));
  });

  it("builds country-aware ICS calendar events with no biometrics for CN/SG and accurate lead windows (P1-06)", () => {
    const buildEvents = (icsExport as Record<string, unknown>).buildConferenceCalendarEvents as
      | ((conf: ConferencePlaybook) => Array<{ uid: string; dt: string; summary: string; desc: string }>)
      | undefined;
    assert.equal(typeof buildEvents, "function", "buildConferenceCalendarEvents should be exported");

    const cnEvents = buildEvents!(makeConf("CN"));
    assert.equal(
      cnEvents.some((e) => e.summary.includes("录指纹") || e.summary.includes("递签")),
      false,
      "CN domestic conference must not emit visa/biometrics event"
    );

    const sgEvents = buildEvents!(makeConf("SG"));
    assert.equal(
      sgEvents.some((e) => e.summary.includes("录指纹")),
      false,
      "SG visa-free conference must not emit biometrics event"
    );

    const usEvents = buildEvents!(makeConf("US", "2027-06-20"));
    const usVisa = usEvents.find((e) => e.uid.includes("-visa@"));
    assert.ok(usVisa, "US conference should include visa event");
    assert.equal(usVisa!.dt, "2027-03-22", "US visa target should be T-90 days");

    const jpEvents = buildEvents!(makeConf("JP", "2027-06-20"));
    const jpVisa = jpEvents.find((e) => e.uid.includes("-visa@"));
    assert.ok(jpVisa, "JP conference should include visa event");
    assert.equal(jpVisa!.dt, "2027-05-16", "JP visa target should be T-35 days");
  });

  it("builds truthful conference schedule phases, flexible stay presets & coverage notes for early/late/short stays", () => {
    const aaaiLike = {
      ...makeConf("CA", "2027-02-16"),
      endDate: "2027-02-23",
      recommendedCheckin: "2027-02-15",
      recommendedCheckout: "2027-02-24",
      defaultNights: 9,
    };

    const days = confSchedule.buildConferenceScheduleDays(aaaiLike);
    assert.equal(days.length, 8);
    assert.equal(days[0]!.iso, "2027-02-16");
    assert.equal(days[0]!.tone, "tutorial");
    assert.equal(days[2]!.shortTagZh, "开幕");
    assert.equal(days[7]!.iso, "2027-02-23");
    assert.equal(days[7]!.tone, "workshop");

    const presets = confSchedule.buildStayPresets(aaaiLike);
    assert.equal(presets.length, 4);
    assert.equal(presets[0]!.nights, 9);
    assert.ok(presets[1]!.nights < presets[0]!.nights, "core_only preset should be shorter than full stay");

    // Late arrival (+2 days) and early checkout (-2 days)
    const partial = confSchedule.describeStayCoverage(aaaiLike, "2027-02-18", "2027-02-21");
    assert.equal(partial.nights, 3);
    assert.equal(partial.coveredConfDays, 4);
    assert.ok(partial.checkinNoteZh.includes("晚到 2 天"));
    assert.ok(partial.checkoutNoteZh.includes("提前 2 天退房"));

    // Monday-first Feb 2027 grid (2027-02-01 is Monday => 28 cells)
    const grid = confSchedule.buildMonthGrid(2027, 2);
    assert.equal(grid[0]!.iso, "2027-02-01");
    assert.equal(grid[0]!.inMonth, true);
    assert.equal(grid.length, 28);
  });

  it("builds dual-region domestic & local holidays with cultural customs around AAAI-27 (Spring Festival) & ACL-27 (Kyoto Gion Matsuri)", () => {
    const aaaiMontreal = {
      ...makeConf("CA", "2027-02-16"),
      cityZh: "蒙特利尔",
      cityEn: "Montreal",
      endDate: "2027-02-23",
      recommendedCheckin: "2027-02-15",
      recommendedCheckout: "2027-02-24",
    };

    const allAaai = holidayCalendar.buildDualRegionHolidays({
      conference: aaaiMontreal,
      years: [2027],
      liveHolidays: [
        // Duplicate of curated Spring Festival -> must NOT create a duplicate china entry on 2027-02-06
        { date: "2027-02-06", localName: "春节", nameEn: "Chinese New Year", scope: "china" },
        // Extra live Nager.Date entry -> must merge cleanly
        { date: "2027-02-18", localName: "Test Provincial Holiday", nameEn: "Test Provincial Holiday", scope: "local" },
      ],
    });

    const rel = holidayCalendar.collectRelevantTripHolidays({
      allHolidays: allAaai,
      confStart: "2027-02-16",
      confEnd: "2027-02-23",
      stayStart: "2027-02-15",
      stayEnd: "2027-02-24",
      viewYear: 2027,
      viewMonth: 2,
    });

    assert.equal(rel.byIso.get("2027-02-05")?.[0]?.shortTagZh, "除夕");
    assert.equal(rel.byIso.get("2027-02-06")?.filter((h) => h.scope === "china").length, 1, "no duplicate china entry");
    assert.equal(rel.byIso.get("2027-02-06")?.[0]?.shortTagZh, "春节");
    assert.equal(rel.byIso.get("2027-02-14")?.[0]?.shortTagZh, "情人节");
    assert.equal(rel.byIso.get("2027-02-15")?.[0]?.shortTagZh, "家庭日");
    assert.equal(rel.byIso.get("2027-02-20")?.[0]?.shortTagZh, "元宵");
    assert.equal(rel.byIso.get("2027-02-27")?.[0]?.shortTagZh, "灯光节");
    assert.ok(rel.byIso.get("2027-02-18")?.some((h) => h.source === "nager_live"));
    assert.ok(
      rel.highlights.some((h) => h.iso === "2027-02-06" && h.relationLabelZh.includes("会前")),
      "Spring Festival 10 days before AAAI-27 must appear in highlights"
    );

    const aclKyoto = {
      ...makeConf("JP", "2027-07-20"),
      cityZh: "京都",
      cityEn: "Kyoto",
      endDate: "2027-07-25",
    };
    const allAcl = holidayCalendar.buildDualRegionHolidays({ conference: aclKyoto, years: [2027] });
    assert.ok(allAcl.some((h) => h.iso === "2027-07-17" && h.shortTagZh === "祇园祭"));
    assert.ok(allAcl.some((h) => h.iso === "2027-07-19" && h.shortTagZh === "海之日"));

    // Domestic China conference must never emit duplicate 'local' scope holidays
    const cnConf = makeConf("CN", "2027-02-16");
    const allCn = holidayCalendar.buildDualRegionHolidays({ conference: cnConf, years: [2027] });
    assert.equal(allCn.some((h) => h.scope === "local"), false);
  });

  it("verifies genuine OOXML Word (.docx) ZIP and PDF (.pdf) binary generation packages", async () => {
    const doc = new Document({
      sections: [
        {
          children: [
            new Paragraph({
              children: [new TextRun({ text: "AAAI-27 官方签证材料核对清单", bold: true })],
            }),
          ],
        },
      ],
    });
    const docxBlob = await Packer.toBlob(doc);
    const docxBytes = new Uint8Array(await docxBlob.arrayBuffer());
    assert.equal(docxBytes[0], 0x50, "ZIP header byte 0 must be P");
    assert.equal(docxBytes[1], 0x4b, "ZIP header byte 1 must be K");
    assert.equal(docxBytes[2], 0x03);
    assert.equal(docxBytes[3], 0x04);

    const pdf = await PDFDocument.create();
    pdf.addPage([595.28, 841.89]);
    const pdfBytes = await pdf.save();
    assert.equal(new TextDecoder().decode(pdfBytes.slice(0, 5)), "%PDF-");
  });
});
