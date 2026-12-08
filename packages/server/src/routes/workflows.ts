import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { z } from "zod";
import {
  addWorkflowExpense,
  deleteUserWorkflow,
  deleteWorkflowExpense,
  getUserWorkflow,
  listUserWorkflows,
  patchWorkflowMilestones,
  upsertUserWorkflow,
} from "../services/workflow.service";

const milestoneEntrySchema = z.object({
  done: z.boolean(),
  note: z.string().max(140).optional(),
});

const upsertWorkflowSchema = z.object({
  status: z.enum(["planning", "booked", "attending", "completed", "archived"]).optional(),
  intent: z.record(z.string(), z.unknown()).optional(),
  milestones: z.record(z.string(), milestoneEntrySchema).optional(),
  checkState: z.record(z.string(), z.boolean()).optional(),
});

const patchMilestonesSchema = z.object({
  milestones: z.record(z.string(), milestoneEntrySchema),
});

export const workflowsRoutes = new Hono()
  .get("/", async (c) => {
    const res = await listUserWorkflows(c.req.raw);
    return c.json(res);
  })
  .get("/:conferenceId", async (c) => {
    const { conferenceId } = c.req.param();
    const res = await getUserWorkflow(c.req.raw, conferenceId);
    return c.json(res);
  })
  .put("/:conferenceId", zValidator("json", upsertWorkflowSchema), async (c) => {
    const { conferenceId } = c.req.param();
    const body = c.req.valid("json");
    const res = await upsertUserWorkflow(c.req.raw, conferenceId, body);
    return c.json(res);
  })
  .patch("/:conferenceId/milestones", zValidator("json", patchMilestonesSchema), async (c) => {
    const { conferenceId } = c.req.param();
    const { milestones } = c.req.valid("json");
    const res = await patchWorkflowMilestones(c.req.raw, conferenceId, milestones);
    return c.json(res);
  })
  .post("/:conferenceId/expenses", async (c) => {
    const { conferenceId } = c.req.param();
    const body = await c.req.json().catch(() => ({}));
    const res = await addWorkflowExpense(c.req.raw, conferenceId, body);
    return c.json(res);
  })
  .delete("/:conferenceId/expenses/:expenseId", async (c) => {
    const { conferenceId, expenseId } = c.req.param();
    const res = await deleteWorkflowExpense(c.req.raw, conferenceId, expenseId);
    return c.json(res);
  })
  .delete("/:conferenceId", async (c) => {
    const { conferenceId } = c.req.param();
    const res = await deleteUserWorkflow(c.req.raw, conferenceId);
    return c.json(res);
  });
