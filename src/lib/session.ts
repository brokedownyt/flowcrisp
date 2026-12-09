import crypto from "crypto";
import { cookies } from "next/headers";
import { ensureDb, type UserRow } from "./db";
import { getPlan } from "./plans";

const COOKIE_NAME = "bonzer_ai_session";
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

function getSecret(): string {
  return (
    process.env.AUTH_SECRET ||
    process.env.CRON_SECRET ||
    "bonzer-ai-default-dev-secret-change-in-prod"
  );
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, originalHex] = stored.split(":");
  if (!salt || !originalHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const original = Buffer.from(originalHex, "hex");
  if (derived.length !== original.length) return false;
  return crypto.timingSafeEqual(derived, original);
}

function signToken(payload: { uid: string; exp: number }): string {
  const data = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSecret())
    .update(data)
    .digest("base64url");
  return `${data}.${sig}`;
}

function verifyToken(token: string): { uid: string; exp: number } | null {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [data, sig] = parts;
  const expected = crypto
    .createHmac("sha256", getSecret())
    .update(data)
    .digest("base64url");
  if (sig.length !== expected.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) {
    return null;
  }
  try {
    const parsed = JSON.parse(
      Buffer.from(data, "base64url").toString("utf8")
    ) as { uid: string; exp: number };
    if (!parsed.uid || Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function createSessionCookie(userId: string) {
  const token = signToken({ uid: userId, exp: Date.now() + SESSION_TTL_MS });
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: Math.floor(SESSION_TTL_MS / 1000),
  });
}

export async function clearSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME);
}

export async function getCurrentUser(): Promise<UserRow | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return null;

  const parsed = verifyToken(token);
  if (!parsed) return null;

  const db = await ensureDb();
  const res = await db.execute({
    sql: "SELECT id, name, email, role, plan, plan_expires_at, created_at FROM users WHERE id = ? LIMIT 1",
    args: [parsed.uid],
  });
  if (res.rows.length === 0) return null;

  const r = res.rows[0];
  let plan = String(r.plan) as "free" | "pro" | "agency";
  const expiresAt = r.plan_expires_at ? String(r.plan_expires_at) : null;

  // Auto-downgrade expired paid plans (admins keep agency)
  if (
    String(r.role) !== "admin" &&
    plan !== "free" &&
    expiresAt &&
    new Date(expiresAt).getTime() < Date.now()
  ) {
    plan = "free";
  }

  return {
    id: String(r.id),
    name: String(r.name),
    email: String(r.email),
    role: String(r.role) as "user" | "admin",
    plan,
    plan_expires_at: expiresAt,
    created_at: String(r.created_at),
  };
}

export async function checkUserUsageLimits(userId: string): Promise<{
  plan: ReturnType<typeof getPlan>;
  accountsUsed: number;
  postsThisMonth: number;
  canAddAccount: boolean;
  canCreatePost: boolean;
}> {
  const db = await ensureDb();
  const userRes = await db.execute({
    sql: "SELECT plan, role, plan_expires_at FROM users WHERE id = ? LIMIT 1",
    args: [userId],
  });
  const row = userRes.rows[0];
  let planId = row ? String(row.plan) : "free";
  if (
    row &&
    String(row.role) !== "admin" &&
    planId !== "free" &&
    row.plan_expires_at &&
    new Date(String(row.plan_expires_at)).getTime() < Date.now()
  ) {
    planId = "free";
  }
  const plan = getPlan(planId);

  const monthStart = new Date();
  monthStart.setUTCDate(1);
  monthStart.setUTCHours(0, 0, 0, 0);

  const [accCountRes, postCountRes] = await Promise.all([
    db.execute({
      sql: "SELECT COUNT(*) as c FROM social_accounts WHERE user_id = ?",
      args: [userId],
    }),
    db.execute({
      sql: "SELECT COUNT(*) as c FROM posts WHERE user_id = ? AND created_at >= ?",
      args: [userId, monthStart.toISOString()],
    }),
  ]);

  const accountsUsed = Number(accCountRes.rows[0]?.c ?? 0);
  const postsThisMonth = Number(postCountRes.rows[0]?.c ?? 0);

  return {
    plan,
    accountsUsed,
    postsThisMonth,
    canAddAccount:
      plan.maxAccounts === -1 || accountsUsed < plan.maxAccounts,
    canCreatePost: postsThisMonth < plan.maxPostsPerMonth,
  };
}
