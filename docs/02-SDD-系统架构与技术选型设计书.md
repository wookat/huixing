# 02 · 系统架构与技术选型设计书（SDD）

| 文档属性 | 内容 |
| :--- | :--- |
| 项目代号 | AnchorPass · 锚程 |
| 文档版本 | v1.0（生产架构基线） |
| 架构目标 | 支撑从单会 MVP 平滑演进至 50+ 国际顶会与 10 万级学生社区，**避免中途推倒重构** |

---

## 一、 核心架构原则

1. **领域逻辑前后端同构（Zero Drift）**：路线打分算法、5 问推导规则、高校报销上限校验、签证倒推甘特计算、文书模板注水全部沉淀在纯 TypeScript 共享包 `packages/domain`，前端乐观交互与后端 API 校验共用同一套代码与单测。
2. **渲染策略按页面类型分治（对齐 `suzhe-ui`）**：
   - 品牌首页（A 类）与签证/高校政策文档（B 类）采用 **SSG / ISR 静态增量渲染**，兼顾零白屏与百度/Google 自然搜索获客；
   - 规划工作台与拼房广场（C 类）采用 **Server Components 首帧直出数据 + Client Islands 细粒度交互**，践行「首帧即有数据、尽量不做骨架屏」原则；
   - 认证与分享页（D 类 `.editorial`）在 `<head>` 内联防白闪主题脚本，按设备尺寸按需加载大视觉资产。
3. **中国内地高校网络优先（China-First Reliability）**：摒弃易被墙或突然收费的第三方瓦片/字体/海外发信服务，从架构第一天就解决 `.edu.cn` 邮件进垃圾箱、国内打开慢、瓦片被锁 API Key 等致命隐患。

---

## 二、 生产级技术栈选型与论证

| 技术层面 | 选定技术栈 | 关键选型理由（对比被淘汰方案） |
| :--- | :--- | :--- |
| **代码仓库治理** | **pnpm Workspaces + Turborepo** | 严格隔离 `apps/web`、`packages/domain`、`packages/ui`、`packages/db`、`packages/playbooks`，杜绝业务代码、UI 组件与数据库逻辑搅成一团，天然支持未来抽离独立小程序/移动端 API。 |
| **前端与 BFF 框架** | **Next.js 15 (App Router) + React 19 + TypeScript (Strict)** | 相比纯 Vite SPA：自带 SSR/ISR 解决文档站 SEO 与首帧直出、通过 Route Groups (`(commerce)` / `(docs)` / `(workspace)` / `(editorial)`) 在布局层硬隔离 `suzhe-ui` 四种页面语气；内置 Server Actions 与 Route Handlers，前后端共享 TS 类型零手写接口胶水。 |
| **样式与设计系统** | **CSS Variables (`suzhe-ui/tokens.css`) + Tailwind CSS v4 (Token-Mapped)** | 以 `packages/ui/tokens.css` 为唯一设计真源，通过 Tailwind `@theme` 绑定语义变量，严禁业务组件写裸色值；保证相邻区块底色校验与零冲突主题切换。 |
| **苹果级动效引擎** | **原生 CSS Transitions + `motion/react` (FLIP & Drag) + 自研 `DeviceTierWatch`** | 85% 常规状态变化走纯 CSS 零 JS 开销；`motion/react` 仅用于 FLIP 滑块/重排（`layoutId`）及移动端阻尼跟手底部抽屉，全局包裹 `<MotionConfig reducedMotion="user">`。 |
| **地图可视化引擎** | **MapLibre GL JS + 自托管 Protomaps (PMTiles) + 离线 SVG 兜底** | **彻底根除第三方瓦片 API Key 涨价/断供（如 CartoDB 锁 Key）及坐标转置隐患**：PMTiles 单文件托管于对象存储 + CDN，可自定义极简浅灰底图并原生流畅渲染跨太平洋大圆航线；Tier-2 弱设备与离线环境无缝回落纯 SVG。 |
| **主数据库与 ORM** | **PostgreSQL 16 + Drizzle ORM** | 关系模型严谨支撑用户、论文核验、高校政策与多条件组合筛选（日期重合、方向标签 GIN 索引）；Drizzle 零运行时魔法、类型 100% 端到端推导、支持任意 PostgreSQL（Supabase / Neon / 阿里云 RDS）平滑迁移，无厂商锁定。 |
| **缓存与限流** | **Redis (Upstash / 阿里云 Redis)** | 存储 `.edu.cn` 验证码 TTL、接口限流令牌桶、每日外汇中间价缓存、热门航线快照缓存与高并发查询结果。 |
| **身份认证** | **Better Auth** | 开源轻量且原生适配 Drizzle + PostgreSQL，内置邮箱 OTP、Magic Link、HTTP-Only 会话轮换，Phase 2 可平滑扩展微信 OAuth 扫码登录。 |
| **邮件投递（关键！）** | **阿里云 DirectMail（`.edu.cn` 主通道）+ Resend（海外 `.edu` 通道）** | 实测海外发信服务发往国内高校邮箱极易被拦截或延迟，按域名后缀自动路由发信通道是保障注册转化率的生产级细节。 |
| **AI 核验与内容引擎** | **Vercel AI SDK + Qwen-Plus / Gemini Flash（Structured Output + Zod）** | 统一多模型接口，强制输出严格 Zod 校验的 JSON（研究方向、关键词、置信度）；上传截图仅在无状态函数内存中做 OCR/VLM 提取，处理完毕即刻释放，**零磁盘/对象存储落盘**。 |
| **可观测性与测试** | **Vitest（领域逻辑单测）+ Playwright（390px/弱设备 E2E）+ Sentry + PostHog/Umami** | 每次发版前自动跑通 `suzhe-ui` 验收脚本（无横向滚动、相邻底色不同、控制台 0 错、`prefers-reduced-motion`、弱设备帧率采样）。 |

---

## 三、 系统总体架构图

```mermaid
flowchart TB
  subgraph Client["多端用户层（桌面宽屏 / 窄窗 / 手机 390px / 微信内置）"]
    W1["A 品牌页 /(commerce)"]
    W2["B 政策签证库 /(docs)"]
    W3["C 规划与组队工具 /(workspace)"]
    W4["D 认证与分享页 /(editorial)"]
  end

  subgraph Edge["边缘加速与静态资产层（CDN + 对象存储）"]
    CDN["全球 + 中国内地加速节点"]
    PM["Protomaps PMTiles 地图包"]
  end

  subgraph App["Next.js 15 App Router 应用服务（BFF + RSC）"]
    Router["Route Handlers / Server Actions"]
    Domain["packages/domain 同构领域引擎\n(5问推导 / 路线打分 / 报销校验 / 模板注水)"]
    Auth["Better Auth (.edu OTP / 会话安全)"]
    Rate["Redis 限流与热点缓存"]
  end

  subgraph Async["异步 AI 与数据同步任务层"]
    AIVerify["内存态 AI 核验服务\n(OpenReview / arXiv + LLM 结构化抽取)"]
    Cron["定时同步任务\n(每日中行汇率 / 会议 DDL / 基准票价快照)"]
  end

  subgraph Data["持久化数据层"]
    PG[("PostgreSQL 16\n(Drizzle ORM)")]
    Mail["双通道邮件路由\n(阿里云 DirectMail + Resend)"]
  end

  Client --> CDN
  Client --> Router
  CDN --> PM
  Router --> Domain
  Router --> Auth
  Router --> Rate
  Router --> PG
  Auth --> Mail
  Router --> AIVerify
  AIVerify --> PG
  Cron --> PG
  Cron --> Rate
```

---

## 四、 Monorepo 工程目录规范（防后期代码混乱）

```text
anchorpass-platform/
├── docs/                          # 正式软件工程设计文档（01 ~ 06）
├── apps/
│   └── web/                       # Next.js 15 App Router 主应用
│       ├── app/
│       │   ├── (commerce)/        # A 类：品牌首页 /
│       │   ├── (docs)/            # B 类：/wiki/policies, /wiki/visa/[country]
│       │   ├── (workspace)/       # C 类：/c/[conf]/trip, /mates, /budget
│       │   ├── (editorial)/       # D 类：/auth, /verify, /share/[token]
│       │   └── api/               # REST API & Webhook 端点
│       └── e2e/                   # Playwright 多视口与弱设备性能测试
├── packages/
│   ├── domain/                    # 纯 TS 核心领域引擎（零 React/DOM 依赖！）
│   │   ├── inference/             # 5问 → 9项静默推导规则引擎
│   │   ├── routing/               # 多式联运、开口往返、免美签过滤与 6 画像打分
│   │   ├── policy/                # 高校报销标准继承与上限校验引擎
│   │   ├── hydration/             # 签证文书、OA说明、Poster讲稿自动注水
│   │   └── schemas/               # 全站共享 Zod 校验模型
│   ├── ui/                        # 基于 suzhe-ui 的基础组件与动效原语
│   │   ├── tokens.css             # 完整设计变量真源
│   │   ├── motion/                # DeviceTierWatch + FLIP + BottomSheet 原语
│   │   └── primitives/            # Button / Card / Segmented / Modal / Toast
│   ├── db/                        # Drizzle Schema、迁移脚本与 Seed 数据
│   └── playbooks/                 # 会议配置包（aaai-2027.json, cvpr-2027.json...）
└── workers/
    └── ai-verifier/               # 独立隔离的无状态 AI 论文核验与外部检索服务
```

---

## 五、 核心业务引擎设计

### 5.1 5 问推导引擎（`packages/domain/inference`）
输入 `UserIntent`：
```ts
type UserIntent = {
  schoolId: string | "other";
  role: "undergrad" | "master" | "phd" | "postdoc_faculty";
  conferenceId: string;
  fundingMode: "reimbursed" | "self";
  visasHeld: Array<"US" | "CA" | "SCHENGEN" | "UK" | "JP">;
  departCityCode: string;
  returnCityCode: string; // 默认等于 departCityCode，异地即自动激活 Open-Jaw
  priority: "compliant" | "cheapest" | "fastest" | "beginner_safe";
};
```
确定性输出 `DerivedContext`（全程纯函数、可 100% 单元测试）：
- `policy`: 命中具体高校政策 → 未命中自动回落至该校所在省份省属高校基准 → 再回落至财政部中央高校标准（附来源标签）；
- `eligibleStudentFare`: 由 `role` 自动推导，不再让用户手动勾开关；
- `blockedTransitCountries`: 未持有 `US` 签证自动封禁全部美国机场（`JFK/SFO/LAX/ORD/SEA/EWR/DTW` 等）；
- `stageLens`: 按 `diffDays(conference.startDate, today)` 自动算出当前所处 4 阶段；
- `personaWeights`: 结合 `fundingMode` + `priority` + `role` 生成路由与酒店排序向量；
- `defaultStayNights` & `packingProfile`: 由会议日期与会期历史气候自动装配。

### 5.2 多式联运与跨城路由引擎（`packages/domain/routing`）
- **图模型**：`OriginCity --[HSR / UrbanRail]--> GatewayHub (CAN/HKG/PVG/PEK/TFU) --[International Leg(s)]--> DestAirport --[Local Express]--> VenueZone`。
- **双原点开口算力**：去程读取 `Feeder(departCity, hub)`，返程读取 `Feeder(hub, returnCity)`；系统自动比对「本地支线直飞」与「3.5h 高铁圈大枢纽」，若支线方案贵超 `¥1,500` 且多耗 `>8h`，自动剔除出主选项列表，仅输出一条折叠诊断语解释省钱额。
- **可解释归因标签**：严禁输出不可解释的「总分 82/100」，改为从比较基线自动生成至多 2 条人话归因（例：「国航直报免审批」「比经上海少转 1 次且省 ¥2,340」）。

### 5.3 上下文自动注水文书引擎（`packages/domain/hydration`）
- 维护统一 `TripContext`（认证姓名拼音、院校、Paper ID、题目、选定航班/酒店、同日国内航司与外航实时差价）；
- 所有公文与外航 OA 说明以结构化段落 AST 渲染，已掌握变量自动高亮填实，缺失项显示为可点行内胶囊（点击原地补齐并同步回写 Profile，绝不出现裸露的 `[FULL NAME]`）。

---

## 六、 部署拓扑、国内访问加速与平滑扩容路径

| 演进阶段 | 预估规模 | 部署方案 | 月度基础设施成本预估 |
| :--- | :--- | :--- | :--- |
| **Phase 1–2（冷启动与单会验证）** | `0 – 5,000 MAU` | Next.js 部署于新加坡/香港节点（Cloudflare / Zeabur / 阿里云香港轻应用）+ 托管 PostgreSQL + Upstash Redis + 阿里云 DirectMail + PMTiles 放 CDN | **¥0 – ¥150 / 月** |
| **Phase 3（多顶会规模运营）** | `5,000 – 100,000 MAU` | 完成中国内地 ICP 备案，主站切入**阿里云华东/华南容器服务（ECS/FC）+ 阿里云 RDS PostgreSQL + 阿里云 Redis + 全站 CDN 加速**；海外用户经香港/新加坡边缘节点分流 | **¥600 – ¥2,500 / 月** |

> **关键防重构造点**：由于从第 1 天即使用标准 PostgreSQL + Drizzle ORM + 标准 Redis + Next.js 标准部署输出（`output: "standalone"`），从海外免备案冷启动迁移到国内阿里云全托管只需改环境变量与 DNS 切流，**零一行应用代码重写**。
