import { evaluateDirectionalLegs, evaluateRoutes, inferContext, UserIntentSchema } from "@anchorpass/domain";
import { AppError } from "../middleware/error-envelope";

export function computeConferencePlan(conferenceId: string, body: Record<string, unknown>) {
  const parsed = UserIntentSchema.safeParse({ ...body, conferenceId });
  if (!parsed.success) {
    throw new AppError({
      status: 400,
      code: "INVALID_INTENT",
      message: "行程规划参数格式不正确",
      consequence: "您的已有偏好设置未受影响，请检查城市或会议编号后重试。",
    });
  }

  const ctx = inferContext(parsed.data);
  const plan = evaluateRoutes(ctx, parsed.data.hkFeederVariant);
  const directionalLegs = evaluateDirectionalLegs(ctx);

  return {
    ok: true as const,
    data: {
      conferenceId: ctx.conference.id,
      policy: {
        id: ctx.policy.id,
        universityNameZh: ctx.policy.universityNameZh,
        countryCap: ctx.countryCap,
      },
      stageLens: ctx.stageLens,
      stageLabelZh: ctx.stageLabelZh,
      blockedTransitCountries: ctx.blockedTransitCountries,
      plan,
      directionalLegs,
    },
  };
}
