import {
  and,
  asc,
  desc,
  ensureDbReady,
  eq,
  inArray,
  roommatePosts,
  roommateRequests,
  squadMembers,
  squadMessages,
  sql,
  userMatchProfiles,
  users,
  type AnchorDb,
} from "@anchorpass/db";
import {
  detectSpamOrBrokerText,
  formatSlotSummaryZh,
  resolveSlotAllocation,
  type SocialVibe,
} from "@anchorpass/domain";
import { normalizeAcademicRootDomain, resolveConferencePlaybook } from "@anchorpass/playbooks";
import { randomToken } from "../lib/crypto";
import { resolveSession } from "../lib/session";
import { squadBus } from "../lib/squad-bus";
import { AppError } from "../middleware/error-envelope";

export type SquadStatus = "open" | "full" | "paused" | "closed" | "flagged_hidden";
export type JoinMode = "approval_required" | "instant_if_eligible";

export interface SquadMemberSummaryDto {
  userId: string;
  displayName: string;
  schoolShortZh: string;
  eduDomainHint: string;
  role: "leader" | "member";
  memberGender: "M" | "F" | "U";
  allocatedSlot: "M" | "F" | "any";
  perks: string[];
  customPerks: string[];
  socialVibe: SocialVibe;
  joinedAt: string;
}

export interface SquadSummaryDto {
  postId: string;
  conferenceId: string;
  conferenceShortName: string;
  cityZh: string;
  titleZh: string;
  postType: string;
  squadTags: string[];
  status: SquadStatus;
  joinMode: JoinMode;
  role: "leader" | "member";
  maxMembers: number;
  maleQuota: number;
  femaleQuota: number;
  anyQuota: number;
  filledCount: number;
  filledMale: number;
  filledFemale: number;
  filledAny: number;
  slotSummaryZh: string;
  announcement: string;
  unreadCount: number;
  lastMessagePreview: string;
  lastMessageAt: string | null;
  checkin: string;
  checkout: string;
}

export interface SquadPendingRequestDto {
  requestId: string;
  requesterId: string;
  displayName: string;
  schoolShortZh: string;
  eduDomainHint: string;
  gender: "M" | "F" | "U";
  message: string;
  createdAt: string;
}

export interface SquadDetailDto extends SquadSummaryDto {
  noteZh: string;
  needSplitFolio: boolean;
  sameSchoolOnly: boolean;
  helpDirection: "seeking" | "offering";
  compensationNoteZh: string;
  members: SquadMemberSummaryDto[];
  pendingRequests: SquadPendingRequestDto[];
  viewerUserId: string;
}

/**
 * Pure serialized slot-claim executor pinned by Review Focus #1.
 * Guarantees two concurrent last-slot join attempts cannot exceed maxMembers or gender quotas.
 */
export async function executeSerializedSlotClaim(input: {
  acquireLock: () => Promise<() => void>;
  readState: () => {
    status: string;
    maxMembers: number;
    maleQuota: number;
    femaleQuota: number;
    anyQuota: number;
    occupied: { M: number; F: number; any: number };
  };
  commitJoin: (allocatedSlot: "M" | "F" | "any", nextStatus: string) => Promise<void>;
  applicantGender: "M" | "F" | "U";
}): Promise<{ ok: true; allocatedSlot: "M" | "F" | "any"; nextStatus: string }> {
  const release = await input.acquireLock();
  try {
    const st = input.readState();
    if (st.status !== "open") {
      throw new AppError({
        status: 409,
        code: "QUOTA_FULL",
        message: st.status === "full" ? "该小队席位已满员" : "该小队当前暂停招募或已关闭",
      });
    }

    const alloc = resolveSlotAllocation(
      {
        maxMembers: st.maxMembers,
        maleQuota: st.maleQuota,
        femaleQuota: st.femaleQuota,
        anyQuota: st.anyQuota,
      },
      st.occupied,
      input.applicantGender
    );

    if (!alloc.ok) {
      throw new AppError({
        status: alloc.code === "GENDER_REQUIRED" ? 422 : 409,
        code: alloc.code,
        message: alloc.messageZh,
      });
    }

    const nextFilled = st.occupied.M + st.occupied.F + st.occupied.any + 1;
    const nextStatus = nextFilled >= st.maxMembers ? "full" : "open";
    await input.commitJoin(alloc.allocatedSlot, nextStatus);
    return { ok: true, allocatedSlot: alloc.allocatedSlot, nextStatus };
  } finally {
    release();
  }
}

/**
 * Deterministic planner for member / leader leave transitions.
 * If leader leaves while other active members remain, transfers leadership cleanly.
 */
export function planLeaderLeaveTransition(
  activeMembers: Array<{ userId: string; role: string; joinedAt: Date }>,
  leavingUserId: string,
  transferToUserId?: string
): { action: "close_squad" | "transfer_leader" | "member_leave"; nextLeaderUserId: string | null } {
  const leaving = activeMembers.find((m) => m.userId === leavingUserId);
  if (!leaving || leaving.role !== "leader") {
    return { action: "member_leave", nextLeaderUserId: null };
  }

  const others = activeMembers
    .filter((m) => m.userId !== leavingUserId)
    .sort((a, b) => a.joinedAt.getTime() - b.joinedAt.getTime());

  if (others.length === 0) {
    return { action: "close_squad", nextLeaderUserId: null };
  }

  const explicitTarget = transferToUserId ? others.find((m) => m.userId === transferToUserId) : undefined;
  const nextLeader = explicitTarget ?? others[0]!;
  return { action: "transfer_leader", nextLeaderUserId: nextLeader.userId };
}

/**
 * Executes an atomic `SELECT ... FOR UPDATE` slot allocation and membership insertion inside a PG transaction.
 */
export async function joinSquadAtomically(
  db: AnchorDb,
  params: {
    postId: string;
    userId: string;
    applicantGender: "M" | "F" | "U";
    displayName: string;
    onAfterCommit?: (info: { allocatedSlot: "M" | "F" | "any"; nextStatus: string; systemMsgId: number | null }) => void;
  }
): Promise<{ alreadyMember: boolean; allocatedSlot: "M" | "F" | "any"; nextStatus: string }> {
  const result = await db.transaction(async (tx) => {
    // Row-level exclusive lock on roommate_posts serializes concurrent joins & approvals
    const lockRes = await tx.execute(sql`
      SELECT id, status, max_members, male_quota, female_quota, any_quota
      FROM roommate_posts
      WHERE id = ${params.postId}
      FOR UPDATE
    `);
    const postRow = (lockRes.rows?.[0] ?? null) as {
      id: string;
      status: string;
      max_members: number;
      male_quota: number;
      female_quota: number;
      any_quota: number;
    } | null;

    if (!postRow) {
      throw new AppError({ status: 404, code: "POST_NOT_FOUND", message: "该小队不存在" });
    }

    const members = await tx
      .select()
      .from(squadMembers)
      .where(eq(squadMembers.postId, params.postId));

    const existingMine = members.find((m) => m.userId === params.userId);
    if (existingMine && existingMine.status === "active") {
      return {
        alreadyMember: true,
        allocatedSlot: (existingMine.allocatedSlot === "M" || existingMine.allocatedSlot === "F"
          ? existingMine.allocatedSlot
          : "any") as "M" | "F" | "any",
        nextStatus: postRow.status,
        systemMsgId: null as number | null,
      };
    }

    if (postRow.status !== "open") {
      throw new AppError({
        status: 409,
        code: "QUOTA_FULL",
        message: postRow.status === "full" ? "该小队席位已满员" : "该小队已暂停招募或已关闭",
      });
    }

    const occupied = { M: 0, F: 0, any: 0 };
    for (const m of members) {
      if (m.status !== "active") continue;
      if (m.allocatedSlot === "M") occupied.M++;
      else if (m.allocatedSlot === "F") occupied.F++;
      else occupied.any++;
    }

    const rawMax =
      postRow.max_members === null || postRow.max_members === undefined
        ? 2
        : Number(postRow.max_members);
    const rawMale = Number(postRow.male_quota) || 0;
    const rawFemale = Number(postRow.female_quota) || 0;
    const rawAny =
      rawMax === 0
        ? 0
        : postRow.any_quota === null || postRow.any_quota === undefined
          ? rawMax
          : Number(postRow.any_quota);

    const alloc = resolveSlotAllocation(
      {
        maxMembers: rawMax,
        maleQuota: rawMale,
        femaleQuota: rawFemale,
        anyQuota: rawAny,
      },
      occupied,
      params.applicantGender
    );

    if (!alloc.ok) {
      throw new AppError({
        status: alloc.code === "GENDER_REQUIRED" ? 422 : 409,
        code: alloc.code,
        message: alloc.messageZh,
      });
    }

    if (existingMine) {
      await tx
        .update(squadMembers)
        .set({
          status: "active",
          memberGender: params.applicantGender,
          allocatedSlot: alloc.allocatedSlot,
          joinedAt: new Date(),
        })
        .where(eq(squadMembers.id, existingMine.id));
    } else {
      await tx.insert(squadMembers).values({
        id: randomToken("sm_", 9),
        postId: params.postId,
        userId: params.userId,
        role: "member",
        memberGender: params.applicantGender,
        allocatedSlot: alloc.allocatedSlot,
        status: "active",
        lastReadMsgId: 0,
      });
    }

    const nextFilled = occupied.M + occupied.F + occupied.any + 1;
    const nextStatus = rawMax > 0 && nextFilled >= rawMax ? "full" : "open";
    if (nextStatus !== postRow.status) {
      await tx
        .update(roommatePosts)
        .set({ status: nextStatus })
        .where(eq(roommatePosts.id, params.postId));
    }

    const insertedMsgs = await tx
      .insert(squadMessages)
      .values({
        postId: params.postId,
        senderId: null,
        messageType: "system",
        bodyText: `${params.displayName} 加入了小队${nextStatus === "full" ? "（小队已满员，自动停止对外招募）" : ""}`,
        cardJson: { event: "member_joined", userId: params.userId },
      })
      .returning({ id: squadMessages.id });

    return {
      alreadyMember: false,
      allocatedSlot: alloc.allocatedSlot,
      nextStatus,
      systemMsgId: insertedMsgs[0]?.id ?? null,
    };
  });

  if (!result.alreadyMember) {
    squadBus.publish({ type: "member_update", postId: params.postId, event: "member_joined", userId: params.userId });
    if (result.systemMsgId) {
      squadBus.publish({ type: "message", postId: params.postId, messageId: result.systemMsgId, senderId: null });
    }
    if (params.onAfterCommit) {
      params.onAfterCommit({
        allocatedSlot: result.allocatedSlot,
        nextStatus: result.nextStatus,
        systemMsgId: result.systemMsgId,
      });
    }
  }

  return {
    alreadyMember: result.alreadyMember,
    allocatedSlot: result.allocatedSlot,
    nextStatus: result.nextStatus,
  };
}

export async function listMySquads(request: Request) {
  const session = await resolveSession(request);
  if (!session.dbUserId || !session.eduVerified) {
    throw new AppError({
      status: 401,
      code: "EDU_AUTH_REQUIRED",
      message: "请先完成高校邮箱认证后查看已加入的小队与群聊",
    });
  }

  const db = await ensureDbReady();
  if (!db) {
    return { ok: true as const, items: [] as SquadSummaryDto[], totalUnread: 0 };
  }

  const myMemberships = await db
    .select({
      postId: squadMembers.postId,
      role: squadMembers.role,
      lastReadMsgId: squadMembers.lastReadMsgId,
      post: roommatePosts,
    })
    .from(squadMembers)
    .innerJoin(roommatePosts, eq(squadMembers.postId, roommatePosts.id))
    .where(and(eq(squadMembers.userId, session.dbUserId), eq(squadMembers.status, "active")))
    .orderBy(desc(roommatePosts.createdAt))
    .limit(50);

  if (myMemberships.length === 0) {
    return { ok: true as const, items: [] as SquadSummaryDto[], totalUnread: 0 };
  }

  const postIds = myMemberships.map((m) => m.postId);

  const [allMembers, allMsgs] = await Promise.all([
    db
      .select({
        postId: squadMembers.postId,
        allocatedSlot: squadMembers.allocatedSlot,
      })
      .from(squadMembers)
      .where(and(inArray(squadMembers.postId, postIds), eq(squadMembers.status, "active"))),
    db
      .select({
        id: squadMessages.id,
        postId: squadMessages.postId,
        messageType: squadMessages.messageType,
        bodyText: squadMessages.bodyText,
        isDeleted: squadMessages.isDeleted,
        createdAt: squadMessages.createdAt,
      })
      .from(squadMessages)
      .where(inArray(squadMessages.postId, postIds))
      .orderBy(desc(squadMessages.id))
      .limit(400),
  ]);

  const occMap = new Map<string, { M: number; F: number; any: number }>();
  for (const m of allMembers) {
    const cur = occMap.get(m.postId) ?? { M: 0, F: 0, any: 0 };
    if (m.allocatedSlot === "M") cur.M++;
    else if (m.allocatedSlot === "F") cur.F++;
    else cur.any++;
    occMap.set(m.postId, cur);
  }

  const msgsByPost = new Map<string, typeof allMsgs>();
  for (const msg of allMsgs) {
    const arr = msgsByPost.get(msg.postId) ?? [];
    arr.push(msg);
    msgsByPost.set(msg.postId, arr);
  }

  let totalUnread = 0;
  const items: SquadSummaryDto[] = [];

  for (const row of myMemberships) {
    const p = row.post;
    if (p.status === "flagged_hidden") continue;
    const conf = resolveConferencePlaybook(p.conferenceId);
    const occ = occMap.get(p.id) ?? { M: 0, F: 0, any: 1 };
    const filledCount = occ.M + occ.F + occ.any;
    const pMsgs = msgsByPost.get(p.id) ?? [];
    const unreadCount = pMsgs.filter((m) => !m.isDeleted && m.id > row.lastReadMsgId).length;
    totalUnread += unreadCount;
    const latest = pMsgs.find((m) => !m.isDeleted);

    items.push({
      postId: p.id,
      conferenceId: p.conferenceId,
      conferenceShortName: conf.shortName,
      cityZh: conf.cityZh,
      titleZh: p.title || `${conf.shortName} 搭子小队`,
      postType: p.postType,
      squadTags: p.squadTags ?? [],
      status: p.status as SquadStatus,
      joinMode: p.joinMode === "instant_if_eligible" ? "instant_if_eligible" : "approval_required",
      role: row.role === "leader" ? "leader" : "member",
      maxMembers: p.maxMembers,
      maleQuota: p.maleQuota,
      femaleQuota: p.femaleQuota,
      anyQuota: p.anyQuota,
      filledCount,
      filledMale: occ.M,
      filledFemale: occ.F,
      filledAny: occ.any,
      slotSummaryZh: formatSlotSummaryZh(
        { maxMembers: p.maxMembers, maleQuota: p.maleQuota, femaleQuota: p.femaleQuota, anyQuota: p.anyQuota },
        occ
      ),
      announcement: p.announcement || "",
      unreadCount,
      lastMessagePreview: latest
        ? latest.bodyText || `[${latest.messageType}]`
        : "小队已创建，打个招呼吧",
      lastMessageAt: latest ? latest.createdAt.toISOString() : p.createdAt.toISOString(),
      checkin: p.checkinDate,
      checkout: p.checkoutDate,
    });
  }

  return { ok: true as const, items, totalUnread };
}

export async function getSquadDetail(request: Request, postId: string) {
  const session = await resolveSession(request);
  if (!session.dbUserId || !session.eduVerified) {
    throw new AppError({
      status: 401,
      code: "EDU_AUTH_REQUIRED",
      message: "请先完成高校邮箱认证后查看小队详情",
    });
  }

  const db = await ensureDbReady();
  if (!db) {
    throw new AppError({ status: 503, code: "DATABASE_UNAVAILABLE", message: "数据库暂不可用" });
  }

  const post = await db.query.roommatePosts.findFirst({ where: eq(roommatePosts.id, postId) });
  if (!post || post.status === "flagged_hidden") {
    throw new AppError({ status: 404, code: "POST_NOT_FOUND", message: "该小队不存在或已被下架" });
  }

  const memberRows = await db
    .select({
      member: squadMembers,
      displayName: users.displayName,
      schoolShort: users.schoolShort,
      eduDomain: users.eduEmailDomain,
      profilePerks: userMatchProfiles.perks,
      profileCustomPerks: userMatchProfiles.customPerks,
      profileVibe: userMatchProfiles.socialVibe,
    })
    .from(squadMembers)
    .innerJoin(users, eq(squadMembers.userId, users.id))
    .leftJoin(userMatchProfiles, eq(squadMembers.userId, userMatchProfiles.userId))
    .where(and(eq(squadMembers.postId, postId), eq(squadMembers.status, "active")))
    .orderBy(asc(squadMembers.joinedAt));

  const viewerMembership = memberRows.find((r) => r.member.userId === session.dbUserId);
  if (!viewerMembership) {
    throw new AppError({
      status: 403,
      code: "NOT_A_MEMBER",
      message: "仅该小队当前活跃成员可进入群聊与查看成员墙",
    });
  }

  const occ = { M: 0, F: 0, any: 0 };
  const members: SquadMemberSummaryDto[] = memberRows.map((r) => {
    if (r.member.allocatedSlot === "M") occ.M++;
    else if (r.member.allocatedSlot === "F") occ.F++;
    else occ.any++;

    const domain = normalizeAcademicRootDomain(r.eduDomain || "");
    return {
      userId: r.member.userId,
      displayName: r.displayName,
      schoolShortZh: r.schoolShort || domain || "高校学者",
      eduDomainHint: domain ? `@${domain}` : "已核校邮",
      role: r.member.role === "leader" ? "leader" : "member",
      memberGender: r.member.memberGender === "M" ? "M" : r.member.memberGender === "F" ? "F" : "U",
      allocatedSlot:
        r.member.allocatedSlot === "M" ? "M" : r.member.allocatedSlot === "F" ? "F" : "any",
      perks: r.profilePerks ?? [],
      customPerks: r.profileCustomPerks ?? [],
      socialVibe:
        r.profileVibe === "extrovert" || r.profileVibe === "introvert" ? r.profileVibe : "ambivert",
      joinedAt: r.member.joinedAt.toISOString(),
    };
  });

  // Leader also sees pending join requests directly inside the squad drawer
  let pendingRequests: SquadPendingRequestDto[] = [];
  if (viewerMembership.member.role === "leader") {
    const reqs = await db
      .select({
        id: roommateRequests.id,
        requesterId: roommateRequests.requesterId,
        message: roommateRequests.message,
        createdAt: roommateRequests.createdAt,
        displayName: users.displayName,
        schoolShort: users.schoolShort,
        eduDomain: users.eduEmailDomain,
        gender: users.gender,
      })
      .from(roommateRequests)
      .innerJoin(users, eq(roommateRequests.requesterId, users.id))
      .where(and(eq(roommateRequests.postId, postId), eq(roommateRequests.status, "pending")))
      .orderBy(desc(roommateRequests.createdAt));

    pendingRequests = reqs.map((r) => {
      const domain = normalizeAcademicRootDomain(r.eduDomain || "");
      return {
        requestId: r.id,
        requesterId: r.requesterId,
        displayName: r.displayName,
        schoolShortZh: r.schoolShort || domain || "高校学者",
        eduDomainHint: domain ? `@${domain}` : "已核校邮",
        gender: r.gender === "M" ? "M" : r.gender === "F" ? "F" : "U",
        message: r.message,
        createdAt: r.createdAt.toISOString(),
      };
    });
  }

  const conf = resolveConferencePlaybook(post.conferenceId);
  const detail: SquadDetailDto = {
    postId: post.id,
    conferenceId: post.conferenceId,
    conferenceShortName: conf.shortName,
    cityZh: conf.cityZh,
    titleZh: post.title || `${conf.shortName} 搭子小队`,
    postType: post.postType,
    squadTags: post.squadTags ?? [],
    status: post.status as SquadStatus,
    joinMode: post.joinMode === "instant_if_eligible" ? "instant_if_eligible" : "approval_required",
    role: viewerMembership.member.role === "leader" ? "leader" : "member",
    maxMembers: post.maxMembers,
    maleQuota: post.maleQuota,
    femaleQuota: post.femaleQuota,
    anyQuota: post.anyQuota,
    filledCount: occ.M + occ.F + occ.any,
    filledMale: occ.M,
    filledFemale: occ.F,
    filledAny: occ.any,
    slotSummaryZh: formatSlotSummaryZh(
      { maxMembers: post.maxMembers, maleQuota: post.maleQuota, femaleQuota: post.femaleQuota, anyQuota: post.anyQuota },
      occ
    ),
    announcement: post.announcement || "",
    unreadCount: 0,
    lastMessagePreview: "",
    lastMessageAt: null,
    checkin: post.checkinDate,
    checkout: post.checkoutDate,
    noteZh: post.note || "",
    needSplitFolio: post.needSplitFolio,
    sameSchoolOnly: post.schoolScope === "same_school",
    helpDirection: post.helpDirection === "offering" ? "offering" : "seeking",
    compensationNoteZh: post.compensationNote || "",
    members,
    pendingRequests,
    viewerUserId: session.dbUserId,
  };

  return { ok: true as const, squad: detail };
}

export async function updateSquadMeta(
  request: Request,
  postId: string,
  input: { announcement?: string; status?: "open" | "paused" | "closed"; joinMode?: JoinMode }
) {
  const session = await resolveSession(request);
  if (!session.dbUserId || !session.eduVerified) {
    throw new AppError({ status: 401, code: "EDU_AUTH_REQUIRED", message: "请先完成校邮认证" });
  }
  const db = await ensureDbReady();
  if (!db) throw new AppError({ status: 503, code: "DATABASE_UNAVAILABLE", message: "数据库暂不可用" });

  const post = await db.query.roommatePosts.findFirst({ where: eq(roommatePosts.id, postId) });
  if (!post) throw new AppError({ status: 404, code: "POST_NOT_FOUND", message: "该小队不存在" });

  const leaderRow = await db.query.squadMembers.findFirst({
    where: and(
      eq(squadMembers.postId, postId),
      eq(squadMembers.userId, session.dbUserId),
      eq(squadMembers.status, "active")
    ),
  });
  if (!leaderRow || leaderRow.role !== "leader") {
    throw new AppError({ status: 403, code: "LEADER_ONLY", message: "仅当前队长可修改群公告与招募状态" });
  }

  const patch: Record<string, unknown> = {};
  if (typeof input.announcement === "string") {
    const ann = input.announcement.trim().slice(0, 280);
    if (ann) {
      const spam = detectSpamOrBrokerText(ann);
      if (spam.flagged) {
        throw new AppError({ status: 422, code: "SPAM_BLOCKED", message: `群公告命中风控词（${spam.matchedTerm}）` });
      }
    }
    patch.announcement = ann;
  }

  if (input.status && ["open", "paused", "closed"].includes(input.status)) {
    if (input.status === "open") {
      const activeCountRows = await db
        .select({ cnt: sql<number>`count(*)::int` })
        .from(squadMembers)
        .where(and(eq(squadMembers.postId, postId), eq(squadMembers.status, "active")));
      const cnt = activeCountRows[0]?.cnt ?? 1;
      patch.status = post.maxMembers > 0 && cnt >= post.maxMembers ? "full" : "open";
    } else {
      patch.status = input.status;
    }
  }

  if (input.joinMode && (input.joinMode === "approval_required" || input.joinMode === "instant_if_eligible")) {
    const locked = post.postType === "payment_help" || post.postType === "oral_proxy";
    patch.joinMode = locked ? "approval_required" : input.joinMode;
  }

  if (Object.keys(patch).length > 0) {
    await db.update(roommatePosts).set(patch).where(eq(roommatePosts.id, postId));
  }

  if (typeof patch.announcement === "string" && patch.announcement) {
    const insertedAnn = await db
      .insert(squadMessages)
      .values({
        postId,
        senderId: null,
        messageType: "system",
        bodyText: `队长更新群公告：${patch.announcement}`,
        cardJson: { event: "announcement_updated" },
      })
      .returning({ id: squadMessages.id });
    squadBus.publish({ type: "announcement_update", postId, announcement: patch.announcement });
    if (insertedAnn[0]?.id) {
      squadBus.publish({ type: "message", postId, messageId: insertedAnn[0].id, senderId: null });
    }
  }

  return getSquadDetail(request, postId);
}

export async function leaveSquad(request: Request, postId: string, transferToUserId?: string) {
  const session = await resolveSession(request);
  if (!session.dbUserId || !session.eduVerified) {
    throw new AppError({ status: 401, code: "EDU_AUTH_REQUIRED", message: "请先完成校邮认证" });
  }
  const viewerId = session.dbUserId;
  const db = await ensureDbReady();
  if (!db) throw new AppError({ status: 503, code: "DATABASE_UNAVAILABLE", message: "数据库暂不可用" });

  const result = await db.transaction(async (tx) => {
    await tx.execute(sql`SELECT id FROM roommate_posts WHERE id = ${postId} FOR UPDATE`);

    const post = await tx.query.roommatePosts.findFirst({ where: eq(roommatePosts.id, postId) });
    if (!post) throw new AppError({ status: 404, code: "POST_NOT_FOUND", message: "小队不存在" });

    const actives = await tx
      .select()
      .from(squadMembers)
      .where(and(eq(squadMembers.postId, postId), eq(squadMembers.status, "active")));

    const mine = actives.find((m) => m.userId === viewerId);
    if (!mine) {
      throw new AppError({ status: 403, code: "NOT_A_MEMBER", message: "您不是该小队当前成员" });
    }

    const plan = planLeaderLeaveTransition(actives, viewerId, transferToUserId);
    await tx
      .update(squadMembers)
      .set({ status: "left" })
      .where(eq(squadMembers.id, mine.id));

    let systemMsgId: number | null = null;
    if (plan.action === "close_squad") {
      await tx.update(roommatePosts).set({ status: "closed" }).where(eq(roommatePosts.id, postId));
      const inserted = await tx
        .insert(squadMessages)
        .values({
          postId,
          senderId: null,
          messageType: "system",
          bodyText: "队长已退出且组内无其他成员，小队已自动归档关闭。",
          cardJson: { event: "squad_closed" },
        })
        .returning({ id: squadMessages.id });
      systemMsgId = inserted[0]?.id ?? null;
    } else {
      if (plan.action === "transfer_leader" && plan.nextLeaderUserId) {
        await tx
          .update(squadMembers)
          .set({ role: "leader" })
          .where(and(eq(squadMembers.postId, postId), eq(squadMembers.userId, plan.nextLeaderUserId)));
        await tx
          .update(roommatePosts)
          .set({ userId: plan.nextLeaderUserId, ...(post.status === "full" ? { status: "open" } : {}) })
          .where(eq(roommatePosts.id, postId));
        const inserted = await tx
          .insert(squadMessages)
          .values({
            postId,
            senderId: null,
            messageType: "system",
            bodyText: "原队长已离组，队长权限已自动顺位交接，空出席位已释放。",
            cardJson: { event: "leader_transferred", nextLeaderUserId: plan.nextLeaderUserId },
          })
          .returning({ id: squadMessages.id });
        systemMsgId = inserted[0]?.id ?? null;
      } else {
        if (post.status === "full") {
          await tx.update(roommatePosts).set({ status: "open" }).where(eq(roommatePosts.id, postId));
        }
        const inserted = await tx
          .insert(squadMessages)
          .values({
            postId,
            senderId: null,
            messageType: "system",
            bodyText: "有成员退出小队，席位已自动释放；该成员曾分享的联系方式卡片已同步失效。",
            cardJson: { event: "member_left", userId: viewerId },
          })
          .returning({ id: squadMessages.id });
        systemMsgId = inserted[0]?.id ?? null;
      }
    }

    return { action: plan.action, nextLeaderUserId: plan.nextLeaderUserId, systemMsgId };
  });

  // Publish AFTER transaction commits so SSE listeners read committed active-member state
  squadBus.publish({ type: "member_update", postId, event: result.action, userId: viewerId });
  if (result.systemMsgId) {
    squadBus.publish({ type: "message", postId, messageId: result.systemMsgId, senderId: null });
  }
  return { ok: true as const, action: result.action, nextLeaderUserId: result.nextLeaderUserId };
}

export async function removeSquadMember(request: Request, postId: string, targetUserId: string) {
  const session = await resolveSession(request);
  if (!session.dbUserId || !session.eduVerified) {
    throw new AppError({ status: 401, code: "EDU_AUTH_REQUIRED", message: "请先完成校邮认证" });
  }
  if (targetUserId === session.dbUserId) {
    throw new AppError({ status: 400, code: "USE_LEAVE_ENDPOINT", message: "退出小队请使用退出按钮" });
  }

  const viewerId = session.dbUserId;
  const db = await ensureDbReady();
  if (!db) throw new AppError({ status: 503, code: "DATABASE_UNAVAILABLE", message: "数据库暂不可用" });

  const result = await db.transaction(async (tx) => {
    await tx.execute(sql`SELECT id FROM roommate_posts WHERE id = ${postId} FOR UPDATE`);
    const post = await tx.query.roommatePosts.findFirst({ where: eq(roommatePosts.id, postId) });
    if (!post) throw new AppError({ status: 404, code: "POST_NOT_FOUND", message: "小队不存在" });

    const leaderRow = await tx.query.squadMembers.findFirst({
      where: and(
        eq(squadMembers.postId, postId),
        eq(squadMembers.userId, viewerId),
        eq(squadMembers.status, "active")
      ),
    });
    if (!leaderRow || leaderRow.role !== "leader") {
      throw new AppError({ status: 403, code: "LEADER_ONLY", message: "仅队长可移除成员" });
    }

    const targetRow = await tx.query.squadMembers.findFirst({
      where: and(
        eq(squadMembers.postId, postId),
        eq(squadMembers.userId, targetUserId),
        eq(squadMembers.status, "active")
      ),
    });
    if (!targetRow) {
      throw new AppError({ status: 404, code: "MEMBER_NOT_FOUND", message: "该成员不在当前小队中" });
    }

    await tx.update(squadMembers).set({ status: "removed" }).where(eq(squadMembers.id, targetRow.id));
    if (post.status === "full") {
      await tx.update(roommatePosts).set({ status: "open" }).where(eq(roommatePosts.id, postId));
    }

    const inserted = await tx
      .insert(squadMessages)
      .values({
        postId,
        senderId: null,
        messageType: "system",
        bodyText: "队长移除了 1 名成员，空出席位已重新开放；其历史联系方式卡片已自动失效。",
        cardJson: { event: "member_removed", userId: targetUserId },
      })
      .returning({ id: squadMessages.id });

    return { removedUserId: targetUserId, systemMsgId: inserted[0]?.id ?? null };
  });

  // Publish AFTER transaction commits so SSE listeners immediately revoke removed member's contact_share cards
  squadBus.publish({ type: "member_update", postId, event: "member_removed", userId: targetUserId });
  if (result.systemMsgId) {
    squadBus.publish({ type: "message", postId, messageId: result.systemMsgId, senderId: null });
  }
  return { ok: true as const, removedUserId: result.removedUserId };
}
