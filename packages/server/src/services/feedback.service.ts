import crypto from "node:crypto";
import { ensureDbReady, eq, userFeedback } from "@anchorpass/db";
import { sha256Hex } from "../lib/crypto";
import { readEduSessionCookie } from "../lib/session";
import { sendUserFeedbackAlertEmail } from "../lib/zmail";

export type FeedbackCategory = "feature" | "school_form" | "visa_conf" | "bug" | "other";

export const FEEDBACK_CATEGORY_LABELS: Record<FeedbackCategory, string> = {
  feature: "功能建议",
  school_form: "高校表格补充",
  visa_conf: "会议与签证勘误",
  bug: "Bug 反馈",
  other: "其他建议",
};

export const DEVELOPER_CONTACT_INFO = {
  wechat: "heruozai",
  wechatNoteZh: "添加请备注「会行建议」",
  email: "wookat@qq.com",
  githubRepoUrl: "https://github.com/wookat/huixing",
  githubIssuesUrl: "https://github.com/wookat/huixing/issues",
  devStageNoteZh: "会行目前处于持续快速迭代开发期，欢迎直接提交建议，或通过微信/邮箱直连开发者交流。",
} as const;

export interface SubmitFeedbackInput {
  category: FeedbackCategory;
  content: string;
  contactReply?: string;
  pagePath?: string;
  conferenceId?: string;
  schoolId?: string;
}

export interface SubmitFeedbackResult {
  ok: true;
  id: string;
  savedToDb: boolean;
  emailNotified: boolean;
  messageZh: string;
}

export async function submitUserFeedback(
  req: Request,
  input: SubmitFeedbackInput
): Promise<SubmitFeedbackResult> {
  const id = `fb_${crypto.randomBytes(6).toString("hex")}`;
  const createdAtIso = new Date().toISOString();
  const categoryLabelZh = FEEDBACK_CATEGORY_LABELS[input.category] ?? "其他建议";

  const ip =
    req.headers.get("cf-connecting-ip") ||
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "local";
  const ua = req.headers.get("user-agent") || "unknown";
  const submitterHash = sha256Hex(`${ip}:${ua.slice(0, 64)}`, "feedback");

  const session = readEduSessionCookie(req);
  const contentClean = input.content.trim().slice(0, 1200);
  const contactClean = input.contactReply?.trim().slice(0, 120) || null;
  const pagePathClean = input.pagePath?.trim().slice(0, 240) || null;
  const conferenceIdClean = input.conferenceId?.trim().slice(0, 48) || null;
  const schoolIdClean = input.schoolId?.trim().slice(0, 64) || null;

  let savedToDb = false;
  const db = await ensureDbReady().catch(() => null);
  if (db) {
    try {
      await db.insert(userFeedback).values({
        id,
        category: input.category,
        content: contentClean,
        contactReply: contactClean,
        pagePath: pagePathClean,
        conferenceId: conferenceIdClean,
        schoolId: schoolIdClean,
        userId: session?.userId ?? null,
        submitterHash,
        emailNotified: false,
        status: "open",
      });
      savedToDb = true;
    } catch (err) {
      console.error("[feedback] DB insert failed:", err instanceof Error ? err.message : err);
    }
  }

  let emailNotified = false;
  const notifyTo = (process.env.FEEDBACK_NOTIFY_EMAIL || DEVELOPER_CONTACT_INFO.email).trim();
  if (notifyTo && !process.env.VITEST) {
    try {
      const schoolLabelZh = session?.schoolShortZh
        ? `${session.schoolShortZh}（已校邮登录）`
        : schoolIdClean || "未登录访客";
      const mailRes = await sendUserFeedbackAlertEmail({
        to: notifyTo,
        feedbackId: id,
        categoryLabelZh,
        content: contentClean,
        contactReply: contactClean,
        pagePath: pagePathClean,
        conferenceId: conferenceIdClean,
        schoolLabelZh,
        createdAtIso,
      });
      emailNotified = mailRes.ok;
      if (mailRes.ok && db && savedToDb) {
        await db
          .update(userFeedback)
          .set({ emailNotified: true })
          .where(eq(userFeedback.id, id))
          .catch(() => null);
      } else if (!mailRes.ok && mailRes.configured) {
        console.warn("[feedback] ZMail alert failed:", mailRes.error);
      }
    } catch (err) {
      console.warn("[feedback] ZMail alert threw:", err instanceof Error ? err.message : err);
    }
  }

  return {
    ok: true,
    id,
    savedToDb,
    emailNotified,
    messageZh: emailNotified
      ? "感谢反馈！已保存记录并第一时间邮件提醒开发者。"
      : "感谢反馈！你的建议已成功收录，我们会尽快查看并迭代改进。",
  };
}
