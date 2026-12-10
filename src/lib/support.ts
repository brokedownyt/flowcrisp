import crypto from "crypto";
import { ensureDb } from "@/lib/db";

export type SupportRequestType = "support" | "feature_request" | "new_tool";
export type SupportAppScope = "suite" | "social" | "whatsapp" | "carousel" | "new_app";
export type SupportStatus = "open" | "in_review" | "planned" | "resolved";

export interface SupportRequestItem {
  id: string;
  userId: string;
  name: string;
  email: string;
  type: SupportRequestType;
  appScope: SupportAppScope;
  subject: string;
  description: string;
  priority: "normal" | "high";
  status: SupportStatus;
  upvotes: number;
  adminNote: string;
  createdAt: string;
  updatedAt: string;
}

function mapRow(
  row: Record<string, unknown>,
  includePrivateEmail: boolean
): SupportRequestItem {
  return {
    id: String(row.id),
    userId: String(row.user_id || ""),
    name: String(row.name || "FlowCrisp User"),
    email: includePrivateEmail ? String(row.email || "") : "",
    type: (row.type as SupportRequestType) || "support",
    appScope: (row.app_scope as SupportAppScope) || "suite",
    subject: String(row.subject || ""),
    description: String(row.description || ""),
    priority: row.priority === "high" ? "high" : "normal",
    status: (row.status as SupportStatus) || "open",
    upvotes: Number(row.upvotes || 1),
    adminNote: String(row.admin_note || ""),
    createdAt: String(row.created_at || ""),
    updatedAt: String(row.updated_at || ""),
  };
}

export async function createSupportRequest(input: {
  userId?: string;
  name: string;
  email: string;
  type: SupportRequestType;
  appScope: SupportAppScope;
  subject: string;
  description: string;
  priority?: "normal" | "high";
}): Promise<SupportRequestItem> {
  const db = await ensureDb();
  const id = `req_${crypto.randomBytes(6).toString("hex")}`;
  const now = new Date().toISOString();

  await db.execute({
    sql: `INSERT INTO support_requests
      (id, user_id, name, email, type, app_scope, subject, description, priority, status, upvotes, admin_note, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'open', 1, '', ?, ?)`,
    args: [
      id,
      input.userId || "",
      input.name.trim(),
      input.email.trim().toLowerCase(),
      input.type,
      input.appScope,
      input.subject.trim(),
      input.description.trim(),
      input.priority === "high" ? "high" : "normal",
      now,
      now,
    ],
  });

  return {
    id,
    userId: input.userId || "",
    name: input.name.trim(),
    email: input.email.trim().toLowerCase(),
    type: input.type,
    appScope: input.appScope,
    subject: input.subject.trim(),
    description: input.description.trim(),
    priority: input.priority === "high" ? "high" : "normal",
    status: "open",
    upvotes: 1,
    adminNote: "",
    createdAt: now,
    updatedAt: now,
  };
}

export async function listPublicCommunityRequests(limit = 40): Promise<SupportRequestItem[]> {
  const db = await ensureDb();
  const res = await db.execute({
    sql: `SELECT * FROM support_requests
          WHERE type IN ('feature_request', 'new_tool')
          ORDER BY upvotes DESC, created_at DESC
          LIMIT ?`,
    args: [Math.min(Math.max(limit, 1), 100)],
  });
  return res.rows.map((r) => mapRow(r as unknown as Record<string, unknown>, false));
}

export async function listUserSupportRequests(
  userId: string,
  isAdmin = false,
  limit = 60
): Promise<SupportRequestItem[]> {
  const db = await ensureDb();
  const res = isAdmin
    ? await db.execute({
        sql: `SELECT * FROM support_requests ORDER BY created_at DESC LIMIT ?`,
        args: [Math.min(Math.max(limit, 1), 150)],
      })
    : await db.execute({
        sql: `SELECT * FROM support_requests WHERE user_id = ? ORDER BY created_at DESC LIMIT ?`,
        args: [userId, Math.min(Math.max(limit, 1), 100)],
      });

  return res.rows.map((r) => mapRow(r as unknown as Record<string, unknown>, true));
}

export async function upvoteSupportRequest(id: string): Promise<number | null> {
  const db = await ensureDb();
  const now = new Date().toISOString();
  const res = await db.execute({
    sql: `UPDATE support_requests
          SET upvotes = upvotes + 1, updated_at = ?
          WHERE id = ? AND type IN ('feature_request', 'new_tool')`,
    args: [now, id],
  });
  if ((res.rowsAffected || 0) === 0) return null;
  const row = await db.execute({
    sql: `SELECT upvotes FROM support_requests WHERE id = ?`,
    args: [id],
  });
  return row.rows[0] ? Number(row.rows[0].upvotes) : null;
}

export async function updateSupportRequestAdmin(
  id: string,
  status: SupportStatus,
  adminNote: string
): Promise<boolean> {
  const db = await ensureDb();
  const now = new Date().toISOString();
  const res = await db.execute({
    sql: `UPDATE support_requests SET status = ?, admin_note = ?, updated_at = ? WHERE id = ?`,
    args: [status, adminNote.trim(), now, id],
  });
  return (res.rowsAffected || 0) > 0;
}
