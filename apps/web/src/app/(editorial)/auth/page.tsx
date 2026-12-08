"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, FolderKanban, GraduationCap, LogOut, ShieldCheck, Users } from "lucide-react";
import { AdaptiveModal } from "@/components/AdaptiveModal";
import { EduLoginCard } from "@/components/EduLoginCard";
import { LoadingButton } from "@/components/MotionPrimitives";
import { useTrip } from "@/lib/trip-store";

export default function AuthPage() {
  const { auth, refreshAuth, logout, intent, identity, checkState, clearLocalPlan, showToast } = useTrip();
  const [loggingOut, setLoggingOut] = useState(false);
  const [clearLocalOpen, setClearLocalOpen] = useState(false);
  const [eraseOpen, setEraseOpen] = useState(false);
  const [eraseConfirm, setEraseConfirm] = useState("");
  const [erasing, setErasing] = useState(false);

  const handleExportBackup = () => {
    const blob = new Blob(
      [JSON.stringify({ app: "huixing", exportedAt: new Date().toISOString(), intent, identity, checkState }, null, 2)],
      { type: "application/json;charset=utf-8" }
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `huixing-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("已导出个人行程与核销清单 JSON 备份");
  };

  const handleEraseAccount = async () => {
    setErasing(true);
    try {
      const res = await fetch("/api/auth/account", { method: "DELETE", credentials: "include" });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error?.message || data.error || "当前无云端账号数据");
      } else {
        window.localStorage.removeItem("anchorpass_state_v1");
        await refreshAuth();
        showToast("云端与本地数据已彻底物理清除");
      }
      setEraseOpen(false);
      setEraseConfirm("");
    } catch {
      showToast("请求失败，请稍后重试");
    } finally {
      setErasing(false);
    }
  };

  return (
    <div style={{ maxWidth: 920, display: "flex", flexDirection: "column", gap: 18 }}>
      <div>
        <div className="mb-1.5 inline-flex items-center gap-1.5 rounded-full bg-brand-soft px-3 py-1 text-[12px] font-semibold text-brand">
          <GraduationCap className="h-3.5 w-3.5" />
          <span>纯高校 / 科研院所邮箱验证码登录</span>
        </div>
        <h1 className="page-title">高校邮箱核验登录与数据管理</h1>
        <p className="caption" style={{ margin: "4px 0 0", fontSize: 13.5, lineHeight: 1.6 }}>
          会行（HuiXing）仅使用经过核验的高校与科研院所官方邮箱登录（6 位邮件验证码，免记密码）。登录后方可保存云端参会档案，并发布或加入实名搭子与会场互助。
        </p>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(310px, 1fr))",
          gap: 16,
          alignItems: "start",
        }}
      >
        {/* Left: Academic Email OTP Login or Logged-in Profile Card */}
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {!auth.loaded ? (
            <div className="panel panel-pad text-center text-[13.5px] text-ink-3">正在核验登录状态…</div>
          ) : auth.authenticated && auth.eduVerified ? (
            <div className="flex flex-col gap-4 rounded-2xl border border-ok-border bg-surface p-5 shadow-[var(--sh-sm)] sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-ok-bg text-ok">
                    <CheckCircle2 className="h-5 w-5" />
                  </span>
                  <div>
                    <strong className="block text-[15px] text-ink">
                      {auth.schoolShortZh || "已认证高校 / 院所"}
                    </strong>
                    <span className="num text-[12.5px] text-ink-3">
                      {auth.eduDomain ? `@${auth.eduDomain}` : "高校邮箱已核验"}
                    </span>
                  </div>
                </div>
                <span className="rounded-full bg-ok-bg px-2.5 py-1 text-[11.5px] font-semibold text-ok">
                  已登录 · 30 天有效
                </span>
              </div>

              <div className="rounded-xl bg-subtle/60 px-3.5 py-3 text-[12.5px] leading-relaxed text-ink-2">
                您的高校身份已核验并开启云端权限：可随时保存多届会议全流程档案、记录报销花销、发布与加入实名搭子组队、参与会场互助及站内实时群聊。
              </div>

              <div className="flex flex-wrap gap-2">
                <Link
                  href="/my"
                  className="hx-tactile inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-brand px-4 text-[13px] font-semibold text-white no-underline hover:bg-brand-hover"
                >
                  <FolderKanban className="h-4 w-4" />
                  <span>打开我的云端档案</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <Link
                  href={`/c/${intent.conferenceId}/mates`}
                  className="hx-tactile inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-line-strong bg-surface px-3.5 text-[13px] font-semibold text-ink no-underline hover:bg-subtle"
                >
                  <Users className="h-4 w-4" />
                  <span>进入搭子互助广场</span>
                </Link>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
                <Link
                  href={`/c/${intent.conferenceId}`}
                  className="text-[12.5px] font-medium text-brand no-underline hover:underline"
                >
                  返回当前会议工作台 →
                </Link>
                <LoadingButton
                  type="button"
                  className="btn btn-sm btn-secondary"
                  loading={loggingOut}
                  loadingLabel="退出中…"
                  onClick={async () => {
                    setLoggingOut(true);
                    try {
                      await logout();
                    } finally {
                      setLoggingOut(false);
                    }
                  }}
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>退出登录</span>
                </LoadingButton>
              </div>
            </div>
          ) : (
            <EduLoginCard
              title="高校 / 科研院所邮箱登录"
              subtitle="支持全国 512+ 高校与国内外科研院所官方邮箱（.edu.cn / .edu.hk / .edu / cas.cn / pjlab.org.cn 等）。不支持个人商业邮箱。"
            />
          )}
        </div>

        {/* Right: Access Policy & Data Privacy Controls */}
        <div className="panel panel-pad" style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4.5 w-4.5 text-brand" />
            <strong className="sec-title">登录权限边界与隐私自主权</strong>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 10, fontSize: 13 }}>
            <div style={{ paddingBottom: 10, borderBottom: "1px solid var(--border)" }}>
              <strong style={{ display: "block", marginBottom: 2 }}>仅校邮登录可保存云端档案</strong>
              <span className="caption">
                未登录访客可在浏览器本地自由浏览 967 届会议目录与试算预算；完成高校/院所邮箱登录后，方可长期留存多届会议云端档案（/my）、9 阶段里程碑与报销花销账本。
              </span>
            </div>
            <div style={{ paddingBottom: 10, borderBottom: "1px solid var(--border)" }}>
              <strong style={{ display: "block", marginBottom: 2 }}>仅校邮登录可发布与参与搭子互助</strong>
              <span className="caption">
                保障实名科研社群纯净，只有核验通过的本硕博师生与科研人员可发起搭子组、发布 7 类会场互助服务、申请入组或进入站内实时群聊。
              </span>
            </div>
            <div style={{ paddingBottom: 10, borderBottom: "1px solid var(--border)" }}>
              <strong style={{ display: "block", marginBottom: 2 }}>自动对齐本校差标与匹配邮件提醒</strong>
              <span className="caption">
                登录即按邮箱后缀自动匹配所在院校与默认出发城市，并在开启匹配雷达时向已核验邮箱发送搭子与入组通知。
              </span>
            </div>
            <div style={{ paddingBottom: 10, borderBottom: "1px solid var(--border)" }}>
              <strong style={{ display: "block", marginBottom: 2 }}>随时导出与彻底清除（符合《个人信息保护法》）</strong>
              <span className="caption">
                支持一键导出本地行程 JSON 备份、清空本机浏览器缓存，或随时彻底物理清除服务端档案与加密联系方式。
              </span>
            </div>
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center", justifyContent: "space-between" }}>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <button type="button" className="btn btn-sm btn-secondary" onClick={handleExportBackup}>
                导出行程 JSON 备份
              </button>
              <button type="button" className="btn btn-sm btn-ghost" onClick={() => setClearLocalOpen(true)}>
                清空本机浏览器缓存
              </button>
            </div>
            {auth.authenticated ? (
              <button
                type="button"
                onClick={() => setEraseOpen(true)}
                style={{ border: 0, background: "transparent", color: "var(--err)", fontSize: 12.5, textDecoration: "underline", cursor: "pointer" }}
              >
                彻底清除云端数据
              </button>
            ) : null}
          </div>
        </div>
      </div>

      <AdaptiveModal
        open={clearLocalOpen}
        onClose={() => setClearLocalOpen(false)}
        title="确认清空本机保存的行程草稿与勾选进度？"
        footer={
          <>
            <button type="button" className="btn btn-sm btn-secondary" onClick={() => setClearLocalOpen(false)}>
              取消
            </button>
            <button
              type="button"
              className="btn btn-sm btn-danger"
              onClick={() => {
                clearLocalPlan();
                setClearLocalOpen(false);
              }}
            >
              确认清空本机数据
            </button>
          </>
        }
      >
        <p className="caption" style={{ fontSize: 13.5, color: "var(--ink-2)", margin: 0, lineHeight: 1.6 }}>
          将重置本浏览器内保存的目标会议、出发城市、酒店偏好、个人文书草稿与勾选记录（建议先点「导出行程 JSON 备份」留底）。
        </p>
      </AdaptiveModal>

      <AdaptiveModal
        open={eraseOpen}
        onClose={() => {
          setEraseOpen(false);
          setEraseConfirm("");
        }}
        title="确认彻底清除 会行（HuiXing）云端数据"
        footer={
          <LoadingButton
            type="button"
            disabled={eraseConfirm.trim() !== "确认清除"}
            loading={erasing}
            loadingLabel="正在清除…"
            onClick={handleEraseAccount}
            className="btn btn-danger"
          >
            永久删除全部数据
          </LoadingButton>
        }
      >
        <p className="caption" style={{ fontSize: 13, color: "var(--ink-2)", marginTop: 0, lineHeight: 1.6 }}>
          此操作将不可逆地物理删除您在会行（HuiXing）的云端行程档案、高校邮箱核验记录、已发布搭子与互助卡片、站内群聊发言及加密联系方式，并立即退出登录。
        </p>
        <input
          className="field"
          placeholder="请输入「确认清除」四字以继续"
          value={eraseConfirm}
          onChange={(e) => setEraseConfirm(e.target.value)}
        />
      </AdaptiveModal>
    </div>
  );
}
