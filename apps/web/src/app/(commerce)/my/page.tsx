"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useQueryClient } from "@tanstack/react-query";
import {
  Archive,
  ArrowRight,
  BookmarkPlus,
  Calendar,
  Check,
  CheckCircle2,
  Download,
  FolderKanban,
  Plus,
  Printer,
  Receipt,
  ShieldCheck,
  Trash2,
  Users,
} from "lucide-react";
import { WORKFLOW_MILESTONES } from "@anchorpass/domain";
import { resolveConferencePlaybook } from "@anchorpass/playbooks";
import type {
  ConferenceWorkflowDto,
  WorkflowExpenseCategory,
  WorkflowStatus,
} from "@anchorpass/server/types";
import { EduLoginCard } from "@/components/EduLoginCard";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { VisaStatusToggle } from "@/components/VisaStatusToggle";
import { Button } from "@/components/ui/button";
import { useWorkflowsQuery } from "@/lib/query-provider";
import { useTrip, type ConferenceVisaStatus } from "@/lib/trip-store";
import { cn } from "@/lib/cn";

const VISA_FREE_COUNTRIES = new Set(["SG", "AE", "TH", "MY", "MA", "CN", "XX"]);

const STATUS_BADGE: Record<WorkflowStatus, { label: string; cls: string }> = {
  planning: { label: "规划中", cls: "bg-brand-soft text-brand" },
  booked: { label: "已锁机酒", cls: "bg-ok-bg text-ok" },
  attending: { label: "参会中", cls: "bg-warn-bg text-warn-ink" },
  completed: { label: "报销完结", cls: "bg-ok text-white" },
  archived: { label: "已归档", cls: "bg-subtle text-ink-3" },
};

const EXPENSE_CATEGORIES: Array<{ id: WorkflowExpenseCategory; label: string }> = [
  { id: "registration", label: "会议注册费" },
  { id: "flight", label: "往返机票/高铁" },
  { id: "hotel", label: "酒店住宿" },
  { id: "visa", label: "签证/签注与保险" },
  { id: "transit", label: "当地交通/打车" },
  { id: "meal", label: "餐饮与日常" },
  { id: "other", label: "其他费用" },
];

export default function MyWorkflowArchivePage() {
  const queryClient = useQueryClient();
  const { auth, intent, ctx, budget, visaStatus, setVisaStatus, showToast } = useTrip();

  const workflowsQuery = useWorkflowsQuery(auth.authenticated && auth.eduVerified);
  const workflows = workflowsQuery.data?.items ?? [];

  const [selectedConfId, setSelectedConfId] = useState<string | null>(null);
  const [archivingCurrent, setArchivingCurrent] = useState(false);

  // Expense form state
  const [expCat, setExpCat] = useState<WorkflowExpenseCategory>("registration");
  const [expTitle, setExpTitle] = useState("");
  const [expAmount, setExpAmount] = useState("");
  const [expCurrency, setExpCurrency] = useState("USD");
  const [expDate, setExpDate] = useState(new Date().toISOString().slice(0, 10));
  const [expReceipt, setExpReceipt] = useState(true);
  const [savingExp, setSavingExp] = useState(false);

  useEffect(() => {
    if (!selectedConfId && workflows.length > 0) {
      setSelectedConfId(workflows[0]!.conferenceId);
    }
  }, [selectedConfId, workflows]);

  const activeWorkflow: ConferenceWorkflowDto | null = useMemo(
    () => workflows.find((w) => w.conferenceId === selectedConfId) ?? workflows[0] ?? null,
    [selectedConfId, workflows]
  );

  const totalSpendAll = useMemo(
    () => workflows.reduce((sum, w) => sum + w.totalActualSpendCny, 0),
    [workflows]
  );
  const totalSquadsAll = useMemo(
    () => workflows.reduce((sum, w) => sum + w.activeSquadCount, 0),
    [workflows]
  );

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ["workflows"] });
  };

  const handleArchiveCurrentConf = async () => {
    setArchivingCurrent(true);
    try {
      const res = await fetch(`/api/workflows/${encodeURIComponent(intent.conferenceId)}`, {
        method: "PUT",
        credentials: "include",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          intent: {
            schoolId: intent.schoolId,
            role: intent.role,
            fundingMode: intent.fundingMode,
            departCityCode: intent.departCityCode,
            returnCityCode: intent.returnCityCode,
            visaStatus,
            userBudgetCapCny: budget.userBudgetCapCny,
          },
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        showToast(json?.error?.message || "加入档案失败");
        return;
      }
      setSelectedConfId(intent.conferenceId);
      invalidate();
      showToast(`已将 ${ctx.conference.shortName} 加入你的云端参会档案`);
    } finally {
      setArchivingCurrent(false);
    }
  };

  const handleToggleVisaStatus = async (wf: ConferenceWorkflowDto, next: ConferenceVisaStatus) => {
    setVisaStatus(next, wf.conferenceId);
    try {
      await Promise.all([
        fetch(`/api/workflows/${encodeURIComponent(wf.conferenceId)}`, {
          method: "PUT",
          credentials: "include",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            intent: {
              ...wf.intent,
              visaStatus: next,
            },
          }),
        }),
        fetch(`/api/workflows/${encodeURIComponent(wf.conferenceId)}/milestones`, {
          method: "PATCH",
          credentials: "include",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            milestones: {
              visa_approved: { done: next === "approved" },
            },
          }),
        }),
      ]);
      invalidate();
      showToast(
        next === "approved"
          ? `已更新 ${wf.conferenceShortName} 为「已办好签证」`
          : `已更新 ${wf.conferenceShortName} 为「未办好签证」`
      );
    } catch {
      showToast("签证状态保存失败，请稍后重试");
    }
  };

  const handleToggleMilestone = async (wf: ConferenceWorkflowDto, milestoneId: string) => {
    const currentlyDone = Boolean(wf.milestones[milestoneId]?.done);
    const nextDone = !currentlyDone;
    try {
      const res = await fetch(`/api/workflows/${encodeURIComponent(wf.conferenceId)}/milestones`, {
        method: "PATCH",
        credentials: "include",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          milestones: { [milestoneId]: { done: nextDone } },
        }),
      });
      if (milestoneId === "visa_approved") {
        const nextVisa: ConferenceVisaStatus = nextDone ? "approved" : "not_ready";
        setVisaStatus(nextVisa, wf.conferenceId);
        void fetch(`/api/workflows/${encodeURIComponent(wf.conferenceId)}`, {
          method: "PUT",
          credentials: "include",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            intent: { ...wf.intent, visaStatus: nextVisa },
          }),
        });
      }
      if (res.ok) {
        invalidate();
      }
    } catch {
      showToast("节点更新失败，请重试");
    }
  };

  const handleAddExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeWorkflow) return;
    const amt = Number(expAmount);
    if (!expTitle.trim() || !Number.isFinite(amt) || amt <= 0) {
      showToast("请填写花销名称与大于 0 的金额");
      return;
    }
    setSavingExp(true);
    try {
      const res = await fetch(
        `/api/workflows/${encodeURIComponent(activeWorkflow.conferenceId)}/expenses`,
        {
          method: "POST",
          credentials: "include",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            category: expCat,
            titleZh: expTitle.trim(),
            amountOriginal: amt,
            currency: expCurrency,
            paidAt: expDate,
            hasReceipt: expReceipt,
          }),
        }
      );
      const json = await res.json();
      if (!res.ok || !json.ok) {
        showToast(json?.error?.message || "记账失败");
        return;
      }
      setExpTitle("");
      setExpAmount("");
      invalidate();
      showToast("已记录实付花销并自动折算人民币");
    } finally {
      setSavingExp(false);
    }
  };

  const handleDeleteExpense = async (wf: ConferenceWorkflowDto, expenseId: string) => {
    try {
      const res = await fetch(
        `/api/workflows/${encodeURIComponent(wf.conferenceId)}/expenses/${encodeURIComponent(expenseId)}`,
        { method: "DELETE", credentials: "include" }
      );
      if (res.ok) {
        invalidate();
        showToast("已删除该条花销记录");
      }
    } catch {
      showToast("删除失败");
    }
  };

  const handleDeleteWorkflow = async (confId: string) => {
    try {
      const res = await fetch(`/api/workflows/${encodeURIComponent(confId)}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (res.ok) {
        if (selectedConfId === confId) setSelectedConfId(null);
        invalidate();
        showToast("已从档案移除该届会议");
      }
    } catch {
      showToast("移除失败");
    }
  };

  const handleExportJson = (wf: ConferenceWorkflowDto) => {
    const blob = new Blob([JSON.stringify(wf, null, 2)], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `huixing-archive-${wf.conferenceId}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("已导出全流程参会与报销汇总 JSON");
  };

  const activeConfMeta = activeWorkflow ? resolveConferencePlaybook(activeWorkflow.conferenceId) : null;
  const activeBudgetCap =
    activeWorkflow && typeof activeWorkflow.intent?.userBudgetCapCny === "number"
      ? activeWorkflow.intent.userBudgetCapCny
      : activeConfMeta?.countryCode === "CN"
        ? 6000
        : 22000;

  return (
    <div className="flex min-h-dvh flex-col bg-app text-ink">
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-[1200px] flex-1 flex-col gap-6 px-4 py-7 pb-16 sm:px-6">
        {/* Page Header */}
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-surface p-5 shadow-[var(--sh-sm)]">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <FolderKanban className="h-5 w-5 text-brand" />
              <h1 className="text-[20px] font-bold tracking-tight text-ink">我的参会全流程云端档案</h1>
              {auth.authenticated && auth.eduVerified ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-ok-bg px-2.5 py-0.5 text-[11.5px] font-semibold text-ok">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  <span>
                    {auth.schoolShortZh || "已认证"}
                    {auth.eduDomain ? ` · @${auth.eduDomain}` : ""}
                  </span>
                </span>
              ) : null}
            </div>
            <p className="mt-1 text-[13px] text-ink-2">
              仅限通过高校/科研院所邮箱登录的学者保存与管理；按会议独立记录 9 阶段里程碑时间戳、实付费用账本与关联搭子小队。
            </p>
          </div>
          {auth.authenticated && auth.eduVerified ? (
            <Button
              type="button"
              size="sm"
              disabled={archivingCurrent}
              onClick={handleArchiveCurrentConf}
              className="min-h-[42px] gap-1.5"
            >
              <BookmarkPlus className="h-4 w-4" />
              <span>将当前 {ctx.conference.shortName} 加入档案</span>
            </Button>
          ) : null}
        </section>

        {!auth.loaded ? (
          <div className="rounded-2xl border border-line bg-surface p-10 text-center text-[13.5px] text-ink-3">
            正在核验高校邮箱登录状态…
          </div>
        ) : !auth.authenticated || !auth.eduVerified ? (
          <section className="mx-auto flex w-full max-w-[540px] flex-col gap-4 py-4">
            <div className="flex flex-col items-center gap-2 text-center">
              <ShieldCheck className="h-9 w-9 text-brand" />
              <h2 className="text-[18px] font-bold text-ink">使用高校 / 科研院所邮箱登录后保存云端档案</h2>
              <p className="text-[13px] leading-relaxed text-ink-2">
                会行（HuiXing）采用纯高校/科研院所邮箱 6 位验证码登录。完成登录后即可跨设备保存多届顶会全流程档案、报销花销账本，并解锁实名搭子与会场互助发布权限。
              </p>
            </div>
            <EduLoginCard
              title="高校 / 科研院所邮箱登录"
              subtitle="输入你的高校或科研院所官方邮箱获取 6 位验证码，登录成功后将自动加载你的云端档案。"
            />
          </section>
        ) : (
          <>

            {/* Summary KPI Strip */}
            <section className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-2xl border border-line bg-surface p-4 shadow-[var(--sh-sm)]">
                <div className="text-[12px] text-ink-3">已留档会议</div>
                <div className="num mt-1 text-[24px] font-bold text-ink">{workflows.length} 届</div>
              </div>
              <div className="rounded-2xl border border-line bg-surface p-4 shadow-[var(--sh-sm)]">
                <div className="text-[12px] text-ink-3">累计记录实付支出</div>
                <div className="num mt-1 text-[24px] font-bold text-ink">
                  ¥{totalSpendAll.toLocaleString("en-US")}
                </div>
              </div>
              <div className="rounded-2xl border border-line bg-surface p-4 shadow-[var(--sh-sm)]">
                <div className="text-[12px] text-ink-3">关联活跃搭子小队</div>
                <div className="num mt-1 text-[24px] font-bold text-brand">{totalSquadsAll} 个</div>
              </div>
            </section>

            {workflows.length === 0 ? (
              <section className="flex flex-col items-center gap-3 rounded-2xl border border-line bg-surface px-6 py-14 text-center">
                <Archive className="h-9 w-9 text-ink-3" />
                <h2 className="text-[16px] font-bold text-ink">档案库还是空的</h2>
                <p className="max-w-md text-[13px] text-ink-2">
                  在任意会议工作台选定酒店、回填机酒实价或勾选清单时会自动为您建档，也可以点击下方按钮立即将 {ctx.conference.shortName} 加入档案。
                </p>
                <Button
                  type="button"
                  disabled={archivingCurrent}
                  onClick={handleArchiveCurrentConf}
                  className="min-h-[42px] gap-1.5"
                >
                  <BookmarkPlus className="h-4 w-4" />
                  <span>立即为 {ctx.conference.shortName} 建档</span>
                </Button>
              </section>
            ) : (
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-[310px_minmax(0,1fr)]">
                {/* LEFT: Multi-Conference Cards List */}
                <aside className="flex flex-col gap-2.5">
                  {workflows.map((wf) => {
                    const active = activeWorkflow?.conferenceId === wf.conferenceId;
                    const badge = STATUS_BADGE[wf.status] ?? STATUS_BADGE.planning;
                    const wfNeedsVisa = !VISA_FREE_COUNTRIES.has(wf.countryCode);
                    const wfVisaApproved =
                      wf.intent?.visaStatus === "approved" || Boolean(wf.milestones?.visa_approved?.done);
                    return (
                      <button
                        key={wf.id}
                        type="button"
                        onClick={() => setSelectedConfId(wf.conferenceId)}
                        className={cn(
                          "flex flex-col gap-2 rounded-2xl border p-4 text-left transition-all",
                          active
                            ? "border-brand bg-surface ring-1 ring-brand/20 shadow-[var(--sh-md)]"
                            : "border-line bg-surface hover:border-line-strong"
                        )}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <strong className="text-[15px] text-ink">{wf.conferenceShortName}</strong>
                          <div className="flex items-center gap-1">
                            {wfNeedsVisa ? (
                              <span
                                className={cn(
                                  "rounded-full px-2 py-0.5 text-[10.5px] font-semibold",
                                  wfVisaApproved ? "bg-ok-bg text-ok" : "bg-warn-bg text-warn-ink"
                                )}
                              >
                                {wfVisaApproved ? "已出签" : "未出签"}
                              </span>
                            ) : null}
                            <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-semibold", badge.cls)}>
                              {badge.label}
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 text-[12px] text-ink-3">
                          <Calendar className="h-3.5 w-3.5" />
                          <span>
                            {wf.cityZh} · {wf.startDate}
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-[12px]">
                          <span className="num text-ink-2">
                            进度 {wf.completedMilestonesCount}/{wf.totalMilestonesCount} ({wf.completionPct}%)
                          </span>
                          <span className="num font-semibold text-ink">
                            ¥{wf.totalActualSpendCny.toLocaleString("en-US")}
                          </span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-subtle">
                          <div
                            className="h-full rounded-full bg-brand transition-all"
                            style={{ width: `${Math.max(4, wf.completionPct)}%` }}
                          />
                        </div>
                      </button>
                    );
                  })}
                </aside>

                {/* RIGHT: Active Conference Workflow Detail */}
                {activeWorkflow ? (
                  <div className="flex flex-col gap-5">
                    {/* Detail Header & Export Controls */}
                    <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-surface p-5 shadow-[var(--sh-sm)]">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="text-[18px] font-bold text-ink">
                            {activeWorkflow.conferenceShortName} · {activeWorkflow.cityZh}
                          </h2>
                          <span
                            className={cn(
                              "rounded-full px-2.5 py-0.5 text-[11.5px] font-semibold",
                              STATUS_BADGE[activeWorkflow.status].cls
                            )}
                          >
                            {STATUS_BADGE[activeWorkflow.status].label}
                          </span>
                          {!VISA_FREE_COUNTRIES.has(activeWorkflow.countryCode) ? (
                            <VisaStatusToggle
                              value={
                                activeWorkflow.intent?.visaStatus === "approved" ||
                                Boolean(activeWorkflow.milestones?.visa_approved?.done)
                                  ? "approved"
                                  : "not_ready"
                              }
                              onChange={(next) => void handleToggleVisaStatus(activeWorkflow, next)}
                            />
                          ) : null}
                        </div>
                        <p className="num mt-0.5 text-[12.5px] text-ink-3">
                          会期 {activeWorkflow.startDate} — {activeWorkflow.endDate} · 关联小队{" "}
                          {activeWorkflow.activeSquadCount} 个
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          href={`/c/${activeWorkflow.conferenceId}`}
                          className="hx-tactile inline-flex min-h-[38px] items-center gap-1 rounded-xl bg-brand px-3.5 text-[12.5px] font-semibold text-white no-underline hover:bg-brand-hover"
                        >
                          <span>进入工作台</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                        <Link
                          href={`/c/${activeWorkflow.conferenceId}/mates`}
                          className="hx-tactile inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-line-strong bg-surface px-3 text-[12.5px] font-semibold text-ink no-underline hover:bg-subtle"
                        >
                          <Users className="h-3.5 w-3.5" />
                          <span>搭子与群聊</span>
                        </Link>
                        <Button
                          type="button"
                          size="sm"
                          variant="secondary"
                          onClick={() => handleExportJson(activeWorkflow)}
                          className="min-h-[38px] gap-1"
                        >
                          <Download className="h-3.5 w-3.5" />
                          <span>导出 JSON</span>
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="secondary"
                          onClick={() => window.print()}
                          className="min-h-[38px] gap-1"
                        >
                          <Printer className="h-3.5 w-3.5" />
                          <span>打印</span>
                        </Button>
                        <button
                          type="button"
                          onClick={() => handleDeleteWorkflow(activeWorkflow.conferenceId)}
                          className="inline-flex min-h-[38px] items-center gap-1 rounded-xl px-2.5 text-[12px] text-ink-3 hover:bg-err-bg hover:text-err-ink"
                          title="移除该会议档案"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </section>

                    {/* 9-Stage Timestamped Milestone Timeline */}
                    <section className="rounded-2xl border border-line bg-surface p-5 shadow-[var(--sh-sm)]">
                      <div className="mb-4 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <CheckCircle2 className="h-4 w-4 text-brand" />
                          <h3 className="text-[15px] font-bold text-ink">9 阶段参会全流程节点打卡</h3>
                        </div>
                        <span className="num text-[12.5px] font-semibold text-brand">
                          已完成 {activeWorkflow.completedMilestonesCount} / {activeWorkflow.totalMilestonesCount}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                        {WORKFLOW_MILESTONES.map((m) => {
                          const state = activeWorkflow.milestones[m.id];
                          const done = Boolean(state?.done);
                          return (
                            <button
                              key={m.id}
                              type="button"
                              onClick={() => handleToggleMilestone(activeWorkflow, m.id)}
                              className={cn(
                                "flex items-start gap-2.5 rounded-xl border p-3 text-left transition-all",
                                done
                                  ? "border-ok-border bg-ok-bg/50"
                                  : "border-line bg-subtle/30 hover:border-line-strong"
                              )}
                            >
                              <span
                                className={cn(
                                  "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border",
                                  done
                                    ? "border-ok bg-ok text-white"
                                    : "border-line-strong bg-surface text-transparent"
                                )}
                              >
                                <Check className="h-3 w-3" strokeWidth={3} />
                              </span>
                              <div className="min-w-0 flex-1">
                                <div className="text-[11px] font-semibold text-ink-3">
                                  0{m.order} · {m.stageLabelZh}
                                </div>
                                <div className={cn("text-[13px] font-semibold", done ? "text-ok" : "text-ink")}>
                                  {m.labelZh}
                                </div>
                                {done && state?.completedAt ? (
                                  <div className="num mt-0.5 text-[11px] text-ink-3">
                                    完成于 {state.completedAt.slice(0, 16).replace("T", " ")}
                                  </div>
                                ) : null}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </section>

                    {/* Real Expense Ledger vs Budget Cap */}
                    <section className="flex flex-col gap-4 rounded-2xl border border-line bg-surface p-5 shadow-[var(--sh-sm)]">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Receipt className="h-4 w-4 text-brand" />
                          <h3 className="text-[15px] font-bold text-ink">真实花销记账本与预算对比</h3>
                        </div>
                        <div className="num text-[13px]">
                          <strong className="text-ink">
                            已记录 ¥{activeWorkflow.totalActualSpendCny.toLocaleString("en-US")}
                          </strong>
                          <span className="ml-2 text-ink-3">
                            / 预算上限 ¥{activeBudgetCap.toLocaleString("en-US")}
                          </span>
                        </div>
                      </div>

                      <div className="h-2 w-full overflow-hidden rounded-full bg-subtle">
                        <div
                          className={cn(
                            "h-full rounded-full transition-all",
                            activeWorkflow.totalActualSpendCny > activeBudgetCap ? "bg-err-ink" : "bg-ok"
                          )}
                          style={{
                            width: `${Math.min(100, Math.max(3, Math.round((activeWorkflow.totalActualSpendCny / Math.max(1, activeBudgetCap)) * 100)))}%`,
                          }}
                        />
                      </div>

                      {/* Quick Add Expense Form */}
                      <form
                        onSubmit={handleAddExpense}
                        className="grid grid-cols-2 gap-2 rounded-xl bg-subtle/50 p-3 sm:grid-cols-6"
                      >
                        <select
                          value={expCat}
                          onChange={(e) => setExpCat(e.target.value as WorkflowExpenseCategory)}
                          className="h-9 rounded-lg border border-line-strong bg-surface px-2 text-[12.5px] text-ink"
                        >
                          {EXPENSE_CATEGORIES.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.label}
                            </option>
                          ))}
                        </select>
                        <input
                          value={expTitle}
                          onChange={(e) => setExpTitle(e.target.value)}
                          placeholder="项目名称（如：早鸟注册费）"
                          className="col-span-2 h-9 rounded-lg border border-line-strong bg-surface px-2.5 text-[12.5px] text-ink"
                        />
                        <input
                          type="number"
                          step="0.01"
                          value={expAmount}
                          onChange={(e) => setExpAmount(e.target.value)}
                          placeholder="金额"
                          className="num h-9 rounded-lg border border-line-strong bg-surface px-2.5 text-[12.5px] text-ink"
                        />
                        <select
                          value={expCurrency}
                          onChange={(e) => setExpCurrency(e.target.value)}
                          className="h-9 rounded-lg border border-line-strong bg-surface px-2 text-[12.5px] text-ink"
                        >
                          {["CNY", "USD", "CAD", "EUR", "GBP", "JPY", "HKD", "AUD", "SGD", "BRL"].map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>
                        <Button type="submit" size="sm" disabled={savingExp} className="h-9 gap-1">
                          <Plus className="h-3.5 w-3.5" />
                          <span>记一笔</span>
                        </Button>
                        <div className="col-span-2 flex items-center gap-3 sm:col-span-6">
                          <input
                            type="date"
                            value={expDate}
                            onChange={(e) => setExpDate(e.target.value)}
                            className="num h-8 rounded-lg border border-line bg-surface px-2 text-[12px] text-ink"
                          />
                          <label className="flex cursor-pointer items-center gap-1.5 text-[12px] text-ink-2">
                            <input
                              type="checkbox"
                              checked={expReceipt}
                              onChange={(e) => setExpReceipt(e.target.checked)}
                            />
                            <span>已留存发票 / Invoice / 水单凭证</span>
                          </label>
                        </div>
                      </form>

                      {/* Expenses Table */}
                      {activeWorkflow.expenses.length === 0 ? (
                        <div className="py-4 text-center text-[12.5px] text-ink-3">
                          暂无花销记录，缴费注册或订票后随手记一笔，返校报销一键对账。
                        </div>
                      ) : (
                        <div className="flex flex-col divide-y divide-line">
                          {activeWorkflow.expenses.map((exp) => (
                            <div
                              key={exp.id}
                              className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-[13px]"
                            >
                              <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                  <span className="rounded bg-subtle px-1.5 py-0.5 text-[11px] font-semibold text-ink-2">
                                    {EXPENSE_CATEGORIES.find((c) => c.id === exp.category)?.label ?? exp.category}
                                  </span>
                                  <strong className="truncate text-ink">{exp.titleZh}</strong>
                                  {exp.hasReceipt ? (
                                    <span className="rounded bg-ok-bg px-1.5 py-0.5 text-[10.5px] text-ok">
                                      有凭证
                                    </span>
                                  ) : null}
                                </div>
                                <div className="num mt-0.5 text-[11.5px] text-ink-3">{exp.paidAt}</div>
                              </div>
                              <div className="flex items-center gap-3">
                                <div className="num text-right">
                                  <div className="font-bold text-ink">
                                    ¥{exp.amountCny.toLocaleString("en-US")}
                                  </div>
                                  {exp.currency !== "CNY" ? (
                                    <div className="text-[11px] text-ink-3">
                                      {exp.currency} {exp.amountOriginal}
                                    </div>
                                  ) : null}
                                </div>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteExpense(activeWorkflow, exp.id)}
                                  className="rounded-lg p-1.5 text-ink-3 hover:bg-err-bg hover:text-err-ink"
                                  aria-label="删除花销"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </section>
                  </div>
                ) : null}
              </div>
            )}
          </>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
