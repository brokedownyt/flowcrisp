import { NextResponse } from "next/server";
import { getAllSettings } from "@/lib/settings";
import { MCP_TOOL_REGISTRY } from "@/lib/mcp/registry";

export async function GET() {
  const settings = await getAllSettings();
  const baseUrl = settings.appUrl;

  const toolLines = MCP_TOOL_REGISTRY.map(
    (t) => `- ${t.name} [${t.app}]: ${t.description}`
  ).join("\n");

  const content = `# FlowCrisp (${baseUrl}) — Unified AI Agent & MCP Integration Guide

FlowCrisp is an AI-native SaaS suite where supported platforms (Instagram, Facebook Pages, and WhatsApp Cloud API) are controllable by humans via the dashboard AND by AI agents (Claude, ChatGPT, Cursor, Antigravity, Windsurf, OpenAI Agents, n8n) via one unified MCP Server.

Note (Google OAuth / YouTube API Policy Section III.I.15): YouTube features (channel connections, video uploads, comments, and YouTube Data API v3 Explorer) are strictly web-dashboard-only inside ${baseUrl}/app. No external MCP tool, /v2 REST API endpoint, or third-party AI agent can access YouTube API Services data or trigger YouTube actions — server-side guards reject any request targeting YouTube.

## 1. Unified Multi-App MCP Server (Recommended)
- Endpoint: ${baseUrl}/api/mcp
- Transport: Streamable HTTP (JSON-RPC 2.0)
- Public Install: initialize, ping, and tools/list require NO API key.
- Execution Auth: Authorization: Bearer YOUR_API_KEY (or x-api-key: YOUR_API_KEY)
- Get an API key at: ${baseUrl}/signup -> ${baseUrl}/app?tab=ai

Available MCP Tools (${MCP_TOOL_REGISTRY.length} total across supported FlowCrisp apps):
${toolLines}

## 2. ChatGPT Custom GPT Actions (OpenAPI 3.1)
- Import OpenAPI URL: ${baseUrl}/api/openapi.json
- Auth Type: API Key -> Bearer -> YOUR_API_KEY

## 3. FlowCrisp v2 REST API (/v2 — Instagram, Facebook Pages & WhatsApp Only)
- Base URL: ${baseUrl}/v2
- Header: Authorization: Bearer YOUR_API_KEY
- GET /v2/users/me/accounts (Instagram & Facebook Pages only)
- POST /v2/media
- POST /v2/posts (Instagram & Facebook Pages only)
- GET /v2/posts/:postSubmissionId
- GET /v2/drafts?project=... (List local FlowCrisp workspace drafts & queued items for duplicate checks — zero external API calls or OAuth data)
- POST /v2/drafts (Stage a local workspace draft as pending_approval for manual human review & 1-click approval inside ${baseUrl}/app?tab=queue; accepts project, title, text, mediaUrls, tags, categoryId, privacyStatus, thumbnailUrl, scheduledTime; auto-blocks duplicates with 409; never calls YouTube API or publishes automatically)
- GET /v2/board?project=... (Content board: paused switch and the owner's instructions, cards, requests. Read it before any work; if paused is true, do nothing for that project)
- POST /v2/board/cards (Add or update a card: project, externalKey, title, stage idea|script|making|review|scheduled|published, stageNote, notes, format, linkUrl, dueAt; happenedAt with a past date only for records brought over from another tool)
- PATCH/DELETE /v2/board/cards/:id
- GET/POST /v2/board/requests (Ask the owner for an approval or to-do: project or cardId, kind approval|todo, title, detail, linkUrl; only the owner answers, in the dashboard. If you cannot read the answer here later, send answerIn (name) and answerUrl (link) of the chat where you wait for it. Asking again with the same title updates the open request)
- DELETE /v2/board/requests/:id (Take back an open request that no longer needs an answer)
- GET /v2/comments?action=posts|comments&accountId=...&postId=... (Instagram & Facebook Pages only)

## 4. FlowCrisp WhatsApp Cloud API v27.0 (/v2/whatsapp)
- Webhook URL (Meta): ${baseUrl}/api/webhooks/whatsapp
- GET/POST /v2/whatsapp/accounts
- PATCH/DELETE /v2/whatsapp/accounts/:id (POST to test CRM webhook forwarder)
- GET/POST /v2/whatsapp/templates
- POST /v2/whatsapp/send
- GET /v2/whatsapp/messages
- GET/POST/DELETE /v2/whatsapp/rules
`;

  return new NextResponse(content, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Access-Control-Allow-Origin": "*",
    },
  });
}
