import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { z } from "zod";
import { createRateLimit } from "../middleware/rate-limit";
import { listPolicySubmissions, submitPolicySupplement } from "../services/policy.service";

const submitSchema = z.object({
  universityName: z.string().min(1),
  provinceZh: z.string().optional(),
  countryCode: z.string().optional(),
  lodgingUsd: z.number(),
  foodUsd: z.number().optional(),
  incidentalUsd: z.number().optional(),
  requireGovProcurement: z.boolean().optional(),
  sourceDocRef: z.string().optional(),
});

export const policiesRoutes = new Hono()
  .get("/submissions", async (c) => {
    const res = await listPolicySubmissions();
    return c.json(res);
  })
  .post(
    "/submissions",
    createRateLimit({ scope: "policy-submit", maxRequests: 10, windowMs: 10 * 60 * 1000 }),
    zValidator("json", submitSchema),
    async (c) => {
      const body = c.req.valid("json");
      const res = await submitPolicySupplement(c.req.raw, body);
      return c.json(res);
    }
  );
