import { Hono } from "hono";
import { getLiveFxSnapshot } from "../services/fx.service";

export const fxRoutes = new Hono().get("/", async (c) => {
  const fx = await getLiveFxSnapshot();
  return c.json({ ok: true as const, fx });
});
