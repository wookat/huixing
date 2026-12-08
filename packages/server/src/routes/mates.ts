import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { z } from "zod";
import { createRateLimit } from "../middleware/rate-limit";
import {
  closeMatePost,
  createMatePost,
  createMateRequest,
  listMateRequests,
  listMates,
  reportMatePost,
  respondToMateRequest,
} from "../services/mates.service";

const listQuerySchema = z.object({
  conferenceId: z.string().optional().default("aaai-2027"),
  departCityCode: z.string().optional(),
  checkin: z.string().optional(),
  checkout: z.string().optional(),
  trackId: z.string().optional(),
});

const deleteQuerySchema = z.object({
  id: z.string().min(1),
});

const createPostBodySchema = z.object({
  conferenceId: z.string().min(2).max(40).default("aaai-2027"),
  postType: z.enum([
    "squad",
    "roommate",
    "companion",
    "photo_video",
    "poster_help",
    "oral_proxy",
    "mock_practice",
    "luggage_errand",
    "errand_help",
    "visa_mentor",
    "payment_help",
  ]),
  helpDirection: z.enum(["seeking", "offering"]).optional().default("seeking"),
  displayName: z.string().max(48).optional(),
  titleZh: z.string().max(100).optional(),
  noteZh: z.string().min(6).max(260),
  contactWechat: z.string().max(80).optional().default(""),
  checkin: z.string().optional(),
  checkout: z.string().optional(),
  gender: z.enum(["M", "F", "U"]).optional().default("U"),
  needSplitFolio: z.boolean().optional().default(false),
  habitZh: z.string().max(64).optional(),
  routeHintZh: z.string().max(40).optional(),
  compensationNoteZh: z.string().max(100).optional(),
  schoolScope: z.enum(["all", "same_school"]).optional().default("all"),
  riskAck: z.boolean().optional().default(false),
  trackId: z.enum(["llm", "cv", "robotics", "safety", "datamining"]).optional(),
  paperTitle: z.string().max(160).optional(),
  paperId: z.string().max(80).optional(),
  openreviewUrl: z.string().max(300).optional(),
  attendingConfirmed: z.boolean().optional().default(false),
  squadTags: z.array(z.string()).max(6).optional(),
  maxMembers: z
    .number()
    .int()
    .refine((n) => n === 0 || (n >= 2 && n <= 100), {
      message: "人数上限须为 0（不限人数）或 2–100 之间的整数",
    })
    .optional(),
  maleQuota: z.number().int().min(0).max(100).optional(),
  femaleQuota: z.number().int().min(0).max(100).optional(),
  anyQuota: z.number().int().min(0).max(100).optional(),
  joinMode: z.enum(["approval_required", "instant_if_eligible"]).optional(),
  authorPerks: z.array(z.string()).max(16).optional(),
  wantedPerks: z.array(z.string()).max(16).optional(),
  socialVibe: z.enum(["extrovert", "introvert", "ambivert"]).optional(),
  departCityCode: z.string().max(16).optional(),
  announcement: z.string().max(280).optional(),
});

const requestBodySchema = z.object({
  message: z.string().optional(),
  requesterName: z.string().optional(),
  requesterContact: z.string().optional(),
  requesterGender: z.enum(["M", "F", "U"]).optional(),
});

const respondBodySchema = z.object({
  action: z.enum(["accept", "decline"]),
});

const reportBodySchema = z.object({
  reason: z.string().optional(),
});

export const matesRoutes = new Hono()
  .get("/", zValidator("query", listQuerySchema), async (c) => {
    const query = c.req.valid("query");
    const res = await listMates(c.req.raw, query.conferenceId, {
      departCityCode: query.departCityCode,
      checkin: query.checkin,
      checkout: query.checkout,
      trackId: query.trackId,
    });
    return c.json(res);
  })
  .post(
    "/",
    createRateLimit({ scope: "mate-publish", maxRequests: 10, windowMs: 15 * 60 * 1000 }),
    zValidator("json", createPostBodySchema),
    async (c) => {
      const body = c.req.valid("json");
      const res = await createMatePost(c.req.raw, body);
      return c.json(res);
    }
  )
  .delete("/", zValidator("query", deleteQuerySchema), async (c) => {
    const { id } = c.req.valid("query");
    const res = await closeMatePost(c.req.raw, id);
    return c.json(res);
  })
  .get("/requests", async (c) => {
    const res = await listMateRequests(c.req.raw);
    return c.json(res);
  })
  .patch("/requests/:id", zValidator("json", respondBodySchema), async (c) => {
    const { id } = c.req.param();
    const { action } = c.req.valid("json");
    const res = await respondToMateRequest(c.req.raw, id, action);
    return c.json(res);
  })
  .post(
    "/:id/request",
    createRateLimit({ scope: "mate-request", maxRequests: 20, windowMs: 10 * 60 * 1000 }),
    zValidator("json", requestBodySchema),
    async (c) => {
      const { id } = c.req.param();
      const body = c.req.valid("json");
      const res = await createMateRequest(c.req.raw, id, body);
      return c.json(res);
    }
  )
  .post(
    "/:id/report",
    createRateLimit({ scope: "mate-report", maxRequests: 15, windowMs: 10 * 60 * 1000 }),
    zValidator("json", reportBodySchema),
    async (c) => {
      const { id } = c.req.param();
      const { reason } = c.req.valid("json");
      const res = await reportMatePost(c.req.raw, id, reason);
      return c.json(res);
    }
  );
