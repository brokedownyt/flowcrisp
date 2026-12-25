import { NextRequest, NextResponse } from "next/server";
import { ensureDb } from "@/lib/db";
import { getCurrentUser, syncUserEntitlements } from "@/lib/session";
import { ALL_PLAN_IDS, normalizePlanId, type PlanId } from "@/lib/plans";

export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const db = await ensureDb();
  const [usersRes, paymentsRes, statsRes] = await Promise.all([
    db.execute(
      `SELECT u.id, u.name, u.email, u.role, u.plan, u.plan_expires_at, COALESCE(u.is_suspended, 0) as is_suspended, u.created_at,
              (SELECT COUNT(*) FROM social_accounts sa WHERE sa.user_id = u.id) as accounts_count,
              (SELECT COUNT(*) FROM posts p WHERE p.user_id = u.id) as posts_count
       FROM users u
       ORDER BY u.created_at DESC
       LIMIT 200`
    ),
    db.execute(
      `SELECT p.*, u.email as user_email
       FROM payments p
       LEFT JOIN users u ON u.id = p.user_id
       ORDER BY p.created_at DESC
       LIMIT 50`
    ),
    db.execute(
      `SELECT
        (SELECT COUNT(*) FROM users) as total_users,
        (SELECT COUNT(*) FROM posts) as total_posts,
        (SELECT COALESCE(SUM(amount), 0) FROM payments WHERE status = 'paid' AND currency = 'INR') as revenue_inr,
        (SELECT COALESCE(SUM(amount), 0) FROM payments WHERE status = 'paid' AND currency = 'USD') as revenue_usd`
    ),
  ]);

  return NextResponse.json({
    users: usersRes.rows.map((r) => ({
      id: String(r.id),
      name: String(r.name),
      email: String(r.email),
      role: String(r.role),
      plan: normalizePlanId(String(r.plan)),
      planExpiresAt: r.plan_expires_at ? String(r.plan_expires_at) : null,
      isSuspended: Number(r.is_suspended ?? 0) === 1,
      accountsCount: Number(r.accounts_count ?? 0),
      postsCount: Number(r.posts_count ?? 0),
      createdAt: String(r.created_at),
    })),
    payments: paymentsRes.rows.map((r) => ({
      id: String(r.id),
      userEmail: r.user_email ? String(r.user_email) : "",
      provider: String(r.provider),
      plan: normalizePlanId(String(r.plan)),
      amount: Number(r.amount),
      currency: String(r.currency),
      status: String(r.status),
      createdAt: String(r.created_at),
    })),
    stats: {
      totalUsers: Number(statsRes.rows[0]?.total_users ?? 0),
      totalPosts: Number(statsRes.rows[0]?.total_posts ?? 0),
      revenueInr: Number(statsRes.rows[0]?.revenue_inr ?? 0),
      revenueUsd: Number(statsRes.rows[0]?.revenue_usd ?? 0),
    },
  });
}

export async function PATCH(req: NextRequest) {
  const admin = await getCurrentUser();
  if (!admin || admin.role !== "admin") {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const body = (await req.json()) as {
    userId?: string;
    plan?: string;
    days?: number;
    suspend?: boolean;
  };

  if (!body.userId) {
    return NextResponse.json({ error: "Missing userId" }, { status: 400 });
  }

  const db = await ensureDb();

  if (typeof body.suspend === "boolean") {
    if (body.userId === admin.id) {
      return NextResponse.json({ error: "You cannot suspend your own admin account." }, { status: 400 });
    }
    await db.execute({
      sql: "UPDATE users SET is_suspended = ?, updated_at = ? WHERE id = ? AND role != 'admin'",
      args: [body.suspend ? 1 : 0, new Date().toISOString(), body.userId],
    });
    return NextResponse.json({ ok: true, isSuspended: body.suspend });
  }

  const normalized = body.plan ? normalizePlanId(body.plan) : null;
  if (!normalized || !ALL_PLAN_IDS.includes(normalized as PlanId)) {
    return NextResponse.json({ error: "Invalid userId or plan" }, { status: 400 });
  }

  const expiresAt =
    normalized === "free"
      ? null
      : new Date(Date.now() + (body.days || 30) * 86400_000).toISOString();

  await db.execute({
    sql: "UPDATE users SET plan = ?, plan_expires_at = ?, updated_at = ? WHERE id = ?",
    args: [normalized, expiresAt, new Date().toISOString(), body.userId],
  });

  await syncUserEntitlements(body.userId, normalized, expiresAt);

  return NextResponse.json({ ok: true });
}
