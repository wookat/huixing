import {
  and,
  conferenceWorkflows,
  desc,
  ensureConferenceExists,
  ensureDbReady,
  eq,
  roommatePosts,
  squadMembers,
} from "@anchorpass/db";
import { DEFAULT_FX_CNY_PER_UNIT, WORKFLOW_MILESTONES } from "@anchorpass/domain";
import { resolveConferencePlaybook } from "@anchorpass/playbooks";
import { z } from "zod";
import { randomToken } from "../lib/crypto";
import { resolveSession } from "../lib/session";
import { AppError } from "../middleware/error-envelope";
import { getLiveFxSnapshot } from "./fx.service";

export type WorkflowStatus = "planning" | "booked" | "attending" | "completed" | "archived";

export interface WorkflowMilestoneState {
  done: boolean;
  completedAt: string | null;
  note?: string;
}

export type WorkflowExpenseCategory =
  | "registration"
  | "flight"
  | "hotel"
  | "visa"
  | "transit"
  | "meal"
  | "other";

export interface WorkflowExpenseItem {
  id: string;
  category: WorkflowExpenseCategory;
  titleZh: string;
  amountOriginal: number;
  currency: string;
  amountCny: number;
  paidAt: string;
  hasReceipt: boolean;
  noteZh?: string;
}

export interface ConferenceWorkflowDto {
  id: string;
  conferenceId: string;
  conferenceShortName: string;
  conferenceFullName: string;
  cityZh: string;
  countryCode: string;
  startDate: string;
  endDate: string;
  status: WorkflowStatus;
  intent: Record<string, unknown>;
  milestones: Record<string, WorkflowMilestoneState>;
  expenses: WorkflowExpenseItem[];
  checkState: Record<string, boolean>;
  completedMilestonesCount: number;
  totalMilestonesCount: number;
  completionPct: number;
  totalActualSpendCny: number;
  activeSquadCount: number;
  createdAt: string;
  updatedAt: string;
}

const VALID_MILESTONE_IDS = new Set<string>(WORKFLOW_MILESTONES.map((m) => m.id));
const VALID_STATUSES = new Set<WorkflowStatus>(["planning", "booked", "attending", "completed", "archived"]);

export const CreateExpenseSchema = z.object({
  category: z.enum(["registration", "flight", "hotel", "visa", "transit", "meal", "other"]),
  titleZh: z.string().trim().min(1).max(80),
  amountOriginal: z.number().positive().max(500_000),
  currency: z
    .enum(["CNY", "USD", "CAD", "EUR", "GBP", "JPY", "HKD", "CHF", "SGD", "AUD", "NZD", "BRL", "KRW", "TWD"])
    .default("CNY"),
  amountCny: z.number().positive().max(500_000).optional(),
  paidAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  hasReceipt: z.boolean().optional().default(true),
  noteZh: z.string().max(140).optional(),
});

export function applyMilestonePatch(
  current: Record<string, WorkflowMilestoneState>,
  patch: Record<string, { done: boolean; note?: string }>
): Record<string, WorkflowMilestoneState> {
  const next: Record<string, WorkflowMilestoneState> = { ...current };
  const nowIso = new Date().toISOString();

  for (const [key, val] of Object.entries(patch)) {
    if (!VALID_MILESTONE_IDS.has(key)) continue;
    const prev = next[key];
    const done = Boolean(val.done);
    next[key] = {
      done,
      completedAt: done ? (prev?.done && prev.completedAt ? prev.completedAt : nowIso) : null,
      ...(typeof val.note === "string"
        ? { note: val.note.trim().slice(0, 140) }
        : prev?.note
          ? { note: prev.note }
          : {}),
    };
  }

  return next;
}

export function deriveWorkflowStatus(
  currentStatus: string,
  milestones: Record<string, WorkflowMilestoneState>
): WorkflowStatus {
  if (currentStatus === "archived") return "archived";
  if (milestones.reimbursement_done?.done) return "completed";
  if (milestones.conference_attended?.done) return "attending";
  if (milestones.flight_booked?.done && milestones.hotel_free_cancel?.done) return "booked";
  return "planning";
}

function sanitizeWorkflowIntent(raw: Record<string, unknown> | undefined): Record<string, unknown> {
  if (!raw || typeof raw !== "object") return {};
  const copy: Record<string, unknown> = { ...raw };
  for (const posKey of ["userBudgetCapCny", "nights", "roommatesCount"] as const) {
    if (posKey in copy) {
      const v = copy[posKey];
      if (v === null || v === undefined || v === "") {
        copy[posKey] = null;
      } else {
        const n = Number(v);
        copy[posKey] = Number.isFinite(n) && n > 0 ? Math.round(n) : null;
      }
    }
  }
  for (const nonNegKey of [
    "customHotelNightlyCny",
    "customFlightCny",
    "customRegistrationCny",
    "customVisaCny",
    "customInsuranceCny",
    "customLocalTransitCny",
    "customDailyAllowanceCny",
    "extraBufferCny",
    "grantOffsetCny",
  ] as const) {
    if (nonNegKey in copy) {
      const v = copy[nonNegKey];
      if (v === null || v === undefined || v === "") {
        copy[nonNegKey] = null;
      } else {
        const n = Number(v);
        copy[nonNegKey] = Number.isFinite(n) && n >= 0 ? Math.round(n) : null;
      }
    }
  }
  return copy;
}

function hydrateWorkflowDto(
  row: typeof conferenceWorkflows.$inferSelect,
  activeSquadCount: number
): ConferenceWorkflowDto {
  const conf = resolveConferencePlaybook(row.conferenceId);
  const milestones = ((row.milestonesJson as Record<string, WorkflowMilestoneState> | null) ?? {});
  const expenses = Array.isArray(row.expensesJson) ? (row.expensesJson as WorkflowExpenseItem[]) : [];
  const checkState = ((row.checkStateJson as Record<string, boolean> | null) ?? {});
  const intent = ((row.intentJson as Record<string, unknown> | null) ?? {});

  const totalMilestonesCount = WORKFLOW_MILESTONES.length;
  const completedMilestonesCount = WORKFLOW_MILESTONES.filter((m) => Boolean(milestones[m.id]?.done)).length;
  const completionPct = Math.round((completedMilestonesCount / Math.max(1, totalMilestonesCount)) * 100);
  const totalActualSpendCny = expenses.reduce((sum, e) => sum + (Number(e.amountCny) || 0), 0);

  return {
    id: row.id,
    conferenceId: row.conferenceId,
    conferenceShortName: conf.shortName,
    conferenceFullName: conf.fullName,
    cityZh: conf.cityZh,
    countryCode: conf.countryCode,
    startDate: conf.startDate,
    endDate: conf.endDate,
    status: VALID_STATUSES.has(row.status as WorkflowStatus) ? (row.status as WorkflowStatus) : "planning",
    intent,
    milestones,
    expenses,
    checkState,
    completedMilestonesCount,
    totalMilestonesCount,
    completionPct,
    totalActualSpendCny: Math.round(totalActualSpendCny),
    activeSquadCount,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function listUserWorkflows(request: Request) {
  const session = await resolveSession(request);
  if (!session.eduVerified || !session.dbUserId) {
    throw new AppError({
      status: 401,
      code: "EDU_AUTH_REQUIRED",
      message: "仅高校/科研院所邮箱登录用户可查看与保存多会议云端档案",
    });
  }

  const db = await ensureDbReady();
  if (!db) {
    return {
      ok: true as const,
      items: [] as ConferenceWorkflowDto[],
    };
  }

  const [rows, squadRows] = await Promise.all([
    db
      .select()
      .from(conferenceWorkflows)
      .where(eq(conferenceWorkflows.userId, session.dbUserId))
      .orderBy(desc(conferenceWorkflows.updatedAt))
      .limit(60),
    db
      .select({ conferenceId: roommatePosts.conferenceId })
      .from(squadMembers)
      .innerJoin(roommatePosts, eq(squadMembers.postId, roommatePosts.id))
      .where(and(eq(squadMembers.userId, session.dbUserId), eq(squadMembers.status, "active"))),
  ]);

  const squadCountByConf = new Map<string, number>();
  for (const s of squadRows) {
    squadCountByConf.set(s.conferenceId, (squadCountByConf.get(s.conferenceId) ?? 0) + 1);
  }

  return {
    ok: true as const,
    items: rows.map((r) => hydrateWorkflowDto(r, squadCountByConf.get(r.conferenceId) ?? 0)),
  };
}

export async function getUserWorkflow(request: Request, conferenceId: string) {
  const session = await resolveSession(request);
  if (!session.eduVerified || !session.dbUserId) {
    throw new AppError({
      status: 401,
      code: "EDU_AUTH_REQUIRED",
      message: "请先使用高校/科研院所邮箱登录后读取云端会议档案",
    });
  }
  const db = await ensureDbReady();
  if (!db) {
    return { ok: true as const, exists: false, workflow: null as ConferenceWorkflowDto | null };
  }

  const conf = resolveConferencePlaybook(conferenceId);
  const [row, squadRows] = await Promise.all([
    db.query.conferenceWorkflows.findFirst({
      where: and(eq(conferenceWorkflows.userId, session.dbUserId), eq(conferenceWorkflows.conferenceId, conf.id)),
    }),
    db
      .select({ conferenceId: roommatePosts.conferenceId })
      .from(squadMembers)
      .innerJoin(roommatePosts, eq(squadMembers.postId, roommatePosts.id))
      .where(
        and(
          eq(squadMembers.userId, session.dbUserId),
          eq(squadMembers.status, "active"),
          eq(roommatePosts.conferenceId, conf.id)
        )
      ),
  ]);

  if (!row) {
    return { ok: true as const, exists: false, workflow: null as ConferenceWorkflowDto | null };
  }

  return { ok: true as const, exists: true, workflow: hydrateWorkflowDto(row, squadRows.length) };
}

export async function upsertUserWorkflow(
  request: Request,
  conferenceId: string,
  input: {
    status?: WorkflowStatus;
    intent?: Record<string, unknown>;
    milestones?: Record<string, { done: boolean; note?: string }>;
    checkState?: Record<string, boolean>;
  }
) {
  const session = await resolveSession(request);
  if (!session.eduVerified || !session.dbUserId) {
    throw new AppError({
      status: 401,
      code: "EDU_AUTH_REQUIRED",
      message: "仅高校/科研院所邮箱登录用户可保存会议档案",
    });
  }
  const db = await ensureDbReady();
  if (!db) {
    throw new AppError({ status: 503, code: "DATABASE_UNAVAILABLE", message: "数据库暂不可用" });
  }

  const conf = resolveConferencePlaybook(conferenceId);
  const safeConfId = await ensureConferenceExists(db, conf.id);

  const existing = await db.query.conferenceWorkflows.findFirst({
    where: and(eq(conferenceWorkflows.userId, session.dbUserId), eq(conferenceWorkflows.conferenceId, safeConfId)),
  });

  const mergedIntent = {
    ...((existing?.intentJson as Record<string, unknown> | null) ?? {}),
    ...sanitizeWorkflowIntent(input.intent),
  };
  const existingMilestones = ((existing?.milestonesJson as Record<string, WorkflowMilestoneState> | null) ?? {});
  const nextMilestones = input.milestones
    ? applyMilestonePatch(existingMilestones, input.milestones)
    : existingMilestones;
  const mergedChecks = {
    ...((existing?.checkStateJson as Record<string, boolean> | null) ?? {}),
    ...(input.checkState ?? {}),
  };

  const baseStatus =
    input.status && VALID_STATUSES.has(input.status) ? input.status : existing?.status || "planning";
  const nextStatus = input.status === "archived" ? "archived" : deriveWorkflowStatus(baseStatus, nextMilestones);

  const serializedLen = JSON.stringify({ mergedIntent, nextMilestones, mergedChecks }).length;
  if (serializedLen > 64_000) {
    throw new AppError({ status: 413, code: "PAYLOAD_TOO_LARGE", message: "单场会议档案体积超出上限（64KB）" });
  }

  const now = new Date();
  const id = existing?.id || randomToken("wf_", 9);

  await db
    .insert(conferenceWorkflows)
    .values({
      id,
      userId: session.dbUserId,
      conferenceId: safeConfId,
      status: nextStatus,
      intentJson: mergedIntent,
      milestonesJson: nextMilestones,
      expensesJson: existing?.expensesJson ?? [],
      checkStateJson: mergedChecks,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: [conferenceWorkflows.userId, conferenceWorkflows.conferenceId],
      set: {
        status: nextStatus,
        intentJson: mergedIntent,
        milestonesJson: nextMilestones,
        checkStateJson: mergedChecks,
        updatedAt: now,
      },
    });

  return getUserWorkflow(request, safeConfId);
}

export async function patchWorkflowMilestones(
  request: Request,
  conferenceId: string,
  patch: Record<string, { done: boolean; note?: string }>
) {
  return upsertUserWorkflow(request, conferenceId, { milestones: patch });
}

export async function addWorkflowExpense(request: Request, conferenceId: string, rawInput: unknown) {
  const session = await resolveSession(request);
  if (!session.eduVerified || !session.dbUserId) {
    throw new AppError({
      status: 401,
      code: "EDU_AUTH_REQUIRED",
      message: "请先使用高校/科研院所邮箱登录后记录开销流水",
    });
  }

  const parsed = CreateExpenseSchema.safeParse(rawInput);
  if (!parsed.success) {
    throw new AppError({
      status: 422,
      code: "INVALID_EXPENSE",
      message: `开销明细格式不正确：${parsed.error.issues[0]?.message || "金额须为正数"}`,
    });
  }

  const db = await ensureDbReady();
  if (!db) throw new AppError({ status: 503, code: "DATABASE_UNAVAILABLE", message: "数据库暂不可用" });

  const conf = resolveConferencePlaybook(conferenceId);
  const safeConfId = await ensureConferenceExists(db, conf.id);

  let amountCny = parsed.data.amountCny;
  if (!amountCny) {
    if (parsed.data.currency === "CNY") {
      amountCny = Math.round(parsed.data.amountOriginal);
    } else {
      const fx = await getLiveFxSnapshot();
      const rate =
        (fx.cnyPerUnit as Record<string, number>)[parsed.data.currency] ??
        DEFAULT_FX_CNY_PER_UNIT[parsed.data.currency] ??
        fx.cnyPerUnit.USD;
      amountCny = Math.round(parsed.data.amountOriginal * rate);
    }
  }

  const item: WorkflowExpenseItem = {
    id: randomToken("exp_", 8),
    category: parsed.data.category,
    titleZh: parsed.data.titleZh,
    amountOriginal: Number(parsed.data.amountOriginal.toFixed(2)),
    currency: parsed.data.currency,
    amountCny: Math.round(amountCny),
    paidAt: parsed.data.paidAt || new Date().toISOString().slice(0, 10),
    hasReceipt: parsed.data.hasReceipt,
    ...(parsed.data.noteZh ? { noteZh: parsed.data.noteZh.trim().slice(0, 140) } : {}),
  };

  const existing = await db.query.conferenceWorkflows.findFirst({
    where: and(eq(conferenceWorkflows.userId, session.dbUserId), eq(conferenceWorkflows.conferenceId, safeConfId)),
  });

  const currentExpenses = Array.isArray(existing?.expensesJson)
    ? (existing!.expensesJson as WorkflowExpenseItem[])
    : [];
  if (currentExpenses.length >= 100) {
    throw new AppError({ status: 422, code: "EXPENSE_LIMIT", message: "单场会议最多记录 100 条花销流水" });
  }
  const nextExpenses = [item, ...currentExpenses];
  const now = new Date();

  await db
    .insert(conferenceWorkflows)
    .values({
      id: existing?.id || randomToken("wf_", 9),
      userId: session.dbUserId,
      conferenceId: safeConfId,
      status: existing?.status || "planning",
      intentJson: existing?.intentJson ?? {},
      milestonesJson: existing?.milestonesJson ?? {},
      expensesJson: nextExpenses,
      checkStateJson: existing?.checkStateJson ?? {},
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: [conferenceWorkflows.userId, conferenceWorkflows.conferenceId],
      set: { expensesJson: nextExpenses, updatedAt: now },
    });

  const wf = await getUserWorkflow(request, safeConfId);
  return { ok: true as const, expense: item, workflow: wf.workflow };
}

export async function deleteWorkflowExpense(request: Request, conferenceId: string, expenseId: string) {
  const session = await resolveSession(request);
  if (!session.eduVerified || !session.dbUserId) {
    throw new AppError({
      status: 401,
      code: "EDU_AUTH_REQUIRED",
      message: "请先使用高校/科研院所邮箱登录后删除花销记录",
    });
  }
  const db = await ensureDbReady();
  if (!db) throw new AppError({ status: 503, code: "DATABASE_UNAVAILABLE", message: "数据库暂不可用" });

  const conf = resolveConferencePlaybook(conferenceId);
  const existing = await db.query.conferenceWorkflows.findFirst({
    where: and(eq(conferenceWorkflows.userId, session.dbUserId), eq(conferenceWorkflows.conferenceId, conf.id)),
  });
  if (!existing) {
    return { ok: true as const, deleted: false, workflow: null as ConferenceWorkflowDto | null };
  }

  const currentExpenses = Array.isArray(existing.expensesJson)
    ? (existing.expensesJson as WorkflowExpenseItem[])
    : [];
  const nextExpenses = currentExpenses.filter((e) => e.id !== expenseId);

  await db
    .update(conferenceWorkflows)
    .set({ expensesJson: nextExpenses, updatedAt: new Date() })
    .where(eq(conferenceWorkflows.id, existing.id));

  const wf = await getUserWorkflow(request, conf.id);
  return { ok: true as const, deleted: nextExpenses.length !== currentExpenses.length, workflow: wf.workflow };
}

export async function deleteUserWorkflow(request: Request, conferenceId: string) {
  const session = await resolveSession(request);
  if (!session.eduVerified || !session.dbUserId) {
    throw new AppError({
      status: 401,
      code: "EDU_AUTH_REQUIRED",
      message: "请先使用高校/科研院所邮箱登录后管理会议档案",
    });
  }
  const db = await ensureDbReady();
  if (!db) return { ok: true as const, deleted: false };

  const conf = resolveConferencePlaybook(conferenceId);
  await db
    .delete(conferenceWorkflows)
    .where(and(eq(conferenceWorkflows.userId, session.dbUserId), eq(conferenceWorkflows.conferenceId, conf.id)));

  return { ok: true as const, deleted: true };
}
