import crypto from "crypto";
import { ensureDb } from "@/lib/db";
import {
  getUserWaAccount,
  normalizePhone,
  sendWhatsAppMessage,
  type WaAccountRow,
} from "@/lib/whatsapp";
import { sendWhatsAppInteractiveOrMedia } from "@/lib/whatsappPhase2";

export type WaFlowNodeType =
  | "trigger"
  | "message"
  | "buttons"
  | "tag"
  | "webhook"
  | "ai_handoff";

export interface WaFlowNode {
  id: string;
  type: WaFlowNodeType;
  label: string;
  x: number;
  y: number;
  data: {
    keywords?: string[]; // for trigger
    text?: string; // for message / buttons
    buttons?: Array<{ id: string; title: string }>; // for buttons (max 3)
    tag?: string; // for tag
    webhookUrl?: string; // for webhook
    note?: string; // for ai_handoff
  };
}

export interface WaFlowEdge {
  id: string;
  source: string;
  target: string;
  condition?: string; // optional button title or keyword match
}

export interface WaFlowItem {
  id: string;
  waAccountId: string;
  name: string;
  description: string;
  triggerKeywords: string[];
  active: boolean;
  nodes: WaFlowNode[];
  edges: WaFlowEdge[];
  runsCount: number;
  createdAt: string;
  updatedAt: string;
}

export const WA_FLOW_STARTER_TEMPLATES: Array<{
  key: string;
  name: string;
  description: string;
  triggerKeywords: string[];
  nodes: WaFlowNode[];
  edges: WaFlowEdge[];
}> = [
  {
    key: "lead_qualification",
    name: "Lead Qualification Funnel",
    description:
      "Greets new leads, qualifies B2B vs Retail with 1-tap buttons, tags CRM automatically, and routes hot leads.",
    triggerKeywords: ["hi", "hello", "price", "quote", "catalogue"],
    nodes: [
      {
        id: "n1",
        type: "trigger",
        label: "Keyword Trigger",
        x: 40,
        y: 120,
        data: { keywords: ["hi", "hello", "price", "quote", "catalogue"] },
      },
      {
        id: "n2",
        type: "buttons",
        label: "Qualify Buyer Type",
        x: 310,
        y: 120,
        data: {
          text: "Welcome! 👋 Are you inquiring for Wholesale/B2B Bulk Pricing or Retail Orders?",
          buttons: [
            { id: "b2b", title: "Wholesale / B2B" },
            { id: "retail", title: "Retail Order" },
            { id: "agent", title: "Talk to Human" },
          ],
        },
      },
      {
        id: "n3",
        type: "tag",
        label: "Tag: B2B-Lead",
        x: 610,
        y: 30,
        data: { tag: "B2B-Lead" },
      },
      {
        id: "n4",
        type: "message",
        label: "Send B2B Catalogue",
        x: 860,
        y: 30,
        data: {
          text: "Awesome! We have tagged you as a Priority B2B Dealer. Share your city & required quantity and our wholesale desk will send the rate sheet right away.",
        },
      },
      {
        id: "n5",
        type: "message",
        label: "Retail Store Info",
        x: 610,
        y: 170,
        data: {
          text: "Great! You can browse our latest collection and order directly online. Reply with the product name for instant pricing.",
        },
      },
      {
        id: "n6",
        type: "ai_handoff",
        label: "AI / Team Handoff",
        x: 610,
        y: 300,
        data: {
          note: "Connecting you to our specialist right away!",
        },
      },
    ],
    edges: [
      { id: "e1", source: "n1", target: "n2" },
      { id: "e2", source: "n2", target: "n3", condition: "Wholesale / B2B" },
      { id: "e3", source: "n3", target: "n4" },
      { id: "e4", source: "n2", target: "n5", condition: "Retail Order" },
      { id: "e5", source: "n2", target: "n6", condition: "Talk to Human" },
    ],
  },
  {
    key: "support_triage",
    name: "24/7 Support Triage",
    description:
      "Routes Order Tracking, Billing, and Technical Help inquiries automatically with CRM tagging.",
    triggerKeywords: ["help", "support", "order", "issue"],
    nodes: [
      {
        id: "n1",
        type: "trigger",
        label: "Support Trigger",
        x: 40,
        y: 130,
        data: { keywords: ["help", "support", "order", "issue"] },
      },
      {
        id: "n2",
        type: "buttons",
        label: "Triage Menu",
        x: 310,
        y: 130,
        data: {
          text: "Hi! How can our support team help you today?",
          buttons: [
            { id: "track", title: "Track Order" },
            { id: "billing", title: "Invoice / Billing" },
            { id: "other", title: "Other Issue" },
          ],
        },
      },
      {
        id: "n3",
        type: "message",
        label: "Ask Order ID",
        x: 620,
        y: 40,
        data: {
          text: "Please reply with your Order ID (e.g. ORD-1042) and we will pull up your live dispatch status.",
        },
      },
      {
        id: "n4",
        type: "tag",
        label: "Tag: Billing-Ticket",
        x: 620,
        y: 170,
        data: { tag: "Billing-Ticket" },
      },
      {
        id: "n5",
        type: "ai_handoff",
        label: "Escalate to AI/Team",
        x: 620,
        y: 290,
        data: { note: "Routing your query to our support specialist..." },
      },
    ],
    edges: [
      { id: "e1", source: "n1", target: "n2" },
      { id: "e2", source: "n2", target: "n3", condition: "Track Order" },
      { id: "e3", source: "n2", target: "n4", condition: "Invoice / Billing" },
      { id: "e4", source: "n2", target: "n5", condition: "Other Issue" },
    ],
  },
  {
    key: "product_checkout",
    name: "Product Inquiry → Instant Offer",
    description:
      "Responds to ad clicks with an interactive product menu, tags interested buyers, and delivers a booking link.",
    triggerKeywords: ["offer", "demo", "buy", "interested"],
    nodes: [
      {
        id: "n1",
        type: "trigger",
        label: "Ad / Offer Trigger",
        x: 40,
        y: 120,
        data: { keywords: ["offer", "demo", "buy", "interested"] },
      },
      {
        id: "n2",
        type: "tag",
        label: "Tag: Hot-Lead",
        x: 300,
        y: 120,
        data: { tag: "Hot-Lead" },
      },
      {
        id: "n3",
        type: "buttons",
        label: "Choose Next Step",
        x: 560,
        y: 120,
        data: {
          text: "Thanks for your interest! 🎉 Would you like our instant pricing deck or a 1-on-1 call?",
          buttons: [
            { id: "deck", title: "Get Pricing Deck" },
            { id: "call", title: "Book a Call" },
          ],
        },
      },
      {
        id: "n4",
        type: "message",
        label: "Send Pricing Link",
        x: 840,
        y: 50,
        data: {
          text: "Here is your exclusive offer! Use code SAVE20 at checkout or reply with your requirements for a custom quote.",
        },
      },
      {
        id: "n5",
        type: "message",
        label: "Confirm Call Slot",
        x: 840,
        y: 200,
        data: {
          text: "Perfect! Reply with your preferred time today (Morning / Afternoon / Evening) and our team will call you.",
        },
      },
    ],
    edges: [
      { id: "e1", source: "n1", target: "n2" },
      { id: "e2", source: "n2", target: "n3" },
      { id: "e3", source: "n3", target: "n4", condition: "Get Pricing Deck" },
      { id: "e4", source: "n3", target: "n5", condition: "Book a Call" },
    ],
  },
];

function parseFlowRow(r: Record<string, unknown>): WaFlowItem {
  let nodes: WaFlowNode[] = [];
  let edges: WaFlowEdge[] = [];
  try {
    const parsedN = JSON.parse(String(r.nodes_json || "[]"));
    if (Array.isArray(parsedN)) nodes = parsedN as WaFlowNode[];
  } catch {
    // ignore
  }
  try {
    const parsedE = JSON.parse(String(r.edges_json || "[]"));
    if (Array.isArray(parsedE)) edges = parsedE as WaFlowEdge[];
  } catch {
    // ignore
  }
  const triggerKeywords = String(r.trigger_keywords || "")
    .split(",")
    .map((k) => k.trim().toLowerCase())
    .filter(Boolean);

  return {
    id: String(r.id),
    waAccountId: String(r.wa_account_id),
    name: String(r.name || "Untitled Flow"),
    description: String(r.description || ""),
    triggerKeywords,
    active: Number(r.active || 0) === 1,
    nodes,
    edges,
    runsCount: Number(r.runs_count || 0),
    createdAt: String(r.created_at),
    updatedAt: String(r.updated_at),
  };
}

export async function listWaFlows(
  userId: string,
  waAccountId?: string
): Promise<WaFlowItem[]> {
  const db = await ensureDb();
  const where = ["user_id = ?"];
  const args: string[] = [userId];
  if (waAccountId) {
    where.push("wa_account_id = ?");
    args.push(waAccountId);
  }
  const res = await db.execute({
    sql: `SELECT * FROM wa_flows WHERE ${where.join(" AND ")} ORDER BY updated_at DESC`,
    args,
  });
  return res.rows.map((r) => parseFlowRow(r as unknown as Record<string, unknown>));
}

export async function saveWaFlow(
  userId: string,
  input: {
    id?: string;
    waAccountId: string;
    name: string;
    description?: string;
    triggerKeywords: string[] | string;
    active?: boolean;
    nodes: WaFlowNode[];
    edges: WaFlowEdge[];
  }
): Promise<WaFlowItem> {
  const account = await getUserWaAccount(userId, input.waAccountId);
  if (!account) {
    throw new Error("WhatsApp account not found in your workspace.");
  }

  const db = await ensureDb();
  const now = new Date().toISOString();
  const kwArr = Array.isArray(input.triggerKeywords)
    ? input.triggerKeywords
    : String(input.triggerKeywords || "").split(",");
  const triggerCsv = Array.from(
    new Set(kwArr.map((k) => k.trim().toLowerCase()).filter(Boolean))
  ).join(",");

  const nodesJson = JSON.stringify(Array.isArray(input.nodes) ? input.nodes : []);
  const edgesJson = JSON.stringify(Array.isArray(input.edges) ? input.edges : []);

  if (input.id) {
    const existing = await db.execute({
      sql: "SELECT id FROM wa_flows WHERE id = ? AND user_id = ? LIMIT 1",
      args: [input.id, userId],
    });
    if (existing.rows.length > 0) {
      await db.execute({
        sql: `UPDATE wa_flows
              SET name = ?, description = ?, trigger_keywords = ?, active = ?,
                  nodes_json = ?, edges_json = ?, updated_at = ?
              WHERE id = ? AND user_id = ?`,
        args: [
          input.name.trim() || "Untitled Flow",
          (input.description || "").trim(),
          triggerCsv,
          input.active ? 1 : 0,
          nodesJson,
          edgesJson,
          now,
          input.id,
          userId,
        ],
      });
      const updated = await db.execute({
        sql: "SELECT * FROM wa_flows WHERE id = ? LIMIT 1",
        args: [input.id],
      });
      return parseFlowRow(updated.rows[0] as unknown as Record<string, unknown>);
    }
  }

  const id = crypto.randomUUID();
  await db.execute({
    sql: `INSERT INTO wa_flows (
            id, user_id, wa_account_id, name, description, trigger_keywords,
            active, nodes_json, edges_json, runs_count, created_at, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)`,
    args: [
      id,
      userId,
      account.id,
      input.name.trim() || "Untitled Flow",
      (input.description || "").trim(),
      triggerCsv,
      input.active ? 1 : 0,
      nodesJson,
      edgesJson,
      now,
      now,
    ],
  });

  const created = await db.execute({
    sql: "SELECT * FROM wa_flows WHERE id = ? LIMIT 1",
    args: [id],
  });
  return parseFlowRow(created.rows[0] as unknown as Record<string, unknown>);
}

export async function toggleWaFlow(
  userId: string,
  flowId: string,
  active: boolean
): Promise<boolean> {
  const db = await ensureDb();
  const res = await db.execute({
    sql: "UPDATE wa_flows SET active = ?, updated_at = ? WHERE id = ? AND user_id = ?",
    args: [active ? 1 : 0, new Date().toISOString(), flowId, userId],
  });
  return (res.rowsAffected || 0) > 0;
}

export async function deleteWaFlow(
  userId: string,
  flowId: string
): Promise<boolean> {
  const db = await ensureDb();
  await db.execute({
    sql: "DELETE FROM wa_flow_sessions WHERE flow_id = ?",
    args: [flowId],
  });
  const res = await db.execute({
    sql: "DELETE FROM wa_flows WHERE id = ? AND user_id = ?",
    args: [flowId, userId],
  });
  return (res.rowsAffected || 0) > 0;
}

async function addTagToContact(
  account: WaAccountRow,
  phone: string,
  tag: string
): Promise<void> {
  if (!tag.trim()) return;
  const db = await ensureDb();
  const existing = await db.execute({
    sql: "SELECT id, tags FROM wa_contacts WHERE wa_account_id = ? AND phone = ? LIMIT 1",
    args: [account.id, phone],
  });
  if (existing.rows.length > 0) {
    const current = String(existing.rows[0].tags || "")
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);
    const merged = Array.from(new Set([...current, tag.trim()])).join(",");
    await db.execute({
      sql: "UPDATE wa_contacts SET tags = ? WHERE id = ?",
      args: [merged, String(existing.rows[0].id)],
    });
  }
}

/**
 * Executes active Visual Chatbot Flows on an inbound WhatsApp message.
 * Returns { handled: true } if a flow responded so downstream keyword/AI bot does not duplicate replies.
 */
export async function tryExecuteWaFlow(
  account: WaAccountRow,
  rawPhone: string,
  inboundText: string
): Promise<{ handled: boolean; flowId?: string }> {
  const phone = normalizePhone(rawPhone);
  const text = (inboundText || "").trim();
  const lower = text.toLowerCase();
  if (!phone || !lower) return { handled: false };

  const db = await ensureDb();

  // Respect contact opt_out or ai_paused
  const contactRes = await db.execute({
    sql: "SELECT opt_out, ai_paused FROM wa_contacts WHERE wa_account_id = ? AND phone = ? LIMIT 1",
    args: [account.id, phone],
  });
  if (contactRes.rows.length > 0) {
    if (
      Number(contactRes.rows[0].opt_out || 0) === 1 ||
      Number(contactRes.rows[0].ai_paused || 0) === 1
    ) {
      return { handled: false };
    }
  }

  // Load active flows for this account
  const flowsRes = await db.execute({
    sql: "SELECT * FROM wa_flows WHERE wa_account_id = ? AND active = 1 ORDER BY updated_at DESC",
    args: [account.id],
  });
  if (flowsRes.rows.length === 0) return { handled: false };
  const activeFlows = flowsRes.rows.map((r) =>
    parseFlowRow(r as unknown as Record<string, unknown>)
  );

  // 1. Check if contact has an active waiting session (within last 6 hours)
  const sessRes = await db.execute({
    sql: `SELECT * FROM wa_flow_sessions
          WHERE wa_account_id = ? AND phone = ?
          ORDER BY updated_at DESC LIMIT 1`,
    args: [account.id, phone],
  });

  let activeFlow: WaFlowItem | null = null;
  let currentNodeId: string | null = null;
  let sessionId: string | null = null;

  if (sessRes.rows.length > 0) {
    const s = sessRes.rows[0];
    const ageMs = Date.now() - new Date(String(s.updated_at)).getTime();
    if (ageMs < 6 * 60 * 60 * 1000) {
      const matchedFlow = activeFlows.find((f) => f.id === String(s.flow_id));
      if (matchedFlow) {
        const waitingNodeId = String(s.current_node_id);
        const outgoing = matchedFlow.edges.filter((e) => e.source === waitingNodeId);
        const matchedEdge =
          outgoing.find(
            (e) =>
              e.condition &&
              (lower === e.condition.trim().toLowerCase() ||
                lower.includes(e.condition.trim().toLowerCase()))
          ) || outgoing.find((e) => !e.condition);

        if (matchedEdge) {
          activeFlow = matchedFlow;
          currentNodeId = matchedEdge.target;
          sessionId = String(s.id);
        }
      }
    }
  }

  // 2. Otherwise match a flow trigger keyword
  if (!activeFlow) {
    for (const f of activeFlows) {
      const matched = f.triggerKeywords.some(
        (kw) => kw === "*" || lower === kw || lower.includes(kw)
      );
      if (matched) {
        const triggerNode = f.nodes.find((n) => n.type === "trigger");
        const firstEdge = triggerNode
          ? f.edges.find((e) => e.source === triggerNode.id)
          : null;
        if (firstEdge) {
          activeFlow = f;
          currentNodeId = firstEdge.target;
          await db.execute({
            sql: "UPDATE wa_flows SET runs_count = runs_count + 1 WHERE id = ?",
            args: [f.id],
          });
          break;
        }
      }
    }
  }

  if (!activeFlow || !currentNodeId) return { handled: false };

  // 3. Walk up to 6 nodes in sequence until we hit a `buttons` wait state, `ai_handoff`, or leaf
  let steps = 0;
  let sentAnything = false;

  while (currentNodeId && steps < 6) {
    steps++;
    const node = activeFlow.nodes.find((n) => n.id === currentNodeId);
    if (!node) break;

    if (node.type === "tag" && node.data.tag) {
      await addTagToContact(account, phone, node.data.tag);
      const next = activeFlow.edges.find((e) => e.source === node.id);
      currentNodeId = next ? next.target : null;
      continue;
    }

    if (node.type === "webhook" && node.data.webhookUrl) {
      try {
        await fetch(node.data.webhookUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            event: "wa_flow_node",
            flowId: activeFlow.id,
            flowName: activeFlow.name,
            nodeId: node.id,
            phone,
            inboundText: text,
            timestamp: new Date().toISOString(),
          }),
          signal: AbortSignal.timeout(4000),
        });
      } catch {
        // non-fatal
      }
      const next = activeFlow.edges.find((e) => e.source === node.id);
      currentNodeId = next ? next.target : null;
      continue;
    }

    if (node.type === "message" && node.data.text) {
      await sendWhatsAppMessage({
        userId: account.user_id,
        waAccountId: account.id,
        to: phone,
        type: "text",
        text: node.data.text,
      });
      sentAnything = true;
      const next = activeFlow.edges.find((e) => e.source === node.id);
      currentNodeId = next ? next.target : null;
      continue;
    }

    if (node.type === "buttons" && node.data.text) {
      const buttons = (node.data.buttons || [])
        .filter((b) => b.title?.trim())
        .slice(0, 3)
        .map((b, idx) => ({
          id: b.id || `btn_${idx + 1}`,
          title: b.title.trim().slice(0, 20),
        }));

      if (buttons.length > 0) {
        await sendWhatsAppInteractiveOrMedia({
          userId: account.user_id,
          waAccountId: account.id,
          to: phone,
          mode: "buttons",
          bodyText: node.data.text,
          buttons,
        });
      } else {
        await sendWhatsAppMessage({
          userId: account.user_id,
          waAccountId: account.id,
          to: phone,
          type: "text",
          text: node.data.text,
        });
      }
      sentAnything = true;

      // Save session waiting at this buttons node!
      const now = new Date().toISOString();
      if (sessionId) {
        await db.execute({
          sql: "UPDATE wa_flow_sessions SET current_node_id = ?, updated_at = ? WHERE id = ?",
          args: [node.id, now, sessionId],
        });
      } else {
        await db.execute({
          sql: `INSERT INTO wa_flow_sessions (id, flow_id, wa_account_id, phone, current_node_id, state_json, updated_at)
                VALUES (?, ?, ?, ?, ?, '{}', ?)`,
          args: [crypto.randomUUID(), activeFlow.id, account.id, phone, node.id, now],
        });
      }
      return { handled: true, flowId: activeFlow.id };
    }

    if (node.type === "ai_handoff") {
      if (node.data.note) {
        await sendWhatsAppMessage({
          userId: account.user_id,
          waAccountId: account.id,
          to: phone,
          type: "text",
          text: node.data.note,
        });
      }
      if (sessionId) {
        await db.execute({
          sql: "DELETE FROM wa_flow_sessions WHERE id = ?",
          args: [sessionId],
        });
      }
      // Return handled: false if no note was sent so AI Bot can pick up immediately
      return { handled: Boolean(node.data.note), flowId: activeFlow.id };
    }

    break;
  }

  // Flow reached end — clear any waiting session
  if (sessionId) {
    await db.execute({
      sql: "DELETE FROM wa_flow_sessions WHERE id = ?",
      args: [sessionId],
    });
  }

  return { handled: sentAnything, flowId: activeFlow.id };
}
