import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { z } from "zod";
import { createShareCard, readShareCard, revokeShareCard } from "../services/share.service";

const shareCreateSchema = z.object({
  conferenceId: z.string().optional(),
  conferenceShortName: z.string().optional(),
  cityZh: z.string().optional(),
  venueName: z.string().optional(),
  checkin: z.string().optional(),
  checkout: z.string().optional(),
  travelerName: z.string().optional(),
  schoolShortZh: z.string().optional(),
  departCityZh: z.string().optional(),
  returnCityZh: z.string().optional(),
  routeTitleZh: z.string().optional(),
  hotelName: z.string().optional(),
  hotelAddress: z.string().optional(),
  hotelPhone: z.string().optional(),
  walkMinutes: z.number().optional(),
  emergencyPolice: z.string().optional(),
  consulateName: z.string().optional(),
  consulatePhone: z.string().optional(),
  mfaHotline: z.string().optional(),
});

const shareDeleteQuery = z.object({
  token: z.string().min(1),
});

export const shareRoutes = new Hono()
  .post("/", zValidator("json", shareCreateSchema), async (c) => {
    const body = c.req.valid("json");
    const res = await createShareCard(c.req.raw, body);
    return c.json(res);
  })
  .delete("/", zValidator("query", shareDeleteQuery), async (c) => {
    const { token } = c.req.valid("query");
    const res = await revokeShareCard(token);
    return c.json(res);
  })
  .get("/:token", async (c) => {
    const { token } = c.req.param();
    const res = await readShareCard(token);
    return c.json(res);
  });
