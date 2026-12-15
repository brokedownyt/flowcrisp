import { NextRequest, NextResponse } from "next/server";
import { ensureDb } from "@/lib/db";
import { requireApiKey } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const auth = await requireApiKey(req);
  if (!auth.ok) return auth.response;

  const platform = req.nextUrl.searchParams.get("platform")?.toLowerCase() || null;
  if (platform === "youtube") {
    return NextResponse.json(
      {
        error:
          "YouTube accounts and actions are strictly limited to the FlowCrisp web dashboard (https://flowcrisp.com/app) and are excluded from external REST API and MCP access.",
      },
      { status: 403 }
    );
  }

  const db = await ensureDb();

  const res = platform
    ? await db.execute({
        sql: `SELECT id, platform, external_id, parent_account_id, username, fullname, avatar_url, created_at
              FROM social_accounts
              WHERE user_id = ? AND platform = ? AND platform != 'youtube'
              ORDER BY created_at DESC`,
        args: [auth.userId, platform],
      })
    : await db.execute({
        sql: `SELECT id, platform, external_id, parent_account_id, username, fullname, avatar_url, created_at
              FROM social_accounts
              WHERE user_id = ? AND platform != 'youtube'
              ORDER BY created_at DESC`,
        args: [auth.userId],
      });

  const items = res.rows.map((r) => {
    const plat = String(r.platform);
    return {
      id: String(r.id),
      platform: plat,
      externalId: String(r.external_id),
      parentAccountId: r.parent_account_id ? String(r.parent_account_id) : null,
      username: String(r.username),
      fullname: String(r.fullname),
      avatarUrl: r.avatar_url ? String(r.avatar_url) : null,
      createdAt: String(r.created_at),
    };
  });

  return NextResponse.json({ items });
}
