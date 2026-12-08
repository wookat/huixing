import type { MiddlewareHandler } from "hono";

interface Bucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, Bucket>();

/**
 * Lightweight sliding-window rate limiter for write/auth endpoints.
 * Keeps memory bounded by purging stale keys opportunistically.
 */
export function createRateLimit(opts: {
  scope: string;
  maxRequests: number;
  windowMs: number;
}): MiddlewareHandler {
  return async (c, next) => {
    if (process.env.VITEST) {
      return next();
    }

    const now = Date.now();
    if (buckets.size > 4000) {
      for (const [k, v] of buckets) {
        if (v.resetAt <= now) buckets.delete(k);
      }
    }

    const ip =
      c.req.header("cf-connecting-ip") ||
      c.req.header("x-forwarded-for")?.split(",")[0]?.trim() ||
      "local";
    const key = `${opts.scope}:${ip}`;
    const existing = buckets.get(key);

    if (!existing || existing.resetAt <= now) {
      buckets.set(key, { count: 1, resetAt: now + opts.windowMs });
      return next();
    }

    if (existing.count >= opts.maxRequests) {
      const retrySec = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
      c.header("retry-after", String(retrySec));
      return c.json(
        {
          ok: false as const,
          error: {
            code: "RATE_LIMITED",
            message: `操作过于频繁，请 ${retrySec} 秒后再试。`,
            consequence: "您的页面内容已保留，稍后即可重新提交。",
          },
        },
        429
      );
    }

    existing.count += 1;
    return next();
  };
}
