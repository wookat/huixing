import React from "react";
import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

export const metadata = {
  title: "用户服务协议 — 会行 · HuiXing",
  description: "会行（HuiXing）国际学术会议全链路平台用户服务协议与社区反中介公约。",
};

export default function TermsPage() {
  return (
    <div style={{ minHeight: "100dvh", background: "var(--bg-app)", display: "flex", flexDirection: "column" }}>
      <SiteHeader />
      <main style={{ flex: 1, width: "100%", maxWidth: 860, margin: "0 auto", padding: "28px 16px 56px" }}>
        <article className="hx-card" style={{ padding: "28px 28px 34px", display: "flex", flexDirection: "column", gap: 18 }}>
          <div style={{ borderBottom: "1px solid var(--border)", paddingBottom: 16 }}>
            <span className="badge badge-brand">法律与合规文件</span>
            <h1 className="page-title" style={{ marginTop: 8 }}>
              会行（HuiXing）用户服务协议
            </h1>
            <p className="caption" style={{ marginTop: 6 }}>
              生效日期：2026 年 12 月 8 日 · 适用平台：会行网页端与移动端（huixing.zalize.com）
            </p>
          </div>

          <section style={{ display: "flex", flexDirection: "column", gap: 8, fontSize: 14, lineHeight: 1.75, color: "var(--ink-2)" }}>
            <h2 style={{ fontSize: 16, fontWeight: 700, color: "var(--ink)", margin: 0 }}>一、协议确认与服务定位</h2>
            <p style={{ margin: 0 }}>
              欢迎使用「会行 · HuiXing」（以下简称“本平台”）。本平台是一款面向中国高校本科生、硕士研究生、博士研究生及博士后/青年科研人员的国际学术会议参会全链路辅助工具，提供 CCF 与前沿国际会议检索、全国高校差旅报销标准对照、交通路线与酒店地图模拟、行前审批与签证清单、实名多类型搭子组队、7 类会场互助服务、站内实时群聊与多会议全流程个人档案服务。
            </p>
            <p style={{ margin: 0 }}>
              您访问、浏览、使用本平台或注册/登录关联账号，即视为您已阅读、理解并同意接受本协议及《<Link href="/legal/privacy" style={{ color: "var(--brand)" }}>隐私政策</Link>》《<Link href="/legal/disclaimer" style={{ color: "var(--brand)" }}>数据溯源与免责声明</Link>》的全部条款。
            </p>
          </section>

          <section style={{ display: "flex", flexDirection: "column", gap: 8, fontSize: 14, lineHeight: 1.75, color: "var(--ink-2)" }}>
            <h2 style={{ fontSize: 16, fontWeight: 700, color: "var(--ink)", margin: 0 }}>二、服务性质与边界</h2>
            <ul style={{ margin: 0, paddingLeft: 20, display: "flex", flexDirection: "column", gap: 6 }}>
              <li>本平台仅提供公开学术会议资料整合、开源与法定差旅政策工具化对照及个人行程自规划能力，<strong>不提供机票代购、酒店代订、签证代办、金融支付或旅行社组团服务</strong>。</li>
              <li>所有机票价格、酒店均价、汇率换算与办理周期均属辅助决策参考，实际交易须由您自行前往航空公司官网、政府采购机票管理网（GPTicket）、正规酒店集团或官方签证门户完成。</li>
              <li>本平台提供的外航 OA 说明、英文逐日行程单与报销清单模板仅供个人起草参考，提交至学校财务处、外事处、党支部或使领馆前，您应自行核对全部真实信息并承担填写责任。</li>
            </ul>
          </section>

          <section style={{ display: "flex", flexDirection: "column", gap: 8, fontSize: 14, lineHeight: 1.75, color: "var(--ink-2)" }}>
            <h2 style={{ fontSize: 16, fontWeight: 700, color: "var(--ink)", margin: 0 }}>三、高校实名搭子组队、会场互助与站内群聊反中介公约</h2>
            <p style={{ margin: 0 }}>
              为保障本硕博及青年学者结伴参会、会场互助与站内群聊安全，任何人在「搭子组队」「会场服务（7 类）」与「小队群聊」中发帖、申请或发言时，必须严格遵守以下规范：
            </p>
            <ul style={{ margin: 0, paddingLeft: 20, display: "flex", flexDirection: "column", gap: 6 }}>
              <li>仅限真实参会学者完成本人高校/科研机构邮箱 6 位验证码核验后参与建组、入组、互助发布及群聊；全平台不设商业换汇（cash swap）频道。</li>
              <li>严禁中介、票代、旅行社、签证代办、商业地接、非法换汇/加点套利或广告引流；站内群聊仅支持纯文本与 5 类结构化日程/行程卡片（不支持图片与文件上传），一经系统风控拦截或社区独立举报达阈值（代付求助 2 人、普通帖/消息 2–3 人），本平台有权自动折叠下架并限制账号权限。</li>
              <li>「跨校/同校注册费代付互助（官方注册费/酒店账单）」支持跨校与同校实名学者对接（发帖人亦可选仅限同校可见），仅限原币实付零溢价互助；<strong>发起「我可以帮代付」须先通过本届会议的参会且论文录用认证</strong>。本平台不经手任何资金、不设现钞换汇，建议双方对接后私下通过闲鱼等第三方担保平台结算并先核验官方注册成功凭证（Paid Invoice）再确认收货。「代讲」仅限在已获大会 Session Chair / Program Chair 书面许可的前提下使用。线下拼房、合乘与费用均摊属于用户间独立民事约定，请核对酒店双人独立水单（Split Folio）并切勿向陌生人提前转账大额押金。</li>
            </ul>
          </section>

          <section style={{ display: "flex", flexDirection: "column", gap: 8, fontSize: 14, lineHeight: 1.75, color: "var(--ink-2)" }}>
            <h2 style={{ fontSize: 16, fontWeight: 700, color: "var(--ink)", margin: 0 }}>四、知识产权与开源协议遵循</h2>
            <p style={{ margin: 0 }}>
              本平台界面设计、业务计算引擎与原创攻略文本受著作权法保护；会议时间地点等基础元数据遵循上游 MIT 协议（<code>ccfddl/ccf-deadlines</code>），全国高校名录遵循 Apache-2.0 协议（<code>roy-tian/cn-universities</code>），地图瓦片归属高德地图、Esri 与 OpenStreetMap 贡献者。未经授权，禁止对本平台进行恶意爬虫抓取或伪造官方名义开展收费代办业务。
            </p>
          </section>

          <section style={{ display: "flex", flexDirection: "column", gap: 8, fontSize: 14, lineHeight: 1.75, color: "var(--ink-2)" }}>
            <h2 style={{ fontSize: 16, fontWeight: 700, color: "var(--ink)", margin: 0 }}>五、协议更新与联系方式</h2>
            <p style={{ margin: 0 }}>
              本平台可能因法律法规或功能演进修订本协议，并在本页面显著标明生效日期。如有合规咨询、侵权投诉或高校政策纠错需求，请前往「<Link href="/about" style={{ color: "var(--brand)" }}>关于会行</Link>」页面联系维护团队。
            </p>
          </section>
        </article>
      </main>
      <SiteFooter />
    </div>
  );
}
