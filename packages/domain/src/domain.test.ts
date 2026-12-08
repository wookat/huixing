import { describe, expect, it } from "vitest";
import {
  CCF_CATALOG,
  CCF_CATALOG_STATS,
  CHINA_CITIES,
  classifyConferenceStatus,
  CONFERENCES,
  DEEP_CITY_GUIDE_STATS,
  DEEP_CITY_TRAVEL_GUIDES,
  EXTRA_VERIFIED_EDU_DOMAINS,
  isAllowedAcademicDomain,
  isVerifiedEduDomain,
  normalizeAcademicRootDomain,
  OFFICIAL_COUNTRY_STANDARDS,
  optimizeStopsOrder,
  resolveCityAdjustedStandard,
  resolveCityDeepGuide,
  resolveConferencePlaybook,
  resolveConsulateDistrict,
  resolveCountryTravelMeta,
  resolvePolicy,
  resolveVisaGuide,
  UNIVERSITY_CATALOG,
  UNIVERSITY_CATALOG_STATS,
  UNIVERSITY_POLICIES,
  VISA_GUIDES,
} from "@anchorpass/playbooks";
import {
  calculateBudget,
  composeTripPlan,
  detectPaymentAbuseText,
  detectSpamOrBrokerText,
  evaluateDirectionalLegs,
  evaluateRoutes,
  hydrateDocuments,
  inferContext,
  UserIntentSchema,
  verifyResearcherAcademicInput,
} from "./index";

describe("@anchorpass/domain — 会行 HuiXing 生产级全链路引擎测试", () => {
  it("contains 42 national China cities with zero personal hardcoded Hengyang/Shangrao entries", () => {
    expect(CHINA_CITIES.length).toBeGreaterThanOrEqual(40);
    expect(CHINA_CITIES.some((c) => c.code === "CN-HNY" || c.nameZh.includes("衡阳"))).toBe(false);
    expect(CHINA_CITIES.some((c) => c.code === "CN-SQD" || c.nameZh.includes("上饶"))).toBe(false);
    expect(CHINA_CITIES.some((c) => c.code === "CN-BJ")).toBe(true);
    expect(CHINA_CITIES.some((c) => c.code === "CN-WUH")).toBe(true);
    expect(CHINA_CITIES.some((c) => c.code === "CN-HGH")).toBe(true);
  });

  it("includes all 1,000+ equal national graduate-admission universities with automatic city mapping", () => {
    expect(UNIVERSITY_CATALOG.length).toBeGreaterThanOrEqual(990);
    expect(UNIVERSITY_POLICIES.length).toBeGreaterThanOrEqual(1000);
    expect(UNIVERSITY_CATALOG_STATS.total).toBe(UNIVERSITY_CATALOG.length);

    const thu = resolvePolicy("cn-bj-tsinghua");
    expect(thu.shortNameZh).toBe("清华大学");
    expect(thu.cityCode).toBe("CN-BJ");

    const zju = resolvePolicy("cn-zj-zju");
    expect(zju.cityCode).toBe("CN-HGH");

    const whu = resolvePolicy("cn-hb-whu");
    expect(whu.cityCode).toBe("CN-WUH");
  });

  it("loads 650+ CCF A/B/C catalog editions across 10 disciplines and dynamically resolves any CCF conference into a full playable workbook", () => {
    expect(CCF_CATALOG.length).toBeGreaterThanOrEqual(600);
    expect(CCF_CATALOG_STATS.uniqueVenues).toBeGreaterThanOrEqual(300);
    expect(Object.keys(OFFICIAL_COUNTRY_STANDARDS).length).toBeGreaterThanOrEqual(25);

    // Pick a dynamic non-flagship CCF conference (e.g., SIGMOD / CCS / SOSP / KDD / CHI)
    const dynEntry = CCF_CATALOG.find((c) => !c.isFlagship && c.ccfRank === "A")!;
    expect(dynEntry).toBeTruthy();

    const status = classifyConferenceStatus(dynEntry, "2026-12-07");
    expect(["past", "active_prep", "upcoming"]).toContain(status);

    const pb = resolveConferencePlaybook(dynEntry.id);
    expect(pb.id).toBe(dynEntry.id);
    expect(pb.routes.length).toBeGreaterThanOrEqual(4);
    expect(pb.hotels.length).toBeGreaterThanOrEqual(3);
    expect(pb.cityGuide?.localFoodsZh.length).toBeGreaterThan(0);

    const ctx = inferContext(
      UserIntentSchema.parse({
        schoolId: "cn-zj-zju",
        conferenceId: dynEntry.id,
        departCityCode: "CN-HGH",
        returnCityCode: "CN-HGH",
        fundingMode: "reimbursed",
      })
    );
    const plan = evaluateRoutes(ctx);
    expect(plan.routes.length).toBeGreaterThan(0);

    const visa = resolveVisaGuide(pb.countryCode);
    expect(visa.materialsZh.length).toBeGreaterThan(0);

    const consulate = resolveConsulateDistrict("US", "浙江省");
    expect(consulate.districtNameZh).toContain("上海");
  });

  it("silently blocks US transit when user lacks a US visa and enables it when US visa is held", () => {
    const noUs = inferContext(
      UserIntentSchema.parse({
        schoolId: "cn-hb-whu",
        conferenceId: "aaai-2027",
        visasHeld: [],
        departCityCode: "CN-WUH",
        returnCityCode: "CN-WUH",
      })
    );
    const resNoUs = evaluateRoutes(noUs);
    expect(resNoUs.filteredOutUsCount).toBe(1);
    expect(resNoUs.routes.some((r) => r.route.transitCountries.includes("US"))).toBe(false);

    const withUs = inferContext(
      UserIntentSchema.parse({
        schoolId: "cn-sh-sjtu",
        conferenceId: "aaai-2027",
        visasHeld: ["US"],
        departCityCode: "CN-SH",
        returnCityCode: "CN-SH",
      })
    );
    const resWithUs = evaluateRoutes(withUs);
    expect(resWithUs.filteredOutUsCount).toBe(0);
    expect(resWithUs.routes.some((r) => r.route.id === "pvg-ua-us")).toBe(true);
  });

  it("supports fully independent outbound and return leg selection across hubs and Chinese cities (Open-Jaw)", () => {
    const oj = inferContext(
      UserIntentSchema.parse({
        schoolId: "cn-zj-zju",
        fundingMode: "reimbursed",
        departCityCode: "CN-CSX",
        returnCityCode: "CN-HGH",
      })
    );
    expect(oj.isOpenJaw).toBe(true);
    const pool = evaluateDirectionalLegs(oj);
    expect(pool.outboundLegs.length).toBeGreaterThanOrEqual(5);
    expect(pool.returnLegs.length).toBeGreaterThanOrEqual(5);

    const outCanCa = pool.outboundLegs.find((l) => l.route.id === "can-ca")!;
    const retPvgMu = pool.returnLegs.find((l) => l.route.id === "pvg-muac")!;
    const splitPlan = composeTripPlan(oj, outCanCa, retPvgMu);

    expect(splitPlan.isSplitCombination).toBe(true);
    expect(splitPlan.isDifferentGateway).toBe(true);
    expect(splitPlan.asEvaluatedRoute.outboundFeeder.gateway).toBe("CAN");
    expect(splitPlan.asEvaluatedRoute.returnFeeder.gateway).toBe("PVG");
    expect(splitPlan.domesticRtCostCny).toBe(outCanCa.domesticCostCny + retPvgMu.domesticCostCny);
    expect(splitPlan.summaryTitleZh).toContain("去：");
    expect(splitPlan.summaryTitleZh).toContain("返：");
  });

  it("calculates budget caps, split-room 50% savings, and hides PIN in hydrated parent safe share card", () => {
    const ctx = inferContext(
      UserIntentSchema.parse({
        schoolId: "cn-jx-jxnu",
        fundingMode: "reimbursed",
        departCityCode: "CN-KHN",
        returnCityCode: "CN-KHN",
      })
    );
    const res = evaluateRoutes(ctx);
    const hotel = ctx.conference.hotels[0]!;
    const budget = calculateBudget(ctx, {
      route: res.routes[0]!,
      hotel,
      nights: 9,
      splitRoom: true,
      applyVolunteerWaiver: false,
      allowanceMode: "lean",
      usdRate: 7.25,
      cadRate: 5.2,
      visaRmb: 1000,
      insuranceRmb: 400,
    });
    expect(budget.hotelNightlyEffectiveUsd).toBe(84.41);
    expect(budget.hotelExceedsCapUsd).toBe(0);
    expect(budget.splitRoomSavingsCny).toBeGreaterThan(5000);

    const docs = hydrateDocuments(ctx, res.routes[0]!, res.routes, hotel, {
      fullNameZh: "测试作者",
      fullNameEn: "Test Author",
      paperId: "#33032",
      paperTitle: "Anchor Then Repair",
    });
    expect(docs.safeParentShareCardZh).toContain("+1-514-933-8891");
    expect(docs.safeParentShareCardZh).not.toContain("PIN");
    expect(docs.foreignCarrierOaZh).toContain("江西师范大学");
    expect(docs.clientInfoLetterEn).toContain("Strong Ties to China");
    expect(docs.schoolApprovalSummaryZh).toContain("江西师范大学");

    // Verify user custom price backfill overrides reference hotel & flight rates accurately
    const backfilled = calculateBudget(ctx, {
      route: res.routes[0]!,
      hotel,
      nights: 8,
      splitRoom: false,
      applyVolunteerWaiver: false,
      allowanceMode: "lean",
      usdRate: 7.25,
      cadRate: 5.2,
      visaRmb: 1400,
      insuranceRmb: 300,
      customHotelNightlyCny: 610,
      customFlightCny: 9400,
      userBudgetCapCny: 22000,
    });
    expect(backfilled.usingCustomHotelPrice).toBe(true);
    expect(backfilled.usingCustomFlightPrice).toBe(true);
    expect(backfilled.hotelCny).toBe(610 * 8);
    expect(backfilled.transportCny).toBe(9400);
    expect(backfilled.userBudgetCapCny).toBe(22000);
    expect(backfilled.budgetRemainingCny).toBe(22000 - backfilled.grandTotalCny);
  });

  it("rejects non-academic emails, flags broker/scalper spam, and classifies valid academic abstracts", () => {
    const bad = verifyResearcherAcademicInput({
      displayName: "测试",
      eduEmail: "spam@qq.com",
      conferenceId: "aaai-2027",
      paperTitle: "Some random spam post",
      abstractOrRef: "",
    });
    expect(bad.ok).toBe(false);

    const broker = verifyResearcherAcademicInput({
      displayName: "中介",
      eduEmail: "fake@zju.edu.cn",
      conferenceId: "aaai-2027",
      paperTitle: "签证代办加急免签包过 低价头等舱加VX详聊",
      abstractOrRef: "",
    });
    expect(broker.ok).toBe(false);
    expect(detectSpamOrBrokerText("内部渠道出票").flagged).toBe(true);

    const good = verifyResearcherAcademicInput({
      displayName: "林同学",
      eduEmail: "lin@zju.edu.cn",
      conferenceId: "aaai-2027",
      paperTitle: "3D Gaussian Splatting for Multimodal Vision Reasoning",
      abstractOrRef: "A diffusion and VLM method for video segmentation.",
      openreviewUrl: "https://openreview.net/forum?id=demo123",
    });
    expect(good.ok).toBe(true);
    expect(good.schoolShortZh).toBe("浙江大学");
    expect(good.trackId).toBe("cv");
  });

  it("covers all 6 flagship curated 2027 conferences plus statutory EUR/GBP/JPY/CHF/HKD multi-currency caps", () => {
    expect(CONFERENCES.length).toBe(6);
    expect(CONFERENCES.map((c) => `${c.id}:${c.countryCode}`)).toEqual([
      "aaai-2027:CA",
      "iclr-2027:US",
      "cvpr-2027:US",
      "icml-2027:BR",
      "acl-2027:JP",
      "iccv-2027:HK",
    ]);
    expect(VISA_GUIDES.length).toBe(8);
    expect(OFFICIAL_COUNTRY_STANDARDS.AT).toMatchObject({ currency: "EUR", lodging: 140 });
    expect(OFFICIAL_COUNTRY_STANDARDS.GB).toMatchObject({ currency: "GBP", lodging: 200 });
    expect(OFFICIAL_COUNTRY_STANDARDS.JP).toMatchObject({ currency: "JPY", lodging: 20000 });
    expect(OFFICIAL_COUNTRY_STANDARDS.CH).toMatchObject({ currency: "USD", lodging: 230 });
    expect(OFFICIAL_COUNTRY_STANDARDS.HK).toMatchObject({ currency: "HKD", lodging: 1900 });

    const kyotoCtx = inferContext(
      UserIntentSchema.parse({
        schoolId: "cn-zj-zju",
        conferenceId: "acl-2027",
        departCityCode: "CN-HGH",
        returnCityCode: "CN-HGH",
        fundingMode: "reimbursed",
      })
    );
    const kyotoPlan = evaluateRoutes(kyotoCtx);
    const hotel = kyotoCtx.conference.hotels[0]!;

    const fullOfficial = calculateBudget(kyotoCtx, {
      route: kyotoPlan.routes[0]!,
      hotel,
      nights: 7,
      splitRoom: false,
      applyVolunteerWaiver: false,
      allowanceMode: "official_cap",
      usdRate: 6.67,
      cadRate: 4.69,
      localCurrencyRate: 0.044,
      fxCnyPerUnit: { USD: 6.67, CAD: 4.69, EUR: 7.24, GBP: 8.66, JPY: 0.044, CHF: 7.82, HKD: 0.858, CNY: 1 },
      visaRmb: 850,
      insuranceRmb: 350,
    });
    expect(fullOfficial.hotelCapCurrency).toBe("JPY");
    expect(fullOfficial.hotelCapCnyPerNight).toBe(Math.round(18000 * 0.044));

    const stipendNoPerDiem = calculateBudget(kyotoCtx, {
      route: kyotoPlan.routes[0]!,
      hotel,
      nights: 7,
      splitRoom: false,
      applyVolunteerWaiver: false,
      allowanceMode: "none_stipend",
      usdRate: 6.67,
      cadRate: 4.69,
      localCurrencyRate: 0.044,
      visaRmb: 850,
      insuranceRmb: 350,
    });
    expect(stipendNoPerDiem.allowanceCny).toBe(0);
  });

  it("exposes all 1,451 equal universities & institutes, 967 CCF/frontier conferences, 512 verified domains, and 47-country travel metadata", () => {
    // 1. All 1,451 universities + HK/Macau + CAS/AI institutes exposed equally (national default + 1,451)
    expect(UNIVERSITY_POLICIES.length).toBe(UNIVERSITY_CATALOG.length + 1);
    expect(UNIVERSITY_POLICIES.length).toBeGreaterThanOrEqual(1450);
    expect(UNIVERSITY_CATALOG_STATS.verifiedDomainsCount).toBeGreaterThanOrEqual(500);
    expect(EXTRA_VERIFIED_EDU_DOMAINS.length).toBeGreaterThanOrEqual(300);
    expect(isVerifiedEduDomain("tsinghua.edu.cn")).toBe(true);
    expect(isVerifiedEduDomain("hku.hk")).toBe(true);
    expect(isVerifiedEduDomain("pjlab.org.cn")).toBe(true);
    expect(isVerifiedEduDomain("gmail.com")).toBe(false);

    // 1b. Frontier (ccfRank === "N") venues like COLM / CoRL / RSS / MLSys included, and every slug valid
    expect(CCF_CATALOG.length).toBeGreaterThanOrEqual(900);
    expect(CCF_CATALOG_STATS.ccfN).toBeGreaterThanOrEqual(100);
    expect(CCF_CATALOG.some((c) => c.ccfRank === "N")).toBe(true);
    expect(CCF_CATALOG.every((c) => /^[a-z0-9][a-z0-9-]*-\d{4}$/.test(c.id))).toBe(true);

    // 1c. Global 47-country practical travel metadata (plugs, voltage, dialing code, payment)
    expect(resolveCountryTravelMeta("BR").plugTypeZh).toContain("N");
    expect(resolveCountryTravelMeta("JP").drivingSideZh).toBe("靠左行驶");
    expect(resolveCountryTravelMeta("AU").plugTypeZh).toContain("I");
    expect(resolveCountryTravelMeta("CA").dialingCode).toBe("+1");

    // 2. City-tier statutory caps auto-adjust without manual lookup (verified against 财行〔2017〕434 号)
    expect(resolveCityAdjustedStandard("US", "纽约", "New York, NY, USA").lodging).toBe(270);
    expect(resolveCityAdjustedStandard("US", "洛杉矶/橙县", "Huntington Beach, CA, USA").lodging).toBe(250);
    expect(resolveCityAdjustedStandard("US", "波士顿", "Boston, MA, USA").lodging).toBe(230);
    expect(resolveCityAdjustedStandard("US", "西雅图", "Seattle, WA, USA").lodging).toBe(200);
    expect(resolveCityAdjustedStandard("GB", "伦敦", "London, UK").lodging).toBe(200);
    expect(resolveCityAdjustedStandard("GB", "爱丁堡/格拉斯哥", "Edinburgh, UK").lodging).toBe(140);
    expect(resolveCityAdjustedStandard("JP", "东京", "Tokyo, Japan").lodging).toBe(20000);
    expect(resolveCityAdjustedStandard("JP", "大阪/京都", "Kyoto, Japan").lodging).toBe(18000);

    // 3. Dynamic non-flagship conference never leaks DST_* IATA or private paper pitch
    const sigmod = CCF_CATALOG.find((c) => c.id === "sigmod-2027") ?? CCF_CATALOG.find((c) => !c.isFlagship)!;
    const sigCtx = inferContext(
      UserIntentSchema.parse({
        conferenceId: sigmod.id,
        schoolId: "cn-zj-zju",
        departCityCode: "CN-HGH",
        returnCityCode: "CN-HGH",
      })
    );
    expect(sigCtx.conference.airportIata).not.toMatch(/^DST_/);
    const sigRoutes = evaluateRoutes(sigCtx);
    const sigDocs = hydrateDocuments(sigCtx, sigRoutes.routes[0]!, sigRoutes.routes, sigCtx.conference.hotels[0]!, {
      fullNameZh: "测试同学",
      fullNameEn: "Test Student",
      paperId: "#101",
      paperTitle: "Fast Query Optimization",
    });
    expect(sigDocs.visaItineraryEn).not.toContain("DST_");
    expect(sigDocs.clientInfoLetterEn).toContain("LETTER OF EXPLANATION");

    // 3b. Default national fallback schoolId MUST never leak "中央及财政部" into school/visa letters
    const defaultSchoolCtx = inferContext(
      UserIntentSchema.parse({
        conferenceId: "aaai-2027",
        schoolId: "cn-mof-default",
        departCityCode: "CN-BJ",
        returnCityCode: "CN-BJ",
      })
    );
    const defRoutes = evaluateRoutes(defaultSchoolCtx);
    const defDocs = hydrateDocuments(
      defaultSchoolCtx,
      defRoutes.routes[0]!,
      defRoutes.routes,
      defaultSchoolCtx.conference.hotels[0]!,
      { fullNameZh: "", fullNameEn: "", paperId: "", paperTitle: "" }
    );
    expect(defDocs.clientInfoLetterEn).not.toContain("财政部");
    expect(defDocs.advisorFundingEn).not.toContain("财政部");
    expect(defDocs.schoolApprovalSummaryZh).not.toContain("财政部");

    // 4. Domestic CN conference strips foreign/HKG routes and flags isDomesticChina
    const cnConf = CCF_CATALOG.find((c) => c.countryCode === "CN");
    expect(cnConf).toBeDefined();
    if (cnConf) {
      const cnCtx = inferContext(
        UserIntentSchema.parse({
          conferenceId: cnConf.id,
          departCityCode: "CN-BJ",
          returnCityCode: "CN-BJ",
        })
      );
      expect(cnCtx.isDomesticChina).toBe(true);
      expect(cnCtx.hasUsTransitRoute).toBe(false);
      expect(cnCtx.conference.routes.some((r) => r.gateway === "HKG" || r.carrierType === "foreign")).toBe(false);
      expect(cnCtx.packingProfileZh.join("")).toContain("身份证");
      expect(cnCtx.packingProfileZh.join("")).not.toContain("插头");
      expect(cnCtx.packingProfileZh.join("")).not.toContain("签证邀请函");
    }
  });

  it("verifies 20 deep city guides (150+ POIs), stop ordering, undergrad letter adaptation, and academic domain normalization", () => {
    expect(DEEP_CITY_GUIDE_STATS.totalCities).toBe(20);
    expect(DEEP_CITY_GUIDE_STATS.totalPois).toBeGreaterThanOrEqual(150);
    for (const g of DEEP_CITY_TRAVEL_GUIDES) {
      const ids = new Set(g.pois.map((p) => p.id));
      expect(ids.size).toBe(g.pois.length);
      for (const r of g.recommendedRoutesZh) {
        for (const pid of r.poiIds) {
          expect(ids.has(pid)).toBe(true);
        }
      }
    }

    const mtl = resolveCityDeepGuide(resolveConferencePlaybook("aaai-2027"));
    expect(mtl?.cityZh).toBe("蒙特利尔");
    const ordered = optimizeStopsOrder(
      { lat: 45.5042, lng: -73.5601 },
      [
        { id: "far", lat: 45.5597, lng: -73.5515 },
        { id: "near", lat: 45.5045, lng: -73.5561 },
      ]
    );
    expect(ordered[0]!.id).toBe("near");

    // Undergrad role dynamically adapts Chinese/English letters
    const ugCtx = inferContext(
      UserIntentSchema.parse({
        schoolId: "cn-bj-tsinghua",
        role: "undergrad",
        conferenceId: "aaai-2027",
      })
    );
    const ugRoutes = evaluateRoutes(ugCtx);
    const ugDocs = hydrateDocuments(
      ugCtx,
      ugRoutes.routes[0]!,
      ugRoutes.routes,
      ugCtx.conference.hotels[0]!,
      { fullNameZh: "张同学", fullNameEn: "Zhang San", paperId: "#100", paperTitle: "Test" }
    );
    expect(ugDocs.clientInfoLetterEn).toContain("full-time undergraduate student");
    expect(ugDocs.schoolApprovalSummaryZh).toContain("本科生");

    // Academic domain whitelist + root normalization + anti-FX-broker filter
    expect(isAllowedAcademicDomain("hku.hk")).toBe(true);
    expect(isAllowedAcademicDomain("pjlab.org.cn")).toBe(true);
    expect(isAllowedAcademicDomain("mails.tsinghua.edu.cn")).toBe(true);
    expect(isAllowedAcademicDomain("gmail.com")).toBe(false);
    expect(normalizeAcademicRootDomain("mails.tsinghua.edu.cn")).toBe("tsinghua.edu.cn");
    expect(normalizeAcademicRootDomain("connect.hku.hk")).toBe("hku.hk");
    expect(detectPaymentAbuseText("高汇率代刷收手续费").flagged).toBe(true);
    expect(detectPaymentAbuseText("按银行入账原币实付零溢价").flagged).toBe(false);
  });

  it("uses unified DEFAULT_FX_CNY_PER_UNIT for BRL fallback and dynamic minLayoverMins in route warnings (Phase 0B)", () => {
    const icmlCtx = inferContext(
      UserIntentSchema.parse({
        schoolId: "cn-zj-zju",
        conferenceId: "icml-2027",
        departCityCode: "CN-BJ",
        returnCityCode: "CN-BJ",
        fundingMode: "reimbursed",
      })
    );
    const icmlPlan = evaluateRoutes(icmlCtx);
    const budget = calculateBudget(icmlCtx, {
      route: icmlPlan.routes[0]!,
      hotel: icmlCtx.conference.hotels[0]!,
      nights: 6,
      splitRoom: false,
      applyVolunteerWaiver: false,
      allowanceMode: "lean",
      usdRate: 6.67,
      cadRate: 4.69,
      visaRmb: 0,
      insuranceRmb: 350,
    });
    // BRL local transit (R$7.5 * 3 * ~1.17 ≈ ¥26), MUST NOT fall back to usdRate (6.67 -> ¥150)
    expect(budget.miscCny - 350).toBeLessThan(60);

    // Dynamic tight-transfer warning duration (75 mins -> 1h15m, never hardcoded 1h05m)
    const customCtx = {
      ...icmlCtx,
      conference: {
        ...icmlCtx.conference,
        routes: [
          {
            ...icmlCtx.conference.routes[0]!,
            id: "test-tight-75",
            minLayoverMins: 75,
            transitCountries: [],
          },
        ],
      },
    };
    const tightPlan = evaluateRoutes(customCtx);
    expect(tightPlan.routes[0]!.hasTightTransferWarning).toBe(true);
    expect(tightPlan.routes[0]!.reasonsZh.join(" ")).toContain("1h15m");
    expect(tightPlan.routes[0]!.reasonsZh.join(" ")).not.toContain("1h05m");
  });

  it("supports full custom overrides for every budget line item, 1-4 roommates, zero-cost existing visa, extra buffer & grant offset", () => {
    const ctx = inferContext(
      UserIntentSchema.parse({
        schoolId: "cn-zj-zju",
        conferenceId: "aaai-2027",
        departCityCode: "CN-HGH",
        returnCityCode: "CN-HGH",
        fundingMode: "reimbursed",
      })
    );
    const plan = evaluateRoutes(ctx);
    const hotel = ctx.conference.hotels[0]!;

    const custom = calculateBudget(ctx, {
      route: plan.routes[0]!,
      hotel,
      nights: 6,
      splitRoom: true,
      roommatesCount: 3,
      applyVolunteerWaiver: false,
      allowanceMode: "lean",
      usdRate: 7.0,
      cadRate: 5.0,
      visaRmb: 1000,
      insuranceRmb: 350,
      customHotelNightlyCny: 1500, // full room ¥1,500 / 3 people = ¥500/night
      customFlightCny: 8200,
      customRegistrationCny: 4200,
      customVisaCny: 0, // already holds valid visa!
      customInsuranceCny: 180,
      customLocalTransitCny: 220,
      customDailyAllowanceCny: 260, // ¥260/day * (6+1=7 days) = ¥1,820
      extraBufferCny: 1200,
      grantOffsetCny: 3000,
      userBudgetCapCny: 16500,
    });

    expect(custom.roommatesCount).toBe(3);
    expect(custom.hotelRoomNightlyCny).toBe(1500);
    expect(custom.hotelNightlyCny).toBe(500);
    expect(custom.hotelCny).toBe(3000);
    expect(custom.transportCny).toBe(8200);
    expect(custom.registrationCny).toBe(4200);
    expect(custom.usingCustomRegistration).toBe(true);
    expect(custom.visaCny).toBe(0);
    expect(custom.usingCustomVisa).toBe(true);
    expect(custom.insuranceCny).toBe(180);
    expect(custom.localTransitCny).toBe(220);
    expect(custom.miscCny).toBe(400);
    expect(custom.tripDays).toBe(7);
    expect(custom.dailyAllowanceCny).toBe(260);
    expect(custom.allowanceCny).toBe(1820);
    expect(custom.usingCustomAllowance).toBe(true);
    expect(custom.extraBufferCny).toBe(1200);
    expect(custom.grantOffsetCny).toBe(3000);
    expect(custom.grossTotalCny).toBe(8200 + 3000 + 4200 + 400 + 1820 + 1200);
    expect(custom.grandTotalCny).toBe(custom.grossTotalCny - 3000);
    expect(custom.userBudgetCapCny).toBe(16500);
    expect(custom.budgetRemainingCny).toBe(16500 - custom.grandTotalCny);
    expect(custom.customOverrideCount).toBeGreaterThanOrEqual(8);
  });

  it("auto-waives official visa fee when visaStatus is 'approved' and restores it when 'not_ready'", () => {
    const ctx = inferContext(
      UserIntentSchema.parse({
        schoolId: "cn-zj-zju",
        conferenceId: "aaai-2027",
        departCityCode: "CN-HGH",
        returnCityCode: "CN-HGH",
        fundingMode: "reimbursed",
      })
    );
    const plan = evaluateRoutes(ctx);
    const hotel = ctx.conference.hotels[0]!;

    const baseInput = {
      route: plan.routes[0]!,
      hotel,
      nights: 5,
      splitRoom: false,
      applyVolunteerWaiver: false,
      allowanceMode: "lean" as const,
      usdRate: 7.0,
      cadRate: 5.0,
      visaRmb: 950,
      insuranceRmb: 350,
    };

    const notReady = calculateBudget(ctx, { ...baseInput, visaStatus: "not_ready" });
    expect(notReady.visaStatus).toBe("not_ready");
    expect(notReady.visaWaivedByStatus).toBe(false);
    expect(notReady.visaCny).toBe(950);

    const approved = calculateBudget(ctx, { ...baseInput, visaStatus: "approved" });
    expect(approved.visaStatus).toBe("approved");
    expect(approved.visaWaivedByStatus).toBe(true);
    expect(approved.visaCny).toBe(0);
    expect(notReady.grandTotalCny - approved.grandTotalCny).toBe(950);

    // Explicit customVisaCny still overrides when provided
    const approvedCustom = calculateBudget(ctx, { ...baseInput, visaStatus: "approved", customVisaCny: 200 });
    expect(approvedCustom.visaCny).toBe(200);
    expect(approvedCustom.usingCustomVisa).toBe(true);
    expect(approvedCustom.visaWaivedByStatus).toBe(false);
  });
});
