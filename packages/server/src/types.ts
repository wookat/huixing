export type { AppType } from "./app";
export type { ErrorEnvelopeBody } from "./middleware/error-envelope";
export type { SystemStatusPayload, UpstreamCommitInfo } from "./services/catalog-sync.service";
export type {
  CityRoutePayload,
  DestinationIntelPayload,
  HistoricalClimateReal,
  HolidayConflictItem,
  LiveAirQuality,
  LiveNearbyHotel,
  LiveNearbyPoi,
  LiveWeatherNow,
} from "./services/destination-intel.service";
export type { FxRatesSnapshot } from "./services/fx.service";
export type {
  CreateMatePostInput,
  HelpDirection,
  MatePostDto,
  MatePostMemberBubble,
  MatePostType,
  SchoolScope,
} from "./services/mates.service";
export type {
  ChatCardPayload,
  ChatCardView,
  ContactShareViewCard,
  SquadMessageDto,
  SquadMessageType,
} from "./services/squad-chat.service";
export type {
  JoinMode,
  SquadDetailDto,
  SquadMemberSummaryDto,
  SquadPendingRequestDto,
  SquadStatus,
  SquadSummaryDto,
} from "./services/squads.service";
export type { MatchProfileDto, UpdateMatchProfileInput } from "./services/profile.service";
export type { LiveFlightQuote, LiveHotelQuote, LiveQuotesPayload } from "./services/quotes.service";
export type { SchoolFormsDiscoveryPayload } from "./services/school-forms.service";
export type { SanitizedSharePayload } from "./services/share.service";
export type { VisaLivePayload } from "./services/visa-live.service";
export type {
  ConferenceWorkflowDto,
  WorkflowExpenseCategory,
  WorkflowExpenseItem,
  WorkflowMilestoneState,
  WorkflowStatus,
} from "./services/workflow.service";

export const FALLBACK_FX_RATES = {
  USD: 6.67,
  CAD: 4.69,
  EUR: 7.24,
  SGD: 5.05,
  GBP: 8.66,
  JPY: 0.044,
  CHF: 7.82,
  HKD: 0.858,
  BRL: 1.17,
  AUD: 4.39,
  NZD: 3.92,
  KRW: 0.0048,
  CNY: 1,
};
