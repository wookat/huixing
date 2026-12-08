# 04 · 数据模型与 API 接口规范

| 文档属性 | 内容 |
| :--- | :--- |
| 项目代号 | AnchorPass · 锚程 |
| 数据库选型 | PostgreSQL 16 + Drizzle ORM（严格强类型 + 迁移可追溯） |
| 协议风格 | Next.js Server Actions（同源变更）+ 标准 RESTful JSON API（开放读取与外部异步回调），全量 Zod 校验 |

---

## 一、 核心领域实体关系图（ER Diagram）

```mermaid
erDiagram
  USERS ||--o| USER_PROFILES : "has"
  USERS ||--o{ PAPER_VERIFICATIONS : "verifies"
  USERS ||--o{ TRIPS : "plans"
  USERS ||--o{ ROOMMATE_POSTS : "publishes"
  USERS ||--o{ ROOMMATE_REQUESTS : "initiates"
  UNIVERSITY_POLICIES ||--o{ USER_PROFILES : "applies_to"
  CONFERENCES ||--o{ CONFERENCE_ROUTE_SNAPSHOTS : "has_routes"
  CONFERENCES ||--o{ CONFERENCE_HOTELS : "recommends"
  CONFERENCES ||--o{ PAPER_VERIFICATIONS : "scoped_to"
  CONFERENCES ||--o{ TRIPS : "targets"
  CONFERENCES ||--o{ ROOMMATE_POSTS : "hosts"
  CONFERENCES ||--o{ COST_SURVEYS : "aggregates"
  ROOMMATE_POSTS ||--o{ ROOMMATE_REQUESTS : "receives"
```

---

## 二、 PostgreSQL 核心表结构设计（Production DDL 规范）

> 设计纪律：所有敏感 PII（邮箱原值、真实联系方式）均采用最小留存或应用层加密字段；**零存储身份证号、护照号、银行卡号与证件原始照片**。

```sql
-- 1. 认证用户主表（与 Better Auth 对接）
CREATE TABLE users (
  id                TEXT PRIMARY KEY,
  display_name      VARCHAR(48) NOT NULL,
  edu_email_hash    CHAR(64) UNIQUE NOT NULL,        -- SHA-256(lower(email) + pepper)
  edu_email_domain  VARCHAR(120) NOT NULL,           -- 例: 'jxnu.edu.cn', 'zju.edu.cn'
  school_short      VARCHAR(40),                     -- 认证后展示的高校简称
  gender            VARCHAR(8) NOT NULL CHECK (gender IN ('M', 'F', 'OTHER')),
  l1_verified_at    TIMESTAMPTZ,
  trust_score       SMALLINT NOT NULL DEFAULT 100,   -- 风控信誉分（举报核实扣分/封禁）
  status            VARCHAR(16) NOT NULL DEFAULT 'active',
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. 用户画像与默认行前偏好（支撑「5问一次录入、全站自动推导」）
CREATE TABLE user_profiles (
  user_id           TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  role              VARCHAR(24) NOT NULL,            -- 'undergrad' | 'master' | 'phd' | 'postdoc_faculty'
  policy_id         TEXT REFERENCES university_policies(id),
  default_funding   VARCHAR(16) NOT NULL DEFAULT 'reimbursed', -- 'reimbursed' | 'self'
  visas_held        TEXT[] NOT NULL DEFAULT '{}',    -- 例: '{CA,JP}'（未含 US 自动屏蔽美转）
  home_city_code    VARCHAR(16),                     -- 例: 'CN-HNY'
  school_city_code  VARCHAR(16),                     -- 例: 'CN-SQD'
  default_priority  VARCHAR(24) NOT NULL DEFAULT 'compliant', -- 'compliant'|'cheapest'|'fastest'|'beginner_safe'
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. 学术会议主表（一份配置复制一场顶会）
CREATE TABLE conferences (
  id                VARCHAR(40) PRIMARY KEY,         -- 例: 'aaai-2027', 'cvpr-2027'
  short_name        VARCHAR(32) NOT NULL,            -- 'AAAI-27'
  full_name         VARCHAR(160) NOT NULL,
  discipline        VARCHAR(32) NOT NULL,            -- 'ai' | 'systems' | 'security' | 'hci' ...
  ccf_rank          VARCHAR(8),                      -- 'A' | 'B' | 'C' | 'OTHER'
  country_code      CHAR(2) NOT NULL,                -- 'CA', 'US', 'AT', 'SG'
  city_name_zh      VARCHAR(48) NOT NULL,
  city_name_en      VARCHAR(64) NOT NULL,
  venue_name        VARCHAR(160) NOT NULL,
  venue_address     VARCHAR(240) NOT NULL,
  venue_lat         DOUBLE PRECISION NOT NULL,
  venue_lng         DOUBLE PRECISION NOT NULL,
  airport_iata      CHAR(3) NOT NULL,                -- 'YUL'
  start_date        DATE NOT NULL,
  end_date          DATE NOT NULL,
  early_bird_ddl    DATE,
  playbook_json     JSONB NOT NULL,                  -- 见第三节 Conference Playbook 协议
  is_published      BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. 高校因公出国差旅与报销政策库（支持省/校级继承与众包核验）
CREATE TABLE university_policies (
  id                        TEXT PRIMARY KEY,        -- 例: 'cn-jx-jxnu', 'cn-jx-provincial', 'cn-mof-default'
  scope_level               VARCHAR(16) NOT NULL,    -- 'university' | 'province' | 'national'
  province_code             VARCHAR(16) NOT NULL,
  university_name           VARCHAR(120),
  parent_policy_id          TEXT REFERENCES university_policies(id), -- 未定义项向上继承
  source_doc_ref            VARCHAR(160),            -- 例: '赣财行〔2014〕10 号'（仅B类文档页底展示）
  country_caps_json         JSONB NOT NULL,          -- { "CA": { "lodgingUsd": 210, "foodUsd": 55, "incidentalUsd": 45 } }
  prefer_domestic_carrier   BOOLEAN NOT NULL DEFAULT TRUE,
  require_foreign_oa        BOOLEAN NOT NULL DEFAULT TRUE,
  require_gov_procurement   BOOLEAN NOT NULL DEFAULT FALSE,
  verified_confirmations    INTEGER NOT NULL DEFAULT 1,
  updated_at                TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. 会议国际航线基准快照表（定时任务刷新，按网关与中转签证属性建索引）
CREATE TABLE conference_route_snapshots (
  id                TEXT PRIMARY KEY,
  conference_id     VARCHAR(40) NOT NULL REFERENCES conferences(id) ON DELETE CASCADE,
  gateway_iata      CHAR(3) NOT NULL,                -- 'CAN' | 'HKG' | 'PVG' | 'PEK' | 'TFU'
  carrier_codes     TEXT[] NOT NULL,                 -- '{CA}' | '{QR}' | '{MF,AC}'
  carrier_type      VARCHAR(16) NOT NULL,            -- 'domestic' | 'mixed' | 'foreign'
  transit_airports  TEXT[] NOT NULL,                 -- '{PEK,YVR}' | '{DOH}'
  transit_countries TEXT[] NOT NULL,                 -- '{CN,CA}' | '{QA}'（用于无美签硬过滤！）
  routing_hemisphere VARCHAR(16) NOT NULL,           -- 'pacific' | 'atlantic'
  stops_count       SMALLINT NOT NULL,
  price_standard_cny INTEGER NOT NULL,
  price_student_cny  INTEGER NOT NULL,
  outbound_minutes  INTEGER NOT NULL,
  return_minutes    INTEGER NOT NULL,
  min_layover_mins  INTEGER,
  includes_checked_bag BOOLEAN NOT NULL DEFAULT TRUE,
  schedule_json     JSONB NOT NULL,
  scraped_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_routes_conf_gw ON conference_route_snapshots (conference_id, gateway_iata);

-- 6. 会议推荐酒店与水单合规表
CREATE TABLE conference_hotels (
  id                   TEXT PRIMARY KEY,
  conference_id        VARCHAR(40) NOT NULL REFERENCES conferences(id) ON DELETE CASCADE,
  name                 VARCHAR(160) NOT NULL,
  lat                  DOUBLE PRECISION NOT NULL,
  lng                  DOUBLE PRECISION NOT NULL,
  walk_meters          INTEGER NOT NULL,
  indoor_connected     BOOLEAN NOT NULL DEFAULT FALSE,
  avg_nightly_usd      NUMERIC(8,2) NOT NULL,
  includes_breakfast   BOOLEAN NOT NULL DEFAULT FALSE,
  supports_split_folio BOOLEAN NOT NULL DEFAULT TRUE, -- 财务拼房报销核心校验项
  hotel_tier           VARCHAR(16) NOT NULL,          -- 'conference_core' | 'value_chain' | 'budget_hostel'
  notes_zh             TEXT
);

-- 7. AI 论文与参会真实性核验表（零原图落盘）
CREATE TABLE paper_verifications (
  id                TEXT PRIMARY KEY,
  user_id           TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  conference_id     VARCHAR(40) NOT NULL REFERENCES conferences(id),
  verification_src  VARCHAR(24) NOT NULL,            -- 'openreview_api' | 'arxiv_match' | 'ephemeral_vlm'
  paper_ref_masked  VARCHAR(32),                     -- 脱敏展示如 '#33***'
  track_id          VARCHAR(32) NOT NULL,            -- 'llm' | 'cv' | 'robotics' | 'safety' | 'datamining'
  domain_tags       TEXT[] NOT NULL DEFAULT '{}',
  llm_confidence    NUMERIC(4,3),
  status            VARCHAR(16) NOT NULL DEFAULT 'verified', -- 'pending' | 'verified' | 'rejected'
  verified_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, conference_id)
);
CREATE INDEX idx_verif_tags ON paper_verifications USING GIN (domain_tags);

-- 8. 用户个人参会行程方案表（云端同步 + 脱敏安心分享 Token）
CREATE TABLE trips (
  id                TEXT PRIMARY KEY,
  user_id           TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  conference_id     VARCHAR(40) NOT NULL REFERENCES conferences(id),
  depart_city_code  VARCHAR(16) NOT NULL,
  return_city_code  VARCHAR(16) NOT NULL,
  checkin_date      DATE NOT NULL,
  checkout_date     DATE NOT NULL,
  funding_mode      VARCHAR(16) NOT NULL,
  selected_route_id TEXT REFERENCES conference_route_snapshots(id),
  selected_hotel_id TEXT REFERENCES conference_hotels(id),
  custom_hotel_usd  NUMERIC(8,2),
  checklist_json    JSONB NOT NULL DEFAULT '{}',     -- 报销+打包进度同步
  share_token       CHAR(32) UNIQUE,                 -- /share/[token] 脱敏安心卡专用
  share_expires_at  TIMESTAMPTZ,
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. 认证拼房与学术搭子帖子表
CREATE TABLE roommate_posts (
  id                TEXT PRIMARY KEY,
  user_id           TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  conference_id     VARCHAR(40) NOT NULL REFERENCES conferences(id),
  verification_id   TEXT NOT NULL REFERENCES paper_verifications(id),
  post_type         VARCHAR(16) NOT NULL,            -- 'roommate' | 'companion'
  checkin_date      DATE NOT NULL,
  checkout_date     DATE NOT NULL,
  gender_rule       VARCHAR(8) NOT NULL CHECK (gender_rule IN ('M', 'F')),
  need_split_folio  BOOLEAN NOT NULL DEFAULT TRUE,
  budget_max_usd    NUMERIC(8,2),
  sleep_habit       VARCHAR(64),
  no_smoking        BOOLEAN NOT NULL DEFAULT TRUE,
  departure_gateway CHAR(3),
  flight_ref_prefix VARCHAR(16),                     -- 例: 'CA998'（供同班机匹配）
  note              VARCHAR(280),
  contact_encrypted TEXT NOT NULL,                   -- AES-256-GCM 加密，仅双方确认同意后解密下发
  status            VARCHAR(16) NOT NULL DEFAULT 'open', -- 'open' | 'matched' | 'withdrawn' | 'removed'
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_mates_filter ON roommate_posts (conference_id, status, gender_rule, need_split_folio);

-- 10. 拼房/搭子破冰意向申请表（双向同意才解锁联系方式）
CREATE TABLE roommate_requests (
  id                TEXT PRIMARY KEY,
  post_id           TEXT NOT NULL REFERENCES roommate_posts(id) ON DELETE CASCADE,
  requester_id      TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  message           VARCHAR(200) NOT NULL,
  status            VARCHAR(16) NOT NULL DEFAULT 'pending', -- 'pending' | 'accepted' | 'declined' | 'withdrawn'
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (post_id, requester_id)
);

-- 11. 匿名真实参会消费众包表
CREATE TABLE cost_surveys (
  id                TEXT PRIMARY KEY,
  conference_id     VARCHAR(40) NOT NULL REFERENCES conferences(id),
  submitter_hash    CHAR(64) NOT NULL,               -- 防同一用户刷数据，但与实名解耦
  origin_province   VARCHAR(24) NOT NULL,
  funding_mode      VARCHAR(16) NOT NULL,
  flight_rt_cny     INTEGER NOT NULL CHECK (flight_rt_cny BETWEEN 1500 AND 50000),
  hotel_nightly_usd NUMERIC(8,2) NOT NULL CHECK (hotel_nightly_usd BETWEEN 20 AND 800),
  daily_living_usd  NUMERIC(8,2) CHECK (daily_living_usd BETWEEN 10 AND 300),
  visa_days         SMALLINT CHECK (visa_days BETWEEN 1 AND 180),
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (conference_id, submitter_hash)
);
```

---

## 三、 标准化 Conference Playbook JSON 协议（多会议规模复制底座）

新增任何一场国际顶会（如 CVPR 2027、ICML 2027、NeurIPS 2027），只需新增一条遵循以下 Zod Schema 的 JSON 配置包，无需修改前端组件或后端接口：

```json
{
  "schemaVersion": "1.0",
  "conferenceId": "aaai-2027",
  "climate": {
    "avgLowC": -14,
    "avgHighC": -4,
    "seasonProfile": "extreme_winter_snow",
    "dressCode": "ai_casual_layered"
  },
  "localTransit": {
    "expressName": "STM 747 机场快线",
    "fareLocal": 11.25,
    "currency": "CAD",
    "durationMinutes": [45, 60],
    "perk": "车票直接含 24 小时全蒙特利尔 STM 地铁与公交无限乘车",
    "stops": [{ "name": "René-Lévesque / Jeanne-Mance", "lat": 45.5045, "lng": -73.5642 }]
  },
  "taxAndTip": {
    "salesTaxPct": 14.975,
    "dineInTipOptions": [0, 15, 18],
    "tipBasis": "pre_tax"
  },
  "emergency": {
    "localPolice": "911",
    "consulateName": "中国驻蒙特利尔总领馆",
    "consulatePhone": "+1-514-933-8891",
    "mfaGlobalHotline": "+86-10-12308"
  },
  "grantsAndVolunteering": [
    { "type": "student_volunteer", "benefit": "免除学生注册费（约省 $390）", "estDeadlineOffsetDays": -60 },
    { "type": "travel_grant", "benefit": "差旅/住宿部分资助", "estDeadlineOffsetDays": -75 }
  ]
}
```

---

## 四、 核心 API 接口契约与防刷限流规范

| 端点 | 方法 | 鉴权 | 核心请求 / 响应 | 限流策略（Redis） |
| :--- | :--- | :--- | :--- | :--- |
| `/api/auth/otp/send` | `POST` | 公开 + 静默人机 | `{ email }` → 校域校验后路由阿里云 DirectMail / Resend 下发 6 位码 | 同邮箱 60s/次，同 IP 10次/小时 |
| `/api/conferences/[id]/plan` | `POST` | 公开/登录 | 接收 `UserIntent` (5 问) → 返回 `DerivedContext` + 排序后门到门路线、合规酒店、预算汇总与阶段清单 | 60次/分钟/IP |
| `/api/verify/paper` | `POST` | 须 L1 已登 | `multipart/form-data`（脱敏截图）或 `{ openreviewUrl, title, abstract }` → 异步返回 `jobId`（前端按钮原地长成进度卡轮询/SSE 状态） | 5次/天/用户 |
| `/api/verify/paper/[jobId]` | `GET` | 须 L1 已登 | 返回 `{ stage: 1..4, progress, result?: { trackId, domainTags } }` | 30次/分钟/用户 |
| `/api/conferences/[id]/mates` | `GET` | 公开脱敏 / L1 完整 | 支持 `?track=&gender=&folio=&checkin=&checkout=&type=`；服务端计算并附带 `overlapNights` 字段；**响应体绝不下发 `contact_encrypted`** | 60次/分钟 |
| `/api/mates/[postId]/requests` | `POST` | 须 L1+L2 核验 | 发起拼房/搭子破冰申请 `{ message }`；仅当发帖人调用 `PATCH .../accept` 后，双方通过 `/api/mates/requests/[id]/contact` 获取限时解密联系方式 | 10次/天/用户 |
| `/api/trips/[id]/share` | `POST` | 须登录 | 生成/刷新 30 天有效 `share_token`，返回 `/share/[token]` 脱敏链接（自动剔除预算、PIN 与私密笔记） | 10次/小时/用户 |
| `/api/conferences/[id]/surveys` | `POST` | 须 L1 已登 | 提交匿名消费样本，返回最新聚合 `P25 / P50 / P75`（防重复刷分基于 `submitter_hash` 幂等覆盖） | 3次/会议/用户 |

### 统一响应与错误码规范
所有接口返回统一信封 `{ ok: boolean, data?: T, error?: { code: string, message: string, consequence?: string, field?: string } }`，其中 `consequence` 字段直接服务于 `suzhe-ui` 报错规范（明确告知用户「草稿已保留 / 款项未扣 / 可选替代动作」）。
