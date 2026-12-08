export type CountryCode =
  | "CA"
  | "US"
  | "AT"
  | "SG"
  | "GB"
  | "JP"
  | "DE"
  | "FR"
  | "IT"
  | "ES"
  | "NL"
  | "CH"
  | "KR"
  | "AU"
  | "AE"
  | "BE"
  | "PT"
  | "IE"
  | "SE"
  | "DK"
  | "FI"
  | "CZ"
  | "PL"
  | "GR"
  | "TH"
  | "MY"
  | "CN"
  | "HK"
  | "MO"
  | "TW"
  | "BR"
  | "MX"
  | "MA"
  | "IN"
  | "VN"
  | "CY"
  | "NZ"
  | "ID"
  | "TR"
  | "HU"
  | "HR"
  | "NO"
  | "IS"
  | "EE"
  | "RO"
  | "LT"
  | "LU"
  | "SI"
  | "SK"
  | "MT"
  | "AR"
  | "UY"
  | "CL"
  | "PA"
  | "BB"
  | "EG"
  | "ZA"
  | "KH"
  | "CR"
  | "XX";

export type OfficialCurrency = "USD" | "EUR" | "GBP" | "JPY" | "CHF" | "HKD" | "CNY";
export type GatewayCode = "CAN" | "HKG" | "PVG" | "PEK" | "TFU";
export type CarrierType = "domestic" | "mixed" | "foreign";
export type RoutingHemisphere = "pacific" | "atlantic";
export type ResearchTrackId = "llm" | "cv" | "robotics" | "safety" | "datamining";

export type UniversityTier = "985" | "211" | "double_first_class" | "grad_school";
export type CcfSubfield = "AI" | "DB" | "SE" | "DS" | "NW" | "SC" | "CT" | "CG" | "HI" | "MX" | "AR" | "TH";
export type ConferenceLifecycleStatus = "past" | "active_prep" | "upcoming";

export interface UniversityCatalogRecord {
  id: string;
  name: string;
  shortName: string;
  abbr: string;
  province: string;
  city: string;
  cityCode: string;
  authority: string;
  is985: boolean;
  is211: boolean;
  isDoubleFirstClass: boolean;
  primaryTier: UniversityTier;
  policyProfile: "c9" | "ministerial" | "provincial";
  eduDomains: string[];
}

export interface CcfCatalogEntry {
  id: string;
  shortName: string;
  venueBase: string;
  fullName: string;
  year: number;
  sub: CcfSubfield;
  subLabelZh: string;
  ccfRank: "A" | "B" | "C" | "N";
  countryCode: CountryCode;
  cityZh: string;
  placeRaw: string;
  lat: number;
  lng: number;
  dateLabel: string;
  startDate: string;
  endDate: string;
  deadlineIso: string | null;
  officialUrl: string;
  isFlagship: boolean;
}

export interface GeoNode {
  id: string;
  nameZh: string;
  code: string;
  cityZh: string;
  lat: number;
  lng: number;
  kind: "origin" | "station" | "hub" | "transit" | "destination" | "local" | "hotel" | "venue";
  noteZh: string;
}

export interface FeederLeg {
  from: string;
  to: string;
  mode: "rail" | "transit" | "flight";
  title: string;
  durationLabel: string;
  costOwCny: number;
  serviceNote: string;
}

export interface CityFeederOption {
  gateway: GatewayCode;
  variantId?: "direct_rail" | "cross_border_bus";
  variantLabel?: string;
  costOwCny: number;
  hoursOw: number;
  segments: FeederLeg[];
}

export interface ChinaCityNode {
  code: string;
  nameZh: string;
  provinceZh: string;
  railStationId: string;
  lat: number;
  lng: number;
  branchAirportTrap?: {
    airportCode: string;
    airportNameZh: string;
    trapTotalCny: number;
    trapOutboundHours: number;
    reasonZh: string;
  };
  feeders: CityFeederOption[];
}

export interface OfficialCountryStandard {
  countryCode: CountryCode;
  countryNameZh: string;
  cityScopeZh: string;
  currency: OfficialCurrency;
  currencySymbol: "$" | "€" | "£" | "¥" | "CHF " | "HK$";
  lodging: number;
  food: number;
  incidental: number;
  docRefZh: string;
  noteZh: string;
}

export interface CountryAllowanceCap {
  lodgingUsd: number;
  foodUsd: number;
  incidentalUsd: number;
}

export interface UniversityCampus {
  id: string;
  nameZh: string;
  cityZh: string;
  provinceZh: string;
  cityCode: string;
  lat: number;
  lng: number;
  isMain?: boolean;
  eduDomains?: string[];
}

export interface UniversityPolicy {
  id: string;
  scopeLevel: "university" | "province" | "national";
  provinceZh: string;
  cityZh?: string;
  cityCode?: string;
  campuses?: UniversityCampus[];
  universityNameZh: string;
  shortNameZh: string;
  abbr?: string;
  primaryTier?: UniversityTier;
  is985?: boolean;
  is211?: boolean;
  isDoubleFirstClass?: boolean;
  eduDomains: string[];
  parentPolicyId?: string;
  sourceDocRef: string;
  preferDomesticCarrier: boolean;
  requireForeignCarrierOa: boolean;
  requireGovProcurement: boolean;
  studentAllowanceRuleZh: string;
  splitFolioPolicyZh: string;
  stipendHintZh: string;
  verifiedCount: number;
  countryCaps: Record<CountryCode, CountryAllowanceCap>;
}

export interface FlightLeg {
  from: string;
  to: string;
  carrier: string;
  timeLabel: string;
  noteZh: string;
}

export interface RouteSnapshot {
  id: string;
  titleZh: string;
  shortTitleZh: string;
  gateway: GatewayCode;
  carrierCodes: string[];
  carrierType: CarrierType;
  transitCountries: string[];
  routingHemisphere: RoutingHemisphere;
  stops: number;
  minLayoverMins: number;
  priceStandardCny: number;
  priceStudentCny: number;
  outboundHours: number;
  returnHours: number;
  outboundDurationLabel: string;
  returnDurationLabel: string;
  includesCheckedBag: boolean;
  arrivesCheckinDay: boolean;
  baggageNoteZh: string;
  visaSummaryZh: string;
  outboundPath: string[];
  returnPath: string[];
  outboundLegs: FlightLeg[];
  returnLegs: FlightLeg[];
}

export interface HotelOption {
  id: string;
  name: string;
  address: string;
  phone?: string;
  lat: number;
  lng: number;
  walkMeters: number;
  walkMinutes: number;
  commuteMode?: "walk" | "subway" | "shuttle";
  commuteLabelZh?: string;
  indoorConnected: boolean;
  avgNightlyUsd: number;
  includesBreakfast: boolean;
  supportsSplitFolio: boolean;
  freeCancelNoteZh: string;
  depositNoteZh: string;
  tier: "conference_core" | "value_chain" | "budget_hostel";
  prosZh: string;
  consZh: string;
}

export interface VisaGuide {
  countryCode: CountryCode;
  countryNameZh: string;
  typicalConferences: string;
  officialPortalLabel: string;
  officialPortalUrl: string;
  processingWeeks: string;
  recommendedLeadDays?: number;
  consulateNoteZh?: string;
  securityCheckWarningZh?: string;
  materialsZh: string[];
  feeRmbEstimate: number;
}

export interface CustomsQaItem {
  questionEn: string;
  answerEn: string;
  tipZh: string;
}

export interface DestinationCityGuide {
  livingCostSummaryZh: string;
  localFoodsZh: string[];
  halfDayTripsZh: string[];
  practicalTipsZh: string[];
}

export type CityPoiCategory =
  | "landmark"
  | "museum"
  | "neighborhood"
  | "food"
  | "viewpoint"
  | "campus";

export interface CityPoiGuideItem {
  id: string;
  nameZh: string;
  nameLocal: string;
  category: CityPoiCategory;
  areaZh: string;
  lat: number;
  lng: number;
  durationMins: number;
  ticketZh: string;
  hoursZh: string;
  transitZh: string;
  summaryZh: string;
  tipZh: string;
  mustSee?: boolean;
}

export interface CityDeepTravelGuide {
  cityKey: string;
  matchKeywords: string[];
  countryCode: CountryCode;
  cityZh: string;
  cityEn: string;
  centerLat: number;
  centerLng: number;
  transitPassSummaryZh: string;
  safetyAndEtiquetteZh: string;
  foodCultureZh: string;
  recommendedRoutesZh: Array<{
    id: string;
    titleZh: string;
    durationLabel: string;
    poiIds: string[];
  }>;
  pois: CityPoiGuideItem[];
}

export interface ConferencePlaybook {
  id: string;
  shortName: string;
  fullName: string;
  discipline: string;
  ccfRank: "A" | "B" | "C" | "N";
  countryCode: CountryCode;
  cityZh: string;
  cityEn: string;
  venueName: string;
  venueAddress: string;
  venueLat: number;
  venueLng: number;
  airportIata: string;
  startDate: string;
  endDate: string;
  recommendedCheckin: string;
  recommendedCheckout: string;
  defaultNights: number;
  earlyBirdDeadline: string;
  officialUrl?: string;
  /** IRCC 或目的国移民局备案的会议特别活动代码，例如 AAAI-27 的 27AAAI */
  specialEventCode?: string;
  /** 大会官方核验关键时间里程碑（Camera-Ready / 注册 / VAN 报送 / 展示上传等） */
  keyMilestones?: Array<{
    date: string;
    labelZh: string;
    detailZh: string;
    category: "paper" | "registration" | "visa" | "presentation";
  }>;
  isDynamicGenerated?: boolean;
  registrationUsd: {
    studentEarly: number;
    studentLate: number;
    regularEarly: number;
  };
  climate: {
    avgLowC: number;
    avgHighC: number;
    seasonProfile: "extreme_winter_snow" | "mild_spring" | "warm_summer" | "tropical_humid";
    dressCodeZh: string;
    summaryZh: string;
  };
  localTransit: {
    expressName: string;
    fareLocal: number;
    currency: "CAD" | "USD" | "EUR" | "SGD" | "GBP" | "JPY" | "CHF" | "HKD" | "CNY" | "BRL" | "AUD";
    durationLabel: string;
    perkZh: string;
    stopName: string;
    stopLat: number;
    stopLng: number;
  };
  taxAndTip: {
    salesTaxPct: number;
    currency: "CAD" | "USD" | "EUR" | "SGD" | "GBP" | "JPY" | "CHF" | "HKD" | "CNY" | "BRL" | "AUD";
    dineInOptions: number[];
    tipBasisZh: string;
  };
  emergency: {
    police: string;
    consulateName: string;
    consulatePhone: string;
    mfaHotline: string;
    safetyNoteZh: string;
    diningNoteZh: string;
  };
  cityGuide?: DestinationCityGuide;
  grants: Array<{
    type: "student_volunteer" | "travel_grant";
    titleZh: string;
    benefitZh: string;
    deadlineOffsetDays: number;
  }>;
  priceScrapedNoteZh: string;
  points: Record<string, GeoNode>;
  routes: RouteSnapshot[];
  hotels: HotelOption[];
  customsQa: CustomsQaItem[];
  surveyBaseline: {
    sampleCount: number;
    flightCny: { p25: number; p50: number; p75: number };
    hotelUsd: { p25: number; p50: number; p75: number };
    dailyLivingUsd: { p25: number; p50: number; p75: number };
    visaDays: { p25: number; p50: number; p75: number };
  };
}
