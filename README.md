# 会行 · HuiXing — 高校本硕博国际学术会议全链路规划与互助平台

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
[![Next.js 15](https://img.shields.io/badge/Next.js-15-black)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6)](https://www.typescriptlang.org/)
[![Live Demo](https://img.shields.io/badge/Live-huixing.zalize.com-0078F2)](https://huixing.zalize.com)

> **线上体验**：[https://huixing.zalize.com](https://huixing.zalize.com)  
> **定位**：面向中国高校本科生、硕士研究生、博士研究生、博士后与青年科研人员，打通**「论文录用之后」**的完整落地闭环——从会场周边免费取消酒店、校内 `.edu.cn` 审批原表、使领馆签证清单与办签路线，到全自定义差标预算、跨国航线双模地图、高信任拼房/代付搭子与按天参会日程。

---

## 核心特性

### 1. 967 届 CCF & 前沿顶会 + 1,451 所高校与多校区支持
- 集成 `ccfddl/ccf-deadlines` 开源会议目录与 6 场旗舰顶会深度攻略（AAAI-27 蒙特利尔、ICLR-27 旧金山、CVPR-27 西雅图、ICML-27 里约、ACL-27 京都、ICCV-27 香港），共 **967 届会议工作台**。
- 内置全国 **1,451 所高校与科研院所** 及 **35+ 所跨城多校区高校**（如清华/北大本部与深圳、哈工大哈尔滨/深圳/威海、北师大北京/珠海、人大北京/苏州、山大济南/青岛/威海、中山广州/珠海/深圳、江西师大等）；切换校区后自动同步出发城市、签证领区与本校专属表格。
- 严格按照财政部 `财行〔2013〕516 号` / `财行〔2017〕434 号` 原币种（USD / EUR / GBP / JPY / HKD / CNY）自动核算住宿差标与补贴，支持总预算与各项单价全自由自定义调节，并支持按真实会议日程自由点选入住/退房日期及查看**中国 + 当地双节假日冲突提醒**。

### 2. 真实实景酒店扩容 + 全站全屏交互地图
- 全站图片均为真实实景摄影，无假房图充数；对接 OpenStreetMap / Overpass 与 Wikimedia Commons，为所有会议加载主会场周边 2.4km 最多 **24 家真实酒店**，支持关键词检索、步行 ≤ 10 分钟与单住差标内筛选。
- 四大交互地图（**会场周边实景酒店地图**、**驻华使领馆/签证中心路线地图**、**去返程高铁+洲际双模航线地图**、**落地参会与游玩街道动线地图**）全面支持国内高德（GCJ-02）/ 海外 Esri（WGS-84）无缝切换、OSRM 真实街道规划与**一键全屏放大 / Esc 收起**。

### 3. 权威签证材料清单 + 驻华办签地图 + 标准 Word (`.docx`) / PDF (`.pdf`) 导出
- 依据加拿大 IRCC、美国 Travel.State.Gov、英国 GOV.UK、日本驻华使领馆、欧盟申根对华统一清单（区分法/荷 TLScontact、德/意/奥 VFS、西 BLS）、澳大利亚内政部等官方口径，清晰区分**官方必交项**与**本硕博补充参考项**，标注官方表号、来源网址与避坑提示。
- 窗口 2 内置各国驻华大使馆、领事馆及签证中心真实中文地址与坐标，支持按**所选高校校区**、**浏览器一键实时定位**或手动选城，按严格领区规则推荐最近办签点并绘制往返路线。
- 内置纯前端 A4 排版预览与文档导出引擎（`docx` + `pdf-lib`），一键导出可编辑标准 OOXML **Word (`.docx`)** 与高清多页 **PDF (`.pdf`)**（归国说明信、英文逐日行程单、导师资助信、官方签证核对清单、中英文在读/在职证明、出访信息汇总表、选乘境外航司事前说明）。

### 4. 真实高校 `.edu.cn` 官方审批表（静态核验 + 服务端实时检索）
- 内置多所重点高校经核验的 `.edu.cn` 国际处/研究生院真实审批原表与线上审批大厅直链；
- 同时提供 `/api/school-forms` 服务端实时直连引擎：为库内其余高校按严格 `.edu.cn` 同域白名单自动探测国际处/研究生院官网并提取真实 `.doc/.docx/.pdf` 原表直链与官网入口，绝不伪造学校官方表格。

### 5. 高校邮箱核验登录 + 实名搭子组队、群聊与跨校代付
- 仅支持核验通过的高校 / 科研院所官方邮箱 6 位验证码登录；仅登录用户可保存多会议云端档案 (`/my`) 及发布/加入实名搭子与会场互助。
- 支持 2–8 人性别配额原子控位（PostgreSQL `SELECT ... FOR UPDATE`）、16 项个人优势透明匹配、7 类会场互助（含跨校注册费代付，强制要求本届参会且论文录用核验）、站内 SSE 实时小队群聊及 AES-256-GCM 加密可撤回联系方式卡片。

---

## 技术栈与 Monorepo 结构

- **Frontend**: Next.js 15 (App Router) · React 19 · Tailwind CSS v4 · Zustand · TanStack Query · Motion · Leaflet · `docx` · `pdf-lib`
- **Backend**: Hono RPC (`hc<AppType>`) · Drizzle ORM · PostgreSQL 16 · SSE 实时事件总线
- **Packages**:
  - `packages/playbooks` — 967 届会议目录、60 国/地区 MOF 434 法定差标、1,451 所高校、35+ 多校区映射、高校 `.edu.cn` 官方表目录、驻华使领馆/签证中心目录、42 城高铁接驳与 20 城深度攻略
  - `packages/domain` — 预算、去返程独立路由、多校区/领区推导、搭子匹配与核验纯函数引擎
  - `packages/db` — Drizzle ORM Schema 与幂等自引导 `BOOTSTRAP_DDL`
  - `packages/server` — Hono RPC API 路由、实时汇率/气候/节假日/OSM 酒店/高校 `.edu.cn` 抓取服务、SSE 群聊与安全风控
  - `packages/ui` — 三层设计令牌与公共 UI 原语
  - `apps/web` — Next.js 15 Web 应用
  - `docs/` — 需求规格、系统架构、交互规范、数据接口与安全合规设计文档

---

## 快速开始（本地开发）

### 环境要求
- Node.js `>= 20`（推荐 Node 22）
- pnpm `11.x`（`corepack enable`）
- 可选：PostgreSQL 16（不配置数据库时，本地规划/预算/酒店/地图/文档导出等核心功能均可直接离线或走本地存储体验；配置后启用 `.edu` 登录、云端档案与搭子群聊）

### 安装与运行

```bash
git clone https://github.com/wookat/huixing.git
cd huixing

pnpm install
cp deploy/.env.example apps/web/.env.local  # 按需填写本地环境变量

pnpm dev
```

访问 `http://localhost:3000`。

### 类型检查、单元测试与生产构建

```bash
pnpm typecheck
pnpm test
pnpm --filter @anchorpass/web build
```

### Docker 生产部署

```bash
cp deploy/.env.example deploy/.env
# 编辑 deploy/.env 填入 DATABASE_URL、APP_SECRET、邮件网关配置
cd deploy
docker compose up -d --build anchorpass-web
```

---

## 参与贡献与开源协议

欢迎提交 Issue 与 PR（尤其欢迎补充你所在高校的真实 `.edu.cn` 官方出国审批表与多校区信息），详见 [CONTRIBUTING.md](./CONTRIBUTING.md)。

本项目基于 [MIT License](./LICENSE) 开源。
