import { NextResponse } from "next/server";
import { getAllSettings } from "@/lib/settings";

export async function GET() {
  const settings = await getAllSettings();
  const baseUrl = settings.appUrl;

  const spec = {
    openapi: "3.1.0",
    info: {
      title: "FlowCrisp — FlowCrisp Social Automation API",
      version: "2.0.0",
      description:
        "Publish and schedule posts, Reels, and Stories to Instagram and Facebook Pages, prepare YouTube Pending-Approval drafts, and manage WhatsApp Cloud API messaging. Note: YouTube API data (comments, analytics) is excluded from this API, and any YouTube post created via /v2/posts is saved strictly as a local 'pending_approval' draft requiring explicit user approval inside the FlowCrisp web dashboard before upload.",
    },
    servers: [{ url: baseUrl }],
    components: {
      securitySchemes: {
        BearerAuth: {
          type: "http",
          scheme: "bearer",
        },
      },
    },
    security: [{ BearerAuth: [] }],
    paths: {
      "/v2/users/me/accounts": {
        get: {
          operationId: "listConnectedAccounts",
          summary: "List connected Instagram, Facebook, and YouTube accounts (YouTube accounts require manual web approval for uploads)",
          responses: {
            "200": { description: "List of connected social accounts" },
          },
        },
      },
      "/v2/posts": {
        get: {
          operationId: "listPosts",
          summary: "List pending_approval drafts, scheduled, published, and failed posts",
          responses: {
            "200": { description: "List of posts" },
          },
        },
        post: {
          operationId: "createPost",
          summary: "Publish/schedule an Instagram or Facebook post, or create a YouTube pending_approval draft (requires manual user approval in web dashboard)",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["post"],
                  properties: {
                    post: {
                      type: "object",
                      required: ["accountId", "content"],
                      properties: {
                        accountId: { type: "string" },
                        content: {
                          type: "object",
                          properties: {
                            text: { type: "string" },
                            mediaUrls: {
                              type: "array",
                              items: { type: "string" },
                            },
                            platform: {
                              type: "string",
                              enum: ["instagram", "facebook", "youtube"],
                            },
                          },
                        },
                        target: {
                          type: "object",
                          properties: {
                            targetType: {
                              type: "string",
                              enum: ["instagram", "facebook", "youtube"],
                            },
                            title: { type: "string" },
                            privacyStatus: {
                              type: "string",
                              enum: ["public", "unlisted", "private"],
                            },
                            mediaType: {
                              type: "string",
                              enum: ["post", "reel", "story"],
                            },
                          },
                        },
                      },
                    },
                    scheduledTime: {
                      type: "string",
                      format: "date-time",
                      nullable: true,
                    },
                  },
                },
              },
            },
          },
          responses: {
            "201": { description: "Post scheduled or published" },
          },
        },
      },
      "/v2/posts/{postSubmissionId}": {
        get: {
          operationId: "getPostStatus",
          summary: "Get post submission status and live public URL",
          parameters: [
            {
              name: "postSubmissionId",
              in: "path",
              required: true,
              schema: { type: "string" },
            },
          ],
          responses: {
            "200": { description: "Post details" },
          },
        },
        delete: {
          operationId: "deletePost",
          summary: "Cancel or delete a scheduled post",
          parameters: [
            {
              name: "postSubmissionId",
              in: "path",
              required: true,
              schema: { type: "string" },
            },
          ],
          responses: {
            "200": { description: "Post deleted" },
          },
        },
      },
      "/v2/comments": {
        get: {
          operationId: "getSocialComments",
          summary:
            "List recent posts (action=posts) or read viewer comments (action=comments) from connected Instagram and Facebook Pages",
          parameters: [
            {
              name: "action",
              in: "query",
              required: false,
              schema: { type: "string", enum: ["posts", "comments"] },
            },
            {
              name: "accountId",
              in: "query",
              required: true,
              schema: { type: "string" },
            },
            {
              name: "postId",
              in: "query",
              required: false,
              schema: { type: "string" },
            },
            {
              name: "sort",
              in: "query",
              required: false,
              schema: { type: "string", enum: ["top", "newest"] },
            },
            {
              name: "limit",
              in: "query",
              required: false,
              schema: { type: "number" },
            },
          ],
          responses: {
            "200": { description: "List of posts or viewer comments" },
          },
        },
      },
      "/v2/whatsapp/accounts": {
        get: {
          operationId: "listWhatsAppAccounts",
          summary: "List connected WhatsApp Cloud API accounts",
          responses: { "200": { description: "List of WhatsApp accounts" } },
        },
        post: {
          operationId: "connectWhatsAppAccount",
          summary: "Manually connect a WhatsApp Cloud API number",
          responses: { "201": { description: "WhatsApp account connected" } },
        },
      },
      "/v2/whatsapp/templates": {
        get: {
          operationId: "listWhatsAppTemplates",
          summary: "Sync message templates from Meta Graph API v22.0",
          parameters: [
            {
              name: "accountId",
              in: "query",
              required: true,
              schema: { type: "string" },
            },
          ],
          responses: { "200": { description: "List of Meta message templates" } },
        },
        post: {
          operationId: "createWhatsAppTemplate",
          summary: "Create a new WhatsApp message template on Meta",
          responses: { "201": { description: "Template submitted to Meta" } },
        },
      },
      "/v2/whatsapp/send": {
        post: {
          operationId: "sendWhatsAppMessage",
          summary:
            "Send a WhatsApp template, text, image, or document message (with opt-out protection)",
          responses: { "201": { description: "Message sent via Meta Cloud API" } },
        },
      },
      "/v2/whatsapp/messages": {
        get: {
          operationId: "listWhatsAppMessages",
          summary: "List inbound & outbound WhatsApp messages and delivery statuses",
          responses: { "200": { description: "Paginated WhatsApp message logs" } },
        },
      },
      "/v2/whatsapp/rules": {
        get: {
          operationId: "listWhatsAppRules",
          summary: "List keyword auto-reply rules",
          responses: { "200": { description: "List of auto-reply rules" } },
        },
        post: {
          operationId: "createWhatsAppRule",
          summary: "Create a keyword auto-reply rule",
          responses: { "201": { description: "Auto-reply rule created" } },
        },
      },
    },
  };

  return NextResponse.json(spec, {
    headers: { "Access-Control-Allow-Origin": "*" },
  });
}
