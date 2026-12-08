import { Hono } from "hono";
import { setCookie } from "hono/cookie";
import { zValidator } from "@hono/zod-validator";
import { z } from "zod";
import { EDU_COOKIE_NAME } from "../lib/session";
import { createRateLimit } from "../middleware/rate-limit";
import {
  eraseUserAccount,
  getAuthStatus,
  sendEduOtp,
  verifyEduOtp,
} from "../services/auth.service";

const sendCodeSchema = z.object({
  email: z.string().min(1),
});

const verifyCodeSchema = z.object({
  email: z.string().min(1),
  code: z.string().min(1),
});

export const authRoutes = new Hono()
  .get("/me", async (c) => {
    const status = await getAuthStatus(c.req.raw);
    return c.json(status);
  })
  .post(
    "/edu/send-code",
    createRateLimit({ scope: "edu-otp", maxRequests: 8, windowMs: 10 * 60 * 1000 }),
    zValidator("json", sendCodeSchema),
    async (c) => {
      const { email } = c.req.valid("json");
      const res = await sendEduOtp(email);
      return c.json(res);
    }
  )
  .post(
    "/edu/verify-code",
    createRateLimit({ scope: "edu-verify", maxRequests: 15, windowMs: 10 * 60 * 1000 }),
    zValidator("json", verifyCodeSchema),
    async (c) => {
      const { email, code } = c.req.valid("json");
      const result = await verifyEduOtp(c.req.raw, email, code);
      setCookie(c, EDU_COOKIE_NAME, result.token, {
        httpOnly: true,
        sameSite: "Lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: 30 * 24 * 60 * 60,
      });
      return c.json({ ok: true as const, data: result.data });
    }
  )
  .post("/logout", async (c) => {
    setCookie(c, EDU_COOKIE_NAME, "", {
      httpOnly: true,
      sameSite: "Lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 0,
    });
    return c.json({ ok: true as const });
  })
  .delete("/account", async (c) => {
    const res = await eraseUserAccount(c.req.raw);
    setCookie(c, EDU_COOKIE_NAME, "", {
      httpOnly: true,
      sameSite: "Lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 0,
    });
    return c.json(res);
  });
