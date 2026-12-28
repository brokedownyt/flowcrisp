import crypto from "crypto";
import { ensureDb } from "@/lib/db";
import {
  WA_GRAPH_BASE,
  getUserWaAccount,
  normalizePhone,
  sendWhatsAppMessage,
} from "@/lib/whatsapp";

export interface WaContactItem {
  id: string;
  waAccountId: string;
  phone: string;
  name: string;
  optOut: boolean;
  aiPaused: boolean;
  tags: string[];
  notes: string;
  attributes: Record<string, string>;
  lastInboundAt: string | null;
  within24hWindow: boolean;
  lastMessageBody: string | null;
  lastMessageAt: string | null;
  messageCount: number;
  createdAt: string;
}

export interface WaCampaignItem {
  id: string;
  waAccountId: string;
  name: string;
  templateName: string;
  templateLanguage: string;
  bodyParams: string[];
  status: "draft" | "scheduled" | "running" | "completed" | "paused" | "failed";
  scheduledAt: string | null;
  totalRecipients: number;
  sentCount: number;
  deliveredCount: number;
  readCount: number;
  repliedCount: number;
  failedCount: number;
  skippedOptOutCount: number;
  pendingCount: number;
  createdAt: string;
  updatedAt: string;
}

function parseTags(raw: string): string[] {
  return String(raw || "")
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);
}

function serializeTags(tags: string[] | string): string {
  const arr = Array.isArray(tags) ? tags : parseTags(tags);
  return Array.from(new Set(arr.map((t) => t.trim()).filter(Boolean))).join(",");
}

export async function listWaContacts(
  userId: string,
  opts?: {
    waAccountId?: string;
    search?: string;
    tag?: string;
    optOutOnly?: boolean;
    limit?: number;
  }
): Promise<WaContactItem[]> {
  const db = await ensureDb();
  const limit = Math.min(Math.max(opts?.limit || 200, 1), 500);
  const where: string[] = ["c.user_id = ?"];
  const args: (string | number)[] = [userId];

  if (opts?.waAccountId) {
    where.push("c.wa_account_id = ?");
    args.push(opts.waAccountId);
  }
  if (opts?.optOutOnly) {
    where.push("c.opt_out = 1");
  }
  if (opts?.search && opts.search.trim()) {
    const q = `%${opts.search.trim().toLowerCase()}%`;
    where.push("(LOWER(c.name) LIKE ? OR c.phone LIKE ? OR LOWER(c.tags) LIKE ?)");
    args.push(q, q, q);
  }
  if (opts?.tag && opts.tag.trim()) {
    where.push("LOWER(c.tags) LIKE ?");
    args.push(`%${opts.tag.trim().toLowerCase()}%`);
  }

  args.push(limit);

  const res = await db.execute({
    sql: `SELECT c.*,
            (SELECT m.body FROM wa_messages m
             WHERE m.wa_account_id = c.wa_account_id AND m.phone = c.phone
             ORDER BY m.created_at DESC LIMIT 1) AS last_message_body,
            (SELECT m.created_at FROM wa_messages m
             WHERE m.wa_account_id = c.wa_account_id AND m.phone = c.phone
             ORDER BY m.created_at DESC LIMIT 1) AS last_message_at,
            (SELECT COUNT(*) FROM wa_messages m
             WHERE m.wa_account_id = c.wa_account_id AND m.phone = c.phone) AS msg_count
          FROM wa_contacts c
          WHERE ${where.join(" AND ")}
          ORDER BY COALESCE(last_message_at, c.last_inbound_at, c.created_at) DESC
          LIMIT ?`,
    args,
  });

  const nowMs = Date.now();
  return res.rows.map((r) => {
    const lastInboundAt = r.last_inbound_at ? String(r.last_inbound_at) : null;
    const within24h = lastInboundAt
      ? nowMs - new Date(lastInboundAt).getTime() < 24 * 60 * 60 * 1000
      : false;
    return {
      id: String(r.id),
      waAccountId: String(r.wa_account_id),
      phone: String(r.phone),
      name: String(r.name || ""),
      optOut: Number(r.opt_out) === 1,
      aiPaused: Number(r.ai_paused || 0) === 1,
      tags: parseTags(String(r.tags || "")),
      notes: String(r.notes || ""),
      attributes: (() => {
        try {
          const parsed = JSON.parse(String(r.attributes_json || "{}"));
          return parsed && typeof parsed === "object" && !Array.isArray(parsed)
            ? (parsed as Record<string, string>)
            : {};
        } catch {
          return {};
        }
      })(),
      lastInboundAt,
      within24hWindow: within24h,
      lastMessageBody: r.last_message_body ? String(r.last_message_body) : null,
      lastMessageAt: r.last_message_at ? String(r.last_message_at) : null,
      messageCount: Number(r.msg_count || 0),
      createdAt: String(r.created_at),
    };
  });
}

export async function upsertWaContactsBulk(
  userId: string,
  waAccountId: string,
  contacts: Array<{ phone: string; name?: string; tags?: string[] | string }>
): Promise<{ imported: number; skipped: number }> {
  const account = await getUserWaAccount(userId, waAccountId);
  if (!account) {
    throw new Error("WhatsApp account not found in your workspace.");
  }

  const db = await ensureDb();
  const now = new Date().toISOString();
  let imported = 0;
  let skipped = 0;

  for (const c of contacts) {
    const phone = normalizePhone(c.phone);
    if (phone.length < 8) {
      skipped++;
      continue;
    }
    const name = String(c.name || "").trim();
    const tags = serializeTags(c.tags || []);

    const existing = await db.execute({
      sql: "SELECT id, name, tags FROM wa_contacts WHERE wa_account_id = ? AND phone = ? LIMIT 1",
      args: [account.id, phone],
    });

    if (existing.rows.length > 0) {
      const mergedTags = serializeTags([
        ...parseTags(String(existing.rows[0].tags || "")),
        ...parseTags(tags),
      ]);
      const finalName = name || String(existing.rows[0].name || "");
      await db.execute({
        sql: "UPDATE wa_contacts SET name = ?, tags = ? WHERE id = ?",
        args: [finalName, mergedTags, String(existing.rows[0].id)],
      });
    } else {
      await db.execute({
        sql: `INSERT INTO wa_contacts (id, user_id, wa_account_id, phone, name, opt_out, tags, created_at)
              VALUES (?, ?, ?, ?, ?, 0, ?, ?)`,
        args: [crypto.randomUUID(), userId, account.id, phone, name, tags, now],
      });
    }
    imported++;
  }

  return { imported, skipped };
}

export async function updateWaContact(
  userId: string,
  contactId: string,
  updates: {
    name?: string;
    tags?: string[] | string;
    optOut?: boolean;
    notes?: string;
    attributes?: Record<string, string>;
  }
): Promise<boolean> {
  const db = await ensureDb();
  const existing = await db.execute({
    sql: "SELECT id, name, tags, opt_out, notes, attributes_json FROM wa_contacts WHERE id = ? AND user_id = ? LIMIT 1",
    args: [contactId, userId],
  });
  if (existing.rows.length === 0) return false;

  const row = existing.rows[0];
  const nextName =
    updates.name !== undefined ? String(updates.name).trim() : String(row.name || "");
  const nextTags =
    updates.tags !== undefined ? serializeTags(updates.tags) : String(row.tags || "");
  const nextOptOut =
    updates.optOut !== undefined ? (updates.optOut ? 1 : 0) : Number(row.opt_out || 0);
  const nextNotes =
    updates.notes !== undefined
      ? String(updates.notes).slice(0, 4000)
      : String(row.notes || "");
  const nextAttrsJson =
    updates.attributes !== undefined
      ? JSON.stringify(updates.attributes)
      : String(row.attributes_json || "{}");

  await db.execute({
    sql: "UPDATE wa_contacts SET name = ?, tags = ?, opt_out = ?, notes = ?, attributes_json = ? WHERE id = ? AND user_id = ?",
    args: [nextName, nextTags, nextOptOut, nextNotes, nextAttrsJson, contactId, userId],
  });
  return true;
}

export async function createWaCampaign(
  userId: string,
  input: {
    waAccountId: string;
    name: string;
    templateName: string;
    templateLanguage?: string;
    bodyParams?: string[];
    scheduledAt?: string | null;
    targetTag?: string;
    recipients?: Array<{ phone: string; name?: string; params?: string[] }>;
    sendImmediately?: boolean;
  }
): Promise<WaCampaignItem> {
  const account = await getUserWaAccount(userId, input.waAccountId);
  if (!account) {
    throw new Error("WhatsApp account not found in your workspace.");
  }

  const campaignName = String(input.name || "").trim();
  const templateName = String(input.templateName || "").trim();
  if (!campaignName || !templateName) {
    throw new Error("Campaign name and Meta templateName are required.");
  }

  const db = await ensureDb();
  const now = new Date().toISOString();
  const templateLanguage = String(input.templateLanguage || "en_US").trim() || "en_US";
  const defaultParams = Array.isArray(input.bodyParams)
    ? input.bodyParams.map((p) => String(p))
    : [];

  // Resolve target list from explicit recipients OR CRM contacts (optionally filtered by tag)
  let rawRecipients: Array<{ phone: string; name: string; params: string[] }> = [];
  if (Array.isArray(input.recipients) && input.recipients.length > 0) {
    const seen = new Set<string>();
    for (const r of input.recipients) {
      const phone = normalizePhone(r.phone);
      if (phone.length < 8 || seen.has(phone)) continue;
      seen.add(phone);
      rawRecipients.push({
        phone,
        name: String(r.name || "").trim(),
        params: Array.isArray(r.params) ? r.params.map(String) : defaultParams,
      });
    }
  } else {
    const contacts = await listWaContacts(userId, {
      waAccountId: account.id,
      tag: input.targetTag || undefined,
      limit: 500,
    });
    rawRecipients = contacts.map((c) => ({
      phone: c.phone,
      name: c.name,
      params: defaultParams.map((p) =>
        p.replace(/\{\{name\}\}/gi, c.name || "there")
      ),
    }));
  }

  if (rawRecipients.length === 0) {
    throw new Error(
      "No valid recipients found. Import contacts first or provide a CSV/phone list."
    );
  }

  // Free Beta anti-spam cap: max 100 broadcast campaign recipients per 24 hours (Admin & Paid plans uncapped)
  const userRowRes = await db.execute({
    sql: "SELECT role, plan FROM users WHERE id = ? LIMIT 1",
    args: [userId],
  });
  const userRole = String(userRowRes.rows[0]?.role || "user");
  const userPlan = String(userRowRes.rows[0]?.plan || "free");
  if (userRole !== "admin" && userPlan === "free") {
    const FREE_BETA_DAILY_WA_CAMPAIGN_LIMIT = 100;
    const cutoff24h = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const [recipRes, tplMsgRes] = await Promise.all([
      db.execute({
        sql: "SELECT COUNT(*) AS cnt FROM wa_campaign_recipients WHERE user_id = ? AND created_at >= ?",
        args: [userId, cutoff24h],
      }),
      db.execute({
        sql: "SELECT COUNT(*) AS cnt FROM wa_messages WHERE user_id = ? AND direction = 'outbound' AND type = 'template' AND created_at >= ?",
        args: [userId, cutoff24h],
      }),
    ]);
    const usedToday = Math.max(
      Number(recipRes.rows[0]?.cnt || 0),
      Number(tplMsgRes.rows[0]?.cnt || 0)
    );
    if (usedToday + rawRecipients.length > FREE_BETA_DAILY_WA_CAMPAIGN_LIMIT) {
      throw new Error(
        `Free Beta daily broadcast limit reached (${usedToday}/${FREE_BETA_DAILY_WA_CAMPAIGN_LIMIT} campaign recipients in the last 24h; trying to add ${rawRecipients.length}). Upgrade to WhatsApp Pro for higher daily broadcast volume.`
      );
    }
  }

  // Check opt-out registry for this account
  const optOutRes = await db.execute({
    sql: "SELECT phone FROM wa_contacts WHERE wa_account_id = ? AND opt_out = 1",
    args: [account.id],
  });
  const optOutSet = new Set(optOutRes.rows.map((r) => String(r.phone)));

  const campaignId = `camp_${crypto.randomBytes(6).toString("hex")}`;
  let skippedOptOut = 0;

  const scheduledAt =
    input.scheduledAt && !input.sendImmediately
      ? new Date(input.scheduledAt).toISOString()
      : now;

  await db.execute({
    sql: `INSERT INTO wa_campaigns
      (id, user_id, wa_account_id, name, template_name, template_language, body_params_json, status, scheduled_at, total_recipients, sent_count, failed_count, skipped_opt_out_count, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, 'scheduled', ?, ?, 0, 0, 0, ?, ?)`,
    args: [
      campaignId,
      userId,
      account.id,
      campaignName,
      templateName,
      templateLanguage,
      JSON.stringify(defaultParams),
      scheduledAt,
      rawRecipients.length,
      now,
      now,
    ],
  });

  for (const r of rawRecipients) {
    const isOptOut = optOutSet.has(r.phone);
    if (isOptOut) skippedOptOut++;
    await db.execute({
      sql: `INSERT INTO wa_campaign_recipients
        (id, campaign_id, user_id, wa_account_id, phone, name, params_json, status, created_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      args: [
        crypto.randomUUID(),
        campaignId,
        userId,
        account.id,
        r.phone,
        r.name,
        JSON.stringify(r.params),
        isOptOut ? "skipped_opt_out" : "pending",
        now,
      ],
    });
  }

  await db.execute({
    sql: "UPDATE wa_campaigns SET skipped_opt_out_count = ? WHERE id = ?",
    args: [skippedOptOut, campaignId],
  });

  // If sendImmediately is requested, process first batch (up to 15) right away!
  if (input.sendImmediately) {
    await processSingleWaCampaign(campaignId, 15);
  }

  const list = await listWaCampaigns(userId, account.id);
  const created = list.find((c) => c.id === campaignId);
  if (!created) throw new Error("Campaign created but could not reload.");
  return created;
}

export async function listWaCampaigns(
  userId: string,
  waAccountId?: string
): Promise<WaCampaignItem[]> {
  const db = await ensureDb();
  const where = ["c.user_id = ?"];
  const args: string[] = [userId];
  if (waAccountId) {
    where.push("c.wa_account_id = ?");
    args.push(waAccountId);
  }

  const res = await db.execute({
    sql: `SELECT c.*,
            (SELECT COUNT(*) FROM wa_campaign_recipients r WHERE r.campaign_id = c.id AND r.status = 'pending') AS pending_count,
            (SELECT COUNT(*) FROM wa_campaign_recipients r
             INNER JOIN wa_messages m ON m.meta_msg_id = r.meta_msg_id
             WHERE r.campaign_id = c.id AND m.status IN ('delivered', 'read')) AS delivered_count,
            (SELECT COUNT(*) FROM wa_campaign_recipients r
             INNER JOIN wa_messages m ON m.meta_msg_id = r.meta_msg_id
             WHERE r.campaign_id = c.id AND m.status = 'read') AS read_count,
            (SELECT COUNT(DISTINCT r.phone) FROM wa_campaign_recipients r
             INNER JOIN wa_messages m ON m.wa_account_id = c.wa_account_id AND m.phone = r.phone
             WHERE r.campaign_id = c.id AND m.direction = 'inbound' AND m.created_at >= c.created_at) AS replied_count
          FROM wa_campaigns c
          WHERE ${where.join(" AND ")}
          ORDER BY c.created_at DESC
          LIMIT 50`,
    args,
  });

  return res.rows.map((r) => {
    let bodyParams: string[] = [];
    try {
      const parsed = JSON.parse(String(r.body_params_json || "[]"));
      if (Array.isArray(parsed)) bodyParams = parsed.map(String);
    } catch {
      // ignore
    }
    return {
      id: String(r.id),
      waAccountId: String(r.wa_account_id),
      name: String(r.name),
      templateName: String(r.template_name),
      templateLanguage: String(r.template_language || "en_US"),
      bodyParams,
      status: (String(r.status || "scheduled") as WaCampaignItem["status"]),
      scheduledAt: r.scheduled_at ? String(r.scheduled_at) : null,
      totalRecipients: Number(r.total_recipients || 0),
      sentCount: Number(r.sent_count || 0),
      deliveredCount: Number(r.delivered_count || 0),
      readCount: Number(r.read_count || 0),
      repliedCount: Number(r.replied_count || 0),
      failedCount: Number(r.failed_count || 0),
      skippedOptOutCount: Number(r.skipped_opt_out_count || 0),
      pendingCount: Number(r.pending_count || 0),
      createdAt: String(r.created_at),
      updatedAt: String(r.updated_at),
    };
  });
}

export type WaRetargetSegment =
  | "read_no_reply"
  | "delivered_unread"
  | "replied"
  | "failed";

export async function getCampaignRetargetRecipients(
  userId: string,
  campaignId: string,
  segment: WaRetargetSegment
): Promise<{
  sourceCampaign: {
    id: string;
    waAccountId: string;
    name: string;
    templateName: string;
    templateLanguage: string;
    bodyParams: string[];
  };
  recipients: Array<{ phone: string; name: string }>;
}> {
  const db = await ensureDb();
  const campRes = await db.execute({
    sql: "SELECT * FROM wa_campaigns WHERE id = ? AND user_id = ? LIMIT 1",
    args: [campaignId, userId],
  });
  if (campRes.rows.length === 0) {
    throw new Error("Source campaign not found.");
  }
  const camp = campRes.rows[0];
  let bodyParams: string[] = [];
  try {
    const parsed = JSON.parse(String(camp.body_params_json || "[]"));
    if (Array.isArray(parsed)) bodyParams = parsed.map(String);
  } catch {
    // ignore
  }

  let sql = "";
  if (segment === "failed") {
    sql = `SELECT DISTINCT r.phone, r.name
           FROM wa_campaign_recipients r
           WHERE r.campaign_id = ? AND r.status = 'failed'`;
  } else if (segment === "replied") {
    sql = `SELECT DISTINCT r.phone, r.name
           FROM wa_campaign_recipients r
           INNER JOIN wa_messages m
             ON m.wa_account_id = ? AND m.phone = r.phone
            AND m.direction = 'inbound' AND m.created_at >= ?
           WHERE r.campaign_id = ?`;
  } else if (segment === "read_no_reply") {
    sql = `SELECT DISTINCT r.phone, r.name
           FROM wa_campaign_recipients r
           INNER JOIN wa_messages m ON m.meta_msg_id = r.meta_msg_id
           WHERE r.campaign_id = ?
             AND m.status = 'read'
             AND NOT EXISTS (
               SELECT 1 FROM wa_messages im
               WHERE im.wa_account_id = ? AND im.phone = r.phone
                 AND im.direction = 'inbound' AND im.created_at >= ?
             )`;
  } else {
    // delivered_unread
    sql = `SELECT DISTINCT r.phone, r.name
           FROM wa_campaign_recipients r
           INNER JOIN wa_messages m ON m.meta_msg_id = r.meta_msg_id
           WHERE r.campaign_id = ?
             AND m.status = 'delivered'`;
  }

  const args: string[] =
    segment === "replied"
      ? [String(camp.wa_account_id), String(camp.created_at), campaignId]
      : segment === "read_no_reply"
      ? [campaignId, String(camp.wa_account_id), String(camp.created_at)]
      : [campaignId];

  const rows = await db.execute({ sql, args });
  const recipients = rows.rows.map((r) => ({
    phone: String(r.phone),
    name: String(r.name || ""),
  }));

  return {
    sourceCampaign: {
      id: String(camp.id),
      waAccountId: String(camp.wa_account_id),
      name: String(camp.name),
      templateName: String(camp.template_name),
      templateLanguage: String(camp.template_language || "en_US"),
      bodyParams,
    },
    recipients,
  };
}

export async function createRetargetCampaign(
  userId: string,
  input: {
    sourceCampaignId: string;
    segment: WaRetargetSegment;
    name?: string;
    templateName?: string;
    templateLanguage?: string;
    bodyParams?: string[];
    scheduledAt?: string;
    sendImmediately?: boolean;
  }
): Promise<WaCampaignItem> {
  const { sourceCampaign, recipients } = await getCampaignRetargetRecipients(
    userId,
    input.sourceCampaignId,
    input.segment
  );

  if (recipients.length === 0) {
    throw new Error(
      `No recipients found in the "${input.segment.replace(/_/g, " ")}" segment for this campaign.`
    );
  }

  const segLabel =
    input.segment === "read_no_reply"
      ? "Read No-Reply"
      : input.segment === "delivered_unread"
      ? "Delivered Unread"
      : input.segment === "replied"
      ? "Replied VIP"
      : "Retry Failed";

  return createWaCampaign(userId, {
    waAccountId: sourceCampaign.waAccountId,
    name: (input.name || `${sourceCampaign.name} — ${segLabel}`).trim(),
    templateName: (input.templateName || sourceCampaign.templateName).trim(),
    templateLanguage: (
      input.templateLanguage || sourceCampaign.templateLanguage
    ).trim(),
    bodyParams:
      input.bodyParams && input.bodyParams.length > 0
        ? input.bodyParams
        : sourceCampaign.bodyParams,
    recipients,
    scheduledAt: input.scheduledAt,
    sendImmediately: input.sendImmediately !== false,
  });
}

export async function processSingleWaCampaign(
  campaignId: string,
  batchSize = 20
): Promise<{ sent: number; failed: number; remaining: number }> {
  const db = await ensureDb();
  const campRes = await db.execute({
    sql: "SELECT * FROM wa_campaigns WHERE id = ? LIMIT 1",
    args: [campaignId],
  });
  if (campRes.rows.length === 0) return { sent: 0, failed: 0, remaining: 0 };

  const camp = campRes.rows[0];
  if (String(camp.status) === "paused" || String(camp.status) === "completed") {
    return { sent: 0, failed: 0, remaining: 0 };
  }

  const now = new Date().toISOString();
  await db.execute({
    sql: "UPDATE wa_campaigns SET status = 'running', updated_at = ? WHERE id = ?",
    args: [now, campaignId],
  });

  const recRes = await db.execute({
    sql: `SELECT * FROM wa_campaign_recipients
          WHERE campaign_id = ? AND status = 'pending'
          ORDER BY created_at ASC
          LIMIT ?`,
    args: [campaignId, Math.min(Math.max(batchSize, 1), 50)],
  });

  let sent = 0;
  let failed = 0;

  for (const r of recRes.rows) {
    let params: string[] = [];
    try {
      const parsed = JSON.parse(String(r.params_json || "[]"));
      if (Array.isArray(parsed)) params = parsed.map(String);
    } catch {
      // ignore
    }

    try {
      const result = await sendWhatsAppMessage({
        userId: String(camp.user_id),
        waAccountId: String(camp.wa_account_id),
        to: String(r.phone),
        type: "template",
        templateName: String(camp.template_name),
        languageCode: String(camp.template_language || "en_US"),
        bodyParams: params,
      });

      await db.execute({
        sql: `UPDATE wa_campaign_recipients
              SET status = 'sent', meta_msg_id = ?, sent_at = ?
              WHERE id = ?`,
        args: [result.metaMsgId || null, new Date().toISOString(), String(r.id)],
      });
      sent++;
    } catch (err) {
      await db.execute({
        sql: `UPDATE wa_campaign_recipients
              SET status = 'failed', error = ?, sent_at = ?
              WHERE id = ?`,
        args: [
          err instanceof Error ? err.message : "Failed to dispatch template",
          new Date().toISOString(),
          String(r.id),
        ],
      });
      failed++;
    }
  }

  const remRes = await db.execute({
    sql: "SELECT COUNT(*) AS cnt FROM wa_campaign_recipients WHERE campaign_id = ? AND status = 'pending'",
    args: [campaignId],
  });
  const remaining = Number(remRes.rows[0]?.cnt || 0);
  const nextStatus = remaining === 0 ? "completed" : "running";

  await db.execute({
    sql: `UPDATE wa_campaigns
          SET sent_count = sent_count + ?,
              failed_count = failed_count + ?,
              status = ?,
              updated_at = ?
          WHERE id = ?`,
    args: [sent, failed, nextStatus, new Date().toISOString(), campaignId],
  });

  return { sent, failed, remaining };
}

export async function processDueWaCampaigns(
  maxBatchPerRun = 25
): Promise<{ campaignsProcessed: number; waMessagesSent: number; waMessagesFailed: number }> {
  const db = await ensureDb();
  const now = new Date().toISOString();
  const due = await db.execute({
    sql: `SELECT id FROM wa_campaigns
          WHERE status IN ('scheduled', 'running')
            AND (scheduled_at IS NULL OR scheduled_at <= ?)
          ORDER BY scheduled_at ASC
          LIMIT 5`,
    args: [now],
  });

  let campaignsProcessed = 0;
  let waMessagesSent = 0;
  let waMessagesFailed = 0;
  let budget = maxBatchPerRun;

  for (const row of due.rows) {
    if (budget <= 0) break;
    const res = await processSingleWaCampaign(String(row.id), budget);
    campaignsProcessed++;
    waMessagesSent += res.sent;
    waMessagesFailed += res.failed;
    budget -= res.sent + res.failed;
  }

  return { campaignsProcessed, waMessagesSent, waMessagesFailed };
}

export async function updateWaCampaignAction(
  userId: string,
  campaignId: string,
  action: "pause" | "resume" | "run_now"
): Promise<{ ok: boolean; sent?: number; failed?: number; remaining?: number }> {
  const db = await ensureDb();
  const check = await db.execute({
    sql: "SELECT id FROM wa_campaigns WHERE id = ? AND user_id = ? LIMIT 1",
    args: [campaignId, userId],
  });
  if (check.rows.length === 0) return { ok: false };

  if (action === "pause") {
    await db.execute({
      sql: "UPDATE wa_campaigns SET status = 'paused', updated_at = ? WHERE id = ?",
      args: [new Date().toISOString(), campaignId],
    });
    return { ok: true };
  }
  if (action === "resume") {
    await db.execute({
      sql: "UPDATE wa_campaigns SET status = 'scheduled', updated_at = ? WHERE id = ?",
      args: [new Date().toISOString(), campaignId],
    });
    return { ok: true };
  }

  const res = await processSingleWaCampaign(campaignId, 20);
  return { ok: true, ...res };
}

export async function deleteWaCampaign(
  userId: string,
  campaignId: string
): Promise<boolean> {
  const db = await ensureDb();
  const res = await db.execute({
    sql: "DELETE FROM wa_campaigns WHERE id = ? AND user_id = ?",
    args: [campaignId, userId],
  });
  return (res.rowsAffected || 0) > 0;
}

export async function sendWhatsAppInteractiveOrMedia(input: {
  userId: string;
  waAccountId: string;
  to: string;
  mode: "buttons" | "list" | "image" | "document" | "video";
  bodyText?: string;
  headerText?: string;
  footerText?: string;
  buttons?: Array<{ id: string; title: string }>;
  listButtonText?: string;
  listRows?: Array<{ id: string; title: string; description?: string }>;
  mediaUrl?: string;
  caption?: string;
  filename?: string;
}): Promise<{ id: string; metaMsgId: string | null; status: string }> {
  const account = await getUserWaAccount(input.userId, input.waAccountId);
  if (!account) {
    throw new Error("WhatsApp account not found in your workspace.");
  }

  const phone = normalizePhone(input.to);
  if (phone.length < 8) {
    throw new Error("Recipient phone must include country code digits.");
  }

  let payload: Record<string, unknown>;
  let logBody = "";
  let logType: string = input.mode;

  if (input.mode === "buttons") {
    const body = String(input.bodyText || "").trim();
    const btns = (input.buttons || []).slice(0, 3).filter((b) => b.title.trim());
    if (!body || btns.length === 0) {
      throw new Error("bodyText and at least 1 reply button are required.");
    }
    const interactive: Record<string, unknown> = {
      type: "button",
      body: { text: body },
      action: {
        buttons: btns.map((b, idx) => ({
          type: "reply",
          reply: {
            id: b.id?.trim() || `btn_${idx + 1}`,
            title: b.title.trim().slice(0, 20),
          },
        })),
      },
    };
    if (input.headerText?.trim()) {
      interactive.header = { type: "text", text: input.headerText.trim().slice(0, 60) };
    }
    if (input.footerText?.trim()) {
      interactive.footer = { text: input.footerText.trim().slice(0, 60) };
    }
    payload = {
      messaging_product: "whatsapp",
      recipient_type: "individual",
      to: phone,
      type: "interactive",
      interactive,
    };
    logType = "interactive_buttons";
    logBody = `${body} [${btns.map((b) => b.title.trim()).join(" | ")}]`;
  } else if (input.mode === "list") {
    const body = String(input.bodyText || "").trim();
    const rows = (input.listRows || []).slice(0, 10).filter((r) => r.title.trim());
    if (!body || rows.length === 0) {
      throw new Error("bodyText and at least 1 list row are required.");
    }
    const interactive: Record<string, unknown> = {
      type: "list",
      body: { text: body },
      action: {
        button: (input.listButtonText || "View Options").trim().slice(0, 20),
        sections: [
          {
            title: "Options",
            rows: rows.map((r, idx) => ({
              id: r.id?.trim() || `row_${idx + 1}`,
              title: r.title.trim().slice(0, 24),
              description: r.description ? r.description.trim().slice(0, 72) : undefined,
            })),
          },
        ],
      },
    };
    if (input.headerText?.trim()) {
      interactive.header = { type: "text", text: input.headerText.trim().slice(0, 60) };
    }
    if (input.footerText?.trim()) {
      interactive.footer = { text: input.footerText.trim().slice(0, 60) };
    }
    payload = {
      messaging_product: "whatsapp",
      recipient_type: "individual",
      to: phone,
      type: "interactive",
      interactive,
    };
    logType = "interactive_list";
    logBody = `${body} [Menu: ${rows.map((r) => r.title.trim()).join(", ")}]`;
  } else {
    const mediaUrl = String(input.mediaUrl || "").trim();
    if (!mediaUrl.startsWith("http://") && !mediaUrl.startsWith("https://")) {
      throw new Error("A public https:// mediaUrl is required.");
    }
    const mediaObj: Record<string, unknown> = { link: mediaUrl };
    if (input.caption?.trim()) mediaObj.caption = input.caption.trim();
    if (input.mode === "document" && input.filename?.trim()) {
      mediaObj.filename = input.filename.trim();
    }
    payload = {
      messaging_product: "whatsapp",
      recipient_type: "individual",
      to: phone,
      type: input.mode,
      [input.mode]: mediaObj,
    };
    logType = input.mode;
    logBody = `[${input.mode.toUpperCase()}] ${input.caption?.trim() || mediaUrl}`;
  }

  const res = await fetch(
    `${WA_GRAPH_BASE}/${encodeURIComponent(account.phone_number_id)}/messages`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${account.access_token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    }
  );

  const data = (await res.json()) as {
    messages?: Array<{ id?: string }>;
    error?: { message?: string };
  };

  const db = await ensureDb();
  const id = crypto.randomUUID();
  const now = new Date().toISOString();

  if (!res.ok) {
    const errMsg = data.error?.message || `Meta API HTTP ${res.status}`;
    await db.execute({
      sql: `INSERT INTO wa_messages
            (id, user_id, wa_account_id, meta_msg_id, direction, phone, type, body, status, error, created_at)
            VALUES (?, ?, ?, NULL, 'outbound', ?, ?, ?, 'failed', ?, ?)`,
      args: [id, input.userId, account.id, phone, logType, logBody, errMsg, now],
    });
    throw new Error(errMsg);
  }

  const metaMsgId = data.messages?.[0]?.id || null;
  await db.execute({
    sql: `INSERT INTO wa_messages
          (id, user_id, wa_account_id, meta_msg_id, direction, phone, type, body, status, created_at)
          VALUES (?, ?, ?, ?, 'outbound', ?, ?, ?, 'sent', ?)`,
    args: [id, input.userId, account.id, metaMsgId, phone, logType, logBody, now],
  });

  // Ensure contact exists in wa_contacts
  await db.execute({
    sql: `INSERT OR IGNORE INTO wa_contacts (id, user_id, wa_account_id, phone, name, opt_out, tags, created_at)
          VALUES (?, ?, ?, ?, '', 0, '', ?)`,
    args: [crypto.randomUUID(), input.userId, account.id, phone, now],
  });

  return { id, metaMsgId, status: "sent" };
}
