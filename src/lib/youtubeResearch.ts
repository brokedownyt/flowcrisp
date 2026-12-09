import crypto from "crypto";
import { ensureDb, type SocialAccountRow } from "@/lib/db";
import { getValidYouTubeAccessToken } from "@/lib/publishers/youtube";
import { normalizePlanId, type PlanId } from "@/lib/plans";

export interface ResearchQuotaMeta {
  cached: boolean;
  cachedUntil: string;
  dailyUsed: number;
  dailyLimit: number;
}

const DAILY_LIVE_RESEARCH_LIMITS: Record<PlanId, number> = {
  free: 5,
  social_pro: 25,
  all_access: 60,
  agency: 150,
};

const RESEARCH_CACHE_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours

async function getDailyResearchStatus(userId: string): Promise<{
  dayKey: string;
  used: number;
  limit: number;
  planName: string;
}> {
  const db = await ensureDb();
  const dayKey = new Date().toISOString().slice(0, 10); // YYYY-MM-DD UTC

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
  const limit = role === "admin" ? 500 : DAILY_LIVE_RESEARCH_LIMITS[planId];
  const used = Number(usageRes.rows[0]?.c || 0);

  return { dayKey, used, limit, planName: planId };
}

async function withResearchCacheAndQuota<T extends { meta?: ResearchQuotaMeta }>(params: {
  userId: string;
  mode: "keywords" | "outliers" | "channel";
  cacheKey: string;
  shouldCache?: (val: T) => boolean;
  fetcher: () => Promise<T>;
}): Promise<T> {
  const db = await ensureDb();
  const nowIso = new Date().toISOString();

  // 1. Check 12-hour SQLite cache first (0 YouTube API units, 0 user quota deducted!)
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

  // 2. Enforce plan-wise daily live search guard before hitting YouTube API
  if (quota.used >= quota.limit) {
    throw new Error(
      `Daily live YouTube research limit reached (${quota.used}/${quota.limit} on ${quota.planName} plan). Previously searched keywords/channels remain instant & free from cache, or upgrade your plan for higher daily limits.`
    );
  }

  // 3. Execute live YouTube research
  const fresh = await params.fetcher();
  const expiresAt = new Date(Date.now() + RESEARCH_CACHE_TTL_MS).toISOString();
  const allowCache = params.shouldCache ? params.shouldCache(fresh) : true;

  if (allowCache) {
    await db.execute({
      sql: `INSERT OR REPLACE INTO youtube_research_cache (cache_key, mode, payload_json, expires_at, created_at)
            VALUES (?, ?, ?, ?, ?)`,
      args: [params.cacheKey, params.mode, JSON.stringify(fresh), expiresAt, nowIso],
    });
  }

  // 4. Record 1 uncached usage only if live YouTube API was actually used
  if (allowCache) {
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

export interface ResearchHistoryItem {
  id: string;
  mode: "keywords" | "outliers" | "channel";
  query: string;
  summaryLabel: string;
  payload: KeywordResearchResult | OutlierSearchResult | ChannelAuditResult;
  updatedAt: string;
}

async function saveUserResearchHistory(params: {
  userId: string;
  mode: "keywords" | "outliers" | "channel";
  query: string;
  summaryLabel: string;
  payload: KeywordResearchResult | OutlierSearchResult | ChannelAuditResult;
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
          WHERE user_id = ?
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

export interface ResearchVideoItem {
  id: string;
  title: string;
  channelId: string;
  channelTitle: string;
  channelSubscribers: number;
  channelAvgViews: number;
  publishedAt: string;
  daysOld: number;
  thumbnail: string;
  views: number;
  likes: number;
  comments: number;
  viewsPerDay: number;
  engagementRate: number;
  outlierScore: number; // views / channelAvgViews
  viewsToSubsRatio: number;
  tags: string[];
  url: string;
}

export interface KeywordResearchResult {
  keyword: string;
  regionCode: string;
  publishedDays: number | null;
  hasLiveYouTubeData: boolean;
  note?: string;
  meta?: ResearchQuotaMeta;
  scores: {
    demandScore: number; // 0-100
    competitionScore: number; // 0-100 (higher = harder)
    opportunityScore: number; // 0-100 (higher = better)
    verdict: "High Opportunity" | "Good Opportunity" | "Competitive" | "Saturated";
  };
  stats: {
    sampleSize: number;
    avgViews: number;
    medianViews: number;
    avgChannelSubs: number;
    avgOutlierScore: number;
  };
  autocompleteSuggestions: string[];
  topTags: Array<{ tag: string; count: number }>;
  videos: ResearchVideoItem[];
}

export interface OutlierSearchResult {
  niche: string;
  duration: "any" | "short" | "medium" | "long";
  publishedDays: number;
  minOutlierScore: number;
  sortBy?: "relevance" | "viewCount" | "date";
  regionCode?: string;
  relevanceLanguage?: string;
  maxChannelSubs?: number | null;
  minViews?: number;
  exactMatchCount?: number;
  filterNotice?: string;
  totalAnalyzed: number;
  outliers: ResearchVideoItem[];
  topPatterns: string[];
  meta?: ResearchQuotaMeta;
}

export interface ChannelAuditResult {
  query: string;
  channel: {
    id: string;
    title: string;
    handle: string;
    thumbnail: string;
    subscribers: number;
    totalViews: number;
    videoCount: number;
    avgViewsPerVideo: number;
    avgEngagementRate: number;
  };
  topTags: Array<{ tag: string; count: number }>;
  videos: ResearchVideoItem[];
  topOutliers: ResearchVideoItem[];
  meta?: ResearchQuotaMeta;
}

/**
 * Fetch real YouTube Search Autocomplete suggestions (public endpoint, zero quota cost).
 */
export async function fetchYouTubeAutocomplete(query: string): Promise<string[]> {
  try {
    const q = query.trim();
    if (!q) return [];
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(
      `https://suggestqueries.google.com/complete/search?client=firefox&ds=yt&q=${encodeURIComponent(q)}`,
      {
        signal: controller.signal,
        headers: { "User-Agent": "Mozilla/5.0" },
        cache: "no-store",
      }
    );
    clearTimeout(timer);
    if (!res.ok) return [];
    const data = (await res.json()) as unknown[];
    if (Array.isArray(data) && Array.isArray(data[1])) {
      return data[1]
        .map((s) => String(s).trim())
        .filter((s) => s.length > 0)
        .slice(0, 15);
    }
    return [];
  } catch {
    return [];
  }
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

async function hydrateVideosWithChannelStats(
  accessToken: string,
  videoIds: string[]
): Promise<ResearchVideoItem[]> {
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

  const channelMap = new Map<
    string,
    { subscribers: number; totalViews: number; videoCount: number; avgViews: number }
  >();

  if (channelIds.length > 0) {
    const chData = await ytApiGet<{
      items?: Array<{
        id: string;
        statistics?: {
          subscriberCount?: string;
          viewCount?: string;
          videoCount?: string;
        };
      }>;
    }>(
      accessToken,
      `https://www.googleapis.com/youtube/v3/channels?part=statistics&id=${encodeURIComponent(
        channelIds.join(",")
      )}`
    );

    for (const ch of chData.items || []) {
      const subscribers = Number(ch.statistics?.subscriberCount || 0);
      const totalViews = Number(ch.statistics?.viewCount || 0);
      const videoCount = Math.max(1, Number(ch.statistics?.videoCount || 1));
      const avgViews = Math.round(totalViews / videoCount);
      channelMap.set(ch.id, { subscribers, totalViews, videoCount, avgViews });
    }
  }

  const nowMs = Date.now();
  return rawVideos.map((v) => {
    const channelId = v.snippet?.channelId || "";
    const ch = channelMap.get(channelId) || {
      subscribers: 0,
      totalViews: 0,
      videoCount: 1,
      avgViews: 1000,
    };
    const views = Number(v.statistics?.viewCount || 0);
    const likes = Number(v.statistics?.likeCount || 0);
    const comments = Number(v.statistics?.commentCount || 0);
    const publishedAt = v.snippet?.publishedAt || "";
    const publishedMs = publishedAt ? new Date(publishedAt).getTime() : nowMs;
    const daysOld = Math.max(1, Math.round((nowMs - publishedMs) / (1000 * 60 * 60 * 24)));
    const viewsPerDay = Math.round(views / daysOld);
    const engagementRate =
      views > 0 ? Number((((likes + comments) / views) * 100).toFixed(2)) : 0;

    // Baseline uses channel average views (floored at 500 to avoid tiny-channel inflation)
    const baseline = Math.max(500, ch.avgViews);
    const outlierScore = Number((views / baseline).toFixed(2));
    const viewsToSubsRatio =
      ch.subscribers > 0 ? Number((views / ch.subscribers).toFixed(2)) : 0;

    return {
      id: v.id,
      title: v.snippet?.title || "Untitled",
      channelId,
      channelTitle: v.snippet?.channelTitle || "Unknown Channel",
      channelSubscribers: ch.subscribers,
      channelAvgViews: ch.avgViews,
      publishedAt,
      daysOld,
      thumbnail:
        v.snippet?.thumbnails?.medium?.url ||
        v.snippet?.thumbnails?.default?.url ||
        "",
      views,
      likes,
      comments,
      viewsPerDay,
      engagementRate,
      outlierScore,
      viewsToSubsRatio,
      tags: (v.snippet?.tags || []).slice(0, 15),
      url: `https://www.youtube.com/watch?v=${v.id}`,
    };
  });
}

function extractTopTags(videos: ResearchVideoItem[], limit = 18): Array<{ tag: string; count: number }> {
  const counts = new Map<string, number>();
  for (const v of videos) {
    for (const raw of v.tags) {
      const t = raw.trim().toLowerCase();
      if (t.length >= 2 && t.length <= 45) {
        counts.set(t, (counts.get(t) || 0) + 1);
      }
    }
  }
  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([tag, count]) => ({ tag, count }));
}

function median(nums: number[]): number {
  if (nums.length === 0) return 0;
  const sorted = [...nums].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? Math.round((sorted[mid - 1] + sorted[mid]) / 2)
    : sorted[mid];
}

export async function runYouTubeKeywordResearch(params: {
  userId: string;
  keyword: string;
  regionCode?: string;
  publishedDays?: number | null;
}): Promise<KeywordResearchResult> {
  const keyword = params.keyword.trim();
  if (!keyword) throw new Error("Keyword is required");

  const regionCode = (params.regionCode || "US").toUpperCase().slice(0, 2);
  const publishedDays =
    params.publishedDays && params.publishedDays > 0 ? params.publishedDays : null;

  const cacheKey = `kw:${keyword.toLowerCase()}:${regionCode}:${publishedDays ?? "all"}`;
  const result = await withResearchCacheAndQuota<KeywordResearchResult>({
    userId: params.userId,
    mode: "keywords",
    cacheKey,
    shouldCache: (val) => val.hasLiveYouTubeData,
    fetcher: () =>
      fetchYouTubeKeywordResearchLive({
        userId: params.userId,
        keyword,
        regionCode,
        publishedDays,
      }),
  });
  await saveUserResearchHistory({
    userId: params.userId,
    mode: "keywords",
    query: keyword,
    summaryLabel: `Opp ${result.scores.opportunityScore}/100 • ${result.scores.verdict}`,
    payload: result,
  });
  return result;
}

async function fetchYouTubeKeywordResearchLive(params: {
  userId: string;
  keyword: string;
  regionCode: string;
  publishedDays: number | null;
}): Promise<KeywordResearchResult> {
  const { keyword, regionCode, publishedDays } = params;

  const [autocompleteSuggestions, accessToken] = await Promise.all([
    fetchYouTubeAutocomplete(keyword),
    getAnyYouTubeTokenForUser(params.userId),
  ]);

  if (!accessToken) {
    const demandEst = Math.min(85, 35 + autocompleteSuggestions.length * 4);
    const compEst = 50;
    const oppEst = Math.round(demandEst * 0.6 + (100 - compEst) * 0.4);
    return {
      keyword,
      regionCode,
      publishedDays,
      hasLiveYouTubeData: false,
      note: "Connect a YouTube channel in Social Accounts to unlock live competitor views, outlier multipliers, and exact competition scores. Showing live YouTube Autocomplete demand signals below.",
      scores: {
        demandScore: demandEst,
        competitionScore: compEst,
        opportunityScore: oppEst,
        verdict: oppEst >= 70 ? "High Opportunity" : "Good Opportunity",
      },
      stats: {
        sampleSize: 0,
        avgViews: 0,
        medianViews: 0,
        avgChannelSubs: 0,
        avgOutlierScore: 0,
      },
      autocompleteSuggestions,
      topTags: autocompleteSuggestions.slice(0, 12).map((t) => ({ tag: t, count: 1 })),
      videos: [],
    };
  }

  let searchUrl =
    `https://www.googleapis.com/youtube/v3/search?part=id&type=video&maxResults=18` +
    `&q=${encodeURIComponent(keyword)}&regionCode=${encodeURIComponent(regionCode)}&order=relevance`;

  if (publishedDays) {
    const afterIso = new Date(Date.now() - publishedDays * 86400 * 1000).toISOString();
    searchUrl += `&publishedAfter=${encodeURIComponent(afterIso)}`;
  }

  const searchData = await ytApiGet<{
    items?: Array<{ id?: { videoId?: string } }>;
  }>(accessToken, searchUrl);

  const videoIds = (searchData.items || [])
    .map((i) => i.id?.videoId)
    .filter((id): id is string => Boolean(id));

  const videos = await hydrateVideosWithChannelStats(accessToken, videoIds);
  const topTags = extractTopTags(videos);

  const viewList = videos.map((v) => v.views);
  const subList = videos.map((v) => v.channelSubscribers);
  const avgViews =
    viewList.length > 0
      ? Math.round(viewList.reduce((a, b) => a + b, 0) / viewList.length)
      : 0;
  const medianViews = median(viewList);
  const avgChannelSubs =
    subList.length > 0
      ? Math.round(subList.reduce((a, b) => a + b, 0) / subList.length)
      : 0;
  const avgOutlierScore =
    videos.length > 0
      ? Number(
          (
            videos.reduce((a, v) => a + v.outlierScore, 0) / videos.length
          ).toFixed(2)
        )
      : 0;

  // VidIQ-style Demand (log scale of median views + autocomplete depth)
  const viewSignal = medianViews > 0 ? Math.min(72, Math.round(Math.log10(medianViews + 10) * 14)) : 15;
  const autoSignal = Math.min(28, autocompleteSuggestions.length * 2.5);
  const demandScore = Math.max(10, Math.min(100, Math.round(viewSignal + autoSignal)));

  // Competition (based on channel subscriber dominance & small-channel breakthrough count)
  const smallChannelWins = videos.filter((v) => v.channelSubscribers < 50000 && v.views >= 5000).length;
  const subSignal =
    avgChannelSubs > 0
      ? Math.min(88, Math.round(Math.log10(avgChannelSubs + 10) * 15))
      : 40;
  const competitionScore = Math.max(
    10,
    Math.min(98, Math.round(subSignal - smallChannelWins * 4))
  );

  // Opportunity = high demand + lower competition + outlier breakthroughs
  const outlierBonus = Math.min(14, Math.round(avgOutlierScore * 3));
  const opportunityScore = Math.max(
    5,
    Math.min(100, Math.round(demandScore * 0.55 + (100 - competitionScore) * 0.45 + outlierBonus))
  );

  const verdict: KeywordResearchResult["scores"]["verdict"] =
    opportunityScore >= 72
      ? "High Opportunity"
      : opportunityScore >= 56
      ? "Good Opportunity"
      : opportunityScore >= 40
      ? "Competitive"
      : "Saturated";

  return {
    keyword,
    regionCode,
    publishedDays,
    hasLiveYouTubeData: true,
    scores: {
      demandScore,
      competitionScore,
      opportunityScore,
      verdict,
    },
    stats: {
      sampleSize: videos.length,
      avgViews,
      medianViews,
      avgChannelSubs,
      avgOutlierScore,
    },
    autocompleteSuggestions,
    topTags,
    videos: videos.sort((a, b) => b.outlierScore - a.outlierScore),
  };
}

export async function runYouTubeOutlierFinder(params: {
  userId: string;
  niche: string;
  publishedDays?: number;
  duration?: "any" | "short" | "medium" | "long";
  minOutlierScore?: number;
  sortBy?: "relevance" | "viewCount" | "date";
  regionCode?: string;
  relevanceLanguage?: string;
  maxChannelSubs?: number | null;
  minViews?: number;
}): Promise<OutlierSearchResult> {
  const niche = params.niche.trim();
  if (!niche) throw new Error("Niche or topic is required");

  const publishedDays = Math.max(1, Math.min(365, Number(params.publishedDays) || 30));
  const duration = params.duration || "any";
  const minOutlierScore = Math.max(0.5, Number(params.minOutlierScore) || 1.5);
  const sortBy = (
    ["relevance", "viewCount", "date"].includes(String(params.sortBy))
      ? String(params.sortBy)
      : "relevance"
  ) as "relevance" | "viewCount" | "date";
  const regionCode =
    params.regionCode && params.regionCode.toUpperCase() !== "ANY"
      ? params.regionCode.toUpperCase().slice(0, 2)
      : "ANY";
  const relevanceLanguage =
    params.relevanceLanguage && params.relevanceLanguage.toLowerCase() !== "any"
      ? params.relevanceLanguage.toLowerCase().slice(0, 2)
      : "any";
  const maxChannelSubs =
    params.maxChannelSubs && Number(params.maxChannelSubs) > 0
      ? Number(params.maxChannelSubs)
      : null;
  const minViews = Math.max(0, Number(params.minViews) || 0);

  const cacheKey = `out:${niche.toLowerCase()}:${publishedDays}:${duration}:${minOutlierScore}:${sortBy}:${regionCode}:${relevanceLanguage}:${maxChannelSubs ?? "any"}:${minViews}`;
  const result = await withResearchCacheAndQuota<OutlierSearchResult>({
    userId: params.userId,
    mode: "outliers",
    cacheKey,
    fetcher: () =>
      fetchYouTubeOutlierFinderLive({
        userId: params.userId,
        niche,
        publishedDays,
        duration,
        minOutlierScore,
        sortBy,
        regionCode,
        relevanceLanguage,
        maxChannelSubs,
        minViews,
      }),
  });
  const topMult = result.outliers[0]?.outlierScore;
  await saveUserResearchHistory({
    userId: params.userId,
    mode: "outliers",
    query: niche,
    summaryLabel: topMult
      ? `${result.exactMatchCount ?? result.outliers.length} Outliers • Top ${topMult.toFixed(1)}×`
      : `${result.outliers.length} Videos`,
    payload: result,
  });
  return result;
}

async function fetchYouTubeOutlierFinderLive(params: {
  userId: string;
  niche: string;
  publishedDays: number;
  duration: "any" | "short" | "medium" | "long";
  minOutlierScore: number;
  sortBy: "relevance" | "viewCount" | "date";
  regionCode: string;
  relevanceLanguage: string;
  maxChannelSubs: number | null;
  minViews: number;
}): Promise<OutlierSearchResult> {
  const {
    niche,
    publishedDays,
    duration,
    minOutlierScore,
    sortBy,
    regionCode,
    relevanceLanguage,
    maxChannelSubs,
    minViews,
  } = params;

  const accessToken = await getAnyYouTubeTokenForUser(params.userId);
  if (!accessToken) {
    throw new Error(
      "Connect a YouTube channel in Social Accounts first so FlowCrisp can scan live YouTube outliers."
    );
  }

  const afterIso = new Date(Date.now() - publishedDays * 86400 * 1000).toISOString();
  let searchUrl =
    `https://www.googleapis.com/youtube/v3/search?part=id&type=video&maxResults=25` +
    `&q=${encodeURIComponent(niche)}&order=${encodeURIComponent(sortBy)}&publishedAfter=${encodeURIComponent(afterIso)}`;

  if (duration !== "any") {
    searchUrl += `&videoDuration=${encodeURIComponent(duration)}`;
  }
  if (regionCode !== "ANY") {
    searchUrl += `&regionCode=${encodeURIComponent(regionCode)}`;
  }
  if (relevanceLanguage !== "any") {
    searchUrl += `&relevanceLanguage=${encodeURIComponent(relevanceLanguage)}`;
  }

  const searchData = await ytApiGet<{
    items?: Array<{ id?: { videoId?: string } }>;
  }>(accessToken, searchUrl);

  const videoIds = (searchData.items || [])
    .map((i) => i.id?.videoId)
    .filter((id): id is string => Boolean(id));

  const videos = await hydrateVideosWithChannelStats(accessToken, videoIds);
  const exactMatches = videos
    .filter((v) => {
      if (v.outlierScore < minOutlierScore) return false;
      if (minViews > 0 && v.views < minViews) return false;
      if (maxChannelSubs !== null && v.channelSubscribers > maxChannelSubs) {
        return false;
      }
      return true;
    })
    .sort((a, b) => b.outlierScore - a.outlierScore);

  const finalOutliers =
    exactMatches.length > 0
      ? exactMatches
      : [...videos].sort((a, b) => b.outlierScore - a.outlierScore).slice(0, 10);

  const filterNotice =
    exactMatches.length === 0 && videos.length > 0
      ? `0 exact matches for your strict filters (${minOutlierScore}×+, ${
          maxChannelSubs ? `<${maxChannelSubs.toLocaleString()} subs` : "any subs"
        }, ${minViews ? `${minViews.toLocaleString()}+ views` : "any views"}). Showing top ${
          finalOutliers.length
        } closest outliers from ${videos.length} scanned videos.`
      : undefined;

  // Extract recurring title hook words from top outliers
  const wordCounts = new Map<string, number>();
  const stopWords = new Set(["the", "and", "for", "with", "that", "this", "your", "from", "into", "about", "what", "when", "have", "they", "will", "just", "make"]);
  for (const v of finalOutliers.slice(0, 12)) {
    const words = v.title
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length >= 3 && !stopWords.has(w));
    for (const w of new Set(words)) {
      wordCounts.set(w, (wordCounts.get(w) || 0) + 1);
    }
  }
  const topPatterns = Array.from(wordCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([w]) => w);

  return {
    niche,
    duration,
    publishedDays,
    minOutlierScore,
    sortBy,
    regionCode,
    relevanceLanguage,
    maxChannelSubs,
    minViews,
    exactMatchCount: exactMatches.length,
    filterNotice,
    totalAnalyzed: videos.length,
    outliers: finalOutliers,
    topPatterns,
  };
}

export async function runYouTubeChannelAudit(params: {
  userId: string;
  query: string;
}): Promise<ChannelAuditResult> {
  const raw = params.query.trim();
  if (!raw) throw new Error("Enter a YouTube @handle, channel URL, or channel name.");

  const cacheKey = `ch:${raw.toLowerCase()}`;
  const result = await withResearchCacheAndQuota<ChannelAuditResult>({
    userId: params.userId,
    mode: "channel",
    cacheKey,
    fetcher: () => fetchYouTubeChannelAuditLive({ userId: params.userId, raw }),
  });
  await saveUserResearchHistory({
    userId: params.userId,
    mode: "channel",
    query: result.channel.handle ? `@${result.channel.handle}` : result.channel.title,
    summaryLabel: `${result.channel.title} • ${result.channel.subscribers.toLocaleString()} subs`,
    payload: result,
  });
  return result;
}

async function fetchYouTubeChannelAuditLive(params: {
  userId: string;
  raw: string;
}): Promise<ChannelAuditResult> {
  const { raw } = params;

  const accessToken = await getAnyYouTubeTokenForUser(params.userId);
  if (!accessToken) {
    throw new Error(
      "Connect a YouTube channel in Social Accounts first so FlowCrisp can audit competitor channels."
    );
  }

  // Extract @handle if URL or handle provided
  const handleMatch = raw.match(/@([a-zA-Z0-9._-]+)/);
  const channelIdMatch = raw.match(/channel\/(UC[a-zA-Z0-9_-]+)/);

  interface YtChannelApiItem {
    id: string;
    snippet?: {
      title?: string;
      customUrl?: string;
      thumbnails?: { default?: { url?: string } };
    };
    statistics?: {
      subscriberCount?: string;
      viewCount?: string;
      videoCount?: string;
    };
    contentDetails?: {
      relatedPlaylists?: { uploads?: string };
    };
  }

  let channelItem: YtChannelApiItem | null = null;

  if (channelIdMatch) {
    const res = await ytApiGet<{ items?: YtChannelApiItem[] }>(
      accessToken,
      `https://www.googleapis.com/youtube/v3/channels?part=snippet,statistics,contentDetails&id=${encodeURIComponent(
        channelIdMatch[1]
      )}`
    );
    channelItem = res.items?.[0] || null;
  } else if (handleMatch) {
    const res = await ytApiGet<{ items?: YtChannelApiItem[] }>(
      accessToken,
      `https://www.googleapis.com/youtube/v3/channels?part=snippet,statistics,contentDetails&forHandle=${encodeURIComponent(
        handleMatch[1]
      )}`
    );
    channelItem = res.items?.[0] || null;
  }

  if (!channelItem) {
    const sRes = await ytApiGet<{
      items?: Array<{ id?: { channelId?: string } }>;
    }>(
      accessToken,
      `https://www.googleapis.com/youtube/v3/search?part=id&type=channel&maxResults=1&q=${encodeURIComponent(
        raw.replace(/^@/, "")
      )}`
    );
    const foundId = sRes.items?.[0]?.id?.channelId;
    if (foundId) {
      const res = await ytApiGet<{ items?: YtChannelApiItem[] }>(
        accessToken,
        `https://www.googleapis.com/youtube/v3/channels?part=snippet,statistics,contentDetails&id=${encodeURIComponent(
          foundId
        )}`
      );
      channelItem = res.items?.[0] || null;
    }
  }

  if (!channelItem) {
    throw new Error(`No YouTube channel found for "${raw}". Try an exact @handle like @MrBeast.`);
  }

  const subscribers = Number(channelItem.statistics?.subscriberCount || 0);
  const totalViews = Number(channelItem.statistics?.viewCount || 0);
  const videoCount = Math.max(1, Number(channelItem.statistics?.videoCount || 1));
  const avgViewsPerVideo = Math.round(totalViews / videoCount);

  const uploadsId = channelItem.contentDetails?.relatedPlaylists?.uploads;
  let videos: ResearchVideoItem[] = [];
  if (uploadsId) {
    const plData = await ytApiGet<{
      items?: Array<{ contentDetails?: { videoId?: string } }>;
    }>(
      accessToken,
      `https://www.googleapis.com/youtube/v3/playlistItems?part=contentDetails&playlistId=${encodeURIComponent(
        uploadsId
      )}&maxResults=15`
    );
    const ids = (plData.items || [])
      .map((i) => i.contentDetails?.videoId)
      .filter((x): x is string => Boolean(x));
    videos = await hydrateVideosWithChannelStats(accessToken, ids);
  }

  const avgEngagementRate =
    videos.length > 0
      ? Number(
          (
            videos.reduce((acc, v) => acc + v.engagementRate, 0) / videos.length
          ).toFixed(2)
        )
      : 0;

  const topOutliers = [...videos]
    .sort((a, b) => b.outlierScore - a.outlierScore)
    .slice(0, 6);

  return {
    query: raw,
    channel: {
      id: channelItem.id,
      title: channelItem.snippet?.title || raw,
      handle: (channelItem.snippet?.customUrl || "").replace(/^@+/, ""),
      thumbnail: channelItem.snippet?.thumbnails?.default?.url || "",
      subscribers,
      totalViews,
      videoCount,
      avgViewsPerVideo,
      avgEngagementRate,
    },
    topTags: extractTopTags(videos),
    videos,
    topOutliers,
  };
}
