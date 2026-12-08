# 会行 · HuiXing — Design System Master File (Single Source of Truth)

> Calibrated with `ui-ux-pro-max` + `design-system` + `web-design-guidelines` + domestic map/travel UX benchmarks (高德地图 × 携程地图找酒店 × 穷游行程助手).  
> Every page in `apps/web/src` MUST follow this document and `packages/ui/src/tokens.css`.

---

## 1. Brand & Visual Direction
- **Brand**: **会行 · HuiXing**（顶会出行助手）
- **Style**: Domestic Modern Map & Travel Utility（高德 × 携程晴空航旅蓝亲和工具风）
- **Shell Pattern (方案 B — 全屏地图沉浸画布)**:
  - **Desktop (`> 1024px`)**: 100% 全屏实时交互地图底层 + 左侧浮动圆角主抽屉 (`432px`, `16px` margin，可一键收起看全图) + 右上角悬浮行程/总预算胶囊栏；长表格与长文书页（行前准备、高校报销政策库、学术认证、账号）自动展开为居中宽屏沉浸浮窗 (`max-width: 1080px`)。
  - **Mobile (`<= 1024px`)**: 100% 全屏地图底层 + 顶部圆角浮层胶囊 + 高德同款三段式底部抽屉 (`看全图 22%` / `半屏 56%` / `全屏 88%`) + 底部固定 5 格原生 TabBar (`>= 48px` 触控区)。
- **Strict Prohibitions**:
  - ❌ 禁止退回 `236px` 固定灰色后台左侧栏或 `suzhe-ui` 苹果官网大黑屏样式
  - ❌ 禁止在 TSX 组件内硬编码 Hex 颜色（全部通过 `packages/ui/src/tokens.css` 语义变量）
  - ❌ 禁止用 Emoji 充当导航或操作图标（统一使用 `16px` 线性 SVG 图标）
  - ❌ 禁止在卡片上堆砌超过 2 个彩色胶囊（用价格层次、纤细差标尺和折叠明细控噪）

---

## 2. Three-Layer Token Architecture (`Primitive → Semantic → Component`)

### Layer 1 — Primitives (`--p-*`)
| Token | Value | Role |
| :--- | :--- | :--- |
| `--p-white` | `#ffffff` | Pure floating card surface |
| `--p-slate-50` | `#f5f7fa` | Soft domestic canvas / recessed fill |
| `--p-slate-100` | `#eef2f6` | Subtle fill / map fallback canvas |
| `--p-slate-200` | `#e5e9f0` | Clean hairline border |
| `--p-slate-300` | `#d0d7e2` | Control / input border |
| `--p-slate-500` | `#64748b` | Muted caption ink |
| `--p-slate-600` | `#475569` | Secondary body ink |
| `--p-slate-900` | `#1a202c` | Primary crisp ink |
| `--p-sky-50` | `#ebf5ff` | Brand soft surface |
| `--p-sky-200` | `#bae0ff` | Brand soft border |
| `--p-sky-600` | `#0086f6` | Primary sky-travel blue (晴空航旅蓝) |
| `--p-sky-700` | `#0070d6` | Brand hover |
| `--p-orange-50` | `#fff3ec` | Accent soft surface |
| `--p-orange-200` | `#ffd6bf` | Accent soft border |
| `--p-orange-500` | `#ff6b2c` | Domestic travel price / savings / soft over-cap accent (活力暖橙) |
| `--p-orange-700` | `#c2410c` | High-contrast orange ink on light bg |
| `--p-mint-50` | `#e8f8f2` | Compliant / rail soft fill |
| `--p-mint-200` | `#aee8d3` | Compliant soft border |
| `--p-mint-600` | `#00a870` | Compliant & HSR green (清透薄荷绿) |
| `--p-red-50` / `200` / `600` | `#fff1f0` / `#ffccc7` / `#ff4d4f` | Danger / venue pin red |

### Layer 2 & 3 — Semantic & Component Specs
- **Spacing (4px/8px grid)**: `--space-1: 4px`, `--space-2: 8px`, `--space-3: 12px`, `--space-4: 16px`, `--space-5: 20px`, `--space-6: 24px`
- **Friendly Radii**: `--r-sm: 8px`, `--r-md: 12px`, `--r-lg: 16px`, `--r-xl: 20px`, `--r-full: 999px`
- **Elevation**: `--sh-float: 0 10px 32px rgba(15, 23, 42, 0.12), 0 1px 3px rgba(15, 23, 42, 0.06)` (floating drawers & capsules over map)
- **Typography**: `14px / 1.55` 中文工具正文，`tabular-nums` (`.num`) 用于全部价格、限额、耗时与日期。
- **Map Price Bubbles**: `.map-price-bubble` (default white pill with hairline shadow + compliance sub-chip; active `#0086f6` filled white text with gentle scale elevation).

---

## 3. Pre-Delivery Checklist
- [ ] `validate-tokens.cjs --dir apps/web/src/app` — 0 hardcoded hex violations
- [ ] Every icon-only button has `aria-label`; no nested interactive controls (`<div role="button">` wrapping `<select>`/`<button>`)
- [ ] Email / URL / OTP inputs set `spellCheck={false}` and appropriate `autoComplete`
- [ ] Desktop (`1440px`) floating drawer + wide-overlay routes + map price bubbles verified
- [ ] Mobile (`390px`) 3-state bottom sheet + 5-tab bar + zero horizontal overflow verified
