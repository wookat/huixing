"use client";

import React, { useCallback, useEffect, useMemo, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  calculateBudget,
  composeTripPlan,
  evaluateDirectionalLegs,
  evaluateRoutes,
  hydrateDocuments,
  inferContext,
  type BudgetSummary,
  type ComposedTripPlan,
  type ConferenceVisaStatus,
  type DerivedContext,
  type DirectionalLegPool,
  type EvaluatedDirectionalLeg,
  type EvaluatedRoute,
  type HydratedTemplates,
  type RoutePlanResult,
} from "@anchorpass/domain";
import { resolvePolicy, resolveVisaGuide, type ConferencePlaybook, type HotelOption } from "@anchorpass/playbooks";
import type {
  DestinationIntelPayload,
  FxRatesSnapshot,
  LiveQuotesPayload,
  VisaLivePayload,
} from "@anchorpass/server/types";
import { api } from "@/lib/api-client";
import {
  DEFAULT_AUTH_STATE,
  DEFAULT_FX_SNAPSHOT,
  useAuthQuery,
  useDestinationIntelQuery,
  useFxQuery,
  useLiveQuotesQuery,
  useMatesQuery,
  useSurveyQuery,
  useVisaLiveQuery,
  type AuthSessionState,
  type SurveyStatsDto,
} from "@/lib/query-provider";
import {
  canAutoSaveWorkflow,
  persistTripStoreToLocalStorage,
  useTripStore,
  type ConferenceTripBucket,
  type CustomScheduleSlot,
  type MateCardItem,
  type ToastItem,
  type ToastOptions,
  type TripDateRange,
} from "@/stores/trip-store";

export type {
  AuthSessionState,
  ConferenceTripBucket,
  ConferenceVisaStatus,
  CustomScheduleSlot,
  MateCardItem,
  ToastItem,
  ToastOptions,
  TripDateRange,
};

const SCHENGEN_SET = new Set([
  "AT", "DE", "FR", "IT", "ES", "NL", "CH", "BE", "PT", "SE", "DK", "FI", "CZ", "PL", "GR",
]);

const pendingDeleteTimers = new Map<string, number>();

/**
 * Side-effect coordinator mounted once at the root:
 * 1. Hydrates atomic Zustand store from localStorage on client mount.
 * 2. Persists Zustand mutations back to localStorage + debounced PostgreSQL cloud sync.
 * 3. Pulls authenticated cloud snapshot & binds verified university domain automatically.
 */
export function TripProvider({ children }: { children: React.ReactNode }) {
  const hydrateFromStorage = useTripStore((s) => s.hydrateFromStorage);
  const applyCloudSnapshot = useTripStore((s) => s.applyCloudSnapshot);
  const setHydratingConfId = useTripStore((s) => s.setHydratingConfId);
  const applyConferenceWorkflow = useTripStore((s) => s.applyConferenceWorkflow);
  const setCloudSyncedAt = useTripStore((s) => s.setCloudSyncedAt);
  const activeConfId = useTripStore((s) => s.intent.conferenceId);
  const authQuery = useAuthQuery();
  const auth = authQuery.data ?? DEFAULT_AUTH_STATE;
  const cloudPullDoneRef = useRef(false);
  const hydratedWorkflowConfsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    hydrateFromStorage();
  }, [hydrateFromStorage]);

  // Reset cloud sync refs on logout so switching .edu accounts pulls fresh cloud state
  useEffect(() => {
    if (!auth.authenticated || !auth.eduVerified) {
      cloudPullDoneRef.current = false;
      hydratedWorkflowConfsRef.current.clear();
    }
  }, [auth.authenticated, auth.eduVerified]);

  // Hydrate per-conference workflow on conference entry WITH hydration lock (Review Focus #4)
  useEffect(() => {
    if (!auth.authenticated || !auth.eduVerified || !auth.dbConfigured || !activeConfId) return;
    if (hydratedWorkflowConfsRef.current.has(activeConfId)) return;
    let cancelled = false;
    setHydratingConfId(activeConfId);
    fetch(`/api/workflows/${encodeURIComponent(activeConfId)}`, { credentials: "include" })
      .then((r) => (r.ok ? r.json() : null))
      .then((res) => {
        if (cancelled) return;
        hydratedWorkflowConfsRef.current.add(activeConfId);
        if (res?.exists && res.workflow) {
          applyConferenceWorkflow(activeConfId, {
            intent: res.workflow.intent,
            checkState: res.workflow.checkState,
            milestones: res.workflow.milestones,
          });
        } else {
          setHydratingConfId(null);
        }
      })
      .catch(() => {
        if (!cancelled) setHydratingConfId(null);
      });
    return () => {
      cancelled = true;
    };
  }, [
    activeConfId,
    applyConferenceWorkflow,
    auth.authenticated,
    auth.dbConfigured,
    auth.eduVerified,
    setHydratingConfId,
  ]);

  // Auto-bind university from verified edu email if user still on default fallback
  useEffect(() => {
    if (!auth.eduVerified || !auth.schoolId) return;
    const curr = useTripStore.getState();
    if (curr.intent.schoolId === "cn-mof-default") {
      const policy = resolvePolicy(auth.schoolId);
      curr.updateIntent({
        schoolId: policy.id,
        ...(policy.cityCode ? { departCityCode: policy.cityCode, returnCityCode: policy.cityCode } : {}),
      });
    }
  }, [auth.eduVerified, auth.schoolId]);

  // Pull cloud snapshot once upon academic email login
  useEffect(() => {
    if (!auth.authenticated || !auth.eduVerified || !auth.dbConfigured || cloudPullDoneRef.current) return;
    cloudPullDoneRef.current = true;
    api.trip
      .$get()
      .then((r) => (r.ok ? r.json() : null))
      .then((res) => {
        if (res?.synced && res.state && typeof res.state === "object") {
          applyCloudSnapshot(res.state as Record<string, unknown>, res.updatedAt ?? null);
        }
      })
      .catch(() => {});
  }, [applyCloudSnapshot, auth.authenticated, auth.dbConfigured, auth.eduVerified]);

  // Subscribe to Zustand store outside React render cycle for 0-overhead persistence + debounced cloud sync
  useEffect(() => {
    let cloudTimer: number | null = null;
    const unsub = useTripStore.subscribe((state, prev) => {
      if (!state.hydrated || !state.hasSavedPlan) return;
      const changed =
        state.intent !== prev.intent ||
        state.identity !== prev.identity ||
        state.checkState !== prev.checkState ||
        state.userMates !== prev.userMates ||
        state.splitRoom !== prev.splitRoom ||
        state.roommatesCount !== prev.roommatesCount ||
        state.nights !== prev.nights ||
        state.volunteerWaiver !== prev.volunteerWaiver ||
        state.allowanceMode !== prev.allowanceMode ||
        state.visaStatus !== prev.visaStatus ||
        state.isPartyMember !== prev.isPartyMember ||
        state.selectedHotelId !== prev.selectedHotelId ||
        state.selectedOutboundLegId !== prev.selectedOutboundLegId ||
        state.selectedReturnLegId !== prev.selectedReturnLegId ||
        state.customHotelNightlyCny !== prev.customHotelNightlyCny ||
        state.customFlightCny !== prev.customFlightCny ||
        state.customRegistrationCny !== prev.customRegistrationCny ||
        state.customVisaCny !== prev.customVisaCny ||
        state.customInsuranceCny !== prev.customInsuranceCny ||
        state.customLocalTransitCny !== prev.customLocalTransitCny ||
        state.customDailyAllowanceCny !== prev.customDailyAllowanceCny ||
        state.extraBufferCny !== prev.extraBufferCny ||
        state.grantOffsetCny !== prev.grantOffsetCny ||
        state.userBudgetCapCny !== prev.userBudgetCapCny ||
        state.customScheduleByConf !== prev.customScheduleByConf ||
        state.tripDateRangeByConf !== prev.tripDateRangeByConf;
      if (!changed) return;

      persistTripStoreToLocalStorage(state);

      if (!auth.authenticated || !auth.eduVerified || !auth.dbConfigured) return;
      if (cloudTimer) window.clearTimeout(cloudTimer);
      cloudTimer = window.setTimeout(() => {
        const latest = useTripStore.getState();
        const confId = latest.intent.conferenceId;

        api.trip
          .$put({
            json: {
              intent: latest.intent,
              identity: latest.identity,
              checkState: latest.checkState,
              splitRoom: latest.splitRoom,
              roommatesCount: latest.roommatesCount,
              nights: latest.nights,
              volunteerWaiver: latest.volunteerWaiver,
              allowanceMode: latest.allowanceMode,
              visaStatus: latest.visaStatus,
              isPartyMember: latest.isPartyMember,
              selectedHotelId: latest.selectedHotelId,
              selectedOutboundLegId: latest.selectedOutboundLegId,
              selectedReturnLegId: latest.selectedReturnLegId,
              customHotelNightlyCny: latest.customHotelNightlyCny,
              customFlightCny: latest.customFlightCny,
              customRegistrationCny: latest.customRegistrationCny,
              customVisaCny: latest.customVisaCny,
              customInsuranceCny: latest.customInsuranceCny,
              customLocalTransitCny: latest.customLocalTransitCny,
              customDailyAllowanceCny: latest.customDailyAllowanceCny,
              extraBufferCny: latest.extraBufferCny,
              grantOffsetCny: latest.grantOffsetCny,
              userBudgetCapCny: latest.userBudgetCapCny,
              byConf: latest.byConf,
              customScheduleByConf: latest.customScheduleByConf,
              tripDateRangeByConf: latest.tripDateRangeByConf,
            },
          })
          .then((r) => (r.ok ? r.json() : null))
          .then((res) => {
            if (res && "savedAt" in res && typeof res.savedAt === "string") {
              setCloudSyncedAt(res.savedAt);
            }
          })
          .catch(() => {});

        // ONLY persist conference_workflows when substantive edit happened AND hydration lock is released!
        if (canAutoSaveWorkflow(latest, confId)) {
          fetch(`/api/workflows/${encodeURIComponent(confId)}`, {
            method: "PUT",
            credentials: "include",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({
              intent: {
                schoolId: latest.intent.schoolId,
                campusId: latest.intent.campusId,
                role: latest.intent.role,
                fundingMode: latest.intent.fundingMode,
                departCityCode: latest.intent.departCityCode,
                returnCityCode: latest.intent.returnCityCode,
                selectedHotelId: latest.selectedHotelId,
                selectedOutboundLegId: latest.selectedOutboundLegId,
                selectedReturnLegId: latest.selectedReturnLegId,
                nights: latest.nights,
                ...(latest.tripDateRangeByConf[confId]
                  ? {
                      checkinDate: latest.tripDateRangeByConf[confId]!.startDate,
                      checkoutDate: latest.tripDateRangeByConf[confId]!.endDate,
                    }
                  : {}),
                splitRoom: latest.splitRoom,
                roommatesCount: latest.roommatesCount,
                volunteerWaiver: latest.volunteerWaiver,
                allowanceMode: latest.allowanceMode,
                visaStatus: latest.visaStatus,
                customHotelNightlyCny: latest.customHotelNightlyCny,
                customFlightCny: latest.customFlightCny,
                customRegistrationCny: latest.customRegistrationCny,
                customVisaCny: latest.customVisaCny,
                customInsuranceCny: latest.customInsuranceCny,
                customLocalTransitCny: latest.customLocalTransitCny,
                customDailyAllowanceCny: latest.customDailyAllowanceCny,
                extraBufferCny: latest.extraBufferCny,
                grantOffsetCny: latest.grantOffsetCny,
                userBudgetCapCny: latest.userBudgetCapCny,
              },
              checkState: latest.checkState,
            }),
          }).catch(() => {});
        }
      }, 1200);
    });

    return () => {
      unsub();
      if (cloudTimer) window.clearTimeout(cloudTimer);
    };
  }, [auth.authenticated, auth.dbConfigured, auth.eduVerified, setCloudSyncedAt]);

  return <>{children}</>;
}

/**
 * Derived domain computations hook (memoized cleanly per subscriber).
 * Components needing single slices can also subscribe directly to `useTripStore(s => s.xxx)`.
 */
export function useTrip() {
  const queryClient = useQueryClient();

  const hydrated = useTripStore((s) => s.hydrated);
  const hasSavedPlan = useTripStore((s) => s.hasSavedPlan);
  const cloudSyncedAt = useTripStore((s) => s.cloudSyncedAt);
  const intent = useTripStore((s) => s.intent);
  const stageOverride = useTripStore((s) => s.stageOverride);
  const selectedOutboundLegId = useTripStore((s) => s.selectedOutboundLegId);
  const selectedReturnLegId = useTripStore((s) => s.selectedReturnLegId);
  const selectedHotelId = useTripStore((s) => s.selectedHotelId);
  const nights = useTripStore((s) => s.nights);
  const splitRoom = useTripStore((s) => s.splitRoom);
  const roommatesCount = useTripStore((s) => s.roommatesCount);
  const volunteerWaiver = useTripStore((s) => s.volunteerWaiver);
  const allowanceMode = useTripStore((s) => s.allowanceMode);
  const visaStatus = useTripStore((s) => s.visaStatus);
  const isPartyMember = useTripStore((s) => s.isPartyMember);
  const customHotelNightlyCny = useTripStore((s) => s.customHotelNightlyCny);
  const customFlightCny = useTripStore((s) => s.customFlightCny);
  const customRegistrationCny = useTripStore((s) => s.customRegistrationCny);
  const customVisaCny = useTripStore((s) => s.customVisaCny);
  const customInsuranceCny = useTripStore((s) => s.customInsuranceCny);
  const customLocalTransitCny = useTripStore((s) => s.customLocalTransitCny);
  const customDailyAllowanceCny = useTripStore((s) => s.customDailyAllowanceCny);
  const extraBufferCny = useTripStore((s) => s.extraBufferCny);
  const grantOffsetCny = useTripStore((s) => s.grantOffsetCny);
  const userBudgetCapCny = useTripStore((s) => s.userBudgetCapCny);
  const customScheduleByConf = useTripStore((s) => s.customScheduleByConf);
  const tripDateRangeByConf = useTripStore((s) => s.tripDateRangeByConf);
  const identity = useTripStore((s) => s.identity);
  const checkState = useTripStore((s) => s.checkState);
  const userMates = useTripStore((s) => s.userMates);
  const hiddenMateIds = useTripStore((s) => s.hiddenMateIds);
  const toast = useTripStore((s) => s.toast);
  const mapViewportMode = useTripStore((s) => s.mapViewportMode);
  const mapDirection = useTripStore((s) => s.mapDirection);
  const editingLeg = useTripStore((s) => s.editingLeg);

  const actions = useMemo(() => useTripStore.getState(), []);

  const ctx: DerivedContext = useMemo(() => inferContext(intent), [intent]);
  const activeStage = stageOverride ?? ctx.stageLens;

  const authQuery = useAuthQuery();
  const fxQuery = useFxQuery();
  const quotesQuery = useLiveQuotesQuery(intent.conferenceId, intent.departCityCode);
  const intelQuery = useDestinationIntelQuery(intent.conferenceId);
  const visaLiveQuery = useVisaLiveQuery(ctx.conference.countryCode);
  const matesQuery = useMatesQuery(intent.conferenceId);
  const surveyQuery = useSurveyQuery(intent.conferenceId);

  const auth: AuthSessionState = authQuery.data ?? DEFAULT_AUTH_STATE;
  const fxRates: FxRatesSnapshot = fxQuery.data ?? DEFAULT_FX_SNAPSHOT;
  const liveQuotes: LiveQuotesPayload | null = quotesQuery.data ?? null;
  const destinationIntel: DestinationIntelPayload | null = intelQuery.data ?? null;
  const visaLive: VisaLivePayload | null = visaLiveQuery.data ?? null;

  const routePlan: RoutePlanResult = useMemo(
    () => evaluateRoutes(ctx, intent.hkFeederVariant),
    [ctx, intent.hkFeederVariant]
  );
  const legPool: DirectionalLegPool = useMemo(() => evaluateDirectionalLegs(ctx), [ctx]);

  const selectedOutboundLeg: EvaluatedDirectionalLeg = useMemo(
    () => legPool.outboundLegs.find((l) => l.legId === selectedOutboundLegId) ?? legPool.outboundLegs[0]!,
    [legPool.outboundLegs, selectedOutboundLegId]
  );

  const selectedReturnLeg: EvaluatedDirectionalLeg = useMemo(() => {
    const explicit = legPool.returnLegs.find((l) => l.legId === selectedReturnLegId);
    if (explicit) return explicit;
    if (ctx.isOpenJaw) return legPool.returnLegs[0]!;
    return (
      legPool.returnLegs.find((l) => l.legId === selectedOutboundLeg.legId) ??
      legPool.returnLegs.find((l) => l.route.id === selectedOutboundLeg.route.id) ??
      legPool.returnLegs[0]!
    );
  }, [ctx.isOpenJaw, legPool.returnLegs, selectedOutboundLeg.legId, selectedOutboundLeg.route.id, selectedReturnLegId]);

  const composedTrip: ComposedTripPlan = useMemo(
    () => composeTripPlan(ctx, selectedOutboundLeg, selectedReturnLeg),
    [ctx, selectedOutboundLeg, selectedReturnLeg]
  );
  const selectedRoute: EvaluatedRoute = composedTrip.asEvaluatedRoute;

  const allAvailableHotels: HotelOption[] = useMemo(() => {
    const base = ctx.conference.hotels;
    if (!liveQuotes || liveQuotes.hotels.length === 0) return base;
    const baseById = new Map(base.map((h) => [h.id, h] as const));
    const usdRate = Math.max(0.1, fxRates.cnyPerUnit.USD);
    const merged: HotelOption[] = [];
    const seenIds = new Set<string>();
    for (const qh of liveQuotes.hotels) {
      if (seenIds.has(qh.hotelId)) continue;
      seenIds.add(qh.hotelId);
      const curated = baseById.get(qh.hotelId);
      if (curated) {
        merged.push(curated);
      } else {
        merged.push({
          id: qh.hotelId,
          name: qh.name,
          address: qh.address || `${ctx.conference.cityZh}会场周边`,
          phone: qh.phone,
          lat: qh.lat ?? ctx.conference.venueLat,
          lng: qh.lng ?? ctx.conference.venueLng,
          walkMeters: qh.walkMeters ?? Math.round((qh.walkMinutes ?? 8) * 78),
          walkMinutes: qh.walkMinutes ?? 8,
          commuteLabelZh: qh.commuteLabelZh,
          indoorConnected: false,
          avgNightlyUsd: Math.max(35, Math.round(qh.nightlyCnyRef / usdRate)),
          includesBreakfast: Boolean(qh.includesBreakfast),
          supportsSplitFolio: qh.supportsSplitFolio ?? true,
          freeCancelNoteZh: qh.freeCancelNoteZh ?? "请在预订页选「免费取消 + 到店付款」弹性房型",
          depositNoteZh: qh.depositNoteZh ?? "OpenStreetMap 实景定位 · 请在预订页核对实时押金规则",
          tier: (qh.walkMinutes ?? 10) <= 8 ? "conference_core" : "value_chain",
          prosZh: qh.prosZh ?? `OpenStreetMap 实景标注，距主会场步行约 ${qh.walkMinutes ?? 8} 分钟。`,
          consZh: "房价以预订平台实时报价为准。",
        });
      }
    }
    for (const b of base) {
      if (!seenIds.has(b.id)) merged.push(b);
    }
    return merged.length > 0 ? merged : base;
  }, [ctx.conference.cityZh, ctx.conference.hotels, ctx.conference.venueLat, ctx.conference.venueLng, fxRates.cnyPerUnit.USD, liveQuotes]);

  const selectedHotel: HotelOption = useMemo(
    () => allAvailableHotels.find((h) => h.id === selectedHotelId) ?? allAvailableHotels[0]!,
    [allAvailableHotels, selectedHotelId]
  );

  const budget: BudgetSummary = useMemo(() => {
    const visaGuide = resolveVisaGuide(ctx.conference.countryCode);
    const localCur = ctx.conference.localTransit.currency;
    const isDomesticOrHk = ctx.conference.countryCode === "CN" || ctx.conference.countryCode === "HK";
    return calculateBudget(ctx, {
      route: selectedRoute,
      hotel: selectedHotel,
      nights,
      splitRoom,
      roommatesCount,
      applyVolunteerWaiver: volunteerWaiver,
      allowanceMode,
      usdRate: fxRates.cnyPerUnit.USD,
      cadRate: fxRates.cnyPerUnit.CAD,
      localCurrencyRate: fxRates.cnyPerUnit[localCur] ?? fxRates.cnyPerUnit.USD,
      fxCnyPerUnit: fxRates.cnyPerUnit,
      visaRmb: visaLive ? visaLive.officialFeeCnyEst : visaGuide.feeRmbEstimate,
      visaStatus,
      insuranceRmb: isDomesticOrHk ? 0 : SCHENGEN_SET.has(ctx.conference.countryCode) ? 450 : 350,
      customHotelNightlyCny,
      customFlightCny,
      customRegistrationCny,
      customVisaCny,
      customInsuranceCny,
      customLocalTransitCny,
      customDailyAllowanceCny,
      extraBufferCny,
      grantOffsetCny,
      userBudgetCapCny,
    });
  }, [
    allowanceMode,
    ctx,
    customDailyAllowanceCny,
    customFlightCny,
    customHotelNightlyCny,
    customInsuranceCny,
    customLocalTransitCny,
    customRegistrationCny,
    customVisaCny,
    extraBufferCny,
    fxRates,
    grantOffsetCny,
    nights,
    roommatesCount,
    selectedHotel,
    selectedRoute,
    splitRoom,
    userBudgetCapCny,
    visaLive,
    visaStatus,
    volunteerWaiver,
  ]);

  const hydratedDocs: HydratedTemplates = useMemo(
    () => hydrateDocuments(ctx, selectedRoute, routePlan.routes, selectedHotel, identity),
    [ctx, identity, routePlan.routes, selectedHotel, selectedRoute]
  );

  const customScheduleSlots = useMemo(
    () => customScheduleByConf[intent.conferenceId] ?? [],
    [customScheduleByConf, intent.conferenceId]
  );

  const tripDateRange = useMemo<TripDateRange>(
    () =>
      tripDateRangeByConf[intent.conferenceId] ?? {
        startDate: ctx.conference.recommendedCheckin,
        endDate: ctx.conference.recommendedCheckout,
      },
    [ctx.conference.recommendedCheckin, ctx.conference.recommendedCheckout, intent.conferenceId, tripDateRangeByConf]
  );

  const hasCustomDateRange = Boolean(tripDateRangeByConf[intent.conferenceId]);

  const mates = useMemo(() => {
    const seen = new Set<string>();
    const combined: MateCardItem[] = [];
    const dbMates = matesQuery.data ?? [];
    for (const item of [...dbMates, ...userMates]) {
      if (hiddenMateIds[item.id] || seen.has(item.id)) continue;
      seen.add(item.id);
      combined.push(item);
    }
    return combined;
  }, [hiddenMateIds, matesQuery.data, userMates]);

  const surveyStats: SurveyStatsDto = surveyQuery.data ?? ctx.conference.surveyBaseline;

  const refreshAuth = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: ["auth-me"] });
  }, [queryClient]);

  const logout = useCallback(async () => {
    try {
      await api.auth.logout.$post();
      queryClient.setQueryData<AuthSessionState>(["auth-me"], {
        ...DEFAULT_AUTH_STATE,
        loaded: true,
        mailConfigured: auth.mailConfigured,
        dbConfigured: auth.dbConfigured,
      });
      queryClient.removeQueries({ queryKey: ["workflows"] });
      queryClient.removeQueries({ queryKey: ["my-squads"] });
      queryClient.removeQueries({ queryKey: ["match-profile"] });
      void queryClient.invalidateQueries({ queryKey: ["mates"] });
      actions.setCloudSyncedAt(null);
      actions.showToast("已退出高校邮箱登录");
    } catch {
      actions.showToast("退出登录请求失败，请稍后重试");
    }
  }, [actions, auth.dbConfigured, auth.mailConfigured, queryClient]);

  const refreshLiveQuotes = useCallback(async () => {
    await queryClient.invalidateQueries({
      queryKey: ["live-quotes", intent.conferenceId, intent.departCityCode],
    });
  }, [intent.conferenceId, intent.departCityCode, queryClient]);

  const refreshMates = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: ["mates", intent.conferenceId] });
  }, [intent.conferenceId, queryClient]);

  const syncReturnToOutbound = useCallback(() => {
    const matching =
      legPool.returnLegs.find((l) => l.legId === selectedOutboundLeg.legId) ??
      legPool.returnLegs.find((l) => l.route.id === selectedOutboundLeg.route.id);
    if (matching) actions.setSelectedReturnLegId(matching.legId);
  }, [actions, legPool.returnLegs, selectedOutboundLeg.legId, selectedOutboundLeg.route.id]);

  const setSelectedRouteId = useCallback(
    (routeId: string) => {
      const out = legPool.outboundLegs.find((l) => l.route.id === routeId || l.legId === routeId);
      const ret = legPool.returnLegs.find((l) => l.route.id === routeId || l.legId === routeId);
      if (out) actions.setSelectedOutboundLegId(out.legId);
      if (ret) actions.setSelectedReturnLegId(ret.legId);
    },
    [actions, legPool.outboundLegs, legPool.returnLegs]
  );

  const publishMate = useCallback(
    (item: MateCardItem) => {
      actions.addLocalMate(item);
      actions.showToast("已发布至认证组队广场", {
        label: "撤销发布",
        action: () => {
          actions.removeLocalMate(item.id);
          api.mates.$delete({ query: { id: item.id } }).catch(() => {});
        },
      });
    },
    [actions]
  );

  const removeMate = useCallback(
    (id: string) => {
      actions.hideMateOptimistically(id, true);
      const existingTimer = pendingDeleteTimers.get(id);
      if (existingTimer) window.clearTimeout(existingTimer);

      const timerId = window.setTimeout(() => {
        pendingDeleteTimers.delete(id);
        actions.removeLocalMate(id);
        api.mates
          .$delete({ query: { id } })
          .then(() => queryClient.invalidateQueries({ queryKey: ["mates", intent.conferenceId] }))
          .catch(() => {});
      }, 5200);
      pendingDeleteTimers.set(id, timerId);

      actions.showToast("已下架该组队卡片", {
        label: "撤销",
        action: () => {
          const pending = pendingDeleteTimers.get(id);
          if (pending) {
            window.clearTimeout(pending);
            pendingDeleteTimers.delete(id);
          }
          actions.hideMateOptimistically(id, false);
        },
      });
    },
    [actions, intent.conferenceId, queryClient]
  );

  const submitSurvey = useCallback(
    async (flightCny: number, hotelUsd: number, visaDays: number) => {
      try {
        const res = await api.survey.$post({
          json: {
            conferenceId: intent.conferenceId,
            originProvince: ctx.departCity.provinceZh,
            fundingMode: intent.fundingMode,
            flightRtCny: flightCny,
            hotelNightlyUsd: hotelUsd,
            visaDays,
          },
        });
        const data = await res.json();
        if (res.ok && data.ok && data.stats) {
          queryClient.setQueryData<SurveyStatsDto>(["survey", intent.conferenceId], data.stats);
          actions.showToast("匿名消费样本已写入数据库并刷新分布");
          return;
        }
      } catch {
        // Optimistic fallback
      }
      const n = surveyStats.sampleCount;
      queryClient.setQueryData<SurveyStatsDto>(["survey", intent.conferenceId], {
        sampleCount: n + 1,
        flightCny: {
          ...surveyStats.flightCny,
          p50: Math.round((surveyStats.flightCny.p50 * n + flightCny) / (n + 1)),
        },
        hotelUsd: {
          ...surveyStats.hotelUsd,
          p50: Math.round((surveyStats.hotelUsd.p50 * n + hotelUsd) / (n + 1)),
        },
        dailyLivingUsd: surveyStats.dailyLivingUsd,
        visaDays: {
          ...surveyStats.visaDays,
          p50: Math.round((surveyStats.visaDays.p50 * n + visaDays) / (n + 1)),
        },
      });
      actions.showToast("匿名消费样本已计入基准分布");
    },
    [actions, ctx.departCity.provinceZh, intent.conferenceId, intent.fundingMode, queryClient, surveyStats]
  );

  return {
    hydrated,
    hasSavedPlan,
    markPlanStarted: actions.markPlanStarted,
    auth,
    refreshAuth,
    logout,
    cloudSyncedAt,
    fxRates,
    liveQuotes,
    destinationIntel,
    visaLive,
    quotesLoading: quotesQuery.isLoading,
    refreshLiveQuotes,
    customHotelNightlyCny,
    setCustomHotelNightlyCny: actions.setCustomHotelNightlyCny,
    customFlightCny,
    setCustomFlightCny: actions.setCustomFlightCny,
    customRegistrationCny,
    setCustomRegistrationCny: actions.setCustomRegistrationCny,
    customVisaCny,
    setCustomVisaCny: actions.setCustomVisaCny,
    customInsuranceCny,
    setCustomInsuranceCny: actions.setCustomInsuranceCny,
    customLocalTransitCny,
    setCustomLocalTransitCny: actions.setCustomLocalTransitCny,
    customDailyAllowanceCny,
    setCustomDailyAllowanceCny: actions.setCustomDailyAllowanceCny,
    extraBufferCny,
    setExtraBufferCny: actions.setExtraBufferCny,
    grantOffsetCny,
    setGrantOffsetCny: actions.setGrantOffsetCny,
    userBudgetCapCny,
    setUserBudgetCapCny: actions.setUserBudgetCapCny,
    resetCustomBudgetOverrides: actions.resetCustomBudgetOverrides,
    roommatesCount,
    setRoommatesCount: actions.setRoommatesCount,
    customScheduleSlots,
    tripDateRange,
    tripDateRangeByConf,
    hasCustomDateRange,
    addCustomScheduleSlot: actions.addCustomScheduleSlot,
    addBatchScheduleSlots: actions.addBatchScheduleSlots,
    removeCustomScheduleSlot: actions.removeCustomScheduleSlot,
    removeCustomScheduleSlotByPoiId: actions.removeCustomScheduleSlotByPoiId,
    reorderDayScheduleSlots: actions.reorderDayScheduleSlots,
    setTripDateRange: actions.setTripDateRange,
    adjustTripDays: actions.adjustTripDays,
    resetTripDateRange: actions.resetTripDateRange,
    intent,
    updateIntent: actions.updateIntent,
    selectUniversity: actions.selectUniversity,
    selectCampus: actions.selectCampus,
    ctx,
    activeStage,
    setStageOverride: actions.setStageOverride,
    routePlan,
    legPool,
    selectedOutboundLeg,
    selectedReturnLeg,
    setSelectedOutboundLegId: actions.setSelectedOutboundLegId,
    setSelectedReturnLegId: actions.setSelectedReturnLegId,
    syncReturnToOutbound,
    composedTrip,
    selectedRoute,
    setSelectedRouteId,
    allAvailableHotels,
    selectedHotel,
    setSelectedHotelId: actions.setSelectedHotelId,
    nights,
    setNights: actions.setNights,
    splitRoom,
    setSplitRoom: actions.setSplitRoom,
    volunteerWaiver,
    setVolunteerWaiver: actions.setVolunteerWaiver,
    allowanceMode,
    setAllowanceMode: actions.setAllowanceMode,
    visaStatus,
    setVisaStatus: actions.setVisaStatus,
    isPartyMember,
    setIsPartyMember: actions.setIsPartyMember,
    clearLocalPlan: actions.clearLocalPlan,
    budget,
    identity,
    updateIdentity: actions.updateIdentity,
    hydratedDocs,
    checkState,
    toggleCheck: actions.toggleCheck,
    mates,
    refreshMates,
    publishMate,
    removeMate,
    surveyStats,
    submitSurvey,
    toast,
    showToast: actions.showToast,
    dismissToast: actions.dismissToast,
    pauseToast: actions.pauseToast,
    resumeToast: actions.resumeToast,
    mapViewportMode,
    setMapViewportMode: actions.setMapViewportMode,
    mapDirection,
    setMapDirection: actions.setMapDirection,
    editingLeg,
    setEditingLeg: actions.setEditingLeg,
  };
}
