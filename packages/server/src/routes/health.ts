import { Hono } from "hono";
import { ensureDbReady, pingDb } from "@anchorpass/db";
import { getZmailConfig } from "../lib/zmail";

export const healthRoutes = new Hono().get("/", async (c) => {
  let dbReady = false;
  let dbError: string | undefined;

  if (process.env.DATABASE_URL) {
    try {
      await ensureDbReady();
      dbReady = await pingDb();
    } catch (err) {
      dbError = err instanceof Error ? err.message : "Database error";
    }
  }

  const mail = getZmailConfig();
  return c.json(
    {
      ok: true as const,
      app: "huixing",
      database: process.env.DATABASE_URL ? (dbReady ? "connected" : "error") : "unconfigured",
      ...(dbError ? { dbError } : {}),
      mailConfigured: mail.configured,
      authMode: "edu_otp_only" as const,
      timestamp: new Date().toISOString(),
    },
    process.env.DATABASE_URL && !dbReady ? 503 : 200
  );
});
