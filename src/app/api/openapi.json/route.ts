import { NextResponse } from "next/server";
import { getAllSettings } from "@/lib/settings";
import {
  BOARD_ANSWER_IN_HELP,
  BOARD_ANSWER_URL_HELP,
  BOARD_HAPPENED_AT_HELP,
  BOARD_STAGE_IDS,
} from "@/lib/board.shared";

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
      "/v2/board": {
        get: {
          operationId: "getContentBoard",
          summary:
            "Read the content board before any work: paused switch, the owner's instructions, requests, and (with a project) its cards",
          parameters: [
            {
              name: "project",
              in: "query",
              required: false,
              description: "Project (brand) id or slug; without it you get a summary of all projects",
              schema: { type: "string" },
            },
          ],
          responses: { "200": { description: "Content board" } },
        },
      },
      "/v2/board/cards": {
        post: {
          operationId: "saveBoardCard",
          summary: "Add a card, or update the card with the same project and externalKey",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["project", "title"],
                  properties: {
                    project: { type: "string" },
                    externalKey: { type: "string", description: "Your own id for this video" },
                    title: { type: "string" },
                    stage: { type: "string", enum: BOARD_STAGE_IDS },
                    stageNote: { type: "string", description: "Short note, e.g. Stage 7/15" },
                    notes: { type: "string" },
                    format: { type: "string", enum: ["short", "long", "photo"] },
                    linkUrl: { type: "string" },
                    dueAt: { type: "string", format: "date-time" },
                    happenedAt: { type: "string", format: "date-time", description: BOARD_HAPPENED_AT_HELP },
                  },
                },
              },
            },
          },
          responses: {
            "200": { description: "Card updated" },
            "201": { description: "Card created" },
          },
        },
      },
      "/v2/board/requests": {
        get: {
          operationId: "listOwnerRequests",
          summary: "Read the owner's answers to your requests",
          parameters: ["project", "status", "id"].map((name) => ({
            name,
            in: "query",
            required: false,
            schema: { type: "string" },
          })),
          responses: { "200": { description: "List of requests" } },
        },
        post: {
          operationId: "askOwner",
          summary: "Ask the owner for an approval or give them a to-do (shown in Needs You)",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["title"],
                  properties: {
                    project: { type: "string" },
                    cardId: { type: "string" },
                    kind: { type: "string", enum: ["approval", "todo"] },
                    title: { type: "string" },
                    detail: { type: "string" },
                    linkUrl: { type: "string" },
                    answerIn: { type: "string", description: BOARD_ANSWER_IN_HELP },
                    answerUrl: { type: "string", description: BOARD_ANSWER_URL_HELP },
                    happenedAt: { type: "string", format: "date-time", description: BOARD_HAPPENED_AT_HELP },
                  },
                },
              },
            },
          },
          responses: { "201": { description: "Request created" } },
        },
      },
      "/v2/board/requests/{id}": {
        delete: {
          operationId: "withdrawOwnerRequest",
          summary: "Take back an open request that no longer needs an answer",
          parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
          responses: { "200": { description: "Request withdrawn" } },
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
          summary: "Sync message templates from Meta Graph API v27.0",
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
