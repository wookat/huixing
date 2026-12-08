import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { z } from "zod";
import { getSurveyStats, submitSurveySample } from "../services/survey.service";

const querySchema = z.object({
  conferenceId: z.string().optional().default("aaai-2027"),
});

const submitSchema = z.object({
  conferenceId: z.string().optional(),
  originProvince: z.string().optional(),
  fundingMode: z.string().optional(),
  flightRtCny: z.number().optional(),
  hotelNightlyUsd: z.number().optional(),
  visaDays: z.number().optional(),
});

export const surveyRoutes = new Hono()
  .get("/", zValidator("query", querySchema), async (c) => {
    const { conferenceId } = c.req.valid("query");
    const stats = await getSurveyStats(conferenceId);
    return c.json({ ok: true as const, stats });
  })
  .post("/", zValidator("json", submitSchema), async (c) => {
    const body = c.req.valid("json");
    const res = await submitSurveySample(c.req.raw, body);
    return c.json(res);
  });
