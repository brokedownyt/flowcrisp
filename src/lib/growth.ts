import { ensureDb, type SocialAccountRow } from "@/lib/db";
import { listAccountPosts, resolveInstagramGraphBase } from "@/lib/comments";
import { getValidYouTubeAccessToken } from "@/lib/publishers/youtube";

const HOUR_MS = 3_600_000;
const ACCOUNTS_PER_RUN = 3;

const FB_GRAPH_BASE = "https://graph.facebook.com/v27.0";
const YT_API_BASE = "https://www.googleapis.com/youtube/v3";

interface Snapshot {
  followers: number | null;
  totalViews: number | null;
  /** Newest public post; undefined when it could not be read. */
  lastUploadAt?: string | null;
}

const toCount = (v: unknown): number | null => {
  const n = v == null ? NaN : Number(v);
  return Number.isFinite(n) ? n : null;
};

async function getJson(url: string, headers?: Record<string, string>) {
  const res = await fetch(url, {
    headers,
    cache: "no-store",
    signal: AbortSignal.timeout(20_000),
  });
  const data = (await res.json()) as Record<string, unknown> & {
    error?: { message?: string };
  };
  if (!res.ok || data.error) {
    throw new Error(data.error?.message || res.statusText);
  }
  return data;
}

async function readYouTube(account: SocialAccountRow): Promise<Snapshot> {
  const headers = {
    Authorization: `Bearer ${await getValidYouTubeAccessToken(account)}`,
  };
  const data = (await getJson(
    `${YT_API_BASE}/channels?part=statistics,contentDetails&mine=true`,
    headers
  )) as {
    items?: Array<{
      statistics?: {
        subscriberCount?: string;
        viewCount?: string;
        hiddenSubscriberCount?: boolean;
      };
      contentDetails?: { relatedPlaylists?: { uploads?: string } };
    }>;
  };
  const channel = data.items?.[0];
  if (!channel) throw new Error("YouTube channel not found");

  let lastUploadAt: string | null | undefined;
  const uploads = channel.contentDetails?.relatedPlaylists?.uploads;
  if (uploads) {
    try {
      const list = (await getJson(
        `${YT_API_BASE}/playlistItems?part=contentDetails,status&maxResults=25&playlistId=${encodeURIComponent(uploads)}`,
        headers
      )) as {
        items?: Array<{
          contentDetails?: { videoPublishedAt?: string };
          status?: { privacyStatus?: string };
        }>;
      };
      lastUploadAt = newest(
        (list.items || [])
          .filter((i) => i.status?.privacyStatus === "public")
          .map((i) => i.contentDetails?.videoPublishedAt)
      );
    } catch {
      // A channel without uploads answers 404 here; the channel numbers are still good
    }
  }
  return {
    followers: channel.statistics?.hiddenSubscriberCount
      ? null
      : toCount(channel.statistics?.subscriberCount),
    totalViews: toCount(channel.statistics?.viewCount),
    lastUploadAt,
  };
}

/**
 * Meta has no lifetime total for an account, so its total is the sum of every post seen so far.
 * Call it with the newest 15 posts only: older ones would look like new views.
 */
export async function savePostViews(
  accountId: string,
  posts: Array<{ id: string; viewCount: number | null }>
): Promise<number | null> {
  const db = await ensureDb();
  const now = new Date().toISOString();
  const withViews = posts.filter((p) => p.viewCount != null);
  if (withViews.length > 0) {
    await db.batch(
      withViews.map((p) => ({
        sql: `INSERT INTO account_post_views (account_id, post_id, views, updated_at) VALUES (?, ?, ?, ?)
              ON CONFLICT(account_id, post_id) DO UPDATE SET
                views = MAX(account_post_views.views, excluded.views), updated_at = excluded.updated_at`,
        args: [accountId, p.id, Number(p.viewCount), now],
      })),
      "write"
    );
  }
  const sum = await db.execute({
    sql: "SELECT SUM(views) AS v FROM account_post_views WHERE account_id = ?",
    args: [accountId],
  });
  return toCount(sum.rows[0]?.v);
}

async function readMeta(account: SocialAccountRow): Promise<Snapshot> {
  const posts = await listAccountPosts(account, 15);
  const base =
    account.platform === "instagram" ? resolveInstagramGraphBase(account) : FB_GRAPH_BASE;
  let followers: number | null = null;
  try {
    const profile = await getJson(
      `${base}/${encodeURIComponent(account.external_id)}?fields=followers_count&access_token=${encodeURIComponent(account.access_token)}`
    );
    followers = toCount(profile.followers_count);
  } catch {
    // Follower count is optional
  }

  return {
    followers,
    totalViews: await savePostViews(account.id, posts),
    lastUploadAt: newest(posts.map((p) => p.publishedAt)),
  };
}

function newest(dates: Array<string | undefined>): string | null {
  const times = dates
    .map((d) => (d ? new Date(d).getTime() : NaN))
    .filter((t) => !Number.isNaN(t));
  return times.length ? new Date(Math.max(...times)).toISOString() : null;
}

/** Keeps the channel alerts fresh whenever the dashboard has just read the platform. */
export async function saveLastUpload(
  accountId: string,
  publishedDates: Array<string | undefined>
) {
  const at = newest(publishedDates);
  if (!at) return;
  const db = await ensureDb();
  await db.execute({
    sql: "UPDATE social_accounts SET last_upload_at = ? WHERE id = ?",
    args: [at, accountId],
  });
}

/**
 * Stores one row per account per day. Called from the cron, so it takes only a few
 * due accounts at a time; a failed account is tried again after three hours.
 */
export async function recordDueMetrics(): Promise<number> {
  const db = await ensureDb();
  const nowMs = Date.now();
  const due = await db.execute({
    sql: `SELECT a.*, u.youtube_history_at
          FROM social_accounts a LEFT JOIN users u ON u.id = a.user_id
          WHERE (metrics_ok_at IS NULL OR metrics_ok_at < ?)
            AND (metrics_checked_at IS NULL OR metrics_checked_at < ?)
          ORDER BY metrics_checked_at ASC LIMIT ?`,
    args: [
      new Date(nowMs - 20 * HOUR_MS).toISOString(),
      new Date(nowMs - 3 * HOUR_MS).toISOString(),
      ACCOUNTS_PER_RUN,
    ],
  });
  if (due.rows.length === 0) return 0;

  const now = new Date(nowMs).toISOString();
  const accounts = due.rows as unknown as Array<
    SocialAccountRow & { youtube_history_at: string | null }
  >;
  // Claimed first, so an overlapping cron run does not read the same accounts
  await db.batch(
    accounts.map((a) => ({
      sql: "UPDATE social_accounts SET metrics_checked_at = ? WHERE id = ?",
      args: [now, a.id],
    })),
    "write"
  );

  let saved = 0;
  await Promise.all(
    accounts.map(async (account) => {
      try {
        const snap =
          account.platform === "youtube" ? await readYouTube(account) : await readMeta(account);
        // YouTube counts are kept only for users who switched their history on
        const keepHistory = account.platform !== "youtube" || Boolean(account.youtube_history_at);
        await db.batch(
          [
            ...(keepHistory
              ? [
                  {
                    sql: `INSERT INTO account_metrics_daily (account_id, user_id, day_key, followers, total_views, created_at)
                          SELECT id, user_id, ?, ?, ?, ? FROM social_accounts WHERE id = ?
                          ON CONFLICT(account_id, day_key) DO UPDATE SET
                            followers = excluded.followers, total_views = excluded.total_views`,
                    args: [now.slice(0, 10), snap.followers, snap.totalViews, now, account.id],
                  },
                ]
              : []),
            snap.lastUploadAt === undefined
              ? {
                  sql: "UPDATE social_accounts SET metrics_ok_at = ? WHERE id = ?",
                  args: [now, account.id],
                }
              : {
                  sql: "UPDATE social_accounts SET metrics_ok_at = ?, last_upload_at = ? WHERE id = ?",
                  args: [now, snap.lastUploadAt, account.id],
                },
          ],
          "write"
        );
        saved++;
      } catch {
        // Expired token or platform error: the Accounts tab shows the reconnect hint
      }
    })
  );
  await purgeUnverifiedYouTube(nowMs);
  return saved;
}

/**
 * YouTube API Services Developer Policies III.D.2 and III.E.4: once a channel's authorization
 * no longer works, its stored data goes within 7 days.
 */
async function purgeUnverifiedYouTube(nowMs: number) {
  const db = await ensureDb();
  const cutoff = new Date(nowMs - 7 * 24 * HOUR_MS).toISOString();
  const stale = `SELECT id FROM social_accounts
    WHERE platform = 'youtube' AND COALESCE(metrics_ok_at, created_at) < ?
      AND metrics_checked_at > COALESCE(metrics_ok_at, created_at)`;
  await db.batch(
    [
      { sql: `DELETE FROM account_metrics_daily WHERE account_id IN (${stale})`, args: [cutoff] },
      {
        sql: `UPDATE social_accounts SET last_upload_at = NULL WHERE id IN (${stale})`,
        args: [cutoff],
      },
    ],
    "write"
  );
}

/** Removes the stored history of an account that is being disconnected. */
export async function deleteAccountMetrics(accountId: string) {
  const db = await ensureDb();
  await db.batch(
    ["account_metrics_daily", "account_post_views"].map((t) => ({
      sql: `DELETE FROM ${t} WHERE account_id = ?`,
      args: [accountId],
    })),
    "write"
  );
}

const YOUTUBE_IDS = "SELECT id FROM social_accounts WHERE user_id = ? AND platform = 'youtube'";

/** Switches the daily YouTube history on, or off together with everything saved so far. */
export async function setYouTubeHistory(userId: string, on: boolean) {
  const db = await ensureDb();
  await db.batch(
    [
      {
        sql: "UPDATE users SET youtube_history_at = ? WHERE id = ?",
        args: [on ? new Date().toISOString() : null, userId],
      },
      on
        ? {
            // Due again, so the first numbers are saved within minutes
            sql: `UPDATE social_accounts SET metrics_ok_at = NULL, metrics_checked_at = NULL
                  WHERE id IN (${YOUTUBE_IDS})`,
            args: [userId],
          }
        : {
            sql: `DELETE FROM account_metrics_daily WHERE account_id IN (${YOUTUBE_IDS})`,
            args: [userId],
          },
    ],
    "write"
  );
}

/**
 * YouTube lets an app add up channels of one owner only, and only for that owner. Google does not
 * tell FlowCrisp who owns a channel, so the user says it; an empty list takes it back.
 */
export async function setOwnYouTubeChannels(userId: string, accountIds: string[]) {
  const db = await ensureDb();
  const mine = await db.execute({ sql: YOUTUBE_IDS, args: [userId] });
  const ids = mine.rows.map((r) => String(r.id)).filter((id) => accountIds.includes(id));
  await db.execute({
    sql: "UPDATE users SET youtube_own_channels = ? WHERE id = ?",
    args: [ids.length ? JSON.stringify(ids) : null, userId],
  });
}

export interface GrowthPoint {
  day: string;
  followers: number | null;
  views: number | null;
}

/** Daily history per account for the web dashboard (never exposed through the API or MCP). */
export async function getGrowth(
  userId: string
): Promise<{
  youtubeHistory: boolean;
  youtubeOwnChannels: string[];
  accounts: Record<string, GrowthPoint[]>;
}> {
  const db = await ensureDb();
  // One extra day, so a 90-day window has a starting value
  const since = new Date(Date.now() - 91 * 24 * HOUR_MS).toISOString().slice(0, 10);
  const res = await db.execute({
    sql: `SELECT m.account_id, m.day_key, m.followers, m.total_views
          FROM account_metrics_daily m JOIN social_accounts a ON a.id = m.account_id
          WHERE a.user_id = ? AND m.day_key >= ? ORDER BY m.day_key ASC`,
    args: [userId, since],
  });
  const byAccount: Record<string, GrowthPoint[]> = {};
  for (const r of res.rows) {
    (byAccount[String(r.account_id)] ||= []).push({
      day: String(r.day_key),
      followers: toCount(r.followers),
      views: toCount(r.total_views),
    });
  }
  const user = await db.execute({
    sql: "SELECT youtube_history_at, youtube_own_channels FROM users WHERE id = ? LIMIT 1",
    args: [userId],
  });
  return {
    youtubeHistory: Boolean(user.rows[0]?.youtube_history_at),
    youtubeOwnChannels: JSON.parse(String(user.rows[0]?.youtube_own_channels || "[]")),
    accounts: byAccount,
  };
}
