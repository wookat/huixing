import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { z } from "zod";
import { createRateLimit } from "../middleware/rate-limit";
import {
  getMatchProfile,
  sendRadarVerifyCode,
  unsubscribeRadarByToken,
  upsertMatchProfile,
  verifyRadarCode,
} from "../services/profile.service";

const updateProfileSchema = z.object({
  gender: z.enum(["M", "F", "U"]).optional(),
  socialVibe: z.enum(["extrovert", "introvert", "ambivert"]).optional(),
  tracks: z.array(z.string()).optional(),
  perks: z.array(z.string()).optional(),
  customPerks: z.array(z.string()).optional(),
  languages: z.array(z.string()).optional(),
  bioZh: z.string().optional(),
  wechatPlain: z.string().optional(),
  radarEnabled: z.boolean().optional(),
  radarConferenceIds: z.array(z.string()).optional(),
  radarWantedTypes: z.array(z.string()).optional(),
  radarWantedPerks: z.array(z.string()).optional(),
  notifyEmail: z.string().optional(),
});

const radarSendCodeSchema = z.object({
  email: z.string().min(3),
});

const radarVerifyCodeSchema = z.object({
  email: z.string().min(3),
  code: z.string().min(4),
});

export const profileRoutes = new Hono()
  .get("/match", async (c) => {
    const res = await getMatchProfile(c.req.raw);
    return c.json(res);
  })
  .put("/match", zValidator("json", updateProfileSchema), async (c) => {
    const body = c.req.valid("json");
    const res = await upsertMatchProfile(c.req.raw, body);
    return c.json(res);
  })
  .post(
    "/radar/send-code",
    createRateLimit({ scope: "radar-otp-send", maxRequests: 5, windowMs: 10 * 60 * 1000 }),
    zValidator("json", radarSendCodeSchema),
    async (c) => {
      const { email } = c.req.valid("json");
      const res = await sendRadarVerifyCode(c.req.raw, email);
      return c.json(res);
    }
  )
  .post(
    "/radar/verify-code",
    createRateLimit({ scope: "radar-otp-verify", maxRequests: 10, windowMs: 10 * 60 * 1000 }),
    zValidator("json", radarVerifyCodeSchema),
    async (c) => {
      const { email, code } = c.req.valid("json");
      const res = await verifyRadarCode(c.req.raw, email, code);
      return c.json(res);
    }
  )
  .get("/radar/unsubscribe", async (c) => {
    const token = String(c.req.query("token") || "").trim();
    const res = await unsubscribeRadarByToken(token);
    if (!res.ok) {
      return c.html(
        `<!doctype html><html lang="zh-CN"><meta charset="utf-8"><body style="font-family:sans-serif;padding:40px;text-align:center;color:#111827;"><h2>退订链接无效或已过期</h2><p>请登录 <a href="https://huixing.zalize.com">会行 · HuiXing</a> 在个人优势名片中手动关闭匹配雷达。</p></body></html>`,
        400
      );
    }
    return c.html(
      `<!doctype html><html lang="zh-CN"><meta charset="utf-8"><body style="font-family:sans-serif;padding:40px;text-align:center;color:#111827;"><h2>已成功退订会行匹配雷达提醒</h2><p>我们不会再向该邮箱发送新搭子提醒。您随时可以回到 <a href="https://huixing.zalize.com">会行 · HuiXing</a> 重新开启。</p></body></html>`,
      200
    );
  });
