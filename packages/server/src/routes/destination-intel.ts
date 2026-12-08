import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { z } from "zod";
import { computeCityRoute, getDestinationIntel } from "../services/destination-intel.service";

const routeBodySchema = z.object({
  points: z
    .array(
      z.object({
        lat: z.number().min(-90).max(90),
        lng: z.number().min(-180).max(180),
      })
    )
    .min(2)
    .max(16),
  mode: z.enum(["foot", "driving"]).default("foot"),
});

export const destinationIntelRoutes = new Hono()
  .get("/", async (c) => {
    const conferenceId = c.req.query("conferenceId") || "aaai-2027";
    const intel = await getDestinationIntel(conferenceId);
    return c.json({ ok: true as const, intel });
  })
  .post("/route", zValidator("json", routeBodySchema), async (c) => {
    const body = c.req.valid("json");
    const route = await computeCityRoute(body.points, body.mode);
    return c.json({ ok: true as const, route });
  });
