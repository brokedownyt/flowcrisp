import { NextRequest, NextResponse } from "next/server";
import { ensureDb } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { generateUniqueProjectSlug, sanitizeProjectColor } from "@/lib/projects";
import { deleteProjectBoard } from "@/lib/board";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const db = await ensureDb();

  const res = await db.execute({
    sql: `SELECT id, name, slug, color, description, created_at, updated_at
          FROM social_projects WHERE user_id = ? ORDER BY created_at ASC`,
    args: [user.id],
  });
  const accs = await db.execute({
    sql: "SELECT project_id, platform FROM social_accounts WHERE user_id = ?",
    args: [user.id],
  });
  const stats = new Map<string, { count: number; platforms: Set<string> }>();
  let unassigned = 0;
  for (const a of accs.rows) {
    if (!a.project_id) {
      unassigned++;
      continue;
    }
    const k = String(a.project_id);
    const s = stats.get(k) || { count: 0, platforms: new Set<string>() };
    s.count++;
    s.platforms.add(String(a.platform));
    stats.set(k, s);
  }
  const items = res.rows.map((r) => {
    const s = stats.get(String(r.id));
    return {
      id: String(r.id),
      name: String(r.name),
      slug: String(r.slug),
      color: String(r.color),
      description: String(r.description || ""),
      accountCount: s?.count || 0,
      platforms: s ? Array.from(s.platforms) : [],
      createdAt: String(r.created_at),
      updatedAt: String(r.updated_at),
    };
  });
  return NextResponse.json({ items, unassignedCount: unassigned });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = (await req.json().catch(() => ({}))) as {
    name?: string;
    color?: string;
    description?: string;
  };
  const name = (body.name || "").trim().slice(0, 60);
  if (!name) return NextResponse.json({ error: "Project name is required." }, { status: 400 });

  const db = await ensureDb();
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  const slug = await generateUniqueProjectSlug(user.id, name);
  await db.execute({
    sql: `INSERT INTO social_projects (id, user_id, name, slug, color, description, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    args: [id, user.id, name, slug, sanitizeProjectColor(body.color), (body.description || "").trim().slice(0, 300), now, now],
  });
  return NextResponse.json({ ok: true, id, slug }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = (await req.json().catch(() => ({}))) as {
    id?: string;
    name?: string;
    color?: string;
    description?: string;
  };
  if (!body.id) return NextResponse.json({ error: "Missing project id" }, { status: 400 });
  const db = await ensureDb();
  const cur = await db.execute({
    sql: "SELECT id, name, color, description FROM social_projects WHERE id = ? AND user_id = ? LIMIT 1",
    args: [body.id, user.id],
  });
  const row = cur.rows[0];
  if (!row) return NextResponse.json({ error: "Project not found" }, { status: 404 });

  const name = body.name !== undefined ? body.name.trim().slice(0, 60) : String(row.name);
  if (!name) return NextResponse.json({ error: "Project name is required." }, { status: 400 });
  const color = body.color !== undefined ? sanitizeProjectColor(body.color) : String(row.color);
  const description =
    body.description !== undefined ? body.description.trim().slice(0, 300) : String(row.description || "");
  const slug = await generateUniqueProjectSlug(user.id, name, body.id);

  await db.execute({
    sql: `UPDATE social_projects SET name = ?, slug = ?, color = ?, description = ?, updated_at = ?
          WHERE id = ? AND user_id = ?`,
    args: [name, slug, color, description, new Date().toISOString(), body.id, user.id],
  });
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const id = req.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing project id" }, { status: 400 });
  const db = await ensureDb();
  // Accounts and posts are NEVER deleted — accounts just become Unassigned.
  await db.execute({
    sql: "UPDATE social_accounts SET project_id = NULL WHERE project_id = ? AND user_id = ?",
    args: [id, user.id],
  });
  await deleteProjectBoard(user.id, id);
  await db.execute({
    sql: "DELETE FROM social_projects WHERE id = ? AND user_id = ?",
    args: [id, user.id],
  });
  return NextResponse.json({ ok: true });
}
