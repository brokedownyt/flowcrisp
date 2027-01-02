import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { ensureDb } from "@/lib/db";
import { resolveUserProjectId } from "@/lib/projects";
import { checkUserUsageLimits, getCurrentUser } from "@/lib/session";
import { deleteAccountMetrics } from "@/lib/growth";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = await ensureDb();
  const res = await db.execute({
    sql: `SELECT id, platform, external_id, parent_account_id, username, fullname, avatar_url, token_expires_at, created_at, reconnected_at, project_id
          FROM social_accounts
          WHERE user_id = ?
          ORDER BY created_at DESC`,
    args: [user.id],
  });

  const items = res.rows.map((r) => ({
    id: String(r.id),
    platform: String(r.platform),
    externalId: String(r.external_id),
    parentAccountId: r.parent_account_id ? String(r.parent_account_id) : null,
    username: String(r.username),
    fullname: String(r.fullname),
    avatarUrl: r.avatar_url ? String(r.avatar_url) : null,
    tokenExpiresAt: r.token_expires_at ? String(r.token_expires_at) : null,
    createdAt: String(r.created_at),
    reconnectedAt: r.reconnected_at ? String(r.reconnected_at) : null,
    projectId: r.project_id ? String(r.project_id) : null,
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
    if (!usage.canAddAccount) {
      return NextResponse.json(
        {
          error: `Account limit reached (${usage.accountsUsed}/${usage.plan.maxAccounts} on ${usage.plan.name}). Upgrade your plan to connect more accounts.`,
        },
        { status: 402 }
      );
    }

    const body = (await req.json()) as {
      platform?: string;
      externalId?: string;
      username?: string;
      fullname?: string;
      accessToken?: string;
      refreshToken?: string;
      projectId?: string | null;
    };

    if (
      !body.platform ||
      !["instagram", "facebook", "youtube"].includes(body.platform)
    ) {
      return NextResponse.json(
        { error: "Platform must be instagram, facebook, or youtube" },
        { status: 400 }
      );
    }

    if (!body.externalId?.trim() || !body.accessToken?.trim()) {
      return NextResponse.json(
        { error: "External ID and Access Token are required." },
        { status: 400 }
      );
    }

    const db = await ensureDb();
    const projectId = await resolveUserProjectId(user.id, body.projectId);
    const id = crypto.randomUUID();
    const now = new Date().toISOString();

    await db.execute({
      sql: `INSERT INTO social_accounts (
              id, user_id, platform, external_id, username, fullname, access_token, refresh_token, metadata, created_at, updated_at, project_id
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, '{}', ?, ?, ?)
            ON CONFLICT(user_id, platform, external_id) DO UPDATE SET
              username = excluded.username,
              fullname = excluded.fullname,
              access_token = excluded.access_token,
              refresh_token = COALESCE(excluded.refresh_token, social_accounts.refresh_token),
              project_id = COALESCE(social_accounts.project_id, excluded.project_id),
              updated_at = excluded.updated_at,
              reconnected_at = excluded.updated_at`,
      args: [
        id,
        user.id,
        body.platform,
        body.externalId.trim(),
        (body.username || body.externalId).trim(),
        (body.fullname || body.username || body.externalId).trim(),
        body.accessToken.trim(),
        body.refreshToken?.trim() || null,
        now,
        now,
        projectId,
      ],
    });

    return NextResponse.json({ ok: true, id }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to save account" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const id = req.nextUrl.searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Missing account id" }, { status: 400 });
  }
  const db = await ensureDb();

  const acctRes = await db.execute({
    sql: "SELECT id, platform, access_token, refresh_token FROM social_accounts WHERE id = ? AND user_id = ? LIMIT 1",
    args: [id, user.id],
  });
  const acct = acctRes.rows[0];
  const platform = acct ? String(acct.platform) : null;

  if (platform === "youtube") {
    const tokenToRevoke = String(acct.refresh_token || acct.access_token || "").trim();
    if (tokenToRevoke) {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 3000);
        await fetch(
          `https://oauth2.googleapis.com/revoke?token=${encodeURIComponent(tokenToRevoke)}`,
          { method: "POST", signal: controller.signal }
        );
        clearTimeout(timer);
      } catch {
        // Non-fatal: token may already be revoked or expired
      }
    }
  }

  await db.execute({
    sql: "DELETE FROM social_accounts WHERE id = ? AND user_id = ?",
    args: [id, user.id],
  });
  if (acct) await deleteAccountMetrics(id);

  if (platform === "youtube") {
    // Per YouTube API Services Developer Policies (Sections III.D.2.c & III.E.4.g):
    // Immediately purge all locally stored YouTube post records and cached research data
    // associated with this disconnected channel/user (well within the 7-calendar-day limit).
    await db.execute({
      sql: "DELETE FROM posts WHERE account_id = ? AND user_id = ? AND platform = 'youtube'",
      args: [id, user.id],
    });

    const remainingYt = await db.execute({
      sql: "SELECT COUNT(*) as c FROM social_accounts WHERE user_id = ? AND platform = 'youtube'",
      args: [user.id],
    });
    if (Number(remainingYt.rows[0]?.c || 0) === 0) {
      await db.execute({
        sql: "DELETE FROM youtube_research_history WHERE user_id = ?",
        args: [user.id],
      });
      // Note: youtube_research_usage is a non-PII daily billing counter (no YouTube API data)
      // and is intentionally retained so disconnecting/reconnecting cannot reset daily limits.
    }
  }

  return NextResponse.json({
    ok: true,
    purgedYouTubeData: platform === "youtube",
  });
}

export async function PATCH(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = (await req.json().catch(() => ({}))) as {
    id?: string;
    projectId?: string | null;
  };
  if (!body.id) {
    return NextResponse.json({ error: "Missing account id" }, { status: 400 });
  }
  let projectId: string | null = null;
  if (body.projectId) {
    projectId = await resolveUserProjectId(user.id, body.projectId);
    if (!projectId) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }
  }
  const db = await ensureDb();
  await db.execute({
    sql: "UPDATE social_accounts SET project_id = ?, updated_at = ? WHERE id = ? AND user_id = ?",
    args: [projectId, new Date().toISOString(), body.id, user.id],
  });
  return NextResponse.json({ ok: true });
}
