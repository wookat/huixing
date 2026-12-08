import { hc } from "hono/client";
import type { AppType } from "@anchorpass/server/types";

/**
 * End-to-end type-safe Hono RPC client targeting `@anchorpass/server`.
 * All API request params, JSON bodies, and responses share compile-time types.
 */
export const rpcClient = hc<AppType>("/", {
  init: {
    credentials: "include",
  },
});

export const api = rpcClient.api;
