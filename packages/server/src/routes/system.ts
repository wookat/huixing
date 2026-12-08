import { Hono } from "hono";
import { getSystemStatus, runLiveCatalogSync } from "../services/catalog-sync.service";

let lastSyncTriggerMs = 0;

export const systemRoutes = new Hono()
  .get("/status", async (c) => {
    const status = await getSystemStatus();
    return c.json({ ok: true as const, status });
  })
  .post("/sync", async (c) => {
    const expectedToken = process.env.ADMIN_SYNC_TOKEN?.trim();
    const authHeader = c.req.header("authorization") || "";
    const provided = authHeader.replace(/^Bearer\s+/i, "").trim();

    if (expectedToken && provided !== expectedToken) {
      return c.json(
        { ok: false as const, error: { code: "UNAUTHORIZED", message: "同步令牌无效" } },
        401
      );
    }

    // Without ADMIN_SYNC_TOKEN configured, throttle public sync trigger to once per 30 minutes
    const now = Date.now();
    if (!expectedToken && now - lastSyncTriggerMs < 30 * 60 * 1000) {
      return c.json({
        ok: true as const,
        throttled: true,
        summaryZh: "近 30 分钟内已执行过上游目录巡检，无需重复触发。",
      });
    }
    lastSyncTriggerMs = now;
    const result = await runLiveCatalogSync();
    return c.json(result);
  });
