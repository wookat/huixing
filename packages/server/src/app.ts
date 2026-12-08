import { Hono } from "hono";
import { formatErrorResponse } from "./middleware/error-envelope";
import { authRoutes } from "./routes/auth";
import { conferencesRoutes } from "./routes/conferences";
import { destinationIntelRoutes } from "./routes/destination-intel";
import { feedbackRoutes } from "./routes/feedback";
import { fxRoutes } from "./routes/fx";
import { healthRoutes } from "./routes/health";
import { matesRoutes } from "./routes/mates";
import { policiesRoutes } from "./routes/policies";
import { profileRoutes } from "./routes/profile";
import { quotesRoutes } from "./routes/quotes";
import { schoolFormsRoutes } from "./routes/school-forms";
import { shareRoutes } from "./routes/share";
import { squadsRoutes } from "./routes/squads";
import { surveyRoutes } from "./routes/survey";
import { systemRoutes } from "./routes/system";
import { tripRoutes } from "./routes/trip";
import { verifyRoutes } from "./routes/verify";
import { visaLiveRoutes } from "./routes/visa-live";
import { workflowsRoutes } from "./routes/workflows";

export function createApp() {
  const base = new Hono().basePath("/api");

  // Unified security & cache control headers on all API responses
  base.use("*", async (c, next) => {
    await next();
    c.header("X-Content-Type-Options", "nosniff");
    c.header("Cache-Control", "no-store");
  });

  // Global error envelope handler
  base.onError((err, c) => formatErrorResponse(c, err));

  base.notFound((c) =>
    c.json(
      {
        ok: false as const,
        error: {
          code: "NOT_FOUND",
          message: "请求的接口不存在",
        },
      },
      404
    )
  );

  // Chained route registration enables full end-to-end Hono RPC `hc<AppType>` type inference
  const routes = base
    .route("/health", healthRoutes)
    .route("/fx", fxRoutes)
    .route("/live-quotes", quotesRoutes)
    .route("/destination-intel", destinationIntelRoutes)
    .route("/visa-live", visaLiveRoutes)
    .route("/trip", tripRoutes)
    .route("/workflows", workflowsRoutes)
    .route("/auth", authRoutes)
    .route("/profile", profileRoutes)
    .route("/mates", matesRoutes)
    .route("/squads", squadsRoutes)
    .route("/share", shareRoutes)
    .route("/survey", surveyRoutes)
    .route("/policies", policiesRoutes)
    .route("/school-forms", schoolFormsRoutes)
    .route("/verify", verifyRoutes)
    .route("/conferences", conferencesRoutes)
    .route("/feedback", feedbackRoutes)
    .route("/system", systemRoutes);

  return routes;
}

export const app = createApp();
export type AppType = typeof app;
