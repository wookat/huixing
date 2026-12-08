import { describe, expect, it } from "vitest";
import { app } from "./app";
import { crossCheckAcademicUrl } from "./lib/openreview";
import { isSameAcademicSchool } from "./services/mates.service";

describe("@anchorpass/server Hono API contract", () => {
  it("returns 200 on GET /api/health with security headers", async () => {
    const res = await app.request("/api/health");
    expect(res.status).toBe(200);
    expect(res.headers.get("x-content-type-options")).toBe("nosniff");
    const json = (await res.json()) as { ok: boolean; app: string };
    expect(json.ok).toBe(true);
    expect(json.app).toBe("huixing");
  });

  it("returns live or fallback FX rates including BRL and AUD on GET /api/fx", async () => {
    const res = await app.request("/api/fx");
    expect(res.status).toBe(200);
    const json = (await res.json()) as {
      ok: boolean;
      fx: {
        sourceLabelZh: string;
        cnyPerUnit: { USD: number; CAD: number; EUR: number; BRL?: number; AUD?: number };
      };
    };
    expect(json.ok).toBe(true);
    expect(json.fx.sourceLabelZh.length).toBeGreaterThan(2);
    expect(json.fx.cnyPerUnit.USD).toBeGreaterThan(4);
    expect(json.fx.cnyPerUnit.CAD).toBeGreaterThan(3);
    expect(json.fx.cnyPerUnit.BRL).toBeGreaterThan(0.5);
    expect(json.fx.cnyPerUnit.AUD).toBeGreaterThan(2);
  });

  it("returns live official Canada IRCC, Brazil visa-free, 2026 NZD 441 NZ, and UK eVisa data on GET /api/visa-live", async () => {
    const [caRes, brRes, nzRes, gbRes] = await Promise.all([
      app.request("/api/visa-live?countryCode=CA"),
      app.request("/api/visa-live?countryCode=BR"),
      app.request("/api/visa-live?countryCode=NZ"),
      app.request("/api/visa-live?countryCode=GB"),
    ]);
    expect(caRes.status).toBe(200);
    expect(brRes.status).toBe(200);
    expect(nzRes.status).toBe(200);
    expect(gbRes.status).toBe(200);
    const caJson = (await caRes.json()) as {
      ok: boolean;
      visa: { countryCode: string; officialFeeLocal: string; processingLabelZh: string };
    };
    const brJson = (await brRes.json()) as {
      ok: boolean;
      visa: { countryCode: string; isVisaFreeOrDomestic: boolean; officialFeeCnyEst: number };
    };
    const nzJson = (await nzRes.json()) as {
      ok: boolean;
      visa: { countryCode: string; officialFeeLocal: string };
    };
    const gbJson = (await gbRes.json()) as {
      ok: boolean;
      visa: { countryCode: string; officialFeeLocal: string; policyNoteZh: string };
    };
    expect(caJson.ok).toBe(true);
    expect(caJson.visa.countryCode).toBe("CA");
    expect(caJson.visa.officialFeeLocal).toContain("185");
    expect(brJson.ok).toBe(true);
    expect(brJson.visa.isVisaFreeOrDomestic).toBe(true);
    expect(brJson.visa.officialFeeCnyEst).toBe(0);
    expect(nzJson.ok).toBe(true);
    expect(nzJson.visa.officialFeeLocal).toContain("441");
    expect(gbJson.ok).toBe(true);
    expect(gbJson.visa.officialFeeLocal).toContain("135");
    expect(gbJson.visa.policyNoteZh).toContain("eVisa");
  }, 15_000);

  it("returns operational telemetry, dataset stats, and live API health on GET /api/system/status", async () => {
    const res = await app.request("/api/system/status");
    expect(res.status).toBe(200);
    const json = (await res.json()) as {
      ok: boolean;
      status: {
        catalog: {
          conferencesTotal: number;
          universitiesTotal: number;
          verifiedEduDomains: number;
          ccfA: number;
          frontierN: number;
        };
        liveApis: Array<{ id: string; status: string }>;
        cache: { l1Entries: number; l2Entries: number };
      };
    };
    expect(json.ok).toBe(true);
    expect(json.status.catalog.conferencesTotal).toBeGreaterThanOrEqual(900);
    expect(json.status.catalog.universitiesTotal).toBeGreaterThanOrEqual(1450);
    expect(json.status.catalog.verifiedEduDomains).toBeGreaterThanOrEqual(500);
    expect(json.status.catalog.frontierN).toBeGreaterThanOrEqual(100);
    expect(json.status.liveApis.length).toBeGreaterThanOrEqual(7);
  }, 15_000);

  it("returns live destination weather, Beijing time offset, travelMeta, holiday conflicts and POIs on GET /api/destination-intel", async () => {
    const res = await app.request("/api/destination-intel?conferenceId=aaai-2027");
    expect(res.status).toBe(200);
    const json = (await res.json()) as {
      ok: boolean;
      intel: {
        conferenceId: string;
        cityZh: string;
        weatherNow: { beijingOffsetLabelZh: string; localTimeLabel: string } | null;
        travelMeta: { plugTypeZh: string; dialingCode: string };
        holidayConflicts: Array<{ scope: string; localName: string }>;
        activeSources: string[];
      };
    };
    expect(json.ok).toBe(true);
    expect(json.intel.conferenceId).toBe("aaai-2027");
    expect(json.intel.cityZh).toBe("蒙特利尔");
    expect(json.intel.travelMeta.plugTypeZh.length).toBeGreaterThan(3);
    expect(json.intel.travelMeta.dialingCode).toBe("+1");
    if (json.intel.weatherNow) {
      expect(json.intel.weatherNow.beijingOffsetLabelZh).toContain("北京");
    }
    expect(Array.isArray(json.intel.holidayConflicts)).toBe(true);
    expect(Array.isArray(json.intel.activeSources)).toBe(true);
  }, 15_000);

  it("returns real 2027 San Francisco ICLR hotels on GET /api/live-quotes?conferenceId=iclr-2027", async () => {
    const res = await app.request("/api/live-quotes?conferenceId=iclr-2027&departCityCode=CN-BJ");
    expect(res.status).toBe(200);
    const json = (await res.json()) as {
      ok: boolean;
      quotes: {
        conferenceId: string;
        dataSources: string[];
        hotels: Array<{ name: string; bookingFreeCancelUrl: string }>;
      };
    };
    expect(json.ok).toBe(true);
    expect(json.quotes.conferenceId).toBe("iclr-2027");
    expect(json.quotes.dataSources.length).toBeGreaterThan(0);
    expect(json.quotes.hotels.some((h) => /San Francisco/i.test(h.name))).toBe(true);
  });

  it("cross-checks real DOI via Crossref/OpenAlex API", async () => {
    const res = await crossCheckAcademicUrl("https://doi.org/10.1609/aaai.v38i1.27750");
    expect(["crossref_api", "openalex_api", "none"]).toContain(res.source);
    if (res.verifiedViaApi) {
      expect(res.matchedTitle?.length).toBeGreaterThan(5);
    }
  }, 10_000);

  it("returns parameterized free-cancel hotel & flight deep links on GET /api/live-quotes", async () => {
    const res = await app.request("/api/live-quotes?conferenceId=aaai-2027&departCityCode=CN-SH");
    expect(res.status).toBe(200);
    const json = (await res.json()) as {
      ok: boolean;
      quotes: {
        conferenceId: string;
        hotels: Array<{ bookingFreeCancelUrl: string; ctripHotelUrl: string; nightlyCnyRef: number }>;
        flights: Array<{ googleFlightsUrl: string; ctripFlightUrl: string }>;
      };
    };
    expect(json.ok).toBe(true);
    expect(json.quotes.conferenceId).toBe("aaai-2027");
    expect(json.quotes.hotels.length).toBeGreaterThan(0);
    expect(json.quotes.hotels[0]!.bookingFreeCancelUrl).toContain("nflt=fc%3D2");
    expect(json.quotes.hotels[0]!.ctripHotelUrl).toContain("freeCancel=1");
    expect(json.quotes.flights.length).toBeGreaterThan(0);
    expect(json.quotes.flights[0]!.googleFlightsUrl).toContain("google.com/travel/flights");
  });

  it("validates edu email on POST /api/auth/edu/send-code with unified 422 envelope", async () => {
    const res = await app.request("/api/auth/edu/send-code", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: "random@gmail.com" }),
    });
    expect(res.status).toBe(422);
    const json = (await res.json()) as { ok: boolean; error: { code: string; message: string } };
    expect(json.ok).toBe(false);
    expect(json.error.code).toBe("INVALID_EDU_EMAIL");
  });

  it("blocks spam messages on POST /api/mates/:id/request with 422 envelope", async () => {
    const res = await app.request("/api/mates/demo-1-aaai-2027/request", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ message: "加微信专业签证代办包过" }),
    });
    expect(res.status).toBe(422);
    const json = (await res.json()) as { ok: boolean; error: { code: string } };
    expect(json.ok).toBe(false);
    expect(json.error.code).toBe("SPAM_BLOCKED");
  });

  it("handles demo mate request cleanly", async () => {
    const res = await app.request("/api/mates/demo-1-aaai-2027/request", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ message: "你好，同去蒙特利尔，可以拼双床房吗" }),
    });
    expect(res.status).toBe(200);
    const json = (await res.json()) as { ok: boolean; demo: boolean };
    expect(json.ok).toBe(true);
    expect(json.demo).toBe(true);
  });

  it("computes conference route plan on POST /api/conferences/aaai-2027/plan", async () => {
    const res = await app.request("/api/conferences/aaai-2027/plan", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        schoolId: "cn-mof-default",
        role: "master",
        fundingMode: "reimbursed",
        visasHeld: [],
        departCityCode: "CN-BJ",
        returnCityCode: "CN-BJ",
        priority: "compliant",
      }),
    });
    expect(res.status).toBe(200);
    const json = (await res.json()) as {
      ok: boolean;
      data: { conferenceId: string; plan: { routes: unknown[] } };
    };
    expect(json.ok).toBe(true);
    expect(json.data.conferenceId).toBe("aaai-2027");
    expect(json.data.plan.routes.length).toBeGreaterThan(0);
  });

  it("sanitizes share card payloads on POST /api/share", async () => {
    const res = await app.request("/api/share", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        conferenceId: "aaai-2027",
        travelerName: "王同学",
        hotelName: "Hotel Le Dauphin",
      }),
    });
    expect(res.status).toBe(200);
    const json = (await res.json()) as { ok: boolean; token: string; url: string };
    expect(json.ok).toBe(true);
    expect(json.token).toMatch(/^ap_/);
    expect(json.url).toContain("/share/ap_");
  });

  it("returns structured 404 on unknown API routes", async () => {
    const res = await app.request("/api/non-existent-endpoint");
    expect(res.status).toBe(404);
    const json = (await res.json()) as { ok: boolean; error: { code: string } };
    expect(json.ok).toBe(false);
    expect(json.error.code).toBe("NOT_FOUND");
  });

  it("computes real OSRM street route (or fallback) on POST /api/destination-intel/route", async () => {
    const res = await app.request("/api/destination-intel/route", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        mode: "foot",
        points: [
          { lat: 45.5042, lng: -73.5601 },
          { lat: 45.5045, lng: -73.5561 },
        ],
      }),
    });
    expect(res.status).toBe(200);
    const json = (await res.json()) as {
      ok: boolean;
      route: {
        mode: string;
        totalDistanceKm: number;
        totalDurationMins: number;
        geometry: Array<[number, number]>;
      };
    };
    expect(json.ok).toBe(true);
    expect(json.route.mode).toBe("foot");
    expect(json.route.totalDistanceKm).toBeGreaterThan(0);
    expect(json.route.totalDurationMins).toBeGreaterThan(0);
    expect(json.route.geometry.length).toBeGreaterThanOrEqual(2);
  }, 15_000);

  it("enforces strict .edu OTP gate on POST /api/mates, POST /api/mates/:realId/request, and POST /api/verify/paper", async () => {
    const pubRes = await app.request("/api/mates", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        conferenceId: "aaai-2027",
        postType: "poster_help",
        helpDirection: "seeking",
        noteZh: "求助签证未出代贴 A0 竖版海报",
        contactWechat: "wx_test_001",
      }),
    });
    expect(pubRes.status).toBe(401);
    const pubJson = (await pubRes.json()) as { ok: boolean; error: { code: string } };
    expect(pubJson.ok).toBe(false);
    expect(pubJson.error.code).toBe("EDU_AUTH_REQUIRED");

    const reqRes = await app.request("/api/mates/mate_real_unauth_check/request", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ message: "你好，我可以帮你代贴海报" }),
    });
    expect(reqRes.status).toBe(401);
    const reqJson = (await reqRes.json()) as { ok: boolean; error: { code: string } };
    expect(reqJson.ok).toBe(false);
    expect(reqJson.error.code).toBe("EDU_AUTH_REQUIRED");

    const verRes = await app.request("/api/verify/paper", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        displayName: "测试同学",
        eduEmail: "fake@tsinghua.edu.cn",
        conferenceId: "aaai-2027",
        paperTitle: "Test Multimodal Reasoning Verification",
        publishPost: true,
      }),
    });
    expect(verRes.status).toBe(401);
    const verJson = (await verRes.json()) as { ok: boolean; error: { code: string } };
    expect(verJson.ok).toBe(false);
    expect(verJson.error.code).toBe("EDU_AUTH_REQUIRED");
  });

  it("strictly isolates same-school matching for payment_help alumni", () => {
    expect(
      isSameAcademicSchool(
        { eduVerified: false, schoolId: "cn-bj-tsinghua", eduDomain: "tsinghua.edu.cn" },
        { schoolId: "cn-bj-tsinghua", eduDomain: "tsinghua.edu.cn" }
      )
    ).toBe(false);
    expect(
      isSameAcademicSchool(
        { eduVerified: true, schoolId: "cn-bj-tsinghua", eduDomain: "mails.tsinghua.edu.cn" },
        { schoolId: "cn-bj-tsinghua", eduDomain: "tsinghua.edu.cn" }
      )
    ).toBe(true);
    expect(
      isSameAcademicSchool(
        { eduVerified: true, schoolId: "cn-bj-pku", eduDomain: "pku.edu.cn" },
        { schoolId: "cn-bj-tsinghua", eduDomain: "tsinghua.edu.cn" }
      )
    ).toBe(false);
    // Default fallback schoolId must NEVER falsely match two distinct uncataloged universities!
    expect(
      isSameAcademicSchool(
        { eduVerified: true, schoolId: "cn-mof-default", eduDomain: "mit.edu" },
        { schoolId: "cn-mof-default", eduDomain: "stanford.edu" }
      )
    ).toBe(false);
    expect(
      isSameAcademicSchool(
        { eduVerified: true, schoolId: "cn-mof-default", eduDomain: "cs.mit.edu" },
        { schoolId: "cn-mof-default", eduDomain: "mit.edu" }
      )
    ).toBe(true);
  });

  it("validates 45+ country multi-currency policy submissions (DE EUR 170, JP JPY 18000, rejects JP 50)", async () => {
    const deRes = await app.request("/api/policies/submissions", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        universityName: "慕尼黑交流测试高校",
        provinceZh: "北京",
        countryCode: "DE",
        lodgingUsd: 170,
        foodUsd: 60,
        incidentalUsd: 38,
      }),
    });
    expect(deRes.status).toBe(200);

    const jpRes = await app.request("/api/policies/submissions", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        universityName: "京都交流测试高校",
        provinceZh: "浙江",
        countryCode: "JP",
        lodgingUsd: 18000,
        foodUsd: 10000,
        incidentalUsd: 5000,
      }),
    });
    expect(jpRes.status).toBe(200);

    const badJpRes = await app.request("/api/policies/submissions", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        universityName: "无效标准测试高校",
        countryCode: "JP",
        lodgingUsd: 50,
      }),
    });
    expect(badJpRes.status).toBe(422);
  });

  it("returns $30.75 EVUS for US, 入台证 for TW, 澳门 for MO, and Schengen rules for RO on GET /api/visa-live", async () => {
    const [usRes, twRes, moRes, roRes] = await Promise.all([
      app.request("/api/visa-live?countryCode=US"),
      app.request("/api/visa-live?countryCode=TW"),
      app.request("/api/visa-live?countryCode=MO"),
      app.request("/api/visa-live?countryCode=RO"),
    ]);
    expect(usRes.status).toBe(200);
    expect(twRes.status).toBe(200);
    expect(moRes.status).toBe(200);
    expect(roRes.status).toBe(200);

    const usJson = (await usRes.json()) as { visa: { officialFeeLocal: string; policyNoteZh: string } };
    const twJson = (await twRes.json()) as { visa: { policyNoteZh: string; sourceLabelZh: string } };
    const moJson = (await moRes.json()) as { visa: { policyNoteZh: string; sourceLabelZh: string } };
    const roJson = (await roRes.json()) as { visa: { sourceLabelZh: string; officialFeeLocal: string } };

    expect(`${usJson.visa.officialFeeLocal} ${usJson.visa.policyNoteZh}`).toContain("30.75");
    expect(`${twJson.visa.sourceLabelZh} ${twJson.visa.policyNoteZh}`).toContain("入台证");
    expect(`${moJson.visa.sourceLabelZh} ${moJson.visa.policyNoteZh}`).toContain("澳门");
    expect(roJson.visa.sourceLabelZh).toContain("申根");
    expect(roJson.visa.officialFeeLocal).toContain("€90");
  }, 15_000);

  it("exposes GET /api/conferences and GET /api/conferences/:id with live overrides support", async () => {
    const listRes = await app.request("/api/conferences?limit=5");
    expect(listRes.status).toBe(200);
    const listJson = (await listRes.json()) as { ok: boolean; items: Array<{ id: string }> };
    expect(listJson.ok).toBe(true);
    expect(listJson.items.length).toBe(5);

    const detailRes = await app.request("/api/conferences/aaai-2027");
    expect(detailRes.status).toBe(200);
    const detailJson = (await detailRes.json()) as { ok: boolean; conference: { id: string } };
    expect(detailJson.ok).toBe(true);
    expect(detailJson.conference.id).toBe("aaai-2027");
  });

  it("exports all 5 V4 Drizzle tables and enforces pure academic .edu OTP auth only (zero Zalize SSO)", async () => {
    const dbMod = (await import("@anchorpass/db")) as Record<string, unknown>;
    expect(dbMod.squadMembers).toBeDefined();
    expect(dbMod.squadMessages).toBeDefined();
    expect(dbMod.squadMessageReports).toBeDefined();
    expect(dbMod.userMatchProfiles).toBeDefined();
    expect(dbMod.conferenceWorkflows).toBeDefined();

    // Fake Zalize session cookie MUST NOT authenticate or trigger Zalize SSO
    const meWithZalizeCookie = await app.request("/api/auth/me", {
      headers: { cookie: "better-auth.session_token=fake-zalize-token" },
    });
    expect(meWithZalizeCookie.status).toBe(200);
    const meJson = (await meWithZalizeCookie.json()) as Record<string, unknown>;
    expect(meJson.authenticated).toBe(false);
    expect(meJson.eduVerified).toBe(false);
    expect("zalizeUser" in meJson).toBe(false);
    expect("accountOrigin" in meJson).toBe(false);

    // Protected archive & mate-publish endpoints strictly return 401 EDU_AUTH_REQUIRED without .edu session
    const unauthTripPut = await app.request("/api/trip", {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ nights: 5 }),
    });
    expect(unauthTripPut.status).toBe(401);
    expect(((await unauthTripPut.json()) as { error?: { code?: string } }).error?.code).toBe("EDU_AUTH_REQUIRED");

    const unauthWfPut = await app.request("/api/workflows/aaai-2027", {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ intent: { nights: 5 } }),
    });
    expect(unauthWfPut.status).toBe(401);
    expect(((await unauthWfPut.json()) as { error?: { code?: string } }).error?.code).toBe("EDU_AUTH_REQUIRED");

    // Health endpoint reports edu_otp_only and zero accountOrigin
    const healthRes = await app.request("/api/health");
    const healthJson = (await healthRes.json()) as Record<string, unknown>;
    expect(healthJson.authMode).toBe("edu_otp_only");
    expect("accountOrigin" in healthJson).toBe(false);
  });

  it("enforces auth, broker guard, customPerks<=3, verified-email-only radar & signed unsubscribe on /api/profile", async () => {
    const unauthGet = await app.request("/api/profile/match");
    expect(unauthGet.status).toBe(401);

    const { signPayloadToken } = await import("./lib/crypto");
    const eduToken = signPayloadToken({
      userId: "usr_test_profile_01",
      emailHash: "hash_prof_01",
      domain: "zju.edu.cn",
      schoolId: "cn-zj-zju",
      schoolShortZh: "浙江大学",
      exp: Date.now() + 60_000,
    });
    const eduCookie = `anchorpass_edu_session=${eduToken}`;

    const brokerRes = await app.request("/api/profile/match", {
      method: "PUT",
      headers: { "content-type": "application/json", cookie: eduCookie },
      body: JSON.stringify({
        gender: "F",
        socialVibe: "introvert",
        perks: ["has_camera"],
        customPerks: ["专业代办签证"],
      }),
    });
    expect(brokerRes.status).toBe(422);

    const tooManyRes = await app.request("/api/profile/match", {
      method: "PUT",
      headers: { "content-type": "application/json", cookie: eduCookie },
      body: JSON.stringify({
        gender: "F",
        socialVibe: "introvert",
        customPerks: ["懂美食", "会咖啡拉花", "熟地铁", "第四个超限"],
      }),
    });
    expect(tooManyRes.status).toBe(422);

    const okPut = await app.request("/api/profile/match", {
      method: "PUT",
      headers: { "content-type": "application/json", cookie: eduCookie },
      body: JSON.stringify({
        gender: "F",
        socialVibe: "introvert",
        perks: ["has_camera", "local_language"],
        customPerks: ["熟京都咖啡馆"],
        radarEnabled: true,
        notifyEmail: "unverified@example.com",
      }),
    });
    expect(okPut.status).toBe(200);
    const okJson = (await okPut.json()) as {
      ok: boolean;
      profile: { notifyEmailVerified: boolean; radarDispatchReady: boolean };
    };
    expect(okJson.ok).toBe(true);
    expect(okJson.profile.notifyEmailVerified).toBe(false);
    expect(okJson.profile.radarDispatchReady).toBe(false);

    // Invalid unsubscribe token returns 400
    const badUnsub = await app.request("/api/profile/radar/unsubscribe?token=tampered.sig");
    expect(badUnsub.status).toBe(400);

    // Valid signed unsubscribe token returns 200 HTML confirmation
    const validUnsubToken = signPayloadToken({
      kind: "radar_unsub",
      userId: "usr_test_profile_01",
      exp: Date.now() + 60_000,
    });
    const goodUnsub = await app.request(
      `/api/profile/radar/unsubscribe?token=${encodeURIComponent(validUnsubToken)}`
    );
    expect(goodUnsub.status).toBe(200);
    const html = await goodUnsub.text();
    expect(html).toContain("退订");
  });

  it("validates Squads 2.0 optional WeChat, rejects cash_swap & bad quotas, serializes last-slot gender race (Review Focus #1) & transfers leader on leave", async () => {
    const { signPayloadToken } = await import("./lib/crypto");
    const eduToken = signPayloadToken({
      userId: "usr_test_squad_01",
      emailHash: "hash_sq_01",
      domain: "tsinghua.edu.cn",
      schoolId: "cn-bj-tsinghua",
      schoolShortZh: "清华大学",
      exp: Date.now() + 60_000,
    });
    const eduCookie = `anchorpass_edu_session=${eduToken}`;

    // 1. Rejects cash_swap cleanly with 422/400
    const cashSwapRes = await app.request("/api/mates", {
      method: "POST",
      headers: { "content-type": "application/json", cookie: eduCookie },
      body: JSON.stringify({
        conferenceId: "aaai-2027",
        postType: "cash_swap",
        noteZh: "想在蒙特利尔现场互换加币现金",
      }),
    });
    expect([400, 422]).toContain(cashSwapRes.status);

    // 2. Rejects mismatched gender quota sum with 422 (even without contactWechat)
    const badQuotaRes = await app.request("/api/mates", {
      method: "POST",
      headers: { "content-type": "application/json", cookie: eduCookie },
      body: JSON.stringify({
        conferenceId: "aaai-2027",
        postType: "squad",
        squadTags: ["roommate", "sightseeing"],
        maxMembers: 4,
        maleQuota: 1,
        femaleQuota: 1,
        anyQuota: 1,
        noteZh: "蒙特利尔拼房兼周末市区逛展小队",
      }),
    });
    expect(badQuotaRes.status).toBe(422);

    // 3. payment_help without riskAck rejected with 422
    const badPayRes = await app.request("/api/mates", {
      method: "POST",
      headers: { "content-type": "application/json", cookie: eduCookie },
      body: JSON.stringify({
        conferenceId: "aaai-2027",
        postType: "payment_help",
        helpDirection: "seeking",
        schoolScope: "all",
        noteZh: "求助跨校学者按原币代付 AAAI 官方注册费，可走闲鱼担保",
        riskAck: false,
      }),
    });
    expect(badPayRes.status).toBe(422);

    // 3b. Offering payment_help without accepted-paper & attending confirmation rejected with 422 ACCEPTED_ATTENDEE_REQUIRED
    const unverifiedOfferRes = await app.request("/api/mates", {
      method: "POST",
      headers: { "content-type": "application/json", cookie: eduCookie },
      body: JSON.stringify({
        conferenceId: "aaai-2027",
        postType: "payment_help",
        helpDirection: "offering",
        schoolScope: "all",
        noteZh: "可以帮跨校同学代付 AAAI 官方注册费，走闲鱼担保私下结算",
        riskAck: true,
        attendingConfirmed: false,
      }),
    });
    expect(unverifiedOfferRes.status).toBe(422);
    const unverifiedOfferJson = (await unverifiedOfferRes.json()) as { error?: { code?: string } };
    expect(unverifiedOfferJson.error?.code).toBe("ACCEPTED_ATTENDEE_REQUIRED");

    // 3c. Direct pure gate check for payment_help offering acceptance verification
    const { validatePaymentOfferAcceptanceInput } = await import("./services/mates.service");
    expect(
      validatePaymentOfferAcceptanceInput({
        hasExistingConfVerification: false,
        attendingConfirmed: true,
        paperTitle: "",
        paperId: "",
        openreviewUrl: "",
      }).ok
    ).toBe(false);
    expect(
      validatePaymentOfferAcceptanceInput({
        hasExistingConfVerification: false,
        attendingConfirmed: true,
        paperTitle: "Anchor Then Repair: Test-Time Adaptation for Multimodal Reasoning",
        paperId: "AAAI-27 #3032",
        openreviewUrl: "",
      })
    ).toEqual({ ok: true, needsInlinePersist: true });
    expect(
      validatePaymentOfferAcceptanceInput({
        hasExistingConfVerification: true,
        attendingConfirmed: true,
        paperTitle: "",
        paperId: "",
        openreviewUrl: "",
      })
    ).toEqual({ ok: true, needsInlinePersist: false });
    expect(
      validatePaymentOfferAcceptanceInput({
        hasExistingConfVerification: true,
        attendingConfirmed: false,
        paperTitle: "",
        paperId: "",
        openreviewUrl: "",
      }).ok
    ).toBe(false);

    // 4. Unauthenticated /api/squads/mine returns 401
    const unauthMine = await app.request("/api/squads/mine");
    expect(unauthMine.status).toBe(401);

    // 5. Review Focus #1: Serialized FOR-UPDATE concurrency test on the final femaleQuota slot
    const squadsMod = (await import("./services/squads.service")) as Record<string, unknown>;
    const claimSlot = squadsMod.executeSerializedSlotClaim as
      | ((input: {
          acquireLock: () => Promise<() => void>;
          readState: () => {
            status: string;
            maxMembers: number;
            maleQuota: number;
            femaleQuota: number;
            anyQuota: number;
            occupied: { M: number; F: number; any: number };
          };
          commitJoin: (allocatedSlot: "M" | "F" | "any", nextStatus: string) => Promise<void>;
          applicantGender: "M" | "F" | "U";
        }) => Promise<{ ok: true; allocatedSlot: "M" | "F" | "any"; nextStatus: string }>)
      | undefined;
    expect(typeof claimSlot).toBe("function");

    // In-memory mutex simulating PostgreSQL SELECT ... FOR UPDATE row lock
    let lockChain = Promise.resolve();
    const acquireLock = async () => {
      let release!: () => void;
      const prev = lockChain;
      lockChain = prev.then(() => new Promise<void>((r) => { release = r; }));
      await prev;
      return release;
    };
    const rowState = {
      status: "open",
      maxMembers: 2,
      maleQuota: 1,
      femaleQuota: 1,
      anyQuota: 0,
      occupied: { M: 1, F: 0, any: 0 },
    };

    const [rA, rB] = await Promise.allSettled([
      claimSlot!({
        acquireLock,
        readState: () => ({ ...rowState, occupied: { ...rowState.occupied } }),
        commitJoin: async (slot, nextStatus) => {
          await new Promise((r) => setTimeout(r, 15));
          rowState.occupied[slot]++;
          rowState.status = nextStatus;
        },
        applicantGender: "F",
      }),
      claimSlot!({
        acquireLock,
        readState: () => ({ ...rowState, occupied: { ...rowState.occupied } }),
        commitJoin: async (slot, nextStatus) => {
          await new Promise((r) => setTimeout(r, 5));
          rowState.occupied[slot]++;
          rowState.status = nextStatus;
        },
        applicantGender: "F",
      }),
    ]);

    const fulfilled = [rA, rB].filter((x) => x.status === "fulfilled");
    const rejected = [rA, rB].filter((x) => x.status === "rejected");
    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);
    expect(rowState.occupied.F).toBe(1);
    expect(rowState.status).toBe("full");
    expect((rejected[0] as PromiseRejectedResult).reason?.code).toBe("QUOTA_FULL");

    // 6. Leader leave transfer planner
    const planLeave = squadsMod.planLeaderLeaveTransition as
      | ((
          activeMembers: Array<{ userId: string; role: string; joinedAt: Date }>,
          leavingUserId: string,
          transferToUserId?: string
        ) => { action: "close_squad" | "transfer_leader" | "member_leave"; nextLeaderUserId: string | null })
      | undefined;
    expect(typeof planLeave).toBe("function");

    const t1 = planLeave!(
      [
        { userId: "u1", role: "leader", joinedAt: new Date("2026-12-01T00:00:00Z") },
        { userId: "u2", role: "member", joinedAt: new Date("2026-12-02T00:00:00Z") },
        { userId: "u3", role: "member", joinedAt: new Date("2026-12-03T00:00:00Z") },
      ],
      "u1"
    );
    expect(t1).toEqual({ action: "transfer_leader", nextLeaderUserId: "u2" });

    const t2 = planLeave!(
      [{ userId: "u1", role: "leader", joinedAt: new Date("2026-12-01T00:00:00Z") }],
      "u1"
    );
    expect(t2).toEqual({ action: "close_squad", nextLeaderUserId: null });
  });

  it("enforces SSE chat auth, blocks XSS/image/broker cards (Review Focus #5), revokes departed contact_share (Review Focus #2) & enforces closed read-only", async () => {
    // 1. Unauthenticated access to messages / stream returns 401
    const unauthMsgs = await app.request("/api/squads/mate_test_room/messages");
    expect(unauthMsgs.status).toBe(401);
    const unauthStream = await app.request("/api/squads/mate_test_room/stream");
    expect(unauthStream.status).toBe(401);

    const chatMod = (await import("./services/squad-chat.service")) as Record<string, unknown>;
    const validateSend = chatMod.validateSendSquadMessageInput as
      | ((raw: unknown) => unknown)
      | undefined;
    const serializeMsg = chatMod.serializeChatMessage as
      | ((
          raw: {
            id: number;
            postId: string;
            senderId: string | null;
            senderName: string;
            senderSchool: string;
            messageType: string;
            bodyText: string;
            cardJson: Record<string, unknown> | null;
            isDeleted: boolean;
            createdAt: Date;
          },
          ctx: { viewerId: string; activeMemberIds: Set<string> }
        ) => { card: Record<string, unknown> | null; isDeleted: boolean; bodyText: string })
      | undefined;
    const assertWritable = chatMod.assertRoomWritableStatus as ((status: string) => void) | undefined;

    expect(typeof validateSend).toBe("function");
    expect(typeof serializeMsg).toBe("function");
    expect(typeof assertWritable).toBe("function");

    // 2. Review Focus #5: Rejects XSS, javascript: URI, image URL, unknown imageUrl prop & broker/arbitrage terms
    expect(() => validateSend!({ messageType: "text", bodyText: "<script>alert(1)</script>" })).toThrow();
    expect(() => validateSend!({ messageType: "text", bodyText: "点这里 javascript:alert(1)" })).toThrow();
    expect(() => validateSend!({ messageType: "text", bodyText: "看图 https://evil.com/x.png" })).toThrow();
    expect(() => validateSend!({ messageType: "text", bodyText: "专业代办签证加点换汇" })).toThrow();
    expect(() =>
      validateSend!({
        messageType: "poi_card",
        bodyText: "",
        card: {
          kind: "poi_card",
          poiId: "p1",
          nameZh: "老港",
          categoryZh: "景点",
          durationLabel: "2h",
          imageUrl: "https://evil.com/photo.jpg",
        },
      })
    ).toThrow();

    // Valid structured split_bill card passes
    expect(() =>
      validateSend!({
        messageType: "split_bill",
        bodyText: "机场打车 AA",
        card: {
          kind: "split_bill",
          titleZh: "YUL 机场拼车 Uber",
          totalAmount: 64,
          currency: "CAD",
          splitCount: 4,
          perPersonAmount: 16,
          noteZh: "按实付小票平摊",
        },
      })
    ).not.toThrow();

    // 3. Review Focus #2: Dynamic contact_share decryption & instant revocation on sender/viewer departure
    const { encryptSecretField } = await import("./lib/crypto");
    const encWechat = encryptSecretField("wx_zju_alice_2027");
    const rawContactMsg = {
      id: 42,
      postId: "mate_room_1",
      senderId: "usr_alice",
      senderName: "Alice",
      senderSchool: "浙江大学",
      messageType: "contact_share",
      bodyText: "共享了加密微信号",
      cardJson: { kind: "contact_share", wechatEncrypted: encWechat, noteZh: "备注 AAAI 拼房" },
      isDeleted: false,
      createdAt: new Date("2026-12-08T10:00:00Z"),
    };

    // Both sender and viewer are active -> decrypted cleanly
    const visibleToActive = serializeMsg!(rawContactMsg, {
      viewerId: "usr_bob",
      activeMemberIds: new Set(["usr_alice", "usr_bob"]),
    });
    expect(visibleToActive.card?.revoked).toBe(false);
    expect(visibleToActive.card?.wechat).toBe("wx_zju_alice_2027");

    // Sender leaves squad -> immediately revoked with ZERO plaintext leakage!
    const afterSenderLeaves = serializeMsg!(rawContactMsg, {
      viewerId: "usr_bob",
      activeMemberIds: new Set(["usr_bob"]),
    });
    expect(afterSenderLeaves.card?.revoked).toBe(true);
    expect(afterSenderLeaves.card?.wechat).toBeUndefined();
    expect(JSON.stringify(afterSenderLeaves)).not.toContain("wx_zju_alice_2027");

    // Viewer removed/leaves -> immediately revoked too!
    const afterViewerLeaves = serializeMsg!(rawContactMsg, {
      viewerId: "usr_bob",
      activeMemberIds: new Set(["usr_alice"]),
    });
    expect(afterViewerLeaves.card?.revoked).toBe(true);
    expect(JSON.stringify(afterViewerLeaves)).not.toContain("wx_zju_alice_2027");

    // 4. Room write status lifecycle: full/paused writable, closed throws ROOM_READ_ONLY
    expect(() => assertWritable!("open")).not.toThrow();
    expect(() => assertWritable!("full")).not.toThrow();
    expect(() => assertWritable!("paused")).not.toThrow();
    expect(() => assertWritable!("closed")).toThrow(/只读/);
  });

  it("enforces /api/workflows auth, validates expenses, timestamps milestones & preserves custom prices in trip snapshot", async () => {
    const unauth = await app.request("/api/workflows");
    expect(unauth.status).toBe(401);

    const { signPayloadToken } = await import("./lib/crypto");
    const eduToken = signPayloadToken({
      userId: "usr_wf_test_01",
      emailHash: "hash_wf_01",
      domain: "zju.edu.cn",
      schoolId: "cn-zj-zju",
      schoolShortZh: "浙江大学",
      exp: Date.now() + 60_000,
    });
    const eduCookie = `anchorpass_edu_session=${eduToken}`;

    // Rejects negative expense amount with 422
    const badExp = await app.request("/api/workflows/aaai-2027/expenses", {
      method: "POST",
      headers: { "content-type": "application/json", cookie: eduCookie },
      body: JSON.stringify({
        category: "hotel",
        titleZh: "蒙特利尔酒店押金",
        amountOriginal: -200,
        currency: "CAD",
      }),
    });
    expect([400, 422]).toContain(badExp.status);

    // Pure milestone timestamping & status derivation
    const wfMod = (await import("./services/workflow.service")) as Record<string, unknown>;
    const applyPatch = wfMod.applyMilestonePatch as
      | ((
          cur: Record<string, { done: boolean; completedAt: string | null; note?: string }>,
          patch: Record<string, { done: boolean; note?: string }>
        ) => Record<string, { done: boolean; completedAt: string | null; note?: string }>)
      | undefined;
    const deriveStatus = wfMod.deriveWorkflowStatus as
      | ((
          curStatus: string,
          milestones: Record<string, { done: boolean; completedAt: string | null }>
        ) => string)
      | undefined;
    expect(typeof applyPatch).toBe("function");
    expect(typeof deriveStatus).toBe("function");

    const step1 = applyPatch!({}, { hotel_free_cancel: { done: true }, flight_booked: { done: true } });
    expect(step1.hotel_free_cancel?.done).toBe(true);
    expect(typeof step1.hotel_free_cancel?.completedAt).toBe("string");
    expect(deriveStatus!("planning", step1)).toBe("booked");

    const step2 = applyPatch!(step1, { hotel_free_cancel: { done: false } });
    expect(step2.hotel_free_cancel?.completedAt).toBeNull();
    expect(deriveStatus!("booked", step2)).toBe("planning");

    const step3 = applyPatch!(step1, { reimbursement_done: { done: true } });
    expect(deriveStatus!("booked", step3)).toBe("completed");

    // Trip snapshot sanitizer preserves customHotelNightlyCny / customFlightCny / userBudgetCapCny
    const tripMod = (await import("./services/trip.service")) as Record<string, unknown>;
    const normalizeSnap = tripMod.normalizeTripSnapshotPayload as
      | ((body: Record<string, unknown>) => Record<string, unknown>)
      | undefined;
    expect(typeof normalizeSnap).toBe("function");
    const norm = normalizeSnap!({
      customHotelNightlyCny: 980,
      customFlightCny: 7200,
      userBudgetCapCny: 22000,
      nights: 7,
    });
    expect(norm.customHotelNightlyCny).toBe(980);
    expect(norm.customFlightCny).toBe(7200);
    expect(norm.userBudgetCapCny).toBe(22000);
  });

  it("keeps unauthenticated /api/verify/paper (publishPost: false) strictly stateless and never writes arbitrary user rows", async () => {
    const res = await app.request("/api/verify/paper", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        displayName: "测试学者",
        eduEmail: "test@tsinghua.edu.cn",
        conferenceId: "aaai-2027",
        paperTitle: "Multimodal Reasoning with Diffusion Policy Transformers",
        abstractOrRef: "Vision-language reasoning and reinforcement learning benchmark",
        publishPost: false,
      }),
    });
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      ok: boolean;
      data?: { persisted?: boolean; postId?: string | null; trackId?: string };
    };
    expect(body.ok).toBe(true);
    expect(body.data?.persisted).toBe(false);
    expect(body.data?.postId).toBeNull();
    expect(typeof body.data?.trackId).toBe("string");
  });

  it("serves verified official .edu.cn school forms and rejects missing schoolId on GET /api/school-forms", async () => {
    const bad = await app.request("/api/school-forms");
    expect(bad.status).toBe(400);

    const ncu = await app.request("/api/school-forms?schoolId=cn-jx-ncu");
    expect(ncu.status).toBe(200);
    const ncuJson = (await ncu.json()) as {
      ok: boolean;
      mode: string;
      rootEduDomain: string | null;
      directory?: { files: Array<{ directFileUrl?: string; pageUrl: string }> };
    };
    expect(ncuJson.ok).toBe(true);
    expect(ncuJson.mode).toBe("verified_static");
    expect(ncuJson.rootEduDomain).toBe("ncu.edu.cn");
    expect(ncuJson.directory?.files.some((f) => f.directFileUrl?.includes("gjc.ncu.edu.cn"))).toBe(true);
  });

  it("exposes developer contact meta and validates/accepts anonymous submissions on /api/feedback", async () => {
    const metaRes = await app.request("/api/feedback/meta");
    expect(metaRes.status).toBe(200);
    const metaJson = (await metaRes.json()) as {
      ok: boolean;
      contact: { wechat: string; email: string; githubIssuesUrl: string };
    };
    expect(metaJson.ok).toBe(true);
    expect(metaJson.contact.wechat).toBe("heruozai");
    expect(metaJson.contact.email).toBe("wookat@qq.com");
    expect(metaJson.contact.githubIssuesUrl).toContain("github.com/wookat/huixing/issues");

    const tooShort = await app.request("/api/feedback", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ category: "feature", content: "太短" }),
    });
    expect(tooShort.status).toBe(400);

    const valid = await app.request("/api/feedback", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        category: "feature",
        content: "希望能增加更多欧洲申根城市的机场快线与地铁通票对比功能",
        contactReply: "student@example.edu.cn",
        pagePath: "/c/aaai-2027",
        conferenceId: "aaai-2027",
      }),
    });
    expect(valid.status).toBe(201);
    const validJson = (await valid.json()) as { ok: boolean; id: string; messageZh: string };
    expect(validJson.ok).toBe(true);
    expect(validJson.id.startsWith("fb_")).toBe(true);
  });
});
