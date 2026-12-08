export interface SendZmailInput {
  to: string;
  subject: string;
  html: string;
  text: string;
  lane?: "high" | "bulk";
  kind?: string;
  idempotencyKey?: string;
}

export interface SendZmailResult {
  ok: boolean;
  configured: boolean;
  messageId?: string;
  error?: string;
}

export function getZmailConfig() {
  const baseUrl = (process.env.ZMAIL_URL || process.env.ZMAIL_BASE_URL || "https://mail.zalize.com").replace(/\/+$/, "");
  const apiKey = (process.env.ZMAIL_API_KEY || "").trim();
  const from = (process.env.ZMAIL_FROM || "会行 · HuiXing <noreply@zalize.com>").trim();
  return { baseUrl, apiKey, from, configured: Boolean(apiKey) };
}

export async function sendViaZmail(input: SendZmailInput): Promise<SendZmailResult> {
  const cfg = getZmailConfig();
  if (!cfg.configured) {
    return { ok: false, configured: false, error: "ZMAIL_API_KEY not configured" };
  }

  const recipient = input.to.trim().toLowerCase();
  if (!recipient || !recipient.includes("@")) {
    return { ok: false, configured: true, error: "Invalid recipient email" };
  }

  const isAdminKey = cfg.apiKey.startsWith("zma_");
  const headers: Record<string, string> = {
    "content-type": "application/json",
    ...(isAdminKey
      ? { "x-zmail-internal": cfg.apiKey, "x-zmail-app": process.env.ZMAIL_APP || "anchorpass" }
      : { authorization: `Bearer ${cfg.apiKey}` }),
  };
  if (input.idempotencyKey) {
    headers["idempotency-key"] = input.idempotencyKey.slice(0, 120);
  }

  try {
    const res = await fetch(`${cfg.baseUrl}/emails`, {
      method: "POST",
      headers,
      signal: AbortSignal.timeout(12_000),
      body: JSON.stringify({
        from: cfg.from,
        to: [recipient],
        subject: input.subject.slice(0, 180),
        html: input.html,
        text: input.text,
        metadata: {
          lane: input.lane ?? "high",
          kind: input.kind ?? "transactional",
        },
      }),
    });

    const data = (await res.json().catch(() => ({}))) as {
      id?: string | number;
      message_id?: string;
      message?: string;
      error?: string;
    };

    if (!res.ok) {
      return {
        ok: false,
        configured: true,
        error: data.message || data.error || `Zmail HTTP ${res.status}`,
      };
    }

    return {
      ok: true,
      configured: true,
      messageId: data.id != null ? String(data.id) : data.message_id,
    };
  } catch (err) {
    return {
      ok: false,
      configured: true,
      error: err instanceof Error ? err.message : "Zmail network error",
    };
  }
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export async function sendEduOtpEmail(to: string, code: string, schoolLabel: string, idempotencyKey: string) {
  const safeSchool = escapeHtml(schoolLabel);
  const safeCode = escapeHtml(code);
  const subject = `[会行 · HuiXing] 你的高校邮箱验证码：${code}`;
  const text = [
    "你好，",
    "",
    `你正在绑定高校邮箱以解锁 会行 · HuiXing（${schoolLabel} 差旅参考与同向认证组队）：`,
    `验证码：${code}（10 分钟内有效，请勿转发给他人）`,
    "",
    "如非本人操作，请忽略此邮件。",
    "https://huixing.zalize.com",
  ].join("\n");

  const html = `<!doctype html>
<html lang="zh-CN">
<body style="margin:0;padding:32px 16px;background:#f5f7fa;font-family:-apple-system,BlinkMacSystemFont,'PingFang SC','Microsoft YaHei',sans-serif;color:#111827;">
  <div style="max-width:520px;margin:0 auto;background:#ffffff;border-radius:16px;padding:32px 28px;border:1px solid #e5eaf1;">
    <div style="font-size:13px;font-weight:700;color:#006ce4;margin-bottom:10px;">会行 · HuiXing</div>
    <h1 style="margin:0 0 12px;font-size:21px;line-height:1.3;color:#111827;">高校学术身份核验码</h1>
    <p style="margin:0 0 20px;font-size:14px;line-height:1.65;color:#4b5563;">
      您正在核验所属院校邮箱（自动匹配：<strong>${safeSchool}</strong>），请在页面输入下方 6 位一次性验证码，10 分钟内有效：
    </p>
    <div style="text-align:center;padding:18px 12px;border-radius:12px;background:#f5f7fa;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:30px;font-weight:700;letter-spacing:0.28em;color:#111827;">
      ${safeCode}
    </div>
    <p style="margin:20px 0 0;font-size:12px;line-height:1.6;color:#6b7280;">
      会行（HuiXing）仅保存不可逆邮箱哈希与院校简称，不收集身份证、护照号或敏感原图。如非本人操作，忽略本邮件即可。
    </p>
  </div>
</body>
</html>`;

  return sendViaZmail({ to, subject, html, text, lane: "high", kind: "edu_otp", idempotencyKey });
}

export async function sendMateRequestEmail(
  to: string,
  requesterLabel: string,
  conferenceShortName: string,
  message: string,
  idempotencyKey: string,
  conferenceId = "aaai-2027"
) {
  const matesUrl = `https://huixing.zalize.com/c/${encodeURIComponent(conferenceId)}/mates`;
  const subject = `[会行 · HuiXing] ${requesterLabel} 向你发起了 ${conferenceShortName} 同行意向`;
  const text = `${requesterLabel} 向你的 ${conferenceShortName} 组队卡片发送了同行意向：\n\n「${message}」\n\n请登录 ${matesUrl} 查看详情并决定是否同意进组。`;
  const html = `<!doctype html>
<html lang="zh-CN">
<body style="margin:0;padding:32px 16px;background:#f5f7fa;font-family:-apple-system,BlinkMacSystemFont,'PingFang SC','Microsoft YaHei',sans-serif;color:#111827;">
  <div style="max-width:520px;margin:0 auto;background:#ffffff;border-radius:16px;padding:32px 28px;border:1px solid #e5eaf1;">
    <div style="font-size:13px;font-weight:700;color:#006ce4;margin-bottom:10px;">会行 · HuiXing · ${escapeHtml(conferenceShortName)}</div>
    <h1 style="margin:0 0 12px;font-size:20px;color:#111827;">收到一条新的同行意向</h1>
    <p style="margin:0 0 14px;font-size:14px;color:#4b5563;"><strong>${escapeHtml(requesterLabel)}</strong> 给你的组队卡片留言：</p>
    <div style="padding:14px 16px;border-radius:10px;background:#f5f7fa;font-size:14px;line-height:1.6;color:#111827;">
      ${escapeHtml(message)}
    </div>
    <p style="margin:18px 0 0;font-size:13px;color:#6b7280;">
      请前往 <a href="${matesUrl}" style="color:#006ce4;">huixing.zalize.com</a> 确认对方高校与方向标签，同意后即可在站内搭子群实时沟通。
    </p>
  </div>
</body>
</html>`;

  return sendViaZmail({ to, subject, html, text, lane: "high", kind: "mate_request", idempotencyKey });
}

export async function sendMateAcceptedEmail(
  to: string,
  ownerLabel: string,
  conferenceShortName: string,
  idempotencyKey: string,
  conferenceId = "aaai-2027"
) {
  const matesUrl = `https://huixing.zalize.com/c/${encodeURIComponent(conferenceId)}/mates`;
  const subject = `[会行 · HuiXing] ${ownerLabel} 已同意你的 ${conferenceShortName} 拼房/同行意向`;
  const text = `${ownerLabel} 已通过你的 ${conferenceShortName} 同行申请。请登录 ${matesUrl} 进入站内小队群聊或查看意向收件箱。`;
  const html = `<!doctype html>
<html lang="zh-CN">
<body style="margin:0;padding:32px 16px;background:#f5f7fa;font-family:-apple-system,BlinkMacSystemFont,'PingFang SC','Microsoft YaHei',sans-serif;color:#111827;">
  <div style="max-width:520px;margin:0 auto;background:#ffffff;border-radius:16px;padding:32px 28px;border:1px solid #e5eaf1;">
    <div style="font-size:13px;font-weight:700;color:#059669;margin-bottom:10px;">会行 · HuiXing · ${escapeHtml(conferenceShortName)}</div>
    <h1 style="margin:0 0 12px;font-size:20px;color:#111827;">入组申请已通过，可前往小队群聊</h1>
    <p style="margin:0 0 16px;font-size:14px;line-height:1.65;color:#4b5563;">
      <strong>${escapeHtml(ownerLabel)}</strong> 已同意你的同行或拼房申请。为保护隐私，联系方式不通过邮件正文发送，请前往站内小队群聊沟通行程、酒店水单与会场计划。
    </p>
    <p style="margin:0;font-size:13px;color:#6b7280;">
      <a href="${matesUrl}" style="color:#006ce4;">前往 huixing.zalize.com 打开小队群聊 →</a>
    </p>
  </div>
</body>
</html>`;

  return sendViaZmail({ to, subject, html, text, lane: "high", kind: "mate_accepted", idempotencyKey });
}

export async function sendRadarVerifyEmail(to: string, code: string, idempotencyKey: string) {
  const safeCode = escapeHtml(code);
  const subject = `[会行 · HuiXing] 匹配雷达提醒邮箱验证码：${code}`;
  const text = `您正在为会行（HuiXing）搭子匹配雷达验证接收邮箱，6 位验证码为：${code}（10 分钟内有效）。如非本人操作请忽略。`;
  const html = `<!doctype html>
<html lang="zh-CN">
<body style="margin:0;padding:32px 16px;background:#f5f7fa;font-family:-apple-system,BlinkMacSystemFont,'PingFang SC','Microsoft YaHei',sans-serif;color:#111827;">
  <div style="max-width:520px;margin:0 auto;background:#ffffff;border-radius:16px;padding:32px 28px;border:1px solid #e5eaf1;">
    <div style="font-size:13px;font-weight:700;color:#006ce4;margin-bottom:10px;">会行 · HuiXing · 匹配雷达</div>
    <h1 style="margin:0 0 12px;font-size:20px;color:#111827;">验证你的雷达提醒邮箱</h1>
    <p style="margin:0 0 18px;font-size:14px;line-height:1.65;color:#4b5563;">
      验证通过后，当同会议出现与你行程和优势契合的新搭子组时，系统将向此邮箱发送轻量提醒（每日最多 3 封，支持随时一键退订）。验证码 10 分钟内有效：
    </p>
    <div style="text-align:center;padding:18px 12px;border-radius:12px;background:#f5f7fa;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:30px;font-weight:700;letter-spacing:0.28em;color:#111827;">
      ${safeCode}
    </div>
  </div>
</body>
</html>`;

  return sendViaZmail({ to, subject, html, text, lane: "high", kind: "radar_otp", idempotencyKey });
}

export async function sendMatchRadarAlertEmail(params: {
  to: string;
  conferenceId: string;
  conferenceShortName: string;
  squadTitleZh: string;
  slotSummaryZh: string;
  matchReasonsZh: string[];
  unsubscribeUrl: string;
  idempotencyKey: string;
}) {
  const matesUrl = `https://huixing.zalize.com/c/${encodeURIComponent(params.conferenceId)}/mates`;
  const reasonsLine = params.matchReasonsZh.slice(0, 3).join(" · ");
  const subject = `[会行 · HuiXing] ${params.conferenceShortName} 新发布一个与你契合的搭子组`;
  const text = `${params.conferenceShortName} 出现新的契合搭子组：「${params.squadTitleZh}」（${params.slotSummaryZh}）。\n契合原因：${reasonsLine}\n\n查看详情与入组：${matesUrl}\n如不再需要提醒，一键退订：${params.unsubscribeUrl}`;
  const html = `<!doctype html>
<html lang="zh-CN">
<body style="margin:0;padding:32px 16px;background:#f5f7fa;font-family:-apple-system,BlinkMacSystemFont,'PingFang SC','Microsoft YaHei',sans-serif;color:#111827;">
  <div style="max-width:520px;margin:0 auto;background:#ffffff;border-radius:16px;padding:32px 28px;border:1px solid #e5eaf1;">
    <div style="font-size:13px;font-weight:700;color:#006ce4;margin-bottom:10px;">会行 · HuiXing · ${escapeHtml(params.conferenceShortName)} 匹配雷达</div>
    <h1 style="margin:0 0 10px;font-size:19px;color:#111827;">${escapeHtml(params.squadTitleZh)}</h1>
    <p style="margin:0 0 12px;font-size:13px;color:#059669;font-weight:600;">${escapeHtml(params.slotSummaryZh)}</p>
    <div style="padding:12px 14px;border-radius:10px;background:#f5f7fa;font-size:13.5px;line-height:1.6;color:#111827;">
      <strong>为你推荐原因：</strong>${escapeHtml(reasonsLine)}
    </div>
    <p style="margin:18px 0 0;font-size:13px;">
      <a href="${matesUrl}" style="display:inline-block;padding:10px 18px;border-radius:10px;background:#006ce4;color:#ffffff;text-decoration:none;font-weight:600;">前往小队广场查看 →</a>
    </p>
    <p style="margin:20px 0 0;font-size:12px;color:#9ca3af;">
      本提醒仅发往您已验证的邮箱，每日上限 3 封。<a href="${escapeHtml(params.unsubscribeUrl)}" style="color:#6b7280;">点此一键退订匹配雷达</a>
    </p>
  </div>
</body>
</html>`;

  return sendViaZmail({
    to: params.to,
    subject,
    html,
    text,
    lane: "bulk",
    kind: "match_radar",
    idempotencyKey: params.idempotencyKey,
  });
}

export async function sendUserFeedbackAlertEmail(params: {
  to: string;
  feedbackId: string;
  categoryLabelZh: string;
  content: string;
  contactReply?: string | null;
  pagePath?: string | null;
  conferenceId?: string | null;
  schoolLabelZh?: string | null;
  createdAtIso: string;
}) {
  const safeCategory = escapeHtml(params.categoryLabelZh);
  const safeContent = escapeHtml(params.content).replace(/\n/g, "<br/>");
  const safeContact = escapeHtml(params.contactReply || "未留联系方式（匿名建议）");
  const safePage = escapeHtml(params.pagePath || "/");
  const safeConf = escapeHtml(params.conferenceId || "未指定");
  const safeSchool = escapeHtml(params.schoolLabelZh || "未选择/未登录");

  const subject = `[会行 · 用户建议] [${params.categoryLabelZh}] ${params.content.replace(/\s+/g, " ").slice(0, 36)}`;
  const text = [
    `会行 · HuiXing 收到一条新的用户建议反馈`,
    `----------------------------------------`,
    `反馈编号：${params.feedbackId}`,
    `反馈类型：${params.categoryLabelZh}`,
    `提交时间：${params.createdAtIso}`,
    `来源页面：${params.pagePath || "/"}`,
    `当前会议：${params.conferenceId || "未指定"}`,
    `学校/身份：${params.schoolLabelZh || "未选择/未登录"}`,
    `用户联系方式：${params.contactReply || "未留联系方式"}`,
    `----------------------------------------`,
    `详细内容：`,
    params.content,
    `----------------------------------------`,
    `https://huixing.zalize.com`,
  ].join("\n");

  const html = `<!doctype html>
<html lang="zh-CN">
<body style="margin:0;padding:28px 16px;background:#f5f7fa;font-family:-apple-system,BlinkMacSystemFont,'PingFang SC','Microsoft YaHei',sans-serif;color:#111827;">
  <div style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:16px;padding:28px;border:1px solid #e5eaf1;">
    <div style="font-size:12.5px;font-weight:700;color:#006ce4;margin-bottom:8px;">会行 · HuiXing · 用户建议反馈通知</div>
    <h1 style="margin:0 0 14px;font-size:19px;line-height:1.35;color:#111827;">[${safeCategory}] 收到一条新反馈</h1>
    <table style="width:100%;border-collapse:collapse;font-size:13px;margin-bottom:16px;color:#374151;">
      <tr><td style="padding:5px 0;color:#6b7280;width:96px;">反馈编号</td><td style="padding:5px 0;font-family:monospace;">${escapeHtml(params.feedbackId)}</td></tr>
      <tr><td style="padding:5px 0;color:#6b7280;">来源页面</td><td style="padding:5px 0;font-family:monospace;">${safePage}</td></tr>
      <tr><td style="padding:5px 0;color:#6b7280;">当前会议</td><td style="padding:5px 0;">${safeConf}</td></tr>
      <tr><td style="padding:5px 0;color:#6b7280;">高校/身份</td><td style="padding:5px 0;">${safeSchool}</td></tr>
      <tr><td style="padding:5px 0;color:#6b7280;">用户联系</td><td style="padding:5px 0;font-weight:600;color:#111827;">${safeContact}</td></tr>
      <tr><td style="padding:5px 0;color:#6b7280;">提交时间</td><td style="padding:5px 0;">${escapeHtml(params.createdAtIso)}</td></tr>
    </table>
    <div style="padding:14px 16px;border-radius:12px;background:#f5f7fa;border:1px solid #e5eaf1;font-size:14px;line-height:1.7;color:#111827;">
      ${safeContent}
    </div>
    <p style="margin:18px 0 0;font-size:12px;color:#6b7280;">
      该记录已同步写入 PostgreSQL <code>user_feedback</code> 表 · <a href="https://huixing.zalize.com" style="color:#006ce4;">huixing.zalize.com</a>
    </p>
  </div>
</body>
</html>`;

  return sendViaZmail({
    to: params.to,
    subject,
    html,
    text,
    lane: "high",
    kind: "user_feedback",
    idempotencyKey: `feedback-${params.feedbackId}`,
  });
}
