import { NextRequest, NextResponse } from "next/server";
import { ensureDb } from "@/lib/db";
import { requireApiKey } from "@/lib/auth";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ accountId: string }> }
) {
  const auth = await requireApiKey(req);
  if (!auth.ok) return auth.response;

  const { accountId } = await context.params;
  const db = await ensureDb();

  const res = await db.execute({
    sql: `SELECT id, platform, external_id, username, fullname, avatar_url
          FROM social_accounts
          WHERE user_id = ? AND (parent_account_id = ? OR (id = ? AND platform = 'facebook'))`,
    args: [auth.userId, accountId, accountId],
  });

  const items = res.rows.map((r) => ({
    id: String(r.external_id),
    accountId: String(r.id),
    platform: String(r.platform),
    name: String(r.fullname),
    username: String(r.username),
    avatarUrl: r.avatar_url ? String(r.avatar_url) : null,
  }));

  return NextResponse.json({ items });
}
