import React from "react";
import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

export const metadata = {
  title: "隐私政策与个人信息保护声明 — 会行 · HuiXing",
  description: "会行（HuiXing）严格遵循《个人信息保护法》，实行零护照原图收集、最小必要原则与联系方式端侧加密。",
};

export default function PrivacyPage() {
  return (
    <div style={{ minHeight: "100dvh", background: "var(--bg-app)", display: "flex", flexDirection: "column" }}>
      <SiteHeader />
      <main style={{ flex: 1, width: "100%", maxWidth: 860, margin: "0 auto", padding: "28px 16px 56px" }}>
        <article className="hx-card" style={{ padding: "28px 28px 34px", display: "flex", flexDirection: "column", gap: 18 }}>
          <div style={{ borderBottom: "1px solid var(--border)", paddingBottom: 16 }}>
            <span className="badge badge-ok">零敏感证件收集承诺</span>
            <h1 className="page-title" style={{ marginTop: 8 }}>
              会行（HuiXing）隐私政策与个人信息保护声明
            </h1>
            <p className="caption" style={{ marginTop: 6 }}>
              生效日期：2026 年 12 月 8 日 · 严格遵循《中华人民共和国个人信息保护法（PIPL）》最小必要原则
            </p>
          </div>

          <div
            style={{
              padding: "14px 16px",
              borderRadius: "var(--r-md)",
              background: "var(--ok-bg)",
              border: "1px solid var(--ok-border)",
              color: "var(--ok-ink)",
              fontSize: 13.5,
              lineHeight: 1.65,
            }}
          >
            <strong>核心隐私红线：</strong>本平台<strong>永远不会</strong>要求您上传护照首页照片、身份证正反面、签证页扫描件、银行卡号、校园卡照片或完整 PDF 论文录用信原件。
          </div>

          <section style={{ display: "flex", flexDirection: "column", gap: 8, fontSize: 14, lineHeight: 1.75, color: "var(--ink-2)" }}>
            <h2 style={{ fontSize: 16, fontWeight: 700, color: "var(--ink)", margin: 0 }}>一、我们收集哪些信息（以及为什么）</h2>
            <ul style={{ margin: 0, paddingLeft: 20, display: "flex", flexDirection: "column", gap: 6 }}>
              <li><strong>匿名本地规划状态（无需注册即可使用）</strong>：您选择的目标会议、所在高校、出发城市、酒店偏好与清单勾选进度默认保存在您的浏览器 <code>localStorage</code> 中，未登录时不会上传至云端。</li>
              <li><strong>多会议全流程云端档案（仅高校 / 科研院所邮箱登录后保存）</strong>：当您通过高校或科研院所官方邮箱（如 <code>.edu.cn</code> / <code>.edu.hk</code> / <code>.edu</code> / <code>cas.cn</code> 等）6 位验证码登录后，仅在您对具体会议做出实质性编辑或主动加入档案时，才会保存该会议的行程参数、9 阶段里程碑时间戳与实付费用流水，普通浏览会议目录不会污染个人档案。</li>
              <li><strong>高校身份、搭子群聊与可选联系方式加密</strong>：您提交的高校邮箱仅以加盐 SHA-256 哈希保存用于身份去重（仅保留根域名后缀以展示所属院校）；微信号为<strong>完全可选项</strong>，若您选择在搭子组内发送联系方式卡片，系统将采用 <strong>AES-256-GCM 服务端对称加密</strong> 存储，仅当前在组活跃成员可见，且当发卡人或查看人退出/移出小队时自动实时失效脱敏；站内群聊不收集、不存储任何图片或语音附件。</li>
              <li><strong>匹配雷达邮件提醒（仅发往已核验本人邮箱）</strong>：仅向您登录并核验的本人高校邮箱（或经二次 6 位验证码核验改绑的个人常用邮箱）推送新搭子提醒，每日上限 3 封，每封均附带签名一键退订链接。</li>
              <li><strong>匿名消费样本（可选）</strong>：您自愿提交的机票、酒店与出签天数样本仅做脱敏分位数统计（P25 / P50 / P75），不关联个人真实身份。</li>
            </ul>
          </section>

          <section style={{ display: "flex", flexDirection: "column", gap: 8, fontSize: 14, lineHeight: 1.75, color: "var(--ink-2)" }}>
            <h2 style={{ fontSize: 16, fontWeight: 700, color: "var(--ink)", margin: 0 }}>二、信息保护、存储与第三方服务</h2>
            <ul style={{ margin: 0, paddingLeft: 20, display: "flex", flexDirection: "column", gap: 6 }}>
              <li>全站强制 HTTPS 传输加密，数据库位于独立隔离容器内，不对外出售、出租或共享给任何广告联盟或中介机构。</li>
              <li>地图底图与街道路径规划通过高德地图（Amap）、Esri、OpenStreetMap 及 OSRM 服务加载，实时汇率通过 ECB Frankfurter / Open ER-API 服务端缓存拉取，均不向第三方透传您的个人身份、群聊内容或文书填写信息。</li>
              <li>您在文书模板（外航 OA 说明、英文行程单、导师资助信）中填写的姓名、论文编号与基金号仅在浏览器本地实时渲染，除非您主动登录开启云同步，否则不落盘服务端。</li>
            </ul>
          </section>

          <section style={{ display: "flex", flexDirection: "column", gap: 8, fontSize: 14, lineHeight: 1.75, color: "var(--ink-2)" }}>
            <h2 style={{ fontSize: 16, fontWeight: 700, color: "var(--ink)", margin: 0 }}>三、您的权利：一键导出与彻底删除</h2>
            <p style={{ margin: 0 }}>
              依据《个人信息保护法》，您享有查询、复制、更正与彻底删除个人信息的权利。您随时可以在「<Link href="/auth" style={{ color: "var(--brand)" }}>高校邮箱登录与数据管理</Link>」页面一键清空本地缓存、下架已发布的搭子与互助卡片，或申请导出/注销全部云端档案记录。
            </p>
          </section>
        </article>
      </main>
      <SiteFooter />
    </div>
  );
}
