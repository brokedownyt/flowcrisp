import crypto from "crypto";
import { cookies } from "next/headers";
import { ensureDb, type UserRow } from "./db";
import {
  ALL_APP_IDS,
  getPlan,
  normalizePlanId,
  type AppId,
  type PlanId,
} from "./plans";

const COOKIE_NAME = "flowcrisp_session";
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

function getSecret(): string {
  return (
    process.env.AUTH_SECRET ||
    process.env.CRON_SECRET ||
    "flowcrisp-default-dev-secret-change-in-prod"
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

export async function syncUserEntitlements(
  userId: string,
  rawPlanId: string,
  expiresAt: string | null
) {
  const db = await ensureDb();
  const planId = normalizePlanId(rawPlanId);
  const plan = getPlan(planId);
  const now = new Date().toISOString();

  await db.execute({
    sql: "DELETE FROM user_entitlements WHERE user_id = ?",
    args: [userId],
  });

  const appTargets = plan.includesFutureApps
    ? ["*", ...plan.includedApps]
    : plan.includedApps;

  for (const appId of appTargets) {
    await db.execute({
      sql: `INSERT INTO user_entitlements (id, user_id, app_id, plan_id, status, expires_at, created_at, updated_at)
            VALUES (?, ?, ?, ?, 'active', ?, ?, ?)
            ON CONFLICT(user_id, app_id) DO UPDATE SET
              plan_id = excluded.plan_id,
              status = 'active',
              expires_at = excluded.expires_at,
              updated_at = excluded.updated_at`,
      args: [crypto.randomUUID(), userId, appId, planId, expiresAt, now, now],
    });
  }
}

export async function getUserEntitlements(
  userId: string,
  fallbackPlanId: PlanId,
  role: string
): Promise<{ entitledApps: AppId[]; hasAllAccess: boolean }> {
  const plan = getPlan(fallbackPlanId);
  if (role === "admin" || plan.includesFutureApps) {
    return { entitledApps: [...ALL_APP_IDS], hasAllAccess: true };
  }

  const db = await ensureDb();
  const res = await db.execute({
    sql: "SELECT app_id, expires_at FROM user_entitlements WHERE user_id = ? AND status = 'active'",
    args: [userId],
  });

  const now = Date.now();
  const appSet = new Set<AppId>(plan.includedApps);
  let hasAllAccess = false;

  for (const row of res.rows) {
    const exp = row.expires_at ? new Date(String(row.expires_at)).getTime() : null;
    if (exp && exp < now) continue;
    const appId = String(row.app_id);
    if (appId === "*") {
      hasAllAccess = true;
      for (const a of ALL_APP_IDS) appSet.add(a);
    } else if (ALL_APP_IDS.includes(appId as AppId)) {
      appSet.add(appId as AppId);
    }
  }

  return { entitledApps: Array.from(appSet), hasAllAccess };
}

export async function getCurrentUser(): Promise<UserRow | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return null;

  const parsed = verifyToken(token);
  if (!parsed) return null;

  const db = await ensureDb();
  const res = await db.execute({
    sql: "SELECT id, name, email, role, plan, plan_expires_at, is_suspended, created_at FROM users WHERE id = ? LIMIT 1",
    args: [parsed.uid],
  });
  if (res.rows.length === 0) return null;

  const r = res.rows[0];
  if (Number(r.is_suspended || 0) === 1) return null;
  let plan = normalizePlanId(String(r.plan));
  const expiresAt = r.plan_expires_at ? String(r.plan_expires_at) : null;
  const role = String(r.role) as "user" | "admin";

  // Auto-downgrade expired paid plans (admins keep agency)
  if (
    role !== "admin" &&
    plan !== "free" &&
    expiresAt &&
    new Date(expiresAt).getTime() < Date.now()
  ) {
    plan = "free";
  }

  const { entitledApps, hasAllAccess } = await getUserEntitlements(
    String(r.id),
    plan,
    role
  );

  return {
    id: String(r.id),
    name: String(r.name),
    email: String(r.email),
    role,
    plan,
    plan_expires_at: expiresAt,
    entitled_apps: entitledApps,
    has_all_access: hasAllAccess,
    created_at: String(r.created_at),
  };
}

/**
 * Increments a user's persistent monthly post usage counter (non-PII billing counter).
 * Stored independently of `posts` rows so deleting posts or disconnecting/reconnecting
 * social accounts (including YouTube data purges) can never reset monthly quotas.
 */
export async function recordMonthlyPostUsage(
  userId: string,
  increment = 1
): Promise<void> {
  if (!userId || increment <= 0) return;
  const db = await ensureDb();
  const now = new Date();
  const monthKey = now.toISOString().slice(0, 7);
  const monthStart = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1, 0, 0, 0)
  ).toISOString();

  // Seed from existing live posts if no counter row exists yet this month
  const existing = await db.execute({
    sql: "SELECT posts_created FROM monthly_post_usage WHERE user_id = ? AND month_key = ? LIMIT 1",
    args: [userId, monthKey],
  });

  if (existing.rows.length === 0) {
    const liveRes = await db.execute({
      sql: "SELECT COUNT(*) as c FROM posts WHERE user_id = ? AND created_at >= ?",
      args: [userId, monthStart],
    });
    const seedCount = Math.max(Number(liveRes.rows[0]?.c ?? 0), increment);
    await db.execute({
      sql: `INSERT INTO monthly_post_usage (user_id, month_key, posts_created, updated_at)
            VALUES (?, ?, ?, ?)
            ON CONFLICT(user_id, month_key) DO UPDATE SET
              posts_created = MAX(monthly_post_usage.posts_created + ?, excluded.posts_created),
              updated_at = excluded.updated_at`,
      args: [userId, monthKey, seedCount, now.toISOString(), increment],
    });
    return;
  }

  await db.execute({
    sql: `UPDATE monthly_post_usage
          SET posts_created = posts_created + ?, updated_at = ?
          WHERE user_id = ? AND month_key = ?`,
    args: [increment, now.toISOString(), userId, monthKey],
  });
}

export async function checkUserUsageLimits(userId: string): Promise<{
  plan: ReturnType<typeof getPlan>;
  entitledApps: AppId[];
  hasAllAccess: boolean;
  accountsUsed: number;
  postsThisMonth: number;
  researchToday: number;
  maxResearchPerDay: number;
  waNumbersUsed: number;
  maxWaNumbers: number;
  waContactsUsed: number;
  maxWaContacts: number;
  canAddAccount: boolean;
  canCreatePost: boolean;
  canUseWhatsApp: boolean;
  canAddWaNumber: boolean;
}> {
  const db = await ensureDb();
  const userRes = await db.execute({
    sql: "SELECT plan, role, plan_expires_at FROM users WHERE id = ? LIMIT 1",
    args: [userId],
  });
  const row = userRes.rows[0];
  let planId = normalizePlanId(row ? String(row.plan) : "free");
  const role = row ? String(row.role) : "user";
  if (
    row &&
    role !== "admin" &&
    planId !== "free" &&
    row.plan_expires_at &&
    new Date(String(row.plan_expires_at)).getTime() < Date.now()
  ) {
    planId = "free";
  }
  const plan = role === "admin" ? getPlan("agency") : getPlan(planId);
  const { entitledApps, hasAllAccess } = await getUserEntitlements(
    userId,
    planId,
    role
  );

  const monthStart = new Date();
  monthStart.setUTCDate(1);
  monthStart.setUTCHours(0, 0, 0, 0);
  const monthKey = new Date().toISOString().slice(0, 7);
  const dayKey = new Date().toISOString().slice(0, 10);

  const [
    accCountRes,
    postCountRes,
    persistedUsageRes,
    researchCountRes,
    waCountRes,
    waContactCountRes,
  ] = await Promise.all([
    db.execute({
      sql: "SELECT COUNT(*) as c FROM social_accounts WHERE user_id = ?",
      args: [userId],
    }),
    db.execute({
      sql: "SELECT COUNT(*) as c FROM posts WHERE user_id = ? AND created_at >= ?",
      args: [userId, monthStart.toISOString()],
    }),
    db.execute({
      sql: "SELECT posts_created FROM monthly_post_usage WHERE user_id = ? AND month_key = ? LIMIT 1",
      args: [userId, monthKey],
    }),
    db.execute({
      sql: "SELECT COUNT(*) as c FROM youtube_research_usage WHERE user_id = ? AND day_key = ? AND cached = 0",
      args: [userId, dayKey],
    }),
    db.execute({
      sql: "SELECT COUNT(*) as c FROM wa_accounts WHERE user_id = ?",
      args: [userId],
    }),
    db.execute({
      sql: "SELECT COUNT(*) as c FROM wa_contacts WHERE user_id = ?",
      args: [userId],
    }),
  ]);

  const accountsUsed = Number(accCountRes.rows[0]?.c ?? 0);
  const livePostsThisMonth = Number(postCountRes.rows[0]?.c ?? 0);
  const persistedPostsThisMonth = Number(
    persistedUsageRes.rows[0]?.posts_created ?? 0
  );
  // Never allow deleting posts or disconnecting/reconnecting accounts to reset monthly quota
  const postsThisMonth = Math.max(livePostsThisMonth, persistedPostsThisMonth);
  const researchToday = Number(researchCountRes.rows[0]?.c ?? 0);
  const waNumbersUsed = Number(waCountRes.rows[0]?.c ?? 0);
  const waContactsUsed = Number(waContactCountRes.rows[0]?.c ?? 0);
  const maxResearchPerDay = role === "admin" ? 500 : plan.dailyResearchLimit;
  const maxWaNumbers = role === "admin" ? -1 : plan.maxWaNumbers;
  const maxWaContacts = role === "admin" ? -1 : plan.maxWaContacts;
  const canUseWhatsApp =
    role === "admin" || hasAllAccess || entitledApps.includes("whatsapp");
  const canAddWaNumber =
    canUseWhatsApp && (maxWaNumbers === -1 || waNumbersUsed < maxWaNumbers);

  return {
    plan,
    entitledApps,
    hasAllAccess,
    accountsUsed,
    postsThisMonth,
    researchToday,
    maxResearchPerDay,
    waNumbersUsed,
    maxWaNumbers,
    waContactsUsed,
    maxWaContacts,
    canAddAccount:
      plan.maxAccounts === -1 || accountsUsed < plan.maxAccounts,
    canCreatePost: postsThisMonth < plan.maxPostsPerMonth,
    canUseWhatsApp,
    canAddWaNumber,
  };
}

/**
 * Checks whether a user can connect/save a social account (platform + externalId).
 * Re-connecting an already-connected account (token refresh) is ALWAYS allowed,
 * while connecting a brand-new account strictly enforces plan.maxAccounts.
 */
export async function canConnectSocialAccount(
  userId: string,
  platform: string,
  externalId: string
): Promise<{
  allowed: boolean;
  isExisting: boolean;
  reason?: string;
}> {
  const db = await ensureDb();
  const existing = await db.execute({
    sql: `SELECT id FROM social_accounts
          WHERE user_id = ? AND platform = ? AND external_id = ? LIMIT 1`,
    args: [userId, platform, externalId],
  });
  if (existing.rows.length > 0) {
    return { allowed: true, isExisting: true };
  }

  const usage = await checkUserUsageLimits(userId);
  if (usage.canAddAccount) {
    return { allowed: true, isExisting: false };
  }

  return {
    allowed: false,
    isExisting: false,
    reason: `Account limit reached (${usage.accountsUsed}/${usage.plan.maxAccounts} on ${usage.plan.name}). Upgrade your plan or disconnect an existing account to connect more.`,
  };
}

export async function userHasAppEntitlement(
  userId: string,
  appId: AppId
): Promise<boolean> {
  const usage = await checkUserUsageLimits(userId);
  return usage.hasAllAccess || usage.entitledApps.includes(appId);
}
