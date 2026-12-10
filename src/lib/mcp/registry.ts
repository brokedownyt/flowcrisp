import crypto from "crypto";
import { ensureDb } from "@/lib/db";
import { checkUserUsageLimits } from "@/lib/session";
import { publishPostById } from "@/lib/publishers";
import {
  ALL_PLAN_IDS,
  APPS,
  PLANS,
  resolveCustomBundlePlan,
  type AppId,
} from "@/lib/plans";
import {
  CAROUSEL_THEMES,
  DEFAULT_BRAND_KIT,
  generateStructuredCarousel,
  type CarouselAspect,
  type CarouselBrandKit,
  type CarouselSlide,
  type CarouselThemeId,
  type CarouselTone,
} from "@/lib/carousel";
import {
  runYouTubeChannelAudit,
  runYouTubeKeywordResearch,
  runYouTubeOutlierFinder,
} from "@/lib/youtubeResearch";
import {
  getPostCommentsForAccount,
  getUserSocialAccount,
  getYouTubeVideoComments,
  listAccountPosts,
  type CommentSort,
} from "@/lib/comments";
import {
  getUserWaAccount,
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
  createWaCampaign,
  listWaContacts,
  sendWhatsAppInteractiveOrMedia,
  upsertWaContactsBulk,
} from "@/lib/whatsappPhase2";
import {
  createSupportRequest,
  listPublicCommunityRequests,
  listUserSupportRequests,
  type SupportAppScope,
  type SupportRequestType,
} from "@/lib/support";
import type { SocialAccountRow } from "@/lib/db";

export interface McpToolDefinition {
  app: AppId | "suite";
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
  handler: (userId: string, args: Record<string, unknown>) => Promise<unknown>;
}

async function fetchYoutubeTitle(url: string): Promise<{ title: string; author: string } | null> {
  try {
    const clean = url.trim();
    if (!clean.includes("youtube.com") && !clean.includes("youtu.be")) return null;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(
      `https://www.youtube.com/oembed?url=${encodeURIComponent(clean)}&format=json`,
      { signal: controller.signal }
    );
    clearTimeout(timer);
    if (!res.ok) return null;
    const data = (await res.json()) as { title?: string; author_name?: string };
    if (!data.title) return null;
    return {
      title: String(data.title),
      author: data.author_name ? String(data.author_name) : "",
    };
  } catch {
    return null;
  }
}

function scoreYoutubeTitleSeo(title: string, targetKeyword?: string) {
  const clean = title.trim();
  const len = clean.length;
  const words = clean.split(/\s+/).filter(Boolean);
  let score = 40;
  const tips: string[] = [];

  if (len >= 40 && len <= 70) {
    score += 20;
  } else if (len < 40) {
    score += 8;
    tips.push("Title is a bit short — aim for 45–68 characters for higher CTR.");
  } else {
    score += 10;
    tips.push("Title may truncate on mobile — keep core hook within first 65 characters.");
  }

  if (/\d/.test(clean)) {
    score += 12;
  } else {
    tips.push("Consider adding a concrete number (e.g., 5 Ways, 2026, $10K) to boost CTR.");
  }

  const powerWords = [
    "how",
    "why",
    "secret",
    "best",
    "stop",
    "never",
    "truth",
    "free",
    "fast",
    "guide",
    "mistake",
    "explained",
    "proven",
    "ai",
  ];
  const lower = clean.toLowerCase();
  if (powerWords.some((w) => lower.includes(w))) {
    score += 14;
  } else {
    tips.push("Include a curiosity or power word (How, Why, Proven, Mistake, Explained).");
  }

  if (targetKeyword && targetKeyword.trim()) {
    const kw = targetKeyword.trim().toLowerCase();
    if (lower.includes(kw)) {
      score += 14;
    } else {
      tips.push(`Include your target keyword "${targetKeyword.trim()}" near the start of the title.`);
    }
  } else {
    score += 8;
  }

  score = Math.min(100, score);

  const baseTokens = clean
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !["the", "and", "for", "with", "that", "this", "your", "from", "into"].includes(w));

  const unique = Array.from(new Set(baseTokens)).slice(0, 6);
  const suggestedTags = Array.from(
    new Set([
      ...(targetKeyword?.trim() ? [targetKeyword.trim()] : []),
      ...unique,
      ...unique.slice(0, 3).map((w) => `${w} tips`),
      "youtube growth",
      "tutorial",
    ])
  ).slice(0, 12);

  return {
    title: clean,
    characterCount: len,
    wordCount: words.length,
    seoScore: score,
    grade: score >= 85 ? "A" : score >= 70 ? "B" : score >= 55 ? "C" : "D",
    tips,
    suggestedTags,
  };
}

/**
 * Unified Multi-App MCP Tool Registry
 * Every FlowCrisp app (Social, Carousel Studio, and all future apps) registers
 * its MCP tools here so AI agents (Claude, Cursor, ChatGPT, Antigravity, n8n)
 * can operate the entire FlowCrisp suite from a single /api/mcp endpoint.
 */
export const MCP_TOOL_REGISTRY: McpToolDefinition[] = [
  // =========================================================================
  // SUITE & WORKSPACE TOOLS
  // =========================================================================
  {
    app: "suite",
    name: "flowcrisp_list_apps",
    description:
      "List all live FlowCrisp Suite apps (FlowCrisp Social, FlowCrisp WhatsApp, AI Carousel & Visual Studio), their standalone pricing, unlock status, and available MCP tools.",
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
      "Get FlowCrisp modular per-app standalone prices (Social, WhatsApp, Carousel Studio), custom 2-app bundle discounts (15% OFF), All-Access (28% OFF), and Agency Unlimited pricing in INR & USD. Optionally pass apps[] to calculate an exact custom bundle.",
    inputSchema: {
      type: "object",
      properties: {
        apps: {
          type: "array",
          items: { type: "string", enum: ["social", "whatsapp", "carousel"] },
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
  // APP #1: FLOWCRISP SOCIAL & YOUTUBE SEO
  // =========================================================================
  {
    app: "social",
    name: "flowcrisp_list_accounts",
    description:
      "[FlowCrisp Social] List all connected Instagram, Facebook, and YouTube social media accounts for the authenticated user. Call this first to get valid accountId values.",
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
    handler: async (userId, args) => {
      const db = await ensureDb();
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
    },
  },
  {
    app: "social",
    name: "flowcrisp_publish_post",
    description:
      "[FlowCrisp Social] Publish a post immediately or schedule it for later to Instagram (Image, Reel, Story, Carousel), Facebook Page (Text, Photo, Video), or YouTube (Video/Shorts).",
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
          description: "Instagram media format (default: reel for video, post for image/carousel)",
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

      return await publishPostById(postId);
    },
  },
  {
    app: "social",
    name: "flowcrisp_list_posts",
    description:
      "[FlowCrisp Social] List recent scheduled, published, or failed posts for the authenticated user.",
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
    handler: async (userId, args) => {
      const db = await ensureDb();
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
    },
  },
  {
    app: "social",
    name: "flowcrisp_get_post_status",
    description:
      "[FlowCrisp Social] Get the latest publishing status, live publicUrl, or errorMessage for a specific postSubmissionId.",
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
      "[FlowCrisp Social] Cancel or delete a scheduled or failed post by postSubmissionId.",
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
      await db.execute({
        sql: "DELETE FROM posts WHERE id = ? AND user_id = ?",
        args: [postId, userId],
      });
      return { deleted: true, postSubmissionId: postId };
    },
  },
  {
    app: "social",
    name: "flowcrisp_youtube_seo_score",
    description:
      "[FlowCrisp Social & SEO] Analyze a YouTube video title (and optional target keyword) to get an SEO score (0-100), CTR improvement tips, and suggested SEO tags.",
    inputSchema: {
      type: "object",
      required: ["title"],
      properties: {
        title: {
          type: "string",
          description: "The YouTube video or Short title to score",
        },
        targetKeyword: {
          type: "string",
          description: "Optional primary keyword to check inside the title",
        },
      },
    },
    handler: async (_userId, args) => {
      const title = String(args.title || "").trim();
      if (!title) throw new Error("title is required");
      return scoreYoutubeTitleSeo(
        title,
        args.targetKeyword ? String(args.targetKeyword) : undefined
      );
    },
  },
  {
    app: "social",
    name: "flowcrisp_youtube_keyword_research",
    description:
      "[FlowCrisp Social & SEO] Run live YouTube Keyword Research: returns Demand Score, Competition Score, Opportunity Score, live YouTube Autocomplete long-tail keywords, most-used competitor tags, and top ranking videos with Outlier Multipliers.",
    inputSchema: {
      type: "object",
      required: ["keyword"],
      properties: {
        keyword: {
          type: "string",
          description: "Seed keyword or topic to research on YouTube",
        },
        regionCode: {
          type: "string",
          description: "2-letter country code (default: US, e.g. IN, GB, CA, AU)",
        },
        publishedDays: {
          type: "number",
          description: "Optional filter for videos uploaded within last N days (e.g. 30, 90, 365)",
        },
      },
    },
    handler: async (userId, args) => {
      return await runYouTubeKeywordResearch({
        userId,
        keyword: String(args.keyword || ""),
        regionCode: args.regionCode ? String(args.regionCode) : "US",
        publishedDays: args.publishedDays ? Number(args.publishedDays) : null,
      });
    },
  },
  {
    app: "social",
    name: "flowcrisp_youtube_find_outliers",
    description:
      "[FlowCrisp Social & SEO] Find viral YouTube Outlier videos in any niche (videos getting 2x-10x+ more views than their channel's normal average) with precision filters for channel size cap, minimum views, language, region, duration, and sort strategy.",
    inputSchema: {
      type: "object",
      required: ["niche"],
      properties: {
        niche: {
          type: "string",
          description: "Niche, topic, or search query (e.g. 'ai tools', 'personal finance', 'history')",
        },
        publishedDays: {
          type: "number",
          description: "Lookback window in days (default: 30, max 365)",
        },
        duration: {
          type: "string",
          enum: ["any", "short", "medium", "long"],
          description: "Video length filter: short (<4m / Shorts), medium (4-20m), long (>20m), or any",
        },
        minOutlierScore: {
          type: "number",
          description: "Minimum outlier multiplier vs channel average views (default: 1.5)",
        },
        sortBy: {
          type: "string",
          enum: ["relevance", "viewCount", "date"],
          description: "Discovery strategy: relevance (best niche match), viewCount, or date (newest breakouts)",
        },
        regionCode: {
          type: "string",
          description: "Optional 2-letter country code (e.g. US, IN, GB, CA, AU) or ANY",
        },
        relevanceLanguage: {
          type: "string",
          description: "Optional language code (e.g. en, hi, es) or any",
        },
        maxChannelSubs: {
          type: "number",
          description: "Optional max subscriber cap (e.g. 50000 or 250000) to find replicable smaller-channel breakouts",
        },
        minViews: {
          type: "number",
          description: "Optional minimum view count floor (e.g. 10000 or 50000)",
        },
      },
    },
    handler: async (userId, args) => {
      return await runYouTubeOutlierFinder({
        userId,
        niche: String(args.niche || ""),
        publishedDays: args.publishedDays ? Number(args.publishedDays) : 30,
        duration: (["any", "short", "medium", "long"].includes(String(args.duration))
          ? String(args.duration)
          : "any") as "any" | "short" | "medium" | "long",
        minOutlierScore: args.minOutlierScore ? Number(args.minOutlierScore) : 1.5,
        sortBy: (["relevance", "viewCount", "date"].includes(String(args.sortBy))
          ? String(args.sortBy)
          : "relevance") as "relevance" | "viewCount" | "date",
        regionCode: args.regionCode ? String(args.regionCode) : "ANY",
        relevanceLanguage: args.relevanceLanguage ? String(args.relevanceLanguage) : "any",
        maxChannelSubs: args.maxChannelSubs ? Number(args.maxChannelSubs) : null,
        minViews: args.minViews ? Number(args.minViews) : 0,
      });
    },
  },
  {
    app: "social",
    name: "flowcrisp_youtube_channel_audit",
    description:
      "[FlowCrisp Social & SEO] Audit any competitor YouTube channel by @handle, URL, or name to see its average views, engagement rate, top-performing outlier videos, and most-used SEO tags.",
    inputSchema: {
      type: "object",
      required: ["query"],
      properties: {
        query: {
          type: "string",
          description: "YouTube @handle (e.g. @MrBeast), channel URL, or channel name",
        },
      },
    },
    handler: async (userId, args) => {
      return await runYouTubeChannelAudit({
        userId,
        query: String(args.query || ""),
      });
    },
  },
  {
    app: "social",
    name: "flowcrisp_list_account_posts",
    description:
      "[FlowCrisp Social] List recent published videos, Reels, or posts from a connected YouTube, Instagram, or Facebook Page account (with post IDs, titles/captions, thumbnails, permalinks, like counts, and comment counts) so you can fetch their viewer comments.",
    inputSchema: {
      type: "object",
      required: ["accountId"],
      properties: {
        accountId: {
          type: "string",
          description:
            "Connected social account ID from flowcrisp_list_accounts (YouTube, Instagram, or Facebook).",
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
    name: "flowcrisp_get_post_comments",
    description:
      "[FlowCrisp Social] Read viewer comments (author name, @handle, avatar URL, comment text, like count, timestamp, and replies) from a YouTube video (via youtubeUrl/videoId or connected account), Instagram post/Reel, or Facebook Page post. Supports sorting (top/newest), keyword search, and minLikes filtering — ideal for featuring viewer comments in videos.",
    inputSchema: {
      type: "object",
      properties: {
        accountId: {
          type: "string",
          description:
            "Connected account ID from flowcrisp_list_accounts (required for Instagram & Facebook; optional for YouTube if youtubeUrl is provided).",
        },
        postId: {
          type: "string",
          description:
            "Post/Media/Video ID from flowcrisp_list_account_posts (required for Instagram & Facebook).",
        },
        youtubeUrl: {
          type: "string",
          description:
            "Direct YouTube video/Shorts URL or 11-character video ID (shortcut for reading comments on any YouTube video).",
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
      const youtubeUrl = args.youtubeUrl ? String(args.youtubeUrl).trim() : "";
      const sort: CommentSort = args.sort === "newest" ? "newest" : "top";
      const limit = Math.min(Math.max(Number(args.limit || 50), 1), 100);
      const query = args.query ? String(args.query) : "";
      const minLikes = Math.max(0, Number(args.minLikes || 0));

      if (youtubeUrl) {
        let ytAccount: SocialAccountRow | null = null;
        if (accountId) {
          const candidate = await getUserSocialAccount(userId, accountId);
          if (candidate?.platform === "youtube") ytAccount = candidate;
        } else {
          const db = await ensureDb();
          const ytRes = await db.execute({
            sql: "SELECT * FROM social_accounts WHERE user_id = ? AND platform = 'youtube' ORDER BY created_at DESC LIMIT 1",
            args: [userId],
          });
          if (ytRes.rows.length > 0) {
            ytAccount = ytRes.rows[0] as unknown as SocialAccountRow;
          }
        }
        const { videoId, comments } = await getYouTubeVideoComments(youtubeUrl, {
          account: ytAccount,
          sort,
          limit,
          query,
          minLikes,
        });
        return {
          platform: "youtube",
          postId: videoId,
          total: comments.length,
          comments,
        };
      }

      if (!accountId || !postId) {
        throw new Error(
          "Provide accountId and postId (or youtubeUrl for YouTube videos)."
        );
      }

      const account = await getUserSocialAccount(userId, accountId);
      if (!account) throw new Error("Connected account not found.");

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
  // APP #2: AI CAROUSEL & VISUAL STUDIO
  // =========================================================================
  {
    app: "carousel",
    name: "flowcrisp_carousel_generate",
    description:
      "[AI Carousel & Visual Studio] Generate a complete multi-slide Instagram/Facebook/LinkedIn carousel (slides + caption + hashtags) from a topic prompt or YouTube URL, and optionally save it directly into the user's FlowCrisp Carousel Studio workspace.",
    inputSchema: {
      type: "object",
      properties: {
        topic: {
          type: "string",
          description: "Topic or prompt for the carousel (required if youtubeUrl is omitted)",
        },
        youtubeUrl: {
          type: "string",
          description: "Optional YouTube video URL to repurpose into a carousel",
        },
        slideCount: {
          type: "number",
          description: "Number of slides (4 to 10, default 6)",
        },
        tone: {
          type: "string",
          enum: ["educational", "viral_hook", "storytelling", "data_listicle", "contrarian"],
          description: "Carousel writing tone (default: educational)",
        },
        themeId: {
          type: "string",
          enum: Object.keys(CAROUSEL_THEMES),
          description: "Visual theme preset (default: midnight_indigo)",
        },
        aspectRatio: {
          type: "string",
          enum: ["4:5", "1:1", "9:16"],
          description: "Slide aspect ratio (default: 4:5 Instagram Portrait)",
        },
        brandName: {
          type: "string",
          description: "Optional brand name shown in slide header",
        },
        brandHandle: {
          type: "string",
          description: "Optional @handle shown in slide footer and CTA",
        },
        saveProject: {
          type: "boolean",
          description: "Save generated carousel to user's workspace DB (default: true)",
        },
      },
    },
    handler: async (userId, args) => {
      const rawTopic = String(args.topic || "").trim();
      const youtubeUrl = String(args.youtubeUrl || "").trim();
      const slideCount = Math.max(4, Math.min(10, Number(args.slideCount) || 6));
      const tone = (args.tone ? String(args.tone) : "educational") as CarouselTone;
      const themeId = (
        args.themeId && String(args.themeId) in CAROUSEL_THEMES
          ? String(args.themeId)
          : "midnight_indigo"
      ) as CarouselThemeId;
      const aspectRatio = (
        ["4:5", "1:1", "9:16"].includes(String(args.aspectRatio))
          ? String(args.aspectRatio)
          : "4:5"
      ) as CarouselAspect;
      const saveProject = args.saveProject !== false;

      const brandKit: CarouselBrandKit = {
        ...DEFAULT_BRAND_KIT,
        brandName: args.brandName ? String(args.brandName) : DEFAULT_BRAND_KIT.brandName,
        brandHandle: args.brandHandle
          ? String(args.brandHandle)
          : DEFAULT_BRAND_KIT.brandHandle,
      };

      let effectiveTopic = rawTopic;
      let sourceLabel = "";
      if (youtubeUrl) {
        const ytMeta = await fetchYoutubeTitle(youtubeUrl);
        if (ytMeta?.title) {
          effectiveTopic = rawTopic ? `${ytMeta.title} — ${rawTopic}` : ytMeta.title;
          sourceLabel = ytMeta.author ? `YouTube • ${ytMeta.author}` : "YouTube";
        } else if (!effectiveTopic) {
          effectiveTopic = "Key Takeaways from This YouTube Video";
          sourceLabel = "YouTube";
        }
      }

      if (!effectiveTopic) {
        throw new Error("Provide either 'topic' or 'youtubeUrl'.");
      }

      const generated = generateStructuredCarousel({
        topic: effectiveTopic,
        slideCount,
        tone,
        brandHandle: brandKit.brandHandle,
        sourceLabel,
      });

      let projectId: string | null = null;
      if (saveProject) {
        const db = await ensureDb();
        projectId = `car_${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}`;
        const now = new Date().toISOString();
        await db.execute({
          sql: `INSERT INTO carousel_projects (id, user_id, title, topic, theme_id, aspect_ratio, brand_kit, slides_json, caption, created_at, updated_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          args: [
            projectId,
            userId,
            generated.title,
            effectiveTopic,
            themeId,
            aspectRatio,
            JSON.stringify(brandKit),
            JSON.stringify(generated.slides),
            generated.caption,
            now,
            now,
          ],
        });
      }

      return {
        projectId,
        saved: saveProject,
        studioUrl: "https://flowcrisp.com/app?tab=carousel",
        title: generated.title,
        themeId,
        aspectRatio,
        brandKit,
        slideCount: generated.slides.length,
        slides: generated.slides,
        caption: generated.caption,
      };
    },
  },
  {
    app: "carousel",
    name: "flowcrisp_carousel_list",
    description:
      "[AI Carousel & Visual Studio] List all saved carousel projects in the authenticated user's workspace.",
    inputSchema: {
      type: "object",
      properties: {
        limit: {
          type: "number",
          description: "Max projects to return (default 20, max 50)",
        },
      },
    },
    handler: async (userId, args) => {
      const db = await ensureDb();
      const limit = Math.min(Number(args.limit || 20), 50);
      const res = await db.execute({
        sql: `SELECT id, title, topic, theme_id, aspect_ratio, slides_json, updated_at, created_at
              FROM carousel_projects
              WHERE user_id = ?
              ORDER BY updated_at DESC
              LIMIT ?`,
        args: [userId, limit],
      });

      return {
        projects: res.rows.map((r) => {
          let slidesCount = 0;
          try {
            slidesCount = JSON.parse(String(r.slides_json || "[]")).length;
          } catch {
            slidesCount = 0;
          }
          return {
            projectId: String(r.id),
            title: String(r.title),
            topic: String(r.topic || ""),
            themeId: String(r.theme_id),
            aspectRatio: String(r.aspect_ratio),
            slideCount: slidesCount,
            updatedAt: String(r.updated_at),
          };
        }),
      };
    },
  },
  {
    app: "carousel",
    name: "flowcrisp_carousel_get",
    description:
      "[AI Carousel & Visual Studio] Fetch full details, slides, theme, brand kit, and caption for a saved carousel project.",
    inputSchema: {
      type: "object",
      required: ["projectId"],
      properties: {
        projectId: { type: "string" },
      },
    },
    handler: async (userId, args) => {
      const db = await ensureDb();
      const projectId = String(args.projectId || "");
      const res = await db.execute({
        sql: `SELECT * FROM carousel_projects WHERE id = ? AND user_id = ? LIMIT 1`,
        args: [projectId, userId],
      });
      if (res.rows.length === 0) {
        throw new Error(`Carousel project not found: ${projectId}`);
      }
      const r = res.rows[0];
      return {
        projectId: String(r.id),
        title: String(r.title),
        topic: String(r.topic || ""),
        themeId: String(r.theme_id),
        aspectRatio: String(r.aspect_ratio),
        brandKit: JSON.parse(String(r.brand_kit || "{}")),
        slides: JSON.parse(String(r.slides_json || "[]")),
        caption: String(r.caption || ""),
        updatedAt: String(r.updated_at),
        studioUrl: "https://flowcrisp.com/app?tab=carousel",
      };
    },
  },
  {
    app: "carousel",
    name: "flowcrisp_carousel_update",
    description:
      "[AI Carousel & Visual Studio] Update an existing saved carousel project's title, slides, theme, aspect ratio, brand kit, or caption.",
    inputSchema: {
      type: "object",
      required: ["projectId"],
      properties: {
        projectId: { type: "string" },
        title: { type: "string" },
        themeId: {
          type: "string",
          enum: Object.keys(CAROUSEL_THEMES),
        },
        aspectRatio: {
          type: "string",
          enum: ["4:5", "1:1", "9:16"],
        },
        caption: { type: "string" },
        brandKit: {
          type: "object",
          description: "Partial or full brandKit object (brandName, brandHandle, accentOverride, fontStyle)",
        },
        slides: {
          type: "array",
          description: "Updated array of CarouselSlide objects ({ id, type, eyebrow, headline, body, highlight, ctaLabel })",
        },
      },
    },
    handler: async (userId, args) => {
      const db = await ensureDb();
      const projectId = String(args.projectId || "");
      const existing = await db.execute({
        sql: `SELECT * FROM carousel_projects WHERE id = ? AND user_id = ? LIMIT 1`,
        args: [projectId, userId],
      });
      if (existing.rows.length === 0) {
        throw new Error(`Carousel project not found: ${projectId}`);
      }
      const cur = existing.rows[0];
      const nextTitle = args.title ? String(args.title).slice(0, 140) : String(cur.title);
      const nextTheme =
        args.themeId && String(args.themeId) in CAROUSEL_THEMES
          ? String(args.themeId)
          : String(cur.theme_id);
      const nextAspect = ["4:5", "1:1", "9:16"].includes(String(args.aspectRatio))
        ? String(args.aspectRatio)
        : String(cur.aspect_ratio);
      const nextCaption =
        typeof args.caption === "string"
          ? args.caption.slice(0, 2200)
          : String(cur.caption || "");

      const curBrandKit = JSON.parse(String(cur.brand_kit || "{}"));
      const nextBrandKit =
        args.brandKit && typeof args.brandKit === "object"
          ? { ...DEFAULT_BRAND_KIT, ...curBrandKit, ...(args.brandKit as Record<string, unknown>) }
          : curBrandKit;

      let nextSlides: CarouselSlide[] = JSON.parse(String(cur.slides_json || "[]"));
      if (Array.isArray(args.slides) && args.slides.length > 0) {
        nextSlides = (args.slides as Array<Record<string, unknown>>)
          .slice(0, 12)
          .map((s, idx) => ({
            id: String(s.id || `slide_${idx + 1}`),
            type: (["cover", "content", "stat", "cta"].includes(String(s.type))
              ? String(s.type)
              : "content") as CarouselSlide["type"],
            eyebrow: String(s.eyebrow || ""),
            headline: String(s.headline || ""),
            body: String(s.body || ""),
            highlight: String(s.highlight || ""),
            ctaLabel: s.ctaLabel ? String(s.ctaLabel) : undefined,
          }));
      }

      const now = new Date().toISOString();
      await db.execute({
        sql: `UPDATE carousel_projects
              SET title = ?, theme_id = ?, aspect_ratio = ?, brand_kit = ?, slides_json = ?, caption = ?, updated_at = ?
              WHERE id = ? AND user_id = ?`,
        args: [
          nextTitle,
          nextTheme,
          nextAspect,
          JSON.stringify(nextBrandKit),
          JSON.stringify(nextSlides),
          nextCaption,
          now,
          projectId,
          userId,
        ],
      });

      return {
        updated: true,
        projectId,
        title: nextTitle,
        themeId: nextTheme,
        aspectRatio: nextAspect,
        slideCount: nextSlides.length,
        updatedAt: now,
      };
    },
  },
  {
    app: "carousel",
    name: "flowcrisp_carousel_delete",
    description:
      "[AI Carousel & Visual Studio] Delete a saved carousel project by projectId.",
    inputSchema: {
      type: "object",
      required: ["projectId"],
      properties: {
        projectId: { type: "string" },
      },
    },
    handler: async (userId, args) => {
      const db = await ensureDb();
      const projectId = String(args.projectId || "");
      await db.execute({
        sql: `DELETE FROM carousel_projects WHERE id = ? AND user_id = ?`,
        args: [projectId, userId],
      });
      return { deleted: true, projectId };
    },
  },

  // =========================================================================
  // FLOWCRISP WHATSAPP (OFFICIAL META CLOUD API v22.0 + COEXISTENCE)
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
      "[FlowCrisp WhatsApp] Sync and list WhatsApp message templates (APPROVED, PENDING, REJECTED) live from Meta Graph API v22.0 for a connected WhatsApp account.",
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
      "[FlowCrisp WhatsApp] Send an approved Meta WhatsApp message template (with optional headerParams and bodyParams) via Cloud API v22.0. Automatically blocks MARKETING sends to opted-out contacts.",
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
      "[FlowCrisp WhatsApp] Send a free-form WhatsApp text message (within the 24-hour customer service window) via Cloud API v22.0. Respects contact opt-out status.",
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
          enum: ["suite", "social", "whatsapp", "carousel", "new_app"],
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
  return await tool.handler(userId, args);
}
