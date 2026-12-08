import { Hono } from "hono";
import { discoverOfficialSchoolForms } from "../services/school-forms.service";

export const schoolFormsRoutes = new Hono().get("/", async (c) => {
  const schoolId = (c.req.query("schoolId") || "").trim();
  const campusId = (c.req.query("campusId") || "").trim() || undefined;
  const forceLive = c.req.query("refresh") === "1";

  if (!schoolId) {
    return c.json(
      {
        ok: false as const,
        error: { code: "INVALID_SCHOOL", message: "请提供有效的 schoolId" },
      },
      400
    );
  }

  const payload = await discoverOfficialSchoolForms({ schoolId, campusId, forceLive });
  return c.json({ ok: true as const, ...payload });
});
