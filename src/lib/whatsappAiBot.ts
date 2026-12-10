import { ensureDb } from "@/lib/db";
import { getAllSettings } from "@/lib/settings";
import { normalizePhone } from "@/lib/whatsapp";

export type AiBotProvider = "openai" | "gemini";

export interface WaAiBotConfig {
  waAccountId: string;
  enabled: boolean;
  provider: AiBotProvider;
  model: string;
  hasAccountApiKey: boolean;
  hasGlobalApiKey: boolean;
  systemPrompt: string;
  handoffKeywords: string;
  handoffMessage: string;
}

const DEFAULT_HANDOFF_KEYWORDS =
  "agent,human,support,manager,call me,talk to human";
const DEFAULT_HANDOFF_MESSAGE =
  "Got it! I have notified a human specialist from our team — they will reply shortly.";

export async function getWaAiBotConfig(
  userId: string,
  waAccountId: string
): Promise<WaAiBotConfig | null> {
  const db = await ensureDb();
  const res = await db.execute({
    sql: `SELECT id, ai_bot_enabled, ai_bot_provider, ai_bot_model, ai_bot_api_key,
                 ai_bot_system_prompt, ai_bot_handoff_keywords, ai_bot_handoff_message
          FROM wa_accounts
          WHERE id = ? AND user_id = ? LIMIT 1`,
    args: [waAccountId, userId],
  });
  const row = res.rows[0];
  if (!row) return null;

  const provider =
    String(row.ai_bot_provider || "openai") === "gemini" ? "gemini" : "openai";
  const settings = await getAllSettings();
  const hasGlobalApiKey =
    provider === "gemini"
      ? Boolean(settings.geminiApiKey)
      : Boolean(settings.openaiApiKey);

  return {
    waAccountId: String(row.id),
    enabled: Number(row.ai_bot_enabled || 0) === 1,
    provider,
    model:
      String(row.ai_bot_model || "").trim() ||
      (provider === "gemini" ? "gemini-2.0-flash" : "gpt-4o-mini"),
    hasAccountApiKey: Boolean(String(row.ai_bot_api_key || "").trim()),
    hasGlobalApiKey,
    systemPrompt: String(row.ai_bot_system_prompt || ""),
    handoffKeywords:
      String(row.ai_bot_handoff_keywords || "").trim() ||
      DEFAULT_HANDOFF_KEYWORDS,
    handoffMessage:
      String(row.ai_bot_handoff_message || "").trim() ||
      DEFAULT_HANDOFF_MESSAGE,
  };
}

export async function updateWaAiBotConfig(
  userId: string,
  waAccountId: string,
  updates: {
    enabled?: boolean;
    provider?: AiBotProvider;
    model?: string;
    apiKey?: string;
    clearApiKey?: boolean;
    systemPrompt?: string;
    handoffKeywords?: string;
    handoffMessage?: string;
  }
): Promise<WaAiBotConfig | null> {
  const db = await ensureDb();
  const existingRes = await db.execute({
    sql: `SELECT id, ai_bot_enabled, ai_bot_provider, ai_bot_model, ai_bot_api_key,
                 ai_bot_system_prompt, ai_bot_handoff_keywords, ai_bot_handoff_message
          FROM wa_accounts
          WHERE id = ? AND user_id = ? LIMIT 1`,
    args: [waAccountId, userId],
  });
  const existing = existingRes.rows[0];
  if (!existing) return null;

  const nextProvider: AiBotProvider =
    updates.provider === "gemini" || updates.provider === "openai"
      ? updates.provider
      : String(existing.ai_bot_provider || "openai") === "gemini"
      ? "gemini"
      : "openai";

  const nextEnabled =
    updates.enabled !== undefined
      ? updates.enabled
        ? 1
        : 0
      : Number(existing.ai_bot_enabled || 0);

  const nextModel =
    updates.model !== undefined && updates.model.trim()
      ? updates.model.trim().slice(0, 80)
      : String(existing.ai_bot_model || "").trim() ||
        (nextProvider === "gemini" ? "gemini-2.0-flash" : "gpt-4o-mini");

  let nextApiKey = String(existing.ai_bot_api_key || "");
  if (updates.clearApiKey) {
    nextApiKey = "";
  } else if (updates.apiKey !== undefined && updates.apiKey.trim() !== "") {
    nextApiKey = updates.apiKey.trim();
  }

  const nextPrompt =
    updates.systemPrompt !== undefined
      ? updates.systemPrompt.slice(0, 8000)
      : String(existing.ai_bot_system_prompt || "");

  const nextKeywords =
    updates.handoffKeywords !== undefined
      ? updates.handoffKeywords.slice(0, 500)
      : String(existing.ai_bot_handoff_keywords || DEFAULT_HANDOFF_KEYWORDS);

  const nextHandoffMsg =
    updates.handoffMessage !== undefined
      ? updates.handoffMessage.slice(0, 600)
      : String(existing.ai_bot_handoff_message || DEFAULT_HANDOFF_MESSAGE);

  await db.execute({
    sql: `UPDATE wa_accounts
          SET ai_bot_enabled = ?,
              ai_bot_provider = ?,
              ai_bot_model = ?,
              ai_bot_api_key = ?,
              ai_bot_system_prompt = ?,
              ai_bot_handoff_keywords = ?,
              ai_bot_handoff_message = ?,
              updated_at = ?
          WHERE id = ? AND user_id = ?`,
    args: [
      nextEnabled,
      nextProvider,
      nextModel,
      nextApiKey,
      nextPrompt,
      nextKeywords,
      nextHandoffMsg,
      new Date().toISOString(),
      waAccountId,
      userId,
    ],
  });

  return getWaAiBotConfig(userId, waAccountId);
}

export async function setContactAiPaused(
  userId: string,
  waAccountId: string,
  rawPhone: string,
  paused: boolean
): Promise<boolean> {
  const phone = normalizePhone(rawPhone);
  if (!phone) return false;
  const db = await ensureDb();
  await db.execute({
    sql: `UPDATE wa_contacts
          SET ai_paused = ?
          WHERE user_id = ? AND wa_account_id = ? AND phone = ?`,
    args: [paused ? 1 : 0, userId, waAccountId, phone],
  });
  return true;
}

function matchesHandoffKeyword(text: string, keywordsCsv: string): boolean {
  const lower = text.trim().toLowerCase();
  if (!lower) return false;
  const keywords = keywordsCsv
    .split(",")
    .map((k) => k.trim().toLowerCase())
    .filter(Boolean);
  return keywords.some((kw) => lower.includes(kw));
}

function buildKnowledgeFallbackReply(
  systemPrompt: string,
  inboundText: string,
  handoffMessage: string
): string {
  const lines = systemPrompt
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 8);

  if (lines.length === 0) {
    return handoffMessage;
  }

  const tokens = inboundText
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((t) => t.length >= 3);

  const scored = lines
    .map((line) => {
      const lower = line.toLowerCase();
      let score = 0;
      for (const tok of tokens) {
        if (lower.includes(tok)) score += 1;
      }
      return { line, score };
    })
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score);

  if (scored.length > 0) {
    const top = scored
      .slice(0, 3)
      .map((s) => s.line)
      .join("\n");
    return `${top}\n\nReply "HUMAN" anytime if you'd like to speak with our team directly.`;
  }

  return `Thanks for your message! Here's a quick overview:\n${lines
    .slice(0, 2)
    .join("\n")}\n\nReply "HUMAN" anytime to connect with a team member.`;
}

function sanitizeWhatsAppText(raw: string): string {
  return raw
    .replace(/\*\*(.*?)\*\*/g, "*$1*") // WhatsApp bold uses single *
    .replace(/^#{1,6}\s+/gm, "")
    .trim()
    .slice(0, 1000);
}

export interface WaAiReplyResult {
  action: "reply" | "handoff" | "skipped";
  reason?: string;
  providerUsed?: string;
  replyText?: string;
}

export async function generateWaAiReply(input: {
  waAccountId: string;
  phone: string;
  contactName?: string;
  inboundText: string;
  dryRun?: boolean;
}): Promise<WaAiReplyResult> {
  const db = await ensureDb();
  const accRes = await db.execute({
    sql: `SELECT id, user_id, display_name, ai_bot_enabled, ai_bot_provider,
                 ai_bot_model, ai_bot_api_key, ai_bot_system_prompt,
                 ai_bot_handoff_keywords, ai_bot_handoff_message
          FROM wa_accounts
          WHERE id = ? LIMIT 1`,
    args: [input.waAccountId],
  });
  const acc = accRes.rows[0];
  if (!acc) {
    return { action: "skipped", reason: "WhatsApp account not found" };
  }

  if (!input.dryRun && Number(acc.ai_bot_enabled || 0) !== 1) {
    return { action: "skipped", reason: "AI Smart Chatbot is disabled" };
  }

  const phone = normalizePhone(input.phone);
  if (!input.dryRun && phone) {
    const contactRes = await db.execute({
      sql: `SELECT opt_out, ai_paused, tags FROM wa_contacts
            WHERE wa_account_id = ? AND phone = ? LIMIT 1`,
      args: [input.waAccountId, phone],
    });
    const c = contactRes.rows[0];
    if (c && Number(c.opt_out || 0) === 1) {
      return { action: "skipped", reason: "Contact opted out" };
    }
    if (c && Number(c.ai_paused || 0) === 1) {
      return { action: "skipped", reason: "AI paused for human handoff" };
    }
  }

  const handoffKeywords =
    String(acc.ai_bot_handoff_keywords || "").trim() ||
    DEFAULT_HANDOFF_KEYWORDS;
  const handoffMessage =
    String(acc.ai_bot_handoff_message || "").trim() ||
    DEFAULT_HANDOFF_MESSAGE;

  // 1. Human Handoff Detection
  if (matchesHandoffKeyword(input.inboundText, handoffKeywords)) {
    if (!input.dryRun && phone) {
      const contactRes = await db.execute({
        sql: `SELECT tags FROM wa_contacts WHERE wa_account_id = ? AND phone = ? LIMIT 1`,
        args: [input.waAccountId, phone],
      });
      const existingTags = String(contactRes.rows[0]?.tags || "")
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);
      if (!existingTags.includes("human-handoff")) {
        existingTags.push("human-handoff");
      }
      await db.execute({
        sql: `UPDATE wa_contacts
              SET ai_paused = 1, tags = ?
              WHERE wa_account_id = ? AND phone = ?`,
        args: [existingTags.join(", "), input.waAccountId, phone],
      });
    }
    return {
      action: "handoff",
      providerUsed: "handoff-guard",
      replyText: handoffMessage,
    };
  }

  const systemPrompt = String(acc.ai_bot_system_prompt || "").trim();
  const provider: AiBotProvider =
    String(acc.ai_bot_provider || "openai") === "gemini" ? "gemini" : "openai";
  const model =
    String(acc.ai_bot_model || "").trim() ||
    (provider === "gemini" ? "gemini-2.0-flash" : "gpt-4o-mini");

  const settings = await getAllSettings();
  const apiKey =
    String(acc.ai_bot_api_key || "").trim() ||
    (provider === "gemini" ? settings.geminiApiKey : settings.openaiApiKey);

  // Build short conversation history (last 6 messages) for multi-turn context
  const history: Array<{ role: "user" | "assistant"; content: string }> = [];
  if (!input.dryRun && phone) {
    const histRes = await db.execute({
      sql: `SELECT direction, body FROM wa_messages
            WHERE wa_account_id = ? AND phone = ?
            ORDER BY created_at DESC LIMIT 6`,
      args: [input.waAccountId, phone],
    });
    const rows = [...histRes.rows].reverse();
    for (const r of rows) {
      const text = String(r.body || "").trim();
      if (!text) continue;
      history.push({
        role: String(r.direction) === "inbound" ? "user" : "assistant",
        content: text.slice(0, 400),
      });
    }
  }

  const fullSystemPrompt = [
    `You are the official WhatsApp Business assistant for ${
      String(acc.display_name || "our business")
    }.`,
    `Keep replies concise, friendly, and WhatsApp-ready (under 120 words, plain text, no markdown headers).`,
    `Never invent prices, stock, or order IDs that are not in the business knowledge below. If unsure, politely offer to connect them with a human agent by replying HUMAN.`,
    systemPrompt
      ? `\n--- BUSINESS KNOWLEDGE & CATALOG ---\n${systemPrompt}`
      : "",
    input.contactName ? `\nCustomer name: ${input.contactName}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  // 2. Fallback Knowledge Matcher if no LLM key is configured
  if (!apiKey) {
    const fallback = buildKnowledgeFallbackReply(
      systemPrompt,
      input.inboundText,
      handoffMessage
    );
    return {
      action: "reply",
      providerUsed: "knowledge-fallback (add OpenAI/Gemini key for full LLM)",
      replyText: sanitizeWhatsAppText(fallback),
    };
  }

  // 3. Call LLM (OpenAI or Gemini) with strict 12s timeout
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);

  try {
    if (provider === "gemini") {
      const contents = [
        ...history.map((m) => ({
          role: m.role === "assistant" ? "model" : "user",
          parts: [{ text: m.content }],
        })),
        { role: "user", parts: [{ text: input.inboundText }] },
      ];
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
          model
        )}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: fullSystemPrompt }] },
            contents,
            generationConfig: { temperature: 0.4, maxOutputTokens: 320 },
          }),
          signal: controller.signal,
        }
      );
      const data = (await res.json()) as {
        candidates?: Array<{
          content?: { parts?: Array<{ text?: string }> };
        }>;
        error?: { message?: string };
      };
      const text =
        data.candidates?.[0]?.content?.parts
          ?.map((p) => p.text || "")
          .join("")
          .trim() || "";
      if (!res.ok || !text) {
        throw new Error(data.error?.message || "Gemini returned empty response");
      }
      return {
        action: "reply",
        providerUsed: `gemini:${model}`,
        replyText: sanitizeWhatsAppText(text),
      };
    } else {
      const messages = [
        { role: "system", content: fullSystemPrompt },
        ...history,
        { role: "user", content: input.inboundText },
      ];
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model,
          messages,
          temperature: 0.4,
          max_tokens: 320,
        }),
        signal: controller.signal,
      });
      const data = (await res.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
        error?: { message?: string };
      };
      const text = data.choices?.[0]?.message?.content?.trim() || "";
      if (!res.ok || !text) {
        throw new Error(data.error?.message || "OpenAI returned empty response");
      }
      return {
        action: "reply",
        providerUsed: `openai:${model}`,
        replyText: sanitizeWhatsAppText(text),
      };
    }
  } catch (err) {
    console.error("[FlowCrisp WA AI Bot] LLM error, falling back:", err);
    const fallback = buildKnowledgeFallbackReply(
      systemPrompt,
      input.inboundText,
      handoffMessage
    );
    return {
      action: "reply",
      providerUsed: "knowledge-fallback",
      replyText: sanitizeWhatsAppText(fallback),
    };
  } finally {
    clearTimeout(timeout);
  }
}
