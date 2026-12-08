import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { CONFERENCES, resolveConferencePlaybook, UNIVERSITY_POLICIES } from "@anchorpass/playbooks";
import * as schema from "./schema";

export type AnchorDb = NodePgDatabase<typeof schema>;

let poolInstance: Pool | null = null;
let dbInstance: AnchorDb | null = null;
let initPromise: Promise<AnchorDb | null> | null = null;

function createPool(): Pool | null {
  const url = (process.env.DATABASE_URL || "").trim();
  if (!url) return null;
  const useSsl =
    process.env.DATABASE_SSL === "true" ||
    url.includes("sslmode=require") ||
    url.includes("sslmode=verify");
  return new Pool({
    connectionString: url,
    max: Number(process.env.DATABASE_POOL_MAX || 8),
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 5_000,
    ...(useSsl ? { ssl: { rejectUnauthorized: false } } : {}),
  });
}

export function getPool(): Pool | null {
  if (!poolInstance) {
    poolInstance = createPool();
  }
  return poolInstance;
}

export function getDb(): AnchorDb | null {
  if (!dbInstance) {
    const pool = getPool();
    if (!pool) return null;
    dbInstance = drizzle(pool, { schema });
  }
  return dbInstance;
}

const BOOTSTRAP_DDL = `
CREATE TABLE IF NOT EXISTS university_policies (
  id text PRIMARY KEY,
  scope_level varchar(16) NOT NULL,
  province_code varchar(16) NOT NULL,
  university_name varchar(120),
  parent_policy_id text,
  source_doc_ref varchar(160),
  country_caps_json jsonb NOT NULL,
  prefer_domestic_carrier boolean NOT NULL DEFAULT true,
  require_foreign_oa boolean NOT NULL DEFAULT true,
  require_gov_procurement boolean NOT NULL DEFAULT false,
  verified_confirmations integer NOT NULL DEFAULT 1,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS users (
  id text PRIMARY KEY,
  display_name varchar(48) NOT NULL,
  zalize_email varchar(160) UNIQUE,
  edu_email_hash varchar(64) UNIQUE,
  edu_email_domain varchar(120),
  school_short varchar(40),
  gender varchar(8) NOT NULL DEFAULT 'U',
  l1_verified_at timestamptz,
  trust_score smallint NOT NULL DEFAULT 100,
  status varchar(16) NOT NULL DEFAULT 'active',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS edu_otp_challenges (
  id text PRIMARY KEY,
  email_hash varchar(64) NOT NULL,
  email_domain varchar(120) NOT NULL,
  code_hash varchar(64) NOT NULL,
  attempts smallint NOT NULL DEFAULT 0,
  expires_at timestamptz NOT NULL,
  consumed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_otp_email_created ON edu_otp_challenges (email_hash, created_at);

CREATE TABLE IF NOT EXISTS user_profiles (
  user_id text PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  role varchar(24) NOT NULL,
  policy_id text REFERENCES university_policies(id),
  default_funding varchar(16) NOT NULL DEFAULT 'reimbursed',
  visas_held text[] NOT NULL DEFAULT '{}',
  home_city_code varchar(16),
  school_city_code varchar(16),
  default_priority varchar(24) NOT NULL DEFAULT 'compliant',
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS conferences (
  id varchar(40) PRIMARY KEY,
  short_name varchar(32) NOT NULL,
  full_name varchar(160) NOT NULL,
  discipline varchar(32) NOT NULL,
  ccf_rank varchar(8),
  country_code varchar(2) NOT NULL,
  city_name_zh varchar(48) NOT NULL,
  city_name_en varchar(64) NOT NULL,
  venue_name varchar(160) NOT NULL,
  venue_address varchar(240) NOT NULL,
  venue_lat double precision NOT NULL,
  venue_lng double precision NOT NULL,
  airport_iata varchar(3) NOT NULL,
  start_date date NOT NULL,
  end_date date NOT NULL,
  early_bird_ddl date,
  playbook_json jsonb NOT NULL,
  is_published boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS conference_route_snapshots (
  id text PRIMARY KEY,
  conference_id varchar(40) NOT NULL REFERENCES conferences(id) ON DELETE CASCADE,
  gateway_iata varchar(3) NOT NULL,
  carrier_codes text[] NOT NULL,
  carrier_type varchar(16) NOT NULL,
  transit_airports text[] NOT NULL,
  transit_countries text[] NOT NULL,
  routing_hemisphere varchar(16) NOT NULL,
  stops_count smallint NOT NULL,
  price_standard_cny integer NOT NULL,
  price_student_cny integer NOT NULL,
  outbound_minutes integer NOT NULL,
  return_minutes integer NOT NULL,
  min_layover_mins integer,
  includes_checked_bag boolean NOT NULL DEFAULT true,
  schedule_json jsonb NOT NULL,
  scraped_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_routes_conf_gw ON conference_route_snapshots (conference_id, gateway_iata);

CREATE TABLE IF NOT EXISTS conference_hotels (
  id text PRIMARY KEY,
  conference_id varchar(40) NOT NULL REFERENCES conferences(id) ON DELETE CASCADE,
  name varchar(160) NOT NULL,
  lat double precision NOT NULL,
  lng double precision NOT NULL,
  walk_meters integer NOT NULL,
  indoor_connected boolean NOT NULL DEFAULT false,
  avg_nightly_usd numeric(8, 2) NOT NULL,
  includes_breakfast boolean NOT NULL DEFAULT false,
  supports_split_folio boolean NOT NULL DEFAULT true,
  hotel_tier varchar(16) NOT NULL,
  notes_zh text
);

CREATE TABLE IF NOT EXISTS paper_verifications (
  id text PRIMARY KEY,
  user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  conference_id varchar(40) NOT NULL REFERENCES conferences(id),
  verification_src varchar(24) NOT NULL,
  paper_ref_masked varchar(32),
  track_id varchar(32) NOT NULL,
  domain_tags text[] NOT NULL DEFAULT '{}',
  llm_confidence numeric(4, 3),
  status varchar(16) NOT NULL DEFAULT 'verified',
  verified_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_verif_user_conf ON paper_verifications (user_id, conference_id);

CREATE TABLE IF NOT EXISTS trips (
  id text PRIMARY KEY,
  user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  conference_id varchar(40) NOT NULL REFERENCES conferences(id),
  depart_city_code varchar(16) NOT NULL,
  return_city_code varchar(16) NOT NULL,
  checkin_date date NOT NULL,
  checkout_date date NOT NULL,
  funding_mode varchar(16) NOT NULL,
  selected_route_id text,
  selected_hotel_id text,
  custom_hotel_usd numeric(8, 2),
  checklist_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  share_token varchar(32) UNIQUE,
  share_expires_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS trip_snapshots (
  user_id text PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  state_json jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS share_cards (
  token varchar(32) PRIMARY KEY,
  conference_id varchar(40) NOT NULL,
  payload_json jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL
);

CREATE TABLE IF NOT EXISTS roommate_posts (
  id text PRIMARY KEY,
  user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  conference_id varchar(40) NOT NULL REFERENCES conferences(id),
  verification_id text REFERENCES paper_verifications(id),
  post_type varchar(24) NOT NULL,
  help_direction varchar(16) NOT NULL DEFAULT 'seeking',
  school_scope varchar(16) NOT NULL DEFAULT 'all',
  author_school_id varchar(64),
  author_edu_domain varchar(120),
  title varchar(120),
  compensation_note varchar(120),
  checkin_date date NOT NULL,
  checkout_date date NOT NULL,
  gender_rule varchar(8) NOT NULL,
  need_split_folio boolean NOT NULL DEFAULT true,
  budget_max_usd numeric(8, 2),
  sleep_habit varchar(64),
  no_smoking boolean NOT NULL DEFAULT true,
  departure_gateway varchar(3),
  flight_ref_prefix varchar(16),
  note varchar(280),
  contact_encrypted text,
  status varchar(16) NOT NULL DEFAULT 'open',
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE roommate_posts ALTER COLUMN verification_id DROP NOT NULL;
ALTER TABLE roommate_posts ALTER COLUMN contact_encrypted DROP NOT NULL;
ALTER TABLE roommate_posts ALTER COLUMN post_type TYPE varchar(24);
ALTER TABLE roommate_posts ADD COLUMN IF NOT EXISTS help_direction varchar(16) NOT NULL DEFAULT 'seeking';
ALTER TABLE roommate_posts ADD COLUMN IF NOT EXISTS school_scope varchar(16) NOT NULL DEFAULT 'all';
ALTER TABLE roommate_posts ADD COLUMN IF NOT EXISTS author_school_id varchar(64);
ALTER TABLE roommate_posts ADD COLUMN IF NOT EXISTS author_edu_domain varchar(120);
ALTER TABLE roommate_posts ADD COLUMN IF NOT EXISTS title varchar(120);
ALTER TABLE roommate_posts ADD COLUMN IF NOT EXISTS compensation_note varchar(120);
ALTER TABLE roommate_posts ADD COLUMN IF NOT EXISTS squad_tags text[] NOT NULL DEFAULT '{}';
ALTER TABLE roommate_posts ADD COLUMN IF NOT EXISTS max_members smallint NOT NULL DEFAULT 2;
ALTER TABLE roommate_posts ADD COLUMN IF NOT EXISTS male_quota smallint NOT NULL DEFAULT 0;
ALTER TABLE roommate_posts ADD COLUMN IF NOT EXISTS female_quota smallint NOT NULL DEFAULT 0;
ALTER TABLE roommate_posts ADD COLUMN IF NOT EXISTS any_quota smallint NOT NULL DEFAULT 2;
ALTER TABLE roommate_posts ADD COLUMN IF NOT EXISTS join_mode varchar(24) NOT NULL DEFAULT 'approval_required';
ALTER TABLE roommate_posts ADD COLUMN IF NOT EXISTS author_perks text[] NOT NULL DEFAULT '{}';
ALTER TABLE roommate_posts ADD COLUMN IF NOT EXISTS wanted_perks text[] NOT NULL DEFAULT '{}';
ALTER TABLE roommate_posts ADD COLUMN IF NOT EXISTS social_vibe varchar(16) NOT NULL DEFAULT 'ambivert';
ALTER TABLE roommate_posts ADD COLUMN IF NOT EXISTS depart_city_code varchar(16);
ALTER TABLE roommate_posts ADD COLUMN IF NOT EXISTS announcement varchar(280);
CREATE INDEX IF NOT EXISTS idx_mates_filter ON roommate_posts (conference_id, status, gender_rule, need_split_folio);
CREATE INDEX IF NOT EXISTS idx_mates_scope ON roommate_posts (conference_id, status, post_type, school_scope);

CREATE TABLE IF NOT EXISTS roommate_requests (
  id text PRIMARY KEY,
  post_id text NOT NULL REFERENCES roommate_posts(id) ON DELETE CASCADE,
  requester_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  message varchar(200) NOT NULL,
  requester_contact_encrypted text,
  status varchar(16) NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE roommate_requests ADD COLUMN IF NOT EXISTS requester_contact_encrypted text;
CREATE UNIQUE INDEX IF NOT EXISTS uq_req_post_user ON roommate_requests (post_id, requester_id);

CREATE TABLE IF NOT EXISTS roommate_reports (
  id text PRIMARY KEY,
  post_id text NOT NULL REFERENCES roommate_posts(id) ON DELETE CASCADE,
  reporter_hash varchar(64) NOT NULL,
  reason varchar(160) NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_report_post_reporter ON roommate_reports (post_id, reporter_hash);

CREATE TABLE IF NOT EXISTS policy_submissions (
  id text PRIMARY KEY,
  university_name varchar(120) NOT NULL,
  province_zh varchar(24) NOT NULL,
  country_code varchar(2) NOT NULL,
  lodging_usd integer NOT NULL,
  food_usd integer NOT NULL,
  incidental_usd integer NOT NULL,
  require_gov_procurement boolean NOT NULL DEFAULT false,
  source_doc_ref varchar(160) NOT NULL,
  submitter_hash varchar(64) NOT NULL,
  status varchar(32) NOT NULL DEFAULT 'community_submitted',
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE policy_submissions ALTER COLUMN status TYPE varchar(32);

CREATE TABLE IF NOT EXISTS cost_surveys (
  id text PRIMARY KEY,
  conference_id varchar(40) NOT NULL REFERENCES conferences(id),
  submitter_hash varchar(64) NOT NULL,
  origin_province varchar(24) NOT NULL,
  funding_mode varchar(16) NOT NULL,
  flight_rt_cny integer NOT NULL,
  hotel_nightly_usd numeric(8, 2) NOT NULL,
  daily_living_usd numeric(8, 2),
  visa_days smallint,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_survey_conf_hash ON cost_surveys (conference_id, submitter_hash);

CREATE TABLE IF NOT EXISTS external_cache (
  cache_key text PRIMARY KEY,
  namespace varchar(32) NOT NULL,
  source_label varchar(96) NOT NULL,
  payload_json jsonb NOT NULL,
  fetched_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_ext_cache_ns_exp ON external_cache (namespace, expires_at);

CREATE TABLE IF NOT EXISTS dataset_sync_runs (
  id text PRIMARY KEY,
  source varchar(40) NOT NULL,
  status varchar(24) NOT NULL,
  upstream_sha varchar(48),
  items_count integer NOT NULL DEFAULT 0,
  summary_zh varchar(240) NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_sync_runs_src_created ON dataset_sync_runs (source, created_at);

CREATE TABLE IF NOT EXISTS live_conference_overrides (
  conference_id varchar(48) PRIMARY KEY,
  source_sha varchar(48) NOT NULL,
  patch_json jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS squad_members (
  id text PRIMARY KEY,
  post_id text NOT NULL REFERENCES roommate_posts(id) ON DELETE CASCADE,
  user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role varchar(16) NOT NULL DEFAULT 'member',
  member_gender varchar(8) NOT NULL DEFAULT 'U',
  allocated_slot varchar(8) NOT NULL DEFAULT 'any',
  status varchar(16) NOT NULL DEFAULT 'active',
  last_read_msg_id bigint NOT NULL DEFAULT 0,
  joined_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_squad_member_post_user ON squad_members (post_id, user_id);
CREATE INDEX IF NOT EXISTS idx_squad_member_user_status ON squad_members (user_id, status);
CREATE INDEX IF NOT EXISTS idx_squad_member_post_status ON squad_members (post_id, status);

CREATE TABLE IF NOT EXISTS squad_messages (
  id bigserial PRIMARY KEY,
  post_id text NOT NULL REFERENCES roommate_posts(id) ON DELETE CASCADE,
  sender_id text REFERENCES users(id) ON DELETE SET NULL,
  message_type varchar(24) NOT NULL DEFAULT 'text',
  body_text varchar(600) NOT NULL DEFAULT '',
  card_json jsonb,
  is_deleted boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_squad_msg_post_id ON squad_messages (post_id, id);

CREATE TABLE IF NOT EXISTS squad_message_reports (
  id text PRIMARY KEY,
  message_id bigint NOT NULL REFERENCES squad_messages(id) ON DELETE CASCADE,
  post_id text NOT NULL REFERENCES roommate_posts(id) ON DELETE CASCADE,
  reporter_hash varchar(64) NOT NULL,
  reason varchar(160) NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_squad_msg_report ON squad_message_reports (message_id, reporter_hash);

CREATE TABLE IF NOT EXISTS user_match_profiles (
  user_id text PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  gender varchar(8) NOT NULL DEFAULT 'U',
  social_vibe varchar(16) NOT NULL DEFAULT 'ambivert',
  tracks text[] NOT NULL DEFAULT '{}',
  perks text[] NOT NULL DEFAULT '{}',
  custom_perks text[] NOT NULL DEFAULT '{}',
  languages text[] NOT NULL DEFAULT '{}',
  bio_zh varchar(140) NOT NULL DEFAULT '',
  wechat_encrypted text,
  radar_enabled boolean NOT NULL DEFAULT false,
  radar_conference_ids text[] NOT NULL DEFAULT '{}',
  radar_wanted_types text[] NOT NULL DEFAULT '{}',
  radar_wanted_perks text[] NOT NULL DEFAULT '{}',
  notify_email_encrypted text,
  notify_email_verified_at timestamptz,
  radar_sent_today smallint NOT NULL DEFAULT 0,
  radar_sent_date date,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS conference_workflows (
  id text PRIMARY KEY,
  user_id text NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  conference_id varchar(40) NOT NULL REFERENCES conferences(id),
  status varchar(24) NOT NULL DEFAULT 'planning',
  intent_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  milestones_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  expenses_json jsonb NOT NULL DEFAULT '[]'::jsonb,
  check_state_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_workflow_user_conf ON conference_workflows (user_id, conference_id);
CREATE INDEX IF NOT EXISTS idx_workflow_user_updated ON conference_workflows (user_id, updated_at);

CREATE TABLE IF NOT EXISTS user_feedback (
  id text PRIMARY KEY,
  category varchar(32) NOT NULL,
  content varchar(1200) NOT NULL,
  contact_reply varchar(120),
  page_path varchar(240),
  conference_id varchar(48),
  school_id varchar(64),
  user_id text,
  submitter_hash varchar(64) NOT NULL,
  email_notified boolean NOT NULL DEFAULT false,
  status varchar(24) NOT NULL DEFAULT 'open',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_feedback_created ON user_feedback (created_at DESC);

INSERT INTO squad_members (id, post_id, user_id, role, member_gender, allocated_slot, status, last_read_msg_id, joined_at)
SELECT 'sm_ldr_' || md5(rp.id || ':' || rp.user_id),
       rp.id,
       rp.user_id,
       'leader',
       CASE WHEN rp.gender_rule IN ('M','F') THEN rp.gender_rule ELSE 'U' END,
       CASE WHEN rp.gender_rule = 'M' AND rp.male_quota > 0 THEN 'M'
            WHEN rp.gender_rule = 'F' AND rp.female_quota > 0 THEN 'F'
            ELSE 'any' END,
       'active',
       0,
       rp.created_at
FROM roommate_posts rp
ON CONFLICT (post_id, user_id) DO NOTHING;

INSERT INTO squad_members (id, post_id, user_id, role, member_gender, allocated_slot, status, last_read_msg_id, joined_at)
SELECT 'sm_req_' || md5(rr.post_id || ':' || rr.requester_id),
       rr.post_id,
       rr.requester_id,
       'member',
       COALESCE(NULLIF(u.gender, ''), 'U'),
       'any',
       'active',
       0,
       rr.created_at
FROM roommate_requests rr
LEFT JOIN users u ON u.id = rr.requester_id
WHERE rr.status = 'accepted'
ON CONFLICT (post_id, user_id) DO NOTHING;
`;

async function bootstrapDatabase(): Promise<AnchorDb | null> {
  const pool = getPool();
  const db = getDb();
  if (!pool || !db) return null;

  await pool.query(BOOTSTRAP_DDL);

  // Batch insert university policies (1,000+ entries) in chunks of 200 for fast startup
  const chunkSize = 200;
  for (let i = 0; i < UNIVERSITY_POLICIES.length; i += chunkSize) {
    const chunk = UNIVERSITY_POLICIES.slice(i, i + chunkSize).map((p) => ({
      id: p.id,
      scopeLevel: p.scopeLevel.slice(0, 16),
      provinceCode: p.provinceZh.slice(0, 16),
      universityName: p.universityNameZh.slice(0, 120),
      parentPolicyId: p.parentPolicyId ?? null,
      sourceDocRef: p.sourceDocRef.slice(0, 160),
      countryCapsJson: p.countryCaps,
      preferDomesticCarrier: p.preferDomesticCarrier,
      requireForeignOa: p.requireForeignCarrierOa,
      requireGovProcurement: p.requireGovProcurement,
      verifiedConfirmations: p.verifiedCount,
    }));
    await db.insert(schema.universityPolicies).values(chunk).onConflictDoNothing();
  }

  for (const c of CONFERENCES) {
    await db
      .insert(schema.conferences)
      .values({
        id: c.id.slice(0, 40),
        shortName: c.shortName.slice(0, 32),
        fullName: c.fullName.slice(0, 160),
        discipline: c.discipline.slice(0, 32),
        ccfRank: c.ccfRank.slice(0, 8),
        countryCode: c.countryCode.slice(0, 2),
        cityNameZh: c.cityZh.slice(0, 48),
        cityNameEn: c.cityEn.slice(0, 64),
        venueName: c.venueName.slice(0, 160),
        venueAddress: c.venueAddress.slice(0, 240),
        venueLat: c.venueLat,
        venueLng: c.venueLng,
        airportIata: c.airportIata.slice(0, 3),
        startDate: c.startDate,
        endDate: c.endDate,
        earlyBirdDdl: c.earlyBirdDeadline,
        playbookJson: {
          climate: c.climate,
          localTransit: c.localTransit,
          taxAndTip: c.taxAndTip,
        },
        isPublished: true,
      })
      .onConflictDoUpdate({
        target: schema.conferences.id,
        set: {
          shortName: c.shortName.slice(0, 32),
          fullName: c.fullName.slice(0, 160),
          discipline: c.discipline.slice(0, 32),
          ccfRank: c.ccfRank.slice(0, 8),
          countryCode: c.countryCode.slice(0, 2),
          cityNameZh: c.cityZh.slice(0, 48),
          cityNameEn: c.cityEn.slice(0, 64),
          venueName: c.venueName.slice(0, 160),
          venueAddress: c.venueAddress.slice(0, 240),
          venueLat: c.venueLat,
          venueLng: c.venueLng,
          airportIata: c.airportIata.slice(0, 3),
          startDate: c.startDate,
          endDate: c.endDate,
          earlyBirdDdl: c.earlyBirdDeadline,
          playbookJson: {
            climate: c.climate,
            localTransit: c.localTransit,
            taxAndTip: c.taxAndTip,
          },
          isPublished: true,
          updatedAt: new Date(),
        },
      });
  }

  return db;
}

export async function ensureConferenceExists(db: AnchorDb, conferenceId: string): Promise<string> {
  const c = resolveConferencePlaybook(conferenceId);
  const safeId = c.id.slice(0, 40);
  await db
    .insert(schema.conferences)
    .values({
      id: safeId,
      shortName: c.shortName.slice(0, 32),
      fullName: c.fullName.slice(0, 160),
      discipline: c.discipline.slice(0, 32),
      ccfRank: c.ccfRank.slice(0, 8),
      countryCode: c.countryCode.slice(0, 2),
      cityNameZh: c.cityZh.slice(0, 48),
      cityNameEn: c.cityEn.slice(0, 64),
      venueName: c.venueName.slice(0, 160),
      venueAddress: c.venueAddress.slice(0, 240),
      venueLat: c.venueLat,
      venueLng: c.venueLng,
      airportIata: c.airportIata.slice(0, 3),
      startDate: c.startDate,
      endDate: c.endDate,
      earlyBirdDdl: c.earlyBirdDeadline,
      playbookJson: {
        climate: c.climate,
        localTransit: c.localTransit,
        taxAndTip: c.taxAndTip,
      },
      isPublished: true,
    })
    .onConflictDoNothing();
  return safeId;
}

export async function ensureDbReady(): Promise<AnchorDb | null> {
  if (!process.env.DATABASE_URL) return null;
  if (!initPromise) {
    initPromise = bootstrapDatabase().catch((err) => {
      initPromise = null;
      console.error("[anchorpass/db] bootstrap failed:", err instanceof Error ? err.message : err);
      throw err;
    });
  }
  return initPromise;
}

export async function pingDb(): Promise<boolean> {
  const pool = getPool();
  if (!pool) return false;
  try {
    await pool.query("SELECT 1");
    return true;
  } catch {
    return false;
  }
}
