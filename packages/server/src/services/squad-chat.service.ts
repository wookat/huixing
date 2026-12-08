import {
  and,
  asc,
  ensureDbReady,
  eq,
  gt,
  roommatePosts,
  squadMembers,
  squadMessageReports,
  squadMessages,
  sql,
  userMatchProfiles,
  users,
  type AnchorDb,
} from "@anchorpass/db";
import { detectPaymentAbuseText, detectSpamOrBrokerText } from "@anchorpass/domain";
import { normalizeAcademicRootDomain } from "@anchorpass/playbooks";
import { z } from "zod";
import { decryptSecretField, encryptSecretField, randomToken, sha256Hex } from "../lib/crypto";
import { resolveSession } from "../lib/session";
import { squadBus, type SquadBusEvent } from "../lib/squad-bus";
import { AppError } from "../middleware/error-envelope";

const REPORT_HIDE_THRESHOLD = 2;

const XSS_OR_IMAGE_PATTERNS: Array<{ label: string; regex: RegExp }> = [
  { label: "HTML/脚本标签", regex: /<\s*\/?\s*[a-z][^>]*>/i },
  { label: "危险协议链接", regex: /(?:javascript|vbscript|data)\s*:/i },
  { label: "内联事件属性", regex: /\bon(?:error|load|click|mouseover|focus)\s*=/i },
  { label: "Markdown 图片语法", regex: /!\[[^\]]*\]\([^)]*\)/i },
  { label: "外部图片直链", regex: /https?:\/\/\S+\.(?:png|jpe?g|gif|webp|svg|bmp|heic|avif)(?:\?\S*)?/i },
];

export function assertCleanChatText(text: string, fieldLabel = "消息内容"): void {
  const trimmed = String(text || "").trim();
  if (!trimmed) return;

  for (const rule of XSS_OR_IMAGE_PATTERNS) {
    if (rule.regex.test(trimmed)) {
      throw new AppError({
        status: 422,
        code: "UNSAFE_CHAT_CONTENT",
        message: `${fieldLabel}包含不支持的格式（${rule.label}），站内群聊仅支持纯文本与 5 类结构化卡片`,
      });
    }
  }

  const spam = detectSpamOrBrokerText(trimmed);
  if (spam.flagged) {
    throw new AppError({
      status: 422,
      code: "SPAM_BLOCKED",
      message: `${fieldLabel}命中社区反中介风控词（${spam.matchedTerm}）`,
    });
  }

  const payAbuse = detectPaymentAbuseText(trimmed);
  if (payAbuse.flagged) {
    throw new AppError({
      status: 422,
      code: "PAYMENT_ABUSE_BLOCKED",
      message: `${fieldLabel}命中违规换汇/加价风控词（${payAbuse.matchedTerm}）`,
    });
  }
}

export const PoiCardSchema = z
  .object({
    kind: z.literal("poi_card"),
    poiId: z.string().min(1).max(64),
    nameZh: z.string().min(1).max(80),
    categoryZh: z.string().min(1).max(40),
    durationLabel: z.string().min(1).max(40),
    transitTipZh: z.string().max(140).optional(),
    lat: z.number().min(-90).max(90).optional(),
    lng: z.number().min(-180).max(180).optional(),
  })
  .strict();

export const HotelCardSchema = z
  .object({
    kind: z.literal("hotel_card"),
    hotelId: z.string().max(64).optional(),
    hotelName: z.string().min(1).max(100),
    commuteLabelZh: z.string().min(1).max(80),
    nightlyCnyEst: z.number().positive().max(30_000),
    needSplitFolio: z.boolean(),
  })
  .strict();

export const SplitBillCardSchema = z
  .object({
    kind: z.literal("split_bill"),
    titleZh: z.string().min(1).max(80),
    totalAmount: z.number().positive().max(200_000),
    currency: z.enum(["CNY", "USD", "CAD", "EUR", "GBP", "JPY", "HKD", "AUD", "SGD", "BRL"]),
    splitCount: z.number().int().min(2).max(12),
    perPersonAmount: z.number().positive().max(200_000),
    noteZh: z.string().max(140).optional(),
  })
  .strict();

export const ServiceConfirmCardSchema = z
  .object({
    kind: z.literal("service_confirm"),
    serviceLabelZh: z.string().min(1).max(80),
    agreedTimeZh: z.string().min(1).max(80),
    locationZh: z.string().min(1).max(100),
    stage: z.enum(["proposed", "confirmed", "completed"]),
    noteZh: z.string().max(160).optional(),
  })
  .strict();

export const ContactShareInputCardSchema = z
  .object({
    kind: z.literal("contact_share"),
    wechatPlain: z.string().max(64).optional(),
    useSavedProfileWechat: z.boolean().optional(),
    noteZh: z.string().max(100).optional(),
  })
  .strict();

export const ChatCardPayloadSchema = z.discriminatedUnion("kind", [
  PoiCardSchema,
  HotelCardSchema,
  SplitBillCardSchema,
  ServiceConfirmCardSchema,
  ContactShareInputCardSchema,
]);

export type ChatCardPayload = z.infer<typeof ChatCardPayloadSchema>;

export type SquadMessageType =
  | "text"
  | "poi_card"
  | "hotel_card"
  | "split_bill"
  | "service_confirm"
  | "contact_share"
  | "system";

export type ContactShareViewCard =
  | { kind: "contact_share"; revoked: false; wechat: string; noteZh?: string }
  | { kind: "contact_share"; revoked: true; displayText: string };

export type ChatCardView =
  | z.infer<typeof PoiCardSchema>
  | z.infer<typeof HotelCardSchema>
  | z.infer<typeof SplitBillCardSchema>
  | z.infer<typeof ServiceConfirmCardSchema>
  | ContactShareViewCard
  | Record<string, unknown>;

export interface SquadMessageDto {
  id: number;
  postId: string;
  senderId: string | null;
  senderName: string;
  senderSchool: string;
  isMine: boolean;
  messageType: SquadMessageType;
  bodyText: string;
  card: ChatCardView | null;
  isDeleted: boolean;
  createdAt: string;
}

export const SendSquadMessageSchema = z
  .object({
    messageType: z.enum([
      "text",
      "poi_card",
      "hotel_card",
      "split_bill",
      "service_confirm",
      "contact_share",
    ]),
    bodyText: z.string().max(600).optional().default(""),
    card: ChatCardPayloadSchema.optional(),
  })
  .strict();

export function validateSendSquadMessageInput(raw: unknown): z.infer<typeof SendSquadMessageSchema> {
  const parsed = SendSquadMessageSchema.safeParse(raw);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    throw new AppError({
      status: 422,
      code: "INVALID_MESSAGE_PAYLOAD",
      message: `消息格式不合法：${first?.message || "请检查字段"}`,
    });
  }

  const data = parsed.data;
  const bodyText = data.bodyText.trim();

  if (data.messageType === "text") {
    if (!bodyText) {
      throw new AppError({ status: 422, code: "EMPTY_MESSAGE", message: "消息内容不能为空" });
    }
    if (data.card) {
      throw new AppError({ status: 422, code: "INVALID_MESSAGE_PAYLOAD", message: "纯文本消息不可附带卡片" });
    }
    assertCleanChatText(bodyText, "消息内容");
    return { ...data, bodyText };
  }

  // Card messages require matching card.kind === messageType
  if (!data.card || data.card.kind !== data.messageType) {
    throw new AppError({
      status: 422,
      code: "CARD_KIND_MISMATCH",
      message: "结构化卡片类型与消息类型不一致",
    });
  }

  if (bodyText) assertCleanChatText(bodyText, "消息附言");

  // Validate all string fields inside structured card
  for (const [key, val] of Object.entries(data.card)) {
    if (typeof val === "string" && key !== "kind" && key !== "poiId" && key !== "hotelId") {
      assertCleanChatText(val, "卡片内容");
    }
  }

  return { ...data, bodyText };
}

export function assertRoomWritableStatus(status: string): void {
  if (status === "closed") {
    throw new AppError({
      status: 409,
      code: "ROOM_READ_ONLY",
      message: "该小队已归档关闭，群聊已转为只读模式（历史记录仍可查看）",
    });
  }
  if (status === "flagged_hidden") {
    throw new AppError({
      status: 403,
      code: "ROOM_HIDDEN",
      message: "该小队已被风控下架，无法发送消息",
    });
  }
}

export interface RawChatMessageRow {
  id: number;
  postId: string;
  senderId: string | null;
  senderName: string;
  senderSchool: string;
  messageType: string;
  bodyText: string;
  cardJson: Record<string, unknown> | null;
  isDeleted: boolean;
  createdAt: Date;
}

/**
 * Dynamically serializes chat messages with real-time `contact_share` revocation (Review Focus #2).
 * Contact ciphertext is ONLY decrypted when BOTH viewer AND original sender are currently active members.
 */
export function serializeChatMessage(
  raw: RawChatMessageRow,
  ctx: { viewerId: string; activeMemberIds: Set<string> }
): SquadMessageDto {
  if (raw.isDeleted) {
    return {
      id: raw.id,
      postId: raw.postId,
      senderId: raw.senderId,
      senderName: raw.senderName,
      senderSchool: raw.senderSchool,
      isMine: Boolean(raw.senderId && raw.senderId === ctx.viewerId),
      messageType: (raw.messageType as SquadMessageType) || "text",
      bodyText: "该消息因收到多人举报已被自动折叠屏蔽",
      card: null,
      isDeleted: true,
      createdAt: raw.createdAt.toISOString(),
    };
  }

  let card: ChatCardView | null = (raw.cardJson as ChatCardView | null) ?? null;

  if (raw.messageType === "contact_share") {
    const viewerIsActive = ctx.activeMemberIds.has(ctx.viewerId);
    const senderIsActive = Boolean(raw.senderId && ctx.activeMemberIds.has(raw.senderId));
    const enc = typeof raw.cardJson?.wechatEncrypted === "string" ? raw.cardJson.wechatEncrypted : null;
    const noteZh = typeof raw.cardJson?.noteZh === "string" ? raw.cardJson.noteZh : undefined;

    if (viewerIsActive && senderIsActive && enc) {
      const decrypted = decryptSecretField(enc);
      if (decrypted) {
        card = {
          kind: "contact_share",
          revoked: false,
          wechat: decrypted,
          ...(noteZh ? { noteZh } : {}),
        };
      } else {
        card = {
          kind: "contact_share",
          revoked: true,
          displayText: "联系方式卡片已失效",
        };
      }
    } else {
      card = {
        kind: "contact_share",
        revoked: true,
        displayText: "成员已离组，联系方式已自动失效",
      };
    }
  }

  return {
    id: raw.id,
    postId: raw.postId,
    senderId: raw.senderId,
    senderName: raw.senderName,
    senderSchool: raw.senderSchool,
    isMine: Boolean(raw.senderId && raw.senderId === ctx.viewerId),
    messageType: (raw.messageType as SquadMessageType) || "text",
    bodyText: raw.bodyText,
    card,
    isDeleted: false,
    createdAt: raw.createdAt.toISOString(),
  };
}

async function requireActiveSquadMember(db: AnchorDb, postId: string, userId: string) {
  const post = await db.query.roommatePosts.findFirst({ where: eq(roommatePosts.id, postId) });
  if (!post || post.status === "flagged_hidden") {
    throw new AppError({ status: 404, code: "POST_NOT_FOUND", message: "小队不存在或已被下架" });
  }

  const activeRows = await db
    .select({ userId: squadMembers.userId })
    .from(squadMembers)
    .where(and(eq(squadMembers.postId, postId), eq(squadMembers.status, "active")));

  const activeMemberIds = new Set(activeRows.map((r) => r.userId));
  if (!activeMemberIds.has(userId)) {
    throw new AppError({
      status: 403,
      code: "NOT_A_MEMBER",
      message: "仅该小队当前活跃成员可读写群聊消息",
    });
  }

  return { post, activeMemberIds };
}

async function querySerializedMessages(
  db: AnchorDb,
  postId: string,
  viewerId: string,
  activeMemberIds: Set<string>,
  afterId: number,
  limit: number
): Promise<SquadMessageDto[]> {
  const rows = await db
    .select({
      id: squadMessages.id,
      postId: squadMessages.postId,
      senderId: squadMessages.senderId,
      messageType: squadMessages.messageType,
      bodyText: squadMessages.bodyText,
      cardJson: squadMessages.cardJson,
      isDeleted: squadMessages.isDeleted,
      createdAt: squadMessages.createdAt,
      senderName: users.displayName,
      senderSchool: users.schoolShort,
      senderDomain: users.eduEmailDomain,
    })
    .from(squadMessages)
    .leftJoin(users, eq(squadMessages.senderId, users.id))
    .where(and(eq(squadMessages.postId, postId), gt(squadMessages.id, afterId)))
    .orderBy(asc(squadMessages.id))
    .limit(limit);

  return rows.map((r) =>
    serializeChatMessage(
      {
        id: r.id,
        postId: r.postId,
        senderId: r.senderId,
        senderName: r.senderId ? r.senderName || "同路学者" : "系统提示",
        senderSchool: r.senderId
          ? r.senderSchool || (r.senderDomain ? normalizeAcademicRootDomain(r.senderDomain) : "高校学者")
          : "",
        messageType: r.messageType,
        bodyText: r.bodyText,
        cardJson: (r.cardJson as Record<string, unknown> | null) ?? null,
        isDeleted: r.isDeleted,
        createdAt: r.createdAt,
      },
      { viewerId, activeMemberIds }
    )
  );
}

export async function listSquadMessages(request: Request, postId: string, afterId = 0, limit = 50) {
  const session = await resolveSession(request);
  if (!session.dbUserId || !session.eduVerified) {
    throw new AppError({ status: 401, code: "EDU_AUTH_REQUIRED", message: "请先完成校邮认证后查看群聊" });
  }
  const db = await ensureDbReady();
  if (!db) throw new AppError({ status: 503, code: "DATABASE_UNAVAILABLE", message: "数据库暂不可用" });

  const { post, activeMemberIds } = await requireActiveSquadMember(db, postId, session.dbUserId);
  const safeLimit = Math.min(100, Math.max(1, Math.round(limit)));
  const messages = await querySerializedMessages(
    db,
    postId,
    session.dbUserId,
    activeMemberIds,
    Math.max(0, afterId),
    safeLimit
  );

  return {
    ok: true as const,
    postId,
    roomStatus: post.status,
    readOnly: post.status === "closed",
    messages,
  };
}

export async function sendSquadMessage(request: Request, postId: string, rawInput: unknown) {
  const session = await resolveSession(request);
  if (!session.dbUserId || !session.eduVerified) {
    throw new AppError({ status: 401, code: "EDU_AUTH_REQUIRED", message: "请先完成校邮认证后发言" });
  }

  const input = validateSendSquadMessageInput(rawInput);

  const db = await ensureDbReady();
  if (!db) throw new AppError({ status: 503, code: "DATABASE_UNAVAILABLE", message: "数据库暂不可用" });

  const { post, activeMemberIds } = await requireActiveSquadMember(db, postId, session.dbUserId);
  assertRoomWritableStatus(post.status);

  let storedCardJson: Record<string, unknown> | null = input.card ? { ...input.card } : null;
  let storedBodyText = input.bodyText;

  if (input.messageType === "contact_share" && input.card?.kind === "contact_share") {
    let wechatEncrypted: string | null = null;
    const plain = input.card.wechatPlain?.trim();
    if (plain) {
      if (plain.length < 3) {
        throw new AppError({ status: 422, code: "INVALID_WECHAT", message: "请填写有效的微信号（至少 3 位）" });
      }
      wechatEncrypted = encryptSecretField(plain);
    } else if (input.card.useSavedProfileWechat) {
      const profile = await db.query.userMatchProfiles.findFirst({
        where: eq(userMatchProfiles.userId, session.dbUserId),
      });
      wechatEncrypted = profile?.wechatEncrypted ?? null;
    }

    if (!wechatEncrypted) {
      throw new AppError({
        status: 422,
        code: "WECHAT_REQUIRED_FOR_CARD",
        message: "请输入要向本组共享的微信号，或先在个人优势卡中保存加密微信号",
      });
    }

    // NEVER persist plaintext WeChat in card_json!
    storedCardJson = {
      kind: "contact_share",
      wechatEncrypted,
      ...(input.card.noteZh ? { noteZh: input.card.noteZh.trim().slice(0, 100) } : {}),
    };
    if (!storedBodyText) {
      storedBodyText = "向本组主动共享了加密微信号（离组自动失效）";
    }
  } else if (input.card && !storedBodyText) {
    const labelMap: Record<string, string> = {
      poi_card: `分享了景点卡片：${input.card.kind === "poi_card" ? input.card.nameZh : ""}`,
      hotel_card: `分享了酒店卡片：${input.card.kind === "hotel_card" ? input.card.hotelName : ""}`,
      split_bill: `发起了 AA 分摊：${input.card.kind === "split_bill" ? input.card.titleZh : ""}`,
      service_confirm: `发送了服务约定确认：${input.card.kind === "service_confirm" ? input.card.serviceLabelZh : ""}`,
    };
    storedBodyText = (labelMap[input.messageType] || "").slice(0, 200);
  }

  const inserted = await db
    .insert(squadMessages)
    .values({
      postId,
      senderId: session.dbUserId,
      messageType: input.messageType,
      bodyText: storedBodyText,
      cardJson: storedCardJson,
    })
    .returning();

  const row = inserted[0]!;
  // Auto-advance sender's own read cursor
  await db
    .update(squadMembers)
    .set({ lastReadMsgId: row.id })
    .where(and(eq(squadMembers.postId, postId), eq(squadMembers.userId, session.dbUserId)));

  const senderUser = await db.query.users.findFirst({ where: eq(users.id, session.dbUserId) });
  const dto = serializeChatMessage(
    {
      id: row.id,
      postId: row.postId,
      senderId: row.senderId,
      senderName: senderUser?.displayName || session.displayName || "高校学者",
      senderSchool: senderUser?.schoolShort || session.schoolShortZh || "高校学者",
      messageType: row.messageType,
      bodyText: row.bodyText,
      cardJson: (row.cardJson as Record<string, unknown> | null) ?? null,
      isDeleted: row.isDeleted,
      createdAt: row.createdAt,
    },
    { viewerId: session.dbUserId, activeMemberIds }
  );

  squadBus.publish({
    type: "message",
    postId,
    messageId: row.id,
    senderId: session.dbUserId,
  });

  return { ok: true as const, message: dto };
}

export async function markSquadRead(request: Request, postId: string, lastReadMsgId: number) {
  const session = await resolveSession(request);
  if (!session.dbUserId || !session.eduVerified) {
    throw new AppError({ status: 401, code: "EDU_AUTH_REQUIRED", message: "请先完成校邮认证" });
  }
  const db = await ensureDbReady();
  if (!db) return { ok: true as const, lastReadMsgId };

  const safeMsgId = Math.max(0, Math.floor(Number(lastReadMsgId) || 0));
  await db
    .update(squadMembers)
    .set({ lastReadMsgId: sql`GREATEST(${squadMembers.lastReadMsgId}, ${safeMsgId})` })
    .where(
      and(
        eq(squadMembers.postId, postId),
        eq(squadMembers.userId, session.dbUserId),
        eq(squadMembers.status, "active")
      )
    );

  return { ok: true as const, lastReadMsgId: safeMsgId };
}

export async function reportSquadMessage(request: Request, postId: string, msgId: number, reasonInput?: string) {
  const session = await resolveSession(request);
  if (!session.dbUserId || !session.eduVerified) {
    throw new AppError({ status: 401, code: "EDU_AUTH_REQUIRED", message: "请先完成校邮认证" });
  }
  const db = await ensureDbReady();
  if (!db) throw new AppError({ status: 503, code: "DATABASE_UNAVAILABLE", message: "数据库暂不可用" });

  await requireActiveSquadMember(db, postId, session.dbUserId);
  const reason = String(reasonInput || "疑似广告中介或不当发言").trim().slice(0, 160);
  const reporterHash = sha256Hex(`${msgId}:${session.dbUserId}`, "msg_report");

  await db
    .insert(squadMessageReports)
    .values({
      id: randomToken("mrpt_", 9),
      messageId: msgId,
      postId,
      reporterHash,
      reason,
    })
    .onConflictDoNothing();

  const countRows = await db
    .select({ cnt: sql<number>`count(*)::int` })
    .from(squadMessageReports)
    .where(eq(squadMessageReports.messageId, msgId));
  const reportCount = countRows[0]?.cnt ?? 1;

  let hidden = false;
  if (reportCount >= REPORT_HIDE_THRESHOLD) {
    await db
      .update(squadMessages)
      .set({ isDeleted: true })
      .where(and(eq(squadMessages.id, msgId), eq(squadMessages.postId, postId)));
    hidden = true;
    squadBus.publish({ type: "message_deleted", postId, messageId: msgId });
  }

  return {
    ok: true as const,
    reportCount,
    hidden,
    message: hidden ? "该消息已达 2 人独立举报阈值并自动屏蔽" : "已记录举报，感谢共同维护学术社区氛围",
  };
}

export async function createSquadStreamResponse(request: Request, postId: string, afterId = 0): Promise<Response> {
  const session = await resolveSession(request);
  if (!session.dbUserId || !session.eduVerified) {
    throw new AppError({ status: 401, code: "EDU_AUTH_REQUIRED", message: "请先完成校邮认证后连接实时消息流" });
  }
  const db = await ensureDbReady();
  if (!db) {
    throw new AppError({ status: 503, code: "DATABASE_UNAVAILABLE", message: "数据库暂不可用" });
  }

  const viewerId = session.dbUserId;
  const { activeMemberIds } = await requireActiveSquadMember(db, postId, viewerId);
  const encoder = new TextEncoder();

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let closed = false;
      const pushChunk = (text: string) => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(text));
        } catch {
          closed = true;
        }
      };

      const pushEvent = (eventName: string, payload: unknown, id?: number) => {
        const idLine = id !== undefined ? `id: ${id}\n` : "";
        pushChunk(`${idLine}event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`);
      };

      pushChunk(`: connected\n\n`);

      // Catch up any missed messages since `afterId`
      try {
        const missed = await querySerializedMessages(db, postId, viewerId, activeMemberIds, Math.max(0, afterId), 50);
        for (const msg of missed) {
          pushEvent("message", msg, msg.id);
        }
      } catch {
        // Non-fatal catch-up warning
      }

      const unsubscribe = squadBus.subscribe(postId, async (ev: SquadBusEvent) => {
        if (closed) return;
        try {
          // Dynamically re-verify active members so departed viewers/senders lose contact_share access immediately
          const freshRows = await db
            .select({ userId: squadMembers.userId })
            .from(squadMembers)
            .where(and(eq(squadMembers.postId, postId), eq(squadMembers.status, "active")));
          const freshSet = new Set(freshRows.map((r) => r.userId));
          if (!freshSet.has(viewerId)) {
            pushEvent("member_update", { event: "viewer_removed" });
            cleanup();
            return;
          }

          if (ev.type === "message") {
            const msgs = await querySerializedMessages(db, postId, viewerId, freshSet, ev.messageId - 1, 5);
            const target = msgs.find((m) => m.id === ev.messageId);
            if (target) pushEvent("message", target, target.id);
          } else if (ev.type === "message_deleted") {
            pushEvent("message_deleted", { messageId: ev.messageId });
          } else if (ev.type === "member_update") {
            pushEvent("member_update", { event: ev.event, userId: ev.userId });
          } else if (ev.type === "announcement_update") {
            pushEvent("announcement_update", { announcement: ev.announcement });
          }
        } catch {
          // Ignore transient listener query errors
        }
      });

      const pingTimer = setInterval(() => {
        pushChunk(`: ping\n\n`);
      }, 25_000);

      const cleanup = () => {
        if (closed) return;
        closed = true;
        clearInterval(pingTimer);
        unsubscribe();
        try {
          controller.close();
        } catch {
          // already closed
        }
      };

      request.signal.addEventListener("abort", cleanup, { once: true });
    },
  });

  return new Response(stream, {
    status: 200,
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
