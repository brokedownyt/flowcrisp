import crypto from "crypto";
import { ensureDb } from "@/lib/db";
import {
  generateUniqueProjectSlug,
  resolveUserProjectId,
  sanitizeProjectColor,
} from "@/lib/projects";
import { checkUserUsageLimits, recordMonthlyPostUsage } from "@/lib/session";
import { publishPostById } from "@/lib/publishers";
import {
  ALL_PLAN_IDS,
  APPS,
  PLANS,
  resolveCustomBundlePlan,
  type AppId,
} from "@/lib/plans";
import {
  assertAccountNotPaused,
  answerRequest,
  createRequest,
  getBoardForAgents,
  resolveCardId,
  saveCard,
} from "@/lib/board";
import {
  BOARD_ANSWER_IN_HELP,
  BOARD_ANSWER_URL_HELP,
  BOARD_HAPPENED_AT_HELP,
  BOARD_STAGE_IDS,
} from "@/lib/board.shared";
import {
  getPostCommentsForAccount,
  getUserSocialAccount,
  listAccountPosts,
  listInstagramConversations,
  listUserSocialMetrics,
  replyToComment,
  sendInstagramDirectMessage,
  type CommentSort,
} from "@/lib/comments";
import {
  generateAiWhatsAppTemplate,
  getUserWaAccount,
  getWaAccountHealth,
  listMetaTemplates,
  listUserWaAccounts,
  listWaMessages,
  sendWhatsAppMessage,
  serializeWaAccount,
} from "@/lib/whatsapp";
import {
  generateWaAiReply,
  updateWaAiBotConfig,
  type AiBotProvider,
} from "@/lib/whatsappAiBot";
import {
  createRetargetCampaign,
  createWaCampaign,
  getCampaignRetargetRecipients,
  listWaContacts,
  sendWhatsAppInteractiveOrMedia,
  upsertWaContactsBulk,
  type WaRetargetSegment,
} from "@/lib/whatsappPhase2";
import {
  WA_FLOW_STARTER_TEMPLATES,
  deleteWaFlow,
  listWaFlows,
  saveWaFlow,
  toggleWaFlow,
  type WaFlowEdge,
  type WaFlowNode,
} from "@/lib/whatsappFlows";
import {
  createSupportRequest,
  listPublicCommunityRequests,
  listUserSupportRequests,
  type SupportAppScope,
  type SupportRequestType,
} from "@/lib/support";

export interface McpToolDefinition {
  app: AppId | "suite";
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
  handler: (userId: string, args: Record<string, unknown>) => Promise<unknown>;
}

/**
 * Unified Multi-App MCP Tool Registry
 * Every FlowCrisp app (Social [IG/FB], WhatsApp Cloud API, and future apps) registers
 * its MCP tools here so AI agents (Claude, Cursor, ChatGPT, Antigravity, n8n)
 * can operate supported FlowCrisp apps from a single /api/mcp endpoint.
 * Note: YouTube API features are strictly web-dashboard-only per Section III.I.15.
 */
export const MCP_TOOL_REGISTRY: McpToolDefinition[] = [
  // =========================================================================
  // SUITE & WORKSPACE TOOLS
  // =========================================================================
  {
    app: "suite",
    name: "flowcrisp_list_apps",
    description:
      "List all live FlowCrisp Suite apps (FlowCrisp Social and FlowCrisp WhatsApp), their standalone pricing, unlock status, and available MCP tools.",
    inputSchema: {
      type: "object",
      properties: {},
    },
    handler: async (userId) => {
      const usage = await checkUserUsageLimits(userId);
      const apps = Object.values(APPS).map((app) => ({
        id: app.id,
        name: app.name,
        shortName: app.shortName,
        tagline: app.tagline,
        status: app.status,
        standalonePlanId: app.standalonePlanId,
        priceInr: app.priceInr,
        priceUsd: app.priceUsd,
        unlocked:
          usage.hasAllAccess || usage.entitledApps.includes(app.id),
        mcpTools: MCP_TOOL_REGISTRY.filter((t) => t.app === app.id).map(
          (t) => t.name
        ),
      }));
      return {
        suite: "FlowCrisp",
        plan: usage.plan.id,
        hasAllAccess: usage.hasAllAccess,
        apps,
      };
    },
  },
  {
    app: "suite",
    name: "flowcrisp_account_usage",
    description:
      "Check the authenticated user's current FlowCrisp plan, entitled apps, social account quota, monthly post usage, and WhatsApp number quota.",
    inputSchema: {
      type: "object",
      properties: {},
    },
    handler: async (userId) => {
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
        waNumbersUsed: usage.waNumbersUsed,
        maxWaNumbers: usage.maxWaNumbers,
        canAddAccount: usage.canAddAccount,
        canCreatePost: usage.canCreatePost,
        canUseWhatsApp: usage.canUseWhatsApp,
        canAddWaNumber: usage.canAddWaNumber,
      };
    },
  },
  {
    app: "suite",
    name: "flowcrisp_get_pricing",
    description:
      "Get FlowCrisp modular per-app standalone prices (Social and WhatsApp), All-Access bundle discounts, and Agency Unlimited pricing in INR & USD. Optionally pass apps[] to calculate an exact custom bundle.",
    inputSchema: {
      type: "object",
      properties: {
        apps: {
          type: "array",
          items: { type: "string", enum: ["social", "whatsapp"] },
          description:
            "Optional list of apps to calculate a custom bundle price & discount (e.g. ['social', 'whatsapp']).",
        },
      },
    },
    handler: async (_userId, args) => {
      const requestedApps = Array.isArray(args.apps)
        ? args.apps.map((a) => String(a))
        : [];
      const customBundle =
        requestedApps.length > 0 ? resolveCustomBundlePlan(requestedApps) : null;
      return {
        currency: ["INR", "USD"],
        billingCycle: "monthly",
        customBundle,
        standaloneApps: Object.values(APPS).map((a) => ({
          id: a.id,
          name: a.name,
          planId: a.standalonePlanId,
          priceInr: a.priceInr,
          priceUsd: a.priceUsd,
          competitorLabel: a.competitorLabel,
          competitorPriceInr: a.competitorPriceInr,
          competitorPriceUsd: a.competitorPriceUsd,
        })),
        plans: ALL_PLAN_IDS.map((id) => {
          const p = PLANS[id];
          return {
            id: p.id,
            name: p.name,
            scope: p.scope,
            includedApps: p.includedApps,
            priceInr: p.priceInr,
            priceUsd: p.priceUsd,
            maxAccounts: p.maxAccounts,
            maxPostsPerMonth: p.maxPostsPerMonth,
            maxWaNumbers: p.maxWaNumbers,
            maxWaContacts: p.maxWaContacts,
            dailyResearchLimit: p.dailyResearchLimit,
          };
        }),
        checkoutUrl: "https://flowcrisp.com/app?tab=billing",
      };
    },
  },

  // =========================================================================
  // APP #1: FLOWCRISP SOCIAL (INSTAGRAM & FACEBOOK PAGES ONLY — NO YOUTUBE)
  // =========================================================================
  {
    app: "social",
    name: "flowcrisp_list_accounts",
    description:
      "[FlowCrisp Social] List connected Instagram and Facebook Page accounts for the authenticated user, optionally filtered by project (brand). (YouTube channels are strictly web-dashboard-only and excluded from MCP/API access.)",
    inputSchema: {
      type: "object",
      properties: {
        platform: {
          type: "string",
          enum: ["instagram", "facebook"],
          description: "Optional filter by platform (instagram or facebook)",
        },
        project: {
          type: "string",
          description: "Optional project (brand) id or slug from flowcrisp_list_projects",
        },
      },
    },
    handler: async (userId, args) => {
      const db = await ensureDb();
      const platform = args.platform ? String(args.platform).toLowerCase() : null;
      if (platform === "youtube") {
        throw new Error(
          "YouTube accounts and actions are exclusively available inside the FlowCrisp web dashboard (https://flowcrisp.com/app) and are excluded from MCP and external REST API access."
        );
      }
      const conds = ["a.user_id = ?", "a.platform != 'youtube'"];
      const sqlArgs: (string | number)[] = [userId];
      if (platform) {
        conds.push("a.platform = ?");
        sqlArgs.push(platform);
      }
      if (args.project) {
        const pid = await resolveUserProjectId(userId, String(args.project));
        if (!pid) throw new Error(`Project '${String(args.project)}' not found. Call flowcrisp_list_projects first.`);
        conds.push("a.project_id = ?");
        sqlArgs.push(pid);
      }
      const res = await db.execute({
        sql: `SELECT a.id, a.platform, a.external_id, a.username, a.fullname, a.project_id, p.name AS project_name
              FROM social_accounts a LEFT JOIN social_projects p ON p.id = a.project_id
              WHERE ${conds.join(" AND ")} ORDER BY a.created_at DESC`,
        args: sqlArgs,
      });

      return {
        accounts: res.rows.map((r) => ({
          accountId: String(r.id),
          platform: String(r.platform),
          username: String(r.username),
          fullname: String(r.fullname),
          projectId: r.project_id ? String(r.project_id) : null,
          projectName: r.project_name ? String(r.project_name) : null,
        })),
      };
    },
  },
  {
    app: "social",
    name: "flowcrisp_list_projects",
    description:
      "[FlowCrisp Social] List your projects (brands) with their connected Instagram/Facebook accounts count. Use a project id or slug to filter accounts and posts.",
    inputSchema: { type: "object", properties: {} },
    handler: async (userId) => {
      const db = await ensureDb();
      const res = await db.execute({
        sql: `SELECT p.id, p.name, p.slug, p.color, p.description,
                (SELECT COUNT(*) FROM social_accounts a WHERE a.project_id = p.id AND a.platform != 'youtube') AS account_count
              FROM social_projects p WHERE p.user_id = ? ORDER BY p.created_at ASC`,
        args: [userId],
      });
      return {
        projects: res.rows.map((r) => ({
          projectId: String(r.id),
          name: String(r.name),
          slug: String(r.slug),
          color: String(r.color),
          description: String(r.description || ""),
          accountCount: Number(r.account_count || 0),
        })),
      };
    },
  },
  {
    app: "social",
    name: "flowcrisp_create_project",
    description:
      "[FlowCrisp Social] Create a new project (brand/channel group), e.g. 'Clues & Lies', to organize connected accounts.",
    inputSchema: {
      type: "object",
      required: ["name"],
      properties: {
        name: { type: "string", description: "Project / brand name" },
        color: { type: "string", description: "Optional hex color like #6366f1" },
        description: { type: "string" },
      },
    },
    handler: async (userId, args) => {
      const name = String(args.name || "").trim().slice(0, 60);
      if (!name) throw new Error("Project name is required.");
      const db = await ensureDb();
      const id = crypto.randomUUID();
      const now = new Date().toISOString();
      const slug = await generateUniqueProjectSlug(userId, name);
      await db.execute({
        sql: `INSERT INTO social_projects (id, user_id, name, slug, color, description, created_at, updated_at)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [
          id,
          userId,
          name,
          slug,
          sanitizeProjectColor(args.color ? String(args.color) : null),
          String(args.description || "").trim().slice(0, 300),
          now,
          now,
        ],
      });
      return { projectId: id, slug, name };
    },
  },
  {
    app: "social",
    name: "flowcrisp_assign_account_project",
    description:
      "[FlowCrisp Social] Move a connected Instagram or Facebook account into a project (or pass an empty project to unassign). YouTube accounts are web-dashboard-only.",
    inputSchema: {
      type: "object",
      required: ["accountId"],
      properties: {
        accountId: { type: "string", description: "accountId from flowcrisp_list_accounts" },
        project: { type: "string", description: "Project id or slug. Empty/omitted = unassign." },
      },
    },
    handler: async (userId, args) => {
      const db = await ensureDb();
      const accountId = String(args.accountId || "").trim();
      const acc = await db.execute({
        sql: "SELECT id, platform FROM social_accounts WHERE id = ? AND user_id = ? LIMIT 1",
        args: [accountId, userId],
      });
      if (!acc.rows[0]) throw new Error(`Account '${accountId}' not found. Call flowcrisp_list_accounts first.`);
      if (String(acc.rows[0].platform) === "youtube") {
        throw new Error(
          "YouTube accounts are exclusively managed inside the FlowCrisp web dashboard and are excluded from MCP and external REST API access."
        );
      }
      let projectId: string | null = null;
      if (args.project) {
        projectId = await resolveUserProjectId(userId, String(args.project));
        if (!projectId) throw new Error(`Project '${String(args.project)}' not found. Call flowcrisp_list_projects first.`);
      }
      await db.execute({
        sql: "UPDATE social_accounts SET project_id = ?, updated_at = ? WHERE id = ? AND user_id = ?",
        args: [projectId, new Date().toISOString(), accountId, userId],
      });
      return { ok: true, accountId, projectId };
    },
  },
  {
    app: "social",
    name: "flowcrisp_get_board",
    description:
      "[FlowCrisp Social] Read the content board. ALWAYS call this before you plan, make or post anything for a project: if 'paused' is true, do no work for it, and follow the owner's 'instructions'. Also returns the owner's answers to your requests (status approved, changes or done, with responseNote). Without a project you get a summary of all projects; with one you also get its cards.",
    inputSchema: {
      type: "object",
      properties: {
        project: { type: "string", description: "Project id or slug" },
      },
    },
    handler: (userId, args) => getBoardForAgents(userId, args.project),
  },
  {
    app: "social",
    name: "flowcrisp_save_card",
    description:
      "[FlowCrisp Social] Add a video or post idea to a project's content board, or update it as the work moves on. Pass your own stable externalKey so that the same card is updated next time. The card moves to Review, Scheduled and Published by itself along with a FlowCrisp draft or post that has the same title or cardId.",
    inputSchema: {
      type: "object",
      properties: {
        project: { type: "string", description: "Project id or slug (required for a new card)" },
        externalKey: { type: "string", description: "Your own id for this video, unique in the project" },
        cardId: { type: "string", description: "Update this card instead of project + externalKey" },
        title: { type: "string" },
        stage: { type: "string", enum: BOARD_STAGE_IDS },
        stageNote: { type: "string", description: "Short progress note shown on the card, e.g. 'Stage 7/15' or 'Voice done'" },
        notes: { type: "string", description: "Longer notes, script link or plan" },
        format: { type: "string", enum: ["short", "long", "photo"] },
        linkUrl: { type: "string", description: "Link to the script, preview or finished video" },
        dueAt: { type: "string", description: "Planned date, ISO-8601" },
        happenedAt: { type: "string", description: BOARD_HAPPENED_AT_HELP },
      },
    },
    handler: async (userId, args) => saveCard(userId, args, "ai"),
  },
  {
    app: "social",
    name: "flowcrisp_ask_owner",
    description:
      "[FlowCrisp Social] Ask the owner for an approval (script, preview, thumbnail) or give them a to-do. It appears in their 'Needs You' list. Only the owner can answer; read the answer later with flowcrisp_get_board. Pass withdrawId to take back an open request that no longer needs an answer.",
    inputSchema: {
      type: "object",
      properties: {
        project: { type: "string", description: "Project id or slug (not needed with cardId)" },
        cardId: { type: "string", description: "Card this is about" },
        kind: { type: "string", enum: ["approval", "todo"], description: "Default: approval" },
        title: { type: "string", description: "What the owner has to decide or do, in one line (required for a new request)" },
        detail: { type: "string" },
        linkUrl: { type: "string", description: "Link to what should be checked" },
        answerIn: { type: "string", description: BOARD_ANSWER_IN_HELP },
        answerUrl: { type: "string", description: BOARD_ANSWER_URL_HELP },
        happenedAt: { type: "string", description: BOARD_HAPPENED_AT_HELP },
        withdrawId: { type: "string", description: "Id of an open request to take back; the other fields are then ignored" },
      },
    },
    handler: async (userId, args) =>
      args.withdrawId
        ? answerRequest(userId, String(args.withdrawId), "dismissed", "", "ai")
        : createRequest(userId, args, "ai"),
  },
  {
    app: "social",
    name: "flowcrisp_publish_post",
    description:
      "[FlowCrisp Social] Publish or schedule a post to Instagram (Image, Reel, Story, Multi-Image Carousel) or Facebook Page (Text, Photo, Video). YouTube is strictly web-dashboard-only and excluded from MCP/API access.",
    inputSchema: {
      type: "object",
      required: ["accountId", "text"],
      properties: {
        accountId: {
          type: "string",
          description: "The connected Instagram or Facebook accountId returned by flowcrisp_list_accounts",
        },
        text: {
          type: "string",
          description: "Post caption or message text",
        },
        mediaUrls: {
          type: "array",
          items: { type: "string" },
          description:
            "Publicly accessible image/video URLs (required for Instagram)",
        },
        scheduledTime: {
          type: "string",
          description:
            "Optional ISO-8601 UTC timestamp (e.g. 2026-12-20T10:00:00Z) to schedule for later.",
        },
        title: {
          type: "string",
          description: "Optional Facebook video title",
        },
        mediaType: {
          type: "string",
          enum: ["post", "reel", "story"],
          description: "Instagram media format (default: reel for video, post for image/carousel)",
        },
        shareToFeed: {
          type: "boolean",
          description: "Share Instagram Reel to main feed grid (default: true)",
        },
        link: {
          type: "string",
          description: "Optional link attachment URL for Facebook Page text posts",
        },
        cardId: {
          type: "string",
          description: "Optional content board card (from flowcrisp_get_board) that should move along with this post",
        },
      },
    },
    handler: async (userId, args) => {
      const db = await ensureDb();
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
      if (platform === "youtube") {
        throw new Error(
          "YouTube publishing and scheduling are exclusively available directly inside the FlowCrisp web dashboard (https://flowcrisp.com/app) and are excluded from MCP and external REST API access."
        );
      }

      await assertAccountNotPaused(userId, accountId);
      const cardId = await resolveCardId(userId, args.cardId);

      const postId = crypto.randomUUID();
      const now = new Date().toISOString();
      const targetConfig = {
        title: args.title ? String(args.title) : undefined,
        mediaType: args.mediaType ? String(args.mediaType) : undefined,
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
                scheduled_time, created_at, updated_at, card_id
              ) VALUES (?, ?, ?, ?, 'scheduled', ?, ?, ?, ?, ?, ?, ?)`,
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
          cardId,
        ],
      });
      await recordMonthlyPostUsage(userId, 1);

      if (isFuture) {
        return {
          postSubmissionId: postId,
          status: "scheduled",
          platform,
          scheduledTime,
        };
      }

      return await publishPostById(postId);
    },
  },
  {
    app: "social",
    name: "flowcrisp_list_posts",
    description:
      "[FlowCrisp Social] List recent scheduled, published, or failed Instagram and Facebook posts for the authenticated user.",
    inputSchema: {
      type: "object",
      properties: {
        status: {
          type: "string",
          enum: ["scheduled", "publishing", "published", "failed"],
        },
        project: {
          type: "string",
          description: "Optional project (brand) id or slug from flowcrisp_list_projects",
        },
        limit: {
          type: "number",
          description: "Max posts to return (default 20, max 100)",
        },
      },
    },
    handler: async (userId, args) => {
      const db = await ensureDb();
      const status = args.status ? String(args.status) : null;
      const limit = Math.min(Number(args.limit || 20), 100);
      const conds = ["user_id = ?", "platform != 'youtube'"];
      const sqlArgs: (string | number)[] = [userId];
      if (status) {
        conds.push("status = ?");
        sqlArgs.push(status);
      }
      if (args.project) {
        const pid = await resolveUserProjectId(userId, String(args.project));
        if (!pid) throw new Error(`Project '${String(args.project)}' not found. Call flowcrisp_list_projects first.`);
        conds.push("account_id IN (SELECT id FROM social_accounts WHERE user_id = ? AND project_id = ?)");
        sqlArgs.push(userId, pid);
      }
      sqlArgs.push(limit);
      const res = await db.execute({
        sql: `SELECT id, account_id, platform, status, text, scheduled_time, published_at, public_url, error_message
              FROM posts WHERE ${conds.join(" AND ")} ORDER BY created_at DESC LIMIT ?`,
        args: sqlArgs,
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
    },
  },
  {
    app: "social",
    name: "flowcrisp_get_post_status",
    description:
      "[FlowCrisp Social] Get the latest status (scheduled, published, failed), live publicUrl, or errorMessage for a specific Instagram or Facebook postSubmissionId.",
    inputSchema: {
      type: "object",
      required: ["postSubmissionId"],
      properties: {
        postSubmissionId: { type: "string" },
      },
    },
    handler: async (userId, args) => {
      const db = await ensureDb();
      const postId = String(args.postSubmissionId || "");
      const res = await db.execute({
        sql: "SELECT * FROM posts WHERE id = ? AND user_id = ? LIMIT 1",
        args: [postId, userId],
      });
      if (res.rows.length === 0) {
        throw new Error(`Post not found: ${postId}`);
      }
      const r = res.rows[0];
      if (String(r.platform) === "youtube") {
        throw new Error(
          "YouTube posts are exclusively available inside the FlowCrisp web dashboard (https://flowcrisp.com/app) and are excluded from MCP and external REST API access."
        );
      }
      return {
        postSubmissionId: String(r.id),
        platform: String(r.platform),
        status: String(r.status),
        scheduledTime: r.scheduled_time ? String(r.scheduled_time) : null,
        publishedAt: r.published_at ? String(r.published_at) : null,
        publicUrl: r.public_url ? String(r.public_url) : null,
        errorMessage: r.error_message ? String(r.error_message) : null,
      };
    },
  },
  {
    app: "social",
    name: "flowcrisp_delete_post",
    description:
      "[FlowCrisp Social] Cancel or delete a scheduled or failed Instagram/Facebook post by postSubmissionId.",
    inputSchema: {
      type: "object",
      required: ["postSubmissionId"],
      properties: {
        postSubmissionId: { type: "string" },
      },
    },
    handler: async (userId, args) => {
      const db = await ensureDb();
      const postId = String(args.postSubmissionId || "");
      const check = await db.execute({
        sql: "SELECT platform FROM posts WHERE id = ? AND user_id = ? LIMIT 1",
        args: [postId, userId],
      });
      if (check.rows.length > 0 && String(check.rows[0].platform) === "youtube") {
        throw new Error(
          "YouTube posts can only be managed inside the FlowCrisp web dashboard (https://flowcrisp.com/app)."
        );
      }
      await db.execute({
        sql: "DELETE FROM posts WHERE id = ? AND user_id = ? AND platform != 'youtube'",
        args: [postId, userId],
      });
      return { deleted: true, postSubmissionId: postId };
    },
  },
  {
    app: "social",
    name: "flowcrisp_list_account_posts",
    description:
      "[FlowCrisp Social] List recent published Reels or posts from a connected Instagram or Facebook Page account (with post IDs, captions, thumbnails, permalinks, like counts, and comment counts) so you can fetch their viewer comments.",
    inputSchema: {
      type: "object",
      required: ["accountId"],
      properties: {
        accountId: {
          type: "string",
          description:
            "Connected social account ID from flowcrisp_list_accounts (Instagram or Facebook).",
        },
        limit: {
          type: "number",
          description: "Maximum number of recent posts to return (1–30, default 15).",
        },
      },
    },
    handler: async (userId, args) => {
      const accountId = String(args.accountId || "").trim();
      if (!accountId) throw new Error("accountId is required.");
      const account = await getUserSocialAccount(userId, accountId);
      if (!account) throw new Error("Connected account not found.");
      if (account.platform === "youtube") {
        throw new Error(
          "YouTube videos and comments are exclusively available directly inside the FlowCrisp web dashboard (https://flowcrisp.com/app) and are excluded from MCP/API access."
        );
      }
      const limit = Math.min(Math.max(Number(args.limit || 15), 1), 30);
      const posts = await listAccountPosts(account, limit);
      return {
        accountId: account.id,
        platform: account.platform,
        username: account.username,
        total: posts.length,
        posts,
      };
    },
  },
  {
    app: "social",
    name: "flowcrisp_recent_social_metrics",
    description:
      "[FlowCrisp Social] Fetch live recent post views, likes, and comments across all connected Instagram and Facebook Page accounts in one read-only call (official Meta Graph API, zero credits).",
    inputSchema: {
      type: "object",
      properties: {
        limit: {
          type: "number",
          description: "Maximum recent posts per account (1–30, default 15).",
        },
      },
    },
    handler: async (userId, args) => {
      const limit = Math.min(Math.max(Number(args.limit || 15), 1), 30);
      return await listUserSocialMetrics(userId, limit);
    },
  },
  {
    app: "social",
    name: "flowcrisp_social_dashboard_summary",
    description:
      "[FlowCrisp Social] Get a complete Social Dashboard summary across all of the user's brand projects and connected accounts (connected platforms, last upload time, scheduled count, pending approval count, and recent failures).",
    inputSchema: {
      type: "object",
      properties: {},
    },
    handler: async (userId) => {
      const db = await ensureDb();
      const [projRes, accRes, postRes] = await Promise.all([
        db.execute({
          sql: "SELECT id, name, slug, color FROM social_projects WHERE user_id = ? ORDER BY created_at ASC",
          args: [userId],
        }),
        db.execute({
          sql: "SELECT id, project_id, platform, username, fullname FROM social_accounts WHERE user_id = ? ORDER BY created_at DESC",
          args: [userId],
        }),
        db.execute({
          sql: "SELECT id, account_id, platform, status, scheduled_time, published_at, created_at FROM posts WHERE user_id = ? ORDER BY created_at DESC LIMIT 500",
          args: [userId],
        }),
      ]);

      const now = Date.now();
      const accounts = accRes.rows.map((r) => ({
        id: String(r.id),
        projectId: r.project_id ? String(r.project_id) : null,
        platform: String(r.platform),
        username: String(r.username || ""),
        fullname: String(r.fullname || ""),
      }));
      const posts = postRes.rows.map((r) => ({
        id: String(r.id),
        accountId: String(r.account_id),
        platform: String(r.platform),
        status: String(r.status),
        scheduledTime: r.scheduled_time ? String(r.scheduled_time) : null,
        publishedAt: r.published_at ? String(r.published_at) : null,
        createdAt: String(r.created_at),
      }));

      const projects = projRes.rows.map((p) => {
        const pid = String(p.id);
        const pAccs = accounts.filter((a) => a.projectId === pid);
        const accIds = new Set(pAccs.map((a) => a.id));
        const pPosts = posts.filter((x) => accIds.has(x.accountId));
        const lastPub =
          pPosts
            .filter((x) => x.status === "published")
            .map((x) => x.publishedAt || x.scheduledTime || x.createdAt)
            .sort((a, b) => new Date(b).getTime() - new Date(a).getTime())[0] ||
          null;
        return {
          id: pid,
          name: String(p.name),
          slug: String(p.slug),
          accounts: pAccs.map((a) => ({
            id: a.id,
            platform: a.platform,
            username: a.username,
          })),
          lastPublishedAt: lastPub,
          scheduledCount: pPosts.filter(
            (x) =>
              x.status === "scheduled" &&
              x.scheduledTime &&
              new Date(x.scheduledTime).getTime() > now
          ).length,
          pendingApprovalCount: pPosts.filter(
            (x) => x.status === "pending_approval"
          ).length,
          failed7dCount: pPosts.filter(
            (x) =>
              x.status === "failed" &&
              now - new Date(x.scheduledTime || x.createdAt).getTime() <=
                7 * 86400000
          ).length,
        };
      });

      return {
        totalProjects: projects.length,
        totalAccounts: accounts.length,
        pendingApprovalTotal: posts.filter(
          (x) => x.status === "pending_approval"
        ).length,
        scheduledUpcomingTotal: posts.filter(
          (x) =>
            x.status === "scheduled" &&
            x.scheduledTime &&
            new Date(x.scheduledTime).getTime() > now
        ).length,
        projects,
      };
    },
  },
  {
    app: "social",
    name: "flowcrisp_reply_to_comment",
    description:
      "[FlowCrisp Social] Post a reply to a viewer comment on a connected Instagram post/Reel or Facebook Page post.",
    inputSchema: {
      type: "object",
      required: ["accountId", "commentId", "text"],
      properties: {
        accountId: {
          type: "string",
          description: "Connected Instagram or Facebook account ID.",
        },
        commentId: {
          type: "string",
          description: "Comment ID from flowcrisp_get_post_comments.",
        },
        text: {
          type: "string",
          description: "Reply message text.",
        },
      },
    },
    handler: async (userId, args) => {
      const accountId = String(args.accountId || "").trim();
      const commentId = String(args.commentId || "").trim();
      const text = String(args.text || "").trim();
      if (!accountId || !commentId || !text) {
        throw new Error("accountId, commentId, and text are required.");
      }
      const account = await getUserSocialAccount(userId, accountId);
      if (!account) throw new Error("Connected account not found.");
      if (account.platform === "youtube") {
        throw new Error(
          "YouTube comments are web-dashboard only (https://flowcrisp.com/app) and excluded from MCP/API."
        );
      }
      return await replyToComment(account, commentId, text);
    },
  },
  {
    app: "social",
    name: "flowcrisp_list_ig_messages",
    description:
      "[FlowCrisp Social] List recent Instagram Direct Message conversations and messages for a connected Instagram account.",
    inputSchema: {
      type: "object",
      required: ["accountId"],
      properties: {
        accountId: {
          type: "string",
          description: "Connected Instagram account ID.",
        },
        limit: {
          type: "number",
          description: "Maximum conversations to return (1–30, default 15).",
        },
      },
    },
    handler: async (userId, args) => {
      const accountId = String(args.accountId || "").trim();
      if (!accountId) throw new Error("accountId is required.");
      const account = await getUserSocialAccount(userId, accountId);
      if (!account || account.platform !== "instagram") {
        throw new Error("Connected Instagram account not found.");
      }
      const limit = Math.min(Math.max(Number(args.limit || 15), 1), 30);
      const conversations = await listInstagramConversations(account, limit);
      return {
        accountId: account.id,
        username: account.username,
        total: conversations.length,
        conversations,
      };
    },
  },
  {
    app: "social",
    name: "flowcrisp_send_ig_message",
    description:
      "[FlowCrisp Social] Reply to an Instagram Direct Message conversation from a connected Instagram account.",
    inputSchema: {
      type: "object",
      required: ["accountId", "recipientId", "text"],
      properties: {
        accountId: {
          type: "string",
          description: "Connected Instagram account ID.",
        },
        recipientId: {
          type: "string",
          description: "Participant Instagram scoped ID from flowcrisp_list_ig_messages.",
        },
        text: {
          type: "string",
          description: "Message text to send.",
        },
      },
    },
    handler: async (userId, args) => {
      const accountId = String(args.accountId || "").trim();
      const recipientId = String(args.recipientId || "").trim();
      const text = String(args.text || "").trim();
      if (!accountId || !recipientId || !text) {
        throw new Error("accountId, recipientId, and text are required.");
      }
      const account = await getUserSocialAccount(userId, accountId);
      if (!account || account.platform !== "instagram") {
        throw new Error("Connected Instagram account not found.");
      }
      return await sendInstagramDirectMessage(account, recipientId, text);
    },
  },
  {
    app: "social",
    name: "flowcrisp_get_post_comments",
    description:
      "[FlowCrisp Social] Read viewer comments (author name, @handle, avatar URL, comment text, like count, timestamp, and replies) from a connected Instagram post/Reel or Facebook Page post. Supports sorting (top/newest), keyword search, and minLikes filtering.",
    inputSchema: {
      type: "object",
      required: ["accountId", "postId"],
      properties: {
        accountId: {
          type: "string",
          description:
            "Connected Instagram or Facebook account ID from flowcrisp_list_accounts.",
        },
        postId: {
          type: "string",
          description:
            "Post or Media ID from flowcrisp_list_account_posts.",
        },
        sort: {
          type: "string",
          enum: ["top", "newest"],
          description: "Sort order: 'top' (most liked / relevance) or 'newest'. Default 'top'.",
        },
        limit: {
          type: "number",
          description: "Maximum number of comments to fetch (1–100, default 50).",
        },
        query: {
          type: "string",
          description: "Optional keyword filter to match inside comment text or author name.",
        },
        minLikes: {
          type: "number",
          description: "Optional minimum like count filter.",
        },
      },
    },
    handler: async (userId, args) => {
      const accountId = args.accountId ? String(args.accountId).trim() : "";
      const postId = args.postId ? String(args.postId).trim() : "";
      const sort: CommentSort = args.sort === "newest" ? "newest" : "top";
      const limit = Math.min(Math.max(Number(args.limit || 50), 1), 100);
      const query = args.query ? String(args.query) : "";
      const minLikes = Math.max(0, Number(args.minLikes || 0));

      if (!accountId || !postId) {
        throw new Error(
          "Provide accountId and postId for a connected Instagram or Facebook account."
        );
      }

      const account = await getUserSocialAccount(userId, accountId);
      if (!account) throw new Error("Connected account not found.");
      if (account.platform === "youtube") {
        throw new Error(
          "YouTube comments are exclusively available directly inside the FlowCrisp web dashboard (https://flowcrisp.com/app) and are excluded from MCP/API access."
        );
      }

      const comments = await getPostCommentsForAccount(account, postId, {
        sort,
        limit,
        query,
        minLikes,
      });

      return {
        platform: account.platform,
        accountId: account.id,
        postId,
        total: comments.length,
        comments,
      };
    },
  },

  // =========================================================================
  // FLOWCRISP WHATSAPP (OFFICIAL META CLOUD API v27.0 + COEXISTENCE)
  // =========================================================================
  {
    app: "whatsapp",
    name: "flowcrisp_wa_list_accounts",
    description:
      "[FlowCrisp WhatsApp] List all connected WhatsApp Business Cloud API numbers for the authenticated user (with phone_number_id, waba_id, coexistence status, autoreply status, and CRM forward webhook status).",
    inputSchema: {
      type: "object",
      properties: {},
    },
    handler: async (userId) => {
      const rows = await listUserWaAccounts(userId);
      return {
        total: rows.length,
        accounts: rows.map(serializeWaAccount),
      };
    },
  },
  {
    app: "whatsapp",
    name: "flowcrisp_wa_list_templates",
    description:
      "[FlowCrisp WhatsApp] Sync and list WhatsApp message templates (APPROVED, PENDING, REJECTED) live from Meta Graph API v27.0 for a connected WhatsApp account.",
    inputSchema: {
      type: "object",
      required: ["accountId"],
      properties: {
        accountId: {
          type: "string",
          description:
            "Connected WhatsApp account ID or phone_number_id from flowcrisp_wa_list_accounts.",
        },
      },
    },
    handler: async (userId, args) => {
      const accountId = String(args.accountId || "").trim();
      if (!accountId) throw new Error("accountId is required.");
      const account = await getUserWaAccount(userId, accountId);
      if (!account) throw new Error("WhatsApp account not found.");
      const templates = await listMetaTemplates(account);
      return {
        waAccountId: account.id,
        wabaId: account.waba_id,
        total: templates.length,
        templates,
      };
    },
  },
  {
    app: "whatsapp",
    name: "flowcrisp_wa_send_template",
    description:
      "[FlowCrisp WhatsApp] Send an approved Meta WhatsApp message template (with optional headerParams and bodyParams) via Cloud API v27.0. Automatically blocks MARKETING sends to opted-out contacts.",
    inputSchema: {
      type: "object",
      required: ["accountId", "to", "templateName"],
      properties: {
        accountId: {
          type: "string",
          description: "Connected WhatsApp account ID or phone_number_id.",
        },
        to: {
          type: "string",
          description: "Recipient phone number in E.164 digits (e.g. 919876543210).",
        },
        templateName: {
          type: "string",
          description: "Exact Meta template name (e.g. order_confirmation).",
        },
        languageCode: {
          type: "string",
          description: "Template language code (default 'en_US').",
        },
        headerParams: {
          type: "array",
          items: { type: "string" },
          description: "Optional header text parameters.",
        },
        bodyParams: {
          type: "array",
          items: { type: "string" },
          description: "Optional body placeholder values in order ({{1}}, {{2}}, ...).",
        },
        category: {
          type: "string",
          enum: ["MARKETING", "UTILITY", "AUTHENTICATION"],
          description: "Template category (default UTILITY).",
        },
        overrideOptOut: {
          type: "boolean",
          description:
            "Set true only for critical UTILITY messages when recipient opted out of marketing.",
        },
      },
    },
    handler: async (userId, args) => {
      return await sendWhatsAppMessage({
        userId,
        waAccountId: String(args.accountId || ""),
        to: String(args.to || ""),
        type: "template",
        templateName: String(args.templateName || ""),
        languageCode: args.languageCode ? String(args.languageCode) : "en_US",
        headerParams: Array.isArray(args.headerParams)
          ? args.headerParams.map(String)
          : undefined,
        bodyParams: Array.isArray(args.bodyParams)
          ? args.bodyParams.map(String)
          : undefined,
        category:
          args.category === "MARKETING" || args.category === "AUTHENTICATION"
            ? args.category
            : "UTILITY",
        overrideOptOut: Boolean(args.overrideOptOut),
      });
    },
  },
  {
    app: "whatsapp",
    name: "flowcrisp_wa_send_text",
    description:
      "[FlowCrisp WhatsApp] Send a free-form WhatsApp text message (within the 24-hour customer service window) via Cloud API v27.0. Respects contact opt-out status.",
    inputSchema: {
      type: "object",
      required: ["accountId", "to", "text"],
      properties: {
        accountId: {
          type: "string",
          description: "Connected WhatsApp account ID or phone_number_id.",
        },
        to: {
          type: "string",
          description: "Recipient phone number in E.164 digits (e.g. 919876543210).",
        },
        text: {
          type: "string",
          description: "Plain text message body to send.",
        },
      },
    },
    handler: async (userId, args) => {
      return await sendWhatsAppMessage({
        userId,
        waAccountId: String(args.accountId || ""),
        to: String(args.to || ""),
        type: "text",
        text: String(args.text || ""),
      });
    },
  },
  {
    app: "whatsapp",
    name: "flowcrisp_wa_get_messages",
    description:
      "[FlowCrisp WhatsApp] Fetch inbound and outbound WhatsApp message logs (with delivery statuses, contact names, and opt-out flags), optionally filtered by accountId or phone.",
    inputSchema: {
      type: "object",
      properties: {
        accountId: {
          type: "string",
          description: "Optional WhatsApp account ID to filter by.",
        },
        phone: {
          type: "string",
          description: "Optional recipient/sender phone digits to filter by.",
        },
        limit: {
          type: "number",
          description: "Maximum number of messages to return (1–200, default 50).",
        },
      },
    },
    handler: async (userId, args) => {
      const items = await listWaMessages(userId, {
        waAccountId: args.accountId ? String(args.accountId) : undefined,
        phone: args.phone ? String(args.phone) : undefined,
        limit: args.limit ? Number(args.limit) : 50,
      });
      return {
        total: items.length,
        messages: items,
      };
    },
  },
  {
    app: "suite",
    name: "flowcrisp_submit_support_request",
    description:
      "[FlowCrisp Support & Feedback] Submit a technical support ticket, request a new feature, or demand a brand-new AI tool/app on FlowCrisp.",
    inputSchema: {
      type: "object",
      required: ["type", "subject", "description"],
      properties: {
        type: {
          type: "string",
          enum: ["support", "feature_request", "new_tool"],
          description:
            "Request category: 'support' (help/bug), 'feature_request' (new feature in existing app), or 'new_tool' (demand a brand-new FlowCrisp tool/app).",
        },
        appScope: {
          type: "string",
          enum: ["suite", "social", "whatsapp", "new_app"],
          description: "Target app or 'new_app' for brand-new tool demands.",
        },
        subject: {
          type: "string",
          description: "Short headline of your support ticket, feature request, or new tool demand.",
        },
        description: {
          type: "string",
          description: "Detailed explanation, use-case, or reproduction steps.",
        },
        priority: {
          type: "string",
          enum: ["normal", "high"],
          description: "Optional priority level (default: normal).",
        },
      },
    },
    handler: async (userId, args) => {
      const db = await ensureDb();
      const userRes = await db.execute({
        sql: "SELECT name, email FROM users WHERE id = ? LIMIT 1",
        args: [userId],
      });
      const u = userRes.rows[0];
      const item = await createSupportRequest({
        userId,
        name: u?.name ? String(u.name) : "FlowCrisp User",
        email: u?.email ? String(u.email) : "user@flowcrisp.com",
        type: (args.type as SupportRequestType) || "feature_request",
        appScope: (args.appScope as SupportAppScope) || "suite",
        subject: String(args.subject || "").trim(),
        description: String(args.description || "").trim(),
        priority: args.priority === "high" ? "high" : "normal",
      });
      return {
        submitted: true,
        request: item,
        boardUrl: "https://flowcrisp.com/support",
      };
    },
  },
  {
    app: "suite",
    name: "flowcrisp_list_support_requests",
    description:
      "[FlowCrisp Support & Feedback] List the user's submitted support tickets along with top community feature requests and new tool demands.",
    inputSchema: {
      type: "object",
      properties: {
        limit: {
          type: "number",
          description: "Maximum community items to return (default 20).",
        },
      },
    },
    handler: async (userId, args) => {
      const limit = args.limit ? Number(args.limit) : 20;
      const [myRequests, communityRequests] = await Promise.all([
        listUserSupportRequests(userId, false, limit),
        listPublicCommunityRequests(limit),
      ]);
      return {
        myRequests,
        communityRequests,
      };
    },
  },
  {
    app: "whatsapp",
    name: "flowcrisp_wa_list_contacts",
    description:
      "[FlowCrisp WhatsApp] List CRM contacts with 24h free-window status, tags, opt-out flags, and last message preview.",
    inputSchema: {
      type: "object",
      properties: {
        accountId: { type: "string", description: "Optional WhatsApp account ID." },
        search: { type: "string", description: "Optional search by name, phone, or tag." },
        tag: { type: "string", description: "Optional tag filter (e.g., VIP, Wholesale)." },
        limit: { type: "number", description: "Max contacts to return (default 100)." },
      },
    },
    handler: async (userId, args) => {
      const items = await listWaContacts(userId, {
        waAccountId: args.accountId ? String(args.accountId) : undefined,
        search: args.search ? String(args.search) : undefined,
        tag: args.tag ? String(args.tag) : undefined,
        limit: args.limit ? Number(args.limit) : 100,
      });
      return { total: items.length, contacts: items };
    },
  },
  {
    app: "whatsapp",
    name: "flowcrisp_wa_import_contacts",
    description:
      "[FlowCrisp WhatsApp] Bulk import or update CRM contacts with phone numbers, names, and tags.",
    inputSchema: {
      type: "object",
      required: ["accountId", "contacts"],
      properties: {
        accountId: { type: "string", description: "WhatsApp account ID." },
        contacts: {
          type: "array",
          description: "Array of contacts ({ phone, name?, tags? }).",
          items: {
            type: "object",
            required: ["phone"],
            properties: {
              phone: { type: "string" },
              name: { type: "string" },
              tags: { type: "string" },
            },
          },
        },
      },
    },
    handler: async (userId, args) => {
      const contacts = Array.isArray(args.contacts)
        ? (args.contacts as Array<{ phone: string; name?: string; tags?: string }>)
        : [];
      return await upsertWaContactsBulk(userId, String(args.accountId || ""), contacts);
    },
  },
  {
    app: "whatsapp",
    name: "flowcrisp_wa_create_campaign",
    description:
      "[FlowCrisp WhatsApp] Create and launch or schedule a bulk WhatsApp template broadcast campaign (automatically skips OPT-OUT contacts).",
    inputSchema: {
      type: "object",
      required: ["accountId", "name", "templateName"],
      properties: {
        accountId: { type: "string", description: "WhatsApp account ID." },
        name: { type: "string", description: "Campaign name." },
        templateName: { type: "string", description: "Approved Meta template name." },
        templateLanguage: { type: "string", description: "Language code (default en_US)." },
        bodyParams: {
          type: "array",
          items: { type: "string" },
          description: "Optional template body parameters (supports {{name}} placeholder).",
        },
        targetTag: {
          type: "string",
          description: "Optional CRM tag filter (leave empty for all opted-in contacts).",
        },
        scheduledAt: {
          type: "string",
          description: "Optional ISO timestamp for scheduled dispatch; omit to send immediately.",
        },
      },
    },
    handler: async (userId, args) => {
      const campaign = await createWaCampaign(userId, {
        waAccountId: String(args.accountId || ""),
        name: String(args.name || ""),
        templateName: String(args.templateName || ""),
        templateLanguage: args.templateLanguage ? String(args.templateLanguage) : "en_US",
        bodyParams: Array.isArray(args.bodyParams) ? args.bodyParams.map(String) : [],
        targetTag: args.targetTag ? String(args.targetTag) : undefined,
        scheduledAt: args.scheduledAt ? String(args.scheduledAt) : null,
        sendImmediately: !args.scheduledAt,
      });
      return { ok: true, campaign };
    },
  },
  {
    app: "whatsapp",
    name: "flowcrisp_wa_send_interactive",
    description:
      "[FlowCrisp WhatsApp] Send Interactive Reply Buttons (up to 3), Interactive List Menu, or Image/PDF/Video Media inside the 24h customer window.",
    inputSchema: {
      type: "object",
      required: ["accountId", "to", "mode"],
      properties: {
        accountId: { type: "string", description: "WhatsApp account ID." },
        to: { type: "string", description: "Recipient phone digits with country code." },
        mode: {
          type: "string",
          enum: ["buttons", "list", "image", "document", "video"],
          description: "Interactive or media message type.",
        },
        bodyText: { type: "string", description: "Main message body (for buttons/list)." },
        buttons: {
          type: "array",
          items: {
            type: "object",
            properties: { id: { type: "string" }, title: { type: "string" } },
          },
          description: "Up to 3 quick-reply buttons (max 20 chars each).",
        },
        listButtonText: {
          type: "string",
          description: "Action button label for interactive list menus (max 20 chars).",
        },
        listRows: {
          type: "array",
          items: {
            type: "object",
            properties: {
              id: { type: "string" },
              title: { type: "string" },
              description: { type: "string" },
            },
          },
          description: "Up to 10 selectable rows for interactive list menus.",
        },
        mediaUrl: { type: "string", description: "Public HTTPS URL for image/document/video." },
        caption: { type: "string", description: "Optional caption for media." },
        filename: { type: "string", description: "Optional filename for PDF/document." },
      },
    },
    handler: async (userId, args) => {
      return await sendWhatsAppInteractiveOrMedia({
        userId,
        waAccountId: String(args.accountId || ""),
        to: String(args.to || ""),
        mode: (args.mode as "buttons" | "list" | "image" | "document" | "video") || "buttons",
        bodyText: args.bodyText ? String(args.bodyText) : undefined,
        buttons: Array.isArray(args.buttons)
          ? (args.buttons as Array<{ id: string; title: string }>)
          : undefined,
        listButtonText: args.listButtonText ? String(args.listButtonText) : undefined,
        listRows: Array.isArray(args.listRows)
          ? (args.listRows as Array<{ id: string; title: string; description?: string }>)
          : undefined,
        mediaUrl: args.mediaUrl ? String(args.mediaUrl) : undefined,
        caption: args.caption ? String(args.caption) : undefined,
        filename: args.filename ? String(args.filename) : undefined,
      });
    },
  },
  {
    app: "whatsapp",
    name: "flowcrisp_wa_configure_ai_bot",
    description:
      "[FlowCrisp WhatsApp] Configure and enable/disable the 24h free-window AI Smart Chatbot (LLM FAQ/catalog auto-replies with human handoff keywords) for a connected WhatsApp account.",
    inputSchema: {
      type: "object",
      required: ["accountId"],
      properties: {
        accountId: { type: "string", description: "WhatsApp account ID." },
        enabled: { type: "boolean", description: "Enable or pause the AI Smart Chatbot." },
        provider: {
          type: "string",
          enum: ["openai", "gemini"],
          description: "LLM provider (openai or gemini).",
        },
        model: {
          type: "string",
          description: "Model name (e.g. gpt-4o-mini or gemini-2.0-flash).",
        },
        systemPrompt: {
          type: "string",
          description: "Business persona, product catalog, MOQ, pricing, hours, and FAQ knowledge base.",
        },
        handoffKeywords: {
          type: "string",
          description: "Comma-separated keywords that pause AI and hand off to a human agent.",
        },
        handoffMessage: {
          type: "string",
          description: "Auto-reply sent when human handoff is triggered.",
        },
      },
    },
    handler: async (userId, args) => {
      const updated = await updateWaAiBotConfig(userId, String(args.accountId || ""), {
        enabled: typeof args.enabled === "boolean" ? args.enabled : undefined,
        provider:
          args.provider === "gemini" || args.provider === "openai"
            ? (args.provider as AiBotProvider)
            : undefined,
        model: args.model ? String(args.model) : undefined,
        systemPrompt:
          args.systemPrompt !== undefined ? String(args.systemPrompt) : undefined,
        handoffKeywords:
          args.handoffKeywords !== undefined ? String(args.handoffKeywords) : undefined,
        handoffMessage:
          args.handoffMessage !== undefined ? String(args.handoffMessage) : undefined,
      });
      if (!updated) throw new Error("WhatsApp account not found.");
      return { ok: true, config: updated };
    },
  },
  {
    app: "whatsapp",
    name: "flowcrisp_wa_test_ai_bot",
    description:
      "[FlowCrisp WhatsApp] Run a dry-run simulation of a customer message against the configured 24h AI Smart Chatbot to preview its FAQ reply or human handoff trigger without sending a live WhatsApp message.",
    inputSchema: {
      type: "object",
      required: ["accountId", "message"],
      properties: {
        accountId: { type: "string", description: "WhatsApp account ID." },
        message: { type: "string", description: "Simulated customer message." },
        contactName: { type: "string", description: "Optional simulated customer name." },
      },
    },
    handler: async (userId, args) => {
      const account = await getUserWaAccount(userId, String(args.accountId || ""));
      if (!account) throw new Error("WhatsApp account not found.");
      return await generateWaAiReply({
        waAccountId: account.id,
        phone: "0000000000",
        contactName: args.contactName ? String(args.contactName) : "Test Customer",
        inboundText: String(args.message || ""),
        dryRun: true,
      });
    },
  },
  {
    app: "whatsapp",
    name: "flowcrisp_wa_account_health",
    description:
      "[FlowCrisp WhatsApp] Fetch live Meta Cloud API v27.0 phone quality rating (GREEN/YELLOW/RED), messaging limit tier (TIER_250 to TIER_UNLIMITED), 24h active chats, and delivery rate %.",
    inputSchema: {
      type: "object",
      required: ["accountId"],
      properties: {
        accountId: { type: "string", description: "WhatsApp account ID." },
        refresh: {
          type: "boolean",
          description: "Set true to force a live Meta Graph API v27.0 refresh.",
        },
      },
    },
    handler: async (userId, args) => {
      const health = await getWaAccountHealth(
        userId,
        String(args.accountId || ""),
        Boolean(args.refresh)
      );
      return { ok: true, health };
    },
  },
  {
    app: "whatsapp",
    name: "flowcrisp_wa_retarget_campaign",
    description:
      "[FlowCrisp WhatsApp] Preview or launch a 1-Click Smart Retargeting campaign from a previous broadcast funnel segment (read_no_reply, delivered_unread, replied, or failed).",
    inputSchema: {
      type: "object",
      required: ["campaignId", "segment"],
      properties: {
        campaignId: { type: "string", description: "Source broadcast campaign ID." },
        segment: {
          type: "string",
          enum: ["read_no_reply", "delivered_unread", "replied", "failed"],
          description: "Funnel segment to retarget.",
        },
        previewOnly: {
          type: "boolean",
          description: "If true, returns matching recipient count & sample without launching.",
        },
        name: { type: "string", description: "Optional custom retarget campaign name." },
        templateName: {
          type: "string",
          description: "Optional approved Meta template name (defaults to source campaign template).",
        },
        templateLanguage: { type: "string", description: "Language code (default en_US)." },
        bodyParams: {
          type: "array",
          items: { type: "string" },
          description: "Optional template body parameters.",
        },
      },
    },
    handler: async (userId, args) => {
      const campaignId = String(args.campaignId || "");
      const segment = (String(args.segment || "read_no_reply") as WaRetargetSegment);
      if (args.previewOnly) {
        const preview = await getCampaignRetargetRecipients(userId, campaignId, segment);
        return {
          ok: true,
          campaignId,
          segment,
          count: preview.recipients.length,
          sample: preview.recipients.slice(0, 15),
        };
      }
      const campaign = await createRetargetCampaign(userId, {
        sourceCampaignId: campaignId,
        segment,
        name: args.name ? String(args.name) : undefined,
        templateName: args.templateName ? String(args.templateName) : undefined,
        templateLanguage: args.templateLanguage ? String(args.templateLanguage) : undefined,
        bodyParams: Array.isArray(args.bodyParams) ? args.bodyParams.map(String) : undefined,
        sendImmediately: true,
      });
      return { ok: true, campaign };
    },
  },
  {
    app: "whatsapp",
    name: "flowcrisp_wa_generate_template",
    description:
      "[FlowCrisp WhatsApp] 5-Second AI Template Studio: generate a Meta v27.0 compliant WhatsApp template with dynamic variables, opt-out footer, and optional 1-tap COPY_CODE coupon or URL CTA buttons.",
    inputSchema: {
      type: "object",
      required: ["prompt"],
      properties: {
        prompt: {
          type: "string",
          description: "Brief campaign or notification description.",
        },
        category: {
          type: "string",
          enum: ["MARKETING", "UTILITY", "AUTHENTICATION"],
          description: "Meta template category (default MARKETING).",
        },
        language: {
          type: "string",
          enum: ["en_US", "hi", "hinglish"],
          description: "Copy language (default en_US).",
        },
        tone: {
          type: "string",
          enum: ["friendly", "professional", "urgent", "festive"],
          description: "Brand tone (default friendly).",
        },
        couponCode: {
          type: "string",
          description: "Optional coupon code (adds a 1-tap COPY_CODE button).",
        },
        ctaUrl: { type: "string", description: "Optional website CTA URL." },
        ctaLabel: { type: "string", description: "Optional CTA button label." },
      },
    },
    handler: async (_userId, args) => {
      const template = generateAiWhatsAppTemplate({
        prompt: String(args.prompt || ""),
        category:
          args.category === "UTILITY" || args.category === "AUTHENTICATION"
            ? args.category
            : "MARKETING",
        language:
          args.language === "hi" || args.language === "hinglish"
            ? args.language
            : "en_US",
        tone:
          args.tone === "professional" ||
          args.tone === "urgent" ||
          args.tone === "festive"
            ? args.tone
            : "friendly",
        couponCode: args.couponCode ? String(args.couponCode) : undefined,
        ctaUrl: args.ctaUrl ? String(args.ctaUrl) : undefined,
        ctaLabel: args.ctaLabel ? String(args.ctaLabel) : undefined,
      });
      return { ok: true, template };
    },
  },
  {
    app: "whatsapp",
    name: "flowcrisp_wa_manage_flows",
    description:
      "[FlowCrisp WhatsApp] List, create/update, toggle active status, or delete Visual Drag-and-Drop Chatbot Flows (trigger keywords, interactive buttons, CRM auto-tagging, webhooks, AI handoff).",
    inputSchema: {
      type: "object",
      required: ["action"],
      properties: {
        action: {
          type: "string",
          enum: ["list", "save", "toggle", "delete"],
          description: "Flow management action.",
        },
        accountId: { type: "string", description: "WhatsApp account ID (required for save, optional for list)." },
        flowId: { type: "string", description: "Flow ID (for update, toggle, or delete)." },
        name: { type: "string", description: "Flow name (for save)." },
        description: { type: "string", description: "Optional flow description." },
        triggerKeywords: {
          type: "array",
          items: { type: "string" },
          description: "Trigger keywords (e.g. ['hi', 'price', 'catalog']).",
        },
        active: { type: "boolean", description: "Active state on live webhook." },
        nodes: { type: "array", description: "Flow node graph array." },
        edges: { type: "array", description: "Flow edge connections array." },
      },
    },
    handler: async (userId, args) => {
      const action = String(args.action || "list");
      if (action === "list") {
        const items = await listWaFlows(
          userId,
          args.accountId ? String(args.accountId) : undefined
        );
        return {
          ok: true,
          total: items.length,
          items,
          starterTemplates: WA_FLOW_STARTER_TEMPLATES.map((t) => ({
            key: t.key,
            name: t.name,
            description: t.description,
            triggerKeywords: t.triggerKeywords,
          })),
        };
      }
      if (action === "toggle") {
        const ok = await toggleWaFlow(
          userId,
          String(args.flowId || ""),
          Boolean(args.active)
        );
        if (!ok) throw new Error("Flow not found.");
        return { ok: true, flowId: String(args.flowId), active: Boolean(args.active) };
      }
      if (action === "delete") {
        const ok = await deleteWaFlow(userId, String(args.flowId || ""));
        if (!ok) throw new Error("Flow not found.");
        return { ok: true, deleted: String(args.flowId) };
      }
      const flow = await saveWaFlow(userId, {
        id: args.flowId ? String(args.flowId) : undefined,
        waAccountId: String(args.accountId || ""),
        name: String(args.name || "Untitled Flow"),
        description: args.description ? String(args.description) : undefined,
        triggerKeywords: Array.isArray(args.triggerKeywords)
          ? args.triggerKeywords.map(String)
          : ["hi"],
        active: args.active !== false,
        nodes: Array.isArray(args.nodes) ? (args.nodes as WaFlowNode[]) : [],
        edges: Array.isArray(args.edges) ? (args.edges as WaFlowEdge[]) : [],
      });
      return { ok: true, flow };
    },
  },
];

export function getPublicMcpTools() {
  return MCP_TOOL_REGISTRY.map(({ name, description, inputSchema }) => ({
    name,
    description,
    inputSchema,
  }));
}

export async function executeRegisteredMcpTool(
  userId: string,
  toolName: string,
  args: Record<string, unknown>
): Promise<unknown> {
  const tool = MCP_TOOL_REGISTRY.find((t) => t.name === toolName);
  if (!tool) {
    throw new Error(
      `Unknown MCP tool: ${toolName}. Call tools/list or flowcrisp_list_apps to see all available FlowCrisp tools.`
    );
  }
  if (tool.app === "whatsapp") {
    const usage = await checkUserUsageLimits(userId);
    if (!usage.canUseWhatsApp) {
      throw new Error(
        "FlowCrisp WhatsApp MCP tools require FlowCrisp WhatsApp Pro (₹599/$15 mo), a Custom Bundle, or All-Access. Upgrade at https://flowcrisp.com/app?tab=billing&apps=whatsapp."
      );
    }
  }
  return await tool.handler(userId, args);
}
