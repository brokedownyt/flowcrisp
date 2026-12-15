import { NextResponse } from "next/server";
import { getAllSettings } from "@/lib/settings";

export async function GET() {
  const settings = await getAllSettings();
  const baseUrl = settings.appUrl;

  const spec = {
    openapi: "3.1.0",
    info: {
      title: "FlowCrisp — Social & WhatsApp Automation API",
      version: "2.0.0",
      description:
        "Publish and schedule posts, Reels, and Stories to Instagram and Facebook Pages, and manage WhatsApp Cloud API messaging. Note: YouTube features are strictly web-dashboard-only inside https://flowcrisp.com/app and are completely excluded from this REST API and from MCP access.",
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
          summary: "List connected Instagram and Facebook Page accounts",
          parameters: [
            {
              name: "platform",
              in: "query",
              required: false,
              schema: { type: "string", enum: ["instagram", "facebook"] },
            },
            {
              name: "project",
              in: "query",
              required: false,
              description: "Optional project (brand) id or slug",
              schema: { type: "string" },
            },
          ],
          responses: {
            "200": { description: "List of connected Instagram and Facebook accounts" },
          },
        },
      },
      "/v2/posts": {
        get: {
          operationId: "listPosts",
          summary: "List scheduled, published, and failed Instagram and Facebook posts",
          parameters: [
            {
              name: "status",
              in: "query",
              required: false,
              schema: { type: "string", enum: ["scheduled", "publishing", "published", "failed"] },
            },
            {
              name: "platform",
              in: "query",
              required: false,
              schema: { type: "string", enum: ["instagram", "facebook"] },
            },
            {
              name: "project",
              in: "query",
              required: false,
              description: "Optional project (brand) id or slug",
              schema: { type: "string" },
            },
          ],
          responses: {
            "200": { description: "List of posts" },
          },
        },
        post: {
          operationId: "createPost",
          summary: "Publish or schedule an Instagram or Facebook Page post",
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
                              enum: ["instagram", "facebook"],
                            },
                          },
                        },
                        target: {
                          type: "object",
                          properties: {
                            targetType: {
                              type: "string",
                              enum: ["instagram", "facebook"],
                            },
                            title: { type: "string" },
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
          summary: "Get Instagram or Facebook post submission status and live public URL",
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
          summary: "Cancel or delete a scheduled Instagram or Facebook post",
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
