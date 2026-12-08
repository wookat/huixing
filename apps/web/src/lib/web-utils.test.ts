import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { Document, Packer, Paragraph, TextRun } from "docx";
import { PDFDocument } from "pdf-lib";
import type { ConferencePlaybook } from "@anchorpass/playbooks";
import * as schoolForms from "./school-forms.ts";
import * as icsExport from "./ics-export.ts";
import * as confSchedule from "./conference-schedule.ts";
import * as holidayCalendar from "./holiday-calendar.ts";
import * as preflight from "./visa-upload-preflight.ts";
import * as fxGuide from "./fx-spending-guide.ts";
import * as mateDemos from "./mate-demo-cases.ts";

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

  it("emits AAAI-27 verified Camera-Ready, VAN & Underline milestones in ICS calendar without duplicating early bird", () => {
    const aaaiConf = {
      ...makeConf("CA", "2027-02-16"),
      id: "aaai-2027",
      shortName: "AAAI-27",
      earlyBirdDeadline: "2026-12-15",
      keyMilestones: [
        { date: "2026-12-14", labelZh: "Camera-Ready 截稿", detailZh: "proceedings.aaai.org", category: "paper" as const },
        { date: "2026-12-15", labelZh: "早鸟注册截止", detailZh: "$390", category: "registration" as const },
        { date: "2027-01-10", labelZh: "VAN 签证申请号报送 AAAI 截止", detailZh: "Wufoo", category: "visa" as const },
        { date: "2027-01-16", labelZh: "Underline.io 展示材料上传截止", detailZh: "Slides", category: "presentation" as const },
      ],
    };
    const evs = icsExport.buildConferenceCalendarEvents(aaaiConf);
    assert.ok(evs.some((e) => e.dt === "2026-12-14" && e.summary.includes("Camera-Ready")));
    assert.ok(evs.some((e) => e.dt === "2027-01-10" && e.summary.includes("VAN")));
    assert.ok(evs.some((e) => e.dt === "2027-01-16" && e.summary.includes("Underline")));
    assert.equal(evs.filter((e) => e.dt === "2026-12-15").length, 1, "early bird must not duplicate");
  });

  it("runs 100% local Visa Upload Preflight Scanner accurately across size, extension, PDF magic, mixed orientation, XFA & scanner traces", async () => {
    // 1. Valid single-page portrait PDF -> pass
    const cleanPdf = await PDFDocument.create();
    cleanPdf.addPage([595, 842]);
    const cleanBytes = await cleanPdf.save();
    const okRep = await preflight.inspectUploadBuffer({
      name: "Enrollment_Cert.pdf",
      bytes: cleanBytes,
      profileId: "ircc_secure",
    });
    assert.equal(okRep.status, "pass");
    assert.equal(okRep.pdfMeta?.pageCount, 1);
    assert.ok(okRep.sha256Short.length >= 8);

    // 2. Oversized > 4,000,000 B fails ircc_secure, passes ircc_portal size limit
    const bigBytes = new Uint8Array(4_000_050);
    bigBytes.set(cleanBytes.subarray(0, Math.min(cleanBytes.length, bigBytes.length)));
    const bigSecure = await preflight.inspectUploadBuffer({
      name: "Passport_All.pdf",
      bytes: bigBytes,
      profileId: "ircc_secure",
    });
    assert.equal(bigSecure.status, "fail");
    assert.ok(bigSecure.issues.some((i) => i.code === "oversize"));

    // 3. .zip blocked on ircc_secure
    const zipRep = await preflight.inspectUploadBuffer({
      name: "VisaDocs.zip",
      bytes: new Uint8Array([0x50, 0x4b, 0x03, 0x04, 0x00]),
      profileId: "ircc_secure",
    });
    assert.equal(zipRep.status, "fail");
    assert.ok(zipRep.issues.some((i) => i.code === "disallowed_extension"));

    // 4. Corrupt non-PDF renamed .pdf -> fail
    const badPdf = await preflight.inspectUploadBuffer({
      name: "Broken.pdf",
      bytes: new TextEncoder().encode("<html>Not a PDF</html>"),
      profileId: "ircc_secure",
    });
    assert.equal(badPdf.status, "fail");
    assert.ok(badPdf.issues.some((i) => i.code === "invalid_pdf_magic"));

    // 5. Mixed portrait + landscape PDF -> warn
    const mixPdf = await PDFDocument.create();
    mixPdf.addPage([595, 842]); // portrait
    mixPdf.addPage([842, 595]); // landscape
    const mixBytes = await mixPdf.save();
    const mixRep = await preflight.inspectUploadBuffer({
      name: "Bank_Statement.pdf",
      bytes: mixBytes,
      profileId: "ircc_secure",
    });
    assert.equal(mixRep.status, "warn");
    assert.equal(mixRep.pdfMeta?.mixedOrientation, true);
    assert.ok(mixRep.issues.some((i) => i.code === "mixed_page_orientation"));

    // 6. XFA "Please wait..." placeholder detection -> fail
    const xfaSuffix = new TextEncoder().encode("\n% /XFA Please wait... If this message is not eventually replaced\n");
    const xfaBytes = new Uint8Array(cleanBytes.length + xfaSuffix.length);
    xfaBytes.set(cleanBytes);
    xfaBytes.set(xfaSuffix, cleanBytes.length);
    const xfaRep = await preflight.inspectUploadBuffer({
      name: "IMM5257E.pdf",
      bytes: xfaBytes,
      profileId: "ircc_secure",
    });
    assert.equal(xfaRep.status, "fail");
    assert.ok(xfaRep.issues.some((i) => i.code === "xfa_placeholder_only"));

    // 7. CamScanner trace -> warn
    const csSuffix = new TextEncoder().encode("\n% Producer: CamScanner intsig\n");
    const csBytes = new Uint8Array(cleanBytes.length + csSuffix.length);
    csBytes.set(cleanBytes);
    csBytes.set(csSuffix, cleanBytes.length);
    const csRep = await preflight.inspectUploadBuffer({
      name: "Hukou_Scan.pdf",
      bytes: csBytes,
      profileId: "ircc_secure",
    });
    assert.equal(csRep.status, "warn");
    assert.ok(csRep.pdfMeta?.scannerAppDetected?.includes("CamScanner"));

    // 8. Digital photo resolution check
    const lowImg = await preflight.inspectUploadBuffer({
      name: "photo.jpg",
      bytes: new Uint8Array([0xff, 0xd8, 0xff, 0xe0]),
      profileId: "ircc_secure",
      imageDims: { width: 200, height: 260 },
    });
    assert.equal(lowImg.status, "fail");
    assert.ok(lowImg.issues.some((i) => i.code === "image_low_res"));

    const goodImg = await preflight.inspectUploadBuffer({
      name: "photo.jpg",
      bytes: new Uint8Array([0xff, 0xd8, 0xff, 0xe0]),
      profileId: "ircc_secure",
      imageDims: { width: 600, height: 800 },
    });
    assert.equal(goodImg.status, "pass");
  });

  it("resolves destination-aware FX, cash denomination & customs cap profiles cleanly across CA, JP, EU, BR & CN", () => {
    const ca = fxGuide.resolveDestinationMoneyProfile(makeConf("CA"));
    assert.equal(ca.currency, "CAD");
    assert.equal(ca.isDomesticNoFx, false);
    assert.ok(ca.customsEntryCapZh.includes("10,000"));
    assert.ok(ca.recommendedCashLabelZh.includes("CAD"));

    const jp = fxGuide.resolveDestinationMoneyProfile(makeConf("JP"));
    assert.equal(jp.currency, "JPY");
    assert.ok(jp.localPaymentTipZh.includes("Suica"));

    const de = fxGuide.resolveDestinationMoneyProfile(makeConf("DE"));
    assert.equal(de.currency, "EUR");
    assert.ok(de.customsEntryCapZh.includes("10,000"));

    const cn = fxGuide.resolveDestinationMoneyProfile(makeConf("CN"));
    assert.equal(cn.isDomesticNoFx, true);
    assert.equal(cn.quickCashAmount, 0);

    assert.equal(fxGuide.RMB_ABROAD_METHODS.length, 4);
    assert.equal(fxGuide.FX_CONVERSION_STEPS.length, 3);
  });

  it("generates conference-aware realistic Mates & Mutual-Aid showcase cases including unlimited any-gender squads", () => {
    const cases = mateDemos.buildMateDemoCases(makeConf("CA"));
    assert.equal(cases.length, 8);
    const squads = cases.filter((c) => c.channel === "companions");
    const services = cases.filter((c) => c.channel === "mutual_aid");
    assert.equal(squads.length, 4);
    assert.equal(services.length, 4);

    // Every showcase case must be honestly marked isDemo=true with interactive chat preview + prefill
    for (const item of cases) {
      assert.equal(item.isDemo, true);
      assert.ok(item.demoHighlightsZh.length >= 2);
      assert.ok(item.demoSampleMessages.length >= 2);
      assert.ok(item.prefill.titleZh && item.prefill.noteZh);
    }

    // Must include unlimited (maxMembers=0, any-gender) open squads
    const unlimitedSquads = squads.filter((s) => s.maxMembers === 0);
    assert.ok(unlimitedSquads.length >= 2);
    assert.ok(unlimitedSquads[0]!.slotSummaryZh?.includes("不限人数"));
    assert.ok(unlimitedSquads[0]!.slotSummaryZh?.includes("男女不限"));
  });
});
