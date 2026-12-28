import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { ensureDb } from "@/lib/db";
import { getAllSettings } from "@/lib/settings";
import {
  findMatchingWaRule,
  forwardWebhookEvents,
  getWaAccountByPhoneNumberId,
  isOptOutMessage,
  normalizePhone,
  WA_GRAPH_BASE,
  type WaAccountRow,
  type WaNormalizedWebhookEvent,
} from "@/lib/whatsapp";
import { generateWaAiReply } from "@/lib/whatsappAiBot";
import { tryExecuteWaFlow } from "@/lib/whatsappFlows";

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function verifyMetaSignature(
  rawBody: string,
  signatureHeader: string | null,
  appSecret: string
): boolean {
  if (!appSecret) return true; // Skip only if META_APP_SECRET is not configured yet
  if (!signatureHeader || !signatureHeader.startsWith("sha256=")) return false;
  const providedHex = signatureHeader.slice(7).trim();
  const expectedHex = crypto
    .createHmac("sha256", appSecret)
    .update(rawBody, "utf8")
    .digest("hex");
  return safeEqual(providedHex, expectedHex);
}

async function sendQuickAutoReply(
  account: WaAccountRow,
  toPhone: string,
  replyText: string
): Promise<void> {
  const now = new Date().toISOString();
  const db = await ensureDb();
  const rowId = crypto.randomUUID();

  try {
    const res = await fetch(
      `${WA_GRAPH_BASE}/${encodeURIComponent(account.phone_number_id)}/messages`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${account.access_token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          recipient_type: "individual",
          to: toPhone,
          type: "text",
          text: { preview_url: true, body: replyText },
        }),
      }
    );
    const data = (await res.json()) as {
      messages?: Array<{ id?: string }>;
      error?: { message?: string };
    };
    const metaId = data.messages?.[0]?.id ? String(data.messages[0].id) : null;
    await db.execute({
      sql: `INSERT INTO wa_messages (
              id, user_id, wa_account_id, meta_msg_id, direction, phone,
              type, template_name, body, status, error, created_at
            ) VALUES (?, ?, ?, ?, 'outbound', ?, 'text', NULL, ?, ?, ?, ?)`,
      args: [
        rowId,
        account.user_id,
        account.id,
        metaId,
        toPhone,
        replyText,
        res.ok && !data.error ? "sent" : "failed",
        data.error?.message || null,
        now,
      ],
    });
  } catch (err) {
    await db.execute({
      sql: `INSERT INTO wa_messages (
              id, user_id, wa_account_id, meta_msg_id, direction, phone,
              type, template_name, body, status, error, created_at
            ) VALUES (?, ?, ?, NULL, 'outbound', ?, 'text', NULL, ?, 'failed', ?, ?)`,
      args: [
        rowId,
        account.user_id,
        account.id,
        toPhone,
        replyText,
        err instanceof Error ? err.message : "Auto-reply failed",
        now,
      ],
    });
  }
}

function extractInboundBody(msg: Record<string, unknown>): {
  type: string;
  body: string;
} {
  const rawType = String(msg.type || "text");
  if (rawType === "text") {
    const textObj = msg.text as { body?: string } | undefined;
    return { type: "text", body: String(textObj?.body || "") };
  }
  if (rawType === "button") {
    const btn = msg.button as { text?: string; payload?: string } | undefined;
    return {
      type: "button",
      body: String(btn?.text || btn?.payload || "[Button Reply]"),
    };
  }
  if (rawType === "interactive") {
    const inter = msg.interactive as {
      button_reply?: { title?: string; id?: string };
      list_reply?: { title?: string; id?: string };
    };
    const reply = inter?.button_reply || inter?.list_reply;
    return {
      type: "button",
      body: String(reply?.title || reply?.id || "[Interactive Reply]"),
    };
  }
  if (rawType === "image") {
    const img = msg.image as { caption?: string; id?: string } | undefined;
    return {
      type: "image",
      body: img?.caption ? `[Image] ${img.caption}` : `[Image ${img?.id || ""}]`.trim(),
    };
  }
  if (rawType === "document") {
    const doc = msg.document as
      | { filename?: string; caption?: string; id?: string }
      | undefined;
    return {
      type: "document",
      body: `[Document] ${doc?.filename || doc?.id || "file"}${
        doc?.caption ? ` — ${doc.caption}` : ""
      }`,
    };
  }
  return { type: rawType, body: `[${rawType}]` };
}

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const mode = sp.get("hub.mode") || "";
  const verifyToken = sp.get("hub.verify_token") || "";
  const challenge = sp.get("hub.challenge") || "";

  const settings = await getAllSettings();
  const expectedToken = settings.whatsappWebhookVerifyToken;

  if (
    mode === "subscribe" &&
    expectedToken &&
    verifyToken &&
    safeEqual(verifyToken, expectedToken)
  ) {
    return new NextResponse(challenge, {
      status: 200,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }

  return new NextResponse("Forbidden", {
    status: 403,
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}

export async function POST(req: NextRequest) {
  const rawBody = await req.text();
  const settings = await getAllSettings();

  const sigHeader = req.headers.get("x-hub-signature-256");
  if (!verifyMetaSignature(rawBody, sigHeader, settings.metaAppSecret)) {
    return NextResponse.json(
      { error: "Invalid X-Hub-Signature-256 signature" },
      { status: 401 }
    );
  }

  let payload: {
    entry?: Array<{
      changes?: Array<{
        field?: string;
        value?: {
          metadata?: { phone_number_id?: string };
          contacts?: Array<{
            wa_id?: string;
            profile?: { name?: string };
          }>;
          messages?: Array<Record<string, unknown>>;
          statuses?: Array<{
            id?: string;
            recipient_id?: string;
            status?: string;
            timestamp?: string;
            errors?: Array<{ title?: string; message?: string; code?: number }>;
          }>;
        };
      }>;
    }>;
  };

  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const db = await ensureDb();
  const now = new Date().toISOString();

  for (const entry of payload.entry || []) {
    for (const change of entry.changes || []) {
      if (change.field && change.field !== "messages") continue;
      const value = change.value;
      const phoneNumberId = value?.metadata?.phone_number_id
        ? String(value.metadata.phone_number_id)
        : "";
      if (!phoneNumberId) continue;

      const account = await getWaAccountByPhoneNumberId(phoneNumberId);
      if (!account) continue;

      const forwardBatch: WaNormalizedWebhookEvent[] = [];
      const contactNameByWaId = new Map<string, string>();
      for (const c of value?.contacts || []) {
        if (c.wa_id && c.profile?.name) {
          contactNameByWaId.set(normalizePhone(c.wa_id), String(c.profile.name));
        }
      }

      // 1. Handle inbound messages
      for (const msg of value?.messages || []) {
        const metaMsgId = msg.id ? String(msg.id) : null;
        const fromPhone = normalizePhone(String(msg.from || ""));
        if (!fromPhone) continue;

        // Idempotency check on meta_msg_id
        if (metaMsgId) {
          const dup = await db.execute({
            sql: "SELECT id FROM wa_messages WHERE meta_msg_id = ? LIMIT 1",
            args: [metaMsgId],
          });
          if (dup.rows.length > 0) continue;
        }

        const { type, body } = extractInboundBody(msg);
        const contactName = contactNameByWaId.get(fromPhone) || "";
        const optedOutNow = isOptOutMessage(body);

        await db.execute({
          sql: `INSERT INTO wa_contacts (
                  id, user_id, wa_account_id, phone, name, opt_out, last_inbound_at, tags, created_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, '', ?)
                ON CONFLICT(wa_account_id, phone) DO UPDATE SET
                  name = CASE WHEN excluded.name != '' THEN excluded.name ELSE wa_contacts.name END,
                  opt_out = CASE WHEN excluded.opt_out = 1 THEN 1 ELSE wa_contacts.opt_out END,
                  last_inbound_at = excluded.last_inbound_at`,
          args: [
            crypto.randomUUID(),
            account.user_id,
            account.id,
            fromPhone,
            contactName,
            optedOutNow ? 1 : 0,
            now,
            now,
          ],
        });

        await db.execute({
          sql: `INSERT INTO wa_messages (
                  id, user_id, wa_account_id, meta_msg_id, direction, phone,
                  type, template_name, body, status, error, created_at
                ) VALUES (?, ?, ?, ?, 'inbound', ?, ?, NULL, ?, 'delivered', NULL, ?)`,
          args: [
            crypto.randomUUID(),
            account.user_id,
            account.id,
            metaMsgId,
            fromPhone,
            type,
            body,
            now,
          ],
        });

        forwardBatch.push({
          eventType: "message",
          timestamp: now,
          phoneNumberId,
          metaMsgId,
          phone: fromPhone,
          contactName: contactName || undefined,
          direction: "inbound",
          messageType: type,
          body,
          optOut: optedOutNow,
        });

        // Auto-reply inside the free 24h window (non-blocking)
        if (Number(account.autoreply_enabled) === 1) {
          if (optedOutNow) {
            void sendQuickAutoReply(
              account,
              fromPhone,
              "You have been unsubscribed from promotional messages. Reply anytime if you need order or account support."
            );
          } else {
            const flowRes = await tryExecuteWaFlow(account, fromPhone, body);
            if (!flowRes.handled) {
              const matched = await findMatchingWaRule(account.id, body);
              if (matched) {
                void sendQuickAutoReply(account, fromPhone, matched.replyText);
              } else if (body.trim()) {
                void (async () => {
                  try {
                    const aiRes = await generateWaAiReply({
                      waAccountId: account.id,
                      phone: fromPhone,
                      contactName,
                      inboundText: body,
                    });
                    if (
                      (aiRes.action === "reply" || aiRes.action === "handoff") &&
                      aiRes.replyText
                    ) {
                      await sendQuickAutoReply(account, fromPhone, aiRes.replyText);
                    }
                  } catch (err) {
                    console.error("[FlowCrisp WA AI Bot] Webhook reply error:", err);
                  }
                })();
              }
            }
          }
        }
      }

      // 2. Handle outbound delivery/read/failed statuses
      for (const st of value?.statuses || []) {
        const metaMsgId = st.id ? String(st.id) : null;
        const status = String(st.status || "").toLowerCase();
        const recipient = normalizePhone(String(st.recipient_id || ""));
        if (!metaMsgId || !status) continue;

        const errText =
          st.errors && st.errors.length > 0
            ? st.errors
                .map((e) => e.message || e.title || String(e.code || "Error"))
                .join("; ")
            : null;

        await db.execute({
          sql: `UPDATE wa_messages
                SET status = ?, error = COALESCE(?, error)
                WHERE meta_msg_id = ? AND wa_account_id = ?`,
          args: [status, errText, metaMsgId, account.id],
        });

        forwardBatch.push({
          eventType: "status",
          timestamp: now,
          phoneNumberId,
          metaMsgId,
          phone: recipient,
          status,
          error: errText,
        });
      }

      // 3. Fire-and-forget CRM webhook forwarding (follows HTTP 302 for Google Apps Script)
      if (account.forward_webhook_url && forwardBatch.length > 0) {
        void forwardWebhookEvents(account, forwardBatch);
      }
    }
  }

  return NextResponse.json({ ok: true });
}
