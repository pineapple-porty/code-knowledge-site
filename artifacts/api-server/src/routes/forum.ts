import { getAuth } from "@clerk/express";
import {
  CreateForumPostBody,
  CreateForumPostResponse,
  CreateForumReplyBody,
  CreateForumReplyParams,
  CreateForumReplyResponse,
  GetForumThreadParams,
  GetForumThreadResponse,
  ListForumPostsQueryParams,
  ListForumPostsResponse,
  UpdateForumThreadParams,
  UpdateForumThreadBody,
  UpdateForumThreadResponse,
  DeleteForumThreadParams,
  UpdateForumReplyParams,
  UpdateForumReplyBody,
  UpdateForumReplyResponse,
  DeleteForumReplyParams,
} from "@workspace/api-zod";
import { db, forumPosts, messages, userProfiles, users } from "@workspace/db";
import { and, count, desc, eq, sql } from "drizzle-orm";
import { Router, type IRouter, type Request, type Response } from "express";
import { isAdminUser } from "../lib/admin";

const router: IRouter = Router();

async function requireAdmin(req: Request, res: Response): Promise<boolean> {
  const { userId } = getAuth(req);
  if (!userId) {
    res.status(401).json({ error: "Sign in required." });
    return false;
  }
  if (!(await isAdminUser(userId))) {
    res.status(403).json({ error: "Administrator access required." });
    return false;
  }
  return true;
}

async function ensureForumUser(clerkUserId: string): Promise<string> {
  const [profile] = await db
    .select({ displayName: userProfiles.displayName })
    .from(userProfiles)
    .where(eq(userProfiles.clerkUserId, clerkUserId))
    .limit(1);

  await db
    .insert(users)
    .values({
      clerkUserId,
      displayName: profile?.displayName ?? "Member",
    })
    .onConflictDoNothing();

  const [user] = await db
    .select({ displayName: users.displayName })
    .from(users)
    .where(eq(users.clerkUserId, clerkUserId))
    .limit(1);

  return user?.displayName ?? "Member";
}

router.get("/forum/posts", async (req, res): Promise<void> => {
  const query = ListForumPostsQueryParams.safeParse({
    boardSlug: req.query.boardSlug,
  });
  if (!query.success) {
    res.status(400).json({ error: "Choose a valid forum board." });
    return;
  }

  const rows = await db
    .select({
      id: forumPosts.id,
      boardSlug: forumPosts.boardSlug,
      title: forumPosts.title,
      content: forumPosts.content,
      authorName: users.displayName,
      createdAt: forumPosts.createdAt,
      lastActivityAt: sql<Date>`greatest(
        ${forumPosts.createdAt},
        coalesce(max(${messages.createdAt}), ${forumPosts.createdAt})
      )`,
      replyCount: count(messages.id),
    })
    .from(forumPosts)
    .innerJoin(users, eq(forumPosts.ownerUserId, users.clerkUserId))
    .leftJoin(messages, eq(messages.forumPostId, forumPosts.id))
    .where(
      query.data.boardSlug
        ? eq(forumPosts.boardSlug, query.data.boardSlug)
        : undefined,
    )
    .groupBy(
      forumPosts.id,
      forumPosts.boardSlug,
      forumPosts.title,
      forumPosts.content,
      forumPosts.createdAt,
      users.displayName,
    )
    .orderBy(
      desc(sql`greatest(
        ${forumPosts.createdAt},
        coalesce(max(${messages.createdAt}), ${forumPosts.createdAt})
      )`),
    )
    .limit(50);

  res.json(
    ListForumPostsResponse.parse(
      rows.map((row) => ({
        id: row.id,
        boardSlug: row.boardSlug,
        title: row.title,
        excerpt:
          row.content.length > 240
            ? `${row.content.slice(0, 240).trimEnd()}…`
            : row.content,
        authorName: row.authorName,
        createdAt: row.createdAt,
        lastActivityAt: row.lastActivityAt,
        replyCount: row.replyCount,
      })),
    ),
  );
});

router.get("/forum/posts/:postId", async (req, res): Promise<void> => {
  const params = GetForumThreadParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Invalid forum post id." });
    return;
  }

  const [post] = await db
    .select({
      id: forumPosts.id,
      boardSlug: forumPosts.boardSlug,
      title: forumPosts.title,
      content: forumPosts.content,
      authorName: users.displayName,
      createdAt: forumPosts.createdAt,
    })
    .from(forumPosts)
    .innerJoin(users, eq(forumPosts.ownerUserId, users.clerkUserId))
    .where(eq(forumPosts.id, params.data.postId))
    .limit(1);

  if (!post) {
    res.status(404).json({ error: "Forum post not found." });
    return;
  }

  const replies = await db
    .select({
      id: messages.id,
      content: messages.content,
      authorName: users.displayName,
      createdAt: messages.createdAt,
    })
    .from(messages)
    .innerJoin(users, eq(messages.ownerUserId, users.clerkUserId))
    .where(eq(messages.forumPostId, post.id))
    .orderBy(messages.createdAt)
    .limit(200);

  res.json(GetForumThreadResponse.parse({ post, messages: replies }));
});

router.post("/forum/posts", async (req, res): Promise<void> => {
  const { userId } = getAuth(req);
  if (!userId) {
    res.status(401).json({ error: "Sign in to create a post." });
    return;
  }

  const parsed = CreateForumPostBody.safeParse({
    ...req.body,
    title: typeof req.body?.title === "string" ? req.body.title.trim() : req.body?.title,
    content:
      typeof req.body?.content === "string"
        ? req.body.content.trim()
        : req.body?.content,
  });
  if (!parsed.success) {
    req.log.warn(
      { issueCount: parsed.error.issues.length },
      "Rejected invalid forum post",
    );
    res.status(400).json({ error: "Add a title and post content before submitting." });
    return;
  }

  await ensureForumUser(userId);
  const [post] = await db
    .insert(forumPosts)
    .values({
      boardSlug: parsed.data.boardSlug,
      ownerUserId: userId,
      title: parsed.data.title,
      content: parsed.data.content,
    })
    .returning({ id: forumPosts.id });

  res.status(201).json(CreateForumPostResponse.parse({ id: post.id }));
});

router.post(
  "/forum/posts/:postId/messages",
  async (req, res): Promise<void> => {
    const { userId } = getAuth(req);
    if (!userId) {
      res.status(401).json({ error: "Sign in to reply." });
      return;
    }

    const params = CreateForumReplyParams.safeParse(req.params);
    if (!params.success) {
      res.status(400).json({ error: "Invalid forum post id." });
      return;
    }

    const parsed = CreateForumReplyBody.safeParse({
      ...req.body,
      content:
        typeof req.body?.content === "string"
          ? req.body.content.trim()
          : req.body?.content,
    });
    if (!parsed.success) {
      req.log.warn(
        { issueCount: parsed.error.issues.length },
        "Rejected invalid forum reply",
      );
      res.status(400).json({ error: "Enter a reply before submitting." });
      return;
    }

    const [post] = await db
      .select({ id: forumPosts.id })
      .from(forumPosts)
      .where(eq(forumPosts.id, params.data.postId))
      .limit(1);
    if (!post) {
      res.status(404).json({ error: "Forum post not found." });
      return;
    }

    const authorName = await ensureForumUser(userId);
    const [reply] = await db
      .insert(messages)
      .values({
        forumPostId: post.id,
        ownerUserId: userId,
        content: parsed.data.content,
      })
      .returning({
        id: messages.id,
        content: messages.content,
        createdAt: messages.createdAt,
      });

    res
      .status(201)
      .json(CreateForumReplyResponse.parse({ ...reply, authorName }));
  },
);

router.patch("/forum/posts/:postId", async (req, res): Promise<void> => {
  if (!(await requireAdmin(req, res))) return;
  const params = UpdateForumThreadParams.safeParse(req.params);
  const input = UpdateForumThreadBody.safeParse({
    title: typeof req.body?.title === "string" ? req.body.title.trim() : req.body?.title,
    content: typeof req.body?.content === "string" ? req.body.content.trim() : req.body?.content,
  });
  if (!params.success || !input.success) {
    res.status(400).json({ error: "Enter a valid thread title and post." });
    return;
  }
  const [post] = await db.update(forumPosts)
    .set({ ...input.data, updatedAt: new Date() })
    .where(eq(forumPosts.id, params.data.postId)).returning({ id: forumPosts.id });
  if (!post) {
    res.status(404).json({ error: "Forum thread not found." });
    return;
  }
  res.json(UpdateForumThreadResponse.parse(post));
});

router.delete("/forum/posts/:postId", async (req, res): Promise<void> => {
  if (!(await requireAdmin(req, res))) return;
  const params = DeleteForumThreadParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Invalid forum post id." });
    return;
  }
  const [post] = await db.delete(forumPosts)
    .where(eq(forumPosts.id, params.data.postId)).returning({ id: forumPosts.id });
  if (!post) {
    res.status(404).json({ error: "Forum thread not found." });
    return;
  }
  res.status(204).end();
});

router.patch("/forum/posts/:postId/messages/:messageId", async (req, res): Promise<void> => {
  if (!(await requireAdmin(req, res))) return;
  const params = UpdateForumReplyParams.safeParse(req.params);
  const input = UpdateForumReplyBody.safeParse({
    content: typeof req.body?.content === "string" ? req.body.content.trim() : req.body?.content,
  });
  if (!params.success || !input.success) {
    res.status(400).json({ error: "Enter valid reply content." });
    return;
  }
  const [message] = await db.update(messages)
    .set({ ...input.data, updatedAt: new Date() })
    .where(and(eq(messages.id, params.data.messageId), eq(messages.forumPostId, params.data.postId)))
    .returning({ id: messages.id });
  if (!message) {
    res.status(404).json({ error: "Forum reply not found." });
    return;
  }
  res.json(UpdateForumReplyResponse.parse(message));
});

router.delete("/forum/posts/:postId/messages/:messageId", async (req, res): Promise<void> => {
  if (!(await requireAdmin(req, res))) return;
  const params = DeleteForumReplyParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Invalid forum reply id." });
    return;
  }
  const [message] = await db.delete(messages)
    .where(and(eq(messages.id, params.data.messageId), eq(messages.forumPostId, params.data.postId)))
    .returning({ id: messages.id });
  if (!message) {
    res.status(404).json({ error: "Forum reply not found." });
    return;
  }
  res.status(204).end();
});

export default router;
