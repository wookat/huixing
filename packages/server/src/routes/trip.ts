import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { z } from "zod";
import { getUserTripSnapshot, saveUserTripSnapshot } from "../services/trip.service";

const snapshotSchema = z.record(z.string(), z.unknown());

export const tripRoutes = new Hono()
  .get("/", async (c) => {
    const res = await getUserTripSnapshot(c.req.raw);
    return c.json(res);
  })
  .put("/", zValidator("json", snapshotSchema), async (c) => {
    const body = c.req.valid("json");
    const res = await saveUserTripSnapshot(c.req.raw, body);
    return c.json(res);
  });
