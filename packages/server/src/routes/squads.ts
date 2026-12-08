import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { z } from "zod";
import { createRateLimit } from "../middleware/rate-limit";
import {
  createSquadStreamResponse,
  listSquadMessages,
  markSquadRead,
  reportSquadMessage,
  sendSquadMessage,
} from "../services/squad-chat.service";
import {
  getSquadDetail,
  leaveSquad,
  listMySquads,
  removeSquadMember,
  updateSquadMeta,
} from "../services/squads.service";

const updateSquadSchema = z.object({
  announcement: z.string().max(280).optional(),
  status: z.enum(["open", "paused", "closed"]).optional(),
  joinMode: z.enum(["approval_required", "instant_if_eligible"]).optional(),
});

const leaveSquadSchema = z.object({
  transferToUserId: z.string().max(64).optional(),
});

const readCursorSchema = z.object({
  lastReadMsgId: z.number().int().min(0),
});

const reportMsgSchema = z.object({
  reason: z.string().max(160).optional(),
});

export const squadsRoutes = new Hono()
  .get("/mine", async (c) => {
    const res = await listMySquads(c.req.raw);
    return c.json(res);
  })
  .get("/:id", async (c) => {
    const { id } = c.req.param();
    const res = await getSquadDetail(c.req.raw, id);
    return c.json(res);
  })
  .patch("/:id", zValidator("json", updateSquadSchema), async (c) => {
    const { id } = c.req.param();
    const body = c.req.valid("json");
    const res = await updateSquadMeta(c.req.raw, id, body);
    return c.json(res);
  })
  .post("/:id/leave", zValidator("json", leaveSquadSchema), async (c) => {
    const { id } = c.req.param();
    const body = c.req.valid("json");
    const res = await leaveSquad(c.req.raw, id, body.transferToUserId);
    return c.json(res);
  })
  .delete("/:id/members/:userId", async (c) => {
    const { id, userId } = c.req.param();
    const res = await removeSquadMember(c.req.raw, id, userId);
    return c.json(res);
  })
  .get("/:id/messages", async (c) => {
    const { id } = c.req.param();
    const afterId = Number(c.req.query("afterId") || 0) || 0;
    const limit = Number(c.req.query("limit") || 50) || 50;
    const res = await listSquadMessages(c.req.raw, id, afterId, limit);
    return c.json(res);
  })
  .post(
    "/:id/messages",
    createRateLimit({ scope: "squad-chat-send", maxRequests: 15, windowMs: 60 * 1000 }),
    async (c) => {
      const { id } = c.req.param();
      const body = await c.req.json().catch(() => ({}));
      const res = await sendSquadMessage(c.req.raw, id, body);
      return c.json(res);
    }
  )
  .post("/:id/read", zValidator("json", readCursorSchema), async (c) => {
    const { id } = c.req.param();
    const { lastReadMsgId } = c.req.valid("json");
    const res = await markSquadRead(c.req.raw, id, lastReadMsgId);
    return c.json(res);
  })
  .post(
    "/:id/messages/:msgId/report",
    createRateLimit({ scope: "squad-msg-report", maxRequests: 15, windowMs: 10 * 60 * 1000 }),
    zValidator("json", reportMsgSchema),
    async (c) => {
      const { id, msgId } = c.req.param();
      const { reason } = c.req.valid("json");
      const res = await reportSquadMessage(c.req.raw, id, Number(msgId), reason);
      return c.json(res);
    }
  )
  .get("/:id/stream", async (c) => {
    const { id } = c.req.param();
    const afterId = Number(c.req.query("afterId") || 0) || 0;
    return createSquadStreamResponse(c.req.raw, id, afterId);
  });
