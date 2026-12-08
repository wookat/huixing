import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { z } from "zod";
import { createRateLimit } from "../middleware/rate-limit";
import { verifyPaperAndOptionallyPublishMate } from "../services/verify.service";

const paperVerifySchema = z.record(z.string(), z.unknown());

export const verifyRoutes = new Hono().post(
  "/paper",
  createRateLimit({ scope: "paper-verify", maxRequests: 15, windowMs: 10 * 60 * 1000 }),
  zValidator("json", paperVerifySchema),
  async (c) => {
    const body = c.req.valid("json");
    const res = await verifyPaperAndOptionallyPublishMate(c.req.raw, body);
    return c.json(res);
  }
);
