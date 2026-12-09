import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { ensureDb } from "@/lib/db";
import { checkUserUsageLimits, getCurrentUser } from "@/lib/session";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = await ensureDb();
  const res = await db.execute({
    sql: `SELECT id, platform, external_id, parent_account_id, username, fullname, avatar_url, token_expires_at, created_at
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
    const id = crypto.randomUUID();
    const now = new Date().toISOString();

    await db.execute({
      sql: `INSERT INTO social_accounts (
              id, user_id, platform, external_id, username, fullname, access_token, refresh_token, metadata, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, '{}', ?, ?)
            ON CONFLICT(user_id, platform, external_id) DO UPDATE SET
              username = excluded.username,
              fullname = excluded.fullname,
              access_token = excluded.access_token,
              refresh_token = COALESCE(excluded.refresh_token, social_accounts.refresh_token),
              updated_at = excluded.updated_at`,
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
  await db.execute({
    sql: "DELETE FROM social_accounts WHERE id = ? AND user_id = ?",
    args: [id, user.id],
  });
  return NextResponse.json({ ok: true });
}
