import { describe, expect, it } from "vitest";
import {
  PERK_CATALOG,
  SERVICE_CATALOG,
  SOCIAL_VIBE_OPTIONS,
  SQUAD_TAG_CATALOG,
  WORKFLOW_MILESTONES,
  formatSlotSummaryZh,
  rankSquadsForViewer,
  resolveSlotAllocation,
  validateQuotaConfig,
  type MatchableSquad,
  type ViewerMatchContext,
} from "./matching";
import { inferContext } from "./inference";
import { evaluateDirectionalLegs } from "./routing";
import { UserIntentSchema } from "./schemas";
import { detectPaymentAbuseText, detectSpamOrBrokerText } from "./verification";

describe("@anchorpass/domain — V4 catalogs, gender quotas & explainable matching engine", () => {
  it("exposes exact V4 catalogs with 6 squad tags, 7 clean services (no cash_swap), 16 perks, 3 vibes & 9 milestones", () => {
    expect(SQUAD_TAG_CATALOG).toHaveLength(6);
    expect(SERVICE_CATALOG).toHaveLength(7);
    expect(SERVICE_CATALOG.some((s) => (s.id as string) === "cash_swap")).toBe(false);
    const paySvc = SERVICE_CATALOG.find((s) => s.id === "payment_help");
    expect(paySvc?.requiresSameSchool).toBe(false);
    expect(paySvc?.requiresPaperVerifyOnOffer).toBe(true);
    expect(paySvc?.requiresRiskAck).toBe(true);
    expect(paySvc?.lockApprovalMode).toBe(true);
    expect(SERVICE_CATALOG.find((s) => s.id === "oral_proxy")?.requiresRiskAck).toBe(true);
    expect(PERK_CATALOG).toHaveLength(16);
    expect(SOCIAL_VIBE_OPTIONS).toHaveLength(3);
    expect(WORKFLOW_MILESTONES).toHaveLength(9);

    // Cross-school payment help with Xianyu escrow wording must pass anti-spam/anti-abuse guards
    const validXianyuNote = "支持跨校原币代付 AAAI 注册费，对接后私下走闲鱼担保交易，核对官网 Paid Invoice 后确认收货";
    expect(detectSpamOrBrokerText(validXianyuNote).flagged).toBe(false);
    expect(detectPaymentAbuseText(validXianyuNote).flagged).toBe(false);
    expect(detectPaymentAbuseText("专业代付收取手续费加点换汇").flagged).toBe(true);
  });

  it("validates unlimited squads (maxMembers=0, any gender), flexible fixed caps (2..100), and service fixed 2-person cap", () => {
    // Unlimited capacity + any gender
    expect(
      validateQuotaConfig({ maxMembers: 0, maleQuota: 0, femaleQuota: 0, anyQuota: 0, postType: "squad" }).ok
    ).toBe(true);
    expect(
      validateQuotaConfig({ maxMembers: 0, maleQuota: 1, femaleQuota: 0, anyQuota: 0, postType: "squad" }).ok
    ).toBe(false);

    // Fixed capacity up to 100 (no artificial 8-person cap)
    expect(
      validateQuotaConfig({ maxMembers: 4, maleQuota: 2, femaleQuota: 2, anyQuota: 0, postType: "squad" }).ok
    ).toBe(true);
    expect(
      validateQuotaConfig({ maxMembers: 12, maleQuota: 0, femaleQuota: 0, anyQuota: 12, postType: "squad" }).ok
    ).toBe(true);
    expect(
      validateQuotaConfig({ maxMembers: 100, maleQuota: 0, femaleQuota: 0, anyQuota: 100, postType: "squad" }).ok
    ).toBe(true);
    expect(
      validateQuotaConfig({ maxMembers: 101, maleQuota: 0, femaleQuota: 0, anyQuota: 101, postType: "squad" }).ok
    ).toBe(false);
    expect(
      validateQuotaConfig({ maxMembers: 1, maleQuota: 0, femaleQuota: 0, anyQuota: 1, postType: "squad" }).ok
    ).toBe(false);

    expect(
      validateQuotaConfig({ maxMembers: 4, maleQuota: 1, femaleQuota: 1, anyQuota: 1, postType: "squad" }).ok
    ).toBe(false);

    expect(
      validateQuotaConfig({ maxMembers: 3, maleQuota: 0, femaleQuota: 0, anyQuota: 3, postType: "photo_video" }).ok
    ).toBe(false);

    expect(
      validateQuotaConfig({ maxMembers: 2, maleQuota: 0, femaleQuota: 0, anyQuota: 2, postType: "photo_video" }).ok
    ).toBe(true);
  });

  it("allocates unlimited any-gender squads unconditionally regardless of headcount or gender", () => {
    const unlimited = { maxMembers: 0, maleQuota: 0, femaleQuota: 0, anyQuota: 0 };
    const busy = { M: 8, F: 9, any: 15 };
    expect(resolveSlotAllocation(unlimited, busy, "M")).toEqual({ ok: true, allocatedSlot: "any" });
    expect(resolveSlotAllocation(unlimited, busy, "F")).toEqual({ ok: true, allocatedSlot: "any" });
    expect(resolveSlotAllocation(unlimited, busy, "U")).toEqual({ ok: true, allocatedSlot: "any" });
    expect(formatSlotSummaryZh(unlimited, { M: 2, F: 3, any: 2 })).toBe("已入 7 人 · 不限人数 · 男女不限");
  });

  it("strictly sorts flight legs monotonically under cheapest and fastest priorities", () => {
    const cheapCtx = inferContext(
      UserIntentSchema.parse({
        conferenceId: "aaai-2027",
        departCityCode: "CN-HGH",
        returnCityCode: "CN-HGH",
        priority: "cheapest",
      })
    );
    const cheapLegs = evaluateDirectionalLegs(cheapCtx).outboundLegs;
    for (let i = 1; i < cheapLegs.length; i++) {
      expect(cheapLegs[i]!.legTotalCny).toBeGreaterThanOrEqual(cheapLegs[i - 1]!.legTotalCny);
    }

    const fastCtx = inferContext(
      UserIntentSchema.parse({
        conferenceId: "aaai-2027",
        departCityCode: "CN-HGH",
        returnCityCode: "CN-HGH",
        priority: "fastest",
      })
    );
    const fastLegs = evaluateDirectionalLegs(fastCtx).outboundLegs;
    for (let i = 1; i < fastLegs.length; i++) {
      expect(fastLegs[i]!.doorHours).toBeGreaterThanOrEqual(fastLegs[i - 1]!.doorHours);
    }
  });

  it("allocates gender-specific slots first, falls back to anyQuota, enforces GENDER_REQUIRED & QUOTA_FULL", () => {
    const quotas = { maxMembers: 4, maleQuota: 1, femaleQuota: 2, anyQuota: 1 };

    // F claims femaleQuota first
    const r1 = resolveSlotAllocation(quotas, { M: 1, F: 0, any: 0 }, "F");
    expect(r1).toEqual({ ok: true, allocatedSlot: "F" });

    // F falls back to anyQuota once femaleQuota is full
    const r2 = resolveSlotAllocation(quotas, { M: 1, F: 2, any: 0 }, "F");
    expect(r2).toEqual({ ok: true, allocatedSlot: "any" });

    // M rejected when maleQuota and anyQuota are both full even if femaleQuota remains
    const r3 = resolveSlotAllocation(quotas, { M: 1, F: 0, any: 1 }, "M");
    expect(r3.ok).toBe(false);
    if (!r3.ok) expect(r3.code).toBe("QUOTA_FULL");

    // U returns GENDER_REQUIRED when anyQuota === 0 but gendered slots remain
    const strictQuotas = { maxMembers: 2, maleQuota: 1, femaleQuota: 1, anyQuota: 0 };
    const r4 = resolveSlotAllocation(strictQuotas, { M: 1, F: 0, any: 0 }, "U");
    expect(r4.ok).toBe(false);
    if (!r4.ok) expect(r4.code).toBe("GENDER_REQUIRED");
  });

  it("ranks eligible open squads with <=3 plain-Chinese reasons, zero numeric scores, and highlights complementary perks", () => {
    const viewer: ViewerMatchContext = {
      gender: "F",
      schoolId: "cn-zj-zju",
      tracks: ["cv", "llm"],
      departCityCode: "CN-HGH",
      checkin: "2027-02-15",
      checkout: "2027-02-23",
      wantedTags: ["roommate", "sightseeing"],
      wantedPerks: ["local_language", "has_camera"],
      socialVibe: "introvert",
    };

    const squads: MatchableSquad[] = [
      {
        id: "sq-closed",
        status: "full",
        postType: "squad",
        squadTags: ["roommate", "sightseeing"],
        maxMembers: 2,
        maleQuota: 0,
        femaleQuota: 2,
        anyQuota: 0,
        filledMale: 0,
        filledFemale: 2,
        filledAny: 0,
        authorSchoolId: "cn-zj-zju",
        trackId: "cv",
        departCityCode: "CN-HGH",
        checkin: "2027-02-15",
        checkout: "2027-02-23",
        authorPerks: ["local_language", "has_camera"],
        wantedPerks: [],
        socialVibe: "introvert",
      },
      {
        id: "sq-male-only",
        status: "open",
        postType: "squad",
        squadTags: ["roommate"],
        maxMembers: 2,
        maleQuota: 2,
        femaleQuota: 0,
        anyQuota: 0,
        filledMale: 1,
        filledFemale: 0,
        filledAny: 0,
        authorSchoolId: "cn-zj-zju",
        trackId: "cv",
        departCityCode: "CN-HGH",
        checkin: "2027-02-15",
        checkout: "2027-02-23",
        authorPerks: ["local_language"],
        wantedPerks: [],
        socialVibe: "introvert",
      },
      {
        id: "sq-weak",
        status: "open",
        postType: "squad",
        squadTags: ["dining"],
        maxMembers: 4,
        maleQuota: 0,
        femaleQuota: 0,
        anyQuota: 4,
        filledMale: 1,
        filledFemale: 0,
        filledAny: 0,
        authorSchoolId: "cn-bj-pku",
        trackId: "robotics",
        departCityCode: "CN-BJ",
        checkin: "2027-02-18",
        checkout: "2027-02-20",
        authorPerks: ["treat_coffee"],
        wantedPerks: [],
        socialVibe: "extrovert",
      },
      {
        id: "sq-great",
        status: "open",
        postType: "squad",
        squadTags: ["roommate", "sightseeing"],
        maxMembers: 4,
        maleQuota: 0,
        femaleQuota: 3,
        anyQuota: 1,
        filledMale: 0,
        filledFemale: 1,
        filledAny: 0,
        authorSchoolId: "cn-zj-zju",
        trackId: "cv",
        departCityCode: "CN-HGH",
        checkin: "2027-02-15",
        checkout: "2027-02-22",
        authorPerks: ["local_language", "has_camera"],
        wantedPerks: [],
        socialVibe: "introvert",
      },
    ];

    const ranked = rankSquadsForViewer(viewer, squads);
    expect(ranked[0]!.id).toBe("sq-great");
    expect(ranked[0]!.isRecommended).toBe(true);
    expect(ranked[0]!.slotEligible).toBe(true);
    expect(ranked[0]!.matchReasonsZh.length).toBeGreaterThanOrEqual(1);
    expect(ranked[0]!.matchReasonsZh.length).toBeLessThanOrEqual(3);
    // Zero black-box score leakage!
    expect("score" in ranked[0]!).toBe(false);
    expect("matchScore" in ranked[0]!).toBe(false);
    for (const r of ranked[0]!.matchReasonsZh) {
      expect(r).not.toMatch(/%|分/);
    }
    expect(ranked[0]!.matchReasonsZh.join(" ")).toContain("队友优势");

    const maleOnly = ranked.find((s) => s.id === "sq-male-only")!;
    expect(maleOnly.slotEligible).toBe(false);
    expect(maleOnly.isRecommended).toBe(false);

    const closed = ranked.find((s) => s.id === "sq-closed")!;
    expect(closed.isRecommended).toBe(false);
  });
});
