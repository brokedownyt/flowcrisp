import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { ensureDb } from "@/lib/db";
import { generateApiKey } from "@/lib/auth";
import { getCurrentUser } from "@/lib/session";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = await ensureDb();
  const res = await db.execute({
    sql: `SELECT id, name, key_value, is_active, last_used_at, created_at
          FROM api_keys
          WHERE user_id = ?
          ORDER BY created_at DESC`,
    args: [user.id],
  });

  const items = res.rows.map((r) => ({
    id: String(r.id),
    name: String(r.name),
    keyValue: String(r.key_value),
    isActive: Number(r.is_active) === 1,
    lastUsedAt: r.last_used_at ? String(r.last_used_at) : null,
    createdAt: String(r.created_at),
  }));

  return NextResponse.json({ items });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await req.json().catch(() => ({}))) as { name?: string };
  const name = body.name?.trim() || "AI / Project Key";
  const keyValue = generateApiKey();
  const id = crypto.randomUUID();
  const now = new Date().toISOString();

  const db = await ensureDb();
  await db.execute({
    sql: "INSERT INTO api_keys (id, user_id, name, key_value, is_active, created_at) VALUES (?, ?, ?, ?, 1, ?)",
    args: [id, user.id, name, keyValue, now],
  });

  return NextResponse.json(
    { id, name, keyValue, createdAt: now },
    { status: 201 }
  );
}

export async function DELETE(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const id = req.nextUrl.searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Missing key id" }, { status: 400 });
  }
  const db = await ensureDb();
  await db.execute({
    sql: "DELETE FROM api_keys WHERE id = ? AND user_id = ?",
    args: [id, user.id],
  });
  return NextResponse.json({ ok: true });
}
