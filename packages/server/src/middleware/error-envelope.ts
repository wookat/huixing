import type { Context } from "hono";
import type { ContentfulStatusCode } from "hono/utils/http-status";

export interface ErrorEnvelopeBody {
  ok: false;
  error: {
    code: string;
    message: string;
    consequence?: string;
    field?: string;
  };
}

export class AppError extends Error {
  readonly status: ContentfulStatusCode;
  readonly code: string;
  readonly consequence?: string;
  readonly field?: string;

  constructor(opts: {
    status: ContentfulStatusCode;
    code: string;
    message: string;
    consequence?: string;
    field?: string;
  }) {
    super(opts.message);
    this.status = opts.status;
    this.code = opts.code;
    this.consequence = opts.consequence;
    this.field = opts.field;
  }
}

export function formatErrorResponse(c: Context, err: unknown) {
  if (err instanceof AppError) {
    const body: ErrorEnvelopeBody = {
      ok: false,
      error: {
        code: err.code,
        message: err.message,
        ...(err.consequence ? { consequence: err.consequence } : {}),
        ...(err.field ? { field: err.field } : {}),
      },
    };
    return c.json(body, err.status);
  }

  console.error("[huixing-server] unhandled error:", err instanceof Error ? err.message : err);
  const body: ErrorEnvelopeBody = {
    ok: false,
    error: {
      code: "INTERNAL_SERVER_ERROR",
      message: "服务暂时繁忙，请稍后重试",
      consequence: "您的本地行程草稿已妥善保留，不会丢失。",
    },
  };
  return c.json(body, 500);
}
