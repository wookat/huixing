import { Hono } from "hono";
import { getLiveVisaStatus } from "../services/visa-live.service";

export const visaLiveRoutes = new Hono().get("/", async (c) => {
  const countryCode = c.req.query("countryCode") || "CA";
  const visa = await getLiveVisaStatus(countryCode);
  return c.json({ ok: true as const, visa });
});
