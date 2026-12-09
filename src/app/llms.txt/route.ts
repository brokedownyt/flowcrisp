import { NextResponse } from "next/server";
import { getAllSettings } from "@/lib/settings";

export async function GET() {
  const settings = await getAllSettings();
  const baseUrl = settings.appUrl;

  const content = `# FlowCrisp (${baseUrl}) — AI Agent & MCP Integration Guide

FlowCrisp provides AI-native social media automation (Instagram, Facebook, YouTube) and automation apps that AI agents (Claude, ChatGPT, Cursor, Antigravity, OpenAI Agents) can control directly via MCP or REST API.

## 1. MCP Server (Recommended for Claude, Cursor, Antigravity, Windsurf)
- Endpoint: ${baseUrl}/api/mcp
- Transport: Streamable HTTP (JSON-RPC 2.0)
- Auth Header: Authorization: Bearer YOUR_API_KEY (or blotato-api-key: YOUR_API_KEY)

Available MCP Tools:
- flowcrisp_list_accounts: List connected Instagram, Facebook, and YouTube accounts.
- flowcrisp_publish_post: Publish immediately or schedule a post with mediaUrls and caption.
- flowcrisp_list_posts: List scheduled, published, or failed posts.
- flowcrisp_get_post_status: Check status and live public URL of a post.
- flowcrisp_delete_post: Cancel or delete a scheduled post.
- flowcrisp_account_usage: Check current plan limits and monthly post usage.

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
`;

  return new NextResponse(content, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Access-Control-Allow-Origin": "*",
    },
  });
}
