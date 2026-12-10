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
        "Publish and schedule posts, Reels, and Shorts to Instagram, Facebook, and YouTube. Drop-in Blotato v2 compatible API for ChatGPT Custom GPT Actions, AI Agents, and automation tools.",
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
          summary: "List connected Instagram, Facebook, and YouTube accounts",
          responses: {
            "200": { description: "List of connected social accounts" },
          },
        },
      },
      "/v2/posts": {
        get: {
          operationId: "listPosts",
          summary: "List scheduled, published, and failed posts",
          responses: {
            "200": { description: "List of posts" },
          },
        },
        post: {
          operationId: "createPost",
          summary: "Publish immediately or schedule a social media post",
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
            "List recent posts (action=posts) or read viewer comments (action=comments) from YouTube, Instagram, and Facebook Pages",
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
              required: false,
              schema: { type: "string" },
            },
            {
              name: "postId",
              in: "query",
              required: false,
              schema: { type: "string" },
            },
            {
              name: "youtubeUrl",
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
    },
  };

  return NextResponse.json(spec, {
    headers: { "Access-Control-Allow-Origin": "*" },
  });
}
