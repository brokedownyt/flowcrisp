import { ensureDb, type SocialAccountRow } from "@/lib/db";
import { getValidYouTubeAccessToken } from "@/lib/publishers/youtube";

const FB_GRAPH_BASE = "https://graph.facebook.com/v27.0";
const IG_GRAPH_BASE = "https://graph.instagram.com/v27.0";
const YT_API_BASE = "https://www.googleapis.com/youtube/v3";

export type CommentPlatform = "youtube" | "instagram" | "facebook";
export type CommentSort = "top" | "newest";

export interface SocialPostSummary {
  id: string;
  platform: CommentPlatform;
  title: string;
  caption: string;
  url: string;
  thumbnailUrl: string | null;
  mediaType: string;
  publishedAt: string;
  likeCount: number;
  commentCount: number;
  viewCount: number | null;
  insightsError?: string;
}

export interface SocialCommentReply {
  id: string;
  authorName: string;
  authorHandle: string | null;
  authorAvatarUrl: string | null;
  text: string;
  likeCount: number;
  publishedAt: string;
}

export interface SocialCommentItem {
  id: string;
  platform: CommentPlatform;
  postId: string;
  authorName: string;
  authorHandle: string | null;
  authorAvatarUrl: string | null;
  text: string;
  likeCount: number;
  replyCount: number;
  publishedAt: string;
  replies: SocialCommentReply[];
}

export interface FetchCommentsOptions {
  sort?: CommentSort;
  limit?: number;
  query?: string;
  minLikes?: number;
}

export function extractYouTubeVideoId(input: string): string | null {
  const clean = (input || "").trim();
  if (!clean) return null;
  if (/^[a-zA-Z0-9_-]{11}$/.test(clean)) return clean;

  try {
    const parsed = new URL(clean);
    const host = parsed.hostname.toLowerCase();
    if (host.includes("youtu.be")) {
      const seg = parsed.pathname.split("/").filter(Boolean)[0];
      if (seg && /^[a-zA-Z0-9_-]{11}$/.test(seg)) return seg;
    }
    if (host.includes("youtube.com")) {
      const v = parsed.searchParams.get("v");
      if (v && /^[a-zA-Z0-9_-]{11}$/.test(v)) return v;
      const parts = parsed.pathname.split("/").filter(Boolean);
      if (
        (parts[0] === "shorts" || parts[0] === "embed" || parts[0] === "live") &&
        parts[1] &&
        /^[a-zA-Z0-9_-]{11}$/.test(parts[1])
      ) {
        return parts[1];
      }
    }
  } catch {
    // Ignore URL parse error and fall back to regex
  }

  const m = clean.match(/(?:v=|\/shorts\/|youtu\.be\/|\/embed\/)([a-zA-Z0-9_-]{11})/);
  return m ? m[1] : null;
}

function resolveInstagramGraphBase(account: SocialAccountRow): string {
  try {
    const meta = account.metadata ? JSON.parse(account.metadata) : {};
    if (
      meta?.authProvider === "instagram_login" ||
      meta?.apiHost === "graph.instagram.com"
    ) {
      return IG_GRAPH_BASE;
    }
  } catch {
    // Ignore malformed metadata JSON
  }
  if (/^IG/i.test(account.access_token || "")) {
    return IG_GRAPH_BASE;
  }
  return FB_GRAPH_BASE;
}

export async function getUserSocialAccount(
  userId: string,
  accountId: string
): Promise<SocialAccountRow | null> {
  const db = await ensureDb();
  const res = await db.execute({
    sql: "SELECT * FROM social_accounts WHERE id = ? AND user_id = ? LIMIT 1",
    args: [accountId, userId],
  });
  if (res.rows.length === 0) return null;
  return res.rows[0] as unknown as SocialAccountRow;
}

function applyCommentFiltersAndSort(
  items: SocialCommentItem[],
  opts: FetchCommentsOptions
): SocialCommentItem[] {
  const q = (opts.query || "").trim().toLowerCase();
  const minLikes = Math.max(0, Number(opts.minLikes || 0));

  let filtered = items;
  if (q) {
    filtered = filtered.filter(
      (c) =>
        c.text.toLowerCase().includes(q) ||
        c.authorName.toLowerCase().includes(q) ||
        (c.authorHandle || "").toLowerCase().includes(q)
    );
  }
  if (minLikes > 0) {
    filtered = filtered.filter((c) => c.likeCount >= minLikes);
  }

  const sort: CommentSort = opts.sort === "newest" ? "newest" : "top";
  if (sort === "top") {
    filtered = [...filtered].sort((a, b) => {
      if (b.likeCount !== a.likeCount) return b.likeCount - a.likeCount;
      return new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime();
    });
  } else {
    filtered = [...filtered].sort(
      (a, b) =>
        new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
    );
  }

  return filtered;
}

// ============================================================================
// LIST RECENT POSTS / VIDEOS FOR A CONNECTED ACCOUNT
// ============================================================================
export async function listAccountPosts(
  account: SocialAccountRow,
  limit = 15
): Promise<SocialPostSummary[]> {
  const clampedLimit = Math.min(Math.max(Number(limit) || 15, 1), 30);

  if (account.platform === "youtube") {
    return listYouTubeAccountPosts(account, clampedLimit);
  }
  if (account.platform === "instagram") {
    return listInstagramAccountPosts(account, clampedLimit);
  }
  if (account.platform === "facebook") {
    return listFacebookPagePosts(account, clampedLimit);
  }
  throw new Error(`Comments reader does not support platform: ${account.platform}`);
}

async function listYouTubeAccountPosts(
  account: SocialAccountRow,
  limit: number
): Promise<SocialPostSummary[]> {
  const accessToken = await getValidYouTubeAccessToken(account);
  const headers = { Authorization: `Bearer ${accessToken}` };

  const chanRes = await fetch(
    `${YT_API_BASE}/channels?part=contentDetails&mine=true`,
    { headers }
  );
  const chanData = (await chanRes.json()) as {
    items?: Array<{
      contentDetails?: { relatedPlaylists?: { uploads?: string } };
    }>;
    error?: { message?: string };
  };
  if (!chanRes.ok || chanData.error) {
    throw new Error(
      `YouTube channel lookup failed: ${chanData.error?.message || chanRes.statusText}`
    );
  }

  const uploadsId =
    chanData.items?.[0]?.contentDetails?.relatedPlaylists?.uploads;
  if (!uploadsId) return [];

  const plRes = await fetch(
    `${YT_API_BASE}/playlistItems?part=snippet,contentDetails&playlistId=${encodeURIComponent(
      uploadsId
    )}&maxResults=${limit}`,
    { headers }
  );
  const plData = (await plRes.json()) as {
    items?: Array<{
      contentDetails?: { videoId?: string };
      snippet?: {
        title?: string;
        description?: string;
        publishedAt?: string;
        thumbnails?: {
          medium?: { url?: string };
          high?: { url?: string };
          default?: { url?: string };
        };
      };
    }>;
    error?: { message?: string };
  };
  if (!plRes.ok || plData.error) {
    throw new Error(
      `YouTube playlist fetch failed: ${plData.error?.message || plRes.statusText}`
    );
  }

  const videoIds = (plData.items || [])
    .map((i) => i.contentDetails?.videoId)
    .filter((id): id is string => Boolean(id));
  if (videoIds.length === 0) return [];

  const statsRes = await fetch(
    `${YT_API_BASE}/videos?part=snippet,statistics&id=${encodeURIComponent(
      videoIds.join(",")
    )}`,
    { headers }
  );
  const statsData = (await statsRes.json()) as {
    items?: Array<{
      id: string;
      snippet?: {
        title?: string;
        description?: string;
        publishedAt?: string;
        thumbnails?: {
          high?: { url?: string };
          medium?: { url?: string };
          default?: { url?: string };
        };
      };
      statistics?: {
        viewCount?: string;
        likeCount?: string;
        commentCount?: string;
      };
    }>;
  };

  return (statsData.items || []).map((v) => ({
    id: v.id,
    platform: "youtube" as const,
    title: v.snippet?.title || `Video ${v.id}`,
    caption: v.snippet?.description || "",
    url: `https://www.youtube.com/watch?v=${v.id}`,
    thumbnailUrl:
      v.snippet?.thumbnails?.medium?.url ||
      v.snippet?.thumbnails?.high?.url ||
      v.snippet?.thumbnails?.default?.url ||
      null,
    mediaType: "VIDEO",
    publishedAt: v.snippet?.publishedAt || new Date().toISOString(),
    likeCount: Number(v.statistics?.likeCount || 0),
    commentCount: Number(v.statistics?.commentCount || 0),
    viewCount: Number(v.statistics?.viewCount || 0),
  }));
}

async function fetchInstagramMediaViews(
  graphBase: string,
  mediaId: string,
  accessToken: string,
  mediaType?: string
): Promise<{ views: number | null; error: string | null }> {
  const queries =
    mediaType === "VIDEO" || mediaType === "REELS"
      ? ["metric=views", "metric=views&period=lifetime", "metric=plays"]
      : ["metric=views", "metric=views&period=lifetime"];

  const errs: string[] = [];
  for (const q of queries) {
    try {
      const url = `${graphBase}/${encodeURIComponent(
        mediaId
      )}/insights?${q}&access_token=${encodeURIComponent(accessToken)}`;
      const res = await fetch(url);
      const data = (await res.json()) as {
        data?: Array<{ values?: Array<{ value?: number }> }>;
        error?: { message?: string; code?: number };
      };
      if (!res.ok || data.error) {
        errs.push(`${q}: ${data.error?.message || `HTTP ${res.status}`}`);
        continue;
      }
      const val = data.data?.[0]?.values?.[0]?.value;
      if (typeof val === "number" && Number.isFinite(val)) {
        return { views: val, error: null };
      }
      errs.push(`${q}: empty data`);
    } catch (err) {
      errs.push(`${q}: ${err instanceof Error ? err.message : "network error"}`);
    }
  }
  return { views: null, error: errs.join(" | ") || null };
}

async function listInstagramAccountPosts(
  account: SocialAccountRow,
  limit: number
): Promise<SocialPostSummary[]> {
  const graphBase = resolveInstagramGraphBase(account);
  const fields =
    "id,caption,media_type,media_url,thumbnail_url,permalink,timestamp,like_count,comments_count";
  const url = `${graphBase}/${encodeURIComponent(
    account.external_id
  )}/media?fields=${encodeURIComponent(fields)}&limit=${limit}&access_token=${encodeURIComponent(
    account.access_token
  )}`;

  const res = await fetch(url);
  const data = (await res.json()) as {
    data?: Array<{
      id: string;
      caption?: string;
      media_type?: string;
      media_url?: string;
      thumbnail_url?: string;
      permalink?: string;
      timestamp?: string;
      like_count?: number;
      comments_count?: number;
    }>;
    error?: { message?: string };
  };

  if (!res.ok || data.error) {
    throw new Error(
      `Instagram media fetch failed: ${data.error?.message || res.statusText}`
    );
  }

  const rawItems = data.data || [];
  // Fetch live views in parallel for up to the 15 most recent items (official Graph API, free)
  const viewResults = await Promise.all(
    rawItems.map((m, idx) =>
      idx < 15
        ? fetchInstagramMediaViews(graphBase, String(m.id), account.access_token, m.media_type)
        : Promise.resolve({ views: null, error: null })
    )
  );

  return rawItems.map((m, idx) => {
    const caption = m.caption || "";
    const vr = viewResults[idx] || { views: null, error: null };
    return {
      id: String(m.id),
      platform: "instagram" as const,
      title: caption
        ? caption.slice(0, 90) + (caption.length > 90 ? "…" : "")
        : `Instagram ${m.media_type || "Post"}`,
      caption,
      url: m.permalink || `https://www.instagram.com/${account.username}/`,
      thumbnailUrl: m.thumbnail_url || m.media_url || null,
      mediaType: m.media_type || "IMAGE",
      publishedAt: m.timestamp || new Date().toISOString(),
      likeCount: Number(m.like_count || 0),
      commentCount: Number(m.comments_count || 0),
      viewCount: vr.views,
      ...(vr.views == null && idx === 0 && vr.error ? { insightsError: vr.error } : {}),
    };
  });
}

async function fetchFacebookVideoInsightsViews(
  videoId: string,
  accessToken: string
): Promise<number | null> {
  try {
    const url = `${FB_GRAPH_BASE}/${encodeURIComponent(
      videoId
    )}/video_insights?metric=total_video_views,blue_reels_play_count&access_token=${encodeURIComponent(
      accessToken
    )}`;
    const res = await fetch(url);
    if (!res.ok) return null;
    const data = (await res.json()) as {
      data?: Array<{ name?: string; values?: Array<{ value?: number }> }>;
      error?: { message?: string };
    };
    if (data.error || !Array.isArray(data.data)) return null;
    let best: number | null = null;
    for (const row of data.data) {
      const v = row.values?.[0]?.value;
      if (typeof v === "number" && Number.isFinite(v)) {
        best = best == null ? v : Math.max(best, v);
      }
    }
    return best;
  } catch {
    return null;
  }
}

async function listFacebookPagePosts(
  account: SocialAccountRow,
  limit: number
): Promise<SocialPostSummary[]> {
  const token = encodeURIComponent(account.access_token);
  const pageId = encodeURIComponent(account.external_id);
  const byId = new Map<string, SocialPostSummary>();
  const errors: string[] = [];

  type FbVideoRow = {
    id: string;
    title?: string;
    description?: string;
    created_time?: string;
    permalink_url?: string;
    picture?: string;
    views?: number;
    likes?: { summary?: { total_count?: number } };
    comments?: { summary?: { total_count?: number } };
  };

  // 1. Fetch Facebook Reels + Videos (works with pages_read_engagement / read_insights and returns views)
  const videoEndpoints: Array<{ edge: string; mediaType: string; fields: string }> = [
    {
      edge: "video_reels",
      mediaType: "REEL",
      fields:
        "id,description,created_time,permalink_url,picture,views,likes.summary(true).limit(0),comments.summary(true).limit(0)",
    },
    {
      edge: "videos",
      mediaType: "VIDEO",
      fields:
        "id,title,description,created_time,permalink_url,picture,views,likes.summary(true).limit(0),comments.summary(true).limit(0)",
    },
  ];

  await Promise.all(
    videoEndpoints.map(async ({ edge, mediaType, fields }) => {
      try {
        const url = `${FB_GRAPH_BASE}/${pageId}/${edge}?fields=${encodeURIComponent(
          fields
        )}&limit=${limit}&access_token=${token}`;
        const res = await fetch(url);
        const data = (await res.json()) as {
          data?: FbVideoRow[];
          error?: { message?: string };
        };
        if (!res.ok || data.error) {
          errors.push(`${edge}: ${data.error?.message || res.statusText}`);
          return;
        }
        for (const v of data.data || []) {
          const id = String(v.id);
          const text = (v.description || v.title || `Facebook ${mediaType}`).trim();
          const rawUrl = v.permalink_url || `https://www.facebook.com/${id}`;
          const fullUrl = rawUrl.startsWith("http")
            ? rawUrl
            : `https://www.facebook.com${rawUrl.startsWith("/") ? "" : "/"}${rawUrl}`;
          const existing = byId.get(id);
          const vCount =
            typeof v.views === "number" && Number.isFinite(v.views)
              ? v.views
              : existing?.viewCount ?? null;
          byId.set(id, {
            id,
            platform: "facebook",
            title: text.slice(0, 90) + (text.length > 90 ? "…" : ""),
            caption: text,
            url: fullUrl,
            thumbnailUrl: v.picture || existing?.thumbnailUrl || null,
            mediaType: existing?.mediaType === "REEL" ? "REEL" : mediaType,
            publishedAt: v.created_time || existing?.publishedAt || new Date().toISOString(),
            likeCount: Math.max(
              Number(v.likes?.summary?.total_count || 0),
              existing?.likeCount || 0
            ),
            commentCount: Math.max(
              Number(v.comments?.summary?.total_count || 0),
              existing?.commentCount || 0
            ),
            viewCount: vCount,
          });
        }
      } catch (err) {
        errors.push(`${edge}: ${err instanceof Error ? err.message : "network error"}`);
      }
    })
  );

  // Fill missing video views via /video_insights for up to the 12 most recent items
  const sortedVideos = Array.from(byId.values())
    .sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime())
    .slice(0, limit);

  await Promise.all(
    sortedVideos.map(async (item, idx) => {
      if (item.viewCount == null && idx < 12) {
        const insViews = await fetchFacebookVideoInsightsViews(item.id, account.access_token);
        if (insViews != null) {
          item.viewCount = insViews;
        }
      }
    })
  );

  if (sortedVideos.length > 0) {
    return sortedVideos;
  }

  // 2. Fallback to /posts (for non-video pages when pages_read_user_content is granted)
  const fields =
    "id,message,story,created_time,permalink_url,full_picture,comments.summary(true).limit(0),reactions.summary(true).limit(0)";
  const url = `${FB_GRAPH_BASE}/${pageId}/posts?fields=${encodeURIComponent(
    fields
  )}&limit=${limit}&access_token=${token}`;

  const res = await fetch(url);
  const data = (await res.json()) as {
    data?: Array<{
      id: string;
      message?: string;
      story?: string;
      created_time?: string;
      permalink_url?: string;
      full_picture?: string;
      comments?: { summary?: { total_count?: number } };
      reactions?: { summary?: { total_count?: number } };
    }>;
    error?: { message?: string };
  };

  if (!res.ok || data.error) {
    const detail = data.error?.message || res.statusText;
    throw new Error(
      `Facebook posts fetch failed: ${detail}${errors.length ? ` (${errors[0]})` : ""}`
    );
  }

  return (data.data || []).map((p) => {
    const text = p.message || p.story || "Facebook Page Post";
    return {
      id: String(p.id),
      platform: "facebook" as const,
      title: text.slice(0, 90) + (text.length > 90 ? "…" : ""),
      caption: text,
      url: p.permalink_url || `https://www.facebook.com/${p.id}`,
      thumbnailUrl: p.full_picture || null,
      mediaType: p.full_picture ? "PHOTO" : "POST",
      publishedAt: p.created_time || new Date().toISOString(),
      likeCount: Number(p.reactions?.summary?.total_count || 0),
      commentCount: Number(p.comments?.summary?.total_count || 0),
      viewCount: null,
    };
  });
}

export interface SocialAccountMetricsResult {
  accountId: string;
  platform: "instagram" | "facebook";
  username: string;
  posts: SocialPostSummary[];
  configId?: string | null;
  grantedScopes?: string[];
  error?: string;
}

export async function listUserSocialMetrics(
  userId: string,
  limitPerAccount = 15
): Promise<{ updated: string; accounts: SocialAccountMetricsResult[] }> {
  const db = await ensureDb();
  const res = await db.execute({
    sql: "SELECT * FROM social_accounts WHERE user_id = ? AND platform IN ('instagram', 'facebook') ORDER BY created_at DESC",
    args: [userId],
  });
  const rows = res.rows as unknown as SocialAccountRow[];
  const clamped = Math.min(Math.max(Number(limitPerAccount) || 15, 1), 30);

  const settled = await Promise.all(
    rows.map(async (acc): Promise<SocialAccountMetricsResult> => {
      let meta: { configId?: string; grantedScopes?: string[] } = {};
      try {
        meta = acc.metadata ? JSON.parse(acc.metadata) : {};
      } catch {
        // ignore
      }
      try {
        const posts = await listAccountPosts(acc, clamped);
        return {
          accountId: acc.id,
          platform: acc.platform as "instagram" | "facebook",
          username: acc.username || acc.fullname || "",
          posts,
          ...(meta.configId ? { configId: meta.configId } : {}),
          ...(Array.isArray(meta.grantedScopes) ? { grantedScopes: meta.grantedScopes } : {}),
        };
      } catch (err) {
        return {
          accountId: acc.id,
          platform: acc.platform as "instagram" | "facebook",
          username: acc.username || acc.fullname || "",
          posts: [],
          ...(meta.configId ? { configId: meta.configId } : {}),
          ...(Array.isArray(meta.grantedScopes) ? { grantedScopes: meta.grantedScopes } : {}),
          error: err instanceof Error ? err.message : "Failed to fetch posts",
        };
      }
    })
  );

  return {
    updated: new Date().toISOString(),
    accounts: settled,
  };
}

// ============================================================================
// FETCH COMMENTS FOR A SPECIFIC POST / VIDEO
// ============================================================================
export async function getYouTubeVideoComments(
  videoIdOrUrl: string,
  opts: FetchCommentsOptions & { account?: SocialAccountRow | null } = {}
): Promise<{ videoId: string; comments: SocialCommentItem[] }> {
  const videoId = extractYouTubeVideoId(videoIdOrUrl);
  if (!videoId) {
    throw new Error(
      "Invalid YouTube video URL or ID. Paste a valid YouTube link (watch, shorts, or youtu.be) or 11-character video ID."
    );
  }

  const limit = Math.min(Math.max(Number(opts.limit) || 50, 1), 100);
  const order = opts.sort === "newest" ? "time" : "relevance";

  const params = new URLSearchParams({
    part: "snippet,replies",
    videoId,
    order,
    textFormat: "plainText",
    maxResults: String(limit),
  });

  const headers: Record<string, string> = {};
  if (opts.account && opts.account.platform === "youtube") {
    const token = await getValidYouTubeAccessToken(opts.account);
    headers.Authorization = `Bearer ${token}`;
  } else {
    const ytApiKey = process.env.YOUTUBE_API_KEY?.trim() || "";
    if (!ytApiKey) {
      throw new Error(
        "Connect a YouTube channel in Social Accounts to read YouTube comments."
      );
    }
    params.set("key", ytApiKey);
  }

  const res = await fetch(`${YT_API_BASE}/commentThreads?${params.toString()}`, {
    headers,
  });
  const data = (await res.json()) as {
    items?: Array<{
      id: string;
      snippet?: {
        totalReplyCount?: number;
        topLevelComment?: {
          id?: string;
          snippet?: {
            authorDisplayName?: string;
            authorProfileImageUrl?: string;
            textDisplay?: string;
            textOriginal?: string;
            likeCount?: number;
            publishedAt?: string;
          };
        };
      };
      replies?: {
        comments?: Array<{
          id: string;
          snippet?: {
            authorDisplayName?: string;
            authorProfileImageUrl?: string;
            textDisplay?: string;
            textOriginal?: string;
            likeCount?: number;
            publishedAt?: string;
          };
        }>;
      };
    }>;
    error?: { message?: string; errors?: Array<{ reason?: string }> };
  };

  if (!res.ok || data.error) {
    const reason = data.error?.errors?.[0]?.reason;
    if (reason === "commentsDisabled") {
      return { videoId, comments: [] };
    }
    throw new Error(
      `YouTube comments fetch failed: ${data.error?.message || res.statusText}`
    );
  }

  const normalized: SocialCommentItem[] = (data.items || []).map((thread) => {
    const top = thread.snippet?.topLevelComment;
    const sn = top?.snippet;
    const rawName = sn?.authorDisplayName || "YouTube Viewer";
    const handle = rawName.startsWith("@") ? rawName : `@${rawName.replace(/\s+/g, "")}`;

    const replies: SocialCommentReply[] = (thread.replies?.comments || []).map(
      (r) => {
        const rName = r.snippet?.authorDisplayName || "YouTube Viewer";
        return {
          id: String(r.id),
          authorName: rName,
          authorHandle: rName.startsWith("@") ? rName : null,
          authorAvatarUrl: r.snippet?.authorProfileImageUrl || null,
          text: r.snippet?.textOriginal || r.snippet?.textDisplay || "",
          likeCount: Number(r.snippet?.likeCount || 0),
          publishedAt: r.snippet?.publishedAt || new Date().toISOString(),
        };
      }
    );

    return {
      id: String(top?.id || thread.id),
      platform: "youtube" as const,
      postId: videoId,
      authorName: rawName.replace(/^@/, ""),
      authorHandle: handle,
      authorAvatarUrl: sn?.authorProfileImageUrl || null,
      text: sn?.textOriginal || sn?.textDisplay || "",
      likeCount: Number(sn?.likeCount || 0),
      replyCount: Number(thread.snippet?.totalReplyCount || replies.length),
      publishedAt: sn?.publishedAt || new Date().toISOString(),
      replies,
    };
  });

  return {
    videoId,
    comments: applyCommentFiltersAndSort(normalized, opts),
  };
}

export async function getInstagramMediaComments(
  account: SocialAccountRow,
  mediaId: string,
  opts: FetchCommentsOptions = {}
): Promise<SocialCommentItem[]> {
  const graphBase = resolveInstagramGraphBase(account);
  const limit = Math.min(Math.max(Number(opts.limit) || 50, 1), 100);
  const fields =
    "id,text,username,timestamp,like_count,replies{id,text,username,timestamp,like_count}";
  const url = `${graphBase}/${encodeURIComponent(
    mediaId
  )}/comments?fields=${encodeURIComponent(fields)}&limit=${limit}&access_token=${encodeURIComponent(
    account.access_token
  )}`;

  const res = await fetch(url);
  const data = (await res.json()) as {
    data?: Array<{
      id: string;
      text?: string;
      username?: string;
      timestamp?: string;
      like_count?: number;
      replies?: {
        data?: Array<{
          id: string;
          text?: string;
          username?: string;
          timestamp?: string;
          like_count?: number;
        }>;
      };
    }>;
    error?: { message?: string; code?: number };
  };

  if (!res.ok || data.error) {
    const msg = data.error?.message || res.statusText;
    if (/permission|instagram_manage_comments|capability/i.test(msg)) {
      throw new Error(
        `Instagram comment reading requires the instagram_manage_comments permission. Please enable it in Meta Unified Login config and reconnect your Instagram account. (${msg})`
      );
    }
    throw new Error(`Instagram comments fetch failed: ${msg}`);
  }

  const normalized: SocialCommentItem[] = (data.data || []).map((c) => {
    const username = c.username || "instagram_user";
    const replies: SocialCommentReply[] = (c.replies?.data || []).map((r) => ({
      id: String(r.id),
      authorName: r.username || "instagram_user",
      authorHandle: r.username ? `@${r.username}` : null,
      authorAvatarUrl: null,
      text: r.text || "",
      likeCount: Number(r.like_count || 0),
      publishedAt: r.timestamp || new Date().toISOString(),
    }));

    return {
      id: String(c.id),
      platform: "instagram" as const,
      postId: mediaId,
      authorName: username,
      authorHandle: `@${username}`,
      authorAvatarUrl: null,
      text: c.text || "",
      likeCount: Number(c.like_count || 0),
      replyCount: replies.length,
      publishedAt: c.timestamp || new Date().toISOString(),
      replies,
    };
  });

  return applyCommentFiltersAndSort(normalized, opts);
}

export async function getFacebookPostComments(
  account: SocialAccountRow,
  postId: string,
  opts: FetchCommentsOptions = {}
): Promise<SocialCommentItem[]> {
  const limit = Math.min(Math.max(Number(opts.limit) || 50, 1), 100);
  const order = "reverse_chronological";
  const fields =
    "id,from{id,name,picture{url}},message,created_time,like_count,comment_count,comments.limit(5){id,from{id,name},message,created_time,like_count}";

  const url = `${FB_GRAPH_BASE}/${encodeURIComponent(
    postId
  )}/comments?fields=${encodeURIComponent(fields)}&order=${order}&limit=${limit}&access_token=${encodeURIComponent(
    account.access_token
  )}`;

  const res = await fetch(url);
  const data = (await res.json()) as {
    data?: Array<{
      id: string;
      from?: { id?: string; name?: string; picture?: { data?: { url?: string } } };
      message?: string;
      created_time?: string;
      like_count?: number;
      comment_count?: number;
      comments?: {
        data?: Array<{
          id: string;
          from?: { id?: string; name?: string };
          message?: string;
          created_time?: string;
          like_count?: number;
        }>;
      };
    }>;
    error?: { message?: string; code?: number };
  };

  if (!res.ok || data.error) {
    const msg = data.error?.message || res.statusText;
    if (/permission|pages_read_user_content|pages_read_engagement/i.test(msg)) {
      throw new Error(
        `Facebook comment reading requires pages_read_user_content. Please reconnect your Facebook Page from Accounts to grant this permission. (${msg})`
      );
    }
    throw new Error(`Facebook comments fetch failed: ${msg}`);
  }

  const normalized: SocialCommentItem[] = (data.data || []).map((c) => {
    const name = c.from?.name || "Facebook User";
    const replies: SocialCommentReply[] = (c.comments?.data || []).map((r) => ({
      id: String(r.id),
      authorName: r.from?.name || "Facebook User",
      authorHandle: null,
      authorAvatarUrl: null,
      text: r.message || "",
      likeCount: Number(r.like_count || 0),
      publishedAt: r.created_time || new Date().toISOString(),
    }));

    return {
      id: String(c.id),
      platform: "facebook" as const,
      postId,
      authorName: name,
      authorHandle: null,
      authorAvatarUrl: c.from?.picture?.data?.url || null,
      text: c.message || "",
      likeCount: Number(c.like_count || 0),
      replyCount: Number(c.comment_count || replies.length),
      publishedAt: c.created_time || new Date().toISOString(),
      replies,
    };
  });

  return applyCommentFiltersAndSort(normalized, opts);
}

export async function getPostCommentsForAccount(
  account: SocialAccountRow,
  postId: string,
  opts: FetchCommentsOptions = {}
): Promise<SocialCommentItem[]> {
  if (account.platform === "youtube") {
    const { comments } = await getYouTubeVideoComments(postId, {
      ...opts,
      account,
    });
    return comments;
  }
  if (account.platform === "instagram") {
    return getInstagramMediaComments(account, postId, opts);
  }
  if (account.platform === "facebook") {
    return getFacebookPostComments(account, postId, opts);
  }
  throw new Error(`Comments reader does not support platform: ${account.platform}`);
}

// ============================================================================
// REPLY TO A COMMENT (INSTAGRAM, FACEBOOK, YOUTUBE)
// ============================================================================
export async function replyToComment(
  account: SocialAccountRow,
  commentId: string,
  text: string
): Promise<{ id: string; platform: CommentPlatform; text: string }> {
  const cleanText = (text || "").trim();
  if (!cleanText) throw new Error("Reply text is required.");
  if (!commentId) throw new Error("commentId is required.");

  if (account.platform === "instagram") {
    const graphBase = resolveInstagramGraphBase(account);
    const params = new URLSearchParams({
      message: cleanText,
      access_token: account.access_token,
    });
    const res = await fetch(
      `${graphBase}/${encodeURIComponent(commentId)}/replies`,
      { method: "POST", body: params }
    );
    const data = (await res.json()) as { id?: string; error?: { message?: string } };
    if (!res.ok || data.error || !data.id) {
      throw new Error(
        `Instagram reply failed: ${data.error?.message || res.statusText}`
      );
    }
    return { id: String(data.id), platform: "instagram", text: cleanText };
  }

  if (account.platform === "facebook") {
    const params = new URLSearchParams({
      message: cleanText,
      access_token: account.access_token,
    });
    const res = await fetch(
      `${FB_GRAPH_BASE}/${encodeURIComponent(commentId)}/comments`,
      { method: "POST", body: params }
    );
    const data = (await res.json()) as { id?: string; error?: { message?: string } };
    if (!res.ok || data.error || !data.id) {
      throw new Error(
        `Facebook reply failed: ${data.error?.message || res.statusText}`
      );
    }
    return { id: String(data.id), platform: "facebook", text: cleanText };
  }

  if (account.platform === "youtube") {
    const accessToken = await getValidYouTubeAccessToken(account);
    const res = await fetch(`${YT_API_BASE}/comments?part=snippet`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        snippet: {
          parentId: commentId,
          textOriginal: cleanText,
        },
      }),
    });
    const data = (await res.json()) as { id?: string; error?: { message?: string } };
    if (!res.ok || data.error || !data.id) {
      throw new Error(
        `YouTube reply failed: ${data.error?.message || res.statusText}`
      );
    }
    return { id: String(data.id), platform: "youtube", text: cleanText };
  }

  throw new Error(`Comment reply does not support platform: ${account.platform}`);
}

// ============================================================================
// INSTAGRAM DM INBOX (CONVERSATIONS + REPLY)
// ============================================================================
export interface InstagramDmMessage {
  id: string;
  text: string;
  fromId: string;
  fromUsername: string;
  isFromSelf: boolean;
  createdAt: string;
}

export interface InstagramDmConversation {
  id: string;
  updatedAt: string;
  participantId: string;
  participantUsername: string;
  messages: InstagramDmMessage[];
}

export async function listInstagramConversations(
  account: SocialAccountRow,
  limit = 15
): Promise<InstagramDmConversation[]> {
  if (account.platform !== "instagram") {
    throw new Error("Instagram DM Inbox only supports Instagram accounts.");
  }
  const graphBase = resolveInstagramGraphBase(account);
  const clamped = Math.min(Math.max(Number(limit) || 15, 1), 30);
  const fields =
    "id,updated_time,participants{id,username,name},messages.limit(15){id,message,from{id,username,name},created_time}";
  const url = `${graphBase}/${encodeURIComponent(
    account.external_id
  )}/conversations?platform=instagram&fields=${encodeURIComponent(
    fields
  )}&limit=${clamped}&access_token=${encodeURIComponent(account.access_token)}`;

  const res = await fetch(url);
  const data = (await res.json()) as {
    data?: Array<{
      id: string;
      updated_time?: string;
      participants?: {
        data?: Array<{ id?: string; username?: string; name?: string }>;
      };
      messages?: {
        data?: Array<{
          id: string;
          message?: string;
          from?: { id?: string; username?: string; name?: string };
          created_time?: string;
        }>;
      };
    }>;
    error?: { message?: string };
  };

  if (!res.ok || data.error) {
    throw new Error(
      `Instagram DMs fetch failed: ${data.error?.message || res.statusText}`
    );
  }

  const selfId = String(account.external_id || "");
  const selfUser = (account.username || "").toLowerCase();

  return (data.data || []).map((conv) => {
    const participants = conv.participants?.data || [];
    const other =
      participants.find(
        (p) =>
          String(p.id || "") !== selfId &&
          (p.username || "").toLowerCase() !== selfUser
      ) || participants[0];

    const msgs: InstagramDmMessage[] = (conv.messages?.data || [])
      .map((m) => {
        const fid = String(m.from?.id || "");
        const funame = m.from?.username || m.from?.name || "instagram_user";
        const isSelf =
          fid === selfId || funame.toLowerCase() === selfUser;
        return {
          id: String(m.id),
          text: m.message || "",
          fromId: fid,
          fromUsername: funame,
          isFromSelf: isSelf,
          createdAt: m.created_time || new Date().toISOString(),
        };
      })
      .reverse();

    return {
      id: String(conv.id),
      updatedAt: conv.updated_time || new Date().toISOString(),
      participantId: String(other?.id || ""),
      participantUsername: other?.username || other?.name || "Instagram User",
      messages: msgs,
    };
  });
}

export async function sendInstagramDirectMessage(
  account: SocialAccountRow,
  recipientId: string,
  text: string
): Promise<{ messageId: string; recipientId: string; text: string }> {
  if (account.platform !== "instagram") {
    throw new Error("Instagram DM reply only supports Instagram accounts.");
  }
  const cleanText = (text || "").trim();
  if (!recipientId || !cleanText) {
    throw new Error("recipientId and message text are required.");
  }
  const graphBase = resolveInstagramGraphBase(account);
  const res = await fetch(
    `${graphBase}/${encodeURIComponent(
      account.external_id
    )}/messages?access_token=${encodeURIComponent(account.access_token)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        recipient: { id: recipientId },
        message: { text: cleanText },
      }),
    }
  );
  const data = (await res.json()) as {
    message_id?: string;
    id?: string;
    error?: { message?: string };
  };
  if (!res.ok || data.error) {
    throw new Error(
      `Instagram DM send failed: ${data.error?.message || res.statusText}`
    );
  }
  return {
    messageId: String(data.message_id || data.id || ""),
    recipientId,
    text: cleanText,
  };
}

