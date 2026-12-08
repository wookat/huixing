"use client";

import { create } from "zustand";
import {
  UserIntentSchema,
  type AllowanceMode,
  type ConferenceVisaStatus,
  type HydrationIdentity,
  type StageLens,
  type UserIntent,
} from "@anchorpass/domain";
import {
  CCF_CATALOG,
  CONFERENCES,
  findChinaCity,
  resolveConferencePlaybook,
  resolvePolicy,
  resolveUniversityCampus,
  type ResearchTrackId,
} from "@anchorpass/playbooks";

import type {
  HelpDirection,
  JoinMode,
  MatePostMemberBubble,
  MatePostType,
  SchoolScope,
  SquadStatus,
} from "@anchorpass/server/types";
import type { SocialVibe } from "@anchorpass/domain";

export interface CustomScheduleSlot {
  id: string;
  dayKey: string;
  timeLabel: string;
  category: "conference" | "transit" | "food" | "sightseeing" | "mates";
  textZh: string;
  poiId?: string;
  nameZh?: string;
  lat?: number;
  lng?: number;
  areaZh?: string;
  durationMins?: number;
  ticketZh?: string;
  transitZh?: string;
}

export interface TripDateRange {
  startDate: string;
  endDate: string;
}

export interface ConferenceTripBucket {
  selectedHotelId: string;
  selectedOutboundLegId: string;
  selectedReturnLegId: string;
  nights: number;
  splitRoom: boolean;
  roommatesCount: number;
  volunteerWaiver: boolean;
  allowanceMode: AllowanceMode;
  visaStatus: ConferenceVisaStatus;
  customHotelNightlyCny: number | null;
  customFlightCny: number | null;
  customRegistrationCny: number | null;
  customVisaCny: number | null;
  customInsuranceCny: number | null;
  customLocalTransitCny: number | null;
  customDailyAllowanceCny: number | null;
  extraBufferCny: number | null;
  grantOffsetCny: number | null;
  userBudgetCapCny: number | null;
}

export function canAutoSaveWorkflow(
  state: Pick<TripStoreState, "hydrated" | "hydratingConfId" | "hasSubstantiveEditByConf">,
  confId: string
): boolean {
  return Boolean(state.hydrated && state.hydratingConfId !== confId && state.hasSubstantiveEditByConf[confId]);
}

export interface MateCardItem {
  id: string;
  isDemo: boolean;
  isOwner?: boolean;
  name: string;
  schoolShortZh: string;
  eduDomainHint?: string;
  verifiedLabelZh: string;
  paperVerified?: boolean;
  trackId: ResearchTrackId;
  trackLabelZh: string;
  tags: string[];
  gender: "M" | "F" | "U";
  postType: MatePostType;
  channel?: "companions" | "mutual_aid";
  helpDirection?: HelpDirection;
  schoolScope?: SchoolScope;
  sameSchoolOnly?: boolean;
  titleZh?: string;
  compensationNoteZh?: string;
  checkin: string;
  checkout: string;
  needSplitFolio: boolean;
  habitZh: string;
  routeHintZh: string;
  noteZh: string;
  squadTags?: string[];
  maxMembers?: number;
  maleQuota?: number;
  femaleQuota?: number;
  anyQuota?: number;
  filledCount?: number;
  filledMale?: number;
  filledFemale?: number;
  filledAny?: number;
  slotSummaryZh?: string;
  joinMode?: JoinMode;
  status?: SquadStatus;
  authorPerks?: string[];
  wantedPerks?: string[];
  socialVibe?: SocialVibe;
  departCityCode?: string | null;
  announcement?: string;
  memberSummaries?: MatePostMemberBubble[];
  viewerIsMember?: boolean;
  slotEligible?: boolean;
  matchReasonsZh?: string[];
  isRecommended?: boolean;
}

export interface ToastItem {
  id: string;
  message: string;
  undoLabel?: string;
  onUndo?: () => void;
  actionLabel?: string;
  actionHref?: string;
}

export interface ToastOptions {
  label?: string;
  action?: () => void;
  actionLabel?: string;
  actionHref?: string;
}

export const STORAGE_KEY = "anchorpass_state_v1";

export const VALID_CONF_IDS = new Set([
  ...CONFERENCES.map((c) => c.id),
  ...CCF_CATALOG.map((c) => c.id),
]);

export const DEFAULT_INTENT: UserIntent = UserIntentSchema.parse({
  schoolId: "cn-mof-default",
  role: "master",
  conferenceId: "aaai-2027",
  fundingMode: "reimbursed",
  visasHeld: [],
  departCityCode: "CN-BJ",
  returnCityCode: "CN-BJ",
  priority: "compliant",
  hkFeederVariant: "direct_rail",
});

export const EMPTY_IDENTITY: HydrationIdentity = {
  fullNameZh: "",
  fullNameEn: "",
  paperId: "",
  paperTitle: "",
  advisorName: "",
  grantCode: "",
};

let toastSeq = 0;
let toastTimer: number | null = null;
let toastDuration = 3200;

export interface TripStoreState {
  hydrated: boolean;
  hasSavedPlan: boolean;
  cloudSyncedAt: string | null;
  intent: UserIntent;
  stageOverride: StageLens | null;
  selectedOutboundLegId: string;
  selectedReturnLegId: string;
  selectedHotelId: string;
  nights: number;
  splitRoom: boolean;
  roommatesCount: number;
  volunteerWaiver: boolean;
  allowanceMode: AllowanceMode;
  visaStatus: ConferenceVisaStatus;
  isPartyMember: boolean;
  customHotelNightlyCny: number | null;
  customFlightCny: number | null;
  customRegistrationCny: number | null;
  customVisaCny: number | null;
  customInsuranceCny: number | null;
  customLocalTransitCny: number | null;
  customDailyAllowanceCny: number | null;
  extraBufferCny: number | null;
  grantOffsetCny: number | null;
  userBudgetCapCny: number | null;
  byConf: Record<string, ConferenceTripBucket>;
  hydratingConfId: string | null;
  hasSubstantiveEditByConf: Record<string, boolean>;
  customScheduleByConf: Record<string, CustomScheduleSlot[]>;
  tripDateRangeByConf: Record<string, TripDateRange>;
  identity: HydrationIdentity;
  checkState: Record<string, boolean>;
  userMates: MateCardItem[];
  hiddenMateIds: Record<string, boolean>;
  toast: ToastItem | null;
  mapViewportMode: "auto" | "global" | "domestic" | "local";
  mapDirection: "both" | "outbound" | "return";
  editingLeg: "outbound" | "return";

  // Actions
  hydrateFromStorage: () => void;
  applyCloudSnapshot: (state: Record<string, unknown>, updatedAt: string | null) => void;
  setHydratingConfId: (confId: string | null) => void;
  markConferenceSubstantiveEdit: (confId?: string) => void;
  applyConferenceWorkflow: (
    confId: string,
    wf: {
      intent?: Record<string, unknown>;
      checkState?: Record<string, boolean>;
      milestones?: Record<string, { done?: boolean }>;
    }
  ) => void;
  setCloudSyncedAt: (iso: string | null) => void;
  markPlanStarted: () => void;
  updateIntent: (patch: Partial<UserIntent>) => void;
  selectUniversity: (schoolId: string, options?: { bindCity?: boolean; campusId?: string }) => void;
  selectCampus: (campusId: string, options?: { bindCity?: boolean }) => void;
  setStageOverride: (stage: StageLens | null) => void;
  setSelectedOutboundLegId: (legId: string) => void;
  setSelectedReturnLegId: (legId: string) => void;
  setSelectedHotelId: (hotelId: string) => void;
  setNights: (n: number) => void;
  setSplitRoom: (v: boolean) => void;
  setRoommatesCount: (n: number) => void;
  setVolunteerWaiver: (v: boolean) => void;
  setAllowanceMode: (m: AllowanceMode) => void;
  setVisaStatus: (status: ConferenceVisaStatus, targetConfId?: string) => void;
  setIsPartyMember: (v: boolean) => void;
  setCustomHotelNightlyCny: (v: number | null) => void;
  setCustomFlightCny: (v: number | null) => void;
  setCustomRegistrationCny: (v: number | null) => void;
  setCustomVisaCny: (v: number | null) => void;
  setCustomInsuranceCny: (v: number | null) => void;
  setCustomLocalTransitCny: (v: number | null) => void;
  setCustomDailyAllowanceCny: (v: number | null) => void;
  setExtraBufferCny: (v: number | null) => void;
  setGrantOffsetCny: (v: number | null) => void;
  setUserBudgetCapCny: (v: number | null) => void;
  resetCustomBudgetOverrides: () => void;
  addCustomScheduleSlot: (slot: Omit<CustomScheduleSlot, "id">, toastMessage?: string) => void;
  addBatchScheduleSlots: (slots: Array<Omit<CustomScheduleSlot, "id">>, toastMessage?: string) => void;
  removeCustomScheduleSlot: (id: string) => void;
  removeCustomScheduleSlotByPoiId: (poiId: string) => void;
  reorderDayScheduleSlots: (dayKey: string, orderedSlotIds: string[]) => void;
  setTripDateRange: (startDate: string, endDate: string, targetConfId?: string) => void;
  adjustTripDays: (
    edge: "prepend" | "append",
    deltaDays: number,
    fallbackStart: string,
    fallbackEnd: string
  ) => void;
  resetTripDateRange: (targetConfId?: string) => void;
  updateIdentity: (patch: Partial<HydrationIdentity>) => void;
  toggleCheck: (key: string) => void;
  addLocalMate: (item: MateCardItem) => void;
  removeLocalMate: (id: string) => void;
  hideMateOptimistically: (id: string, hidden: boolean) => void;
  clearLocalPlan: () => void;
  showToast: (message: string, opts?: ToastOptions) => void;
  dismissToast: () => void;
  pauseToast: () => void;
  resumeToast: () => void;
  setMapViewportMode: (m: "auto" | "global" | "domestic" | "local") => void;
  setMapDirection: (d: "both" | "outbound" | "return") => void;
  setEditingLeg: (leg: "outbound" | "return") => void;
}

function parseNonNegNum(val: unknown): number | null {
  return typeof val === "number" && Number.isFinite(val) && val >= 0 ? Math.round(val) : null;
}

function parseRoommates(val: unknown, splitFallback: boolean): number {
  if (typeof val === "number" && Number.isFinite(val) && val >= 1 && val <= 4) {
    return Math.round(val);
  }
  return splitFallback ? 2 : 1;
}

function parseVisaStatus(val: unknown): ConferenceVisaStatus {
  return val === "approved" ? "approved" : "not_ready";
}

function serializeLocalSnapshot(s: TripStoreState) {
  return {
    planStarted: true,
    intent: s.intent,
    identity: s.identity,
    checkState: s.checkState,
    userMates: s.userMates,
    splitRoom: s.splitRoom,
    roommatesCount: s.roommatesCount,
    nights: s.nights,
    volunteerWaiver: s.volunteerWaiver,
    allowanceMode: s.allowanceMode,
    visaStatus: s.visaStatus,
    isPartyMember: s.isPartyMember,
    selectedHotelId: s.selectedHotelId,
    selectedOutboundLegId: s.selectedOutboundLegId,
    selectedReturnLegId: s.selectedReturnLegId,
    customHotelNightlyCny: s.customHotelNightlyCny,
    customFlightCny: s.customFlightCny,
    customRegistrationCny: s.customRegistrationCny,
    customVisaCny: s.customVisaCny,
    customInsuranceCny: s.customInsuranceCny,
    customLocalTransitCny: s.customLocalTransitCny,
    customDailyAllowanceCny: s.customDailyAllowanceCny,
    extraBufferCny: s.extraBufferCny,
    grantOffsetCny: s.grantOffsetCny,
    userBudgetCapCny: s.userBudgetCapCny,
    byConf: s.byConf,
    hasSubstantiveEditByConf: s.hasSubstantiveEditByConf,
    customScheduleByConf: s.customScheduleByConf,
    tripDateRangeByConf: s.tripDateRangeByConf,
  };
}

function captureCurrentBucket(s: TripStoreState): ConferenceTripBucket {
  return {
    selectedHotelId: s.selectedHotelId,
    selectedOutboundLegId: s.selectedOutboundLegId,
    selectedReturnLegId: s.selectedReturnLegId,
    nights: s.nights,
    splitRoom: s.splitRoom,
    roommatesCount: s.roommatesCount,
    volunteerWaiver: s.volunteerWaiver,
    allowanceMode: s.allowanceMode,
    visaStatus: s.visaStatus,
    customHotelNightlyCny: s.customHotelNightlyCny,
    customFlightCny: s.customFlightCny,
    customRegistrationCny: s.customRegistrationCny,
    customVisaCny: s.customVisaCny,
    customInsuranceCny: s.customInsuranceCny,
    customLocalTransitCny: s.customLocalTransitCny,
    customDailyAllowanceCny: s.customDailyAllowanceCny,
    extraBufferCny: s.extraBufferCny,
    grantOffsetCny: s.grantOffsetCny,
    userBudgetCapCny: s.userBudgetCapCny,
  };
}

function makeDefaultBucket(confId: string, fallback: Pick<TripStoreState, "splitRoom" | "allowanceMode">): ConferenceTripBucket {
  const conf = resolveConferencePlaybook(confId);
  return {
    selectedHotelId: conf.hotels[0]?.id ?? "",
    selectedOutboundLegId: "",
    selectedReturnLegId: "",
    nights: conf.defaultNights,
    splitRoom: fallback.splitRoom,
    roommatesCount: fallback.splitRoom ? 2 : 1,
    volunteerWaiver: false,
    allowanceMode: fallback.allowanceMode,
    visaStatus: "not_ready",
    customHotelNightlyCny: null,
    customFlightCny: null,
    customRegistrationCny: null,
    customVisaCny: null,
    customInsuranceCny: null,
    customLocalTransitCny: null,
    customDailyAllowanceCny: null,
    extraBufferCny: null,
    grantOffsetCny: null,
    userBudgetCapCny: null,
  };
}

export function persistTripStoreToLocalStorage(s: TripStoreState) {
  if (!s.hydrated || !s.hasSavedPlan || typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(serializeLocalSnapshot(s)));
  } catch {
    // Ignore storage quota errors
  }
}

export const useTripStore = create<TripStoreState>((set, get) => {
  const scheduleDismiss = (id: string, ms: number) => {
    if (typeof window === "undefined") return;
    if (toastTimer) window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      toastTimer = null;
      if (get().toast?.id === id) set({ toast: null });
    }, ms);
  };

  return {
    hydrated: false,
    hasSavedPlan: false,
    cloudSyncedAt: null,
    intent: DEFAULT_INTENT,
    stageOverride: null,
    selectedOutboundLegId: "",
    selectedReturnLegId: "",
    selectedHotelId: "le-dauphin",
    nights: 9,
    splitRoom: false,
    roommatesCount: 1,
    volunteerWaiver: false,
    allowanceMode: "student_half",
    visaStatus: "not_ready",
    isPartyMember: false,
    customHotelNightlyCny: null,
    customFlightCny: null,
    customRegistrationCny: null,
    customVisaCny: null,
    customInsuranceCny: null,
    customLocalTransitCny: null,
    customDailyAllowanceCny: null,
    extraBufferCny: null,
    grantOffsetCny: null,
    userBudgetCapCny: null,
    byConf: {},
    hydratingConfId: null,
    hasSubstantiveEditByConf: {},
    customScheduleByConf: {},
    tripDateRangeByConf: {},
    identity: EMPTY_IDENTITY,
    checkState: {},
    userMates: [],
    hiddenMateIds: {},
    toast: null,
    mapViewportMode: "auto",
    mapDirection: "both",
    editingLeg: "outbound",

    hydrateFromStorage: () => {
      if (get().hydrated || typeof window === "undefined") return;
      try {
        const urlMatch = window.location.pathname.match(/^\/c\/([^/]+)/);
        const urlConf = urlMatch?.[1];
        const hasValidUrlConf = Boolean(urlConf && VALID_CONF_IDS.has(urlConf));
        const saved = window.localStorage.getItem(STORAGE_KEY);

        if (saved) {
          const parsed = JSON.parse(saved);
          const confChangedByUrl = Boolean(
            hasValidUrlConf && urlConf && parsed.intent?.conferenceId !== urlConf
          );

          let nextIntent = DEFAULT_INTENT;
          if (parsed.intent) {
            const safeDepart = findChinaCity(parsed.intent.departCityCode || "CN-BJ").code;
            const safeReturn = findChinaCity(parsed.intent.returnCityCode || safeDepart).code;
            nextIntent = {
              ...DEFAULT_INTENT,
              ...parsed.intent,
              departCityCode: safeDepart,
              returnCityCode: safeReturn,
              ...(hasValidUrlConf && urlConf ? { conferenceId: urlConf } : {}),
            };
          } else if (hasValidUrlConf && urlConf) {
            nextIntent = { ...DEFAULT_INTENT, conferenceId: urlConf };
          }

          const targetConf = resolveConferencePlaybook(nextIntent.conferenceId);
          const nextAllowance: AllowanceMode =
            parsed.allowanceMode === "lean" ||
            parsed.allowanceMode === "official_cap" ||
            parsed.allowanceMode === "student_half" ||
            parsed.allowanceMode === "none_stipend"
              ? parsed.allowanceMode
              : "student_half";

          const parsedSplit = typeof parsed.splitRoom === "boolean" ? parsed.splitRoom : false;
          const parsedRoommates = parseRoommates(parsed.roommatesCount, parsedSplit);
          const storedByConf =
            parsed.byConf && typeof parsed.byConf === "object"
              ? (parsed.byConf as Record<string, Partial<ConferenceTripBucket>>)
              : {};
          const restoredForUrl = confChangedByUrl ? storedByConf[nextIntent.conferenceId] : undefined;

          set({
            hydrated: true,
            hasSavedPlan: Boolean(parsed.planStarted || parsed.intent),
            intent: nextIntent,
            identity: parsed.identity ? { ...EMPTY_IDENTITY, ...parsed.identity } : EMPTY_IDENTITY,
            checkState: parsed.checkState && typeof parsed.checkState === "object" ? parsed.checkState : {},
            userMates: Array.isArray(parsed.userMates) ? parsed.userMates : [],
            splitRoom: restoredForUrl?.splitRoom ?? parsedSplit,
            roommatesCount: restoredForUrl
              ? parseRoommates(restoredForUrl.roommatesCount, Boolean(restoredForUrl.splitRoom))
              : parsedRoommates,
            volunteerWaiver:
              restoredForUrl?.volunteerWaiver ??
              (typeof parsed.volunteerWaiver === "boolean" ? parsed.volunteerWaiver : false),
            allowanceMode: restoredForUrl?.allowanceMode ?? nextAllowance,
            visaStatus: confChangedByUrl
              ? parseVisaStatus(restoredForUrl?.visaStatus)
              : parseVisaStatus(parsed.visaStatus),
            isPartyMember: typeof parsed.isPartyMember === "boolean" ? parsed.isPartyMember : false,
            userBudgetCapCny: confChangedByUrl
              ? (typeof restoredForUrl?.userBudgetCapCny === "number" && restoredForUrl.userBudgetCapCny > 0
                  ? restoredForUrl.userBudgetCapCny
                  : null)
              : typeof parsed.userBudgetCapCny === "number" && parsed.userBudgetCapCny > 0
                ? parsed.userBudgetCapCny
                : null,
            customScheduleByConf:
              parsed.customScheduleByConf && typeof parsed.customScheduleByConf === "object"
                ? (parsed.customScheduleByConf as Record<string, CustomScheduleSlot[]>)
                : {},
            tripDateRangeByConf:
              parsed.tripDateRangeByConf && typeof parsed.tripDateRangeByConf === "object"
                ? (parsed.tripDateRangeByConf as Record<string, TripDateRange>)
                : {},
            nights: confChangedByUrl
              ? (restoredForUrl?.nights ?? targetConf.defaultNights)
              : typeof parsed.nights === "number" && parsed.nights >= 1 && parsed.nights <= 30
                ? parsed.nights
                : targetConf.defaultNights,
            selectedHotelId: confChangedByUrl
              ? (restoredForUrl?.selectedHotelId || targetConf.hotels[0]?.id || "")
              : typeof parsed.selectedHotelId === "string"
                ? parsed.selectedHotelId
                : (targetConf.hotels[0]?.id ?? ""),
            selectedOutboundLegId: confChangedByUrl
              ? (restoredForUrl?.selectedOutboundLegId ?? "")
              : typeof parsed.selectedOutboundLegId === "string"
                ? parsed.selectedOutboundLegId
                : "",
            selectedReturnLegId: confChangedByUrl
              ? (restoredForUrl?.selectedReturnLegId ?? "")
              : typeof parsed.selectedReturnLegId === "string"
                ? parsed.selectedReturnLegId
                : "",
            customHotelNightlyCny: confChangedByUrl
              ? parseNonNegNum(restoredForUrl?.customHotelNightlyCny)
              : parseNonNegNum(parsed.customHotelNightlyCny),
            customFlightCny: confChangedByUrl
              ? parseNonNegNum(restoredForUrl?.customFlightCny)
              : parseNonNegNum(parsed.customFlightCny),
            customRegistrationCny: confChangedByUrl
              ? parseNonNegNum(restoredForUrl?.customRegistrationCny)
              : parseNonNegNum(parsed.customRegistrationCny),
            customVisaCny: confChangedByUrl
              ? parseNonNegNum(restoredForUrl?.customVisaCny)
              : parseNonNegNum(parsed.customVisaCny),
            customInsuranceCny: confChangedByUrl
              ? parseNonNegNum(restoredForUrl?.customInsuranceCny)
              : parseNonNegNum(parsed.customInsuranceCny),
            customLocalTransitCny: confChangedByUrl
              ? parseNonNegNum(restoredForUrl?.customLocalTransitCny)
              : parseNonNegNum(parsed.customLocalTransitCny),
            customDailyAllowanceCny: confChangedByUrl
              ? parseNonNegNum(restoredForUrl?.customDailyAllowanceCny)
              : parseNonNegNum(parsed.customDailyAllowanceCny),
            extraBufferCny: confChangedByUrl
              ? parseNonNegNum(restoredForUrl?.extraBufferCny)
              : parseNonNegNum(parsed.extraBufferCny),
            grantOffsetCny: confChangedByUrl
              ? parseNonNegNum(restoredForUrl?.grantOffsetCny)
              : parseNonNegNum(parsed.grantOffsetCny),
            byConf: parsed.byConf && typeof parsed.byConf === "object" ? (parsed.byConf as Record<string, ConferenceTripBucket>) : {},
            hasSubstantiveEditByConf:
              parsed.hasSubstantiveEditByConf && typeof parsed.hasSubstantiveEditByConf === "object"
                ? (parsed.hasSubstantiveEditByConf as Record<string, boolean>)
                : {},
          });
          return;
        }

        if (hasValidUrlConf && urlConf) {
          const conf = resolveConferencePlaybook(urlConf);
          set({
            hydrated: true,
            intent: { ...DEFAULT_INTENT, conferenceId: urlConf },
            nights: conf.defaultNights,
            selectedHotelId: conf.hotels[0]?.id ?? "",
          });
          return;
        }
      } catch {
        // Ignore unavailable localStorage
      }
      set({ hydrated: true });
    },

    applyCloudSnapshot: (st, updatedAt) => {
      const curr = get();
      const urlMatch = typeof window !== "undefined" ? window.location.pathname.match(/^\/c\/([^/]+)/) : null;
      const urlConf = urlMatch?.[1];
      const hasValidUrlConf = Boolean(urlConf && VALID_CONF_IDS.has(urlConf));
      const remoteIntent = st.intent && typeof st.intent === "object" ? (st.intent as Partial<UserIntent>) : null;
      const confChangedByUrl = Boolean(hasValidUrlConf && urlConf && remoteIntent?.conferenceId !== urlConf);

      const nextIntent: UserIntent = remoteIntent
        ? {
            ...curr.intent,
            ...remoteIntent,
            departCityCode: findChinaCity(remoteIntent.departCityCode || "CN-BJ").code,
            returnCityCode: findChinaCity(remoteIntent.returnCityCode || remoteIntent.departCityCode || "CN-BJ").code,
            ...(hasValidUrlConf && urlConf ? { conferenceId: urlConf } : {}),
          }
        : curr.intent;

      const targetConf = resolveConferencePlaybook(nextIntent.conferenceId);

      set({
        hasSavedPlan: true,
        cloudSyncedAt: updatedAt,
        intent: nextIntent,
        identity:
          st.identity && typeof st.identity === "object"
            ? { ...curr.identity, ...(st.identity as Partial<HydrationIdentity>) }
            : curr.identity,
        checkState:
          st.checkState && typeof st.checkState === "object"
            ? (st.checkState as Record<string, boolean>)
            : curr.checkState,
        splitRoom: typeof st.splitRoom === "boolean" ? st.splitRoom : curr.splitRoom,
        roommatesCount: parseRoommates(
          st.roommatesCount,
          typeof st.splitRoom === "boolean" ? st.splitRoom : curr.splitRoom
        ),
        volunteerWaiver: typeof st.volunteerWaiver === "boolean" ? st.volunteerWaiver : curr.volunteerWaiver,
        allowanceMode:
          st.allowanceMode === "lean" ||
          st.allowanceMode === "official_cap" ||
          st.allowanceMode === "student_half" ||
          st.allowanceMode === "none_stipend"
            ? st.allowanceMode
            : curr.allowanceMode,
        visaStatus: confChangedByUrl
          ? parseVisaStatus(
              (st.byConf as Record<string, Partial<ConferenceTripBucket>> | undefined)?.[nextIntent.conferenceId]
                ?.visaStatus
            )
          : st.visaStatus === "approved" || st.visaStatus === "not_ready"
            ? st.visaStatus
            : curr.visaStatus,
        isPartyMember: typeof st.isPartyMember === "boolean" ? st.isPartyMember : curr.isPartyMember,
        nights: confChangedByUrl
          ? targetConf.defaultNights
          : typeof st.nights === "number" && st.nights >= 1 && st.nights <= 30
            ? st.nights
            : curr.nights,
        selectedHotelId: confChangedByUrl
          ? (targetConf.hotels[0]?.id ?? "")
          : typeof st.selectedHotelId === "string"
            ? st.selectedHotelId
            : curr.selectedHotelId,
        selectedOutboundLegId: confChangedByUrl
          ? ""
          : typeof st.selectedOutboundLegId === "string"
            ? st.selectedOutboundLegId
            : curr.selectedOutboundLegId,
        selectedReturnLegId: confChangedByUrl
          ? ""
          : typeof st.selectedReturnLegId === "string"
            ? st.selectedReturnLegId
            : curr.selectedReturnLegId,
        customHotelNightlyCny:
          !confChangedByUrl && parseNonNegNum(st.customHotelNightlyCny) !== null
            ? parseNonNegNum(st.customHotelNightlyCny)
            : curr.customHotelNightlyCny,
        customFlightCny:
          !confChangedByUrl && parseNonNegNum(st.customFlightCny) !== null
            ? parseNonNegNum(st.customFlightCny)
            : curr.customFlightCny,
        customRegistrationCny:
          !confChangedByUrl && parseNonNegNum(st.customRegistrationCny) !== null
            ? parseNonNegNum(st.customRegistrationCny)
            : curr.customRegistrationCny,
        customVisaCny:
          !confChangedByUrl && parseNonNegNum(st.customVisaCny) !== null
            ? parseNonNegNum(st.customVisaCny)
            : curr.customVisaCny,
        customInsuranceCny:
          !confChangedByUrl && parseNonNegNum(st.customInsuranceCny) !== null
            ? parseNonNegNum(st.customInsuranceCny)
            : curr.customInsuranceCny,
        customLocalTransitCny:
          !confChangedByUrl && parseNonNegNum(st.customLocalTransitCny) !== null
            ? parseNonNegNum(st.customLocalTransitCny)
            : curr.customLocalTransitCny,
        customDailyAllowanceCny:
          !confChangedByUrl && parseNonNegNum(st.customDailyAllowanceCny) !== null
            ? parseNonNegNum(st.customDailyAllowanceCny)
            : curr.customDailyAllowanceCny,
        extraBufferCny:
          !confChangedByUrl && parseNonNegNum(st.extraBufferCny) !== null
            ? parseNonNegNum(st.extraBufferCny)
            : curr.extraBufferCny,
        grantOffsetCny:
          !confChangedByUrl && parseNonNegNum(st.grantOffsetCny) !== null
            ? parseNonNegNum(st.grantOffsetCny)
            : curr.grantOffsetCny,
        userBudgetCapCny:
          typeof st.userBudgetCapCny === "number" && st.userBudgetCapCny > 0
            ? st.userBudgetCapCny
            : curr.userBudgetCapCny,
        byConf:
          st.byConf && typeof st.byConf === "object"
            ? { ...curr.byConf, ...(st.byConf as Record<string, ConferenceTripBucket>) }
            : curr.byConf,
        customScheduleByConf:
          st.customScheduleByConf && typeof st.customScheduleByConf === "object"
            ? (st.customScheduleByConf as Record<string, CustomScheduleSlot[]>)
            : curr.customScheduleByConf,
        tripDateRangeByConf:
          st.tripDateRangeByConf && typeof st.tripDateRangeByConf === "object"
            ? (st.tripDateRangeByConf as Record<string, TripDateRange>)
            : curr.tripDateRangeByConf,
      });
    },

    setHydratingConfId: (hydratingConfId) => set({ hydratingConfId }),

    markConferenceSubstantiveEdit: (confId) =>
      set((s) => {
        const targetId = confId || s.intent.conferenceId;
        return {
          hasSavedPlan: true,
          hasSubstantiveEditByConf: { ...s.hasSubstantiveEditByConf, [targetId]: true },
          byConf: { ...s.byConf, [targetId]: captureCurrentBucket(s) },
        };
      }),

    applyConferenceWorkflow: (confId, wf) => {
      const s = get();
      const base = s.byConf[confId] ?? makeDefaultBucket(confId, s);
      const wi = wf.intent ?? {};
      const nextSplit = typeof wi.splitRoom === "boolean" ? wi.splitRoom : base.splitRoom;
      const nextBucket: ConferenceTripBucket = {
        selectedHotelId: typeof wi.selectedHotelId === "string" ? wi.selectedHotelId : base.selectedHotelId,
        selectedOutboundLegId:
          typeof wi.selectedOutboundLegId === "string" ? wi.selectedOutboundLegId : base.selectedOutboundLegId,
        selectedReturnLegId:
          typeof wi.selectedReturnLegId === "string" ? wi.selectedReturnLegId : base.selectedReturnLegId,
        nights:
          typeof wi.nights === "number" && wi.nights >= 1 && wi.nights <= 30 ? Math.round(wi.nights) : base.nights,
        splitRoom: nextSplit,
        roommatesCount: parseRoommates(wi.roommatesCount, nextSplit),
        volunteerWaiver: typeof wi.volunteerWaiver === "boolean" ? wi.volunteerWaiver : base.volunteerWaiver,
        allowanceMode:
          wi.allowanceMode === "lean" ||
          wi.allowanceMode === "official_cap" ||
          wi.allowanceMode === "student_half" ||
          wi.allowanceMode === "none_stipend"
            ? wi.allowanceMode
            : base.allowanceMode,
        visaStatus:
          wi.visaStatus === "approved" || wi.visaStatus === "not_ready"
            ? wi.visaStatus
            : wf.milestones?.visa_approved?.done
              ? "approved"
              : base.visaStatus,
        customHotelNightlyCny:
          "customHotelNightlyCny" in wi ? parseNonNegNum(wi.customHotelNightlyCny) : base.customHotelNightlyCny,
        customFlightCny:
          "customFlightCny" in wi ? parseNonNegNum(wi.customFlightCny) : base.customFlightCny,
        customRegistrationCny:
          "customRegistrationCny" in wi ? parseNonNegNum(wi.customRegistrationCny) : base.customRegistrationCny,
        customVisaCny:
          "customVisaCny" in wi ? parseNonNegNum(wi.customVisaCny) : base.customVisaCny,
        customInsuranceCny:
          "customInsuranceCny" in wi ? parseNonNegNum(wi.customInsuranceCny) : base.customInsuranceCny,
        customLocalTransitCny:
          "customLocalTransitCny" in wi ? parseNonNegNum(wi.customLocalTransitCny) : base.customLocalTransitCny,
        customDailyAllowanceCny:
          "customDailyAllowanceCny" in wi ? parseNonNegNum(wi.customDailyAllowanceCny) : base.customDailyAllowanceCny,
        extraBufferCny:
          "extraBufferCny" in wi ? parseNonNegNum(wi.extraBufferCny) : base.extraBufferCny,
        grantOffsetCny:
          "grantOffsetCny" in wi ? parseNonNegNum(wi.grantOffsetCny) : base.grantOffsetCny,
        userBudgetCapCny:
          typeof wi.userBudgetCapCny === "number" && wi.userBudgetCapCny > 0
            ? Math.round(wi.userBudgetCapCny)
            : base.userBudgetCapCny,
      };

      const isCurrent = s.intent.conferenceId === confId;
      const hasWfDates =
        typeof wi.checkinDate === "string" &&
        /^\d{4}-\d{2}-\d{2}$/.test(wi.checkinDate) &&
        typeof wi.checkoutDate === "string" &&
        /^\d{4}-\d{2}-\d{2}$/.test(wi.checkoutDate);
      set({
        byConf: { ...s.byConf, [confId]: nextBucket },
        hasSubstantiveEditByConf: { ...s.hasSubstantiveEditByConf, [confId]: true },
        hydratingConfId: s.hydratingConfId === confId ? null : s.hydratingConfId,
        ...(hasWfDates
          ? {
              tripDateRangeByConf: {
                ...s.tripDateRangeByConf,
                [confId]: { startDate: wi.checkinDate as string, endDate: wi.checkoutDate as string },
              },
            }
          : {}),
        checkState:
          wf.checkState && typeof wf.checkState === "object"
            ? { ...s.checkState, ...wf.checkState }
            : s.checkState,
        ...(isCurrent
          ? {
              selectedHotelId: nextBucket.selectedHotelId,
              selectedOutboundLegId: nextBucket.selectedOutboundLegId,
              selectedReturnLegId: nextBucket.selectedReturnLegId,
              nights: nextBucket.nights,
              splitRoom: nextBucket.splitRoom,
              roommatesCount: nextBucket.roommatesCount,
              volunteerWaiver: nextBucket.volunteerWaiver,
              allowanceMode: nextBucket.allowanceMode,
              visaStatus: nextBucket.visaStatus,
              customHotelNightlyCny: nextBucket.customHotelNightlyCny,
              customFlightCny: nextBucket.customFlightCny,
              customRegistrationCny: nextBucket.customRegistrationCny,
              customVisaCny: nextBucket.customVisaCny,
              customInsuranceCny: nextBucket.customInsuranceCny,
              customLocalTransitCny: nextBucket.customLocalTransitCny,
              customDailyAllowanceCny: nextBucket.customDailyAllowanceCny,
              extraBufferCny: nextBucket.extraBufferCny,
              grantOffsetCny: nextBucket.grantOffsetCny,
              userBudgetCapCny: nextBucket.userBudgetCapCny,
            }
          : {}),
      });
    },

    setCloudSyncedAt: (iso) => set({ cloudSyncedAt: iso }),
    markPlanStarted: () => set({ hasSavedPlan: true }),

    updateIntent: (patch) => {
      const s = get();
      const prev = s.intent;
      const next: UserIntent = { ...prev, ...patch };
      const patchKeys = Object.keys(patch);
      const isPureConferenceSwitch = patchKeys.length === 1 && patchKeys[0] === "conferenceId";

      const nextByConf: Record<string, ConferenceTripBucket> = {
        ...s.byConf,
        [prev.conferenceId]: captureCurrentBucket(s),
      };

      const updates: Partial<TripStoreState> = {
        hasSavedPlan: true,
        intent: next,
        byConf: nextByConf,
      };

      if (patch.conferenceId && patch.conferenceId !== prev.conferenceId) {
        const restored = nextByConf[patch.conferenceId] ?? makeDefaultBucket(patch.conferenceId, s);
        updates.selectedOutboundLegId = restored.selectedOutboundLegId;
        updates.selectedReturnLegId = restored.selectedReturnLegId;
        updates.customHotelNightlyCny = restored.customHotelNightlyCny;
        updates.customFlightCny = restored.customFlightCny;
        updates.customRegistrationCny = restored.customRegistrationCny ?? null;
        updates.customVisaCny = restored.customVisaCny ?? null;
        updates.customInsuranceCny = restored.customInsuranceCny ?? null;
        updates.customLocalTransitCny = restored.customLocalTransitCny ?? null;
        updates.customDailyAllowanceCny = restored.customDailyAllowanceCny ?? null;
        updates.extraBufferCny = restored.extraBufferCny ?? null;
        updates.grantOffsetCny = restored.grantOffsetCny ?? null;
        updates.userBudgetCapCny = restored.userBudgetCapCny;
        updates.nights = restored.nights;
        updates.selectedHotelId = restored.selectedHotelId;
        updates.splitRoom = restored.splitRoom;
        updates.roommatesCount = parseRoommates(restored.roommatesCount, restored.splitRoom);
        updates.volunteerWaiver = restored.volunteerWaiver;
        updates.allowanceMode = restored.allowanceMode;
        updates.visaStatus = parseVisaStatus(restored.visaStatus);
      }

      if (patch.departCityCode && patch.departCityCode !== prev.departCityCode) {
        updates.selectedOutboundLegId = "";
      }
      if (patch.returnCityCode && patch.returnCityCode !== prev.returnCityCode) {
        updates.selectedReturnLegId = "";
      }
      if (patch.fundingMode === "self") {
        updates.splitRoom = true;
        updates.roommatesCount = Math.max(2, s.roommatesCount);
        updates.allowanceMode = "lean";
      } else if (patch.fundingMode === "reimbursed") {
        updates.splitRoom = false;
        updates.roommatesCount = 1;
        const nextRole = patch.role ?? prev.role;
        updates.allowanceMode = nextRole === "postdoc_faculty" ? "official_cap" : "student_half";
      } else if (patch.role && (patch.fundingMode ?? prev.fundingMode) === "reimbursed") {
        updates.allowanceMode = patch.role === "postdoc_faculty" ? "official_cap" : "student_half";
      }

      if (!isPureConferenceSwitch) {
        updates.hasSubstantiveEditByConf = {
          ...s.hasSubstantiveEditByConf,
          [next.conferenceId]: true,
        };
      }

      set(updates);
    },

    selectUniversity: (schoolId, options) => {
      const policy = resolvePolicy(schoolId);
      const campus = resolveUniversityCampus(policy, options?.campusId);
      const targetCityCode = campus?.cityCode ?? policy.cityCode;
      const shouldBind =
        options?.bindCity !== false && schoolId !== "cn-mof-default" && Boolean(targetCityCode);
      get().updateIntent({
        schoolId: policy.id,
        campusId: campus?.id,
        ...(shouldBind && targetCityCode
          ? { departCityCode: targetCityCode, returnCityCode: targetCityCode }
          : {}),
      });
    },

    selectCampus: (campusId, options) => {
      const s = get();
      const policy = resolvePolicy(s.intent.schoolId);
      const campus = resolveUniversityCampus(policy, campusId);
      if (!campus) return;
      const shouldBind = options?.bindCity !== false;
      s.updateIntent({
        campusId: campus.id,
        ...(shouldBind
          ? { departCityCode: campus.cityCode, returnCityCode: campus.cityCode }
          : {}),
      });
    },

    setStageOverride: (stageOverride) => set({ stageOverride }),
    setSelectedOutboundLegId: (selectedOutboundLegId) =>
      set((s) => {
        const confId = s.intent.conferenceId;
        const bucket = { ...captureCurrentBucket(s), selectedOutboundLegId };
        return {
          hasSavedPlan: true,
          selectedOutboundLegId,
          byConf: { ...s.byConf, [confId]: bucket },
          hasSubstantiveEditByConf: { ...s.hasSubstantiveEditByConf, [confId]: true },
        };
      }),
    setSelectedReturnLegId: (selectedReturnLegId) =>
      set((s) => {
        const confId = s.intent.conferenceId;
        const bucket = { ...captureCurrentBucket(s), selectedReturnLegId };
        return {
          hasSavedPlan: true,
          selectedReturnLegId,
          byConf: { ...s.byConf, [confId]: bucket },
          hasSubstantiveEditByConf: { ...s.hasSubstantiveEditByConf, [confId]: true },
        };
      }),
    setSelectedHotelId: (selectedHotelId) =>
      set((s) => {
        const confId = s.intent.conferenceId;
        const bucket = { ...captureCurrentBucket(s), selectedHotelId };
        return {
          hasSavedPlan: true,
          selectedHotelId,
          byConf: { ...s.byConf, [confId]: bucket },
          hasSubstantiveEditByConf: { ...s.hasSubstantiveEditByConf, [confId]: true },
        };
      }),
    setNights: (n) =>
      set((s) => {
        const nights = Math.min(30, Math.max(1, Math.round(n)));
        const confId = s.intent.conferenceId;
        const conf = resolveConferencePlaybook(confId);
        const existingRange = s.tripDateRangeByConf[confId];
        const baseStart = existingRange?.startDate ?? conf.recommendedCheckin;
        const startMs = Date.parse(`${baseStart}T00:00:00Z`);
        const nextEnd = Number.isNaN(startMs)
          ? conf.recommendedCheckout
          : new Date(startMs + nights * 86_400_000).toISOString().slice(0, 10);
        const bucket = { ...captureCurrentBucket(s), nights };
        return {
          hasSavedPlan: true,
          nights,
          byConf: { ...s.byConf, [confId]: bucket },
          tripDateRangeByConf: {
            ...s.tripDateRangeByConf,
            [confId]: { startDate: baseStart, endDate: nextEnd },
          },
          hasSubstantiveEditByConf: { ...s.hasSubstantiveEditByConf, [confId]: true },
        };
      }),
    setSplitRoom: (splitRoom) =>
      set((s) => {
        const roommatesCount = splitRoom ? Math.max(2, s.roommatesCount) : 1;
        const confId = s.intent.conferenceId;
        const bucket = { ...captureCurrentBucket(s), splitRoom, roommatesCount };
        return {
          hasSavedPlan: true,
          splitRoom,
          roommatesCount,
          byConf: { ...s.byConf, [confId]: bucket },
          hasSubstantiveEditByConf: { ...s.hasSubstantiveEditByConf, [confId]: true },
        };
      }),
    setRoommatesCount: (n) =>
      set((s) => {
        const roommatesCount = Math.min(4, Math.max(1, Math.round(n)));
        const splitRoom = roommatesCount > 1;
        const confId = s.intent.conferenceId;
        const bucket = { ...captureCurrentBucket(s), splitRoom, roommatesCount };
        return {
          hasSavedPlan: true,
          splitRoom,
          roommatesCount,
          byConf: { ...s.byConf, [confId]: bucket },
          hasSubstantiveEditByConf: { ...s.hasSubstantiveEditByConf, [confId]: true },
        };
      }),
    setVolunteerWaiver: (volunteerWaiver) =>
      set((s) => {
        const confId = s.intent.conferenceId;
        const bucket = { ...captureCurrentBucket(s), volunteerWaiver };
        return {
          hasSavedPlan: true,
          volunteerWaiver,
          byConf: { ...s.byConf, [confId]: bucket },
          hasSubstantiveEditByConf: { ...s.hasSubstantiveEditByConf, [confId]: true },
        };
      }),
    setAllowanceMode: (allowanceMode) =>
      set((s) => {
        const confId = s.intent.conferenceId;
        const bucket = { ...captureCurrentBucket(s), allowanceMode, customDailyAllowanceCny: null };
        return {
          hasSavedPlan: true,
          allowanceMode,
          customDailyAllowanceCny: null,
          byConf: { ...s.byConf, [confId]: bucket },
          hasSubstantiveEditByConf: { ...s.hasSubstantiveEditByConf, [confId]: true },
        };
      }),
    setVisaStatus: (status, targetConfId) =>
      set((s) => {
        const confId = targetConfId || s.intent.conferenceId;
        const isCurrent = confId === s.intent.conferenceId;
        const baseBucket = isCurrent
          ? captureCurrentBucket(s)
          : (s.byConf[confId] ?? makeDefaultBucket(confId, s));
        const nextCustomVisa = status === "not_ready" && baseBucket.customVisaCny === 0 ? null : baseBucket.customVisaCny;
        const nextBucket: ConferenceTripBucket = {
          ...baseBucket,
          visaStatus: status,
          customVisaCny: nextCustomVisa,
        };
        const targetConf = resolveConferencePlaybook(confId);
        let nextIntent = s.intent;
        if (status === "approved" && targetConf.countryCode === "US" && !s.intent.visasHeld.includes("US")) {
          nextIntent = {
            ...s.intent,
            visasHeld: [...s.intent.visasHeld, "US"],
          };
        }
        return {
          hasSavedPlan: true,
          intent: nextIntent,
          ...(isCurrent ? { visaStatus: status, customVisaCny: nextCustomVisa } : {}),
          byConf: { ...s.byConf, [confId]: nextBucket },
          hasSubstantiveEditByConf: { ...s.hasSubstantiveEditByConf, [confId]: true },
        };
      }),
    setIsPartyMember: (isPartyMember) => set({ hasSavedPlan: true, isPartyMember }),
    setCustomHotelNightlyCny: (v) =>
      set((s) => {
        const customHotelNightlyCny = parseNonNegNum(v);
        const confId = s.intent.conferenceId;
        const bucket = { ...captureCurrentBucket(s), customHotelNightlyCny };
        return {
          hasSavedPlan: true,
          customHotelNightlyCny,
          byConf: { ...s.byConf, [confId]: bucket },
          hasSubstantiveEditByConf: { ...s.hasSubstantiveEditByConf, [confId]: true },
        };
      }),
    setCustomFlightCny: (v) =>
      set((s) => {
        const customFlightCny = parseNonNegNum(v);
        const confId = s.intent.conferenceId;
        const bucket = { ...captureCurrentBucket(s), customFlightCny };
        return {
          hasSavedPlan: true,
          customFlightCny,
          byConf: { ...s.byConf, [confId]: bucket },
          hasSubstantiveEditByConf: { ...s.hasSubstantiveEditByConf, [confId]: true },
        };
      }),
    setCustomRegistrationCny: (v) =>
      set((s) => {
        const customRegistrationCny = parseNonNegNum(v);
        const confId = s.intent.conferenceId;
        const bucket = { ...captureCurrentBucket(s), customRegistrationCny };
        return {
          hasSavedPlan: true,
          customRegistrationCny,
          byConf: { ...s.byConf, [confId]: bucket },
          hasSubstantiveEditByConf: { ...s.hasSubstantiveEditByConf, [confId]: true },
        };
      }),
    setCustomVisaCny: (v) =>
      set((s) => {
        const customVisaCny = parseNonNegNum(v);
        const confId = s.intent.conferenceId;
        const bucket = { ...captureCurrentBucket(s), customVisaCny };
        return {
          hasSavedPlan: true,
          customVisaCny,
          byConf: { ...s.byConf, [confId]: bucket },
          hasSubstantiveEditByConf: { ...s.hasSubstantiveEditByConf, [confId]: true },
        };
      }),
    setCustomInsuranceCny: (v) =>
      set((s) => {
        const customInsuranceCny = parseNonNegNum(v);
        const confId = s.intent.conferenceId;
        const bucket = { ...captureCurrentBucket(s), customInsuranceCny };
        return {
          hasSavedPlan: true,
          customInsuranceCny,
          byConf: { ...s.byConf, [confId]: bucket },
          hasSubstantiveEditByConf: { ...s.hasSubstantiveEditByConf, [confId]: true },
        };
      }),
    setCustomLocalTransitCny: (v) =>
      set((s) => {
        const customLocalTransitCny = parseNonNegNum(v);
        const confId = s.intent.conferenceId;
        const bucket = { ...captureCurrentBucket(s), customLocalTransitCny };
        return {
          hasSavedPlan: true,
          customLocalTransitCny,
          byConf: { ...s.byConf, [confId]: bucket },
          hasSubstantiveEditByConf: { ...s.hasSubstantiveEditByConf, [confId]: true },
        };
      }),
    setCustomDailyAllowanceCny: (v) =>
      set((s) => {
        const customDailyAllowanceCny = parseNonNegNum(v);
        const confId = s.intent.conferenceId;
        const bucket = { ...captureCurrentBucket(s), customDailyAllowanceCny };
        return {
          hasSavedPlan: true,
          customDailyAllowanceCny,
          byConf: { ...s.byConf, [confId]: bucket },
          hasSubstantiveEditByConf: { ...s.hasSubstantiveEditByConf, [confId]: true },
        };
      }),
    setExtraBufferCny: (v) =>
      set((s) => {
        const extraBufferCny = parseNonNegNum(v);
        const confId = s.intent.conferenceId;
        const bucket = { ...captureCurrentBucket(s), extraBufferCny };
        return {
          hasSavedPlan: true,
          extraBufferCny,
          byConf: { ...s.byConf, [confId]: bucket },
          hasSubstantiveEditByConf: { ...s.hasSubstantiveEditByConf, [confId]: true },
        };
      }),
    setGrantOffsetCny: (v) =>
      set((s) => {
        const grantOffsetCny = parseNonNegNum(v);
        const confId = s.intent.conferenceId;
        const bucket = { ...captureCurrentBucket(s), grantOffsetCny };
        return {
          hasSavedPlan: true,
          grantOffsetCny,
          byConf: { ...s.byConf, [confId]: bucket },
          hasSubstantiveEditByConf: { ...s.hasSubstantiveEditByConf, [confId]: true },
        };
      }),
    setUserBudgetCapCny: (v) =>
      set((s) => {
        const userBudgetCapCny = v && v > 0 ? Math.round(v) : null;
        const confId = s.intent.conferenceId;
        const bucket = { ...captureCurrentBucket(s), userBudgetCapCny };
        return {
          hasSavedPlan: true,
          userBudgetCapCny,
          byConf: { ...s.byConf, [confId]: bucket },
          hasSubstantiveEditByConf: { ...s.hasSubstantiveEditByConf, [confId]: true },
        };
      }),
    resetCustomBudgetOverrides: () =>
      set((s) => {
        const confId = s.intent.conferenceId;
        const cleared = {
          customHotelNightlyCny: null,
          customFlightCny: null,
          customRegistrationCny: null,
          customVisaCny: null,
          customInsuranceCny: null,
          customLocalTransitCny: null,
          customDailyAllowanceCny: null,
          extraBufferCny: null,
          grantOffsetCny: null,
          userBudgetCapCny: null,
        };
        const bucket = { ...captureCurrentBucket(s), ...cleared };
        return {
          hasSavedPlan: true,
          ...cleared,
          byConf: { ...s.byConf, [confId]: bucket },
          hasSubstantiveEditByConf: { ...s.hasSubstantiveEditByConf, [confId]: true },
        };
      }),

    addCustomScheduleSlot: (slot, toastMessage) => {
      const confId = get().intent.conferenceId;
      const item: CustomScheduleSlot = {
        ...slot,
        id: `cs-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      };
      set((s) => ({
        hasSavedPlan: true,
        customScheduleByConf: {
          ...s.customScheduleByConf,
          [confId]: [...(s.customScheduleByConf[confId] ?? []), item],
        },
      }));
      get().showToast(toastMessage ?? "已添加到行程与地图动线", {
        label: "撤销",
        action: () => {
          set((s) => ({
            customScheduleByConf: {
              ...s.customScheduleByConf,
              [confId]: (s.customScheduleByConf[confId] ?? []).filter((x) => x.id !== item.id),
            },
          }));
        },
      });
    },

    addBatchScheduleSlots: (slots, toastMessage) => {
      if (slots.length === 0) return;
      const confId = get().intent.conferenceId;
      const existingPoiIds = new Set(
        (get().customScheduleByConf[confId] ?? []).map((x) => x.poiId).filter(Boolean)
      );
      const created: CustomScheduleSlot[] = [];
      slots.forEach((slot, idx) => {
        if (slot.poiId && existingPoiIds.has(slot.poiId)) return;
        if (slot.poiId) existingPoiIds.add(slot.poiId);
        created.push({
          ...slot,
          id: `cs-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
        });
      });
      if (created.length === 0) {
        get().showToast("该路线中的点位均已在你的行程中");
        return;
      }
      const createdIds = new Set(created.map((x) => x.id));
      set((s) => ({
        hasSavedPlan: true,
        customScheduleByConf: {
          ...s.customScheduleByConf,
          [confId]: [...(s.customScheduleByConf[confId] ?? []), ...created],
        },
      }));
      get().showToast(toastMessage ?? `已一键加入 ${created.length} 个点位并规划路线`, {
        label: "撤销",
        action: () => {
          set((s) => ({
            customScheduleByConf: {
              ...s.customScheduleByConf,
              [confId]: (s.customScheduleByConf[confId] ?? []).filter((x) => !createdIds.has(x.id)),
            },
          }));
        },
      });
    },

    removeCustomScheduleSlot: (id) => {
      const confId = get().intent.conferenceId;
      const prevSlots = get().customScheduleByConf[confId] ?? [];
      const removed = prevSlots.find((x) => x.id === id);
      set((s) => ({
        hasSavedPlan: true,
        customScheduleByConf: {
          ...s.customScheduleByConf,
          [confId]: (s.customScheduleByConf[confId] ?? []).filter((x) => x.id !== id),
        },
      }));
      get().showToast("已移出行程点位", {
        label: removed ? "撤销" : undefined,
        action: removed
          ? () => {
              set((s) => ({
                customScheduleByConf: {
                  ...s.customScheduleByConf,
                  [confId]: [...(s.customScheduleByConf[confId] ?? []), removed],
                },
              }));
            }
          : undefined,
      });
    },

    removeCustomScheduleSlotByPoiId: (poiId) => {
      const confId = get().intent.conferenceId;
      const target = (get().customScheduleByConf[confId] ?? []).find((x) => x.poiId === poiId);
      if (target) {
        get().removeCustomScheduleSlot(target.id);
      }
    },

    reorderDayScheduleSlots: (dayKey, orderedSlotIds) => {
      const confId = get().intent.conferenceId;
      const prevSlots = get().customScheduleByConf[confId] ?? [];
      const byId = new Map(prevSlots.map((s) => [s.id, s]));
      const dayOrdered: CustomScheduleSlot[] = [];
      const consumed = new Set<string>();
      for (const id of orderedSlotIds) {
        const found = byId.get(id);
        if (found && found.dayKey === dayKey && !consumed.has(id)) {
          dayOrdered.push(found);
          consumed.add(id);
        }
      }
      for (const s of prevSlots) {
        if (s.dayKey === dayKey && !consumed.has(s.id)) {
          dayOrdered.push(s);
          consumed.add(s.id);
        }
      }
      const otherDays = prevSlots.filter((s) => s.dayKey !== dayKey);
      set((s) => ({
        hasSavedPlan: true,
        customScheduleByConf: {
          ...s.customScheduleByConf,
          [confId]: [...otherDays, ...dayOrdered],
        },
      }));
    },

    setTripDateRange: (startDate, endDate, targetConfId) => {
      const sMs = Date.parse(startDate + "T00:00:00Z");
      const eMs = Date.parse(endDate + "T00:00:00Z");
      if (Number.isNaN(sMs) || Number.isNaN(eMs)) return;
      const minMs = Math.min(sMs, eMs);
      let maxMs = Math.max(sMs, eMs);
      if (maxMs === minMs) {
        maxMs = minMs + 86_400_000;
      }
      const maxSpanMs = 30 * 86_400_000; // up to 30 nights (31 inclusive days)
      if (maxMs - minMs > maxSpanMs) {
        maxMs = minMs + maxSpanMs;
      }
      const normStart = new Date(minMs).toISOString().slice(0, 10);
      const normEnd = new Date(maxMs).toISOString().slice(0, 10);
      const spanNights = Math.max(1, Math.min(30, Math.round((maxMs - minMs) / 86_400_000)));
      set((s) => {
        const confId = targetConfId || s.intent.conferenceId;
        const isCurrent = confId === s.intent.conferenceId;
        const baseBucket = isCurrent
          ? captureCurrentBucket(s)
          : (s.byConf[confId] ?? makeDefaultBucket(confId, s));
        const nextBucket = { ...baseBucket, nights: spanNights };
        return {
          hasSavedPlan: true,
          ...(isCurrent ? { nights: spanNights } : {}),
          byConf: {
            ...s.byConf,
            [confId]: nextBucket,
          },
          hasSubstantiveEditByConf: {
            ...s.hasSubstantiveEditByConf,
            [confId]: true,
          },
          tripDateRangeByConf: {
            ...s.tripDateRangeByConf,
            [confId]: { startDate: normStart, endDate: normEnd },
          },
        };
      });
    },

    adjustTripDays: (edge, deltaDays, fallbackStart, fallbackEnd) => {
      const confId = get().intent.conferenceId;
      const curr = get().tripDateRangeByConf[confId] ?? {
        startDate: fallbackStart,
        endDate: fallbackEnd,
      };
      const sMs = Date.parse(curr.startDate + "T00:00:00Z");
      const eMs = Date.parse(curr.endDate + "T00:00:00Z");
      if (Number.isNaN(sMs) || Number.isNaN(eMs)) return;

      let nextStartMs = sMs;
      let nextEndMs = eMs;
      if (edge === "prepend") {
        nextStartMs = sMs - deltaDays * 86_400_000;
      } else {
        nextEndMs = eMs + deltaDays * 86_400_000;
      }
      const totalDays = Math.round((nextEndMs - nextStartMs) / 86_400_000) + 1;
      if (totalDays < 2 || totalDays > 31) {
        get().showToast(totalDays > 31 ? "单次行程最多支持 30 晚（31 天）" : "行程至少保留 1 晚");
        return;
      }
      const normStart = new Date(nextStartMs).toISOString().slice(0, 10);
      const normEnd = new Date(nextEndMs).toISOString().slice(0, 10);
      const spanNights = Math.max(1, Math.min(30, totalDays - 1));
      set((s) => ({
        hasSavedPlan: true,
        nights: spanNights,
        byConf: {
          ...s.byConf,
          [confId]: { ...captureCurrentBucket(s), nights: spanNights },
        },
        hasSubstantiveEditByConf: {
          ...s.hasSubstantiveEditByConf,
          [confId]: true,
        },
        tripDateRangeByConf: {
          ...s.tripDateRangeByConf,
          [confId]: { startDate: normStart, endDate: normEnd },
        },
      }));
    },

    resetTripDateRange: (targetConfId) => {
      set((s) => {
        const confId = targetConfId || s.intent.conferenceId;
        const conf = resolveConferencePlaybook(confId);
        const isCurrent = confId === s.intent.conferenceId;
        const next = { ...s.tripDateRangeByConf };
        delete next[confId];
        const baseBucket = isCurrent
          ? captureCurrentBucket(s)
          : (s.byConf[confId] ?? makeDefaultBucket(confId, s));
        return {
          hasSavedPlan: true,
          ...(isCurrent ? { nights: conf.defaultNights } : {}),
          byConf: {
            ...s.byConf,
            [confId]: { ...baseBucket, nights: conf.defaultNights },
          },
          tripDateRangeByConf: next,
        };
      });
      get().showToast("已恢复为会议推荐起止日期");
    },

    updateIdentity: (patch) =>
      set((s) => ({ hasSavedPlan: true, identity: { ...s.identity, ...patch } })),

    toggleCheck: (key) =>
      set((s) => ({
        hasSavedPlan: true,
        checkState: { ...s.checkState, [key]: !s.checkState[key] },
        hasSubstantiveEditByConf: { ...s.hasSubstantiveEditByConf, [s.intent.conferenceId]: true },
      })),

    addLocalMate: (item) =>
      set((s) => ({ userMates: [item, ...s.userMates.filter((x) => x.id !== item.id)] })),

    removeLocalMate: (id) =>
      set((s) => ({ userMates: s.userMates.filter((x) => x.id !== id) })),

    hideMateOptimistically: (id, hidden) =>
      set((s) => {
        const next = { ...s.hiddenMateIds };
        if (hidden) next[id] = true;
        else delete next[id];
        return { hiddenMateIds: next };
      }),

    clearLocalPlan: () => {
      if (typeof window !== "undefined") {
        try {
          window.localStorage.removeItem(STORAGE_KEY);
        } catch {
          // Ignore
        }
      }
      set({
        hasSavedPlan: false,
        intent: DEFAULT_INTENT,
        identity: EMPTY_IDENTITY,
        customHotelNightlyCny: null,
        customFlightCny: null,
        customRegistrationCny: null,
        customVisaCny: null,
        customInsuranceCny: null,
        customLocalTransitCny: null,
        customDailyAllowanceCny: null,
        extraBufferCny: null,
        grantOffsetCny: null,
        userBudgetCapCny: null,
        byConf: {},
        hydratingConfId: null,
        hasSubstantiveEditByConf: {},
        customScheduleByConf: {},
        tripDateRangeByConf: {},
        checkState: {},
        userMates: [],
        splitRoom: false,
        roommatesCount: 1,
        nights: 9,
        volunteerWaiver: false,
        allowanceMode: "student_half",
        visaStatus: "not_ready",
        isPartyMember: false,
        selectedOutboundLegId: "",
        selectedReturnLegId: "",
        selectedHotelId: "le-dauphin",
      });
      get().showToast("已清空本机保存的行程草稿与清单勾选记录");
    },

    showToast: (message, opts) => {
      toastSeq += 1;
      const id = `t-${toastSeq}`;
      toastDuration = opts?.action || opts?.actionHref ? 5200 : 3200;
      set({
        toast: {
          id,
          message,
          undoLabel: opts?.label,
          onUndo: opts?.action,
          actionLabel: opts?.actionLabel,
          actionHref: opts?.actionHref,
        },
      });
      scheduleDismiss(id, toastDuration);
    },

    dismissToast: () => {
      if (typeof window !== "undefined" && toastTimer) {
        window.clearTimeout(toastTimer);
        toastTimer = null;
      }
      set({ toast: null });
    },

    pauseToast: () => {
      if (typeof window !== "undefined" && toastTimer) {
        window.clearTimeout(toastTimer);
        toastTimer = null;
      }
    },

    resumeToast: () => {
      const curr = get().toast;
      if (curr) {
        scheduleDismiss(curr.id, Math.min(2200, toastDuration));
      }
    },

    setMapViewportMode: (mapViewportMode) => set({ mapViewportMode }),
    setMapDirection: (mapDirection) => set({ mapDirection }),
    setEditingLeg: (editingLeg) => set({ editingLeg }),
  };
});
