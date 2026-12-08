"use client";

import React, { useState } from "react";
import {
  keepPreviousData,
  QueryClient,
  QueryClientProvider,
  useQuery,
} from "@tanstack/react-query";
import {
  FALLBACK_FX_RATES,
  type ConferenceWorkflowDto,
  type DestinationIntelPayload,
  type FxRatesSnapshot,
  type LiveQuotesPayload,
  type MatchProfileDto,
  type MatePostDto,
  type SchoolFormsDiscoveryPayload,
  type SquadSummaryDto,
  type VisaLivePayload,
} from "@anchorpass/server/types";
import { api } from "@/lib/api-client";

export const DEFAULT_FX_SNAPSHOT: FxRatesSnapshot = {
  source: "fallback",
  sourceLabelZh: "基准参考汇率",
  updatedAt: "同步中",
  cnyPerUnit: FALLBACK_FX_RATES,
};

export interface AuthSessionState {
  loaded: boolean;
  authenticated: boolean;
  eduVerified: boolean;
  eduDomain: string | null;
  schoolId: string | null;
  schoolShortZh: string | null;
  displayName: string | null;
  mailConfigured: boolean;
  dbConfigured: boolean;
}

export const DEFAULT_AUTH_STATE: AuthSessionState = {
  loaded: false,
  authenticated: false,
  eduVerified: false,
  eduDomain: null,
  schoolId: null,
  schoolShortZh: null,
  displayName: null,
  mailConfigured: false,
  dbConfigured: false,
};

export interface SurveyStatsDto {
  sampleCount: number;
  flightCny: { p25: number; p50: number; p75: number };
  hotelUsd: { p25: number; p50: number; p75: number };
  dailyLivingUsd: { p25: number; p50: number; p75: number };
  visaDays: { p25: number; p50: number; p75: number };
}

export function QueryProvider({ children }: { children: React.ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60_000,
            gcTime: 10 * 60_000,
            retry: 1,
            refetchOnWindowFocus: false,
          },
        },
      })
  );

  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

export function useFxQuery() {
  return useQuery<FxRatesSnapshot>({
    queryKey: ["fx"],
    staleTime: 30 * 60_000,
    placeholderData: DEFAULT_FX_SNAPSHOT,
    queryFn: async () => {
      const res = await api.fx.$get();
      if (!res.ok) return DEFAULT_FX_SNAPSHOT;
      const json = await res.json();
      return json.ok && json.fx ? (json.fx as FxRatesSnapshot) : DEFAULT_FX_SNAPSHOT;
    },
  });
}

export function useLiveQuotesQuery(conferenceId: string, departCityCode: string) {
  return useQuery<LiveQuotesPayload | null>({
    queryKey: ["live-quotes", conferenceId, departCityCode],
    staleTime: 5 * 60_000,
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const res = await api["live-quotes"].$get({
        query: { conferenceId, departCityCode },
      });
      if (!res.ok) return null;
      const json = await res.json();
      return json.ok && json.quotes ? (json.quotes as LiveQuotesPayload) : null;
    },
  });
}

export function useDestinationIntelQuery(conferenceId: string, enabled = true) {
  return useQuery<DestinationIntelPayload | null>({
    queryKey: ["destination-intel", conferenceId],
    enabled,
    staleTime: 15 * 60_000,
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const res = await api["destination-intel"].$get({
        query: { conferenceId },
      });
      if (!res.ok) return null;
      const json = await res.json();
      return json.ok && json.intel ? (json.intel as DestinationIntelPayload) : null;
    },
  });
}

export function useVisaLiveQuery(countryCode: string) {
  return useQuery<VisaLivePayload | null>({
    queryKey: ["visa-live", countryCode],
    staleTime: 30 * 60_000,
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const res = await api["visa-live"].$get({
        query: { countryCode },
      });
      if (!res.ok) return null;
      const json = await res.json();
      return json.ok && json.visa ? (json.visa as VisaLivePayload) : null;
    },
  });
}

export function useAuthQuery() {
  return useQuery<AuthSessionState>({
    queryKey: ["auth-me"],
    staleTime: 2 * 60_000,
    queryFn: async () => {
      const res = await api.auth.me.$get();
      if (!res.ok) return { ...DEFAULT_AUTH_STATE, loaded: true };
      const data = await res.json();
      return {
        loaded: true,
        authenticated: Boolean(data.authenticated && data.eduVerified),
        eduVerified: Boolean(data.eduVerified),
        eduDomain: data.eduDomain ?? null,
        schoolId: data.schoolId ?? null,
        schoolShortZh: data.schoolShortZh ?? null,
        displayName: data.displayName ?? null,
        mailConfigured: Boolean(data.mailConfigured),
        dbConfigured: Boolean(data.dbConfigured),
      };
    },
  });
}

export function useMatesPlazaQuery(
  conferenceId: string,
  hints?: { departCityCode?: string; checkin?: string; checkout?: string }
) {
  return useQuery<{ items: MatePostDto[]; viewerPaperVerified: boolean }>({
    queryKey: ["mates", conferenceId, hints?.departCityCode ?? "", hints?.checkin ?? "", hints?.checkout ?? "", "plaza"],
    staleTime: 30_000,
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const res = await api.mates.$get({
        query: {
          conferenceId,
          ...(hints?.departCityCode ? { departCityCode: hints.departCityCode } : {}),
          ...(hints?.checkin ? { checkin: hints.checkin } : {}),
          ...(hints?.checkout ? { checkout: hints.checkout } : {}),
        },
      });
      if (!res.ok) return { items: [], viewerPaperVerified: false };
      const json = (await res.json()) as {
        items?: MatePostDto[];
        viewerPaperVerified?: boolean;
      };
      return {
        items: Array.isArray(json.items) ? json.items : [],
        viewerPaperVerified: Boolean(json.viewerPaperVerified),
      };
    },
  });
}

export function useMatesQuery(
  conferenceId: string,
  hints?: { departCityCode?: string; checkin?: string; checkout?: string }
) {
  return useQuery<MatePostDto[]>({
    queryKey: ["mates", conferenceId, hints?.departCityCode ?? "", hints?.checkin ?? "", hints?.checkout ?? ""],
    staleTime: 30_000,
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const res = await api.mates.$get({
        query: {
          conferenceId,
          ...(hints?.departCityCode ? { departCityCode: hints.departCityCode } : {}),
          ...(hints?.checkin ? { checkin: hints.checkin } : {}),
          ...(hints?.checkout ? { checkout: hints.checkout } : {}),
        },
      });
      if (!res.ok) return [];
      const json = await res.json();
      return Array.isArray(json.items) ? (json.items as MatePostDto[]) : [];
    },
  });
}

export function useMatchProfileQuery(enabled: boolean) {
  return useQuery<MatchProfileDto | null>({
    queryKey: ["match-profile"],
    enabled,
    staleTime: 60_000,
    queryFn: async () => {
      const res = await api.profile.match.$get();
      if (!res.ok) return null;
      const json = await res.json();
      return json.ok && json.profile ? (json.profile as MatchProfileDto) : null;
    },
  });
}

export function useMySquadsQuery(enabled: boolean) {
  return useQuery<{ items: SquadSummaryDto[]; totalUnread: number }>({
    queryKey: ["my-squads"],
    enabled,
    staleTime: 15_000,
    refetchInterval: enabled ? 30_000 : false,
    queryFn: async () => {
      const res = await api.squads.mine.$get();
      if (!res.ok) return { items: [], totalUnread: 0 };
      const json = await res.json();
      return {
        items: Array.isArray(json.items) ? (json.items as SquadSummaryDto[]) : [],
        totalUnread: typeof json.totalUnread === "number" ? json.totalUnread : 0,
      };
    },
  });
}

export function useWorkflowsQuery(enabled: boolean) {
  return useQuery<{ items: ConferenceWorkflowDto[] }>({
    queryKey: ["workflows"],
    enabled,
    staleTime: 30_000,
    queryFn: async () => {
      const res = await api.workflows.$get();
      if (!res.ok) return { items: [] };
      const json = await res.json();
      return {
        items: Array.isArray(json.items) ? (json.items as ConferenceWorkflowDto[]) : [],
      };
    },
  });
}

export function useSurveyQuery(conferenceId: string) {
  return useQuery<SurveyStatsDto | null>({
    queryKey: ["survey", conferenceId],
    staleTime: 5 * 60_000,
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const res = await api.survey.$get({
        query: { conferenceId },
      });
      if (!res.ok) return null;
      const json = await res.json();
      return json.ok && json.stats ? (json.stats as SurveyStatsDto) : null;
    },
  });
}

export function useOfficialSchoolFormsQuery(
  schoolId: string,
  campusId?: string,
  enabled = true
) {
  return useQuery<SchoolFormsDiscoveryPayload | null>({
    queryKey: ["school-forms", schoolId, campusId ?? ""],
    enabled: enabled && Boolean(schoolId) && schoolId !== "cn-mof-default",
    staleTime: 15 * 60_000,
    retry: 0,
    queryFn: async () => {
      const res = await api["school-forms"].$get({
        query: {
          schoolId,
          ...(campusId ? { campusId } : {}),
        },
      });
      if (!res.ok) return null;
      const json = await res.json();
      return json.ok ? (json as unknown as SchoolFormsDiscoveryPayload) : null;
    },
  });
}
