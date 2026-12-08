# Contributing to 会行 · HuiXing

感谢你愿意一起完善面向中国高校本硕博与青年科研人员的国际学术会议参会开源工具！

## 最受欢迎的贡献方向

1. **补充本校真实 `.edu.cn` 官方出国/参会审批表**
   - 编辑 `packages/playbooks/src/official-school-forms.ts`，添加你所在高校（或特定异地校区）的国际处/研究生院官网原页与 `.doc`/`.docx`/`.pdf`/`.zip` 直链。
   - **铁律**：所有 URL 必须来自高校官方 `.edu.cn` / `.ac.cn` / `.edu.hk` / `.edu.mo` 域名并亲自打开核验，**绝不收录第三方文库或猜测拼接链接**。
2. **补充高校多校区数据**
   - 编辑 `packages/playbooks/src/university-campuses.ts`，补充跨城校区的准确经纬度、所属省市与对应城市编码。
3. **补充/校对顶会场地攻略与最新签证口径**
   - 会议目录与旗舰攻略位于 `packages/playbooks/src/`；
   - 签证清单（`visa-timelines.ts`）与驻华使领馆/签证中心坐标（`visa-centers.ts`）均要求附带目的国政府/官方代理机构权威来源网址。
4. **修复 Bug 与优化交互体验**
   - 预算、航线、领区推导、搭子匹配等纯函数逻辑统一放在 `packages/domain`，修改时请同步补充 Vitest 单元测试。

## 开发与提交流程

```bash
pnpm install
pnpm typecheck
pnpm test
pnpm --filter @anchorpass/web build
```

请确保 PR 提交前：
- `pnpm typecheck` 与 `pnpm test` 全部通过；
- 不提交任何 `.env`、个人隐私文件、服务器 IP 或真实密钥；
- 新增静态数据均标注权威官方来源，不编造示例统计数据或假图片。
