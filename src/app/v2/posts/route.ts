import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { z } from "zod";
import { ensureDb } from "@/lib/db";
import { requireApiKey } from "@/lib/auth";
import { checkUserUsageLimits, recordMonthlyPostUsage } from "@/lib/session";
import { publishPostById } from "@/lib/publishers";
import { resolveUserProjectId } from "@/lib/projects";
import { BoardError, assertAccountNotPaused, resolveCardId } from "@/lib/board";

const CreatePostSchema = z.object({
  post: z.object({
    accountId: z.string().min(1),
    content: z.object({
      text: z.string().default(""),
      mediaUrls: z.array(z.string()).default([]),
      platform: z.enum(["instagram", "facebook"]).optional(),
    }),
    target: z
      .object({
        targetType: z.enum(["instagram", "facebook"]).optional(),
        pageId: z.string().optional(),
        title: z.string().optional(),
        mediaType: z.enum(["post", "reel", "story"]).optional(),
        shareToFeed: z.boolean().optional(),
        altText: z.string().optional(),
        link: z.string().optional(),
      })
      .optional(),
  }),
  scheduledTime: z.string().datetime().optional().nullable(),
  /** Content board card that should follow this post */
  cardId: z.string().optional(),
});

export async function GET(req: NextRequest) {
  const auth = await requireApiKey(req);
  if (!auth.ok) return auth.response;

  const status = req.nextUrl.searchParams.get("status");
  const platform = req.nextUrl.searchParams.get("platform")?.toLowerCase() || null;
  if (platform === "youtube") {
    return NextResponse.json(
      {
        error:
          "YouTube posts and actions are strictly limited to the FlowCrisp web dashboard (https://flowcrisp.com/app) and are excluded from external REST API and MCP access.",
      },
      { status: 403 }
    );
  }
  const projectRef = req.nextUrl.searchParams.get("project")?.trim() || null;
  const limit = Math.min(
    Number(req.nextUrl.searchParams.get("limit") || 50),
    200
  );

  const db = await ensureDb();
  const clauses: string[] = ["user_id = ?", "platform != 'youtube'"];
  const args: (string | number)[] = [auth.userId];

  if (status) {
    clauses.push("status = ?");
    args.push(status);
  }
  if (platform) {
    clauses.push("platform = ?");
    args.push(platform);
  }
  if (projectRef) {
    const projectId = await resolveUserProjectId(auth.userId, projectRef);
    if (!projectId) {
      return NextResponse.json(
        { error: `Project '${projectRef}' not found.` },
        { status: 404 }
      );
    }
    clauses.push(
      "account_id IN (SELECT id FROM social_accounts WHERE user_id = ? AND project_id = ?)"
    );
    args.push(auth.userId, projectId);
  }

  args.push(limit);
  const res = await db.execute({
    sql: `SELECT * FROM posts WHERE ${clauses.join(" AND ")} ORDER BY created_at DESC LIMIT ?`,
    args,
  });

  const items = res.rows.map((r) => ({
    postSubmissionId: String(r.id),
    accountId: String(r.account_id),
    platform: String(r.platform),
    status: String(r.status),
    text: String(r.text),
    mediaUrls: JSON.parse(String(r.media_urls || "[]")),
    target: JSON.parse(String(r.target_config || "{}")),
    scheduledTime: r.scheduled_time ? String(r.scheduled_time) : null,
    publishedAt: r.published_at ? String(r.published_at) : null,
    publicUrl: r.public_url ? String(r.public_url) : null,
    errorMessage: r.error_message ? String(r.error_message) : null,
    createdAt: String(r.created_at),
  }));

  return NextResponse.json({ items });
}

export async function POST(req: NextRequest) {
  const auth = await requireApiKey(req);
  if (!auth.ok) return auth.response;

  try {
    const usage = await checkUserUsageLimits(auth.userId);
    if (!usage.canCreatePost) {
      return NextResponse.json(
        {
          error: `Monthly post limit reached (${usage.postsThisMonth}/${usage.plan.maxPostsPerMonth} on ${usage.plan.name}). Upgrade your plan to continue.`,
        },
        { status: 402 }
      );
    }

    const raw = await req.json();
    const parsed = CreatePostSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid request payload",
          details: parsed.error.flatten(),
        },
        { status: 400 }
      );
    }

    const { post, scheduledTime } = parsed.data;
    const db = await ensureDb();

    const acctRes = await db.execute({
      sql: "SELECT id, platform FROM social_accounts WHERE id = ? AND user_id = ? LIMIT 1",
      args: [post.accountId, auth.userId],
    });

    if (acctRes.rows.length === 0) {
      return NextResponse.json(
        {
          error: `Account '${post.accountId}' not found for your user. Fetch valid IDs from GET /v2/users/me/accounts.`,
        },
        { status: 404 }
      );
    }

    const platform = String(acctRes.rows[0].platform);
    const postId = crypto.randomUUID();
    const now = new Date().toISOString();

    // Per YouTube API Services Developer Policies Section III.I.15:
    // External REST API and MCP requests are strictly blocked from accessing or targeting YouTube.
    if (platform === "youtube") {
      return NextResponse.json(
        {
          error:
            "YouTube publishing and scheduling are exclusively available directly inside the FlowCrisp web dashboard (https://flowcrisp.com/app) and are excluded from external REST API and MCP access.",
        },
        { status: 403 }
      );
    }

    await assertAccountNotPaused(auth.userId, post.accountId);
    const cardId = await resolveCardId(auth.userId, parsed.data.cardId);

    const isFutureSchedule =
      Boolean(scheduledTime) &&
      new Date(scheduledTime!).getTime() > Date.now() + 5000;

    await db.execute({
      sql: `INSERT INTO posts (
              id, user_id, account_id, platform, status, text, media_urls, target_config,
              scheduled_time, created_at, updated_at, card_id
            ) VALUES (?, ?, ?, ?, 'scheduled', ?, ?, ?, ?, ?, ?, ?)`,
      args: [
        postId,
        auth.userId,
        post.accountId,
        platform,
        post.content.text,
        JSON.stringify(post.content.mediaUrls),
        JSON.stringify(post.target || {}),
        scheduledTime || null,
        now,
        now,
        cardId,
      ],
    });
    await recordMonthlyPostUsage(auth.userId, 1);

    if (isFutureSchedule) {
      return NextResponse.json(
        {
          postSubmissionId: postId,
          status: "scheduled",
          scheduledTime,
        },
        { status: 201 }
      );
    }

    const outcome = await publishPostById(postId);
    return NextResponse.json(
      {
        postSubmissionId: outcome.postSubmissionId,
        status: outcome.status,
        publicUrl: outcome.publicUrl || null,
        errorMessage: outcome.errorMessage || null,
      },
      { status: outcome.status === "published" ? 201 : 202 }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to create post" },
      { status: err instanceof BoardError ? err.status : 500 }
    );
  }
}
