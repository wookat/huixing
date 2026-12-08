import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { z } from "zod";
import { CCF_CATALOG, resolveConferencePlaybook } from "@anchorpass/playbooks";
import { getLiveConferenceOverridesMap } from "../services/catalog-sync.service";
import { computeConferencePlan } from "../services/plan.service";

const planBodySchema = z.record(z.string(), z.unknown());

export const conferencesRoutes = new Hono()
  .get("/", async (c) => {
    const q = String(c.req.query("q") || "").trim().toLowerCase();
    const limitRaw = Number(c.req.query("limit") || 50);
    const limit = Math.min(200, Math.max(1, Number.isFinite(limitRaw) ? Math.round(limitRaw) : 50));
    const overrides = await getLiveConferenceOverridesMap();

    const filtered = q
      ? CCF_CATALOG.filter(
          (item) =>
            item.id.toLowerCase().includes(q) ||
            item.shortName.toLowerCase().includes(q) ||
            item.cityZh.toLowerCase().includes(q) ||
            item.placeRaw.toLowerCase().includes(q)
        )
      : CCF_CATALOG;

    const items = filtered.slice(0, limit).map((item) => {
      const ov = overrides.get(item.id);
      if (!ov) return item;
      return {
        ...item,
        dateLabel: ov.dateRaw || item.dateLabel,
        placeRaw: ov.placeRaw || item.placeRaw,
        officialUrl: ov.officialUrl || item.officialUrl,
      };
    });

    return c.json({
      ok: true as const,
      total: filtered.length,
      liveOverridesApplied: overrides.size,
      items,
    });
  })
  .get("/:id", async (c) => {
    const { id } = c.req.param();
    const conf = resolveConferencePlaybook(id);
    const overrides = await getLiveConferenceOverridesMap();
    const ov = overrides.get(conf.id);

    const merged = ov
      ? {
          ...conf,
          officialUrl: ov.officialUrl || conf.officialUrl,
          liveOverrideDateRaw: ov.dateRaw,
          liveOverrideUpdatedAt: ov.updatedAt,
        }
      : conf;

    return c.json({
      ok: true as const,
      conference: merged,
    });
  })
  .post("/:id/plan", zValidator("json", planBodySchema), async (c) => {
    const { id } = c.req.param();
    const body = c.req.valid("json");
    const res = computeConferencePlan(id, body);
    return c.json(res);
  });
