import crypto from "crypto";
import { ensureDb } from "@/lib/db";
import { getAllSettings } from "@/lib/settings";

export const WA_GRAPH_BASE = "https://graph.facebook.com/v22.0";

export interface WaAccountRow {
  id: string;
  user_id: string;
  display_name: string;
  phone_number: string;
  phone_number_id: string;
  waba_id: string;
  access_token: string;
  coexistence: number;
  forward_webhook_url: string;
  forward_webhook_secret: string;
  autoreply_enabled: number;
  status: string;
  created_at: string;
  updated_at: string;
}

export interface WaAccountPublic {
  id: string;
  displayName: string;
  phoneNumber: string;
  phoneNumberId: string;
  wabaId: string;
  coexistence: boolean;
  forwardWebhookUrl: string;
  hasForwardSecret: boolean;
  autoreplyEnabled: boolean;
  status: string;
  tokenPreview: string;
  createdAt: string;
  updatedAt: string;
}

export interface WaMessageItem {
  id: string;
  waAccountId: string;
  metaMsgId: string | null;
  direction: "inbound" | "outbound";
  phone: string;
  contactName: string | null;
  contactOptOut: boolean;
  type: string;
  templateName: string | null;
  body: string;
  status: string;
  error: string | null;
  createdAt: string;
}

export interface WaRuleItem {
  id: string;
  waAccountId: string;
  keyword: string;
  replyText: string;
  enabled: boolean;
  createdAt: string;
}

export interface WaTemplateSummary {
  id: string;
  name: string;
  language: string;
  status: string;
  category: string;
  components: Array<Record<string, unknown>>;
}

export interface WaNormalizedWebhookEvent {
  eventType: "message" | "status";
  timestamp: string;
  phoneNumberId: string;
  metaMsgId: string | null;
  phone: string;
  contactName?: string;
  direction?: "inbound" | "outbound";
  messageType?: string;
  body?: string;
  status?: string;
  error?: string | null;
  optOut?: boolean;
}

export function normalizePhone(raw: string): string {
  return String(raw || "").replace(/\D+/g, "");
}

const OPT_OUT_PATTERNS = new Set([
  "stop",
  "stop promotions",
  "stop promo",
  "unsubscribe",
  "opt out",
  "opt-out",
  "optout",
]);

export function isOptOutMessage(text: string): boolean {
  const clean = String(text || "")
    .trim()
    .toLowerCase()
    .replace(/[.!?]+$/g, "")
    .replace(/\s+/g, " ");
  return OPT_OUT_PATTERNS.has(clean);
}

export function serializeWaAccount(row: WaAccountRow): WaAccountPublic {
  const tok = String(row.access_token || "");
  const tokenPreview =
    tok.length > 10 ? `${tok.slice(0, 6)}••••${tok.slice(-4)}` : "••••";
  return {
    id: String(row.id),
    displayName: String(row.display_name || ""),
    phoneNumber: String(row.phone_number || ""),
    phoneNumberId: String(row.phone_number_id),
    wabaId: String(row.waba_id || ""),
    coexistence: Number(row.coexistence) === 1,
    forwardWebhookUrl: String(row.forward_webhook_url || ""),
    hasForwardSecret: Boolean(row.forward_webhook_secret),
    autoreplyEnabled: Number(row.autoreply_enabled) === 1,
    status: String(row.status || "active"),
    tokenPreview,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export async function listUserWaAccounts(
  userId: string
): Promise<WaAccountRow[]> {
  const db = await ensureDb();
  const res = await db.execute({
    sql: "SELECT * FROM wa_accounts WHERE user_id = ? ORDER BY created_at DESC",
    args: [userId],
  });
  return res.rows as unknown as WaAccountRow[];
}

export async function getUserWaAccount(
  userId: string,
  accountIdOrPhoneNumberId: string
): Promise<WaAccountRow | null> {
  const db = await ensureDb();
  const res = await db.execute({
    sql: `SELECT * FROM wa_accounts
          WHERE user_id = ? AND (id = ? OR phone_number_id = ?)
          LIMIT 1`,
    args: [userId, accountIdOrPhoneNumberId, accountIdOrPhoneNumberId],
  });
  if (res.rows.length === 0) return null;
  return res.rows[0] as unknown as WaAccountRow;
}

export async function getWaAccountByPhoneNumberId(
  phoneNumberId: string
): Promise<WaAccountRow | null> {
  const db = await ensureDb();
  const res = await db.execute({
    sql: "SELECT * FROM wa_accounts WHERE phone_number_id = ? LIMIT 1",
    args: [phoneNumberId],
  });
  if (res.rows.length === 0) return null;
  return res.rows[0] as unknown as WaAccountRow;
}

export async function fetchPhoneNumberMetadata(
  phoneNumberId: string,
  accessToken: string
): Promise<{ displayName: string; phoneNumber: string }> {
  try {
    const res = await fetch(
      `${WA_GRAPH_BASE}/${encodeURIComponent(
        phoneNumberId
      )}?fields=verified_name,display_phone_number`,
      {
        headers: { Authorization: `Bearer ${accessToken}` },
      }
    );
    const data = (await res.json()) as {
      verified_name?: string;
      display_phone_number?: string;
    };
    if (res.ok) {
      return {
        displayName: data.verified_name || "",
        phoneNumber: data.display_phone_number || "",
      };
    }
  } catch {
    // Non-fatal; fallback to user-provided fields
  }
  return { displayName: "", phoneNumber: "" };
}

export async function upsertWaAccount(input: {
  userId: string;
  displayName?: string;
  phoneNumber?: string;
  phoneNumberId: string;
  wabaId?: string;
  accessToken: string;
  coexistence?: boolean;
  forwardWebhookUrl?: string;
  forwardWebhookSecret?: string;
  autoreplyEnabled?: boolean;
}): Promise<WaAccountRow> {
  const phoneNumberId = String(input.phoneNumberId || "").trim();
  const accessToken = String(input.accessToken || "").trim();
  if (!phoneNumberId || !accessToken) {
    throw new Error("phoneNumberId and accessToken are required.");
  }

  let displayName = String(input.displayName || "").trim();
  let phoneNumber = String(input.phoneNumber || "").trim();
  if (!displayName || !phoneNumber) {
    const meta = await fetchPhoneNumberMetadata(phoneNumberId, accessToken);
    if (!displayName) displayName = meta.displayName || `WhatsApp ${phoneNumberId.slice(-4)}`;
    if (!phoneNumber) phoneNumber = meta.phoneNumber;
  }

  const db = await ensureDb();
  // Ensure another user doesn't silently overwrite a phone_number_id they don't own
  const existing = await db.execute({
    sql: "SELECT id, user_id FROM wa_accounts WHERE phone_number_id = ? LIMIT 1",
    args: [phoneNumberId],
  });
  if (
    existing.rows.length > 0 &&
    String(existing.rows[0].user_id) !== input.userId
  ) {
    throw new Error(
      "This WhatsApp Phone Number ID is already connected to another workspace."
    );
  }

  const now = new Date().toISOString();
  const id =
    existing.rows.length > 0 ? String(existing.rows[0].id) : crypto.randomUUID();
  const coexistence = input.coexistence === false ? 0 : 1;
  const autoreply = input.autoreplyEnabled === false ? 0 : 1;

  await db.execute({
    sql: `INSERT INTO wa_accounts (
            id, user_id, display_name, phone_number, phone_number_id, waba_id,
            access_token, coexistence, forward_webhook_url, forward_webhook_secret,
            autoreply_enabled, status, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active', ?, ?)
          ON CONFLICT(phone_number_id) DO UPDATE SET
            display_name = excluded.display_name,
            phone_number = CASE WHEN excluded.phone_number != '' THEN excluded.phone_number ELSE wa_accounts.phone_number END,
            waba_id = CASE WHEN excluded.waba_id != '' THEN excluded.waba_id ELSE wa_accounts.waba_id END,
            access_token = excluded.access_token,
            coexistence = excluded.coexistence,
            forward_webhook_url = CASE WHEN ? != '' THEN excluded.forward_webhook_url ELSE wa_accounts.forward_webhook_url END,
            forward_webhook_secret = CASE WHEN ? != '' THEN excluded.forward_webhook_secret ELSE wa_accounts.forward_webhook_secret END,
            autoreply_enabled = excluded.autoreply_enabled,
            status = 'active',
            updated_at = excluded.updated_at`,
    args: [
      id,
      input.userId,
      displayName,
      phoneNumber,
      phoneNumberId,
      String(input.wabaId || "").trim(),
      accessToken,
      coexistence,
      String(input.forwardWebhookUrl || "").trim(),
      String(input.forwardWebhookSecret || "").trim(),
      autoreply,
      now,
      now,
      String(input.forwardWebhookUrl || "").trim(),
      String(input.forwardWebhookSecret || "").trim(),
    ],
  });

  const saved = await getUserWaAccount(input.userId, id);
  if (!saved) throw new Error("Failed to save WhatsApp account.");
  return saved;
}

export async function updateWaAccount(
  userId: string,
  accountId: string,
  updates: {
    displayName?: string;
    wabaId?: string;
    accessToken?: string;
    coexistence?: boolean;
    forwardWebhookUrl?: string;
    forwardWebhookSecret?: string;
    autoreplyEnabled?: boolean;
    status?: string;
  }
): Promise<WaAccountRow> {
  const existing = await getUserWaAccount(userId, accountId);
  if (!existing) throw new Error("WhatsApp account not found.");

  const db = await ensureDb();
  const now = new Date().toISOString();
  await db.execute({
    sql: `UPDATE wa_accounts SET
            display_name = ?,
            waba_id = ?,
            access_token = ?,
            coexistence = ?,
            forward_webhook_url = ?,
            forward_webhook_secret = ?,
            autoreply_enabled = ?,
            status = ?,
            updated_at = ?
          WHERE id = ? AND user_id = ?`,
    args: [
      updates.displayName !== undefined
        ? updates.displayName.trim()
        : existing.display_name,
      updates.wabaId !== undefined ? updates.wabaId.trim() : existing.waba_id,
      updates.accessToken !== undefined && updates.accessToken.trim() !== ""
        ? updates.accessToken.trim()
        : existing.access_token,
      updates.coexistence !== undefined
        ? updates.coexistence
          ? 1
          : 0
        : existing.coexistence,
      updates.forwardWebhookUrl !== undefined
        ? updates.forwardWebhookUrl.trim()
        : existing.forward_webhook_url,
      updates.forwardWebhookSecret !== undefined
        ? updates.forwardWebhookSecret.trim()
        : existing.forward_webhook_secret,
      updates.autoreplyEnabled !== undefined
        ? updates.autoreplyEnabled
          ? 1
          : 0
        : existing.autoreply_enabled,
      updates.status !== undefined ? updates.status.trim() : existing.status,
      now,
      existing.id,
      userId,
    ],
  });

  const refreshed = await getUserWaAccount(userId, existing.id);
  if (!refreshed) throw new Error("Failed to reload WhatsApp account.");
  return refreshed;
}

export async function deleteWaAccount(
  userId: string,
  accountId: string
): Promise<boolean> {
  const db = await ensureDb();
  const res = await db.execute({
    sql: "DELETE FROM wa_accounts WHERE id = ? AND user_id = ?",
    args: [accountId, userId],
  });
  return (res.rowsAffected || 0) > 0;
}

export async function exchangeWhatsAppEmbeddedSignupCode(input: {
  userId: string;
  code: string;
  phoneNumberId?: string;
  wabaId?: string;
  coexistence?: boolean;
}): Promise<WaAccountRow> {
  const settings = await getAllSettings();
  if (!settings.metaAppId || !settings.metaAppSecret) {
    throw new Error(
      "Meta App ID & Meta App Secret must be configured in Admin Panel → Settings first."
    );
  }

  const tokenParams = new URLSearchParams({
    client_id: settings.metaAppId,
    client_secret: settings.metaAppSecret,
    code: input.code.trim(),
  });
  const tokenRes = await fetch(
    `${WA_GRAPH_BASE}/oauth/access_token?${tokenParams.toString()}`
  );
  const tokenData = (await tokenRes.json()) as {
    access_token?: string;
    error?: { message?: string };
  };
  if (!tokenRes.ok || !tokenData.access_token) {
    throw new Error(
      tokenData.error?.message ||
        "Failed to exchange Meta Embedded Signup code for WhatsApp token."
    );
  }

  const accessToken = tokenData.access_token;
  let wabaId = String(input.wabaId || "").trim();
  let phoneNumberId = String(input.phoneNumberId || "").trim();

  // Discover WABA ID from debug_token granular_scopes if not supplied by client session info
  if (!wabaId) {
    try {
      const appToken = `${settings.metaAppId}|${settings.metaAppSecret}`;
      const debugRes = await fetch(
        `${WA_GRAPH_BASE}/debug_token?input_token=${encodeURIComponent(
          accessToken
        )}&access_token=${encodeURIComponent(appToken)}`
      );
      const debugData = (await debugRes.json()) as {
        data?: {
          granular_scopes?: Array<{ scope: string; target_ids?: string[] }>;
        };
      };
      const waScope = (debugData.data?.granular_scopes || []).find(
        (s) =>
          s.scope === "whatsapp_business_management" ||
          s.scope === "whatsapp_business_messaging"
      );
      if (waScope?.target_ids?.[0]) {
        wabaId = String(waScope.target_ids[0]);
      }
    } catch {
      // Continue
    }
  }

  let displayName = "";
  let phoneNumber = "";

  // Discover phone_number_id from WABA if not supplied
  if (wabaId && !phoneNumberId) {
    const phonesRes = await fetch(
      `${WA_GRAPH_BASE}/${encodeURIComponent(
        wabaId
      )}/phone_numbers?fields=id,verified_name,display_phone_number`,
      { headers: { Authorization: `Bearer ${accessToken}` } }
    );
    const phonesData = (await phonesRes.json()) as {
      data?: Array<{
        id?: string;
        verified_name?: string;
        display_phone_number?: string;
      }>;
    };
    const first = phonesData.data?.[0];
    if (first?.id) {
      phoneNumberId = String(first.id);
      displayName = first.verified_name || "";
      phoneNumber = first.display_phone_number || "";
    }
  }

  if (!phoneNumberId) {
    throw new Error(
      "Meta did not return a WhatsApp Phone Number ID. You can connect using the Manual Connect form with your Phone Number ID, WABA ID, and Token."
    );
  }

  // Subscribe WABA to our app webhook automatically (best-effort)
  if (wabaId) {
    try {
      await fetch(
        `${WA_GRAPH_BASE}/${encodeURIComponent(wabaId)}/subscribed_apps`,
        {
          method: "POST",
          headers: { Authorization: `Bearer ${accessToken}` },
        }
      );
    } catch {
      // Non-fatal
    }
  }

  return upsertWaAccount({
    userId: input.userId,
    displayName,
    phoneNumber,
    phoneNumberId,
    wabaId,
    accessToken,
    coexistence: input.coexistence !== false,
  });
}

// ============================================================================
// TEMPLATES (META GRAPH API v22.0)
// ============================================================================
export async function listMetaTemplates(
  account: WaAccountRow
): Promise<WaTemplateSummary[]> {
  if (!account.waba_id) {
    throw new Error(
      "WABA ID is required on this WhatsApp account to sync templates from Meta."
    );
  }

  const res = await fetch(
    `${WA_GRAPH_BASE}/${encodeURIComponent(
      account.waba_id
    )}/message_templates?fields=id,name,language,status,category,components&limit=100`,
    {
      headers: { Authorization: `Bearer ${account.access_token}` },
    }
  );
  const data = (await res.json()) as {
    data?: Array<{
      id?: string;
      name?: string;
      language?: string;
      status?: string;
      category?: string;
      components?: Array<Record<string, unknown>>;
    }>;
    error?: { message?: string };
  };

  if (!res.ok || data.error) {
    throw new Error(
      `Meta Templates API error: ${data.error?.message || res.statusText}`
    );
  }

  return (data.data || []).map((t) => ({
    id: String(t.id || t.name || ""),
    name: String(t.name || ""),
    language: String(t.language || "en_US"),
    status: String(t.status || "PENDING"),
    category: String(t.category || "UTILITY"),
    components: Array.isArray(t.components) ? t.components : [],
  }));
}

export async function createMetaTemplate(
  account: WaAccountRow,
  input: {
    name: string;
    category: "UTILITY" | "MARKETING" | "AUTHENTICATION";
    language?: string;
    headerText?: string;
    bodyText: string;
    footerText?: string;
    bodyExamples?: string[];
  }
): Promise<{ id: string; status: string; category: string }> {
  if (!account.waba_id) {
    throw new Error(
      "WABA ID is required on this WhatsApp account to create templates on Meta."
    );
  }

  const safeName = input.name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, "_")
    .replace(/^_+|_+$/g, "");
  if (!safeName) {
    throw new Error("Template name must contain letters, numbers, or underscores.");
  }

  const components: Array<Record<string, unknown>> = [];
  if (input.headerText && input.headerText.trim()) {
    components.push({
      type: "HEADER",
      format: "TEXT",
      text: input.headerText.trim(),
    });
  }

  const bodyComponent: Record<string, unknown> = {
    type: "BODY",
    text: input.bodyText.trim(),
  };
  if (input.bodyExamples && input.bodyExamples.length > 0) {
    bodyComponent.example = { body_text: [input.bodyExamples] };
  }
  components.push(bodyComponent);

  if (input.footerText && input.footerText.trim()) {
    components.push({
      type: "FOOTER",
      text: input.footerText.trim(),
    });
  }

  const res = await fetch(
    `${WA_GRAPH_BASE}/${encodeURIComponent(account.waba_id)}/message_templates`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${account.access_token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        name: safeName,
        category: input.category,
        language: input.language || "en_US",
        components,
      }),
    }
  );
  const data = (await res.json()) as {
    id?: string;
    status?: string;
    category?: string;
    error?: { message?: string; error_user_msg?: string };
  };

  if (!res.ok || data.error) {
    throw new Error(
      data.error?.error_user_msg ||
        data.error?.message ||
        `Failed to create template (${res.status})`
    );
  }

  return {
    id: String(data.id || ""),
    status: String(data.status || "PENDING"),
    category: String(data.category || input.category),
  };
}

// ============================================================================
// SEND WHATSAPP MESSAGE (CLOUD API v22.0)
// ============================================================================
export interface WaSendInput {
  userId: string;
  waAccountId: string;
  to: string;
  type: "text" | "template" | "image" | "document";
  text?: string;
  templateName?: string;
  languageCode?: string;
  headerParams?: string[];
  bodyParams?: string[];
  components?: Array<Record<string, unknown>>;
  mediaUrl?: string;
  caption?: string;
  filename?: string;
  category?: "MARKETING" | "UTILITY" | "AUTHENTICATION";
  overrideOptOut?: boolean;
}

export async function sendWhatsAppMessage(input: WaSendInput): Promise<{
  id: string;
  metaMsgId: string | null;
  status: "sent" | "failed";
  phone: string;
  error?: string;
}> {
  const account = await getUserWaAccount(input.userId, input.waAccountId);
  if (!account) {
    throw new Error("WhatsApp account not found.");
  }

  const phone = normalizePhone(input.to);
  if (phone.length < 8) {
    throw new Error("Invalid recipient phone number (use E.164 digits, e.g. 919876543210).");
  }

  const db = await ensureDb();
  // Opt-out protection
  const contactRes = await db.execute({
    sql: "SELECT opt_out FROM wa_contacts WHERE wa_account_id = ? AND phone = ? LIMIT 1",
    args: [account.id, phone],
  });
  const isOptedOut =
    contactRes.rows.length > 0 && Number(contactRes.rows[0].opt_out) === 1;

  const isUtilityOverride =
    input.category === "UTILITY" && input.overrideOptOut === true;

  if (isOptedOut && !isUtilityOverride) {
    throw new Error(
      `Recipient ${phone} has opted out of WhatsApp messages. Sending is blocked (only explicit UTILITY override allowed).`
    );
  }

  // Build Meta Cloud API v22.0 payload
  const payload: Record<string, unknown> = {
    messaging_product: "whatsapp",
    recipient_type: "individual",
    to: phone,
    type: input.type,
  };

  let bodySummary = "";
  let templateName: string | null = null;

  if (input.type === "text") {
    const bodyText = String(input.text || "").trim();
    if (!bodyText) throw new Error("text is required for type='text'.");
    payload.text = { preview_url: true, body: bodyText };
    bodySummary = bodyText;
  } else if (input.type === "template") {
    const tplName = String(input.templateName || "").trim();
    if (!tplName) throw new Error("templateName is required for type='template'.");
    templateName = tplName;

    let components: Array<Record<string, unknown>> = [];
    if (Array.isArray(input.components) && input.components.length > 0) {
      components = input.components;
    } else {
      if (Array.isArray(input.headerParams) && input.headerParams.length > 0) {
        components.push({
          type: "header",
          parameters: input.headerParams.map((p) => ({
            type: "text",
            text: String(p),
          })),
        });
      }
      if (Array.isArray(input.bodyParams) && input.bodyParams.length > 0) {
        components.push({
          type: "body",
          parameters: input.bodyParams.map((p) => ({
            type: "text",
            text: String(p),
          })),
        });
      }
    }

    payload.template = {
      name: tplName,
      language: { code: input.languageCode || "en_US" },
      ...(components.length > 0 ? { components } : {}),
    };
    bodySummary = `Template: ${tplName}${
      input.bodyParams?.length ? ` [${input.bodyParams.join(", ")}]` : ""
    }`;
  } else if (input.type === "image") {
    const link = String(input.mediaUrl || "").trim();
    if (!link) throw new Error("mediaUrl is required for type='image'.");
    payload.image = {
      link,
      ...(input.caption ? { caption: input.caption } : {}),
    };
    bodySummary = input.caption ? `[Image] ${input.caption}` : `[Image] ${link}`;
  } else if (input.type === "document") {
    const link = String(input.mediaUrl || "").trim();
    if (!link) throw new Error("mediaUrl is required for type='document'.");
    payload.document = {
      link,
      ...(input.caption ? { caption: input.caption } : {}),
      ...(input.filename ? { filename: input.filename } : {}),
    };
    bodySummary = `[Document] ${input.filename || link}${
      input.caption ? ` — ${input.caption}` : ""
    }`;
  }

  const now = new Date().toISOString();
  // Ensure contact record exists
  await db.execute({
    sql: `INSERT INTO wa_contacts (id, user_id, wa_account_id, phone, name, opt_out, tags, created_at)
          VALUES (?, ?, ?, ?, '', 0, '', ?)
          ON CONFLICT(wa_account_id, phone) DO NOTHING`,
    args: [crypto.randomUUID(), account.user_id, account.id, phone, now],
  });

  const msgRowId = crypto.randomUUID();

  try {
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
      error?: { message?: string; error_user_msg?: string };
    };

    if (!res.ok || data.error) {
      const errMsg =
        data.error?.error_user_msg ||
        data.error?.message ||
        `Meta Cloud API error (${res.status})`;
      await db.execute({
        sql: `INSERT INTO wa_messages (
                id, user_id, wa_account_id, meta_msg_id, direction, phone,
                type, template_name, body, status, error, created_at
              ) VALUES (?, ?, ?, NULL, 'outbound', ?, ?, ?, ?, 'failed', ?, ?)`,
        args: [
          msgRowId,
          account.user_id,
          account.id,
          phone,
          input.type,
          templateName,
          bodySummary,
          errMsg,
          now,
        ],
      });
      throw new Error(errMsg);
    }

    const metaMsgId = data.messages?.[0]?.id
      ? String(data.messages[0].id)
      : null;

    await db.execute({
      sql: `INSERT INTO wa_messages (
              id, user_id, wa_account_id, meta_msg_id, direction, phone,
              type, template_name, body, status, error, created_at
            ) VALUES (?, ?, ?, ?, 'outbound', ?, ?, ?, ?, 'sent', NULL, ?)`,
      args: [
        msgRowId,
        account.user_id,
        account.id,
        metaMsgId,
        phone,
        input.type,
        templateName,
        bodySummary,
        now,
      ],
    });

    return {
      id: msgRowId,
      metaMsgId,
      status: "sent",
      phone,
    };
  } catch (err) {
    if (err instanceof Error) throw err;
    throw new Error("Failed to send WhatsApp message.");
  }
}

// ============================================================================
// INBOX / MESSAGES & AUTO-REPLY RULES
// ============================================================================
export async function listWaMessages(
  userId: string,
  opts: {
    waAccountId?: string;
    phone?: string;
    limit?: number;
    offset?: number;
  } = {}
): Promise<WaMessageItem[]> {
  const db = await ensureDb();
  const limit = Math.min(Math.max(Number(opts.limit) || 50, 1), 200);
  const offset = Math.max(Number(opts.offset) || 0, 0);

  const conditions = ["m.user_id = ?"];
  const args: Array<string | number> = [userId];

  if (opts.waAccountId) {
    conditions.push("m.wa_account_id = ?");
    args.push(opts.waAccountId);
  }
  if (opts.phone) {
    const cleanPhone = normalizePhone(opts.phone);
    if (cleanPhone) {
      conditions.push("m.phone LIKE ?");
      args.push(`%${cleanPhone}%`);
    }
  }

  args.push(limit, offset);

  const res = await db.execute({
    sql: `SELECT m.*, c.name AS contact_name, COALESCE(c.opt_out, 0) AS contact_opt_out
          FROM wa_messages m
          LEFT JOIN wa_contacts c
            ON c.wa_account_id = m.wa_account_id AND c.phone = m.phone
          WHERE ${conditions.join(" AND ")}
          ORDER BY m.created_at DESC
          LIMIT ? OFFSET ?`,
    args,
  });

  return res.rows.map((r) => ({
    id: String(r.id),
    waAccountId: String(r.wa_account_id),
    metaMsgId: r.meta_msg_id ? String(r.meta_msg_id) : null,
    direction: String(r.direction) === "inbound" ? "inbound" : "outbound",
    phone: String(r.phone),
    contactName: r.contact_name ? String(r.contact_name) : null,
    contactOptOut: Number(r.contact_opt_out) === 1,
    type: String(r.type || "text"),
    templateName: r.template_name ? String(r.template_name) : null,
    body: String(r.body || ""),
    status: String(r.status || "sent"),
    error: r.error ? String(r.error) : null,
    createdAt: String(r.created_at),
  }));
}

export async function listWaRules(
  userId: string,
  waAccountId?: string
): Promise<WaRuleItem[]> {
  const db = await ensureDb();
  const res = waAccountId
    ? await db.execute({
        sql: "SELECT * FROM wa_rules WHERE user_id = ? AND wa_account_id = ? ORDER BY created_at DESC",
        args: [userId, waAccountId],
      })
    : await db.execute({
        sql: "SELECT * FROM wa_rules WHERE user_id = ? ORDER BY created_at DESC",
        args: [userId],
      });

  return res.rows.map((r) => ({
    id: String(r.id),
    waAccountId: String(r.wa_account_id),
    keyword: String(r.keyword),
    replyText: String(r.reply_text),
    enabled: Number(r.enabled) === 1,
    createdAt: String(r.created_at),
  }));
}

export async function createWaRule(input: {
  userId: string;
  waAccountId: string;
  keyword: string;
  replyText: string;
  enabled?: boolean;
}): Promise<WaRuleItem> {
  const account = await getUserWaAccount(input.userId, input.waAccountId);
  if (!account) throw new Error("WhatsApp account not found.");

  const keyword = String(input.keyword || "").trim();
  const replyText = String(input.replyText || "").trim();
  if (!keyword || !replyText) {
    throw new Error("Both keyword and replyText are required.");
  }

  const db = await ensureDb();
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  const enabled = input.enabled === false ? 0 : 1;

  await db.execute({
    sql: `INSERT INTO wa_rules (id, user_id, wa_account_id, keyword, reply_text, enabled, created_at)
          VALUES (?, ?, ?, ?, ?, ?, ?)`,
    args: [id, input.userId, account.id, keyword, replyText, enabled, now],
  });

  return {
    id,
    waAccountId: account.id,
    keyword,
    replyText,
    enabled: enabled === 1,
    createdAt: now,
  };
}

export async function deleteWaRule(
  userId: string,
  ruleId: string
): Promise<boolean> {
  const db = await ensureDb();
  const res = await db.execute({
    sql: "DELETE FROM wa_rules WHERE id = ? AND user_id = ?",
    args: [ruleId, userId],
  });
  return (res.rowsAffected || 0) > 0;
}

export async function findMatchingWaRule(
  waAccountId: string,
  inboundText: string
): Promise<{ keyword: string; replyText: string } | null> {
  const clean = String(inboundText || "").trim().toLowerCase();
  if (!clean) return null;

  const db = await ensureDb();
  const res = await db.execute({
    sql: "SELECT keyword, reply_text FROM wa_rules WHERE wa_account_id = ? AND enabled = 1 ORDER BY created_at ASC",
    args: [waAccountId],
  });

  for (const row of res.rows) {
    const triggers = String(row.keyword || "")
      .split(",")
      .map((k) => k.trim().toLowerCase())
      .filter(Boolean);
    if (triggers.some((t) => clean === t || clean.includes(t))) {
      return {
        keyword: String(row.keyword),
        replyText: String(row.reply_text),
      };
    }
  }
  return null;
}

// ============================================================================
// PER-TENANT CRM WEBHOOK FORWARDER (FOLLOWS HTTP 302 FOR GOOGLE APPS SCRIPT)
// ============================================================================
export async function forwardWebhookEvents(
  account: WaAccountRow,
  events: WaNormalizedWebhookEvent[],
  opts: { timeoutMs?: number } = {}
): Promise<{ ok: boolean; status?: number; error?: string }> {
  const targetUrl = String(account.forward_webhook_url || "").trim();
  if (!targetUrl || events.length === 0) {
    return { ok: false, error: "No forward_webhook_url configured." };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), opts.timeoutMs || 4500);

  try {
    const res = await fetch(targetUrl, {
      method: "POST",
      redirect: "follow",
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        "User-Agent": "FlowCrisp-WhatsApp-Forwarder/1.0",
      },
      body: JSON.stringify({
        secret: account.forward_webhook_secret || "",
        source: "flowcrisp",
        wa_account_id: account.id,
        phone_number_id: account.phone_number_id,
        events,
      }),
    });
    return { ok: res.ok, status: res.status };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Forward request failed",
    };
  } finally {
    clearTimeout(timer);
  }
}
