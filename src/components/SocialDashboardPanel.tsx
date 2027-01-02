"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  BarChart3,
  CalendarClock,
  Check,
  CheckCircle2,
  Clock,
  ExternalLink,
  Eye,
  Flame,
  FolderKanban,
  Heart,
  Loader2,
  MessageSquare,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Send,
  Sparkles,
  Users,
  Zap,
} from "lucide-react";
import PublishedPostCard from "@/components/PublishedPostCard";
import {
  groupUploads,
  postUrlKey,
  type UploadRecord,
} from "@/lib/uploadGroups";

interface ProjectItem {
  id: string;
  name: string;
  slug: string;
  color: string;
}

interface AccountItem {
  id: string;
  projectId?: string | null;
  platform: string;
  username: string;
  fullname: string;
  avatar_url?: string | null;
}

interface PostItem {
  id: string;
  accountId: string;
  accountFullname?: string;
  platform: string;
  text: string;
  mediaUrls?: string[];
  target?: { title?: string; [key: string]: unknown };
  status: string;
  scheduledTime: string | null;
  publishedAt?: string | null;
  publicUrl: string | null;
  errorMessage: string | null;
  createdAt: string;
}

interface YtChannelMetric {
  accountId: string;
  title: string;
  handle: string;
  subscribers: number;
  totalViews: number;
  videos: Array<{
    id: string;
    title: string;
    publishedAt: string;
    thumbnail?: string;
    views: number;
    likes: number;
    comments: number;
    url: string;
    isShort?: boolean | null;
  }>;
}

interface SocialAccountMetric {
  accountId: string;
  platform: "instagram" | "facebook";
  username: string;
  totalViews: number | null;
  totalLikes: number;
  totalComments: number;
  posts: Array<{
    id: string;
    platform: "instagram" | "facebook";
    title: string;
    url: string;
    thumbnailUrl?: string | null;
    mediaType?: string;
    orientation?: "portrait" | "landscape";
    publishedAt: string;
    viewCount: number | null;
    likeCount: number;
    commentCount: number;
  }>;
}

function agoEn(iso?: string | null): string {
  if (!iso) return "Never";
  const ts = new Date(iso).getTime();
  if (Number.isNaN(ts)) return "";
  const m = Math.round((Date.now() - ts) / 60000);
  if (m < 1) return "Just now";
  if (m < 60) return m === 1 ? "1 min ago" : `${m} mins ago`;
  const h = Math.round(m / 60);
  if (h < 48) return h === 1 ? "1 hour ago" : `${h} hours ago`;
  const d = Math.round(h / 24);
  return d === 1 ? "1 day ago" : `${d} days ago`;
}

function untilEn(iso?: string | null): string {
  if (!iso) return "";
  const ts = new Date(iso).getTime();
  if (Number.isNaN(ts)) return "";
  const m = Math.round((ts - Date.now()) / 60000);
  if (m <= 0) return "Due now";
  if (m < 60) return `in ${m}m`;
  const h = Math.round(m / 60);
  if (h < 48) return `in ${h}h`;
  return `in ${Math.round(h / 24)}d`;
}

function vfmt(n: number | null | undefined): string {
  if (n == null) return "–";
  if (n >= 1e6) return (n / 1e6).toFixed(1).replace(/\.0$/, "") + "M";
  if (n >= 1e3) return (n / 1e3).toFixed(1).replace(/\.0$/, "") + "K";
  return String(Math.round(n));
}

function dayKey(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "Unknown";
  return d.toLocaleDateString("en-CA");
}

function dayLabel(iso: string): string {
  const k = dayKey(iso);
  const today = dayKey(new Date().toISOString());
  const yest = dayKey(new Date(Date.now() - 86400000).toISOString());
  const tmr = dayKey(new Date(Date.now() + 86400000).toISOString());
  const short = new Date(iso).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
  });
  if (k === today) return `Today · ${short}`;
  if (k === yest) return `Yesterday · ${short}`;
  if (k === tmr) return `Tomorrow · ${short}`;
  const wd = new Date(iso).toLocaleDateString(undefined, { weekday: "short" });
  return `${wd} · ${short}`;
}

function timeShort(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString(undefined, {
      hour: "numeric",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

function platShort(p: string): string {
  if (p === "youtube") return "YT";
  if (p === "instagram") return "Insta";
  if (p === "facebook") return "FB";
  return p;
}

function platBadge(p: string): string {
  if (p === "youtube") return "border-red-500/35 bg-red-500/15 text-red-300";
  if (p === "instagram") return "border-pink-500/35 bg-pink-500/15 text-pink-300";
  return "border-blue-500/35 bg-blue-500/15 text-blue-300";
}

type PostShape = "short" | "long" | "photo";

interface TopPost {
  id: string;
  platform: "youtube" | "instagram" | "facebook";
  shape: PostShape;
  groupName: string;
  groupColor: string;
  title: string;
  /** Best cover first; the next one is used when it fails to load. */
  thumbnails: string[];
  url: string;
  publishedAt: string;
  views: number;
  likes: number;
  comments: number;
}

function ytShape(v: YtChannelMetric["videos"][number]): PostShape {
  const isShort = v.isShort ?? /#shorts?\b/i.test(v.title);
  return isShort ? "short" : "long";
}

/** API covers are always 16:9, so a Short also gets YouTube's vertical cover. */
function ytThumbnails(v: YtChannelMetric["videos"][number]): string[] {
  const wide = v.thumbnail || `https://i.ytimg.com/vi/${v.id}/mqdefault.jpg`;
  return ytShape(v) === "short"
    ? [`https://i.ytimg.com/vi/${v.id}/oar2.jpg`, wide]
    : [wide];
}

function socialShape(p: SocialAccountMetric["posts"][number]): PostShape {
  const isReel = p.mediaType === "REEL" || /\/reels?\//.test(p.url);
  if (!isReel && p.mediaType !== "VIDEO") return "photo";
  if (p.orientation) return p.orientation === "portrait" ? "short" : "long";
  return isReel ? "short" : "long";
}

const SHAPE_ASPECT: Record<PostShape, string> = {
  short: "aspect-[9/16]",
  long: "aspect-video",
  photo: "aspect-[4/5]",
};

const PLATFORM_SOLID: Record<TopPost["platform"], string> = {
  youtube: "bg-red-600",
  instagram: "bg-pink-600",
  facebook: "bg-blue-600",
};

function TopPostCard({ item, rank }: { item: TopPost; rank: number }) {
  const [failed, setFailed] = useState(0);
  const cover = item.thumbnails[failed];
  return (
    <a
      href={item.url}
      target="_blank"
      rel="noopener noreferrer"
      className="group flex min-w-0 flex-col overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/70 transition hover:border-indigo-500/50"
    >
      <div
        className={`relative w-full overflow-hidden bg-zinc-850 ${SHAPE_ASPECT[item.shape]}`}
      >
        {cover ? (
          <img
            src={cover}
            alt=""
            loading="lazy"
            onError={() => setFailed((n) => n + 1)}
            onLoad={(e) => {
              // YouTube answers a missing cover with a 120px grey placeholder
              const isPlaceholder = e.currentTarget.naturalWidth <= 120;
              if (isPlaceholder && failed < item.thumbnails.length - 1) {
                setFailed((n) => n + 1);
              }
            }}
            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-zinc-500">
            <Play className="h-8 w-8" />
          </div>
        )}
        <div className="absolute left-2 top-2 flex items-center gap-1">
          <span className="rounded-md bg-black/75 px-1.5 py-0.5 text-3xs font-bold text-white">
            #{rank}
          </span>
          <span
            className={`rounded-md px-1.5 py-0.5 text-3xs font-bold text-white ${PLATFORM_SOLID[item.platform]}`}
          >
            {platShort(item.platform)}
          </span>
        </div>
        <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 rounded-full bg-black/75 px-2 py-0.5 text-xs font-bold tabular-nums text-white">
          <Eye className="h-3 w-3" />
          {vfmt(item.views)}
        </span>
      </div>
      <div className="flex flex-1 flex-col gap-1 p-2.5">
        <span className="flex min-w-0 items-center gap-1.5 text-xs font-bold text-zinc-100">
          <span
            className="h-2 w-2 shrink-0 rounded-full"
            style={{ backgroundColor: item.groupColor }}
          />
          <span className="truncate">{item.groupName}</span>
        </span>
        <p className="line-clamp-2 break-words text-xs leading-snug text-zinc-300">
          {item.title}
        </p>
        <div className="mt-auto flex flex-wrap items-center gap-x-2.5 gap-y-0.5 pt-1 text-2xs tabular-nums text-zinc-400">
          <span className="inline-flex items-center gap-1">
            <Heart className="h-3 w-3" />
            {vfmt(item.likes)}
          </span>
          <span className="inline-flex items-center gap-1">
            <MessageSquare className="h-3 w-3" />
            {vfmt(item.comments)}
          </span>
          <span>{agoEn(item.publishedAt)}</span>
        </div>
      </div>
    </a>
  );
}

export default function SocialDashboardPanel({
  projects,
  accounts,
  posts,
  youtubeChannels,
  socialAnalytics,
  analyticsLoading,
  publishingIds,
  onApprovePost,
  onRetryPost,
  onRefreshLive,
  onSelectProject,
  onNavigateTab,
  onOpenConnect,
}: {
  projects: ProjectItem[];
  accounts: AccountItem[];
  posts: PostItem[];
  youtubeChannels: YtChannelMetric[];
  socialAnalytics: SocialAccountMetric[];
  analyticsLoading: boolean;
  publishingIds: Record<string, string>;
  onApprovePost: (id: string, publishNow?: boolean, platform?: string) => void;
  onRetryPost: (id: string, platform?: string) => void;
  onRefreshLive: () => void;
  onSelectProject: (projectId: string) => void;
  onNavigateTab: (
    tab: "compose" | "queue" | "calendar" | "comments" | "ig-dms" | "analytics" | "accounts"
  ) => void;
  onOpenConnect: () => void;
}) {
  const [feedTab, setFeedTab] = useState<"uploaded" | "gap" | "schedule">(
    "uploaded"
  );
  const [viralFilter, setViralFilter] = useState<
    "all" | "youtube" | "instagram" | "facebook"
  >("all");
  const [hoveredDay, setHoveredDay] = useState<number | null>(null);

  const accountById = useMemo(() => {
    const m = new Map<string, AccountItem>();
    for (const a of accounts) m.set(a.id, a);
    return m;
  }, [accounts]);

  const projectById = useMemo(() => {
    const m = new Map<string, ProjectItem>();
    for (const p of projects) m.set(p.id, p);
    return m;
  }, [projects]);

  const ytByAccId = useMemo(() => {
    const m = new Map<string, YtChannelMetric>();
    for (const c of youtubeChannels) m.set(c.accountId, c);
    return m;
  }, [youtubeChannels]);

  const socByAccId = useMemo(() => {
    const m = new Map<string, SocialAccountMetric>();
    for (const s of socialAnalytics) m.set(s.accountId, s);
    return m;
  }, [socialAnalytics]);

  // Actionable queues
  const pendingApproval = useMemo(
    () => posts.filter((p) => p.status === "pending_approval"),
    [posts]
  );
  const failedRecent = useMemo(
    () =>
      posts.filter(
        (p) =>
          p.status === "failed" &&
          Date.now() - new Date(p.scheduledTime || p.createdAt).getTime() <=
            7 * 86400000
      ),
    [posts]
  );
  const scheduledUpcoming = useMemo(
    () =>
      posts
        .filter(
          (p) =>
            (p.status === "scheduled" || p.status === "pending_approval") &&
            p.scheduledTime &&
            new Date(p.scheduledTime).getTime() > Date.now()
        )
        .sort(
          (a, b) =>
            new Date(a.scheduledTime || 0).getTime() -
            new Date(b.scheduledTime || 0).getTime()
        ),
    [posts]
  );
  const published7d = useMemo(
    () =>
      posts.filter(
        (p) =>
          p.status === "published" &&
          Date.now() -
            new Date(
              p.publishedAt || p.scheduledTime || p.createdAt
            ).getTime() <=
            7 * 86400000
      ),
    [posts]
  );

  // Cross-platform live views breakdown (recent synced posts)
  const platformTotals = useMemo(() => {
    let ytViews = 0;
    let ytLikes = 0;
    let ytComments = 0;
    let ytSubs = 0;
    for (const ch of youtubeChannels) {
      ytSubs += ch.subscribers || 0;
      for (const v of ch.videos || []) {
        ytViews += v.views || 0;
        ytLikes += v.likes || 0;
        ytComments += v.comments || 0;
      }
    }
    let igViews = 0;
    let igLikes = 0;
    let igComments = 0;
    let fbViews = 0;
    let fbLikes = 0;
    let fbComments = 0;
    for (const sa of socialAnalytics) {
      if (sa.platform === "instagram") {
        igViews += sa.totalViews || 0;
        igLikes += sa.totalLikes || 0;
        igComments += sa.totalComments || 0;
      } else if (sa.platform === "facebook") {
        fbViews += sa.totalViews || 0;
        fbLikes += sa.totalLikes || 0;
        fbComments += sa.totalComments || 0;
      }
    }
    const grandViews = ytViews + igViews + fbViews;
    return {
      yt: { views: ytViews, likes: ytLikes, comments: ytComments, subs: ytSubs },
      ig: { views: igViews, likes: igLikes, comments: igComments },
      fb: { views: fbViews, likes: fbLikes, comments: fbComments },
      grandViews,
      grandLikes: ytLikes + igLikes + fbLikes,
      grandComments: ytComments + igComments + fbComments,
    };
  }, [youtubeChannels, socialAnalytics]);

  // Top Performers / Viral Strip across YT + IG + FB (with thumbnails!)
  const viralGroups = useMemo(() => {
    const items: TopPost[] = [];
    const resolveGroup = (accountId: string) => {
      const acc = accountById.get(accountId);
      const proj = acc?.projectId ? projectById.get(acc.projectId) : null;
      return {
        name: proj ? proj.name : acc?.fullname || acc?.username || "Channel",
        color: proj?.color || "#6366f1",
      };
    };

    for (const ch of youtubeChannels) {
      const grp = resolveGroup(ch.accountId);
      for (const v of ch.videos || []) {
        items.push({
          id: `yt-${v.id}`,
          platform: "youtube",
          groupName: grp.name,
          groupColor: grp.color,
          title: v.title,
          shape: ytShape(v),
          thumbnails: ytThumbnails(v),
          url: v.url,
          publishedAt: v.publishedAt,
          views: v.views || 0,
          likes: v.likes || 0,
          comments: v.comments || 0,
        });
      }
    }
    for (const sa of socialAnalytics) {
      const grp = resolveGroup(sa.accountId);
      for (const p of sa.posts || []) {
        items.push({
          id: `${sa.platform}-${p.id}`,
          platform: sa.platform,
          groupName: grp.name,
          groupColor: grp.color,
          title: p.title,
          shape: socialShape(p),
          thumbnails: p.thumbnailUrl ? [p.thumbnailUrl] : [],
          url: p.url,
          publishedAt: p.publishedAt,
          views: p.viewCount ?? 0,
          likes: p.likeCount || 0,
          comments: p.commentCount || 0,
        });
      }
    }

    const ranked = items
      .filter((x) => viralFilter === "all" || x.platform === viralFilter)
      .sort((a, b) => b.views - a.views || b.likes - a.likes);
    const top = (shape: PostShape) =>
      ranked.filter((x) => x.shape === shape).slice(0, 6);
    return [
      { shape: "short" as const, label: "Shorts & Reels", items: top("short") },
      { shape: "long" as const, label: "Long videos", items: top("long") },
      {
        shape: "photo" as const,
        label: "Photo posts",
        items: top("photo").filter((x) => x.views > 0),
      },
    ].filter((g) => g.items.length > 0);
  }, [youtubeChannels, socialAnalytics, accountById, projectById, viralFilter]);

  // 14-day daily uploads + views activity chart
  const daily14 = useMemo(() => {
    const days: Array<{
      key: string;
      label: string;
      dayNum: string;
      uploads: number;
      views: number;
    }> = [];
    const byKey = new Map<string, { uploads: number; views: number }>();
    for (let i = 13; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400000);
      const k = dayKey(d.toISOString());
      const lbl = d.toLocaleDateString(undefined, {
        day: "numeric",
        month: "short",
      });
      days.push({ key: k, label: lbl, dayNum: String(d.getDate()), uploads: 0, views: 0 });
      byKey.set(k, { uploads: 0, views: 0 });
    }
    const seen = new Set<string>();
    const track = (id: string, iso: string, views: number) => {
      if (seen.has(id)) return;
      seen.add(id);
      const bucket = byKey.get(dayKey(iso));
      if (bucket) {
        bucket.uploads += 1;
        bucket.views += views || 0;
      }
    };
    for (const ch of youtubeChannels) {
      for (const v of ch.videos || []) track(`yt-${v.id}`, v.publishedAt, v.views);
    }
    for (const sa of socialAnalytics) {
      for (const p of sa.posts || [])
        track(`${sa.platform}-${p.id}`, p.publishedAt, p.viewCount || 0);
    }
    for (const p of posts) {
      if (p.status === "published") {
        track(
          `fc-${p.id}`,
          p.publishedAt || p.scheduledTime || p.createdAt,
          0
        );
      }
    }
    return days.map((d) => {
      const b = byKey.get(d.key)!;
      return { ...d, uploads: b.uploads, views: b.views };
    });
  }, [youtubeChannels, socialAnalytics, posts]);

  // Last 7 day keys for project posting streak dots
  const last7Keys = useMemo(() => {
    const arr: string[] = [];
    for (let i = 6; i >= 0; i--) {
      arr.push(dayKey(new Date(Date.now() - i * 86400000).toISOString()));
    }
    return arr;
  }, []);

  // Project Health Scorecard rows
  const projectCards = useMemo(() => {
    const groups: Array<{
      id: string;
      name: string;
      color: string;
      accounts: AccountItem[];
    }> = projects.map((p) => ({
      id: p.id,
      name: p.name,
      color: p.color || "#6366f1",
      accounts: accounts.filter((a) => a.projectId === p.id),
    }));

    const unassigned = accounts.filter(
      (a) => !a.projectId || !projectById.has(a.projectId)
    );
    if (unassigned.length > 0) {
      groups.push({
        id: "__unassigned__",
        name: "Unassigned Accounts",
        color: "#71717a",
        accounts: unassigned,
      });
    }

    return groups.map((g) => {
      const accIds = new Set(g.accounts.map((a) => a.id));
      const gPosts = posts.filter((p) => accIds.has(p.accountId));

      const pubDates: string[] = [];
      const activeDaySet = new Set<string>();
      const pushDate = (dt?: string | null) => {
        if (!dt) return;
        pubDates.push(dt);
        activeDaySet.add(dayKey(dt));
      };

      for (const p of gPosts) {
        if (p.status === "published") {
          pushDate(p.publishedAt || p.scheduledTime || p.createdAt);
        }
      }
      for (const a of g.accounts) {
        const yt = ytByAccId.get(a.id);
        for (const v of yt?.videos || []) pushDate(v.publishedAt);
        const sa = socByAccId.get(a.id);
        for (const p of sa?.posts || []) pushDate(p.publishedAt);
      }
      pubDates.sort((a, b) => new Date(b).getTime() - new Date(a).getTime());
      const lastUpload = pubDates[0] || null;
      const gapDays = lastUpload
        ? (Date.now() - new Date(lastUpload).getTime()) / 86400000
        : null;

      const streak7 = last7Keys.map((k) => activeDaySet.has(k));

      const nextPost =
        gPosts
          .filter(
            (p) =>
              (p.status === "scheduled" || p.status === "pending_approval") &&
              p.scheduledTime &&
              new Date(p.scheduledTime).getTime() > Date.now()
          )
          .sort(
            (a, b) =>
              new Date(a.scheduledTime || 0).getTime() -
              new Date(b.scheduledTime || 0).getTime()
          )[0] || null;

      const schedCount = gPosts.filter(
        (p) =>
          p.status === "scheduled" &&
          p.scheduledTime &&
          new Date(p.scheduledTime).getTime() > Date.now()
      ).length;
      const approvalCount = gPosts.filter(
        (p) => p.status === "pending_approval"
      ).length;
      const failCount = gPosts.filter(
        (p) =>
          p.status === "failed" &&
          Date.now() - new Date(p.scheduledTime || p.createdAt).getTime() <=
            7 * 86400000
      ).length;

      let ytViews = 0;
      let ytSubs = 0;
      let igViews: number | null = null;
      let fbViews: number | null = null;
      for (const a of g.accounts) {
        const yt = ytByAccId.get(a.id);
        if (yt) {
          ytViews += yt.totalViews || 0;
          ytSubs += yt.subscribers || 0;
        }
        const sa = socByAccId.get(a.id);
        if (sa && sa.totalViews != null) {
          if (sa.platform === "instagram")
            igViews = (igViews || 0) + sa.totalViews;
          if (sa.platform === "facebook")
            fbViews = (fbViews || 0) + sa.totalViews;
        }
      }
      const combinedViews = ytViews + (igViews || 0) + (fbViews || 0);

      return {
        ...g,
        lastUpload,
        gapDays,
        streak7,
        nextPost,
        schedCount,
        approvalCount,
        failCount,
        ytViews,
        ytSubs,
        igViews,
        fbViews,
        combinedViews,
      };
    });
  }, [projects, accounts, posts, projectById, ytByAccId, socByAccId, last7Keys]);

  const maxProjectViews = useMemo(
    () => Math.max(1, ...projectCards.map((p) => p.combinedViews)),
    [projectCards]
  );

  // "Uploaded" feed: one row per video, with every platform it went to
  const recentUploads = useMemo(() => {
    type Row = UploadRecord & {
      views: number | null;
      thumbnail: string | null;
      shape: PostShape | null;
      hasOwnTitle: boolean;
    };
    const projectOf = (accountId: string) =>
      accountById.get(accountId)?.projectId || null;

    const published = posts.filter((p) => p.status === "published");
    const postByUrl = new Map<string, PostItem>();
    for (const p of published) {
      const key = postUrlKey(p.publicUrl);
      if (key) postByUrl.set(key, p);
    }

    const rows: Row[] = [];
    const liveKeys = new Set<string>();
    for (const ch of youtubeChannels) {
      for (const v of ch.videos || []) {
        const key = postUrlKey(v.url);
        if (key) liveKeys.add(key);
        rows.push({
          id: `yt-${v.id}`,
          accountId: ch.accountId,
          projectId: projectOf(ch.accountId),
          platform: "youtube",
          title: v.title,
          hasOwnTitle: true,
          at: v.publishedAt,
          url: v.url,
          mediaUrl: (key && postByUrl.get(key)?.mediaUrls?.[0]) || null,
          views: v.views,
          thumbnail:
            v.thumbnail || `https://i.ytimg.com/vi/${v.id}/mqdefault.jpg`,
          shape: ytShape(v),
        });
      }
    }
    for (const sa of socialAnalytics) {
      for (const p of sa.posts || []) {
        const key = postUrlKey(p.url);
        if (key) liveKeys.add(key);
        const source = key ? postByUrl.get(key) : undefined;
        rows.push({
          id: `${sa.platform}-${p.id}`,
          accountId: sa.accountId,
          projectId: projectOf(sa.accountId),
          platform: sa.platform,
          title: source?.target?.title || p.title,
          hasOwnTitle: Boolean(source?.target?.title),
          at: p.publishedAt,
          url: p.url,
          mediaUrl: source?.mediaUrls?.[0] || null,
          views: p.viewCount,
          thumbnail: p.thumbnailUrl || null,
          shape: socialShape(p),
        });
      }
    }
    // Posts the live feeds did not return (still loading, or feed unavailable)
    for (const p of published) {
      const key = postUrlKey(p.publicUrl);
      if (key && liveKeys.has(key)) continue;
      rows.push({
        id: `fc-${p.id}`,
        accountId: p.accountId,
        projectId: projectOf(p.accountId),
        platform: p.platform,
        title: (p.target?.title || p.text || "").slice(0, 90),
        hasOwnTitle: Boolean(p.target?.title),
        at: p.publishedAt || p.scheduledTime || p.createdAt,
        url: p.publicUrl,
        mediaUrl: p.mediaUrls?.[0] || null,
        views: null,
        thumbnail: null,
        shape: null,
      });
    }

    const cutoff = Date.now() - 14 * 86400000;
    return groupUploads(
      rows.filter((r) => new Date(r.at).getTime() >= cutoff)
    )
      .map((items) => {
        const yt = items.find((i) => i.platform === "youtube");
        const lead =
          yt ||
          items.find((i) => i.hasOwnTitle) ||
          [...items].sort(
            (a, b) => (a.title || "").length - (b.title || "").length
          )[0];
        const acc = accountById.get(lead.accountId);
        const proj = lead.projectId ? projectById.get(lead.projectId) : null;
        return {
          key: items
            .map((i) => i.id)
            .sort()
            .join("|"),
          groupName: proj?.name || acc?.fullname || acc?.username || "Account",
          groupColor: proj?.color || "#6366f1",
          title: lead.title || "Published post",
          thumbnail:
            yt?.thumbnail || items.find((i) => i.thumbnail)?.thumbnail || null,
          shape: yt?.shape || items.find((i) => i.thumbnail)?.shape || null,
          at: items.reduce(
            (latest, i) =>
              new Date(i.at).getTime() > new Date(latest).getTime()
                ? i.at
                : latest,
            items[0].at
          ),
          platforms: items.map((i) => ({
            key: i.id,
            platform: i.platform,
            url: i.url,
            views: i.views,
            label: accountById.get(i.accountId)?.fullname,
          })),
        };
      })
      .sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime())
      .slice(0, 20);
  }, [youtubeChannels, socialAnalytics, posts, accountById, projectById]);

  const gapSorted = useMemo(
    () =>
      [...projectCards].sort(
        (a, b) => (b.gapDays ?? 9999) - (a.gapDays ?? 9999)
      ),
    [projectCards]
  );

  const ytCount = accounts.filter((a) => a.platform === "youtube").length;
  const igCount = accounts.filter((a) => a.platform === "instagram").length;
  const fbCount = accounts.filter((a) => a.platform === "facebook").length;

  const maxDailyUploads = Math.max(1, ...daily14.map((d) => d.uploads));
  const total14Uploads = daily14.reduce((s, d) => s + d.uploads, 0);
  const total14Views = daily14.reduce((s, d) => s + d.views, 0);

  return (
    <div className="space-y-6">
      {/* HERO COMMAND HEADER */}
      <div className="relative overflow-hidden rounded-2xl border border-indigo-500/25 bg-zinc-900 p-5 sm:p-6">
        <div className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full bg-indigo-500/15 blur-3xl" />
        <div className="relative flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-2xs font-semibold text-emerald-300">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Live Multi-Platform Command Center · 0 Credits
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-zinc-100">
              Social Dashboard
            </h2>
            <p className="text-xs sm:text-sm text-zinc-400">
              {projects.length} brand projects · {accounts.length} connected accounts ({ytCount} YT · {igCount} IG · {fbCount} FB)
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onRefreshLive}
              disabled={analyticsLoading}
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-700/80 bg-zinc-900/90 px-3.5 py-2 text-xs font-medium text-zinc-100 hover:bg-zinc-850 disabled:opacity-50 transition"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${analyticsLoading ? "animate-spin text-indigo-400" : ""}`}
              />
              {analyticsLoading ? "Syncing..." : "Refresh Live"}
            </button>
            <button
              type="button"
              onClick={onOpenConnect}
              className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-500/40 bg-indigo-500/15 px-3.5 py-2 text-xs font-medium text-indigo-200 hover:bg-indigo-500/25 transition"
            >
              <Plus className="h-3.5 w-3.5" /> Connect
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab("compose")}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-lg shadow-indigo-600/20 hover:bg-indigo-700 transition"
            >
              <Send className="h-3.5 w-3.5" /> New Post
            </button>
          </div>
        </div>

        {/* Hero KPI Row */}
        <div className="relative mt-5 grid grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="rounded-xl border border-white/10 bg-zinc-950/60 p-3.5 backdrop-blur">
            <p className="text-2xs font-medium text-zinc-400 flex items-center gap-1">
              <Eye className="h-3.5 w-3.5 text-indigo-400" /> Recent Live Views
            </p>
            <p className="mt-1 text-2xl font-bold text-zinc-100 tabular-nums">
              {vfmt(platformTotals.grandViews)}
            </p>
            <p className="mt-0.5 text-2xs text-zinc-500">
              YT {vfmt(platformTotals.yt.views)} · FB {vfmt(platformTotals.fb.views)} · IG {vfmt(platformTotals.ig.views)}
            </p>
          </div>

          <div className="rounded-xl border border-white/10 bg-zinc-950/60 p-3.5 backdrop-blur">
            <p className="text-2xs font-medium text-zinc-400 flex items-center gap-1">
              <Heart className="h-3.5 w-3.5 text-pink-400" /> Engagement (Recent)
            </p>
            <p className="mt-1 text-2xl font-bold text-pink-300 tabular-nums">
              {vfmt(platformTotals.grandLikes)}
            </p>
            <p className="mt-0.5 text-2xs text-zinc-500">
              Likes · {vfmt(platformTotals.grandComments)} comments
            </p>
          </div>

          <div className="rounded-xl border border-white/10 bg-zinc-950/60 p-3.5 backdrop-blur">
            <p className="text-2xs font-medium text-zinc-400 flex items-center gap-1">
              <Zap className="h-3.5 w-3.5 text-emerald-400" /> Published (7d)
            </p>
            <p className="mt-1 text-2xl font-bold text-emerald-300 tabular-nums">
              {published7d.length}
            </p>
            <p className="mt-0.5 text-2xs text-zinc-500">
              {total14Uploads} in last 14 days
            </p>
          </div>

          <div className="rounded-xl border border-white/10 bg-zinc-950/60 p-3.5 backdrop-blur">
            <p className="text-2xs font-medium text-zinc-400 flex items-center gap-1">
              <CalendarClock className="h-3.5 w-3.5 text-sky-400" /> Scheduled Queue
            </p>
            <p className="mt-1 text-2xl font-bold text-sky-300 tabular-nums">
              {scheduledUpcoming.length}
            </p>
            <p className="mt-0.5 text-2xs text-zinc-500">
              {scheduledUpcoming[0]?.scheduledTime
                ? `Next ${untilEn(scheduledUpcoming[0].scheduledTime)}`
                : "Queue empty"}
            </p>
          </div>

          <div
            className={`rounded-xl border p-3.5 backdrop-blur ${
              pendingApproval.length + failedRecent.length > 0
                ? "border-amber-500/40 bg-amber-500/10"
                : "border-white/10 bg-zinc-950/60"
            }`}
          >
            <p className="text-2xs font-medium text-zinc-300 flex items-center gap-1">
              <AlertTriangle
                className={`h-3.5 w-3.5 ${
                  pendingApproval.length + failedRecent.length > 0
                    ? "text-amber-400"
                    : "text-zinc-500"
                }`}
              />
              Action Required
            </p>
            <p
              className={`mt-1 text-2xl font-bold tabular-nums ${
                pendingApproval.length + failedRecent.length > 0
                  ? "text-amber-300"
                  : "text-zinc-300"
              }`}
            >
              {pendingApproval.length + failedRecent.length}
            </p>
            <p className="mt-0.5 text-2xs text-zinc-400">
              {pendingApproval.length} approve · {failedRecent.length} failed
            </p>
          </div>
        </div>
      </div>

      {/* 1-CLICK ACTION CENTER (INLINE APPROVE & RETRY) */}
      {(pendingApproval.length > 0 || failedRecent.length > 0) && (
        <div className="rounded-2xl border border-amber-500/30 bg-amber-500/8 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-amber-400" />
              <h3 className="text-sm font-bold text-zinc-100">
                1-Click Action Center
              </h3>
              <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-3xs font-bold text-amber-200">
                {pendingApproval.length + failedRecent.length} pending
              </span>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab("queue")}
              className="text-xs text-amber-300 hover:text-amber-200 font-medium"
            >
              View Full Queue →
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-2.5">
            {pendingApproval.slice(0, 4).map((p) => {
              const acc = accountById.get(p.accountId);
              const proj = acc?.projectId ? projectById.get(acc.projectId) : null;
              const busy = Boolean(publishingIds[p.id]);
              return (
                <div
                  key={p.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded-xl border border-amber-500/25 bg-zinc-950/80 p-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`rounded-full border px-1.5 py-0.5 text-3xs font-semibold ${platBadge(
                          p.platform
                        )}`}
                      >
                        {platShort(p.platform)}
                      </span>
                      <span className="text-xs font-semibold text-zinc-100 truncate">
                        {proj?.name || acc?.fullname || acc?.username || "Account"}
                      </span>
                      {p.scheduledTime && (
                        <span className="text-3xs text-amber-300 shrink-0">
                          · {untilEn(p.scheduledTime)}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-zinc-300 truncate mt-1">
                      {p.target?.title || p.text || "(Draft awaiting approval)"}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => onApprovePost(p.id, false, p.platform)}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-2xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                    >
                      {busy ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <Check className="h-3 w-3" />
                      )}
                      Approve
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => onApprovePost(p.id, true, p.platform)}
                      className="inline-flex items-center gap-1 rounded-lg border border-indigo-500/40 bg-indigo-500/15 px-2.5 py-1.5 text-2xs font-semibold text-indigo-200 hover:bg-indigo-500/25 disabled:opacity-50"
                    >
                      <Play className="h-2.5 w-2.5" />
                      Now
                    </button>
                  </div>
                </div>
              );
            })}

            {failedRecent.slice(0, 4).map((p) => {
              const acc = accountById.get(p.accountId);
              const proj = acc?.projectId ? projectById.get(acc.projectId) : null;
              const busy = Boolean(publishingIds[p.id]);
              return (
                <div
                  key={p.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded-xl border border-red-500/25 bg-zinc-950/80 p-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="rounded-full bg-red-500/20 border border-red-500/30 px-1.5 py-0.5 text-3xs font-semibold text-red-300">
                        FAILED · {platShort(p.platform)}
                      </span>
                      <span className="text-xs font-semibold text-zinc-100 truncate">
                        {proj?.name || acc?.fullname || acc?.username || "Account"}
                      </span>
                    </div>
                    <p className="text-xs text-zinc-300 truncate mt-1">
                      {p.target?.title || p.text}
                    </p>
                    {p.errorMessage && (
                      <p className="text-3xs text-red-400/90 truncate mt-0.5">
                        {p.errorMessage}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => onRetryPost(p.id, p.platform)}
                    className="inline-flex items-center gap-1 rounded-lg bg-red-600 px-3 py-1.5 text-2xs font-semibold text-white hover:bg-red-700 disabled:opacity-50 shrink-0"
                  >
                    {busy ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : (
                      <RotateCcw className="h-3 w-3" />
                    )}
                    Retry
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TOP PERFORMERS / VIRAL STRIP (WITH THUMBNAILS) */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Flame className="h-4 w-4 text-orange-400" />
            <h3 className="text-sm font-bold text-zinc-100">
              Top Performers Across Platforms
            </h3>
          </div>
          <div className="inline-flex rounded-lg border border-zinc-800 bg-zinc-950 p-0.5 gap-0.5">
            {(
              [
                ["all", "All"],
                ["youtube", "YT"],
                ["facebook", "FB"],
                ["instagram", "Insta"],
              ] as const
            ).map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                onClick={() => setViralFilter(k)}
                className={`rounded-md px-2.5 py-1 text-2xs font-semibold transition ${
                  viralFilter === k
                    ? "bg-indigo-600 text-white"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>

        {viralGroups.length === 0 ? (
          <div className="rounded-xl border border-dashed border-zinc-800 bg-zinc-900/40 p-6 text-center text-xs text-zinc-400">
            {analyticsLoading
              ? "Loading top performing Shorts, Reels & Videos..."
              : "Click Refresh Live to load top performing posts across YT, FB & Insta."}
          </div>
        ) : (
          <div className="space-y-5">
            {viralGroups.map((group) => (
              <section key={group.shape} className="space-y-2.5">
                <h4 className="text-xs font-semibold text-zinc-300">
                  {group.label}
                </h4>
                <div
                  className={`grid gap-3 ${
                    group.shape === "long"
                      ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"
                      : "grid-cols-2 sm:grid-cols-3 lg:grid-cols-6"
                  }`}
                >
                  {group.items.map((item, idx) => (
                    <TopPostCard key={item.id} item={item} rank={idx + 1} />
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>

      {/* VISUAL CHARTS ROW: PLATFORM BREAKDOWN + 14-DAY ACTIVITY CHART */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Platform Views Breakdown */}
        <div className="lg:col-span-5 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-zinc-100 flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-indigo-400" />
              Platform Reach Breakdown
            </h3>
            <span className="text-2xs text-zinc-400 tabular-nums">
              {vfmt(platformTotals.grandViews)} total
            </span>
          </div>

          {/* Stacked Bar */}
          <div className="h-3 w-full rounded-full bg-zinc-950 overflow-hidden flex border border-zinc-800">
            {platformTotals.grandViews > 0 ? (
              <>
                <div
                  style={{
                    width: `${(platformTotals.yt.views / platformTotals.grandViews) * 100}%`,
                  }}
                  className="bg-red-500 transition-all"
                  title={`YouTube: ${platformTotals.yt.views.toLocaleString()}`}
                />
                <div
                  style={{
                    width: `${(platformTotals.fb.views / platformTotals.grandViews) * 100}%`,
                  }}
                  className="bg-blue-500 transition-all"
                  title={`Facebook: ${platformTotals.fb.views.toLocaleString()}`}
                />
                <div
                  style={{
                    width: `${(platformTotals.ig.views / platformTotals.grandViews) * 100}%`,
                  }}
                  className="bg-pink-500 transition-all"
                  title={`Instagram: ${platformTotals.ig.views.toLocaleString()}`}
                />
              </>
            ) : (
              <div className="w-full bg-zinc-850/60" />
            )}
          </div>

          <div className="space-y-3">
            {[
              {
                name: "YouTube",
                short: "YT",
                bar: "bg-red-500",
                views: platformTotals.yt.views,
                likes: platformTotals.yt.likes,
                comments: platformTotals.yt.comments,
                extra: `${vfmt(platformTotals.yt.subs)} subs`,
              },
              {
                name: "Facebook",
                short: "FB",
                bar: "bg-blue-500",
                views: platformTotals.fb.views,
                likes: platformTotals.fb.likes,
                comments: platformTotals.fb.comments,
                extra: `${fbCount} pages`,
              },
              {
                name: "Instagram",
                short: "Insta",
                bar: "bg-pink-500",
                views: platformTotals.ig.views,
                likes: platformTotals.ig.likes,
                comments: platformTotals.ig.comments,
                extra: `${igCount} accounts`,
              },
            ].map((row) => {
              const pct =
                platformTotals.grandViews > 0
                  ? Math.round((row.views / platformTotals.grandViews) * 100)
                  : 0;
              return (
                <div key={row.name} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-zinc-200 flex items-center gap-2">
                      <span className={`h-2.5 w-2.5 rounded-full ${row.bar}`} />
                      {row.name}
                      <span className="text-3xs text-zinc-500 font-normal">
                        ({row.extra})
                      </span>
                    </span>
                    <span className="font-bold text-zinc-100 tabular-nums">
                      {vfmt(row.views)}{" "}
                      <span className="text-3xs text-zinc-400 font-normal">
                        ({pct}%)
                      </span>
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-zinc-950 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${row.bar}`}
                      style={{ width: `${Math.max(pct, row.views > 0 ? 2 : 0)}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-3xs text-zinc-500">
                    <span>{row.likes.toLocaleString()} likes</span>
                    <span>{row.comments.toLocaleString()} comments</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* 14-Day Posting & Views Activity Bar Chart */}
        <div className="lg:col-span-7 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4 flex flex-col justify-between space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-zinc-100">
                14-Day Upload Consistency &amp; Reach
              </h3>
              <p className="text-2xs text-zinc-400">
                {hoveredDay != null && daily14[hoveredDay]
                  ? `${daily14[hoveredDay].label}: ${daily14[hoveredDay].uploads} upload(s) · ${vfmt(daily14[hoveredDay].views)} views`
                  : `${total14Uploads} uploads · ${vfmt(total14Views)} views in last 14 days`}
              </p>
            </div>
            <span className="text-3xs text-zinc-500">
              Hover any bar for details
            </span>
          </div>

          <div className="h-44 flex items-end gap-1.5 pt-2">
            {daily14.map((d, idx) => {
              const hPct =
                d.uploads > 0
                  ? Math.max(12, Math.round((d.uploads / maxDailyUploads) * 100))
                  : 4;
              const isHover = hoveredDay === idx;
              return (
                <div
                  key={d.key}
                  onMouseEnter={() => setHoveredDay(idx)}
                  onMouseLeave={() => setHoveredDay(null)}
                  className="flex-1 min-w-0 flex flex-col items-center gap-1 h-full cursor-pointer"
                >
                  <span
                    className={`h-4 leading-4 text-3xs tabular-nums transition ${
                      isHover
                        ? "text-zinc-100 font-bold"
                        : d.uploads > 0
                        ? "text-zinc-400"
                        : "text-transparent"
                    }`}
                  >
                    {d.uploads}
                  </span>
                  <div className="flex-1 w-full flex items-end min-h-0">
                    <div
                      style={{ height: `${hPct}%` }}
                      className={`w-full rounded-t-md transition-all ${
                        d.uploads === 0
                          ? "bg-zinc-850/60"
                          : isHover
                          ? "bg-indigo-500 shadow-lg shadow-indigo-500/30"
                          : "bg-indigo-500"
                      }`}
                    />
                  </div>
                  <span className="h-4 leading-4 text-3xs text-zinc-500 tabular-nums truncate w-full text-center">
                    {idx % 2 === 0 || idx === 13 ? d.dayNum : ""}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* PROJECT HEALTH SCORECARD TABLE */}
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 overflow-hidden">
        <div className="border-b border-zinc-800 px-4 py-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <FolderKanban className="h-4 w-4 text-indigo-400" />
            <h3 className="text-sm font-bold text-zinc-100">
              Projects Health Scorecard ({projectCards.length})
            </h3>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab("accounts")}
            className="text-xs text-indigo-400 hover:text-indigo-300 font-medium"
          >
            Manage Projects &amp; Accounts →
          </button>
        </div>

        {projectCards.length === 0 ? (
          <div className="p-8 text-center space-y-3">
            <Users className="h-7 w-7 text-zinc-500 mx-auto" />
            <p className="text-sm text-zinc-300">
              No projects or social accounts connected yet.
            </p>
            <button
              type="button"
              onClick={onOpenConnect}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              <Plus className="h-3.5 w-3.5" /> Connect Your First Account
            </button>
          </div>
        ) : (
          <>
            {/* Mobile Scorecard Cards */}
            <div className="md:hidden divide-y divide-zinc-800/70">
              {projectCards.map((pc) => {
                const gapCls =
                  pc.gapDays == null
                    ? "text-zinc-500"
                    : pc.gapDays < 2
                    ? "text-emerald-300"
                    : pc.gapDays < 4
                    ? "text-amber-300"
                    : "text-red-400";
                const barW = Math.round(
                  (pc.combinedViews / maxProjectViews) * 100
                );
                return (
                  <div key={pc.id} className="p-3.5 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="h-2.5 w-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: pc.color }}
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-zinc-100 truncate">
                            {pc.name}
                          </p>
                          {pc.ytSubs > 0 && (
                            <p className="text-3xs text-zinc-500">
                              {vfmt(pc.ytSubs)} subs
                            </p>
                          )}
                        </div>
                      </div>
                      <span className={`text-2xs font-semibold shrink-0 ${gapCls}`}>
                        {pc.lastUpload ? agoEn(pc.lastUpload) : "Never"}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap gap-1">
                        {pc.accounts.map((a) => (
                          <span
                            key={a.id}
                            className={`rounded-full border px-2 py-0.5 text-3xs font-semibold ${platBadge(
                              a.platform
                            )}`}
                          >
                            {platShort(a.platform)}
                          </span>
                        ))}
                      </div>
                      <div className="flex items-center gap-1" title="Last 7 days streak">
                        {pc.streak7.map((hit, i) => (
                          <span
                            key={i}
                            className={`h-2.5 w-2.5 rounded-sm ${
                              hit ? "bg-emerald-500" : "bg-zinc-850"
                            }`}
                          />
                        ))}
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-xs tabular-nums">
                        <span className="inline-flex items-center gap-1 font-bold text-zinc-100">
                          {vfmt(pc.combinedViews)}
                          <Eye className="h-3 w-3 text-zinc-400" />
                        </span>
                        <span className="text-2xs text-zinc-400">
                          {[
                            pc.ytViews > 0 ? `YT ${vfmt(pc.ytViews)}` : "",
                            pc.fbViews != null ? `FB ${vfmt(pc.fbViews)}` : "",
                            pc.igViews != null ? `IG ${vfmt(pc.igViews)}` : "",
                          ]
                            .filter(Boolean)
                            .join(" · ") || "No views yet"}
                        </span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-zinc-950 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-indigo-500"
                          style={{
                            width: `${Math.max(barW, pc.combinedViews > 0 ? 4 : 0)}%`,
                          }}
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 text-2xs">
                      <div className="truncate">
                        {pc.nextPost?.scheduledTime ? (
                          <span className="text-sky-300 font-medium">
                            Next {untilEn(pc.nextPost.scheduledTime)} ({pc.schedCount})
                          </span>
                        ) : (
                          <span className="text-zinc-500">Nothing scheduled</span>
                        )}
                        {pc.approvalCount > 0 && (
                          <span className="ml-1.5 rounded bg-amber-500/20 px-1.5 py-0.5 text-3xs font-bold text-amber-300">
                            {pc.approvalCount} approve
                          </span>
                        )}
                        {pc.failCount > 0 && (
                          <span className="ml-1.5 rounded bg-red-500/20 px-1.5 py-0.5 text-3xs font-bold text-red-300">
                            {pc.failCount} fail
                          </span>
                        )}
                      </div>
                      {pc.id !== "__unassigned__" && (
                        <button
                          type="button"
                          onClick={() => {
                            onSelectProject(pc.id);
                            onNavigateTab("compose");
                          }}
                          className="shrink-0 rounded-lg border border-indigo-500/35 bg-indigo-500/15 px-2.5 py-1 text-2xs font-semibold text-indigo-200"
                        >
                          Post →
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop Scorecard Table */}
            <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[760px]">
              <thead className="border-b border-zinc-800/80 bg-zinc-950/50 text-2xs text-zinc-400">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">Project / Brand</th>
                  <th className="px-3 py-2.5 font-semibold">Platforms</th>
                  <th className="px-3 py-2.5 font-semibold">Live Views</th>
                  <th className="px-3 py-2.5 font-semibold">7-Day Streak</th>
                  <th className="px-3 py-2.5 font-semibold">Last Upload</th>
                  <th className="px-3 py-2.5 font-semibold">Next Scheduled</th>
                  <th className="px-4 py-2.5 text-right font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/70">
                {projectCards.map((pc) => {
                  const gapCls =
                    pc.gapDays == null
                      ? "text-zinc-500"
                      : pc.gapDays < 2
                      ? "text-emerald-300"
                      : pc.gapDays < 4
                      ? "text-amber-300"
                      : "text-red-400";
                  const barW = Math.round(
                    (pc.combinedViews / maxProjectViews) * 100
                  );
                  return (
                    <tr
                      key={pc.id}
                      className="hover:bg-zinc-900/90 transition"
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <span
                            className="h-2.5 w-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: pc.color }}
                          />
                          <div className="min-w-0">
                            <p className="font-bold text-zinc-100 truncate max-w-[170px]">
                              {pc.name}
                            </p>
                            {pc.ytSubs > 0 && (
                              <p className="text-3xs text-zinc-500">
                                {vfmt(pc.ytSubs)} subs
                              </p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex flex-wrap gap-1">
                          {pc.accounts.map((a) => (
                            <span
                              key={a.id}
                              title={`@${a.username || a.fullname}`}
                              className={`rounded-full border px-1.5 py-0.5 text-3xs font-semibold ${platBadge(
                                a.platform
                              )}`}
                            >
                              {platShort(a.platform)}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="px-3 py-3">
                        <div className="space-y-1 min-w-[130px]">
                          <div className="flex items-center gap-1.5 tabular-nums">
                            <span className="font-bold text-zinc-100">
                              {vfmt(pc.combinedViews)}
                            </span>
                            <Eye className="h-3 w-3 text-zinc-400" />
                            <span className="text-3xs text-zinc-500">
                              {[
                                pc.ytViews > 0 ? `YT ${vfmt(pc.ytViews)}` : "",
                                pc.fbViews != null ? `FB ${vfmt(pc.fbViews)}` : "",
                                pc.igViews != null ? `IG ${vfmt(pc.igViews)}` : "",
                              ]
                                .filter(Boolean)
                                .join(" · ")}
                            </span>
                          </div>
                          <div className="h-1.5 w-28 rounded-full bg-zinc-950 overflow-hidden">
                            <div
                              className="h-full rounded-full bg-indigo-500"
                              style={{ width: `${Math.max(barW, pc.combinedViews > 0 ? 4 : 0)}%` }}
                            />
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-3">
                        <div
                          className="flex items-center gap-1"
                          title="Last 7 days posting streak (left = 6 days ago, right = today)"
                        >
                          {pc.streak7.map((hit, i) => (
                            <span
                              key={i}
                              className={`h-2.5 w-2.5 rounded-sm ${
                                hit
                                  ? "bg-emerald-500 shadow-sm shadow-emerald-500/40"
                                  : "bg-zinc-850"
                              }`}
                            />
                          ))}
                        </div>
                      </td>
                      <td className={`px-3 py-3 font-semibold ${gapCls}`}>
                        {pc.lastUpload ? agoEn(pc.lastUpload) : "Never"}
                      </td>
                      <td className="px-3 py-3">
                        {pc.nextPost?.scheduledTime ? (
                          <span className="text-sky-300 font-medium">
                            {untilEn(pc.nextPost.scheduledTime)} ({pc.schedCount})
                          </span>
                        ) : (
                          <span className="text-zinc-500">None</span>
                        )}
                        {pc.approvalCount > 0 && (
                          <span className="ml-1.5 rounded bg-amber-500/20 px-1.5 py-0.5 text-3xs font-bold text-amber-300">
                            {pc.approvalCount} approve
                          </span>
                        )}
                        {pc.failCount > 0 && (
                          <span className="ml-1.5 rounded bg-red-500/20 px-1.5 py-0.5 text-3xs font-bold text-red-300">
                            {pc.failCount} fail
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {pc.id !== "__unassigned__" && (
                          <button
                            type="button"
                            onClick={() => {
                              onSelectProject(pc.id);
                              onNavigateTab("compose");
                            }}
                            className="rounded-lg border border-indigo-500/35 bg-indigo-500/15 px-2.5 py-1 text-2xs font-semibold text-indigo-200 hover:bg-indigo-500/25"
                          >
                            Post →
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          </>
        )}
      </div>

      {/* 3-TAB LIVE ACTIVITY FEED (WITH THUMBNAILS!) */}
      <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-xl border border-zinc-800 bg-zinc-950 p-1 gap-1">
            <button
              type="button"
              onClick={() => setFeedTab("uploaded")}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                feedTab === "uploaded"
                  ? "bg-indigo-600 text-white"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              Uploaded ({recentUploads.length})
            </button>
            <button
              type="button"
              onClick={() => setFeedTab("gap")}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                feedTab === "gap"
                  ? "bg-indigo-600 text-white"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              Upload Gap ({gapSorted.length})
            </button>
            <button
              type="button"
              onClick={() => setFeedTab("schedule")}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                feedTab === "schedule"
                  ? "bg-indigo-600 text-white"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              Scheduled ({scheduledUpcoming.length})
            </button>
          </div>
          <span className="text-2xs text-zinc-500">
            {analyticsLoading
              ? "Updating live views..."
              : "Live YT + IG + FB views (0 credits)"}
          </span>
        </div>

        {/* Uploaded Tab with Thumbnails */}
        {feedTab === "uploaded" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {recentUploads.length === 0 ? (
              <p className="md:col-span-2 text-xs text-zinc-500 py-6 text-center">
                No uploads in the last 14 days. Click &ldquo;Refresh Live&rdquo; to sync live posts.
              </p>
            ) : (
              recentUploads.map((item) => (
                <PublishedPostCard
                  key={item.key}
                  name={item.groupName}
                  color={item.groupColor}
                  title={item.title}
                  thumbnail={item.thumbnail}
                  shape={item.shape}
                  time={agoEn(item.at)}
                  timeTitle={new Date(item.at).toLocaleString()}
                  platforms={item.platforms}
                />
              ))
            )}
          </div>
        )}

        {/* Upload Gap Tab */}
        {feedTab === "gap" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {gapSorted.map((g) => (
              <div
                key={g.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-zinc-800 bg-zinc-950/70 p-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: g.color }}
                    />
                    <p className="text-sm font-semibold text-zinc-100 truncate">
                      {g.name}
                    </p>
                  </div>
                  <p className="text-2xs text-zinc-400 mt-0.5">
                    Last upload: {g.lastUpload ? agoEn(g.lastUpload) : "Never"} ·{" "}
                    {g.nextPost?.scheduledTime
                      ? `Next ${untilEn(g.nextPost.scheduledTime)}`
                      : "Nothing scheduled"}
                  </p>
                </div>
                <span
                  className={`shrink-0 rounded-lg px-2.5 py-1 text-xs font-bold ${
                    g.gapDays == null || g.gapDays >= 4
                      ? "bg-red-500/15 text-red-300"
                      : g.gapDays >= 2
                      ? "bg-amber-500/15 text-amber-300"
                      : "bg-emerald-500/15 text-emerald-300"
                  }`}
                >
                  {g.gapDays == null
                    ? "—"
                    : g.gapDays < 1
                    ? `${Math.max(1, Math.round(g.gapDays * 24))}h`
                    : `${Math.floor(g.gapDays)}d`}
                </span>
              </div>
            ))}
          </div>
        )}

        {/* Upcoming Schedule Tab */}
        {feedTab === "schedule" && (
          <div className="space-y-2.5">
            {scheduledUpcoming.length === 0 ? (
              <p className="text-xs text-zinc-500 py-6 text-center">
                No upcoming scheduled posts.
              </p>
            ) : (
              scheduledUpcoming.slice(0, 15).map((p) => {
                const acc = accountById.get(p.accountId);
                const proj = acc?.projectId
                  ? projectById.get(acc.projectId)
                  : null;
                const busy = Boolean(publishingIds[p.id]);
                return (
                  <div
                    key={p.id}
                    className="flex items-center gap-3 rounded-xl border border-zinc-800 bg-zinc-950/70 p-3"
                  >
                    <div className="w-16 shrink-0 rounded-lg bg-indigo-500/10 border border-indigo-500/20 py-1.5 text-center">
                      <p className="text-xs font-bold text-indigo-300 leading-tight">
                        {p.scheduledTime ? timeShort(p.scheduledTime) : "—"}
                      </p>
                      <p className="text-3xs text-indigo-400/70">
                        {p.scheduledTime
                          ? dayLabel(p.scheduledTime).split("·")[0].trim()
                          : ""}
                      </p>
                    </div>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-sm font-bold text-zinc-100 truncate">
                          {proj?.name || acc?.fullname || acc?.username || "Account"}
                        </span>
                        <span className="text-2xs text-zinc-400 shrink-0 inline-flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {untilEn(p.scheduledTime)}
                        </span>
                      </div>
                      <p className="text-xs text-zinc-300 line-clamp-1">
                        {p.target?.title || p.text || "(Scheduled media)"}
                      </p>
                      <div className="flex items-center gap-2">
                        <span
                          className={`rounded-full border px-2 py-0.5 text-3xs font-semibold ${platBadge(
                            p.platform
                          )}`}
                        >
                          {platShort(p.platform)}
                        </span>
                        {p.status === "pending_approval" ? (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => onApprovePost(p.id, false, p.platform)}
                            className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2.5 py-0.5 text-3xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                          >
                            {busy ? (
                              <Loader2 className="h-2.5 w-2.5 animate-spin" />
                            ) : (
                              <Check className="h-2.5 w-2.5" />
                            )}
                            Approve Now
                          </button>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-3xs text-emerald-400">
                            <CheckCircle2 className="h-3 w-3" /> Ready
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>
    </div>
  );
}
