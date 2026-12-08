import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { z } from "zod";
import { getLiveQuotes } from "../services/quotes.service";

const querySchema = z.object({
  conferenceId: z.string().optional().default("aaai-2027"),
  departCityCode: z.string().optional().default("CN-BJ"),
});

export const quotesRoutes = new Hono().get("/", zValidator("query", querySchema), async (c) => {
  const { conferenceId, departCityCode } = c.req.valid("query");
  const quotes = await getLiveQuotes({ conferenceId, departCityCode });
  return c.json({ ok: true as const, quotes });
});
