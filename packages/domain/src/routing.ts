import type { ChinaCityNode, CityFeederOption, GatewayCode, RouteSnapshot } from "@anchorpass/playbooks";
import type { DerivedContext } from "./inference";
import type { HkFeederVariantSchema } from "./schemas";
import type { z } from "zod";

export type HkFeederVariant = z.infer<typeof HkFeederVariantSchema>;

export interface EvaluatedRoute {
  route: RouteSnapshot;
  flightCostCny: number;
  domesticRtCostCny: number;
  doorToDoorCostCny: number;
  outboundFeeder: CityFeederOption;
  returnFeeder: CityFeederOption;
  outboundDoorHours: number;
  returnDoorHours: number;
  totalDoorHours: number;
  requiresForeignOa: boolean;
  hasTightTransferWarning: boolean;
  /** Human-readable attribution tags (replaces opaque 0-100 black-box scores) */
  reasonsZh: string[];
  rankScore: number;
  savingsVsTrapCny: number;
}

export interface RoutePlanResult {
  routes: EvaluatedRoute[];
  filteredOutUsCount: number;
  prunedTrapNoticeZh: string | null;
  topRecommendationSummaryZh: string;
}

export interface EvaluatedDirectionalLeg {
  /** Stable unique ID combining route + domestic feeder variant, e.g. "can-ca" or "hkg-qr::cross_border_bus" */
  legId: string;
  direction: "outbound" | "return";
  route: RouteSnapshot;
  city: ChinaCityNode;
  feeder: CityFeederOption;
  domesticModeLabelZh: string;
  internationalHalfCny: number;
  domesticCostCny: number;
  legTotalCny: number;
  doorHours: number;
  requiresForeignOa: boolean;
  hasTightTransferWarning: boolean;
  reasonsZh: string[];
  rankScore: number;
}

export interface DirectionalLegPool {
  outboundLegs: EvaluatedDirectionalLeg[];
  returnLegs: EvaluatedDirectionalLeg[];
  filteredOutUsCount: number;
  prunedTrapNoticeZh: string | null;
}

export interface ComposedTripPlan {
  outbound: EvaluatedDirectionalLeg;
  returnLeg: EvaluatedDirectionalLeg;
  /** True when outbound & return differ in airline/hub OR domestic transport mode */
  isSplitCombination: boolean;
  /** True when outbound & return use different international route snapshots / carriers */
  isDifferentRouteMix: boolean;
  /** True when outbound & return use different Chinese international gateways (e.g. CAN out, PVG back) */
  isDifferentGateway: boolean;
  flightCostCny: number;
  splitTicketPremiumCny: number;
  domesticRtCostCny: number;
  doorToDoorCostCny: number;
  outboundDoorHours: number;
  returnDoorHours: number;
  totalDoorHours: number;
  requiresForeignOa: boolean;
  summaryTitleZh: string;
  pricingNoteZh: string;
  /** Seamless adapter so budget, documents, share cards and maps work identically */
  asEvaluatedRoute: EvaluatedRoute;
}

function fallbackFeeder(city: ChinaCityNode, gateway: GatewayCode): CityFeederOption {
  return {
    gateway,
    costOwCny: 650,
    hoursOw: 4.0,
    segments: [
      {
        from: city.railStationId,
        to: gateway,
        mode: "flight",
        title: `${city.nameZh} → ${gateway}`,
        durationLabel: "约 4h",
        costOwCny: 650,
        serviceNote: "国内联程衔接估算",
      },
    ],
  };
}

function getAllFeeders(city: ChinaCityNode, gateway: GatewayCode): CityFeederOption[] {
  const candidates = city.feeders.filter((f) => f.gateway === gateway);
  return candidates.length > 0 ? candidates : [fallbackFeeder(city, gateway)];
}

function pickFeeder(city: ChinaCityNode, gateway: GatewayCode, hkVariant: HkFeederVariant): CityFeederOption {
  const candidates = city.feeders.filter((f) => f.gateway === gateway);
  if (gateway === "HKG" && candidates.length > 1) {
    return candidates.find((f) => f.variantId === hkVariant) ?? candidates[0]!;
  }
  return candidates[0] ?? fallbackFeeder(city, gateway);
}

function describeDomesticMode(feeder: CityFeederOption, direction: "outbound" | "return", city: ChinaCityNode): string {
  if (feeder.variantLabel) {
    return feeder.variantLabel.replace(/（.*?）/, "");
  }
  const hasRail = feeder.segments.some((s) => s.mode === "rail");
  const hasFlight = feeder.segments.some((s) => s.mode === "flight");
  const modeText = hasRail ? "高铁接驳" : hasFlight ? "国内航班接驳" : "市内轨交直达";
  return direction === "outbound"
    ? `${city.nameZh} ${modeText} → ${feeder.gateway}`
    : `${feeder.gateway} 落地 → ${modeText}回${city.nameZh}`;
}

/**
 * Evaluates outbound options (for departCity) and return options (for returnCity)
 * COMPLETELY INDEPENDENTLY, including separate domestic feeder variants per direction.
 */
export function evaluateDirectionalLegs(ctx: DerivedContext): DirectionalLegPool {
  const all = ctx.conference.routes;
  const blocked = new Set(ctx.blockedTransitCountries);
  const permitted = all.filter((r) => !r.transitCountries.some((c) => blocked.has(c)));
  const filteredOutUsCount = all.length - permitted.length;

  const buildForDirection = (direction: "outbound" | "return"): EvaluatedDirectionalLeg[] => {
    const city = direction === "outbound" ? ctx.departCity : ctx.returnCity;
    const raw: Array<Omit<EvaluatedDirectionalLeg, "reasonsZh" | "rankScore">> = [];

    for (const route of permitted) {
      const rtFlightCost = ctx.eligibleStudentFare ? route.priceStudentCny : route.priceStandardCny;
      const internationalHalfCny = Math.round(rtFlightCost / 2);
      const feeders = getAllFeeders(city, route.gateway);

      for (const feeder of feeders) {
        const legId = feeder.variantId ? `${route.id}::${feeder.variantId}` : route.id;
        const flightHours = direction === "outbound" ? route.outboundHours : route.returnHours;
        const bufferHours = direction === "outbound" ? 2.5 : 2.0;
        const doorHours = Number((feeder.hoursOw + flightHours + bufferHours).toFixed(2));
        const domesticCostCny = feeder.costOwCny;
        const legTotalCny = internationalHalfCny + domesticCostCny;
        const requiresForeignOa =
          ctx.showSchoolApprovalSteps &&
          ctx.policy.requireForeignCarrierOa &&
          route.carrierType === "foreign";
        const hasTightTransferWarning = route.minLayoverMins < 90;

        raw.push({
          legId,
          direction,
          route,
          city,
          feeder,
          domesticModeLabelZh: describeDomesticMode(feeder, direction, city),
          internationalHalfCny,
          domesticCostCny,
          legTotalCny,
          doorHours,
          requiresForeignOa,
          hasTightTransferWarning,
        });
      }
    }

    const minCost = Math.min(...raw.map((x) => x.legTotalCny));
    const maxCost = Math.max(...raw.map((x) => x.legTotalCny), minCost + 1);
    const minHrs = Math.min(...raw.map((x) => x.doorHours));
    const maxHrs = Math.max(...raw.map((x) => x.doorHours), minHrs + 1);
    const minDomesticHrs = Math.min(...raw.map((x) => x.feeder.hoursOw));
    const w = ctx.personaWeights;

    const scored: EvaluatedDirectionalLeg[] = raw.map((item) => {
      const priceNorm = 1 - (item.legTotalCny - minCost) / (maxCost - minCost);
      const timeNorm = 1 - (item.doorHours - minHrs) / (maxHrs - minHrs);
      const complianceNorm =
        item.route.carrierType === "domestic" ? 1 : item.route.carrierType === "mixed" ? 0.78 : 0.25;
      const stopScore =
        item.route.stops === 0 ? 0.55 : item.route.stops === 1 ? 0.45 : item.route.stops === 2 ? 0.18 : 0.05;
      const proximityBonus = item.feeder.hoursOw <= 2.5 ? 0.12 : item.feeder.hoursOw <= 4.0 ? 0.05 : 0;
      const safetyNorm =
        stopScore +
        proximityBonus +
        (item.hasTightTransferWarning ? 0 : 0.3) +
        (item.route.arrivesCheckinDay ? 0.15 : 0.04);

      const rankScore =
        priceNorm * w.priceWeight +
        timeNorm * w.timeWeight +
        complianceNorm * w.complianceWeight +
        safetyNorm * w.safetyWeight;

      const reasonsZh: string[] = [];
      if (item.route.carrierType === "domestic" && ctx.showSchoolApprovalSteps) {
        reasonsZh.push("国内航司免审批");
      } else if (item.requiresForeignOa) {
        reasonsZh.push("外航需 OA 说明");
      }
      if (item.legTotalCny === minCost) {
        reasonsZh.push(direction === "outbound" ? "去程最省" : "返程最省");
      }
      if (item.feeder.hoursOw === minDomesticHrs && item.feeder.hoursOw <= 3.0) {
        reasonsZh.push("国内接驳最快");
      }
      if (item.route.stops === 1) {
        reasonsZh.push("仅 1 次中转");
      }
      if (item.doorHours === minHrs) {
        reasonsZh.push("单程最快");
      }
      if (item.hasTightTransferWarning && direction === "outbound") {
        reasonsZh.push("转机时间较紧");
      }

      return {
        ...item,
        reasonsZh: reasonsZh.slice(0, 3),
        rankScore,
      };
    });

    if (ctx.priority === "cheapest") {
      scored.sort((a, b) => a.legTotalCny - b.legTotalCny || a.doorHours - b.doorHours);
    } else if (ctx.priority === "fastest") {
      scored.sort((a, b) => a.doorHours - b.doorHours || a.legTotalCny - b.legTotalCny);
    } else {
      scored.sort((a, b) => b.rankScore - a.rankScore);
    }
    return scored;
  };

  return {
    outboundLegs: buildForDirection("outbound"),
    returnLegs: buildForDirection("return"),
    filteredOutUsCount,
    prunedTrapNoticeZh: ctx.departCity.branchAirportTrap?.reasonZh ?? null,
  };
}

/**
 * Combines ANY independently selected outbound leg + ANY independently selected return leg
 * into a unified, accurately priced door-to-door trip plan (round-trip, split domestic mode, or true Open-Jaw mix).
 */
export function composeTripPlan(
  ctx: DerivedContext,
  outbound: EvaluatedDirectionalLeg,
  returnLeg: EvaluatedDirectionalLeg
): ComposedTripPlan {
  const isDifferentRouteMix = outbound.route.id !== returnLeg.route.id;
  const isDifferentGateway = outbound.route.gateway !== returnLeg.route.gateway;
  const isDifferentDomesticVariant = outbound.feeder.variantId !== returnLeg.feeder.variantId;
  const isSplitCombination = isDifferentRouteMix || isDifferentGateway || isDifferentDomesticVariant;

  const domesticRtCostCny = outbound.domesticCostCny + returnLeg.domesticCostCny;
  let flightCostCny: number;
  let splitTicketPremiumCny = 0;
  let pricingNoteZh: string;

  if (!isDifferentRouteMix) {
    // Exact round-trip ticket price (even if domestic feeders differ!)
    flightCostCny = ctx.eligibleStudentFare ? outbound.route.priceStudentCny : outbound.route.priceStandardCny;
    pricingNoteZh = isDifferentDomesticVariant
      ? "同航司往返套票（无拆票溢价），去返国内接驳方式已独立自选"
      : "同航司往返联程套票";
  } else {
    const shareAirline = outbound.route.carrierCodes.some((c) => returnLeg.route.carrierCodes.includes(c));
    const baseHalfSum = outbound.internationalHalfCny + returnLeg.internationalHalfCny;
    const premiumRate = shareAirline ? 0.03 : 0.06;
    splitTicketPremiumCny = Math.round(baseHalfSum * premiumRate);
    flightCostCny = baseHalfSum + splitTicketPremiumCny;
    pricingNoteZh = shareAirline
      ? `同航司/联盟开口程多程票估算（含约 ¥${splitTicketPremiumCny} 跨枢纽税费差）`
      : `去返混搭不同航司分开出票估算（含约 ¥${splitTicketPremiumCny} 单程拆票参考溢价）`;
  }

  const doorToDoorCostCny = flightCostCny + domesticRtCostCny;
  const outboundDoorHours = outbound.doorHours;
  const returnDoorHours = returnLeg.doorHours;
  const totalDoorHours = Number((outboundDoorHours + returnDoorHours).toFixed(2));
  const requiresForeignOa = outbound.requiresForeignOa || returnLeg.requiresForeignOa;

  const summaryTitleZh = !isDifferentRouteMix
    ? outbound.route.shortTitleZh
    : `去：${outbound.route.shortTitleZh} ＋ 返：${returnLeg.route.shortTitleZh}`;

  const mergedCarrierType =
    outbound.route.carrierType === "foreign" || returnLeg.route.carrierType === "foreign"
      ? "foreign"
      : outbound.route.carrierType === "mixed" || returnLeg.route.carrierType === "mixed"
        ? "mixed"
        : "domestic";

  const mergedRoute: RouteSnapshot = !isDifferentRouteMix
    ? outbound.route
    : {
        ...outbound.route,
        id: `${outbound.route.id}__${returnLeg.route.id}`,
        titleZh: `去程 ${outbound.route.titleZh} / 返程 ${returnLeg.route.titleZh}`,
        shortTitleZh: summaryTitleZh,
        carrierCodes: Array.from(new Set([...outbound.route.carrierCodes, ...returnLeg.route.carrierCodes])),
        carrierType: mergedCarrierType,
        transitCountries: Array.from(
          new Set([...outbound.route.transitCountries, ...returnLeg.route.transitCountries])
        ),
        stops: Math.max(outbound.route.stops, returnLeg.route.stops),
        minLayoverMins: Math.min(outbound.route.minLayoverMins, returnLeg.route.minLayoverMins),
        priceStandardCny: flightCostCny,
        priceStudentCny: flightCostCny,
        outboundHours: outbound.route.outboundHours,
        returnHours: returnLeg.route.returnHours,
        outboundDurationLabel: outbound.route.outboundDurationLabel,
        returnDurationLabel: returnLeg.route.returnDurationLabel,
        visaSummaryZh:
          outbound.route.visaSummaryZh === returnLeg.route.visaSummaryZh
            ? outbound.route.visaSummaryZh
            : `去程：${outbound.route.visaSummaryZh}；返程：${returnLeg.route.visaSummaryZh}`,
        outboundPath: outbound.route.outboundPath,
        returnPath: returnLeg.route.returnPath,
        outboundLegs: outbound.route.outboundLegs,
        returnLegs: returnLeg.route.returnLegs,
      };

  const trapCost = ctx.departCity.branchAirportTrap?.trapTotalCny ?? 0;

  const asEvaluatedRoute: EvaluatedRoute = {
    route: mergedRoute,
    flightCostCny,
    domesticRtCostCny,
    doorToDoorCostCny,
    outboundFeeder: outbound.feeder,
    returnFeeder: returnLeg.feeder,
    outboundDoorHours,
    returnDoorHours,
    totalDoorHours,
    requiresForeignOa,
    hasTightTransferWarning: outbound.hasTightTransferWarning || returnLeg.hasTightTransferWarning,
    reasonsZh: Array.from(new Set([...outbound.reasonsZh, ...returnLeg.reasonsZh])).slice(0, 3),
    rankScore: (outbound.rankScore + returnLeg.rankScore) / 2,
    savingsVsTrapCny: trapCost > doorToDoorCostCny ? trapCost - doorToDoorCostCny : 0,
  };

  return {
    outbound,
    returnLeg,
    isSplitCombination,
    isDifferentRouteMix,
    isDifferentGateway,
    flightCostCny,
    splitTicketPremiumCny,
    domesticRtCostCny,
    doorToDoorCostCny,
    outboundDoorHours,
    returnDoorHours,
    totalDoorHours,
    requiresForeignOa,
    summaryTitleZh,
    pricingNoteZh,
    asEvaluatedRoute,
  };
}

/**
 * Legacy round-trip evaluator (preserved for API & test compatibility).
 */
export function evaluateRoutes(ctx: DerivedContext, hkVariant: HkFeederVariant = "direct_rail"): RoutePlanResult {
  const all = ctx.conference.routes;
  const blocked = new Set(ctx.blockedTransitCountries);

  const permitted = all.filter((r) => !r.transitCountries.some((c) => blocked.has(c)));
  const filteredOutUsCount = all.length - permitted.length;

  const rawEvaluated = permitted.map((route) => {
    const flightCostCny = ctx.eligibleStudentFare ? route.priceStudentCny : route.priceStandardCny;
    const outboundFeeder = pickFeeder(ctx.departCity, route.gateway, hkVariant);
    const returnFeeder = pickFeeder(ctx.returnCity, route.gateway, hkVariant);

    const domesticRtCostCny = outboundFeeder.costOwCny + returnFeeder.costOwCny;
    const doorToDoorCostCny = flightCostCny + domesticRtCostCny;
    const outboundDoorHours = Number((outboundFeeder.hoursOw + route.outboundHours + 2.5).toFixed(2));
    const returnDoorHours = Number((returnFeeder.hoursOw + route.returnHours + 2.0).toFixed(2));
    const totalDoorHours = Number((outboundDoorHours + returnDoorHours).toFixed(2));

    const requiresForeignOa =
      ctx.showSchoolApprovalSteps &&
      ctx.policy.requireForeignCarrierOa &&
      route.carrierType === "foreign";
    const hasTightTransferWarning = route.minLayoverMins < 90;

    return {
      route,
      flightCostCny,
      domesticRtCostCny,
      doorToDoorCostCny,
      outboundFeeder,
      returnFeeder,
      outboundDoorHours,
      returnDoorHours,
      totalDoorHours,
      requiresForeignOa,
      hasTightTransferWarning,
    };
  });

  const minCost = Math.min(...rawEvaluated.map((x) => x.doorToDoorCostCny));
  const maxCost = Math.max(...rawEvaluated.map((x) => x.doorToDoorCostCny), minCost + 1);
  const minHrs = Math.min(...rawEvaluated.map((x) => x.totalDoorHours));
  const maxHrs = Math.max(...rawEvaluated.map((x) => x.totalDoorHours), minHrs + 1);
  const trapCost = ctx.departCity.branchAirportTrap?.trapTotalCny ?? 0;

  const w = ctx.personaWeights;
  const evaluated: EvaluatedRoute[] = rawEvaluated.map((item) => {
    const priceNorm = 1 - (item.doorToDoorCostCny - minCost) / (maxCost - minCost);
    const timeNorm = 1 - (item.totalDoorHours - minHrs) / (maxHrs - minHrs);
    const complianceNorm =
      item.route.carrierType === "domestic" ? 1 : item.route.carrierType === "mixed" ? 0.65 : 0.2;
    const safetyNorm =
      (item.route.stops === 1 ? 0.45 : 0.25) +
      (item.hasTightTransferWarning ? 0 : 0.35) +
      (item.route.arrivesCheckinDay ? 0.2 : 0.05);

    const rankScore =
      priceNorm * w.priceWeight +
      timeNorm * w.timeWeight +
      complianceNorm * w.complianceWeight +
      safetyNorm * w.safetyWeight;

    const reasonsZh: string[] = [];
    if (item.hasTightTransferWarning) {
      const mins = Math.max(1, Math.round(item.route.minLayoverMins));
      const h = Math.floor(mins / 60);
      const m = mins % 60;
      const layoverLabel = h > 0 ? `${h}h${String(m).padStart(2, "0")}m` : `${m}m`;
      reasonsZh.push(`去程 ${layoverLabel} 转机紧凑`);
    }
    if (item.route.carrierType === "domestic" && ctx.showSchoolApprovalSteps) {
      reasonsZh.push("国内航司直报免审批");
    } else if (item.requiresForeignOa) {
      reasonsZh.push("外航须事前 OA 说明");
    }
    if (item.doorToDoorCostCny === minCost) {
      reasonsZh.push("当前总价最低");
    }
    if (item.route.stops === 1) {
      reasonsZh.push("全程仅 1 次中转");
    }
    if (item.totalDoorHours === minHrs) {
      reasonsZh.push("总耗时最短");
    }
    if (!item.route.arrivesCheckinDay) {
      reasonsZh.push("次日早晨抵达");
    }

    return {
      ...item,
      reasonsZh: reasonsZh.slice(0, 3),
      rankScore,
      savingsVsTrapCny: trapCost > item.doorToDoorCostCny ? trapCost - item.doorToDoorCostCny : 0,
    };
  });

  evaluated.sort((a, b) => b.rankScore - a.rankScore);

  const top = evaluated[0];
  const originDesc = ctx.isOpenJaw
    ? `${ctx.departCity.nameZh}出发、返程回${ctx.returnCity.nameZh}`
    : `${ctx.departCity.nameZh}往返`;

  const topRecommendationSummaryZh = top
    ? `${originDesc}（${ctx.personaWeights.personaLabelZh}）：首选「${top.route.shortTitleZh}」，门到门总价 ¥${top.doorToDoorCostCny.toLocaleString("en-US")}。`
    : "暂未匹配到符合当前签证条件的直连路线。";

  return {
    routes: evaluated,
    filteredOutUsCount,
    prunedTrapNoticeZh: ctx.departCity.branchAirportTrap?.reasonZh ?? null,
    topRecommendationSummaryZh,
  };
}
