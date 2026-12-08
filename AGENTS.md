# 会行 · HuiXing（原 AnchorPass）— 项目工程规范、设计规范与实施铁律

> 本文件位于项目根目录，由 Antigravity 自动加载生效。所有后续开发、改版、修 Bug 与上线都必须遵守本规范，彻底杜绝返工与结构混乱。
> 用户可见品牌统一为 **会行 · HuiXing**（内部 workspace 包名 `@anchorpass/*` 与既有库表保持兼容）。

---

## 一、项目分层与架构规范（Monorepo Boundaries）

| 包路径 | 唯一职责 | 严禁行为 |
| :--- | :--- | :--- |
| `packages/playbooks` | 可溯源的静态领域数据（会议日程、国家法定差旅标准、高校政策差异、中国城市接驳矩阵、签证清单） | ❌ 严禁编造虚假统计数字（如假“xx 位同学核验”）；❌ 严禁将欧元/英镑/日元法定标准偷懒写成美元近似值 |
| `packages/domain` | 纯 TypeScript 确定性计算引擎（去返程独立路由、多币种校标预算、文书自动注水、学术核验与防中介规则），零 React/DOM/DB 依赖 | ❌ 严禁把业务计算逻辑散落写进 React 页面组件；❌ 严禁改引擎不补 Vitest 单测 |
| `packages/db` | Drizzle ORM Schema、PostgreSQL 16 连接池与幂等初始化脚本 | ❌ 严禁裸拼 SQL 字符串；❌ 严禁明文存储用户微信/手机号（必须 AES-256-GCM） |
| `packages/ui` | 全站唯一设计令牌（`src/tokens.css`，严格 Primitive → Semantic → Component 三层架构）与品牌 SVG 标识 | ❌ 严禁引入第二套皮肤或苹果营销页大尺度样式（禁用 `suzhe-ui`） |
| `apps/web` | Next.js 15 App Router 视图层与 19 个服务端 API 路由 | ❌ 严禁跨路由破坏 `WorkspaceShell` 统一壳层；❌ 严禁在 TSX 组件中硬编码 Hex 颜色 |

---

## 二、前端 UI 与设计规范（绑定已安装 Skill）

所有涉及页面、样式、布局、表单、交互的改动，必须先对照以下已安装规范：
1. **全局视觉唯一事实源**：[design-system/anchorpass/MASTER.md](./design-system/anchorpass/MASTER.md) + [packages/ui/src/tokens.css](./packages/ui/src/tokens.css)
2. **设计智能与组件规范**：使用已安装的 `ui-ux-pro-max` 与 `design-system` Skill（三层令牌、4px/8px 网格、14px 中文亲和尺度、晴空航旅蓝 `#0086F6` + 活力暖橙 `#FF6B2C` + 薄荷绿 `#00A870`、方案 B 全屏地图沉浸画布）。
3. **Web 界面与可访问性审计**：每次修改前端 UI 后必须按 `web-design-guidelines` 逐项核查：
   - 禁止 `<div role="button">` / `<div onClick>` 嵌套 `<select>` 或 `<button>`；
   - 图标按钮必须有 `aria-label`，表单控件必须绑定 `<label htmlFor>`；
   - 邮箱/链接/验证码输入框设置 `spellCheck={false}` 和语义 `autoComplete`；
   - 数字列强制 `.num`（`tabular-nums`），省略号统一用 `…`，禁用 `transition: all`；
   - 所有 UI 组件禁止硬编码 Hex（邮件 HTML 模板 `lib/server/zmail.ts` 除外）。
4. **React / Next.js 工程最佳实践**：遵循 `vercel-react-best-practices` 与 `vercel-composition-patterns`（避免布尔 props 爆炸、避免不必要重渲染、保持状态单一事实源）。

---

## 三、开发实施与验收铁律（绑定 `obra/superpowers`）

1. **先 Spec / Plan，后写代码**：凡涉及跨文件或新增业务能力的改动，先在 `docs/superpowers/plans/YYYY-MM-DD-<topic>.md` 写明修改文件清单、接口契约与测试验收命令（参考 `writing-plans` Skill），不边写边改架构。
2. **领域逻辑强制 TDD**（参考 `test-driven-development` Skill）：涉及计价、汇率、校标红线、路线拆分、权限或隐私脱敏的逻辑，先写失败测试 → 跑红 → 写最小实现 → 跑绿。
3. **排障先查根因**（参考 `systematic-debugging` Skill）：遇到 Bug 先定位真实根因，不做猜测性覆盖修改。
4. **交付前铁律（`verification-before-completion`）**：
   - 未在本轮实际运行并看到通过输出前，绝不宣称“已修复/已完成/无报错”；
   - 每次发布上线必须完成四道新鲜实证：
     1. `pnpm test`（全部单测 0 失败）
     2. `pnpm typecheck`（5/5 包 0 错误）
     3. `pnpm build`（生产构建退出码 0）
     4. 线上 `https://huixing.zalize.com/api/health` 正常 + 真实浏览器截图核验目标改动与移动端零横向溢出。
5. **敏感信息红线**：绝不将任何密码、API Key、数据库凭据写入 Git 仓库或日志（仅存生产服务器 `/opt/anchorpass/deploy/.env`）。
