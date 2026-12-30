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
  const viralItems = useMemo(() => {
    type ViralCard = {
      id: string;
      platform: "youtube" | "instagram" | "facebook";
      groupName: string;
      groupColor: string;
      title: string;
      thumbnail: string | null;
      url: string;
      publishedAt: string;
      views: number;
      likes: number;
      comments: number;
    };
    const items: ViralCard[] = [];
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
          thumbnail: v.thumbnail || `https://i.ytimg.com/vi/${v.id}/mqdefault.jpg`,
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
          thumbnail: p.thumbnailUrl || null,
          url: p.url,
          publishedAt: p.publishedAt,
          views: p.viewCount ?? 0,
          likes: p.likeCount || 0,
          comments: p.commentCount || 0,
        });
      }
    }

    return items
      .filter((x) => (viralFilter === "all" ? true : x.platform === viralFilter))
      .sort((a, b) => b.views - a.views || b.likes - a.likes)
      .slice(0, 6);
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

  // Combined "Recently Uploaded" feed with thumbnails + per-platform live views!
  const recentUploads = useMemo(() => {
    type PlatEntry = { views: number | null; url: string | null };
    type UpRow = {
      key: string;
      groupName: string;
      groupColor: string;
      title: string;
      thumbnail: string | null;
      at: string;
      platforms: Record<string, PlatEntry>;
    };
    const map = new Map<string, UpRow>();
    const cutoff = Date.now() - 14 * 86400000;

    const addItem = (
      accountId: string,
      platform: string,
      title: string,
      at: string,
      views: number | null,
      url: string | null,
      thumbnail: string | null
    ) => {
      const ts = new Date(at).getTime();
      if (Number.isNaN(ts) || ts < cutoff) return;
      const acc = accountById.get(accountId);
      const proj = acc?.projectId ? projectById.get(acc.projectId) : null;
      const groupId = proj ? proj.id : accountId;
      const groupName = proj
        ? proj.name
        : acc?.fullname || acc?.username || "Account";
      const groupColor = proj?.color || "#6366f1";
      const norm = (title || "")
        .toLowerCase()
        .replace(/#\w+/g, "")
        .replace(/[^a-z0-9]+/g, " ")
        .trim()
        .slice(0, 32);
      const key =
        groupId +
        "|" +
        (norm.length >= 10
          ? norm + "|" + dayKey(at)
          : String(Math.floor(ts / 60000)));

      const existing = map.get(key) || {
        key,
        groupName,
        groupColor,
        title: title || "Published post",
        thumbnail,
        at,
        platforms: {},
      };
      if (new Date(at).getTime() > new Date(existing.at).getTime()) {
        existing.at = at;
      }
      if (title && title.length < existing.title.length) {
        existing.title = title;
      }
      if (thumbnail && (!existing.thumbnail || platform === "youtube")) {
        existing.thumbnail = thumbnail;
      }
      const prev = existing.platforms[platform] || { views: null, url: null };
      existing.platforms[platform] = {
        views:
          views != null
            ? prev.views == null
              ? views
              : Math.max(prev.views, views)
            : prev.views,
        url: prev.url || url,
      };
      map.set(key, existing);
    };

    for (const ch of youtubeChannels) {
      for (const v of ch.videos || []) {
        addItem(
          ch.accountId,
          "youtube",
          v.title,
          v.publishedAt,
          v.views,
          v.url,
          v.thumbnail || `https://i.ytimg.com/vi/${v.id}/mqdefault.jpg`
        );
      }
    }
    for (const sa of socialAnalytics) {
      for (const p of sa.posts || []) {
        addItem(
          sa.accountId,
          sa.platform,
          p.title,
          p.publishedAt,
          p.viewCount,
          p.url,
          p.thumbnailUrl || null
        );
      }
    }
    for (const p of posts) {
      if (p.status !== "published") continue;
      addItem(
        p.accountId,
        p.platform,
        (p.target?.title || p.text || "").slice(0, 90),
        p.publishedAt || p.scheduledTime || p.createdAt,
        null,
        p.publicUrl,
        null
      );
    }

    return Array.from(map.values())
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
      <div className="relative overflow-hidden rounded-2xl border border-indigo-500/25 bg-gradient-to-br from-indigo-950/50 via-zinc-900/90 to-zinc-950 p-5 sm:p-6">
        <div className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full bg-indigo-500/15 blur-3xl" />
        <div className="relative flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Live Multi-Platform Command Center · 0 Credits
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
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
              className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-700/80 bg-zinc-900/90 px-3.5 py-2 text-xs font-medium text-zinc-100 hover:bg-zinc-800 disabled:opacity-50 transition"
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
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-lg shadow-indigo-600/20 hover:bg-indigo-500 transition"
            >
              <Send className="h-3.5 w-3.5" /> New Post
            </button>
          </div>
        </div>

        {/* Hero KPI Row */}
        <div className="relative mt-5 grid grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="rounded-xl border border-white/10 bg-zinc-950/60 p-3.5 backdrop-blur">
            <p className="text-[11px] font-medium text-zinc-400 flex items-center gap-1">
              <Eye className="h-3.5 w-3.5 text-indigo-400" /> Recent Live Views
            </p>
            <p className="mt-1 text-2xl font-bold text-white tabular-nums">
              {vfmt(platformTotals.grandViews)}
            </p>
            <p className="mt-0.5 text-[11px] text-zinc-500">
              YT {vfmt(platformTotals.yt.views)} · FB {vfmt(platformTotals.fb.views)} · IG {vfmt(platformTotals.ig.views)}
            </p>
          </div>

          <div className="rounded-xl border border-white/10 bg-zinc-950/60 p-3.5 backdrop-blur">
            <p className="text-[11px] font-medium text-zinc-400 flex items-center gap-1">
              <Heart className="h-3.5 w-3.5 text-pink-400" /> Engagement (Recent)
            </p>
            <p className="mt-1 text-2xl font-bold text-pink-300 tabular-nums">
              {vfmt(platformTotals.grandLikes)}
            </p>
            <p className="mt-0.5 text-[11px] text-zinc-500">
              Likes · {vfmt(platformTotals.grandComments)} comments
            </p>
          </div>

          <div className="rounded-xl border border-white/10 bg-zinc-950/60 p-3.5 backdrop-blur">
            <p className="text-[11px] font-medium text-zinc-400 flex items-center gap-1">
              <Zap className="h-3.5 w-3.5 text-emerald-400" /> Published (7d)
            </p>
            <p className="mt-1 text-2xl font-bold text-emerald-300 tabular-nums">
              {published7d.length}
            </p>
            <p className="mt-0.5 text-[11px] text-zinc-500">
              {total14Uploads} in last 14 days
            </p>
          </div>

          <div className="rounded-xl border border-white/10 bg-zinc-950/60 p-3.5 backdrop-blur">
            <p className="text-[11px] font-medium text-zinc-400 flex items-center gap-1">
              <CalendarClock className="h-3.5 w-3.5 text-sky-400" /> Scheduled Queue
            </p>
            <p className="mt-1 text-2xl font-bold text-sky-300 tabular-nums">
              {scheduledUpcoming.length}
            </p>
            <p className="mt-0.5 text-[11px] text-zinc-500">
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
            <p className="text-[11px] font-medium text-zinc-300 flex items-center gap-1">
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
            <p className="mt-0.5 text-[11px] text-zinc-400">
              {pendingApproval.length} approve · {failedRecent.length} failed
            </p>
          </div>
        </div>
      </div>

      {/* 1-CLICK ACTION CENTER (INLINE APPROVE & RETRY) */}
      {(pendingApproval.length > 0 || failedRecent.length > 0) && (
        <div className="rounded-2xl border border-amber-500/30 bg-gradient-to-r from-amber-500/[0.08] via-zinc-900/90 to-red-500/[0.06] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-amber-400" />
              <h3 className="text-sm font-bold text-white">
                1-Click Action Center
              </h3>
              <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold text-amber-200">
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
                        className={`rounded-full border px-1.5 py-0.5 text-[10px] font-semibold ${platBadge(
                          p.platform
                        )}`}
                      >
                        {platShort(p.platform)}
                      </span>
                      <span className="text-xs font-semibold text-white truncate">
                        {proj?.name || acc?.fullname || acc?.username || "Account"}
                      </span>
                      {p.scheduledTime && (
                        <span className="text-[10px] text-amber-300/80 shrink-0">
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
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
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
                      className="inline-flex items-center gap-1 rounded-lg border border-indigo-500/40 bg-indigo-500/15 px-2.5 py-1.5 text-[11px] font-semibold text-indigo-200 hover:bg-indigo-500/25 disabled:opacity-50"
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
                      <span className="rounded-full bg-red-500/20 border border-red-500/30 px-1.5 py-0.5 text-[10px] font-semibold text-red-300">
                        FAILED · {platShort(p.platform)}
                      </span>
                      <span className="text-xs font-semibold text-white truncate">
                        {proj?.name || acc?.fullname || acc?.username || "Account"}
                      </span>
                    </div>
                    <p className="text-xs text-zinc-300 truncate mt-1">
                      {p.target?.title || p.text}
                    </p>
                    {p.errorMessage && (
                      <p className="text-[10px] text-red-400/90 truncate mt-0.5">
                        {p.errorMessage}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => onRetryPost(p.id, p.platform)}
                    className="inline-flex items-center gap-1 rounded-lg bg-red-600/85 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-red-500 disabled:opacity-50 shrink-0"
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
            <h3 className="text-sm font-bold text-white">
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
                className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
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

        {viralItems.length === 0 ? (
          <div className="rounded-xl border border-dashed border-zinc-800 bg-zinc-900/40 p-6 text-center text-xs text-zinc-400">
            {analyticsLoading
              ? "Loading top performing Shorts, Reels & Videos..."
              : "Click Refresh Live to load top performing posts across YT, FB & Insta."}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {viralItems.map((item, idx) => (
              <a
                key={item.id}
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/70 hover:border-indigo-500/50 transition flex flex-col"
              >
                <div className="relative h-36 w-full bg-zinc-950 overflow-hidden">
                  {item.thumbnail ? (
                    <img
                      src={item.thumbnail}
                      alt={item.title}
                      className="h-full w-full object-cover group-hover:scale-105 transition duration-300"
                    />
                  ) : (
                    <div className="h-full w-full flex items-center justify-center bg-gradient-to-br from-zinc-900 to-zinc-950 text-zinc-600">
                      <Play className="h-8 w-8" />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-zinc-950/90 via-zinc-950/20 to-transparent" />
                  <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
                    <span className="rounded-md bg-black/70 backdrop-blur px-1.5 py-0.5 text-[10px] font-bold text-amber-300">
                      #{idx + 1}
                    </span>
                    <span
                      className={`rounded-md border px-1.5 py-0.5 text-[10px] font-bold backdrop-blur ${platBadge(
                        item.platform
                      )}`}
                    >
                      {platShort(item.platform)}
                    </span>
                  </div>
                  <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-end justify-between gap-2">
                    <div className="inline-flex items-center gap-1 rounded-full bg-black/75 backdrop-blur border border-white/10 px-2.5 py-0.5 text-xs font-bold text-white tabular-nums">
                      {vfmt(item.views)}
                      <Eye className="h-3 w-3 text-sky-400" />
                    </div>
                    <div className="flex items-center gap-2 text-[11px] text-zinc-200 bg-black/60 backdrop-blur rounded-full px-2 py-0.5">
                      <span className="inline-flex items-center gap-0.5">
                        <Heart className="h-2.5 w-2.5 text-pink-400" />
                        {vfmt(item.likes)}
                      </span>
                      <span className="inline-flex items-center gap-0.5">
                        <MessageSquare className="h-2.5 w-2.5 text-indigo-400" />
                        {vfmt(item.comments)}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="p-3 space-y-1 flex-1 flex flex-col justify-between">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-white truncate">
                      <span
                        className="h-2 w-2 rounded-full shrink-0"
                        style={{ backgroundColor: item.groupColor }}
                      />
                      {item.groupName}
                    </span>
                    <span className="text-[10px] text-zinc-500 shrink-0">
                      {agoEn(item.publishedAt)}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-300 line-clamp-2 leading-snug group-hover:text-white transition">
                    {item.title}
                  </p>
                </div>
              </a>
            ))}
          </div>
        )}
      </div>

      {/* VISUAL CHARTS ROW: PLATFORM BREAKDOWN + 14-DAY ACTIVITY CHART */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Platform Views Breakdown */}
        <div className="lg:col-span-5 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-indigo-400" />
              Platform Reach Breakdown
            </h3>
            <span className="text-[11px] text-zinc-400 tabular-nums">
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
              <div className="w-full bg-zinc-800/60" />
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
                      <span className="text-[10px] text-zinc-500 font-normal">
                        ({row.extra})
                      </span>
                    </span>
                    <span className="font-bold text-white tabular-nums">
                      {vfmt(row.views)}{" "}
                      <span className="text-[10px] text-zinc-400 font-normal">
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
                  <div className="flex items-center justify-between text-[10px] text-zinc-500">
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
              <h3 className="text-sm font-bold text-white">
                14-Day Upload Consistency &amp; Reach
              </h3>
              <p className="text-[11px] text-zinc-400">
                {hoveredDay != null && daily14[hoveredDay]
                  ? `${daily14[hoveredDay].label}: ${daily14[hoveredDay].uploads} upload(s) · ${vfmt(daily14[hoveredDay].views)} views`
                  : `${total14Uploads} uploads · ${vfmt(total14Views)} views in last 14 days`}
              </p>
            </div>
            <span className="text-[10px] text-zinc-500">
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
                    className={`h-4 leading-4 text-[10px] tabular-nums transition ${
                      isHover
                        ? "text-white font-bold"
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
                          ? "bg-zinc-800/60"
                          : isHover
                          ? "bg-indigo-400 shadow-lg shadow-indigo-500/30"
                          : "bg-gradient-to-t from-indigo-600 to-sky-400"
                      }`}
                    />
                  </div>
                  <span className="h-4 leading-4 text-[10px] text-zinc-500 tabular-nums truncate w-full text-center">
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
            <h3 className="text-sm font-bold text-white">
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
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500"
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
                          <p className="text-sm font-bold text-white truncate">
                            {pc.name}
                          </p>
                          {pc.ytSubs > 0 && (
                            <p className="text-[10px] text-zinc-500">
                              {vfmt(pc.ytSubs)} subs
                            </p>
                          )}
                        </div>
                      </div>
                      <span className={`text-[11px] font-semibold shrink-0 ${gapCls}`}>
                        {pc.lastUpload ? agoEn(pc.lastUpload) : "Never"}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap gap-1">
                        {pc.accounts.map((a) => (
                          <span
                            key={a.id}
                            className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${platBadge(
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
                              hit ? "bg-emerald-400" : "bg-zinc-800"
                            }`}
                          />
                        ))}
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-xs tabular-nums">
                        <span className="inline-flex items-center gap-1 font-bold text-white">
                          {vfmt(pc.combinedViews)}
                          <Eye className="h-3 w-3 text-zinc-400" />
                        </span>
                        <span className="text-[11px] text-zinc-400">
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

                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <div className="truncate">
                        {pc.nextPost?.scheduledTime ? (
                          <span className="text-sky-300 font-medium">
                            Next {untilEn(pc.nextPost.scheduledTime)} ({pc.schedCount})
                          </span>
                        ) : (
                          <span className="text-zinc-500">Nothing scheduled</span>
                        )}
                        {pc.approvalCount > 0 && (
                          <span className="ml-1.5 rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-bold text-amber-300">
                            {pc.approvalCount} approve
                          </span>
                        )}
                        {pc.failCount > 0 && (
                          <span className="ml-1.5 rounded bg-red-500/20 px-1.5 py-0.5 text-[10px] font-bold text-red-300">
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
                          className="shrink-0 rounded-lg border border-indigo-500/35 bg-indigo-500/15 px-2.5 py-1 text-[11px] font-semibold text-indigo-200"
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
              <thead className="border-b border-zinc-800/80 bg-zinc-950/50 text-[11px] text-zinc-400">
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
                            <p className="font-bold text-white truncate max-w-[170px]">
                              {pc.name}
                            </p>
                            {pc.ytSubs > 0 && (
                              <p className="text-[10px] text-zinc-500">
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
                              className={`rounded-full border px-1.5 py-0.5 text-[10px] font-semibold ${platBadge(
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
                            <span className="font-bold text-white">
                              {vfmt(pc.combinedViews)}
                            </span>
                            <Eye className="h-3 w-3 text-zinc-400" />
                            <span className="text-[10px] text-zinc-500">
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
                                  ? "bg-emerald-400 shadow-sm shadow-emerald-500/40"
                                  : "bg-zinc-800"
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
                          <span className="ml-1.5 rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-bold text-amber-300">
                            {pc.approvalCount} approve
                          </span>
                        )}
                        {pc.failCount > 0 && (
                          <span className="ml-1.5 rounded bg-red-500/20 px-1.5 py-0.5 text-[10px] font-bold text-red-300">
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
                            className="rounded-lg border border-indigo-500/35 bg-indigo-500/15 px-2.5 py-1 text-[11px] font-semibold text-indigo-200 hover:bg-indigo-500/25"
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
          <span className="text-[11px] text-zinc-500">
            {analyticsLoading
              ? "Updating live views..."
              : "Live YT + IG + FB views (0 credits)"}
          </span>
        </div>

        {/* Uploaded Tab with Thumbnails */}
        {feedTab === "uploaded" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {recentUploads.length === 0 ? (
              <p className="md:col-span-2 text-xs text-zinc-500 py-6 text-center">
                No uploads in the last 14 days. Click &ldquo;Refresh Live&rdquo; to sync live posts.
              </p>
            ) : (
              recentUploads.map((item) => {
                const plats = ["youtube", "instagram", "facebook"].filter(
                  (p) => item.platforms[p]
                );
                return (
                  <div
                    key={item.key}
                    className="flex items-center gap-3 rounded-xl border border-zinc-800 bg-zinc-950/70 p-2.5 hover:border-zinc-700 transition"
                  >
                    {item.thumbnail ? (
                      <img
                        src={item.thumbnail}
                        alt=""
                        className="h-14 w-16 shrink-0 rounded-lg object-cover border border-zinc-800 bg-zinc-900"
                      />
                    ) : (
                      <div className="h-14 w-16 shrink-0 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex flex-col items-center justify-center">
                        <p className="text-xs font-bold text-emerald-300 leading-tight">
                          {timeShort(item.at)}
                        </p>
                        <p className="text-[10px] text-emerald-400/70">
                          {new Date(item.at).toLocaleDateString(undefined, {
                            day: "numeric",
                            month: "short",
                          })}
                        </p>
                      </div>
                    )}
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span
                            className="h-2 w-2 rounded-full shrink-0"
                            style={{ backgroundColor: item.groupColor }}
                          />
                          <span className="text-xs font-bold text-white truncate">
                            {item.groupName}
                          </span>
                        </div>
                        <span className="text-[10px] text-zinc-400 shrink-0">
                          {agoEn(item.at)}
                        </span>
                      </div>
                      <p className="text-xs text-zinc-300 line-clamp-1">
                        {item.title}
                      </p>
                      <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                        {plats.map((pl) => {
                          const info = item.platforms[pl];
                          const pill = (
                            <>
                              <span className="text-zinc-400">
                                {platShort(pl)}
                              </span>
                              <span className="font-bold text-white">
                                {vfmt(info.views)}
                              </span>
                              <Eye className="h-3 w-3 text-zinc-400" />
                            </>
                          );
                          return info.url ? (
                            <a
                              key={pl}
                              href={info.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 rounded-full border border-zinc-700 bg-zinc-900 px-2 py-0.5 text-[11px] hover:border-indigo-500 transition"
                            >
                              {pill}
                            </a>
                          ) : (
                            <span
                              key={pl}
                              className="inline-flex items-center gap-1 rounded-full border border-zinc-800 bg-zinc-900 px-2 py-0.5 text-[11px]"
                            >
                              {pill}
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                );
              })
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
                    <p className="text-sm font-semibold text-white truncate">
                      {g.name}
                    </p>
                  </div>
                  <p className="text-[11px] text-zinc-400 mt-0.5">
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
                      <p className="text-[10px] text-indigo-400/70">
                        {p.scheduledTime
                          ? dayLabel(p.scheduledTime).split("·")[0].trim()
                          : ""}
                      </p>
                    </div>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-sm font-bold text-white truncate">
                          {proj?.name || acc?.fullname || acc?.username || "Account"}
                        </span>
                        <span className="text-[11px] text-zinc-400 shrink-0 inline-flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {untilEn(p.scheduledTime)}
                        </span>
                      </div>
                      <p className="text-xs text-zinc-300 line-clamp-1">
                        {p.target?.title || p.text || "(Scheduled media)"}
                      </p>
                      <div className="flex items-center gap-2">
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${platBadge(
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
                            className="inline-flex items-center gap-1 rounded-full bg-emerald-600/90 px-2.5 py-0.5 text-[10px] font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
                          >
                            {busy ? (
                              <Loader2 className="h-2.5 w-2.5 animate-spin" />
                            ) : (
                              <Check className="h-2.5 w-2.5" />
                            )}
                            Approve Now
                          </button>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[10px] text-emerald-400">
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
