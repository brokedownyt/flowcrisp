import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { ensureDb } from "@/lib/db";
import { requireApiKey } from "@/lib/auth";
import { checkUserUsageLimits } from "@/lib/session";
import { publishPostById } from "@/lib/publishers";

const SERVER_INFO = {
  name: "flowcrisp-mcp",
  version: "1.0.0",
};

const MCP_TOOLS = [
  {
    name: "flowcrisp_list_accounts",
    description:
      "List all connected Instagram, Facebook, and YouTube social media accounts for the authenticated user. Call this first to get valid accountId values.",
    inputSchema: {
      type: "object",
      properties: {
        platform: {
          type: "string",
          enum: ["instagram", "facebook", "youtube"],
          description: "Optional filter by platform",
        },
      },
    },
  },
  {
    name: "flowcrisp_publish_post",
    description:
      "Publish a post immediately or schedule it for later to Instagram (Image, Reel, Story, Carousel), Facebook Page (Text, Photo, Video), or YouTube (Video/Shorts).",
    inputSchema: {
      type: "object",
      required: ["accountId", "text"],
      properties: {
        accountId: {
          type: "string",
          description: "The connected accountId returned by flowcrisp_list_accounts",
        },
        text: {
          type: "string",
          description: "Post caption, description, or message text",
        },
        mediaUrls: {
          type: "array",
          items: { type: "string" },
          description:
            "Publicly accessible image/video URLs (required for Instagram and YouTube)",
        },
        scheduledTime: {
          type: "string",
          description:
            "Optional ISO-8601 UTC timestamp (e.g. 2026-12-20T10:00:00Z). Omit to publish immediately.",
        },
        title: {
          type: "string",
          description: "Optional YouTube or Facebook video title",
        },
        privacyStatus: {
          type: "string",
          enum: ["public", "unlisted", "private"],
          description: "YouTube privacy status (default: public)",
        },
        mediaType: {
          type: "string",
          enum: ["post", "reel", "story"],
          description: "Instagram media format (default: reel for video, post for image)",
        },
        tags: {
          type: "array",
          items: { type: "string" },
          description: "Optional YouTube SEO tags array",
        },
        categoryId: {
          type: "string",
          description: "Optional YouTube category ID (default: 22)",
        },
        thumbnailUrl: {
          type: "string",
          description: "Optional public image URL for custom YouTube thumbnail",
        },
        isMadeForKids: {
          type: "boolean",
          description: "YouTube Made for Kids COPPA flag (default: false)",
        },
        shareToFeed: {
          type: "boolean",
          description: "Share Instagram Reel to main feed grid (default: true)",
        },
        link: {
          type: "string",
          description: "Optional link attachment URL for Facebook Page text posts",
        },
      },
    },
  },
  {
    name: "flowcrisp_list_posts",
    description:
      "List recent scheduled, published, or failed posts for the authenticated user.",
    inputSchema: {
      type: "object",
      properties: {
        status: {
          type: "string",
          enum: ["scheduled", "publishing", "published", "failed"],
        },
        limit: {
          type: "number",
          description: "Max posts to return (default 20, max 100)",
        },
      },
    },
  },
  {
    name: "flowcrisp_get_post_status",
    description:
      "Get the latest publishing status, live publicUrl, or errorMessage for a specific postSubmissionId.",
    inputSchema: {
      type: "object",
      required: ["postSubmissionId"],
      properties: {
        postSubmissionId: { type: "string" },
      },
    },
  },
  {
    name: "flowcrisp_delete_post",
    description: "Cancel or delete a scheduled or failed post by postSubmissionId.",
    inputSchema: {
      type: "object",
      required: ["postSubmissionId"],
      properties: {
        postSubmissionId: { type: "string" },
      },
    },
  },
  {
    name: "flowcrisp_account_usage",
    description:
      "Check the authenticated user's current FlowCrisp plan, connected account quota, and monthly post usage.",
    inputSchema: {
      type: "object",
      properties: {},
    },
  },
];

function corsHeaders() {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers":
      "Content-Type, Authorization, blotato-api-key, x-api-key, mcp-session-id",
  };
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: corsHeaders() });
}

export async function GET() {
  return NextResponse.json(
    {
      name: SERVER_INFO.name,
      version: SERVER_INFO.version,
      protocol: "MCP Streamable HTTP (JSON-RPC 2.0)",
      auth: "Pass your API key in 'Authorization: Bearer <KEY>' or 'blotato-api-key: <KEY>'",
      tools: MCP_TOOLS.map((t) => t.name),
    },
    { headers: corsHeaders() }
  );
}

async function executeTool(
  userId: string,
  name: string,
  args: Record<string, unknown>
): Promise<unknown> {
  const db = await ensureDb();

  if (name === "flowcrisp_account_usage") {
    const usage = await checkUserUsageLimits(userId);
    return {
      plan: usage.plan.id,
      planName: usage.plan.name,
      planScope: usage.plan.scope,
      entitledApps: usage.entitledApps,
      hasAllAccess: usage.hasAllAccess,
      accountsUsed: usage.accountsUsed,
      maxAccounts: usage.plan.maxAccounts,
      postsThisMonth: usage.postsThisMonth,
      maxPostsPerMonth: usage.plan.maxPostsPerMonth,
      canAddAccount: usage.canAddAccount,
      canCreatePost: usage.canCreatePost,
    };
  }

  if (name === "flowcrisp_list_accounts") {
    const platform = args.platform ? String(args.platform) : null;
    const res = platform
      ? await db.execute({
          sql: `SELECT id, platform, external_id, username, fullname FROM social_accounts
                WHERE user_id = ? AND platform = ? ORDER BY created_at DESC`,
          args: [userId, platform],
        })
      : await db.execute({
          sql: `SELECT id, platform, external_id, username, fullname FROM social_accounts
                WHERE user_id = ? ORDER BY created_at DESC`,
          args: [userId],
        });

    return {
      accounts: res.rows.map((r) => ({
        accountId: String(r.id),
        platform: String(r.platform),
        username: String(r.username),
        fullname: String(r.fullname),
      })),
    };
  }

  if (name === "flowcrisp_list_posts") {
    const status = args.status ? String(args.status) : null;
    const limit = Math.min(Number(args.limit || 20), 100);
    const res = status
      ? await db.execute({
          sql: `SELECT id, account_id, platform, status, text, scheduled_time, published_at, public_url, error_message
                FROM posts WHERE user_id = ? AND status = ? ORDER BY created_at DESC LIMIT ?`,
          args: [userId, status, limit],
        })
      : await db.execute({
          sql: `SELECT id, account_id, platform, status, text, scheduled_time, published_at, public_url, error_message
                FROM posts WHERE user_id = ? ORDER BY created_at DESC LIMIT ?`,
          args: [userId, limit],
        });

    return {
      posts: res.rows.map((r) => ({
        postSubmissionId: String(r.id),
        accountId: String(r.account_id),
        platform: String(r.platform),
        status: String(r.status),
        text: String(r.text),
        scheduledTime: r.scheduled_time ? String(r.scheduled_time) : null,
        publishedAt: r.published_at ? String(r.published_at) : null,
        publicUrl: r.public_url ? String(r.public_url) : null,
        errorMessage: r.error_message ? String(r.error_message) : null,
      })),
    };
  }

  if (name === "flowcrisp_get_post_status") {
    const postId = String(args.postSubmissionId || "");
    const res = await db.execute({
      sql: "SELECT * FROM posts WHERE id = ? AND user_id = ? LIMIT 1",
      args: [postId, userId],
    });
    if (res.rows.length === 0) {
      throw new Error(`Post not found: ${postId}`);
    }
    const r = res.rows[0];
    return {
      postSubmissionId: String(r.id),
      platform: String(r.platform),
      status: String(r.status),
      scheduledTime: r.scheduled_time ? String(r.scheduled_time) : null,
      publishedAt: r.published_at ? String(r.published_at) : null,
      publicUrl: r.public_url ? String(r.public_url) : null,
      errorMessage: r.error_message ? String(r.error_message) : null,
    };
  }

  if (name === "flowcrisp_delete_post") {
    const postId = String(args.postSubmissionId || "");
    await db.execute({
      sql: "DELETE FROM posts WHERE id = ? AND user_id = ?",
      args: [postId, userId],
    });
    return { deleted: true, postSubmissionId: postId };
  }

  if (name === "flowcrisp_publish_post") {
    const usage = await checkUserUsageLimits(userId);
    if (!usage.canCreatePost) {
      throw new Error(
        `Monthly post limit reached (${usage.postsThisMonth}/${usage.plan.maxPostsPerMonth} on ${usage.plan.name} plan). Please upgrade your plan.`
      );
    }

    const accountId = String(args.accountId || "");
    const text = String(args.text || "");
    const mediaUrls = Array.isArray(args.mediaUrls)
      ? args.mediaUrls.map(String)
      : [];
    const scheduledTime = args.scheduledTime ? String(args.scheduledTime) : null;

    const acctRes = await db.execute({
      sql: "SELECT id, platform FROM social_accounts WHERE id = ? AND user_id = ? LIMIT 1",
      args: [accountId, userId],
    });
    if (acctRes.rows.length === 0) {
      throw new Error(
        `Account '${accountId}' not found. Call flowcrisp_list_accounts first.`
      );
    }

    const platform = String(acctRes.rows[0].platform);
    const postId = crypto.randomUUID();
    const now = new Date().toISOString();
    const targetConfig = {
      title: args.title ? String(args.title) : undefined,
      privacyStatus: args.privacyStatus ? String(args.privacyStatus) : "public",
      mediaType: args.mediaType ? String(args.mediaType) : undefined,
      tags: Array.isArray(args.tags) ? args.tags.map(String) : undefined,
      categoryId: args.categoryId ? String(args.categoryId) : undefined,
      thumbnailUrl: args.thumbnailUrl ? String(args.thumbnailUrl) : undefined,
      isMadeForKids:
        typeof args.isMadeForKids === "boolean"
          ? args.isMadeForKids
          : undefined,
      shareToFeed:
        typeof args.shareToFeed === "boolean" ? args.shareToFeed : undefined,
      link: args.link ? String(args.link) : undefined,
    };

    const isFuture =
      Boolean(scheduledTime) &&
      new Date(scheduledTime!).getTime() > Date.now() + 5000;

    await db.execute({
      sql: `INSERT INTO posts (
              id, user_id, account_id, platform, status, text, media_urls, target_config,
              scheduled_time, created_at, updated_at
            ) VALUES (?, ?, ?, ?, 'scheduled', ?, ?, ?, ?, ?, ?)`,
      args: [
        postId,
        userId,
        accountId,
        platform,
        text,
        JSON.stringify(mediaUrls),
        JSON.stringify(targetConfig),
        scheduledTime,
        now,
        now,
      ],
    });

    if (isFuture) {
      return {
        postSubmissionId: postId,
        status: "scheduled",
        platform,
        scheduledTime,
      };
    }

    const outcome = await publishPostById(postId);
    return outcome;
  }

  throw new Error(`Unknown MCP tool: ${name}`);
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      jsonrpc?: string;
      id?: string | number | null;
      method?: string;
      params?: Record<string, unknown>;
    };

    const id = body.id ?? null;
    const method = body.method || "";

    // Public MCP handshake & tool discovery (no API key required to install!)
    if (method === "initialize") {
      return NextResponse.json(
        {
          jsonrpc: "2.0",
          id,
          result: {
            protocolVersion: "2024-11-05",
            capabilities: { tools: {} },
            serverInfo: SERVER_INFO,
          },
        },
        { headers: corsHeaders() }
      );
    }

    if (method === "notifications/initialized" || method === "ping") {
      return NextResponse.json(
        { jsonrpc: "2.0", id, result: {} },
        { headers: corsHeaders() }
      );
    }

    if (method === "tools/list") {
      return NextResponse.json(
        {
          jsonrpc: "2.0",
          id,
          result: { tools: MCP_TOOLS },
        },
        { headers: corsHeaders() }
      );
    }

    // Actual tool execution requires a FlowCrisp API key (free account at flowcrisp.com/signup)
    if (method === "tools/call") {
      const auth = await requireApiKey(req);
      if (!auth.ok) {
        return NextResponse.json(
          {
            jsonrpc: "2.0",
            id,
            result: {
              isError: true,
              content: [
                {
                  type: "text",
                  text: [
                    "FlowCrisp API key required to run this action.",
                    "1. Create a free account at https://flowcrisp.com/signup",
                    "2. Connect your Instagram, Facebook, or YouTube account",
                    "3. Copy your API key (fc_live_...) from https://flowcrisp.com/app?tab=ai",
                    "4. Add header \"Authorization: Bearer fc_live_...\" to your FlowCrisp MCP config.",
                  ].join("\n"),
                },
              ],
            },
          },
          { headers: corsHeaders() }
        );
      }

      const toolName = String(body.params?.name || "");
      const toolArgs = (body.params?.arguments || {}) as Record<string, unknown>;
      try {
        const output = await executeTool(auth.userId, toolName, toolArgs);
        return NextResponse.json(
          {
            jsonrpc: "2.0",
            id,
            result: {
              content: [{ type: "text", text: JSON.stringify(output, null, 2) }],
            },
          },
          { headers: corsHeaders() }
        );
      } catch (err) {
        return NextResponse.json(
          {
            jsonrpc: "2.0",
            id,
            result: {
              isError: true,
              content: [
                {
                  type: "text",
                  text: err instanceof Error ? err.message : "Tool execution error",
                },
              ],
            },
          },
          { headers: corsHeaders() }
        );
      }
    }

    return NextResponse.json(
      {
        jsonrpc: "2.0",
        id,
        error: { code: -32601, message: `Method not found: ${method}` },
      },
      { status: 400, headers: corsHeaders() }
    );
  } catch (err) {
    return NextResponse.json(
      {
        jsonrpc: "2.0",
        id: null,
        error: {
          code: -32700,
          message: err instanceof Error ? err.message : "Parse error",
        },
      },
      { status: 400, headers: corsHeaders() }
    );
  }
}
