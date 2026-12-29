"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Clock,
  ExternalLink,
  Eye,
  FolderKanban,
  Plus,
  RefreshCw,
  Send,
  Users,
} from "lucide-react";

interface ProjectItem {
  id: string;
  name: string;
  slug: string;
  color: string;
}

interface AccountItem {
  id: string;
  project_id?: string | null;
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

function platColor(p: string): string {
  if (p === "youtube") return "border-red-500/30 bg-red-500/10 text-red-300";
  if (p === "instagram") return "border-pink-500/30 bg-pink-500/10 text-pink-300";
  return "border-blue-500/30 bg-blue-500/10 text-blue-300";
}

export default function SocialDashboardPanel({
  projects,
  accounts,
  posts,
  youtubeChannels,
  socialAnalytics,
  analyticsLoading,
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

  // Summary counts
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

  // Per-project rollup cards (includes Unassigned bucket if any accounts have no project)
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
      accounts: accounts.filter((a) => a.project_id === p.id),
    }));

    const unassigned = accounts.filter(
      (a) => !a.project_id || !projectById.has(a.project_id)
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

      // Latest publish timestamp across FlowCrisp posts + live YT/IG/FB feeds
      const pubDates: string[] = [];
      for (const p of gPosts) {
        if (p.status === "published") {
          const dt = p.publishedAt || p.scheduledTime || p.createdAt;
          if (dt) pubDates.push(dt);
        }
      }
      for (const a of g.accounts) {
        const yt = ytByAccId.get(a.id);
        if (yt?.videos?.[0]?.publishedAt) pubDates.push(yt.videos[0].publishedAt);
        const sa = socByAccId.get(a.id);
        if (sa?.posts?.[0]?.publishedAt) pubDates.push(sa.posts[0].publishedAt);
      }
      pubDates.sort((a, b) => new Date(b).getTime() - new Date(a).getTime());
      const lastUpload = pubDates[0] || null;
      const gapDays = lastUpload
        ? (Date.now() - new Date(lastUpload).getTime()) / 86400000
        : null;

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

      return {
        ...g,
        lastUpload,
        gapDays,
        nextPost,
        schedCount,
        approvalCount,
        failCount,
        ytViews,
        ytSubs,
        igViews,
        fbViews,
      };
    });
  }, [projects, accounts, posts, projectById, ytByAccId, socByAccId]);

  // Combined "Recently Uploaded" feed grouped by project/account + title + day, with per-platform live views!
  const recentUploads = useMemo(() => {
    type PlatEntry = { views: number | null; url: string | null };
    type UpRow = {
      key: string;
      groupName: string;
      groupColor: string;
      title: string;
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
      url: string | null
    ) => {
      const ts = new Date(at).getTime();
      if (Number.isNaN(ts) || ts < cutoff) return;
      const acc = accountById.get(accountId);
      const proj = acc?.project_id ? projectById.get(acc.project_id) : null;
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
        at,
        platforms: {},
      };
      if (new Date(at).getTime() > new Date(existing.at).getTime()) {
        existing.at = at;
      }
      if (title && title.length < existing.title.length) {
        existing.title = title;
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

    // 1. Live YouTube videos
    for (const ch of youtubeChannels) {
      for (const v of ch.videos || []) {
        addItem(ch.accountId, "youtube", v.title, v.publishedAt, v.views, v.url);
      }
    }
    // 2. Live IG/FB posts from Meta Graph API
    for (const sa of socialAnalytics) {
      for (const p of sa.posts || []) {
        addItem(
          sa.accountId,
          sa.platform,
          p.title,
          p.publishedAt,
          p.viewCount,
          p.url
        );
      }
    }
    // 3. FlowCrisp published posts fallback
    for (const p of posts) {
      if (p.status !== "published") continue;
      addItem(
        p.accountId,
        p.platform,
        (p.target?.title || p.text || "").slice(0, 90),
        p.publishedAt || p.scheduledTime || p.createdAt,
        null,
        p.publicUrl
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

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-white flex items-center gap-2">
            <FolderKanban className="h-6 w-6 text-indigo-400" />
            Social Dashboard
          </h2>
          <p className="text-sm text-zinc-400">
            All your brand projects, connected accounts, live views, upload gaps, and upcoming schedule in one place.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onRefreshLive}
            disabled={analyticsLoading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-2 text-xs font-medium text-zinc-200 hover:bg-zinc-700 disabled:opacity-50"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${analyticsLoading ? "animate-spin" : ""}`}
            />
            {analyticsLoading ? "Syncing Live Views..." : "Refresh Live Views"}
          </button>
          <button
            type="button"
            onClick={onOpenConnect}
            className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-500/40 bg-indigo-500/15 px-3 py-2 text-xs font-medium text-indigo-200 hover:bg-indigo-500/25"
          >
            <Plus className="h-3.5 w-3.5" /> Connect Account
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab("compose")}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-500"
          >
            <Send className="h-3.5 w-3.5" /> New Post
          </button>
        </div>
      </div>

      {/* Top KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/70 p-4">
          <p className="text-xs text-zinc-400">Brand Projects</p>
          <p className="mt-1 text-2xl font-bold text-white">{projects.length}</p>
          <p className="mt-0.5 text-[11px] text-zinc-500">
            {accounts.length} total accounts
          </p>
        </div>
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/70 p-4">
          <p className="text-xs text-zinc-400">Connected Platforms</p>
          <p className="mt-1 text-2xl font-bold text-indigo-300">
            {accounts.length}
          </p>
          <p className="mt-0.5 text-[11px] text-zinc-500">
            {ytCount} YT · {igCount} IG · {fbCount} FB
          </p>
        </div>
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/70 p-4">
          <p className="text-xs text-zinc-400">Published (7d)</p>
          <p className="mt-1 text-2xl font-bold text-emerald-300">
            {published7d.length}
          </p>
          <p className="mt-0.5 text-[11px] text-zinc-500">
            Across all channels
          </p>
        </div>
        <div className="rounded-xl border border-zinc-800 bg-zinc-900/70 p-4">
          <p className="text-xs text-zinc-400">Scheduled Queue</p>
          <p className="mt-1 text-2xl font-bold text-sky-300">
            {scheduledUpcoming.length}
          </p>
          <p className="mt-0.5 text-[11px] text-zinc-500">
            {scheduledUpcoming[0]?.scheduledTime
              ? `Next ${untilEn(scheduledUpcoming[0].scheduledTime)}`
              : "Nothing queued"}
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigateTab("queue")}
          className={`text-left rounded-xl border p-4 transition ${
            pendingApproval.length + failedRecent.length > 0
              ? "border-amber-500/40 bg-amber-500/10 hover:bg-amber-500/15"
              : "border-zinc-800 bg-zinc-900/70 hover:border-zinc-700"
          }`}
        >
          <p className="text-xs text-zinc-400">Needs Attention</p>
          <p
            className={`mt-1 text-2xl font-bold ${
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
        </button>
      </div>

      {/* Urgent Alert Banner */}
      {(pendingApproval.length > 0 || failedRecent.length > 0) && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs text-amber-200">
            <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0" />
            <span>
              {pendingApproval.length > 0 && (
                <strong>{pendingApproval.length} post(s) awaiting approval</strong>
              )}
              {pendingApproval.length > 0 && failedRecent.length > 0 && " · "}
              {failedRecent.length > 0 && (
                <strong>{failedRecent.length} failed in the last 7 days</strong>
              )}
            </span>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab("queue")}
            className="rounded-lg bg-amber-500/20 border border-amber-500/40 px-3 py-1 text-xs font-semibold text-amber-200 hover:bg-amber-500/30"
          >
            Open Queue
          </button>
        </div>
      )}

      {/* Projects Overview Grid */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-white">
            Projects &amp; Channels Health ({projectCards.length})
          </h3>
          <button
            type="button"
            onClick={() => onNavigateTab("accounts")}
            className="text-xs text-indigo-400 hover:text-indigo-300"
          >
            Manage Projects &amp; Accounts →
          </button>
        </div>

        {projectCards.length === 0 ? (
          <div className="rounded-xl border border-dashed border-zinc-700 bg-zinc-900/40 p-8 text-center space-y-3">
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
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
            {projectCards.map((pc) => {
              const gapBadge =
                pc.gapDays == null
                  ? "border-zinc-700 bg-zinc-800 text-zinc-400"
                  : pc.gapDays < 2
                  ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                  : pc.gapDays < 4
                  ? "border-amber-500/30 bg-amber-500/10 text-amber-300"
                  : "border-red-500/30 bg-red-500/10 text-red-300";

              return (
                <div
                  key={pc.id}
                  className="rounded-xl border border-zinc-800 bg-zinc-900/70 p-4 flex flex-col justify-between gap-3 hover:border-zinc-700 transition"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="h-3 w-3 rounded-full shrink-0"
                          style={{ backgroundColor: pc.color }}
                        />
                        <h4 className="text-sm font-bold text-white truncate">
                          {pc.name}
                        </h4>
                      </div>
                      <span
                        className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${gapBadge}`}
                      >
                        {pc.lastUpload ? agoEn(pc.lastUpload) : "No uploads"}
                      </span>
                    </div>

                    {/* Connected accounts chips */}
                    <div className="flex flex-wrap gap-1.5">
                      {pc.accounts.length === 0 ? (
                        <span className="text-[11px] text-zinc-500">
                          No accounts assigned
                        </span>
                      ) : (
                        pc.accounts.map((a) => (
                          <span
                            key={a.id}
                            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${platColor(
                              a.platform
                            )}`}
                          >
                            {platShort(a.platform)} · @{a.username || a.fullname}
                          </span>
                        ))
                      )}
                    </div>

                    {/* Live metrics strip */}
                    {(pc.ytViews > 0 || pc.igViews != null || pc.fbViews != null) && (
                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-zinc-300">
                        {pc.ytViews > 0 && (
                          <span className="inline-flex items-center gap-1 rounded-md bg-zinc-950 border border-zinc-800 px-2 py-0.5">
                            <span className="text-zinc-400">YT</span>
                            <strong>{vfmt(pc.ytViews)}</strong>
                            <Eye className="h-3 w-3 text-zinc-400" />
                            {pc.ytSubs > 0 && (
                              <span className="text-zinc-500 ml-0.5">
                                · {vfmt(pc.ytSubs)} subs
                              </span>
                            )}
                          </span>
                        )}
                        {pc.igViews != null && (
                          <span className="inline-flex items-center gap-1 rounded-md bg-zinc-950 border border-zinc-800 px-2 py-0.5">
                            <span className="text-zinc-400">Insta</span>
                            <strong>{vfmt(pc.igViews)}</strong>
                            <Eye className="h-3 w-3 text-zinc-400" />
                          </span>
                        )}
                        {pc.fbViews != null && (
                          <span className="inline-flex items-center gap-1 rounded-md bg-zinc-950 border border-zinc-800 px-2 py-0.5">
                            <span className="text-zinc-400">FB</span>
                            <strong>{vfmt(pc.fbViews)}</strong>
                            <Eye className="h-3 w-3 text-zinc-400" />
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Queue & Next scheduled footer */}
                  <div className="pt-2.5 border-t border-zinc-800/80 flex items-center justify-between gap-2 text-[11px]">
                    <div className="text-zinc-400 truncate">
                      {pc.nextPost?.scheduledTime ? (
                        <span className="inline-flex items-center gap-1 text-sky-300">
                          <CalendarClock className="h-3 w-3 shrink-0" />
                          Next {untilEn(pc.nextPost.scheduledTime)} ({pc.schedCount})
                        </span>
                      ) : (
                        <span className="text-zinc-500">Nothing scheduled</span>
                      )}
                      {pc.approvalCount > 0 && (
                        <span className="ml-2 text-amber-300 font-semibold">
                          · {pc.approvalCount} approve
                        </span>
                      )}
                      {pc.failCount > 0 && (
                        <span className="ml-2 text-red-400 font-semibold">
                          · {pc.failCount} failed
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
                        className="shrink-0 text-indigo-400 hover:text-indigo-300 font-medium"
                      >
                        Post →
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 3-Tab Live Activity Feed: Recently Uploaded / Upload Gap / Upcoming Schedule */}
      <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4 space-y-4">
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
              : "Live YT + IG + FB metrics (0 credits)"}
          </span>
        </div>

        {/* Uploaded Tab */}
        {feedTab === "uploaded" && (
          <div className="space-y-2.5">
            {recentUploads.length === 0 ? (
              <p className="text-xs text-zinc-500 py-6 text-center">
                No uploads in the last 14 days. Click &ldquo;Refresh Live Views&rdquo; to sync live posts.
              </p>
            ) : (
              recentUploads.map((item) => {
                const plats = ["youtube", "instagram", "facebook"].filter(
                  (p) => item.platforms[p]
                );
                return (
                  <div
                    key={item.key}
                    className="flex items-center gap-3 rounded-xl border border-zinc-800 bg-zinc-950/70 p-3"
                  >
                    <div className="w-16 shrink-0 rounded-lg bg-emerald-500/10 border border-emerald-500/20 py-1.5 text-center">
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
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span
                            className="h-2 w-2 rounded-full shrink-0"
                            style={{ backgroundColor: item.groupColor }}
                          />
                          <span className="text-sm font-bold text-white truncate">
                            {item.groupName}
                          </span>
                        </div>
                        <span className="text-[11px] text-zinc-400 shrink-0">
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
                              className="inline-flex items-center gap-1 rounded-full border border-zinc-700 bg-zinc-900 px-2.5 py-0.5 text-[11px] hover:border-indigo-500 transition"
                            >
                              {pill}
                            </a>
                          ) : (
                            <span
                              key={pl}
                              className="inline-flex items-center gap-1 rounded-full border border-zinc-800 bg-zinc-900 px-2.5 py-0.5 text-[11px]"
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
                const proj = acc?.project_id
                  ? projectById.get(acc.project_id)
                  : null;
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
                        {p.text || "(Scheduled media)"}
                      </p>
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${platColor(
                            p.platform
                          )}`}
                        >
                          {platShort(p.platform)}
                        </span>
                        {p.status === "pending_approval" ? (
                          <span className="rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30 px-2 py-0.5 text-[10px] font-semibold">
                            Needs Approval
                          </span>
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

      {/* Quick Shortcuts */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <button
          type="button"
          onClick={() => onNavigateTab("analytics")}
          className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-3 text-left hover:border-indigo-500/50 transition"
        >
          <p className="text-xs font-semibold text-white">Full Analytics →</p>
          <p className="text-[11px] text-zinc-400 mt-0.5">
            YT, IG &amp; FB deep stats
          </p>
        </button>
        <button
          type="button"
          onClick={() => onNavigateTab("comments")}
          className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-3 text-left hover:border-indigo-500/50 transition"
        >
          <p className="text-xs font-semibold text-white">Comments &amp; Replies →</p>
          <p className="text-[11px] text-zinc-400 mt-0.5">
            Reply across YT, IG &amp; FB
          </p>
        </button>
        <button
          type="button"
          onClick={() => onNavigateTab("ig-dms")}
          className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-3 text-left hover:border-pink-500/50 transition"
        >
          <p className="text-xs font-semibold text-white">Instagram DMs →</p>
          <p className="text-[11px] text-zinc-400 mt-0.5">
            Read &amp; reply to DMs
          </p>
        </button>
        <button
          type="button"
          onClick={() => onNavigateTab("calendar")}
          className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-3 text-left hover:border-sky-500/50 transition"
        >
          <p className="text-xs font-semibold text-white">Content Calendar →</p>
          <p className="text-[11px] text-zinc-400 mt-0.5">
            Visual schedule view
          </p>
        </button>
      </div>
    </div>
  );
}
