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

FlowCrisp is an AI-native SaaS suite where EVERY app (FlowCrisp Social, AI Carousel & Visual Studio, and all future apps) is controllable by humans via the dashboard AND directly by AI agents (Claude, ChatGPT, Cursor, Antigravity, Windsurf, OpenAI Agents, n8n) via one unified MCP Server.

## 1. Unified Multi-App MCP Server (Recommended)
- Endpoint: ${baseUrl}/api/mcp
- Transport: Streamable HTTP (JSON-RPC 2.0)
- Public Install: initialize, ping, and tools/list require NO API key.
- Execution Auth: Authorization: Bearer YOUR_API_KEY (or blotato-api-key: YOUR_API_KEY)
- Get a free API key at: ${baseUrl}/signup -> ${baseUrl}/app?tab=ai

Available MCP Tools (${MCP_TOOL_REGISTRY.length} total across all FlowCrisp apps):
${toolLines}

## 2. ChatGPT Custom GPT Actions (OpenAPI 3.1)
- Import OpenAPI URL: ${baseUrl}/api/openapi.json
- Auth Type: API Key -> Bearer -> YOUR_API_KEY

## 3. Blotato-Compatible REST API (/v2)
- Base URL: ${baseUrl}/v2
- Header: blotato-api-key: YOUR_API_KEY
- GET /v2/users/me/accounts
- POST /v2/media
- POST /v2/posts
- GET /v2/posts/:postSubmissionId
- GET /v2/comments?action=posts|comments&accountId=...&postId=... (or youtubeUrl=...)

## 4. FlowCrisp WhatsApp Cloud API v22.0 (/v2/whatsapp)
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
