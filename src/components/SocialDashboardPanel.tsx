"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import {
  BarChart3,
  Check,
  CheckCircle2,
  Clock,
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
} from "lucide-react";
import { gained, requestGrowth, weekAgo, type GrowthData } from "@/components/growthData";
import { PlatformTotals } from "@/components/PlatformTotals";
import { PlatformViews, type PlatformViewGroup } from "@/components/PlatformViews";
import PublishedPostCard from "@/components/PublishedPostCard";
import { ScreenHead, StatStrip } from "@/components/ScreenParts";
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
  /** Set when YouTube could not be read, so the counts above are not real zeros. */
  error?: string;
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
  error?: string;
  /** Views of the recent posts below. */
  totalViews: number | null;
  /** Views of every post FlowCrisp has seen; never goes down. */
  trackedViews: number | null;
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
      className="group flex w-full min-w-0 flex-col overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/70 transition hover:border-indigo-500/50"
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

const accountViews = (sa: SocialAccountMetric) => sa.trackedViews ?? sa.totalViews;

/** One line per platform. YouTube counts stay per channel here. */
function ProjectViews({
  project,
}: {
  project: {
    ytChannels: YtChannelMetric[];
    igViews: number | null;
    fbViews: number | null;
  };
}) {
  const rows = [
    ...project.ytChannels.filter((ch) => !ch.error).map((ch) => ({
      key: ch.accountId,
      platform: "youtube",
      views: ch.totalViews || 0,
      hint: `${ch.title}: lifetime views on YouTube`,
    })),
    ...(project.fbViews != null
      ? [
          {
            key: "facebook",
            platform: "facebook",
            views: project.fbViews,
            hint: "Views of the Facebook posts FlowCrisp has seen",
          },
        ]
      : []),
    ...(project.igViews != null
      ? [
          {
            key: "instagram",
            platform: "instagram",
            views: project.igViews,
            hint: "Views of the Instagram posts FlowCrisp has seen",
          },
        ]
      : []),
  ];
  if (rows.length === 0) {
    return <span className="text-2xs text-zinc-500">No views yet</span>;
  }
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs tabular-nums">
      {rows.map((row) => (
        <span
          key={row.key}
          title={row.hint}
          className="inline-flex items-baseline gap-1"
        >
          <span className="text-3xs text-zinc-500">{platShort(row.platform)}</span>
          <span className="font-bold text-zinc-100">{vfmt(row.views)}</span>
        </span>
      ))}
    </div>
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
  openRequests,
  channelAlerts,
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
    tab: "needs-you" | "compose" | "queue" | "calendar" | "comments" | "ig-dms" | "analytics" | "accounts"
  ) => void;
  onOpenConnect: () => void;
  /** Open approvals and to-dos on the content board */
  openRequests: number;
  channelAlerts: ReactNode;
}) {
  const [allUploads, setAllUploads] = useState(false);
  const [allProjects, setAllProjects] = useState(false);
  const [feedTab, setFeedTab] = useState<"uploaded" | "schedule">("uploaded");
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

  const [growth, setGrowth] = useState<GrowthData | null>(null);
  useEffect(() => {
    requestGrowth().then(setGrowth).catch(() => {});
  }, []);

  // One total per platform. Platforms are never added to each other.
  const pointsOf = (accountId: string) => growth?.accounts[accountId] || [];
  const metaGroup = (platform: "facebook" | "instagram", name: string, unit: string): PlatformViewGroup => {
    const rows = socialAnalytics
      .filter((sa) => sa.platform === platform)
      .map((sa) => ({ ...sa, now: accountViews(sa), points: pointsOf(sa.accountId) }));
    return {
      platform,
      name,
      size: `${rows.length} ${unit}${rows.length === 1 ? "" : "s"}`,
      accounts: accounts.filter((a) => a.platform === platform).length,
      meaning: `Views of every ${name} post FlowCrisp has seen on your ${unit}s`,
      total: rows.some((r) => r.now != null) ? rows.reduce((sum, r) => sum + (r.now || 0), 0) : null,
      progress: gained(rows),
      rows: rows.map((r) => ({
        id: r.accountId,
        name: accountById.get(r.accountId)?.fullname || `@${r.username}`,
        note: `${vfmt(r.totalLikes)} likes`,
        progress: gained([r]),
        views: r.now,
        error: r.now == null ? r.error : undefined,
      })),
    };
  };

  const ytAccounts = accounts.filter((a) => a.platform === "youtube");
  const ytOwn = new Set(growth?.youtubeOwnChannels);
  // One channel needs no adding up, so it needs no confirmation either
  const ytMayAdd = ytAccounts.length === 1 || ytAccounts.every((a) => ytOwn.has(a.id));
  const ytLoaded = youtubeChannels
    .filter((ch) => !ch.error)
    .map((ch) => ({ now: ch.totalViews || 0, points: pointsOf(ch.accountId) }));
  const saveOwnChannels = async (ids: string[], saveHistory = false) =>
    setGrowth(
      await requestGrowth({ youtubeOwnChannels: ids, ...(saveHistory ? { youtubeHistory: true } : {}) })
    );
  const viewGroups: PlatformViewGroup[] = [
    metaGroup("instagram", "Instagram", "account"),
    metaGroup("facebook", "Facebook", "page"),
    {
      platform: "youtube",
      name: "YouTube",
      size:
        `${youtubeChannels.length} channel${youtubeChannels.length === 1 ? "" : "s"} · ` +
        (ytLoaded.length < youtubeChannels.length
          ? `${youtubeChannels.length - ytLoaded.length} not loaded`
          : "lifetime"),
      accounts: ytAccounts.length,
      meaning: "Lifetime views of your channels, as YouTube reports them",
      total:
        ytMayAdd && ytLoaded.length > 0
          ? ytLoaded.reduce((sum, ch) => sum + ch.now, 0)
          : ytMayAdd || !growth
          ? null
          : undefined,
      progress: ytMayAdd ? weekAgo(ytLoaded) : null,
      addedUp:
        ytMayAdd && ytAccounts.length > 1
          ? { onHide: () => void saveOwnChannels([]).catch(() => {}) }
          : undefined,
      rows: youtubeChannels.map((ch) => ({
        id: ch.accountId,
        name: ch.title,
        note: `${vfmt(ch.subscribers || 0)} subs`,
        views: ch.totalViews || 0,
        error: ch.error,
      })),
    },
  ];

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
      ig: number;
      fb: number;
    }> = [];
    const byKey = new Map<string, { uploads: number; ig: number; fb: number }>();
    for (let i = 13; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400000);
      const k = dayKey(d.toISOString());
      const lbl = d.toLocaleDateString(undefined, {
        day: "numeric",
        month: "short",
      });
      days.push({ key: k, label: lbl, dayNum: String(d.getDate()), uploads: 0, ig: 0, fb: 0 });
      byKey.set(k, { uploads: 0, ig: 0, fb: 0 });
    }
    const seen = new Set<string>();
    const track = (id: string, iso: string, platform?: "instagram" | "facebook", views = 0) => {
      if (seen.has(id)) return;
      seen.add(id);
      const bucket = byKey.get(dayKey(iso));
      if (bucket) {
        bucket.uploads += 1;
        if (platform) bucket[platform === "instagram" ? "ig" : "fb"] += views;
      }
    };
    for (const ch of youtubeChannels) {
      for (const v of ch.videos || []) track(`yt-${v.id}`, v.publishedAt);
    }
    for (const sa of socialAnalytics) {
      for (const p of sa.posts || [])
        track(`${sa.platform}-${p.id}`, p.publishedAt, sa.platform, p.viewCount || 0);
    }
    for (const p of posts) {
      if (p.status === "published") {
        track(`fc-${p.id}`, p.publishedAt || p.scheduledTime || p.createdAt);
      }
    }
    return days.map((d) => ({ ...d, ...byKey.get(d.key)! }));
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

      const ytChannels: YtChannelMetric[] = [];
      let igViews: number | null = null;
      let fbViews: number | null = null;
      for (const a of g.accounts) {
        const yt = ytByAccId.get(a.id);
        if (yt) ytChannels.push(yt);
        const sa = socByAccId.get(a.id);
        const views = sa && accountViews(sa);
        if (sa && views != null) {
          if (sa.platform === "instagram") igViews = (igViews || 0) + views;
          if (sa.platform === "facebook") fbViews = (fbViews || 0) + views;
        }
      }

      return {
        ...g,
        lastUpload,
        gapDays,
        streak7,
        nextPost,
        schedCount,
        approvalCount,
        failCount,
        ytChannels,
        igViews,
        fbViews,
      };
    });
  }, [projects, accounts, posts, projectById, ytByAccId, socByAccId, last7Keys]);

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

  const actionCount = pendingApproval.length + failedRecent.length + openRequests;
  const ytCount = accounts.filter((a) => a.platform === "youtube").length;
  const igCount = accounts.filter((a) => a.platform === "instagram").length;
  const fbCount = accounts.filter((a) => a.platform === "facebook").length;

  const maxDailyUploads = Math.max(1, ...daily14.map((d) => d.uploads));
  const total14 = {
    uploads: daily14.reduce((s, d) => s + d.uploads, 0),
    ig: daily14.reduce((s, d) => s + d.ig, 0),
    fb: daily14.reduce((s, d) => s + d.fb, 0),
  };
  const activityText = (d: { uploads: number; ig: number; fb: number }) =>
    `${d.uploads} upload${d.uploads === 1 ? "" : "s"} · their views: Instagram ${vfmt(d.ig)}, Facebook ${vfmt(d.fb)}`;

  return (
    <div className="space-y-4 sm:space-y-5">
      <ScreenHead
        title="Social Dashboard"
        text={`${projects.length} projects · ${accounts.length} accounts (${ytCount} YT · ${igCount} IG · ${fbCount} FB)`}
      >
        <button
          type="button"
          onClick={() => onNavigateTab("compose")}
          className="inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700 sm:order-3 sm:flex-none"
        >
          <Send className="h-3.5 w-3.5" /> New post
        </button>
        <button
          type="button"
          onClick={onOpenConnect}
          className="inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-zinc-700 bg-zinc-900 px-3.5 py-2 text-xs font-semibold text-zinc-200 transition hover:bg-zinc-850 sm:order-2 sm:flex-none"
        >
          <Plus className="h-3.5 w-3.5" /> Connect
        </button>
        <button
          type="button"
          onClick={onRefreshLive}
          disabled={analyticsLoading}
          className="inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-zinc-700 bg-zinc-900 px-3.5 py-2 text-xs font-semibold text-zinc-200 transition hover:bg-zinc-850 disabled:opacity-50 sm:order-1 sm:flex-none"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${analyticsLoading ? "animate-spin" : ""}`} />
          {analyticsLoading ? "Loading" : "Refresh"}
        </button>
      </ScreenHead>

      <StatStrip
        items={[
          {
            label: "Needs you",
            value: actionCount,
            tone: actionCount > 0 ? "text-amber-300" : undefined,
            hint: `${pendingApproval.length + openRequests} to answer · ${failedRecent.length} failed`,
            onClick: () => onNavigateTab("needs-you"),
          },
          {
            label: "Scheduled",
            value: scheduledUpcoming.length,
            hint: scheduledUpcoming[0]?.scheduledTime
              ? `Next ${untilEn(scheduledUpcoming[0].scheduledTime)}`
              : "Nothing planned",
            onClick: () => onNavigateTab("queue"),
          },
          { label: "Posted 7d", value: published7d.length, hint: "Through FlowCrisp, last 7 days" },
        ]}
      />

      <PlatformTotals
        groups={viewGroups}
        youtubeHistory={growth?.youtubeHistory ?? true}
        onConfirmYouTube={(saveHistory) => saveOwnChannels(ytAccounts.map((a) => a.id), saveHistory)}
        onOpenGrowth={() => onNavigateTab("analytics")}
      />

      {channelAlerts}

      {/* 1-CLICK ACTION CENTER (INLINE APPROVE & RETRY) */}
      {(pendingApproval.length > 0 || failedRecent.length > 0) && (
        <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-3 space-y-2 sm:p-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="flex items-center gap-1.5 text-sm font-bold text-zinc-100">
              <Sparkles className="h-4 w-4 text-amber-400" /> Quick actions
              <span className="font-medium text-zinc-500">{pendingApproval.length + failedRecent.length}</span>
            </h3>
            <button
              type="button"
              onClick={() => onNavigateTab("needs-you")}
              className="text-xs font-semibold text-indigo-300 hover:text-indigo-200"
            >
              See all
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-4 divide-y divide-zinc-800 lg:divide-y-0">
            {pendingApproval.slice(0, 4).map((p) => {
              const acc = accountById.get(p.accountId);
              const proj = acc?.projectId ? projectById.get(acc.projectId) : null;
              const busy = Boolean(publishingIds[p.id]);
              return (
                <div
                  key={p.id}
                  className="flex items-center justify-between gap-2.5 py-2"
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
                    <p className="text-xs text-zinc-400 truncate mt-0.5">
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
                  className="flex items-center justify-between gap-2.5 py-2"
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
                    <p className="text-xs text-zinc-400 truncate mt-0.5">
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
                    className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 text-2xs font-semibold text-zinc-200 hover:bg-zinc-850 disabled:opacity-50 shrink-0"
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
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Flame className="h-4 w-4 text-orange-400" />
            <h3 className="text-sm font-bold text-zinc-100">
              Top posts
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
                  className={`no-scrollbar -mx-4 flex snap-x scroll-px-4 gap-2.5 overflow-x-auto px-4 sm:mx-0 sm:grid sm:gap-3 sm:px-0 ${
                    group.shape === "long" ? "sm:grid-cols-2 lg:grid-cols-3" : "sm:grid-cols-3 lg:grid-cols-6"
                  }`}
                >
                  {group.items.map((item, idx) => (
                    <div
                      key={item.id}
                      className={`flex shrink-0 snap-start sm:w-auto ${
                        group.shape === "long" ? "w-[58vw]" : "w-[36vw]"
                      }`}
                    >
                      <TopPostCard item={item} rank={idx + 1} />
                    </div>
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
        <div className="lg:col-span-5 rounded-xl border border-zinc-800 bg-zinc-900 p-3 sm:p-4">
          <h3 className="mb-2.5 flex items-center gap-2 text-sm font-bold text-zinc-100">
            <BarChart3 className="h-4 w-4 text-indigo-400" /> Views by platform
          </h3>
          <PlatformViews groups={viewGroups} />
        </div>

        {/* 14-Day Posting & Views Activity Bar Chart */}
        <div className="lg:col-span-7 rounded-xl border border-zinc-800 bg-zinc-900 p-3 sm:p-4 flex flex-col justify-between space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-zinc-100">
                Uploads, last 14 days
              </h3>
              <p className="text-2xs text-zinc-400">
                {hoveredDay != null && daily14[hoveredDay]
                  ? `${daily14[hoveredDay].label}: ${activityText(daily14[hoveredDay])}`
                  : activityText(total14)}
              </p>
            </div>
          </div>

          <div className="h-28 sm:h-44 lg:h-64 flex items-end gap-1 sm:gap-1.5 pt-1">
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
                  onClick={() => setHoveredDay(idx)}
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
      <div className="rounded-xl border border-zinc-800 bg-zinc-900 overflow-hidden">
        <div className="border-b border-zinc-800 px-3 py-2.5 sm:px-4 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <FolderKanban className="h-4 w-4 text-indigo-400" />
            <h3 className="text-sm font-bold text-zinc-100">
              Projects <span className="font-medium text-zinc-500">{projectCards.length}</span>
            </h3>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab("accounts")}
            className="text-xs text-indigo-400 hover:text-indigo-300 font-medium"
          >
            Manage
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
              {(allProjects ? projectCards : projectCards.slice(0, 8)).map((pc) => {
                const gapCls =
                  pc.gapDays == null
                    ? "text-zinc-500"
                    : pc.gapDays < 2
                    ? "text-emerald-300"
                    : pc.gapDays < 4
                    ? "text-amber-300"
                    : "text-red-400";
                return (
                  <div key={pc.id} className="flex items-center gap-2.5 px-3 py-2">
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span
                          className="h-2 w-2 shrink-0 rounded-full"
                          style={{ backgroundColor: pc.color }}
                        />
                        <p className="min-w-0 truncate text-xs font-bold text-zinc-100">{pc.name}</p>
                        <span className={`ml-auto shrink-0 text-2xs font-medium ${gapCls}`}>
                          {pc.lastUpload ? agoEn(pc.lastUpload) : "No upload"}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2 pl-4">
                        <ProjectViews project={pc} />
                        <span className="flex shrink-0 items-center gap-0.5" title="Last 7 days, today on the right">
                          {pc.streak7.map((hit, i) => (
                            <span
                              key={i}
                              className={`h-2 w-2 rounded-sm ${hit ? "bg-emerald-500" : "bg-zinc-800"}`}
                            />
                          ))}
                        </span>
                      </div>
                      {(pc.nextPost?.scheduledTime || pc.approvalCount > 0 || pc.failCount > 0) && (
                        <p className="flex flex-wrap gap-x-2 pl-4 text-3xs font-semibold">
                          {pc.nextPost?.scheduledTime && (
                            <span className="text-sky-300">
                              Next {untilEn(pc.nextPost.scheduledTime)} ({pc.schedCount})
                            </span>
                          )}
                          {pc.approvalCount > 0 && <span className="text-amber-300">{pc.approvalCount} to approve</span>}
                          {pc.failCount > 0 && <span className="text-red-300">{pc.failCount} failed</span>}
                        </p>
                      )}
                    </div>
                    {pc.id !== "__unassigned__" && (
                      <button
                        type="button"
                        aria-label={`New post for ${pc.name}`}
                        onClick={() => {
                          onSelectProject(pc.id);
                          onNavigateTab("compose");
                        }}
                        className="shrink-0 rounded-lg border border-zinc-700 p-2 text-zinc-300 hover:bg-zinc-850"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                );
              })}
              {projectCards.length > 8 && (
                <button
                  type="button"
                  onClick={() => setAllProjects((v) => !v)}
                  className="w-full py-2 text-2xs font-semibold text-indigo-300 hover:text-indigo-200"
                >
                  {allProjects ? "Show fewer" : `Show all ${projectCards.length}`}
                </button>
              )}
            </div>

            {/* Desktop Scorecard Table */}
            <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[760px]">
              <thead className="border-b border-zinc-800/80 bg-zinc-950/50 text-2xs text-zinc-400">
                <tr>
                  <th className="px-4 py-2.5 font-semibold">Project / Brand</th>
                  <th className="px-3 py-2.5 font-semibold">Platforms</th>
                  <th className="px-3 py-2.5 font-semibold">Views by Platform</th>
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
                            {pc.ytChannels.length === 1 && !pc.ytChannels[0].error && (
                              <p className="text-3xs text-zinc-500">
                                {vfmt(pc.ytChannels[0].subscribers || 0)} subs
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
                        <ProjectViews project={pc} />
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

      {/* LIVE ACTIVITY FEED (WITH THUMBNAILS!) */}
      <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-3 space-y-2.5 sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-lg border border-zinc-800 bg-zinc-950 p-0.5 gap-0.5">
            <button
              type="button"
              onClick={() => setFeedTab("uploaded")}
              className={`rounded-md px-2.5 py-1 text-2xs font-semibold transition ${
                feedTab === "uploaded"
                  ? "bg-indigo-600 text-white"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              Uploaded ({recentUploads.length})
            </button>
            <button
              type="button"
              onClick={() => setFeedTab("schedule")}
              className={`rounded-md px-2.5 py-1 text-2xs font-semibold transition ${
                feedTab === "schedule"
                  ? "bg-indigo-600 text-white"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              Scheduled ({scheduledUpcoming.length})
            </button>
          </div>
          {analyticsLoading && <span className="text-2xs text-zinc-500">Loading...</span>}
        </div>

        {/* Uploaded Tab with Thumbnails */}
        {feedTab === "uploaded" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {recentUploads.length === 0 ? (
              <p className="md:col-span-2 text-xs text-zinc-500 py-6 text-center">
                No uploads in the last 14 days. Click &ldquo;Refresh Live&rdquo; to sync live posts.
              </p>
            ) : (
              recentUploads.slice(0, allUploads ? undefined : 6).map((item) => (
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

        {feedTab === "uploaded" && recentUploads.length > 6 && (
          <button
            type="button"
            onClick={() => setAllUploads((v) => !v)}
            className="w-full rounded-lg border border-zinc-800 py-1.5 text-2xs font-semibold text-zinc-300 hover:bg-zinc-850"
          >
            {allUploads ? "Show fewer" : `Show all ${recentUploads.length}`}
          </button>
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
                    className="flex items-center gap-2.5 rounded-xl border border-zinc-800 bg-zinc-950/60 p-2"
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
