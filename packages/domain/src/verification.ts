import {
  findPolicyByEduDomain,
  isAllowedAcademicDomain,
  type ResearchTrackId,
} from "@anchorpass/playbooks";
import { PaperVerifyInputSchema, type PaperVerifyInput } from "./schemas";

export interface VerificationResult {
  ok: boolean;
  errorField?: "eduEmail" | "paperTitle";
  errorMessageZh?: string;
  consequenceZh?: string;
  schoolShortZh?: string;
  emailDomain?: string;
  trackId?: ResearchTrackId;
  trackLabelZh?: string;
  domainTags?: string[];
  confidence?: number;
  strongEvidenceSource?: "openreview_link" | "abstract_semantics";
}

export interface SpamCheckResult {
  flagged: boolean;
  matchedTerm?: string;
}

const BROKER_SPAM_PATTERNS: Array<{ label: string; regex: RegExp }> = [
  { label: "代办加急/包过", regex: /代办加急|免签包过|保签|签证代办|代办签证|签证中介|稳过通道/i },
  { label: "违规低价机票/里程代出", regex: /低价头等舱|内部渠道出票|里程代出|积分代订|两折机票/i },
  { label: "导流广告话术", regex: /加\s*(?:vx|微信|v信)\s*详聊|免费领资料|扫码进大群|全网最低价/i },
  { label: "商业套利/违规换汇", regex: /地下换汇|私下换汇|套现|代刷返点|黄牛代购/i },
];

const PAYMENT_ABUSE_PATTERNS: Array<{ label: string; regex: RegExp }> = [
  { label: "加价换汇/赚取汇率差", regex: /换汇|汇率差|赚差价|加点|高汇率|低汇率|折价出/i },
  { label: "商业代付抽成", regex: /手续费|服务费|抽成|返点|代刷业务|长期代付|专业代付/i },
  { label: "非会议账单代付", regex: /代购奢侈品|代付学费|代充|虚拟币|usdt|加密货币/i },
];

export function detectPaymentAbuseText(text: string): SpamCheckResult {
  const normalized = String(text || "");
  for (const rule of PAYMENT_ABUSE_PATTERNS) {
    if (rule.regex.test(normalized)) {
      return { flagged: true, matchedTerm: rule.label };
    }
  }
  return { flagged: false };
}

/**
 * Anti-broker / anti-scalper text guard per 05-SECURITY §2.
 * Rejects commercial ad / visa-broker / scalper phrasing before persisting to the community plaza.
 */
export function detectSpamOrBrokerText(text: string): SpamCheckResult {
  const normalized = String(text || "");
  for (const rule of BROKER_SPAM_PATTERNS) {
    if (rule.regex.test(normalized)) {
      return { flagged: true, matchedTerm: rule.label };
    }
  }
  return { flagged: false };
}

const TRACK_RULES: Array<{ id: ResearchTrackId; labelZh: string; keywords: string[] }> = [
  { id: "robotics", labelZh: "具身智能与机器人", keywords: ["robot", "embodied", "manipulation", "grasp", "vla", "sim2real", "mujoco", "navigation", "具身", "机器人"] },
  { id: "safety", labelZh: "AI 安全、对齐与智能体", keywords: ["safety", "alignment", "jailbreak", "attack", "adversarial", "privacy", "unlearning", "agent", "multi-agent", "安全", "对齐", "智能体"] },
  { id: "cv", labelZh: "计算机视觉与多模态", keywords: ["vision", "image", "video", "diffusion", "gaussian", "nerf", "segmentation", "detection", "vlm", "multimodal", "视觉", "图像", "多模态"] },
  { id: "datamining", labelZh: "图学习与数据挖掘", keywords: ["graph", "gnn", "time series", "recommender", "recommendation", "anomaly", "forecasting", "图神经", "推荐", "时序"] },
  { id: "llm", labelZh: "大模型与推理", keywords: ["llm", "language model", "reasoning", "rag", "chain-of-thought", "rlhf", "transformer", "calibration", "anchor", "大模型", "推理", "语言模型"] },
];

export function verifyResearcherAcademicInput(raw: PaperVerifyInput): VerificationResult {
  const parsed = PaperVerifyInputSchema.safeParse(raw);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    return {
      ok: false,
      errorField: first?.path[0] === "eduEmail" ? "eduEmail" : "paperTitle",
      errorMessageZh: first?.message ?? "请检查输入格式",
      consequenceZh: "草稿已为您保留，修正该项后可直接再次核验。",
    };
  }

  const email = parsed.data.eduEmail.trim().toLowerCase();
  const domain = email.split("@")[1] ?? "";
  const isAcademicDomain = isAllowedAcademicDomain(domain);

  if (!isAcademicDomain) {
    return {
      ok: false,
      errorField: "eduEmail",
      errorMessageZh: "请使用高校 .edu / .edu.cn / .edu.hk 或科研院所官方邮箱进行认证。",
      consequenceZh: "您的草稿已自动保存在本地；目前支持国内外 512+ 高校与科研机构官方域名。",
    };
  }

  const spam = detectSpamOrBrokerText(`${parsed.data.paperTitle} ${parsed.data.abstractOrRef}`);
  if (spam.flagged) {
    return {
      ok: false,
      errorField: "paperTitle",
      errorMessageZh: `内容触发社区反中介风控规则（命中：${spam.matchedTerm}），无法发布。`,
      consequenceZh: "您的草稿已保留；请移除商业推广或代办话术，仅保留真实论文与参会说明。",
    };
  }

  const matchedPolicy = findPolicyByEduDomain(domain);
  const schoolShortZh = matchedPolicy ? matchedPolicy.shortNameZh : domain;

  const text = `${parsed.data.paperTitle} ${parsed.data.abstractOrRef}`.toLowerCase();
  let best = TRACK_RULES[TRACK_RULES.length - 1]!;
  let bestHits: string[] = [];

  for (const rule of TRACK_RULES) {
    const hits = rule.keywords.filter((kw) => text.includes(kw));
    if (hits.length > bestHits.length) {
      bestHits = hits;
      best = rule;
    }
  }

  const hasOpenReview = Boolean(
    parsed.data.openreviewUrl &&
      /openreview\.net|arxiv\.org/i.test(parsed.data.openreviewUrl)
  );

  return {
    ok: true,
    schoolShortZh,
    emailDomain: domain,
    trackId: best.id,
    trackLabelZh: best.labelZh,
    domainTags:
      bestHits.length > 0
        ? bestHits.slice(0, 3).map((t) => t.toUpperCase())
        : ["AI RESEARCH", parsed.data.conferenceId.toUpperCase()],
    confidence: hasOpenReview ? 0.96 : bestHits.length >= 2 ? 0.91 : 0.79,
    strongEvidenceSource: hasOpenReview ? "openreview_link" : "abstract_semantics",
  };
}
