import { NextRequest, NextResponse } from "next/server";
import { ensureDb } from "@/lib/db";
import { requireApiKey } from "@/lib/auth";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ postSubmissionId: string }> }
) {
  const auth = await requireApiKey(req);
  if (!auth.ok) return auth.response;

  const { postSubmissionId } = await context.params;
  const db = await ensureDb();
  const res = await db.execute({
    sql: "SELECT * FROM posts WHERE id = ? AND user_id = ? LIMIT 1",
    args: [postSubmissionId, auth.userId],
  });

  if (res.rows.length === 0) {
    return NextResponse.json({ error: "Post not found" }, { status: 404 });
  }

  const r = res.rows[0];
  if (String(r.platform) === "youtube") {
    return NextResponse.json(
      {
        error:
          "YouTube posts are exclusively available inside the FlowCrisp web dashboard (https://flowcrisp.com/app) and are excluded from external REST API access.",
      },
      { status: 403 }
    );
  }
  return NextResponse.json({
    postSubmissionId: String(r.id),
    accountId: String(r.account_id),
    platform: String(r.platform),
    status: String(r.status),
    text: String(r.text),
    mediaUrls: JSON.parse(String(r.media_urls || "[]")),
    target: JSON.parse(String(r.target_config || "{}")),
    scheduledTime: r.scheduled_time ? String(r.scheduled_time) : null,
    publishedAt: r.published_at ? String(r.published_at) : null,
    externalPostId: r.external_post_id ? String(r.external_post_id) : null,
    publicUrl: r.public_url ? String(r.public_url) : null,
    errorMessage: r.error_message ? String(r.error_message) : null,
    createdAt: String(r.created_at),
  });
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ postSubmissionId: string }> }
) {
  const auth = await requireApiKey(req);
  if (!auth.ok) return auth.response;

  const { postSubmissionId } = await context.params;
  const db = await ensureDb();
  const check = await db.execute({
    sql: "SELECT platform FROM posts WHERE id = ? AND user_id = ? LIMIT 1",
    args: [postSubmissionId, auth.userId],
  });
  if (check.rows.length > 0 && String(check.rows[0].platform) === "youtube") {
    return NextResponse.json(
      {
        error:
          "YouTube posts can only be managed inside the FlowCrisp web dashboard (https://flowcrisp.com/app).",
      },
      { status: 403 }
    );
  }
  await db.execute({
    sql: "DELETE FROM posts WHERE id = ? AND user_id = ? AND platform != 'youtube'",
    args: [postSubmissionId, auth.userId],
  });

  return NextResponse.json({ deleted: true, postSubmissionId });
}
