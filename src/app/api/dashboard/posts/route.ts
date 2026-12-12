import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { ensureDb } from "@/lib/db";
import { checkUserUsageLimits, getCurrentUser } from "@/lib/session";
import { publishPostById } from "@/lib/publishers";

export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const status = req.nextUrl.searchParams.get("status");
  const db = await ensureDb();

  const res =
    status && status !== "all"
      ? await db.execute({
          sql: `SELECT p.*, a.username as account_username, a.fullname as account_fullname
                FROM posts p
                LEFT JOIN social_accounts a ON a.id = p.account_id
                WHERE p.user_id = ? AND p.status = ?
                ORDER BY p.created_at DESC
                LIMIT 100`,
          args: [user.id, status],
        })
      : await db.execute({
          sql: `SELECT p.*, a.username as account_username, a.fullname as account_fullname
                FROM posts p
                LEFT JOIN social_accounts a ON a.id = p.account_id
                WHERE p.user_id = ?
                ORDER BY p.created_at DESC
                LIMIT 100`,
          args: [user.id],
        });

  const items = res.rows.map((r) => ({
    id: String(r.id),
    accountId: String(r.account_id),
    accountUsername: r.account_username ? String(r.account_username) : "",
    accountFullname: r.account_fullname ? String(r.account_fullname) : "Unknown",
    platform: String(r.platform),
    status: String(r.status),
    text: String(r.text),
    mediaUrls: JSON.parse(String(r.media_urls || "[]")),
    target: JSON.parse(String(r.target_config || "{}")),
    scheduledTime: r.scheduled_time ? String(r.scheduled_time) : null,
    publishedAt: r.published_at ? String(r.published_at) : null,
    publicUrl: r.public_url ? String(r.public_url) : null,
    errorMessage: r.error_message ? String(r.error_message) : null,
    retryCount: Number(r.retry_count || 0),
    createdAt: String(r.created_at),
  }));

  return NextResponse.json({ items });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const usage = await checkUserUsageLimits(user.id);
    if (!usage.canCreatePost) {
      return NextResponse.json(
        {
          error: `Monthly post limit reached (${usage.postsThisMonth}/${usage.plan.maxPostsPerMonth} on ${usage.plan.name}). Upgrade your plan to continue.`,
        },
        { status: 402 }
      );
    }

    const body = (await req.json()) as {
      accountIds?: string[];
      text?: string;
      platformTexts?: Record<string, string>;
      mediaUrls?: string[];
      scheduledTime?: string | null;
      target?: Record<string, unknown>;
    };

    if (!body.accountIds || body.accountIds.length === 0) {
      return NextResponse.json(
        { error: "Select at least one connected social account." },
        { status: 400 }
      );
    }

    const uniqueAccountIds = Array.from(new Set(body.accountIds.map(String)));
    const remainingPosts = usage.plan.maxPostsPerMonth - usage.postsThisMonth;
    if (uniqueAccountIds.length > remainingPosts) {
      return NextResponse.json(
        {
          error: `Monthly post limit would be exceeded: you selected ${uniqueAccountIds.length} account(s) but have ${Math.max(0, remainingPosts)} post(s) remaining this month (${usage.postsThisMonth}/${usage.plan.maxPostsPerMonth} on ${usage.plan.name}). Upgrade your plan to continue.`,
        },
        { status: 402 }
      );
    }

    const db = await ensureDb();
    const now = new Date().toISOString();
    const scheduledTime = body.scheduledTime || null;
    const isFuture =
      Boolean(scheduledTime) &&
      new Date(scheduledTime!).getTime() > Date.now() + 5000;

    const created: Array<{
      id: string;
      accountId: string;
      platform: string;
      status: string;
      publicUrl?: string;
      errorMessage?: string;
    }> = [];

    for (const accountId of uniqueAccountIds) {
      const acctRes = await db.execute({
        sql: "SELECT id, platform FROM social_accounts WHERE id = ? AND user_id = ? LIMIT 1",
        args: [accountId, user.id],
      });
      if (acctRes.rows.length === 0) continue;

      const platform = String(acctRes.rows[0].platform);
      const postId = crypto.randomUUID();
      const rawTarget = (body.target || {}) as Record<string, unknown>;
      const platformTarget: Record<string, unknown> = { ...rawTarget };
      if (platform === "facebook" && rawTarget.fbTitle) {
        platformTarget.title = rawTarget.fbTitle;
      }
      const resolvedText =
        body.platformTexts && typeof body.platformTexts[platform] === "string"
          ? body.platformTexts[platform]
          : body.text || "";

      await db.execute({
        sql: `INSERT INTO posts (
                id, user_id, account_id, platform, status, text, media_urls, target_config,
                scheduled_time, created_at, updated_at
              ) VALUES (?, ?, ?, ?, 'scheduled', ?, ?, ?, ?, ?, ?)`,
        args: [
          postId,
          user.id,
          accountId,
          platform,
          resolvedText,
          JSON.stringify(body.mediaUrls || []),
          JSON.stringify(platformTarget),
          scheduledTime,
          now,
          now,
        ],
      });

      if (isFuture) {
        created.push({ id: postId, accountId, platform, status: "scheduled" });
      } else {
        const outcome = await publishPostById(postId);
        created.push({
          id: postId,
          accountId,
          platform,
          status: outcome.status,
          publicUrl: outcome.publicUrl,
          errorMessage: outcome.errorMessage,
        });
      }
    }

    return NextResponse.json({ ok: true, items: created }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to create post" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await req.json()) as {
    id?: string;
    action?: string;
    text?: string;
    title?: string;
    scheduledTime?: string | null;
  };
  if (!body.id) {
    return NextResponse.json({ error: "Missing post id" }, { status: 400 });
  }

  const db = await ensureDb();
  const check = await db.execute({
    sql: "SELECT id, status, scheduled_time, platform, text, target_config FROM posts WHERE id = ? AND user_id = ? LIMIT 1",
    args: [body.id, user.id],
  });
  if (check.rows.length === 0) {
    return NextResponse.json({ error: "Post not found" }, { status: 404 });
  }

  const row = check.rows[0];
  const now = new Date().toISOString();

  if (body.action === "edit") {
    const currentStatus = String(row.status);
    if (currentStatus === "published" || currentStatus === "publishing") {
      return NextResponse.json(
        { error: "Cannot edit a post that is already publishing or published." },
        { status: 409 }
      );
    }

    const nextText =
      typeof body.text === "string" ? body.text : String(row.text || "");
    const nextScheduledTime =
      body.scheduledTime === undefined
        ? row.scheduled_time
          ? String(row.scheduled_time)
          : null
        : body.scheduledTime
        ? new Date(body.scheduledTime).toISOString()
        : null;

    if (
      body.scheduledTime &&
      Number.isNaN(new Date(body.scheduledTime).getTime())
    ) {
      return NextResponse.json(
        { error: "Invalid scheduledTime format." },
        { status: 400 }
      );
    }

    let targetObj: Record<string, unknown> = {};
    try {
      targetObj = JSON.parse(String(row.target_config || "{}"));
    } catch {
      targetObj = {};
    }
    if (typeof body.title === "string") {
      targetObj.title = body.title.trim() || undefined;
    }

    // If a failed post is rescheduled to a future time, reset it to 'scheduled'
    const nextStatus =
      currentStatus === "failed" &&
      nextScheduledTime &&
      new Date(nextScheduledTime).getTime() > Date.now()
        ? "scheduled"
        : currentStatus;

    await db.execute({
      sql: `UPDATE posts
            SET text = ?, target_config = ?, scheduled_time = ?, status = ?, error_message = NULL, updated_at = ?
            WHERE id = ? AND user_id = ?`,
      args: [
        nextText,
        JSON.stringify(targetObj),
        nextScheduledTime,
        nextStatus,
        now,
        body.id,
        user.id,
      ],
    });

    return NextResponse.json({
      ok: true,
      post: {
        id: body.id,
        status: nextStatus,
        text: nextText,
        target: targetObj,
        scheduledTime: nextScheduledTime,
      },
    });
  }

  if (body.action === "approve") {
    const scheduledTime = row.scheduled_time ? String(row.scheduled_time) : null;
    const isFuture =
      Boolean(scheduledTime) &&
      new Date(scheduledTime!).getTime() > Date.now() + 5000;

    await db.execute({
      sql: "UPDATE posts SET status = 'scheduled', updated_at = ? WHERE id = ? AND user_id = ?",
      args: [now, body.id, user.id],
    });

    if (isFuture) {
      return NextResponse.json({
        ok: true,
        outcome: {
          postSubmissionId: body.id,
          status: "scheduled",
          scheduledTime,
        },
      });
    }

    const outcome = await publishPostById(body.id);
    return NextResponse.json({ ok: true, outcome });
  }

  if (body.action === "approve_publish_now" || body.action === "publish_now" || body.action === "retry") {
    if (String(row.status) === "pending_approval") {
      await db.execute({
        sql: "UPDATE posts SET status = 'scheduled', updated_at = ? WHERE id = ? AND user_id = ?",
        args: [now, body.id, user.id],
      });
    }
    const outcome = await publishPostById(body.id);
    return NextResponse.json({ ok: true, outcome });
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}

export async function DELETE(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const id = req.nextUrl.searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Missing post id" }, { status: 400 });
  }
  const db = await ensureDb();
  await db.execute({
    sql: "DELETE FROM posts WHERE id = ? AND user_id = ?",
    args: [id, user.id],
  });
  return NextResponse.json({ ok: true });
}
