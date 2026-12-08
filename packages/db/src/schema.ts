import {
  bigint,
  bigserial,
  boolean,
  date,
  doublePrecision,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  varchar,
} from "drizzle-orm/pg-core";

export const universityPolicies = pgTable("university_policies", {
  id: text("id").primaryKey(),
  scopeLevel: varchar("scope_level", { length: 16 }).notNull(),
  provinceCode: varchar("province_code", { length: 16 }).notNull(),
  universityName: varchar("university_name", { length: 120 }),
  parentPolicyId: text("parent_policy_id"),
  sourceDocRef: varchar("source_doc_ref", { length: 160 }),
  countryCapsJson: jsonb("country_caps_json").notNull(),
  preferDomesticCarrier: boolean("prefer_domestic_carrier").notNull().default(true),
  requireForeignOa: boolean("require_foreign_oa").notNull().default(true),
  requireGovProcurement: boolean("require_gov_procurement").notNull().default(false),
  verifiedConfirmations: integer("verified_confirmations").notNull().default(1),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const users = pgTable("users", {
  id: text("id").primaryKey(),
  displayName: varchar("display_name", { length: 48 }).notNull(),
  zalizeEmail: varchar("zalize_email", { length: 160 }).unique(),
  eduEmailHash: varchar("edu_email_hash", { length: 64 }).unique(),
  eduEmailDomain: varchar("edu_email_domain", { length: 120 }),
  schoolShort: varchar("school_short", { length: 40 }),
  gender: varchar("gender", { length: 8 }).notNull().default("U"),
  l1VerifiedAt: timestamp("l1_verified_at", { withTimezone: true }),
  trustScore: smallint("trust_score").notNull().default(100),
  status: varchar("status", { length: 16 }).notNull().default("active"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const eduOtpChallenges = pgTable(
  "edu_otp_challenges",
  {
    id: text("id").primaryKey(),
    emailHash: varchar("email_hash", { length: 64 }).notNull(),
    emailDomain: varchar("email_domain", { length: 120 }).notNull(),
    codeHash: varchar("code_hash", { length: 64 }).notNull(),
    attempts: smallint("attempts").notNull().default(0),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    consumedAt: timestamp("consumed_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("idx_otp_email_created").on(t.emailHash, t.createdAt)]
);

export const userProfiles = pgTable("user_profiles", {
  userId: text("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  role: varchar("role", { length: 24 }).notNull(),
  policyId: text("policy_id").references(() => universityPolicies.id),
  defaultFunding: varchar("default_funding", { length: 16 }).notNull().default("reimbursed"),
  visasHeld: text("visas_held").array().notNull().default([]),
  homeCityCode: varchar("home_city_code", { length: 16 }),
  schoolCityCode: varchar("school_city_code", { length: 16 }),
  defaultPriority: varchar("default_priority", { length: 24 }).notNull().default("compliant"),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const conferences = pgTable("conferences", {
  id: varchar("id", { length: 40 }).primaryKey(),
  shortName: varchar("short_name", { length: 32 }).notNull(),
  fullName: varchar("full_name", { length: 160 }).notNull(),
  discipline: varchar("discipline", { length: 32 }).notNull(),
  ccfRank: varchar("ccf_rank", { length: 8 }),
  countryCode: varchar("country_code", { length: 2 }).notNull(),
  cityNameZh: varchar("city_name_zh", { length: 48 }).notNull(),
  cityNameEn: varchar("city_name_en", { length: 64 }).notNull(),
  venueName: varchar("venue_name", { length: 160 }).notNull(),
  venueAddress: varchar("venue_address", { length: 240 }).notNull(),
  venueLat: doublePrecision("venue_lat").notNull(),
  venueLng: doublePrecision("venue_lng").notNull(),
  airportIata: varchar("airport_iata", { length: 3 }).notNull(),
  startDate: date("start_date").notNull(),
  endDate: date("end_date").notNull(),
  earlyBirdDdl: date("early_bird_ddl"),
  playbookJson: jsonb("playbook_json").notNull(),
  isPublished: boolean("is_published").notNull().default(false),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const conferenceRouteSnapshots = pgTable(
  "conference_route_snapshots",
  {
    id: text("id").primaryKey(),
    conferenceId: varchar("conference_id", { length: 40 })
      .notNull()
      .references(() => conferences.id, { onDelete: "cascade" }),
    gatewayIata: varchar("gateway_iata", { length: 3 }).notNull(),
    carrierCodes: text("carrier_codes").array().notNull(),
    carrierType: varchar("carrier_type", { length: 16 }).notNull(),
    transitAirports: text("transit_airports").array().notNull(),
    transitCountries: text("transit_countries").array().notNull(),
    routingHemisphere: varchar("routing_hemisphere", { length: 16 }).notNull(),
    stopsCount: smallint("stops_count").notNull(),
    priceStandardCny: integer("price_standard_cny").notNull(),
    priceStudentCny: integer("price_student_cny").notNull(),
    outboundMinutes: integer("outbound_minutes").notNull(),
    returnMinutes: integer("return_minutes").notNull(),
    minLayoverMins: integer("min_layover_mins"),
    includesCheckedBag: boolean("includes_checked_bag").notNull().default(true),
    scheduleJson: jsonb("schedule_json").notNull(),
    scrapedAt: timestamp("scraped_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("idx_routes_conf_gw").on(t.conferenceId, t.gatewayIata)]
);

export const conferenceHotels = pgTable("conference_hotels", {
  id: text("id").primaryKey(),
  conferenceId: varchar("conference_id", { length: 40 })
    .notNull()
    .references(() => conferences.id, { onDelete: "cascade" }),
  name: varchar("name", { length: 160 }).notNull(),
  lat: doublePrecision("lat").notNull(),
  lng: doublePrecision("lng").notNull(),
  walkMeters: integer("walk_meters").notNull(),
  indoorConnected: boolean("indoor_connected").notNull().default(false),
  avgNightlyUsd: numeric("avg_nightly_usd", { precision: 8, scale: 2 }).notNull(),
  includesBreakfast: boolean("includes_breakfast").notNull().default(false),
  supportsSplitFolio: boolean("supports_split_folio").notNull().default(true),
  hotelTier: varchar("hotel_tier", { length: 16 }).notNull(),
  notesZh: text("notes_zh"),
});

export const paperVerifications = pgTable(
  "paper_verifications",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    conferenceId: varchar("conference_id", { length: 40 })
      .notNull()
      .references(() => conferences.id),
    verificationSrc: varchar("verification_src", { length: 24 }).notNull(),
    paperRefMasked: varchar("paper_ref_masked", { length: 32 }),
    trackId: varchar("track_id", { length: 32 }).notNull(),
    domainTags: text("domain_tags").array().notNull().default([]),
    llmConfidence: numeric("llm_confidence", { precision: 4, scale: 3 }),
    status: varchar("status", { length: 16 }).notNull().default("verified"),
    verifiedAt: timestamp("verified_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("uq_verif_user_conf").on(t.userId, t.conferenceId)]
);

export const trips = pgTable("trips", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  conferenceId: varchar("conference_id", { length: 40 })
    .notNull()
    .references(() => conferences.id),
  departCityCode: varchar("depart_city_code", { length: 16 }).notNull(),
  returnCityCode: varchar("return_city_code", { length: 16 }).notNull(),
  checkinDate: date("checkin_date").notNull(),
  checkoutDate: date("checkout_date").notNull(),
  fundingMode: varchar("funding_mode", { length: 16 }).notNull(),
  selectedRouteId: text("selected_route_id"),
  selectedHotelId: text("selected_hotel_id"),
  customHotelUsd: numeric("custom_hotel_usd", { precision: 8, scale: 2 }),
  checklistJson: jsonb("checklist_json").notNull().default({}),
  shareToken: varchar("share_token", { length: 32 }).unique(),
  shareExpiresAt: timestamp("share_expires_at", { withTimezone: true }),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const tripSnapshots = pgTable("trip_snapshots", {
  userId: text("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  stateJson: jsonb("state_json").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const shareCards = pgTable("share_cards", {
  token: varchar("token", { length: 32 }).primaryKey(),
  conferenceId: varchar("conference_id", { length: 40 }).notNull(),
  payloadJson: jsonb("payload_json").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
});

export const roommatePosts = pgTable(
  "roommate_posts",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    conferenceId: varchar("conference_id", { length: 40 })
      .notNull()
      .references(() => conferences.id),
    verificationId: text("verification_id").references(() => paperVerifications.id),
    postType: varchar("post_type", { length: 24 }).notNull(),
    helpDirection: varchar("help_direction", { length: 16 }).notNull().default("seeking"),
    schoolScope: varchar("school_scope", { length: 16 }).notNull().default("all"),
    authorSchoolId: varchar("author_school_id", { length: 64 }),
    authorEduDomain: varchar("author_edu_domain", { length: 120 }),
    title: varchar("title", { length: 120 }),
    compensationNote: varchar("compensation_note", { length: 120 }),
    checkinDate: date("checkin_date").notNull(),
    checkoutDate: date("checkout_date").notNull(),
    genderRule: varchar("gender_rule", { length: 8 }).notNull(),
    needSplitFolio: boolean("need_split_folio").notNull().default(true),
    budgetMaxUsd: numeric("budget_max_usd", { precision: 8, scale: 2 }),
    sleepHabit: varchar("sleep_habit", { length: 64 }),
    noSmoking: boolean("no_smoking").notNull().default(true),
    departureGateway: varchar("departure_gateway", { length: 3 }),
    flightRefPrefix: varchar("flight_ref_prefix", { length: 16 }),
    note: varchar("note", { length: 280 }),
    contactEncrypted: text("contact_encrypted"),
    squadTags: text("squad_tags").array().notNull().default([]),
    maxMembers: smallint("max_members").notNull().default(2),
    maleQuota: smallint("male_quota").notNull().default(0),
    femaleQuota: smallint("female_quota").notNull().default(0),
    anyQuota: smallint("any_quota").notNull().default(2),
    joinMode: varchar("join_mode", { length: 24 }).notNull().default("approval_required"),
    authorPerks: text("author_perks").array().notNull().default([]),
    wantedPerks: text("wanted_perks").array().notNull().default([]),
    socialVibe: varchar("social_vibe", { length: 16 }).notNull().default("ambivert"),
    departCityCode: varchar("depart_city_code", { length: 16 }),
    announcement: varchar("announcement", { length: 280 }),
    status: varchar("status", { length: 16 }).notNull().default("open"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("idx_mates_filter").on(t.conferenceId, t.status, t.genderRule, t.needSplitFolio)]
);

export const roommateRequests = pgTable(
  "roommate_requests",
  {
    id: text("id").primaryKey(),
    postId: text("post_id")
      .notNull()
      .references(() => roommatePosts.id, { onDelete: "cascade" }),
    requesterId: text("requester_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    message: varchar("message", { length: 200 }).notNull(),
    requesterContactEncrypted: text("requester_contact_encrypted"),
    status: varchar("status", { length: 16 }).notNull().default("pending"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("uq_req_post_user").on(t.postId, t.requesterId)]
);

export const roommateReports = pgTable(
  "roommate_reports",
  {
    id: text("id").primaryKey(),
    postId: text("post_id")
      .notNull()
      .references(() => roommatePosts.id, { onDelete: "cascade" }),
    reporterHash: varchar("reporter_hash", { length: 64 }).notNull(),
    reason: varchar("reason", { length: 160 }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("uq_report_post_reporter").on(t.postId, t.reporterHash)]
);

export const policySubmissions = pgTable("policy_submissions", {
  id: text("id").primaryKey(),
  universityName: varchar("university_name", { length: 120 }).notNull(),
  provinceZh: varchar("province_zh", { length: 24 }).notNull(),
  countryCode: varchar("country_code", { length: 2 }).notNull(),
  lodgingUsd: integer("lodging_usd").notNull(),
  foodUsd: integer("food_usd").notNull(),
  incidentalUsd: integer("incidental_usd").notNull(),
  requireGovProcurement: boolean("require_gov_procurement").notNull().default(false),
  sourceDocRef: varchar("source_doc_ref", { length: 160 }).notNull(),
  submitterHash: varchar("submitter_hash", { length: 64 }).notNull(),
  status: varchar("status", { length: 32 }).notNull().default("community_submitted"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const costSurveys = pgTable(
  "cost_surveys",
  {
    id: text("id").primaryKey(),
    conferenceId: varchar("conference_id", { length: 40 })
      .notNull()
      .references(() => conferences.id),
    submitterHash: varchar("submitter_hash", { length: 64 }).notNull(),
    originProvince: varchar("origin_province", { length: 24 }).notNull(),
    fundingMode: varchar("funding_mode", { length: 16 }).notNull(),
    flightRtCny: integer("flight_rt_cny").notNull(),
    hotelNightlyUsd: numeric("hotel_nightly_usd", { precision: 8, scale: 2 }).notNull(),
    dailyLivingUsd: numeric("daily_living_usd", { precision: 8, scale: 2 }),
    visaDays: smallint("visa_days"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("uq_survey_conf_hash").on(t.conferenceId, t.submitterHash)]
);

export const externalCache = pgTable(
  "external_cache",
  {
    cacheKey: text("cache_key").primaryKey(),
    namespace: varchar("namespace", { length: 32 }).notNull(),
    sourceLabel: varchar("source_label", { length: 96 }).notNull(),
    payloadJson: jsonb("payload_json").notNull(),
    fetchedAt: timestamp("fetched_at", { withTimezone: true }).notNull().defaultNow(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  },
  (t) => [index("idx_ext_cache_ns_exp").on(t.namespace, t.expiresAt)]
);

export const datasetSyncRuns = pgTable(
  "dataset_sync_runs",
  {
    id: text("id").primaryKey(),
    source: varchar("source", { length: 40 }).notNull(),
    status: varchar("status", { length: 24 }).notNull(),
    upstreamSha: varchar("upstream_sha", { length: 48 }),
    itemsCount: integer("items_count").notNull().default(0),
    summaryZh: varchar("summary_zh", { length: 240 }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("idx_sync_runs_src_created").on(t.source, t.createdAt)]
);

export const liveConferenceOverrides = pgTable("live_conference_overrides", {
  conferenceId: varchar("conference_id", { length: 48 }).primaryKey(),
  sourceSha: varchar("source_sha", { length: 48 }).notNull(),
  patchJson: jsonb("patch_json").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const squadMembers = pgTable(
  "squad_members",
  {
    id: text("id").primaryKey(),
    postId: text("post_id")
      .notNull()
      .references(() => roommatePosts.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    role: varchar("role", { length: 16 }).notNull().default("member"),
    memberGender: varchar("member_gender", { length: 8 }).notNull().default("U"),
    allocatedSlot: varchar("allocated_slot", { length: 8 }).notNull().default("any"),
    status: varchar("status", { length: 16 }).notNull().default("active"),
    lastReadMsgId: bigint("last_read_msg_id", { mode: "number" }).notNull().default(0),
    joinedAt: timestamp("joined_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("uq_squad_member_post_user").on(t.postId, t.userId),
    index("idx_squad_member_user_status").on(t.userId, t.status),
    index("idx_squad_member_post_status").on(t.postId, t.status),
  ]
);

export const squadMessages = pgTable(
  "squad_messages",
  {
    id: bigserial("id", { mode: "number" }).primaryKey(),
    postId: text("post_id")
      .notNull()
      .references(() => roommatePosts.id, { onDelete: "cascade" }),
    senderId: text("sender_id").references(() => users.id, { onDelete: "set null" }),
    messageType: varchar("message_type", { length: 24 }).notNull().default("text"),
    bodyText: varchar("body_text", { length: 600 }).notNull().default(""),
    cardJson: jsonb("card_json"),
    isDeleted: boolean("is_deleted").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("idx_squad_msg_post_id").on(t.postId, t.id)]
);

export const squadMessageReports = pgTable(
  "squad_message_reports",
  {
    id: text("id").primaryKey(),
    messageId: bigint("message_id", { mode: "number" })
      .notNull()
      .references(() => squadMessages.id, { onDelete: "cascade" }),
    postId: text("post_id")
      .notNull()
      .references(() => roommatePosts.id, { onDelete: "cascade" }),
    reporterHash: varchar("reporter_hash", { length: 64 }).notNull(),
    reason: varchar("reason", { length: 160 }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("uq_squad_msg_report").on(t.messageId, t.reporterHash)]
);

export const userMatchProfiles = pgTable("user_match_profiles", {
  userId: text("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  gender: varchar("gender", { length: 8 }).notNull().default("U"),
  socialVibe: varchar("social_vibe", { length: 16 }).notNull().default("ambivert"),
  tracks: text("tracks").array().notNull().default([]),
  perks: text("perks").array().notNull().default([]),
  customPerks: text("custom_perks").array().notNull().default([]),
  languages: text("languages").array().notNull().default([]),
  bioZh: varchar("bio_zh", { length: 140 }).notNull().default(""),
  wechatEncrypted: text("wechat_encrypted"),
  radarEnabled: boolean("radar_enabled").notNull().default(false),
  radarConferenceIds: text("radar_conference_ids").array().notNull().default([]),
  radarWantedTypes: text("radar_wanted_types").array().notNull().default([]),
  radarWantedPerks: text("radar_wanted_perks").array().notNull().default([]),
  notifyEmailEncrypted: text("notify_email_encrypted"),
  notifyEmailVerifiedAt: timestamp("notify_email_verified_at", { withTimezone: true }),
  radarSentToday: smallint("radar_sent_today").notNull().default(0),
  radarSentDate: date("radar_sent_date"),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const conferenceWorkflows = pgTable(
  "conference_workflows",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    conferenceId: varchar("conference_id", { length: 40 })
      .notNull()
      .references(() => conferences.id),
    status: varchar("status", { length: 24 }).notNull().default("planning"),
    intentJson: jsonb("intent_json").notNull().default({}),
    milestonesJson: jsonb("milestones_json").notNull().default({}),
    expensesJson: jsonb("expenses_json").notNull().default([]),
    checkStateJson: jsonb("check_state_json").notNull().default({}),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("uq_workflow_user_conf").on(t.userId, t.conferenceId),
    index("idx_workflow_user_updated").on(t.userId, t.updatedAt),
  ]
);

export const userFeedback = pgTable(
  "user_feedback",
  {
    id: text("id").primaryKey(),
    category: varchar("category", { length: 32 }).notNull(),
    content: varchar("content", { length: 1200 }).notNull(),
    contactReply: varchar("contact_reply", { length: 120 }),
    pagePath: varchar("page_path", { length: 240 }),
    conferenceId: varchar("conference_id", { length: 48 }),
    schoolId: varchar("school_id", { length: 64 }),
    userId: text("user_id"),
    submitterHash: varchar("submitter_hash", { length: 64 }).notNull(),
    emailNotified: boolean("email_notified").notNull().default(false),
    status: varchar("status", { length: 24 }).notNull().default("open"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("idx_feedback_created").on(t.createdAt)]
);
