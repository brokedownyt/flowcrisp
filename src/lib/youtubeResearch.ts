import crypto from "crypto";
import { ensureDb, type SocialAccountRow } from "@/lib/db";
import { getValidYouTubeAccessToken } from "@/lib/publishers/youtube";
import { getPlan, normalizePlanId } from "@/lib/plans";

export interface ResearchQuotaMeta {
  cached: boolean;
  cachedUntil: string;
  dailyUsed: number;
  dailyLimit: number;
}

const RESEARCH_CACHE_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours

async function getDailyResearchStatus(userId: string): Promise<{
  dayKey: string;
  used: number;
  limit: number;
  planName: string;
}> {
  const db = await ensureDb();
  const dayKey = new Date().toISOString().slice(0, 10);

  const [userRes, usageRes] = await Promise.all([
    db.execute({
      sql: `SELECT plan, role FROM users WHERE id = ? LIMIT 1`,
      args: [userId],
    }),
    db.execute({
      sql: `SELECT COUNT(*) as c FROM youtube_research_usage WHERE user_id = ? AND day_key = ? AND cached = 0`,
      args: [userId, dayKey],
    }),
  ]);

  const role = String(userRes.rows[0]?.role || "user");
  const planId = normalizePlanId(userRes.rows[0]?.plan ? String(userRes.rows[0].plan) : "free");
  const limit = role === "admin" ? 500 : getPlan(planId).dailyResearchLimit;
  const used = Number(usageRes.rows[0]?.c || 0);

  return { dayKey, used, limit, planName: planId };
}

async function withResearchCacheAndQuota<T extends { meta?: ResearchQuotaMeta }>(params: {
  userId: string;
  mode: "videos" | "channel";
  cacheKey: string;
  shouldCache?: (val: T) => boolean;
  fetcher: () => Promise<T>;
}): Promise<T> {
  const db = await ensureDb();
  const nowIso = new Date().toISOString();

  const cachedRes = await db.execute({
    sql: `SELECT payload_json, expires_at FROM youtube_research_cache WHERE cache_key = ? AND expires_at > ? LIMIT 1`,
    args: [params.cacheKey, nowIso],
  });

  const quota = await getDailyResearchStatus(params.userId);

  if (cachedRes.rows.length > 0) {
    try {
      const parsed = JSON.parse(String(cachedRes.rows[0].payload_json)) as T;
      return {
        ...parsed,
        meta: {
          cached: true,
          cachedUntil: String(cachedRes.rows[0].expires_at),
          dailyUsed: quota.used,
          dailyLimit: quota.limit,
        },
      };
    } catch {
      // fall through to fresh fetch
    }
  }

  if (quota.used >= quota.limit) {
    throw new Error(
      `Daily live YouTube Explorer search limit reached (${quota.used}/${quota.limit} on ${quota.planName} plan). Previously searched queries remain available from cache, or upgrade your plan for higher daily limits.`
    );
  }

  const fresh = await params.fetcher();
  const expiresAt = new Date(Date.now() + RESEARCH_CACHE_TTL_MS).toISOString();
  const allowCache = params.shouldCache ? params.shouldCache(fresh) : true;

  if (allowCache) {
    await db.execute({
      sql: `INSERT OR REPLACE INTO youtube_research_cache (cache_key, mode, payload_json, expires_at, created_at)
            VALUES (?, ?, ?, ?, ?)`,
      args: [params.cacheKey, params.mode, JSON.stringify(fresh), expiresAt, nowIso],
    });
    await db.execute({
      sql: `INSERT INTO youtube_research_usage (id, user_id, day_key, mode, cached, created_at)
            VALUES (?, ?, ?, ?, 0, ?)`,
      args: [crypto.randomUUID(), params.userId, quota.dayKey, params.mode, nowIso],
    });
  }

  return {
    ...fresh,
    meta: {
      cached: false,
      cachedUntil: expiresAt,
      dailyUsed: allowCache ? quota.used + 1 : quota.used,
      dailyLimit: quota.limit,
    },
  };
}

export interface ExplorerVideoItem {
  id: string;
  title: string;
  channelId: string;
  channelTitle: string;
  channelSubscribers: number;
  publishedAt: string;
  thumbnail: string;
  views: number;
  likes: number;
  comments: number;
  tags: string[];
  url: string;
}

export interface VideoSearchResult {
  query: string;
  regionCode: string;
  duration: "any" | "short" | "medium" | "long";
  sortBy: "relevance" | "viewCount" | "date";
  publishedDays: number | null;
  videos: ExplorerVideoItem[];
  meta?: ResearchQuotaMeta;
}

export interface ChannelExplorerResult {
  query: string;
  channel: {
    id: string;
    title: string;
    handle: string;
    thumbnail: string;
    subscribers: number;
    totalViews: number;
    videoCount: number;
  };
  videos: ExplorerVideoItem[];
  meta?: ResearchQuotaMeta;
}

export interface ResearchHistoryItem {
  id: string;
  mode: "videos" | "channel";
  query: string;
  summaryLabel: string;
  payload: VideoSearchResult | ChannelExplorerResult;
  updatedAt: string;
}

async function saveUserResearchHistory(params: {
  userId: string;
  mode: "videos" | "channel";
  query: string;
  summaryLabel: string;
  payload: VideoSearchResult | ChannelExplorerResult;
}): Promise<void> {
  try {
    const db = await ensureDb();
    const now = new Date().toISOString();
    const existing = await db.execute({
      sql: `SELECT id FROM youtube_research_history
            WHERE user_id = ? AND mode = ? AND LOWER(query) = LOWER(?)
            LIMIT 1`,
      args: [params.userId, params.mode, params.query.trim()],
    });

    if (existing.rows.length > 0) {
      await db.execute({
        sql: `UPDATE youtube_research_history
              SET summary_label = ?, payload_json = ?, updated_at = ?
              WHERE id = ?`,
        args: [
          params.summaryLabel,
          JSON.stringify(params.payload),
          now,
          String(existing.rows[0].id),
        ],
      });
    } else {
      await db.execute({
        sql: `INSERT INTO youtube_research_history
              (id, user_id, mode, query, summary_label, payload_json, created_at, updated_at)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [
          `ytr_${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}`,
          params.userId,
          params.mode,
          params.query.trim().slice(0, 140),
          params.summaryLabel.slice(0, 80),
          JSON.stringify(params.payload),
          now,
          now,
        ],
      });
    }
  } catch {
    // non-fatal
  }
}

export async function listUserResearchHistory(
  userId: string,
  limit = 25
): Promise<ResearchHistoryItem[]> {
  const db = await ensureDb();
  const res = await db.execute({
    sql: `SELECT id, mode, query, summary_label, payload_json, updated_at
          FROM youtube_research_history
          WHERE user_id = ? AND mode IN ('videos', 'channel')
          ORDER BY updated_at DESC
          LIMIT ?`,
    args: [userId, Math.min(limit, 50)],
  });

  const items: ResearchHistoryItem[] = [];
  for (const r of res.rows) {
    try {
      items.push({
        id: String(r.id),
        mode: String(r.mode) as ResearchHistoryItem["mode"],
        query: String(r.query),
        summaryLabel: String(r.summary_label || ""),
        payload: JSON.parse(String(r.payload_json)),
        updatedAt: String(r.updated_at),
      });
    } catch {
      // skip corrupt row
    }
  }
  return items;
}

export async function deleteUserResearchHistory(
  userId: string,
  id: string
): Promise<void> {
  const db = await ensureDb();
  await db.execute({
    sql: `DELETE FROM youtube_research_history WHERE id = ? AND user_id = ?`,
    args: [id, userId],
  });
}

async function getAnyYouTubeTokenForUser(userId: string): Promise<string | null> {
  const db = await ensureDb();
  const res = await db.execute({
    sql: `SELECT * FROM social_accounts WHERE user_id = ? AND platform = 'youtube' ORDER BY updated_at DESC LIMIT 3`,
    args: [userId],
  });
  const rows = res.rows as unknown as SocialAccountRow[];
  for (const row of rows) {
    try {
      const token = await getValidYouTubeAccessToken(row);
      if (token) return token;
    } catch {
      // try next connected YouTube account
    }
  }
  return null;
}

async function ytApiGet<T>(accessToken: string, url: string): Promise<T> {
  const res = await fetch(url, {
    headers: { Authorization: `Bearer ${accessToken}` },
    cache: "no-store",
  });
  const data = (await res.json()) as T & { error?: { message?: string } };
  if (!res.ok) {
    throw new Error(
      data?.error?.message || `YouTube API error (HTTP ${res.status})`
    );
  }
  return data;
}

async function hydrateVideosWithRawStats(
  accessToken: string,
  videoIds: string[]
): Promise<ExplorerVideoItem[]> {
  const uniqueIds = Array.from(new Set(videoIds.filter(Boolean))).slice(0, 25);
  if (uniqueIds.length === 0) return [];

  const vidData = await ytApiGet<{
    items?: Array<{
      id: string;
      snippet?: {
        title?: string;
        channelId?: string;
        channelTitle?: string;
        publishedAt?: string;
        tags?: string[];
        thumbnails?: { medium?: { url?: string }; default?: { url?: string } };
      };
      statistics?: {
        viewCount?: string;
        likeCount?: string;
        commentCount?: string;
      };
    }>;
  }>(
    accessToken,
    `https://www.googleapis.com/youtube/v3/videos?part=snippet,statistics&id=${encodeURIComponent(
      uniqueIds.join(",")
    )}`
  );

  const rawVideos = vidData.items || [];
  const channelIds = Array.from(
    new Set(rawVideos.map((v) => v.snippet?.channelId).filter((x): x is string => Boolean(x)))
  ).slice(0, 25);

  const channelSubsMap = new Map<string, number>();

  if (channelIds.length > 0) {
    const chData = await ytApiGet<{
      items?: Array<{
        id: string;
        statistics?: {
          subscriberCount?: string;
        };
      }>;
    }>(
      accessToken,
      `https://www.googleapis.com/youtube/v3/channels?part=statistics&id=${encodeURIComponent(
        channelIds.join(",")
      )}`
    );

    for (const ch of chData.items || []) {
      channelSubsMap.set(ch.id, Number(ch.statistics?.subscriberCount || 0));
    }
  }

  return rawVideos.map((v) => {
    const channelId = v.snippet?.channelId || "";
    return {
      id: v.id,
      title: v.snippet?.title || "Untitled",
      channelId,
      channelTitle: v.snippet?.channelTitle || "Unknown Channel",
      channelSubscribers: channelSubsMap.get(channelId) || 0,
      publishedAt: v.snippet?.publishedAt || "",
      thumbnail:
        v.snippet?.thumbnails?.medium?.url ||
        v.snippet?.thumbnails?.default?.url ||
        "",
      views: Number(v.statistics?.viewCount || 0),
      likes: Number(v.statistics?.likeCount || 0),
      comments: Number(v.statistics?.commentCount || 0),
      tags: (v.snippet?.tags || []).slice(0, 15),
      url: `https://www.youtube.com/watch?v=${v.id}`,
    };
  });
}

/**
 * Official YouTube Data API v3 Video Search — returns strictly raw, unmodified YouTube API fields.
 */
export async function runYouTubeVideoSearch(params: {
  userId: string;
  query: string;
  regionCode?: string;
  duration?: "any" | "short" | "medium" | "long";
  sortBy?: "relevance" | "viewCount" | "date";
  publishedDays?: number | null;
}): Promise<VideoSearchResult> {
  const query = params.query.trim();
  if (!query) throw new Error("Enter a search query.");

  const regionCode = (params.regionCode || "ANY").toUpperCase();
  const duration = params.duration || "any";
  const sortBy = params.sortBy || "relevance";
  const publishedDays =
    params.publishedDays && params.publishedDays > 0
      ? Math.min(365, params.publishedDays)
      : null;

  const cacheKey = `yt_v3_videos:${query.toLowerCase()}:${regionCode}:${duration}:${sortBy}:${publishedDays ?? "all"}`;

  const result = await withResearchCacheAndQuota<VideoSearchResult>({
    userId: params.userId,
    mode: "videos",
    cacheKey,
    fetcher: async () => {
      const accessToken = await getAnyYouTubeTokenForUser(params.userId);
      if (!accessToken) {
        throw new Error(
          "Connect a YouTube channel in Social Accounts first to search official YouTube Data API v3 videos."
        );
      }

      const publishedAfter = publishedDays
        ? new Date(Date.now() - publishedDays * 24 * 60 * 60 * 1000).toISOString()
        : null;
      const durationParam = duration !== "any" ? `&videoDuration=${duration}` : "";
      const regionParam = regionCode !== "ANY" ? `&regionCode=${encodeURIComponent(regionCode)}` : "";
      const dateParam = publishedAfter ? `&publishedAfter=${encodeURIComponent(publishedAfter)}` : "";

      const searchData = await ytApiGet<{
        items?: Array<{ id?: { videoId?: string } }>;
      }>(
        accessToken,
        `https://www.googleapis.com/youtube/v3/search?part=id&type=video&maxResults=20&order=${sortBy}&q=${encodeURIComponent(
          query
        )}${durationParam}${regionParam}${dateParam}`
      );

      const videoIds = (searchData.items || [])
        .map((i) => i.id?.videoId)
        .filter((x): x is string => Boolean(x));

      const videos = await hydrateVideosWithRawStats(accessToken, videoIds);

      return {
        query,
        regionCode,
        duration,
        sortBy,
        publishedDays,
        videos,
      };
    },
  });

  await saveUserResearchHistory({
    userId: params.userId,
    mode: "videos",
    query,
    summaryLabel: `${result.videos.length} videos`,
    payload: result,
  });

  return result;
}

/**
 * Official YouTube Data API v3 Channel Explorer — returns strictly raw, unmodified YouTube API fields.
 */
export async function runYouTubeChannelExplorer(params: {
  userId: string;
  query: string;
}): Promise<ChannelExplorerResult> {
  const rawQuery = params.query.trim();
  if (!rawQuery) throw new Error("Enter a YouTube @handle, Channel ID (UC...), or channel name.");

  const cacheKey = `yt_v3_channel:${rawQuery.toLowerCase()}`;

  const result = await withResearchCacheAndQuota<ChannelExplorerResult>({
    userId: params.userId,
    mode: "channel",
    cacheKey,
    fetcher: async () => {
      const accessToken = await getAnyYouTubeTokenForUser(params.userId);
      if (!accessToken) {
        throw new Error(
          "Connect a YouTube channel in Social Accounts first to explore YouTube channels via YouTube Data API v3."
        );
      }

      let clean = rawQuery;
      const handleMatch = rawQuery.match(/youtube\.com\/@([A-Za-z0-9._-]+)/i);
      const idMatch = rawQuery.match(/youtube\.com\/channel\/(UC[A-Za-z0-9_-]+)/i);
      if (handleMatch) clean = `@${handleMatch[1]}`;
      else if (idMatch) clean = idMatch[1];

      type ChannelApiResp = {
        items?: Array<{
          id: string;
          snippet?: {
            title?: string;
            customUrl?: string;
            thumbnails?: { medium?: { url?: string }; default?: { url?: string } };
          };
          statistics?: {
            subscriberCount?: string;
            viewCount?: string;
            videoCount?: string;
          };
          contentDetails?: {
            relatedPlaylists?: { uploads?: string };
          };
        }>;
      };

      let chItem: NonNullable<ChannelApiResp["items"]>[0] | undefined;

      if (/^UC[A-Za-z0-9_-]{18,}$/.test(clean)) {
        const res = await ytApiGet<ChannelApiResp>(
          accessToken,
          `https://www.googleapis.com/youtube/v3/channels?part=snippet,statistics,contentDetails&id=${encodeURIComponent(
            clean
          )}`
        );
        chItem = res.items?.[0];
      } else if (clean.startsWith("@")) {
        const res = await ytApiGet<ChannelApiResp>(
          accessToken,
          `https://www.googleapis.com/youtube/v3/channels?part=snippet,statistics,contentDetails&forHandle=${encodeURIComponent(
            clean
          )}`
        );
        chItem = res.items?.[0];
      }

      if (!chItem) {
        const searchRes = await ytApiGet<{
          items?: Array<{ id?: { channelId?: string } }>;
        }>(
          accessToken,
          `https://www.googleapis.com/youtube/v3/search?part=id&type=channel&maxResults=1&q=${encodeURIComponent(
            clean
          )}`
        );
        const foundId = searchRes.items?.[0]?.id?.channelId;
        if (foundId) {
          const res = await ytApiGet<ChannelApiResp>(
            accessToken,
            `https://www.googleapis.com/youtube/v3/channels?part=snippet,statistics,contentDetails&id=${encodeURIComponent(
              foundId
            )}`
          );
          chItem = res.items?.[0];
        }
      }

      if (!chItem) {
        throw new Error(`No YouTube channel found matching "${rawQuery}".`);
      }

      const subscribers = Number(chItem.statistics?.subscriberCount || 0);
      const totalViews = Number(chItem.statistics?.viewCount || 0);
      const videoCount = Number(chItem.statistics?.videoCount || 0);
      const uploadsPlaylistId = chItem.contentDetails?.relatedPlaylists?.uploads;

      let videos: ExplorerVideoItem[] = [];
      if (uploadsPlaylistId) {
        const plData = await ytApiGet<{
          items?: Array<{ contentDetails?: { videoId?: string } }>;
        }>(
          accessToken,
          `https://www.googleapis.com/youtube/v3/playlistItems?part=contentDetails&playlistId=${encodeURIComponent(
            uploadsPlaylistId
          )}&maxResults=20`
        );
        const ids = (plData.items || [])
          .map((i) => i.contentDetails?.videoId)
          .filter((x): x is string => Boolean(x));
        videos = await hydrateVideosWithRawStats(accessToken, ids);
      }

      return {
        query: rawQuery,
        channel: {
          id: chItem.id,
          title: chItem.snippet?.title || clean,
          handle: chItem.snippet?.customUrl || "",
          thumbnail:
            chItem.snippet?.thumbnails?.medium?.url ||
            chItem.snippet?.thumbnails?.default?.url ||
            "",
          subscribers,
          totalViews,
          videoCount,
        },
        videos,
      };
    },
  });

  await saveUserResearchHistory({
    userId: params.userId,
    mode: "channel",
    query: result.channel.handle || result.channel.title || rawQuery,
    summaryLabel: `${result.channel.subscribers.toLocaleString()} subs`,
    payload: result,
  });

  return result;
}
