import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { z } from "zod";
import { createRateLimit } from "../middleware/rate-limit";
import { DEVELOPER_CONTACT_INFO, submitUserFeedback } from "../services/feedback.service";

const submitFeedbackSchema = z.object({
  category: z.enum(["feature", "school_form", "visa_conf", "bug", "other"]).default("feature"),
  content: z
    .string()
    .trim()
    .min(5, "请至少输入 5 个字，方便我们准确理解你的建议")
    .max(1200, "反馈内容请控制在 1200 字以内"),
  contactReply: z.string().trim().max(120).optional(),
  pagePath: z.string().trim().max(240).optional(),
  conferenceId: z.string().trim().max(48).optional(),
  schoolId: z.string().trim().max(64).optional(),
});

const feedbackRateLimit = createRateLimit({
  scope: "feedback-submit",
  maxRequests: 5,
  windowMs: 10 * 60 * 1000,
});

export const feedbackRoutes = new Hono()
  .get("/meta", (c) => {
    return c.json({
      ok: true as const,
      contact: DEVELOPER_CONTACT_INFO,
    });
  })
  .post("/", feedbackRateLimit, zValidator("json", submitFeedbackSchema), async (c) => {
    const body = c.req.valid("json");
    const result = await submitUserFeedback(c.req.raw, body);
    return c.json(result, 201);
  });
