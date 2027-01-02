import { NextResponse } from "next/server";
import { ensureDb, type SocialAccountRow } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";
import { getValidYouTubeAccessToken } from "@/lib/publishers/youtube";
import { listUserSocialMetrics, type SocialPostSummary } from "@/lib/comments";
import { saveLastUpload } from "@/lib/growth";

export const dynamic = "force-dynamic";

interface VideoMetric {
  id: string;
  title: string;
  publishedAt: string;
  thumbnail: string;
  views: number;
  likes: number;
  comments: number;
  engagementRate: number;
  tags: string[];
  url: string;
  /** True for vertical or square videos; null when YouTube did not report the shape. */
  isShort: boolean | null;
}

interface YouTubeAnalytics28d {
  views28d: number;
  watchHours28d: number;
  avgViewDurationSec: number;
  subscribersGained28d: number;
  estimatedRevenue28d: number | null;
}

interface YouTubeChannelAnalytics {
  accountId: string;
  channelId: string;
  title: string;
  handle: string;
  avatarUrl: string | null;
  subscribers: number;
  totalViews: number;
  videoCount: number;
  avgEngagementRate: number;
  analytics28d: YouTubeAnalytics28d | null;
  videos: VideoMetric[];
  error?: string;
}

interface SocialAccountAnalytics {
  accountId: string;
  platform: "instagram" | "facebook";
  username: string;
  totalViews: number | null;
  totalLikes: number;
  totalComments: number;
  avgEngagementRate: number;
  posts: SocialPostSummary[];
  error?: string;
}

async function fetchYouTubeChannelAnalytics(
  account: SocialAccountRow
): Promise<YouTubeChannelAnalytics> {
  const base: YouTubeChannelAnalytics = {
    accountId: account.id,
    channelId: account.external_id,
    title: account.fullname,
    handle: account.username.replace(/^@+/, ""),
    avatarUrl: account.avatar_url,
    subscribers: 0,
    totalViews: 0,
    videoCount: 0,
    avgEngagementRate: 0,
    analytics28d: null,
    videos: [],
  };

  try {
    const accessToken = await getValidYouTubeAccessToken(account);
    const chRes = await fetch(
      "https://www.googleapis.com/youtube/v3/channels?part=snippet,statistics,contentDetails&mine=true",
      {
        headers: { Authorization: `Bearer ${accessToken}` },
        cache: "no-store",
      }
    );
    const chData = (await chRes.json()) as {
      items?: Array<{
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
      }>;
      error?: { message?: string };
    };

    if (!chRes.ok || !chData.items?.[0]) {
      return {
        ...base,
        error: chData.error?.message || "Could not load YouTube channel stats.",
      };
    }

    const ch = chData.items[0];
    base.channelId = ch.id || base.channelId;
    base.title = ch.snippet?.title || base.title;
    base.handle = (ch.snippet?.customUrl || base.handle).replace(/^@+/, "");
    base.avatarUrl = ch.snippet?.thumbnails?.default?.url || base.avatarUrl;
    base.subscribers = Number(ch.statistics?.subscriberCount || 0);
    base.totalViews = Number(ch.statistics?.viewCount || 0);
    base.videoCount = Number(ch.statistics?.videoCount || 0);

    const uploadsId = ch.contentDetails?.relatedPlaylists?.uploads;
    if (!uploadsId) return base;

    const plRes = await fetch(
      `https://www.googleapis.com/youtube/v3/playlistItems?part=contentDetails&playlistId=${encodeURIComponent(uploadsId)}&maxResults=15`,
      {
        headers: { Authorization: `Bearer ${accessToken}` },
        cache: "no-store",
      }
    );
    const plData = (await plRes.json()) as {
      items?: Array<{ contentDetails?: { videoId?: string } }>;
    };

    const videoIds = (plData.items || [])
      .map((i) => i.contentDetails?.videoId)
      .filter((id): id is string => Boolean(id));

    if (videoIds.length === 0) return base;

    const vidRes = await fetch(
      `https://www.googleapis.com/youtube/v3/videos?part=snippet,statistics,player,status&maxWidth=720&maxHeight=720&id=${encodeURIComponent(videoIds.join(","))}`,
      {
        headers: { Authorization: `Bearer ${accessToken}` },
        cache: "no-store",
      }
    );
    const vidData = (await vidRes.json()) as {
      items?: Array<{
        id: string;
        snippet?: {
          title?: string;
          publishedAt?: string;
          tags?: string[];
          thumbnails?: {
            medium?: { url?: string };
            default?: { url?: string };
          };
        };
        statistics?: {
          viewCount?: string;
          likeCount?: string;
          commentCount?: string;
        };
        player?: { embedWidth?: string | number; embedHeight?: string | number };
        status?: { privacyStatus?: string };
      }>;
    };

    const videos: VideoMetric[] = (vidData.items || []).map((v) => {
      const views = Number(v.statistics?.viewCount || 0);
      const likes = Number(v.statistics?.likeCount || 0);
      const comments = Number(v.statistics?.commentCount || 0);
      const engagementRate =
        views > 0 ? Number((((likes + comments) / views) * 100).toFixed(2)) : 0;
      const width = Number(v.player?.embedWidth || 0);
      const height = Number(v.player?.embedHeight || 0);
      return {
        id: v.id,
        title: v.snippet?.title || "Untitled",
        publishedAt: v.snippet?.publishedAt || "",
        thumbnail:
          v.snippet?.thumbnails?.medium?.url ||
          v.snippet?.thumbnails?.default?.url ||
          "",
        views,
        likes,
        comments,
        engagementRate,
        tags: v.snippet?.tags || [],
        url: `https://www.youtube.com/watch?v=${v.id}`,
        isShort: width > 0 && height > 0 ? width <= height : null,
      };
    });

    base.videos = videos;
    await saveLastUpload(
      account.id,
      (vidData.items || [])
        .filter((v) => v.status?.privacyStatus === "public")
        .map((v) => v.snippet?.publishedAt)
    );
    if (videos.length > 0) {
      const sumEng = videos.reduce((acc, v) => acc + v.engagementRate, 0);
      base.avgEngagementRate = Number((sumEng / videos.length).toFixed(2));
    }

    // Best-effort 28-day YouTube Analytics (requires yt-analytics.readonly scope)
    try {
      const end = new Date();
      const start = new Date(end.getTime() - 28 * 86400000);
      const fmtDay = (d: Date) => d.toISOString().slice(0, 10);
      const yaRes = await fetch(
        `https://youtubeanalytics.googleapis.com/v2/reports?ids=channel==MINE&startDate=${fmtDay(
          start
        )}&endDate=${fmtDay(
          end
        )}&metrics=views,estimatedMinutesWatched,averageViewDuration,subscribersGained`,
        {
          headers: { Authorization: `Bearer ${accessToken}` },
          cache: "no-store",
        }
      );
      if (yaRes.ok) {
        const yaData = (await yaRes.json()) as { rows?: Array<Array<number>> };
        const row = yaData.rows?.[0];
        if (row) {
          let estimatedRevenue28d: number | null = null;
          try {
            const revRes = await fetch(
              `https://youtubeanalytics.googleapis.com/v2/reports?ids=channel==MINE&startDate=${fmtDay(
                start
              )}&endDate=${fmtDay(end)}&metrics=estimatedRevenue`,
              {
                headers: { Authorization: `Bearer ${accessToken}` },
                cache: "no-store",
              }
            );
            if (revRes.ok) {
              const revData = (await revRes.json()) as {
                rows?: Array<Array<number>>;
              };
              const rv = revData.rows?.[0]?.[0];
              if (typeof rv === "number" && Number.isFinite(rv)) {
                estimatedRevenue28d = Number(rv.toFixed(2));
              }
            }
          } catch {
            // Revenue metric is optional (monetized channels only)
          }
          base.analytics28d = {
            views28d: Number(row[0] || 0),
            watchHours28d: Number((Number(row[1] || 0) / 60).toFixed(1)),
            avgViewDurationSec: Math.round(Number(row[2] || 0)),
            subscribersGained28d: Number(row[3] || 0),
            estimatedRevenue28d,
          };
        }
      }
    } catch {
      // Non-fatal: channel may not have reconnected with yt-analytics.readonly yet
    }

    return base;
  } catch (err) {
    return {
      ...base,
      error: err instanceof Error ? err.message : "Failed to fetch analytics",
    };
  }
}

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = await ensureDb();
  const [ytRes, postsRes, socialRaw] = await Promise.all([
    db.execute({
      sql: "SELECT * FROM social_accounts WHERE user_id = ? AND platform = 'youtube' ORDER BY created_at DESC",
      args: [user.id],
    }),
    db.execute({
      sql: "SELECT platform, status, COUNT(*) as c FROM posts WHERE user_id = ? GROUP BY platform, status",
      args: [user.id],
    }),
    listUserSocialMetrics(user.id, 15).catch(() => ({
      updated: new Date().toISOString(),
      accounts: [],
    })),
  ]);

  const ytAccounts = ytRes.rows as unknown as SocialAccountRow[];
  const youtubeChannels = await Promise.all(
    ytAccounts.map((acc) => fetchYouTubeChannelAnalytics(acc))
  );

  const socialAccounts: SocialAccountAnalytics[] = socialRaw.accounts.map(
    (acc) => {
      const hasAnyViews = acc.posts.some((p) => p.viewCount != null);
      const totalViews = hasAnyViews
        ? acc.posts.reduce((sum, p) => sum + (p.viewCount || 0), 0)
        : null;
      const totalLikes = acc.posts.reduce((sum, p) => sum + (p.likeCount || 0), 0);
      const totalComments = acc.posts.reduce(
        (sum, p) => sum + (p.commentCount || 0),
        0
      );
      const avgEngagementRate =
        totalViews && totalViews > 0
          ? Number((((totalLikes + totalComments) / totalViews) * 100).toFixed(2))
          : 0;
      return {
        accountId: acc.accountId,
        platform: acc.platform,
        username: acc.username,
        totalViews,
        totalLikes,
        totalComments,
        avgEngagementRate,
        posts: acc.posts,
        error: acc.error,
      };
    }
  );

  await Promise.all(
    socialRaw.accounts.map((acc) =>
      saveLastUpload(acc.accountId, acc.posts.map((p) => p.publishedAt))
    )
  );

  const byPlatform: Record<
    string,
    { published: number; scheduled: number; failed: number }
  > = {
    youtube: { published: 0, scheduled: 0, failed: 0 },
    instagram: { published: 0, scheduled: 0, failed: 0 },
    facebook: { published: 0, scheduled: 0, failed: 0 },
  };

  for (const row of postsRes.rows) {
    const plat = String(row.platform);
    const st = String(row.status);
    const count = Number(row.c || 0);
    if (!byPlatform[plat]) {
      byPlatform[plat] = { published: 0, scheduled: 0, failed: 0 };
    }
    if (st === "published") byPlatform[plat].published += count;
    else if (st === "scheduled" || st === "publishing")
      byPlatform[plat].scheduled += count;
    else if (st === "failed") byPlatform[plat].failed += count;
  }

  return NextResponse.json({
    youtubeChannels,
    socialAccounts,
    publishingSummary: byPlatform,
  });
}
