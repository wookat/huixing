import { describe, expect, it } from "vitest";
import {
  AAAI_2027_PLAYBOOK,
  AAAI_2027_COMMUNITY_FIELD_NOTES,
  AGENCY_FIVE_RED_LINES,
  CANADA_FOUR_CODES_TABLE,
  CANADA_POST_SUBMISSION_CHECKLIST,
  CANADA_SECURE_ACCOUNT_SLOTS,
  CCF_CATALOG,
  CHINA_CITIES,
  DEEP_CITY_TRAVEL_GUIDES,
  FIELD_GUIDE_ATTRIBUTIONS,
  findOfficialSchoolForms,
  getUniversityCampuses,
  OFFICIAL_SCHOOL_FORMS_DIRECTORY,
  rankVisaCentersFromOrigin,
  resolveCityAdjustedStandard,
  resolveConferencePlaybook,
  resolveVisaGuide,
  resolveVisaWindowPlaybook,
  STUDENT_VISA_PITFALLS,
} from "@anchorpass/playbooks";
import { inferContext } from "./inference";

describe("Phase 0 playbooks factual & logic regressions", () => {
  it("never misclassifies overseas countries as domestic China visa-free (P0-01)", () => {
    for (const cc of ["IE", "NZ", "MX", "IN", "VN", "CY", "AR", "TR", "ZA", "CR", "KH", "ID"] as const) {
      const vg = resolveVisaGuide(cc);
      expect(vg.countryNameZh).not.toContain("中国内地国内参会");
      expect(vg.feeRmbEstimate).toBeGreaterThan(0);
    }
    expect(resolveVisaGuide("MA").countryNameZh).toContain("免签");
    expect(resolveVisaGuide("CN").countryNameZh).toContain("中国内地");
  });

  it("separates MO and TW from HK with accurate permit guides (P0-02)", () => {
    const twGuide = resolveVisaGuide("TW");
    const moGuide = resolveVisaGuide("MO");
    expect(twGuide.countryNameZh).toContain("台湾");
    expect(twGuide.materialsZh.join(" ")).toContain("入台证");
    expect(moGuide.countryNameZh).toContain("澳门");
    expect(CCF_CATALOG.some((c) => c.countryCode === "TW")).toBe(true);
    expect(CCF_CATALOG.some((c) => c.countryCode === "MO")).toBe(true);
  });

  it("sets accurate commute modes/distances on Kyoto & Montreal hotels (P0-03 & P1-08)", () => {
    const acl = resolveConferencePlaybook("acl-2027");
    const dt = acl.hotels.find((h) => h.id === "doubletree-kyoto-station")!;
    expect(dt.commuteMode).toBe("subway");
    expect(dt.commuteLabelZh).toContain("地铁");
    const hi = AAAI_2027_PLAYBOOK.hotels.find((h) => h.name.includes("Holiday Inn"))!;
    expect(hi.walkMeters).toBeGreaterThanOrEqual(1500);
    expect(hi.walkMinutes).toBeGreaterThanOrEqual(18);
    expect(AAAI_2027_PLAYBOOK.hotels.some((h) => h.name === "Hotel Chrome Montreal")).toBe(true);
  });

  it("matches official MOF 434 city standards (P1-01)", () => {
    expect(resolveCityAdjustedStandard("HK", "中国香港").lodging).toBe(1900);
    expect(resolveCityAdjustedStandard("MO", "中国澳门").lodging).toBe(1200);
    expect(resolveCityAdjustedStandard("JP", "京都").lodging).toBe(18000);
    expect(resolveCityAdjustedStandard("JP", "福冈").lodging).toBe(14000);
    expect(resolveCityAdjustedStandard("FR", "巴黎").lodging).toBe(180);
    expect(resolveCityAdjustedStandard("DE", "慕尼黑").lodging).toBe(170);
    expect(resolveCityAdjustedStandard("DE", "法兰克福").lodging).toBe(180);
    expect(resolveCityAdjustedStandard("CA", "温哥华").lodging).toBe(240);
    expect(resolveCityAdjustedStandard("GB", "爱丁堡").lodging).toBe(140);
    expect(resolveCityAdjustedStandard("GB", "牛津").lodging).toBe(125);
    expect(resolveCityAdjustedStandard("CH", "苏黎世").currency).toBe("USD");
    expect(resolveCityAdjustedStandard("CH", "苏黎世").lodging).toBe(230);
    expect(resolveCityAdjustedStandard("KR", "首尔").lodging).toBe(180);
  });

  it("fixes Southern Hemisphere winter, police numbers, negative grants, BART, HK MFA & SZ/Macau feeders", () => {
    const sigir = resolveConferencePlaybook("sigir-2026");
    expect(sigir.climate.seasonProfile).not.toBe("warm_summer");
    expect(sigir.emergency.police).toContain("000");
    expect(sigir.grants.every((g) => g.deadlineOffsetDays < 0)).toBe(true);
    const iclr = resolveConferencePlaybook("iclr-2027");
    expect(JSON.stringify(iclr)).not.toContain("蓝/黄线");
    const iccv = resolveConferencePlaybook("iccv-2027");
    expect(iccv.emergency.consulatePhone).toContain("2106-6869");
    const sz = CHINA_CITIES.find((c) => c.code === "CN-SZ")!;
    const szBus = sz.feeders.find((f) => f.gateway === "HKG" && f.variantId === "cross_border_bus")!;
    expect(szBus.segments.every((s) => s.from !== s.to)).toBe(true);
    const mfm = CHINA_CITIES.find((c) => c.code === "CN-MFM")!;
    expect(mfm.feeders.find((f) => f.gateway === "HKG")!.segments[0]!.serviceNote).toContain("港珠澳大桥");
    expect(DEEP_CITY_TRAVEL_GUIDES.find((g) => g.cityKey === "san-francisco")!.transitPassSummaryZh).toContain("$9");
  });

  it("maps previously XX European/LatAm/Egypt conferences & splits merged cities (P1-02 & P1-03)", () => {
    expect(CCF_CATALOG.find((c) => c.id === "clef-2027")?.countryCode).toBe("RO");
    expect(CCF_CATALOG.find((c) => c.id === "ewaf-2027")?.countryCode).toBe("LT");
    expect(CCF_CATALOG.find((c) => c.id === "jcc-2026")).toBeDefined();
    expect(CCF_CATALOG.find((c) => c.id === "n-2026")).toBeUndefined();
    expect(CCF_CATALOG.find((c) => c.id === "kdd-2026")?.cityZh).toContain("济州");
    expect(CCF_CATALOG.find((c) => c.id === "icdm-2027")?.cityZh).toContain("布里斯班");
    expect(CCF_CATALOG.find((c) => c.id === "semweb-2027")?.countryCode).toBe("UY");
  });

  it("resolves multi-campus universities, verified official .edu.cn school forms, authoritative visa checklists, and visa center ranking", () => {
    // 1. Multi-campus resolution (HIT Harbin vs HIT Shenzhen)
    const hitCampuses = getUniversityCampuses("cn-hl-hit");
    expect(hitCampuses.length).toBeGreaterThanOrEqual(3);

    const hitMainCtx = inferContext({
      conferenceId: "aaai-2027",
      schoolId: "cn-hl-hit",
      campusId: "hit-hrb",
      departCityCode: "CN-HRB",
      returnCityCode: "CN-HRB",
      role: "phd",
      fundingMode: "reimbursed",
      priority: "compliant",
      visasHeld: [],
      hkFeederVariant: "direct_rail",
    });
    expect(hitMainCtx.effectiveProvinceZh).toBe("黑龙江省");
    expect(hitMainCtx.effectiveCityZh).toContain("哈尔滨");

    const hitSzCtx = inferContext({
      conferenceId: "aaai-2027",
      schoolId: "cn-hl-hit",
      campusId: "hit-sz",
      departCityCode: "CN-SZX",
      returnCityCode: "CN-SZX",
      role: "phd",
      fundingMode: "reimbursed",
      priority: "compliant",
      visasHeld: [],
      hkFeederVariant: "direct_rail",
    });
    expect(hitSzCtx.effectiveProvinceZh).toBe("广东省");
    expect(hitSzCtx.effectiveCityZh).toContain("深圳");

    // 2. Verified official .edu.cn school forms (JXNU + campus-specific HIT Shenzhen)
    const jxnuForms = findOfficialSchoolForms("cn-jx-jxnu");
    expect(jxnuForms).not.toBeNull();
    expect(jxnuForms!.files.length).toBeGreaterThanOrEqual(6);
    expect(jxnuForms!.files.some((f) => f.directFileUrl?.includes("graduate.jxnu.edu.cn"))).toBe(true);
    expect(jxnuForms!.files.some((f) => f.directFileUrl?.includes("international.jxnu.edu.cn"))).toBe(true);

    const hitSzForms = findOfficialSchoolForms("cn-hl-hit", "hit-sz");
    expect(hitSzForms).not.toBeNull();
    expect(hitSzForms!.internationalOfficeUrl).toContain("hitsz.edu.cn");

    // 2b. Verify expanded static directory covers 120+ universities with 100% real academic URLs
    const uniqueIndexed = new Set(OFFICIAL_SCHOOL_FORMS_DIRECTORY.map((d) => d.schoolId));
    expect(uniqueIndexed.size).toBeGreaterThanOrEqual(120);
    for (const dir of OFFICIAL_SCHOOL_FORMS_DIRECTORY) {
      expect(dir.internationalOfficeUrl).toMatch(/\.(edu\.cn|ac\.cn|edu\.hk|edu\.mo)/i);
      for (const f of dir.files) {
        expect(f.pageUrl).toMatch(/\.(edu\.cn|ac\.cn|edu\.hk|edu\.mo)/i);
        if (f.directFileUrl) {
          expect(f.directFileUrl).toMatch(/\.(edu\.cn|ac\.cn|edu\.hk|edu\.mo)/i);
        }
      }
    }
    expect(findOfficialSchoolForms("cn-jx-ncu")?.files.some((f) => f.directFileUrl?.includes("ncu.edu.cn"))).toBe(true);
    expect(findOfficialSchoolForms("cn-tj-nankai")?.files.some((f) => f.directFileUrl?.includes("nankai.edu.cn"))).toBe(true);
    expect(findOfficialSchoolForms("cn-hn-hnu")?.files.some((f) => f.directFileUrl?.includes("hnu.edu.cn"))).toBe(true);
    expect(findOfficialSchoolForms("cn-gd-sustech")?.files.some((f) => f.directFileUrl?.includes("sustech.edu.cn"))).toBe(true);

    // 3. Authoritative visa checklists: real official codes + zero invented '高权重' tags
    const aaai = resolveConferencePlaybook("aaai-2027");
    const caVisa = resolveVisaWindowPlaybook(aaai, "加拿大签证申请中心（全国任选）");
    expect(caVisa.officialChecklistUrl).toContain("canada.ca");
    expect(caVisa.hardcoreDocs.some((d) => d.tier === "official_mandatory" && d.officialCode?.includes("IMM"))).toBe(true);
    expect(caVisa.hardcoreDocs.some((d) => d.titleZh.includes("高权重") || d.detailZh.includes("高权重"))).toBe(false);

    // 4. Visa center ranking: Canada from Nanchang -> Wuhan nearest; Japan from Nanchang -> Shanghai strict jurisdiction
    const caFromNanchang = rankVisaCentersFromOrigin({
      countryCode: "CA",
      originLat: 28.682,
      originLng: 115.858,
      originProvinceZh: "江西省",
      originCityZh: "南昌",
    });
    expect(caFromNanchang.length).toBeGreaterThanOrEqual(10);
    expect(caFromNanchang[0]!.cityZh).toBe("武汉");
    expect(caFromNanchang[0]!.isRecommended).toBe(true);

    const jpFromNanchang = rankVisaCentersFromOrigin({
      countryCode: "JP",
      originLat: 28.682,
      originLng: 115.858,
      originProvinceZh: "江西省",
      originCityZh: "南昌",
    });
    expect(jpFromNanchang[0]!.cityZh).toBe("上海");
    expect(jpFromNanchang[0]!.inJurisdiction).toBe(true);
  });

  it("absorbs verified AAAI-27 deadlines/fees, IRCC Secure Account rules, 13 student pitfalls, agency red lines, and community attributions", () => {
    expect(AAAI_2027_PLAYBOOK.registrationUsd.studentEarly).toBe(390);
    expect(AAAI_2027_PLAYBOOK.registrationUsd.studentLate).toBe(515);
    expect(AAAI_2027_PLAYBOOK.specialEventCode).toBe("27AAAI");
    expect(AAAI_2027_PLAYBOOK.keyMilestones?.length).toBeGreaterThanOrEqual(5);
    expect(AAAI_2027_PLAYBOOK.keyMilestones?.some((m) => m.date === "2026-12-14" && m.labelZh.includes("Camera-Ready"))).toBe(true);
    expect(AAAI_2027_PLAYBOOK.keyMilestones?.some((m) => m.date === "2027-01-10" && m.labelZh.includes("VAN"))).toBe(true);

    const caVisa = resolveVisaWindowPlaybook(AAAI_2027_PLAYBOOK, "加拿大签证申请中心（全国任选）");
    expect(caVisa.fileRuleZh).toContain("IRCC Secure Account");
    expect(caVisa.fileRuleZh).toContain("4,000,000");
    expect(JSON.stringify(caVisa.hardcoreDocs)).toContain("27AAAI");
    expect(JSON.stringify(caVisa.hardcoreDocs)).toContain("IMM 0104");
    expect(JSON.stringify(caVisa.hardcoreDocs)).toContain("Biometrics: Not applicable");

    expect(CANADA_FOUR_CODES_TABLE).toHaveLength(4);
    expect(CANADA_SECURE_ACCOUNT_SLOTS).toHaveLength(9);
    expect(CANADA_POST_SUBMISSION_CHECKLIST).toHaveLength(5);
    expect(STUDENT_VISA_PITFALLS).toHaveLength(13);
    expect(AGENCY_FIVE_RED_LINES).toHaveLength(5);
    expect(AAAI_2027_COMMUNITY_FIELD_NOTES.length).toBeGreaterThanOrEqual(5);
    expect(FIELD_GUIDE_ATTRIBUTIONS.some((a) => a.url?.includes("Yuwangzhi/canada-conference-visa-skill") && a.repoSlug === "Yuwangzhi/canada-conference-visa-skill" && a.copyrightNotice?.includes("2026"))).toBe(true);
    expect(FIELD_GUIDE_ATTRIBUTIONS.some((a) => a.url?.includes("Taron0323/canada-visitor-visa-skill") && a.repoSlug === "Taron0323/canada-visitor-visa-skill" && Boolean(a.copyrightNotice))).toBe(true);
  });
});
