"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  LayoutDashboard,
  Send,
  CalendarClock,
  BellRing,
  CalendarDays,
  Columns3,
  Pencil,
  Users,
  Bot,
  CreditCard,
  Shield,
  RefreshCw,
  Copy,
  Check,
  Trash2,
  ExternalLink,
  Upload,
  Plus,
  Play,
  AlertCircle,
  CheckCircle2,
  Clock,
  Sparkles,
  LogOut,
  X,
  ChevronRight,
  ChevronDown,
  KeyRound,
  BarChart3,
  TrendingUp,
  Layers,
  MessageSquare,
  MessageCircle,
  Menu,
  Crown,
  Link2,
  Megaphone,
  GitBranch,
  FileText,
  Inbox,
  Webhook,
} from "lucide-react";
import {
  ALL_PLAN_IDS,
  APPS,
  PLANS,
  PUBLIC_BETA_FREE_MODE,
  normalizeAppSelection,
  type AppId,
  type PaidPlanId,
  type PlanId,
} from "@/lib/plans";
import YouTubeResearchPanel from "@/components/YouTubeResearchPanel";
import CommentsReader from "@/components/CommentsReader";
import IgMessagesPanel from "@/components/IgMessagesPanel";
import PublishedPostCard from "@/components/PublishedPostCard";
import { groupUploads, postUrlKey } from "@/lib/uploadGroups";
import SocialDashboardPanel from "@/components/SocialDashboardPanel";
import WhatsAppPanel, { type WhatsAppSubTab } from "@/components/WhatsAppPanel";
import { PricingBundleBuilder } from "@/components/marketing/PricingBundleBuilder";
import EditPostModal from "@/components/EditPostModal";
import BulkRescheduleModal from "@/components/BulkRescheduleModal";
import { uploadMediaFile } from "@/lib/clientUpload";
import ContentCalendar from "@/components/ContentCalendar";
import ContentBoardPanel, { type BoardAction } from "@/components/ContentBoardPanel";
import NeedsYouPanel from "@/components/NeedsYouPanel";
import ChannelAlerts from "@/components/ChannelAlerts";
import GrowthPanel from "@/components/GrowthPanel";
import type {
  BoardActivity,
  BoardCard,
  BoardProject,
  BoardRequest,
  ChannelHealth,
} from "@/lib/board.shared";
import { PROJECT_COLORS, isSameProjectName, type SocialProjectItem } from "@/lib/projects.shared";

const SOCIAL_TAB_IDS = [
  "social-dashboard",
  "needs-you",
  "board",
  "compose",
  "calendar",
  "queue",
  "comments",
  "ig-dms",
  "analytics",
  "accounts",
] as const;
const TAB_IDS = ["overview", ...SOCIAL_TAB_IDS, "whatsapp", "ai", "billing", "admin"] as const;
type TabId = (typeof TAB_IDS)[number];

const isSocialTab = (tab: TabId) => (SOCIAL_TAB_IDS as readonly TabId[]).includes(tab);

interface BoardData {
  projects: BoardProject[];
  cards: BoardCard[];
  requests: BoardRequest[];
  activity: BoardActivity[];
  health: ChannelHealth[];
}
const EMPTY_BOARD: BoardData = { projects: [], cards: [], requests: [], activity: [], health: [] };

interface CurrentUser {
  id: string;
  name: string;
  email: string;
  role: "user" | "admin";
  plan: PlanId;
  plan_expires_at: string | null;
  entitled_apps?: string[];
  has_all_access?: boolean;
}

interface UsageInfo {
  plan: { id: PlanId; name: string; maxAccounts: number; maxPostsPerMonth: number };
  entitledApps?: string[];
  hasAllAccess?: boolean;
  accountsUsed: number;
  postsThisMonth: number;
  researchToday?: number;
  maxResearchPerDay?: number;
  waNumbersUsed?: number;
  maxWaNumbers?: number;
  canAddAccount: boolean;
  canCreatePost: boolean;
}

function formatConnectTime(iso: string): string {
  return new Date(iso).toLocaleString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

interface AccountItem {
  id: string;
  platform: "instagram" | "facebook" | "youtube";
  externalId: string;
  username: string;
  fullname: string;
  avatarUrl?: string | null;
  createdAt: string;
  reconnectedAt?: string | null;
  tokenExpiresAt?: string | null;
  projectId?: string | null;
}

interface PostItem {
  id: string;
  accountId: string;
  accountFullname: string;
  platform: "instagram" | "facebook" | "youtube";
  status: "pending_approval" | "scheduled" | "publishing" | "published" | "failed";
  text: string;
  mediaUrls: string[];
  target?: { title?: string; [key: string]: unknown };
  scheduledTime: string | null;
  publishedAt: string | null;
  publicUrl: string | null;
  errorMessage: string | null;
  createdAt: string;
}

const failedThisWeek = (p: PostItem) =>
  p.status === "failed" &&
  Date.now() - new Date(p.scheduledTime || p.createdAt).getTime() <= 7 * 86_400_000;

interface ApiKeyItem {
  id: string;
  name: string;
  keyValue: string;
  lastUsedAt: string | null;
  createdAt: string;
}

interface AdminUserRow {
  id: string;
  name: string;
  email: string;
  role: string;
  plan: PlanId;
  isSuspended?: boolean;
  accountsCount: number;
  postsCount: number;
  createdAt: string;
}

interface AdminStats {
  totalUsers: number;
  totalPosts: number;
  revenueInr: number;
  revenueUsd: number;
}

interface AppSettings {
  appUrl: string;
  cronSecret: string;
  metaAppId: string;
  metaAppSecret: string;
  instagramConfigId: string;
  instagramAppId: string;
  instagramAppSecret: string;
  whatsappConfigId: string;
  whatsappWebhookVerifyToken: string;
  googleClientId: string;
  googleClientSecret: string;
  razorpayKeyId: string;
  razorpayKeySecret: string;
  razorpayWebhookSecret: string;
  stripeSecretKey: string;
  stripeWebhookSecret: string;
  openaiApiKey: string;
  geminiApiKey: string;
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
  }
}

function PlatformBadge({ platform }: { platform: string }) {
  const styles: Record<string, string> = {
    instagram:
      "bg-pink-500/12 text-pink-300 border-pink-500/30",
    facebook: "bg-blue-500/15 text-blue-300 border-blue-500/30",
    youtube: "bg-red-500/15 text-red-300 border-red-500/30",
  };
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${
        styles[platform] || "bg-zinc-850 text-zinc-300 border-zinc-700"
      }`}
    >
      {platform}
    </span>
  );
}

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    pending_approval: "bg-blue-500/15 text-blue-300 border-blue-500/40",
    published: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
    scheduled: "bg-amber-500/15 text-amber-300 border-amber-500/30",
    publishing: "bg-sky-500/15 text-sky-300 border-sky-500/30",
    failed: "bg-rose-500/15 text-rose-300 border-rose-500/30",
  };
  const label =
    status === "pending_approval"
      ? "Pending Approval"
      : status === "publishing"
      ? "Uploading & Publishing..."
      : status;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${
        styles[status] || "bg-zinc-850 text-zinc-300 border-zinc-700"
      }`}
    >
      {status === "pending_approval" && <Shield className="h-3 w-3" />}
      {status === "publishing" && <RefreshCw className="h-3 w-3 animate-spin" />}
      {status === "published" && <CheckCircle2 className="h-3 w-3" />}
      {status === "scheduled" && <Clock className="h-3 w-3" />}
      {status === "failed" && <AlertCircle className="h-3 w-3" />}
      {label}
    </span>
  );
}

export default function DashboardClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [activeTab, setActiveTab] = useState<TabId>("overview");
  const [publishingIds, setPublishingIds] = useState<Record<string, string>>({});
  const [expandedPostIds, setExpandedPostIds] = useState<Record<string, boolean>>({});
  const [editModalState, setEditModalState] = useState<{
    posts: PostItem[];
    initialPostId: string;
  } | null>(null);
  const [socialMenuOpen, setSocialMenuOpen] = useState(false);
  const [whatsappMenuOpen, setWhatsappMenuOpen] = useState(false);
  const [whatsappSubTab, setWhatsappSubTab] = useState<WhatsAppSubTab>("connect");
  const [projects, setProjects] = useState<SocialProjectItem[]>([]);
  const [unassignedCount, setUnassignedCount] = useState(0);
  const [activeProject, setActiveProject] = useState<string>("all");
  const [calendarKey, setCalendarKey] = useState(0);
  const [newProjectName, setNewProjectName] = useState("");
  const [newProjectDesc, setNewProjectDesc] = useState("");
  const [newProjectColor, setNewProjectColor] = useState<string>(PROJECT_COLORS[0]);
  const [creatingProject, setCreatingProject] = useState(false);
  const [editingProjectId, setEditingProjectId] = useState<string | null>(null);
  const [editProjectName, setEditProjectName] = useState("");
  const [editProjectDesc, setEditProjectDesc] = useState("");
  const [editProjectColor, setEditProjectColor] = useState<string>(PROJECT_COLORS[0]);
  const [savingProject, setSavingProject] = useState(false);
  const [projectsManagerOpen, setProjectsManagerOpen] = useState(false);
  const [accountsPlatformFilter, setAccountsPlatformFilter] = useState<
    "all" | "youtube" | "instagram" | "facebook"
  >("all");
  const [accountsQuery, setAccountsQuery] = useState("");
  const [brokenAvatars, setBrokenAvatars] = useState<Record<string, boolean>>({});

  const loadProjects = useCallback(async () => {
    try {
      const res = await fetch("/api/dashboard/projects");
      if (!res.ok) return;
      const data = await res.json();
      setProjects(data.items || []);
      setUnassignedCount(data.unassignedCount || 0);
    } catch {
      // non-fatal
    }
  }, []);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  const projectRestoredRef = React.useRef(false);

  // Restore project selection once from URL (?project=slug|id) first, then localStorage
  useEffect(() => {
    if (projectRestoredRef.current) return;
    const urlProj =
      typeof window !== "undefined"
        ? new URLSearchParams(window.location.search).get("project")
        : searchParams.get("project");
    if (urlProj) {
      if (urlProj === "all" || urlProj === "none") {
        setActiveProject(urlProj);
        projectRestoredRef.current = true;
        return;
      }
      if (projects.length > 0) {
        const match = projects.find(
          (pr) => pr.id === urlProj || pr.slug.toLowerCase() === urlProj.toLowerCase()
        );
        if (match) setActiveProject(match.id);
        projectRestoredRef.current = true;
        return;
      }
      return; // wait for projects to load before resolving slug
    }
    try {
      const saved = window.localStorage.getItem("fc_active_project");
      if (saved) setActiveProject(saved);
    } catch {}
    projectRestoredRef.current = true;
  }, [searchParams, projects]);

  useEffect(() => {
    try {
      window.localStorage.setItem("fc_active_project", activeProject);
    } catch {}
    // Auto-assign newly connected accounts to the selected project (read by OAuth callbacks)
    if (activeProject !== "all" && activeProject !== "none") {
      document.cookie = `fc_oauth_project_id=${encodeURIComponent(activeProject)}; path=/; max-age=3600; SameSite=Lax`;
    } else {
      document.cookie = "fc_oauth_project_id=; path=/; max-age=0; SameSite=Lax";
    }
    // Sync ?project= in URL without triggering navigation
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      if (activeProject === "all") {
        url.searchParams.delete("project");
      } else if (activeProject === "none") {
        url.searchParams.set("project", "none");
      } else {
        const pr = projects.find((p) => p.id === activeProject);
        url.searchParams.set("project", pr ? pr.slug : activeProject);
      }
      window.history.replaceState(null, "", `${url.pathname}${url.search}`);
    }
  }, [activeProject, projects]);

  // If the selected project was deleted, fall back to All
  useEffect(() => {
    if (
      activeProject !== "all" &&
      activeProject !== "none" &&
      projects.length > 0 &&
      !projects.some((pr) => pr.id === activeProject)
    ) {
      setActiveProject("all");
    }
  }, [projects, activeProject]);

  const handleCreateProject = async () => {
    if (!newProjectName.trim()) return;
    setCreatingProject(true);
    try {
      const res = await fetch("/api/dashboard/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newProjectName,
          color: newProjectColor,
          description: newProjectDesc,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create project");
      setNewProjectName("");
      setNewProjectDesc("");
      await loadProjects();
      setActiveProject(data.id);
      showToast("success", "Project created.");
    } catch (err) {
      showToast("error", err instanceof Error ? err.message : "Failed to create project");
    } finally {
      setCreatingProject(false);
    }
  };

  const handleUpdateProject = async (
    id: string,
    patch: { name?: string; color?: string; description?: string }
  ) => {
    setSavingProject(true);
    try {
      const res = await fetch("/api/dashboard/projects", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, ...patch }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        showToast("error", data.error || "Failed to update project");
        return false;
      }
      await loadProjects();
      showToast("success", "Project updated.");
      return true;
    } finally {
      setSavingProject(false);
    }
  };

  const handleMakeProject = async (accountId: string, name: string) => {
    try {
      // A project with this name may already exist, e.g. made by the user's AI
      let projectId = projects.find((p) => isSameProjectName(p.name, name))?.id;
      const existed = Boolean(projectId);
      if (!projectId) {
        const res = await fetch("/api/dashboard/projects", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name, color: PROJECT_COLORS[projects.length % PROJECT_COLORS.length] }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Failed to create project");
        projectId = data.id;
      }
      const move = await fetch("/api/dashboard/accounts", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: accountId, projectId }),
      });
      if (!move.ok) throw new Error("The account could not be moved into the project.");
      showToast("success", existed ? `Added to project "${name}".` : `Project "${name}" created.`);
    } catch (err) {
      showToast("error", err instanceof Error ? err.message : "Failed to create project");
    }
    await Promise.all([loadProjects(), loadAll()]);
  };

  const handleDeleteProject = async (id: string, name: string) => {
    if (!window.confirm(`Delete project "${name}" and its content board? Accounts and posts are NOT deleted — accounts just become Unassigned.`)) return;
    const res = await fetch(`/api/dashboard/projects?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    if (!res.ok) {
      showToast("error", "Failed to delete project");
      return;
    }
    if (activeProject === id) setActiveProject("all");
    await Promise.all([loadProjects(), loadAll()]);
    showToast("success", "Project deleted. Accounts moved to Unassigned.");
  };

  const handleMoveAccount = async (accountId: string, projectId: string) => {
    const res = await fetch("/api/dashboard/accounts", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: accountId, projectId: projectId || null }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      showToast("error", data.error || "Failed to move account");
      return;
    }
    await Promise.all([loadProjects(), loadAll()]);
  };
  const [billingCurrency, setBillingCurrency] = useState<"INR" | "USD">("INR");
  const [billingInitialApps, setBillingInitialApps] = useState<AppId[] | undefined>(() => {
    const raw = searchParams.get("apps");
    if (!raw) return undefined;
    const parsed = normalizeAppSelection(raw.split(","));
    return parsed.length > 0 ? parsed : undefined;
  });
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [usage, setUsage] = useState<UsageInfo | null>(null);
  const [accounts, setAccounts] = useState<AccountItem[]>([]);
  const [posts, setPosts] = useState<PostItem[]>([]);
  const projectById = new Map(projects.map((pr) => [pr.id, pr]));
  const accountMatchesProject = (a: AccountItem) =>
    activeProject === "all"
      ? true
      : activeProject === "none"
      ? !a.projectId
      : a.projectId === activeProject;
  const visibleAccounts = accounts.filter(accountMatchesProject);

  // Content board, requests and channel alerts
  const [board, setBoard] = useState<BoardData>(EMPTY_BOARD);
  const [boardLoaded, setBoardLoaded] = useState(false);
  const [boardBusy, setBoardBusy] = useState(false);
  const [composeCard, setComposeCard] = useState<BoardCard | null>(null);
  const boardSeq = useRef(0);

  const [apiKeys, setApiKeys] = useState<ApiKeyItem[]>([]);
  const [adminUsers, setAdminUsers] = useState<AdminUserRow[]>([]);
  const [adminStats, setAdminStats] = useState<AdminStats | null>(null);
  const [settings, setSettings] = useState<AppSettings>({
    appUrl: "https://flowcrisp.com",
    cronSecret: "",
    metaAppId: "",
    metaAppSecret: "",
    instagramConfigId: "",
    instagramAppId: "",
    instagramAppSecret: "",
    whatsappConfigId: "",
    whatsappWebhookVerifyToken: "",
    googleClientId: "",
    googleClientSecret: "",
    razorpayKeyId: "",
    razorpayKeySecret: "",
    razorpayWebhookSecret: "",
    stripeSecretKey: "",
    stripeWebhookSecret: "",
    openaiApiKey: "",
    geminiApiKey: "",
  });

  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Compose state
  const [selectedAccounts, setSelectedAccounts] = useState<string[]>([]);

  // Prevent accidentally publishing to hidden accounts from another project after switching projects
  useEffect(() => {
    if (activeProject === "all") return;
    const allowedIds = new Set(
      accounts
        .filter((a) =>
          activeProject === "none" ? !a.projectId : a.projectId === activeProject
        )
        .map((a) => a.id)
    );
    setSelectedAccounts((prev) => {
      const next = prev.filter((id) => allowedIds.has(id));
      return next.length === prev.length ? prev : next;
    });
  }, [activeProject, accounts]);
  const [caption, setCaption] = useState("");
  const [useSameText, setUseSameText] = useState(true);
  const [ytDescription, setYtDescription] = useState("");
  const [igCaption, setIgCaption] = useState("");
  const [fbText, setFbText] = useState("");
  const [mediaUrlInput, setMediaUrlInput] = useState("");
  const [mediaUrls, setMediaUrls] = useState<string[]>([]);
  const [scheduleMode, setScheduleMode] = useState<"now" | "later">("later");
  const [scheduledAt, setScheduledAt] = useState("");
  // YouTube-specific
  const [ytTitle, setYtTitle] = useState("");
  const [ytTags, setYtTags] = useState("");
  const [ytCategoryId, setYtCategoryId] = useState("22");
  const [ytThumbnailUrl, setYtThumbnailUrl] = useState("");
  const [ytMadeForKids, setYtMadeForKids] = useState(false);
  const [ytNotifySubscribers, setYtNotifySubscribers] = useState(true);
  const [ytPrivacy, setYtPrivacy] = useState<"public" | "unlisted" | "private">(
    "public"
  );
  // Instagram-specific
  const [igMediaType, setIgMediaType] = useState<"post" | "reel" | "story">(
    "reel"
  );
  const [igShareToFeed, setIgShareToFeed] = useState(true);
  const [igAltText, setIgAltText] = useState("");
  // Facebook-specific
  const [fbTitle, setFbTitle] = useState("");
  const [fbLink, setFbLink] = useState("");
  const [submittingPost, setSubmittingPost] = useState(false);
  const [uploadingFile, setUploadingFile] = useState(false);
  const [uploadProgressLabel, setUploadProgressLabel] = useState("");
  const [uploadingThumb, setUploadingThumb] = useState(false);
  const [previewMediaUrl, setPreviewMediaUrl] = useState<string | null>(null);

  // Analytics & SEO state
  const [analyticsLoading, setAnalyticsLoading] = useState(false);
  const [analyticsChannels, setAnalyticsChannels] = useState<
    Array<{
      accountId: string;
      channelId: string;
      title: string;
      handle: string;
      avatarUrl: string | null;
      subscribers: number;
      totalViews: number;
      videoCount: number;
      analytics28d?: {
        views28d: number;
        watchHours28d: number;
        avgViewDurationSec: number;
        subscribersGained28d: number;
        estimatedRevenue28d: number | null;
      } | null;
      error?: string;
      videos: Array<{
        id: string;
        title: string;
        publishedAt: string;
        thumbnail: string;
        views: number;
        likes: number;
        comments: number;
        tags: string[];
        url: string;
      }>;
    }>
  >([]);
  const [socialAnalytics, setSocialAnalytics] = useState<
    Array<{
      accountId: string;
      platform: "instagram" | "facebook";
      username: string;
      totalViews: number | null;
      totalLikes: number;
      totalComments: number;
      avgEngagementRate: number;
      error?: string;
      posts: Array<{
        id: string;
        platform: "instagram" | "facebook";
        title: string;
        url: string;
        thumbnailUrl: string | null;
        mediaType: string;
        publishedAt: string;
        likeCount: number;
        commentCount: number;
        viewCount: number | null;
      }>;
    }>
  >([]);
  const [selectedAnalyticsIdx, setSelectedAnalyticsIdx] = useState(0);
  const [selectedSocialIdx, setSelectedSocialIdx] = useState(0);
  const [seoInput, setSeoInput] = useState("");

  const [queueFilter, setQueueFilter] = useState<string>("all");
  const [showBulkReschedule, setShowBulkReschedule] = useState(false);
  const [showConnectModal, setShowConnectModal] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [desktopSidebarOpen, setDesktopSidebarOpen] = useState(true);
  const [showManualForm, setShowManualForm] = useState(false);
  const [manualAccount, setManualAccount] = useState({
    platform: "instagram",
    externalId: "",
    username: "",
    fullname: "",
    accessToken: "",
    refreshToken: "",
  });
  const [newKeyName, setNewKeyName] = useState("");
  const [runningCron, setRunningCron] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);
  const [payingPlan, setPayingPlan] = useState<string | null>(null);

  const showToast = useCallback((type: "success" | "error", text: string) => {
    setToast({ type, text });
    if (type === "success") {
      setTimeout(() => setToast(null), 6000);
    }
  }, []);

  const copyText = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const meRes = await fetch("/api/auth/me");
      const meData = await meRes.json();
      if (!meData.user) {
        router.push("/login");
        return;
      }
      setUser(meData.user);
      setUsage(meData.usage);

      const reqs = [
        fetch("/api/dashboard/accounts"),
        fetch("/api/dashboard/posts"),
        fetch("/api/dashboard/keys"),
        fetch("/api/dashboard/settings"),
      ];
      if (meData.user.role === "admin") {
        reqs.push(fetch("/api/admin/users"));
      }

      const responses = await Promise.all(reqs);
      const [accData, postData, keyData, setData, adminData] = await Promise.all(
        responses.map((r) => r.json())
      );

      setAccounts(accData.items || []);
      setPosts(postData.items || []);
      setApiKeys(keyData.items || []);
      if (setData.settings) {
        setSettings((prev) => ({ ...prev, ...setData.settings }));
      }
      if (adminData) {
        setAdminUsers(adminData.users || []);
        setAdminStats(adminData.stats || null);
      }
    } catch {
      showToast("error", "Failed to load workspace data.");
    } finally {
      setLoading(false);
    }
  }, [router, showToast]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  // The board follows posts, projects and live numbers; only the newest answer is kept
  useEffect(() => {
    if (loading) return;
    const seq = ++boardSeq.current;
    fetch("/api/dashboard/board")
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("failed"))))
      .then((data: BoardData) => {
        if (seq !== boardSeq.current) return;
        setBoard(data);
        setBoardLoaded(true);
      })
      .catch(() => {
        if (seq === boardSeq.current) showToast("error", "Could not load the content board.");
      });
  }, [loading, posts, projects, analyticsChannels, showToast]);

  const runBoardAction: BoardAction = async (body) => {
    setBoardBusy(true);
    try {
      const res = await fetch("/api/dashboard/board", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not save.");
      boardSeq.current++;
      setBoard(data);
      return true;
    } catch (err) {
      showToast("error", err instanceof Error ? err.message : "Could not save.");
      return false;
    } finally {
      setBoardBusy(false);
    }
  };

  const selectTab = useCallback((nextTab: TabId) => {
    setActiveTab(nextTab);
    if (isSocialTab(nextTab)) {
      setSocialMenuOpen(true);
    } else if (nextTab === "whatsapp") {
      setWhatsappMenuOpen(true);
    }
    setMobileMenuOpen(false);
    if (typeof window !== "undefined") {
      const curProj = new URLSearchParams(window.location.search).get("project");
      const qs = new URLSearchParams();
      if (nextTab !== "overview") qs.set("tab", nextTab);
      if (curProj) qs.set("project", curProj);
      const qStr = qs.toString();
      const nextUrl = qStr ? `/app?${qStr}` : "/app";
      const curUrl = window.location.pathname + window.location.search;
      if (nextUrl !== curUrl) {
        window.history.pushState({ tab: nextTab }, "", nextUrl);
      }
    }
  }, []);

  // Sync browser/mobile Back & Forward buttons with in-app dashboard tabs
  useEffect(() => {
    if (typeof window === "undefined") return;
    const onPopState = () => {
      const sp = new URLSearchParams(window.location.search);
      const rawTab = sp.get("tab");
      const mapped = (
        rawTab === "social" ? "social-dashboard" : rawTab || "overview"
      ) as TabId;
      const target: TabId = TAB_IDS.includes(mapped) ? mapped : "overview";
      setActiveTab(target);
      setMobileMenuOpen(false);
      if (isSocialTab(target)) {
        setSocialMenuOpen(true);
      } else if (target === "whatsapp") {
        setWhatsappMenuOpen(true);
      }
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  const loadAnalytics = useCallback(async () => {
    setAnalyticsLoading(true);
    try {
      const res = await fetch("/api/dashboard/analytics");
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load analytics");
      setAnalyticsChannels(data.youtubeChannels || []);
      setSocialAnalytics(data.socialAccounts || []);
      setSelectedAnalyticsIdx(0);
      setSelectedSocialIdx(0);
    } catch (err) {
      showToast(
        "error",
        err instanceof Error ? err.message : "Failed to load analytics"
      );
    } finally {
      setAnalyticsLoading(false);
    }
  }, [showToast]);

  const showsLiveViews =
    activeTab === "analytics" ||
    activeTab === "social-dashboard" ||
    (activeTab === "queue" && queueFilter === "published");
  useEffect(() => {
    if (showsLiveViews) loadAnalytics();
  }, [activeTab, showsLiveViews, loadAnalytics]);

  useEffect(() => {
    const rawTab = searchParams.get("tab");
    const tab = (
      rawTab === "social" ? "social-dashboard" : rawTab
    ) as TabId | null;
    const resolvedTab = tab && TAB_IDS.includes(tab) ? tab : null;
    if (resolvedTab) {
      setActiveTab(resolvedTab);
      if (isSocialTab(resolvedTab)) {
        setSocialMenuOpen(true);
      } else if (resolvedTab === "whatsapp") {
        setWhatsappMenuOpen(true);
      }
    }
    const err = searchParams.get("error");
    if (err) showToast("error", err);
    const connected = searchParams.get("connected");
    if (connected) {
      const countParam = searchParams.get("count");
      if (countParam === "0") {
        showToast(
          "error",
          `No ${connected} accounts were returned. Please reconnect and select your Facebook Page & Instagram Business account in the Meta popup.`
        );
      } else {
        showToast(
          "success",
          countParam
            ? `Connected ${countParam} ${connected} account(s) successfully!`
            : `Connected ${connected} account(s) successfully!`
        );
      }
    }
    const upgraded = searchParams.get("upgraded");
    if (upgraded) {
      showToast("success", `Plan upgraded to ${upgraded.toUpperCase()}!`);
    }
    if ((err || connected || upgraded) && typeof window !== "undefined") {
      const cleanUrl =
        resolvedTab && resolvedTab !== "overview"
          ? `/app?tab=${resolvedTab}`
          : "/app";
      window.history.replaceState(null, "", cleanUrl);
    }
  }, [searchParams, showToast]);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingFile(true);
    setUploadProgressLabel("Starting upload...");
    try {
      const data = await uploadMediaFile(file, (_pct, label) => {
        setUploadProgressLabel(`Uploading ${label}`);
      });
      setMediaUrls((prev) => [...prev, data.url]);
      showToast("success", `Uploaded ${file.name}`);
    } catch (err) {
      showToast("error", err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploadingFile(false);
      setUploadProgressLabel("");
      e.target.value = "";
    }
  };

  const handleThumbnailUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingThumb(true);
    try {
      const data = await uploadMediaFile(file);
      setYtThumbnailUrl(data.url);
      showToast("success", "Custom thumbnail uploaded!");
    } catch (err) {
      showToast(
        "error",
        err instanceof Error ? err.message : "Thumbnail upload failed"
      );
    } finally {
      setUploadingThumb(false);
      e.target.value = "";
    }
  };

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedAccounts.length === 0) {
      showToast("error", "Select at least one connected account.");
      return;
    }
    setSubmittingPost(true);
    try {
      const scheduledTime =
        scheduleMode === "later" && scheduledAt
          ? new Date(scheduledAt).toISOString()
          : null;
      const parsedTags = ytTags
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean);
      const isMultiPlatform =
        [hasYouTube, hasInstagram, hasFacebook].filter(Boolean).length > 1;
      const res = await fetch("/api/dashboard/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          accountIds: selectedAccounts,
          text: caption,
          platformTexts:
            isMultiPlatform && !useSameText
              ? {
                  youtube: ytDescription,
                  instagram: igCaption,
                  facebook: fbText,
                }
              : undefined,
          mediaUrls,
          scheduledTime,
          cardId: composeCard?.id,
          target: {
            title: ytTitle.trim() || undefined,
            tags: parsedTags.length > 0 ? parsedTags : undefined,
            categoryId: ytCategoryId || "22",
            thumbnailUrl: ytThumbnailUrl.trim() || undefined,
            isMadeForKids: ytMadeForKids,
            shouldNotifySubscribers: ytNotifySubscribers,
            privacyStatus: ytPrivacy,
            mediaType: igMediaType,
            shareToFeed: igShareToFeed,
            altText: igAltText.trim() || undefined,
            fbTitle:
              (isMultiPlatform && useSameText
                ? ytTitle.trim()
                : fbTitle.trim()) || undefined,
            link: fbLink.trim() || undefined,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to submit post");

      const failed = (data.items || []).filter(
        (i: { status: string }) => i.status === "failed"
      );
      if (failed.length > 0) {
        showToast("error", failed[0].errorMessage || "Post failed — check queue");
      } else {
        showToast(
          "success",
          scheduleMode === "later"
            ? `Scheduled ${data.items.length} post(s)!`
            : `Published ${data.items.length} post(s)!`
        );
        setCaption("");
        setYtDescription("");
        setIgCaption("");
        setFbText("");
        setMediaUrls([]);
        setYtTitle("");
        setYtTags("");
        setYtThumbnailUrl("");
        setIgAltText("");
        setFbTitle("");
        setFbLink("");
        setComposeCard(null);
      }
      await loadAll();
      setCalendarKey((k) => k + 1);
      selectTab("queue");
    } catch (err) {
      showToast("error", err instanceof Error ? err.message : "Post error");
    } finally {
      setSubmittingPost(false);
    }
  };

  const handleRunScheduler = async () => {
    setRunningCron(true);
    try {
      const res = await fetch("/api/cron/publish", {
        method: "POST",
        headers: { "x-dashboard-trigger": "1" },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Scheduler failed");
      showToast(
        "success",
        `Scheduler ran: ${data.processed} due (${data.published} published, ${data.failed} failed)`
      );
      await loadAll();
    } catch (err) {
      showToast("error", err instanceof Error ? err.message : "Scheduler failed");
    } finally {
      setRunningCron(false);
    }
  };

  const handleApprovePost = async (
    id: string,
    publishNow = false,
    platform = "youtube"
  ) => {
    if (publishingIds[id]) return;
    const platName =
      platform === "youtube"
        ? "YouTube"
        : platform === "instagram"
        ? "Instagram"
        : "Facebook";
    setPublishingIds((prev) => ({
      ...prev,
      [id]: publishNow
        ? `Uploading media & publishing to ${platName}... Please wait.`
        : "Approving & scheduling inside FlowCrisp...",
    }));
    try {
      const res = await fetch("/api/dashboard/posts", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id,
          action: publishNow ? "approve_publish_now" : "approve",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast("error", data.error || "Approval failed.");
      } else if (data.outcome?.status === "published") {
        showToast("success", `Approved and published to ${platName}!`);
      } else if (data.outcome?.status === "scheduled") {
        showToast(
          "success",
          "Approved! Scheduled inside FlowCrisp — will publish directly at the scheduled time."
        );
      } else if (data.outcome?.status === "publishing") {
        showToast("success", "Already uploading & publishing — please wait.");
      } else {
        showToast("error", data.outcome?.errorMessage || "Upload failed after approval.");
      }
      await loadAll();
    } finally {
      setPublishingIds((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
    }
  };

  const handleRetryPost = async (id: string, platform = "social") => {
    if (publishingIds[id]) return;
    const platName =
      platform === "youtube"
        ? "YouTube"
        : platform === "instagram"
        ? "Instagram"
        : platform === "facebook"
        ? "Facebook"
        : "social platform";
    setPublishingIds((prev) => ({
      ...prev,
      [id]: `Uploading media & publishing to ${platName}... Please wait (do not click again).`,
    }));
    try {
      const res = await fetch("/api/dashboard/posts", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, action: "retry" }),
      });
      const data = await res.json();
      if (data.outcome?.status === "published") {
        showToast("success", `Published to ${platName}!`);
      } else if (data.outcome?.status === "publishing") {
        showToast("success", "Already uploading & publishing — please wait.");
      } else {
        showToast("error", data.outcome?.errorMessage || "Post failed again.");
      }
      await loadAll();
    } finally {
      setPublishingIds((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
    }
  };

  const handleDeletePost = async (id: string) => {
    await fetch(`/api/dashboard/posts?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    showToast("success", "Post deleted.");
    await loadAll();
  };

  const handleDeleteGroup = async (ids: string[]) => {
    for (const id of ids) {
      await fetch(`/api/dashboard/posts?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
    }
    showToast(
      "success",
      ids.length > 1 ? `Deleted ${ids.length} platform posts.` : "Post deleted."
    );
    await loadAll();
  };

  const handleApproveGroup = async (
    items: PostItem[],
    publishNow = false
  ) => {
    for (const item of items) {
      if (item.status === "pending_approval") {
        await handleApprovePost(item.id, publishNow, item.platform);
      }
    }
  };

  const handlePublishGroup = async (items: PostItem[]) => {
    for (const item of items) {
      if (item.status === "scheduled" || item.status === "failed") {
        await handleRetryPost(item.id, item.platform);
      }
    }
  };

  const handleManualAccountSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/dashboard/accounts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(manualAccount),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast("error", data.error || "Failed to add account");
      return;
    }
    showToast("success", "Account added!");
    setShowManualForm(false);
    setManualAccount({
      platform: "instagram",
      externalId: "",
      username: "",
      fullname: "",
      accessToken: "",
      refreshToken: "",
    });
    await loadAll();
  };

  const handleDeleteAccount = async (id: string) => {
    await fetch(`/api/dashboard/accounts?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    showToast("success", "Account removed.");
    await loadAll();
  };

  const handleCreateKey = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/dashboard/keys", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newKeyName || "AI / Project Key" }),
    });
    if (res.ok) {
      setNewKeyName("");
      showToast("success", "New API key created!");
      await loadAll();
    }
  };

  const handleDeleteKey = async (id: string) => {
    await fetch(`/api/dashboard/keys?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    showToast("success", "API key revoked.");
    await loadAll();
  };

  const handleRazorpayUpgrade = async (planId: PaidPlanId) => {
    setPayingPlan(`rzp_${planId}`);
    try {
      const res = await fetch("/api/billing/razorpay/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan: planId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Razorpay order failed");

      // Load Razorpay Checkout script dynamically
      if (!window.Razorpay) {
        await new Promise<void>((resolve, reject) => {
          const script = document.createElement("script");
          script.src = "https://checkout.razorpay.com/v1/checkout.js";
          script.onload = () => resolve();
          script.onerror = () => reject(new Error("Could not load Razorpay SDK"));
          document.body.appendChild(script);
        });
      }

      const rzp = new window.Razorpay!({
        key: data.keyId,
        amount: data.amount,
        currency: data.currency,
        name: "FlowCrisp",
        description: `${data.planName} (30 Days)`,
        order_id: data.orderId,
        prefill: data.user,
        handler: async (response: Record<string, string>) => {
          const verifyRes = await fetch("/api/billing/razorpay/verify", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ ...response, plan: planId }),
          });
          const verifyData = await verifyRes.json();
          if (verifyRes.ok) {
            showToast("success", `Upgraded to ${PLANS[planId].name}!`);
            await loadAll();
          } else {
            showToast("error", verifyData.error || "Payment verification failed");
          }
        },
      });
      rzp.open();
    } catch (err) {
      showToast("error", err instanceof Error ? err.message : "Razorpay error");
    } finally {
      setPayingPlan(null);
    }
  };

  const handleStripeUpgrade = async (planId: PaidPlanId) => {
    setPayingPlan(`stripe_${planId}`);
    try {
      const res = await fetch("/api/billing/stripe/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan: planId }),
      });
      const data = await res.json();
      if (!res.ok || !data.url) {
        throw new Error(data.error || "Stripe checkout failed");
      }
      window.location.href = data.url;
    } catch (err) {
      showToast("error", err instanceof Error ? err.message : "Stripe error");
      setPayingPlan(null);
    }
  };

  const handleAdminPlanChange = async (userId: string, plan: PlanId) => {
    const res = await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, plan }),
    });
    if (res.ok) {
      showToast("success", `Updated user plan to ${plan.toUpperCase()}`);
      await loadAll();
    }
  };

  const handleAdminToggleSuspend = async (userId: string, suspend: boolean, email: string) => {
    if (!window.confirm(`${suspend ? "Suspend" : "Unsuspend"} account ${email}?`)) return;
    const res = await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, suspend }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      showToast("error", data.error || "Failed to update account status");
      return;
    }
    showToast("success", suspend ? `Suspended ${email}` : `Restored ${email}`);
    await loadAll();
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const res = await fetch("/api/dashboard/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save");
      showToast("success", "Global platform settings saved!");
      await loadAll();
    } catch (err) {
      showToast("error", err instanceof Error ? err.message : "Save failed");
    } finally {
      setSavingSettings(false);
    }
  };

  const scheduledCount = posts.filter((p) => p.status === "scheduled").length;
  const publishedCount = posts.filter((p) => p.status === "published").length;
  const failedCount = posts.filter((p) => p.status === "failed").length;
  const primaryKey = apiKeys[0]?.keyValue || "YOUR_API_KEY";
  const baseUrl = settings.appUrl || "https://flowcrisp.com";

  const accountProjectMap = new Map(accounts.map((a) => [a.id, a.projectId || null]));
  const postInProject = (p: PostItem) => {
    if (activeProject === "all") return true;
    const pid = accountProjectMap.get(p.accountId) || null;
    return activeProject === "none" ? !pid : pid === activeProject;
  };
  const filteredPosts = (
    queueFilter === "all"
      ? posts.filter(postInProject)
      : posts.filter((p) => p.status === queueFilter && postInProject(p))
  ).sort((a, b) => {
    if (queueFilter === "scheduled" || queueFilter === "pending_approval") {
      const aTime = a.scheduledTime
        ? new Date(a.scheduledTime).getTime()
        : Number.MAX_SAFE_INTEGER;
      const bTime = b.scheduledTime
        ? new Date(b.scheduledTime).getTime()
        : Number.MAX_SAFE_INTEGER;
      if (aTime !== bTime) return aTime - bTime;
      return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
    }
    if (queueFilter === "published") {
      const aPub = new Date(a.publishedAt || a.createdAt).getTime();
      const bPub = new Date(b.publishedAt || b.createdAt).getTime();
      return bPub - aPub;
    }
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  const mcpSnippet = JSON.stringify(
    {
      mcpServers: {
        flowcrisp: {
          url: `${baseUrl}/api/mcp`,
          headers: {
            Authorization: `Bearer ${primaryKey}`,
          },
        },
      },
    },
    null,
    2
  );

  const selectedAccountObjs = accounts.filter((a) =>
    selectedAccounts.includes(a.id)
  );
  const hasYouTube = selectedAccountObjs.some((a) => a.platform === "youtube");
  const hasInstagram = selectedAccountObjs.some(
    (a) => a.platform === "instagram"
  );
  const hasFacebook = selectedAccountObjs.some(
    (a) => a.platform === "facebook"
  );

  const pendingPosts = posts.filter((p) => p.status === "pending_approval");
  const recentFailedPosts = posts.filter(failedThisWeek);

  const socialSubTabs: Array<{
    id: TabId;
    label: string;
    icon: React.ReactNode;
    badge?: number;
  }> = [
    { id: "social-dashboard", label: "Dashboard", icon: <LayoutDashboard className="h-3.5 w-3.5" /> },
    {
      id: "needs-you",
      label: "Needs You",
      icon: <BellRing className="h-3.5 w-3.5" />,
      badge: board.requests.length + pendingPosts.length + recentFailedPosts.length,
    },
    { id: "board", label: "Content Board", icon: <Columns3 className="h-3.5 w-3.5" /> },
    { id: "compose", label: "Compose & Schedule", icon: <Send className="h-3.5 w-3.5" /> },
    { id: "calendar", label: "Calendar", icon: <CalendarDays className="h-3.5 w-3.5" /> },
    { id: "queue", label: "Posts Queue", icon: <CalendarClock className="h-3.5 w-3.5" /> },
    { id: "comments", label: "Comments & Replies", icon: <MessageSquare className="h-3.5 w-3.5" /> },
    { id: "ig-dms", label: "Instagram DMs", icon: <Inbox className="h-3.5 w-3.5" /> },
    { id: "analytics", label: "Analytics & Explorer", icon: <BarChart3 className="h-3.5 w-3.5" /> },
    { id: "accounts", label: "Social Accounts", icon: <Users className="h-3.5 w-3.5" /> },
  ];

  const isSocialActive = isSocialTab(activeTab);
  const isWhatsAppActive = activeTab === "whatsapp";

  const whatsappSubTabs: Array<{
    id: WhatsAppSubTab;
    label: string;
    icon: React.ReactNode;
  }> = [
    { id: "connect", label: "Connect & Webhook", icon: <Link2 className="h-3.5 w-3.5" /> },
    { id: "chat", label: "Team Chat (2-Way)", icon: <MessageCircle className="h-3.5 w-3.5" /> },
    { id: "broadcasts", label: "Broadcasts & CRM", icon: <Megaphone className="h-3.5 w-3.5" /> },
    { id: "flows", label: "Visual Flow Builder", icon: <GitBranch className="h-3.5 w-3.5" /> },
    { id: "aibot", label: "AI Smart Chatbot", icon: <Bot className="h-3.5 w-3.5" /> },
    { id: "templates", label: "Templates", icon: <FileText className="h-3.5 w-3.5" /> },
    { id: "inbox", label: "Test Sender & Logs", icon: <Inbox className="h-3.5 w-3.5" /> },
    { id: "automation", label: "Auto-Reply & Forwarder", icon: <Webhook className="h-3.5 w-3.5" /> },
  ];

  const workspaceNavItems: Array<{
    id: TabId;
    label: string;
    icon: React.ReactNode;
  }> = [
    { id: "ai", label: "Connect Your AI (MCP)", icon: <Bot className="h-4 w-4" /> },
    { id: "billing", label: "Plans & Billing", icon: <CreditCard className="h-4 w-4" /> },
    ...(user?.role === "admin"
      ? [{ id: "admin" as TabId, label: "Admin Panel", icon: <Shield className="h-4 w-4" /> }]
      : []),
  ];

  const activeNavLabel =
    activeTab === "overview"
      ? "Overview"
      : activeTab === "whatsapp"
      ? `WhatsApp • ${whatsappSubTabs.find((w) => w.id === whatsappSubTab)?.label || "Studio"}`
      : socialSubTabs.find((n) => n.id === activeTab)?.label ||
        workspaceNavItems.find((n) => n.id === activeTab)?.label ||
        "Dashboard";

  return (
    <div className="flex min-h-screen flex-col md:flex-row bg-zinc-950 text-zinc-100">
      {/* Mobile Sticky Top Header Bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-zinc-800/80 bg-zinc-950/95 backdrop-blur px-4 py-3 md:hidden">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-900 text-zinc-200 hover:bg-zinc-850 transition"
            aria-label="Open side menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => selectTab("overview")}
            className="flex items-center gap-2.5 min-w-0 text-left select-none cursor-pointer rounded-lg active:opacity-80 transition"
            aria-label="Go to FlowCrisp Dashboard Overview"
          >
            <img
              src="/logo.png"
              alt="FlowCrisp"
              className="h-8 w-8 shrink-0 rounded-lg object-cover shadow-md shadow-indigo-500/20"
            />
            <div className="min-w-0">
              <p className="font-display text-sm font-bold leading-tight text-zinc-100 truncate">
                FlowCrisp
              </p>
              <p className="text-2xs text-zinc-400 truncate">{activeNavLabel}</p>
            </div>
          </button>
        </div>
        {user && (
          <span className="shrink-0 rounded-full bg-indigo-500/20 border border-indigo-500/30 px-2 py-0.5 text-3xs font-semibold uppercase text-indigo-300 select-none">
            {user.plan}
          </span>
        )}
      </header>

      {/* Mobile Drawer Backdrop */}
      {mobileMenuOpen && (
        <div
          onClick={() => setMobileMenuOpen(false)}
          className="fixed inset-0 z-40 bg-black/70 backdrop-blur-xs md:hidden"
          aria-hidden="true"
        />
      )}

      {/* Side Menu (Slide-over Drawer on Phone, Sticky Collapsible Side Menu on Desktop) */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] bg-zinc-950 md:bg-zinc-900/60 border-r border-zinc-800/80 p-4 flex flex-col justify-between overflow-y-auto transition-transform duration-200 ease-out md:sticky md:top-0 md:h-screen md:shrink-0 md:w-64 ${
          mobileMenuOpen ? "translate-x-0" : "-translate-x-full"
        } ${
          desktopSidebarOpen
            ? "md:translate-x-0 md:flex"
            : "md:hidden"
        }`}
      >
        <div>
          <div className="flex items-center justify-between gap-2 px-2 py-2 mb-5">
            <button
              type="button"
              onClick={() => selectTab("overview")}
              className="flex items-center gap-2.5 min-w-0 text-left select-none cursor-pointer rounded-lg hover:opacity-90 active:opacity-80 transition"
              aria-label="Go to FlowCrisp Dashboard Overview"
            >
              <img
                src="/logo.png"
                alt="FlowCrisp"
                className="h-9 w-9 shrink-0 rounded-xl object-cover shadow-lg shadow-indigo-500/20"
              />
              <div className="min-w-0">
                <h1 className="font-display text-base font-bold tracking-tight text-zinc-100">
                  FlowCrisp
                </h1>
                <p className="text-2xs text-zinc-400 truncate">
                  Social • WhatsApp
                </p>
              </div>
            </button>
            {/* Close button on Mobile */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="md:hidden rounded-lg border border-zinc-800 p-1.5 text-zinc-400 hover:bg-zinc-850 hover:text-zinc-100 transition"
              aria-label="Close side menu"
            >
              <X className="h-4 w-4" />
            </button>
            {/* Collapse button on Desktop */}
            <button
              type="button"
              onClick={() => setDesktopSidebarOpen(false)}
              className="hidden md:inline-flex rounded-lg border border-zinc-800/80 p-1.5 text-zinc-400 hover:bg-zinc-850 hover:text-zinc-100 transition"
              title="Collapse side menu"
              aria-label="Collapse side menu"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          <nav className="space-y-1">
            {/* Overview */}
            <button
              onClick={() => selectTab("overview")}
              className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                activeTab === "overview"
                  ? "bg-indigo-500/15 text-indigo-300 border border-indigo-500/30"
                  : "text-zinc-400 hover:bg-zinc-850/70 hover:text-zinc-100 border border-transparent"
              }`}
            >
              <span className="flex items-center gap-3">
                <LayoutDashboard className="h-4 w-4" />
                Overview
              </span>
            </button>

            <p className="px-3 pt-3 pb-1 text-3xs font-semibold uppercase tracking-wider text-zinc-500">
              Apps
            </p>

            {/* FlowCrisp Social (Collapsible Submenu + In-Page Sub-Tabs) */}
            <div>
              <button
                type="button"
                onClick={() => {
                  if (!isSocialActive) {
                    selectTab("social-dashboard");
                    setSocialMenuOpen(true);
                  } else {
                    setSocialMenuOpen((v) => !v);
                  }
                }}
                className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                  isSocialActive
                    ? "bg-indigo-500/15 text-indigo-300 border border-indigo-500/30"
                    : "text-zinc-400 hover:bg-zinc-850/70 hover:text-zinc-100 border border-transparent"
                }`}
              >
                <span className="flex items-center gap-3">
                  <Send className="h-4 w-4" />
                  Social
                </span>
                {socialMenuOpen ? (
                  <ChevronDown className="h-4 w-4 opacity-70" />
                ) : (
                  <ChevronRight className="h-4 w-4 opacity-70" />
                )}
              </button>

              {socialMenuOpen && (
                <div className="mt-1 ml-3.5 space-y-0.5 border-l border-zinc-800 pl-2.5">
                  {socialSubTabs.map((sub) => (
                    <button
                      key={sub.id}
                      type="button"
                      onClick={() => selectTab(sub.id)}
                      className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium transition ${
                        activeTab === sub.id
                          ? "bg-indigo-500/15 text-indigo-200"
                          : "text-zinc-400 hover:bg-zinc-850/60 hover:text-zinc-100"
                      }`}
                    >
                      {sub.icon}
                      {sub.label}
                      {Boolean(sub.badge) && (
                        <span className="ml-auto rounded-full bg-indigo-600 px-1.5 text-3xs font-bold tabular-nums text-white">
                          {sub.badge}
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* FlowCrisp WhatsApp (Expandable App Group) */}
            <div>
              <button
                type="button"
                onClick={() => {
                  if (!isWhatsAppActive) {
                    selectTab("whatsapp");
                    setWhatsappMenuOpen(true);
                  } else {
                    setWhatsappMenuOpen((v) => !v);
                  }
                }}
                className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                  isWhatsAppActive
                    ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                    : "text-zinc-400 hover:bg-zinc-850/70 hover:text-zinc-100 border border-transparent"
                }`}
              >
                <span className="flex items-center gap-3">
                  <MessageCircle className="h-4 w-4" />
                  WhatsApp
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="rounded-full bg-emerald-500/20 border border-emerald-500/40 px-1.5 py-0.5 text-3xs font-bold text-emerald-300">
                    LIVE
                  </span>
                  {whatsappMenuOpen ? (
                    <ChevronDown className="h-4 w-4 opacity-70" />
                  ) : (
                    <ChevronRight className="h-4 w-4 opacity-70" />
                  )}
                </span>
              </button>

              {whatsappMenuOpen && (
                <div className="mt-1 ml-3.5 space-y-0.5 border-l border-zinc-800 pl-2.5">
                  {whatsappSubTabs.map((sub) => (
                    <button
                      key={sub.id}
                      type="button"
                      onClick={() => {
                        setWhatsappSubTab(sub.id);
                        selectTab("whatsapp");
                      }}
                      className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium transition ${
                        isWhatsAppActive && whatsappSubTab === sub.id
                          ? "bg-emerald-500/15 text-emerald-200"
                          : "text-zinc-400 hover:bg-zinc-850/60 hover:text-zinc-100"
                      }`}
                    >
                      {sub.icon}
                      <span className="truncate">{sub.label}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <p className="px-3 pt-3 pb-1 text-3xs font-semibold uppercase tracking-wider text-zinc-500">
              Workspace
            </p>

            {/* Workspace Items (MCP, Billing, Admin) */}
            {workspaceNavItems.map((item) => (
              <button
                key={item.id}
                onClick={() => selectTab(item.id)}
                className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                  activeTab === item.id
                    ? "bg-indigo-500/15 text-indigo-300 border border-indigo-500/30"
                    : "text-zinc-400 hover:bg-zinc-850/70 hover:text-zinc-100 border border-transparent"
                }`}
              >
                <span className="flex items-center gap-3">
                  {item.icon}
                  {item.label}
                </span>
              </button>
            ))}
          </nav>
        </div>

        {/* User Profile & Usage */}
        {user && (
          <div className="mt-6 space-y-3 rounded-xl border border-zinc-800 bg-zinc-900/90 p-3.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate font-semibold text-zinc-100">{user.name}</p>
                <p className="truncate text-2xs text-zinc-400">{user.email}</p>
              </div>
              <span className="rounded-full bg-indigo-500/20 border border-indigo-500/30 px-2 py-0.5 text-3xs font-semibold uppercase text-indigo-300">
                {user.plan}
              </span>
            </div>

            {usage && (
              <div className="space-y-1 text-2xs text-zinc-400 border-t border-zinc-800 pt-2">
                <div className="flex justify-between">
                  <span>Monthly Posts</span>
                  <span className="text-zinc-200">
                    {usage.postsThisMonth} / {usage.plan.maxPostsPerMonth}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Accounts</span>
                  <span className="text-zinc-200">
                    {usage.accountsUsed} /{" "}
                    {usage.plan.maxAccounts === -1 ? "∞" : usage.plan.maxAccounts}
                  </span>
                </div>
                {typeof usage.maxResearchPerDay === "number" && (
                  <div className="flex justify-between">
                    <span>YT Research / Day</span>
                    <span className="text-emerald-300">
                      {usage.researchToday ?? 0} / {usage.maxResearchPerDay}
                    </span>
                  </div>
                )}
              </div>
            )}

            <button
              onClick={handleLogout}
              className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-zinc-800 py-1.5 text-zinc-400 hover:bg-zinc-850 hover:text-zinc-100 transition"
            >
              <LogOut className="h-3.5 w-3.5" /> Log out
            </button>
          </div>
        )}
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0 overflow-y-auto p-4 sm:p-5 md:p-8 max-w-6xl w-full mx-auto">
        {!desktopSidebarOpen && (
          <div className="hidden md:flex items-center gap-2 mb-4">
            <button
              type="button"
              onClick={() => setDesktopSidebarOpen(true)}
              className="inline-flex items-center gap-2 rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-zinc-850 transition"
            >
              <Menu className="h-4 w-4" />
              Open Menu
            </button>
          </div>
        )}
        {toast && (
          <div
            className={`mb-6 flex items-center justify-between rounded-xl border px-4 py-3 text-sm ${
              toast.type === "success"
                ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-200"
                : "border-rose-500/30 bg-rose-500/10 text-rose-200"
            }`}
          >
            <span>{toast.text}</span>
            <button
              onClick={() => setToast(null)}
              className="text-xs opacity-70 hover:opacity-100"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* FLOWCRISP SOCIAL PROJECT SWITCHER (Navigation lives cleanly in the left sidebar) */}
        {isSocialActive && (
          <div className="mb-5 space-y-2.5 border-b border-zinc-800/80 pb-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <Send className="h-4 w-4 text-indigo-400" />
                <span className="text-sm font-bold text-zinc-100">FlowCrisp Social</span>
                <span className="rounded-full bg-indigo-500/15 border border-indigo-500/30 px-2 py-0.5 text-3xs font-medium text-indigo-300">
                  Publishing • Comments • SEO
                </span>
              </div>
            </div>
            {/* PROJECT SWITCHER */}
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <span className="mr-1 text-2xs font-semibold uppercase tracking-wide text-zinc-500">Project</span>
              <button
                type="button"
                onClick={() => setActiveProject("all")}
                className={`rounded-full border px-3 py-1 text-xs font-medium transition ${activeProject === "all" ? "border-indigo-500/60 bg-indigo-500/20 text-indigo-100" : "border-zinc-800 bg-zinc-900/70 text-zinc-400 hover:text-zinc-100"}`}
              >
                All Projects ({accounts.length})
              </button>
              {projects.map((pr) => (
                <button
                  key={pr.id}
                  type="button"
                  onClick={() => setActiveProject(pr.id)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition ${activeProject === pr.id ? "bg-zinc-850 text-zinc-100" : "border-zinc-800 bg-zinc-900/70 text-zinc-400 hover:text-zinc-100"}`}
                  style={activeProject === pr.id ? { borderColor: pr.color } : undefined}
                >
                  <span className="h-2 w-2 rounded-full" style={{ background: pr.color }} />
                  {pr.name} ({pr.accountCount || 0})
                </button>
              ))}
              {unassignedCount > 0 && (
                <button
                  type="button"
                  onClick={() => setActiveProject("none")}
                  className={`rounded-full border px-3 py-1 text-xs font-medium transition ${activeProject === "none" ? "border-zinc-500 bg-zinc-850 text-zinc-100" : "border-dashed border-zinc-700 text-zinc-500 hover:text-zinc-100"}`}
                >
                  Unassigned ({unassignedCount})
                </button>
              )}
              <button
                type="button"
                onClick={() => selectTab("accounts")}
                className="rounded-full border border-dashed border-indigo-500/40 px-3 py-1 text-xs font-medium text-indigo-300 hover:bg-indigo-500/10"
              >
                + New Project
              </button>
            </div>
            {(() => {
              const soonCutoff = Date.now() + 7 * 24 * 60 * 60 * 1000;
              const expiring = accounts.filter(
                (a) =>
                  a.platform !== "youtube" &&
                  a.tokenExpiresAt &&
                  !Number.isNaN(new Date(a.tokenExpiresAt).getTime()) &&
                  new Date(a.tokenExpiresAt).getTime() <= soonCutoff
              );
              if (expiring.length === 0) return null;
              return (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/40 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-200">
                  <div className="flex items-center gap-2">
                    <AlertCircle className="h-4 w-4 shrink-0 text-amber-400" />
                    <span>
                      <strong>{expiring.length}</strong> connected account token
                      {expiring.length > 1 ? "s are" : " is"} expired or expiring within 7 days (
                      {expiring.map((a) => a.fullname).slice(0, 3).join(", ")}). Reconnect to prevent missed scheduled posts.
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowConnectModal(true)}
                    className="shrink-0 rounded-lg border border-amber-400/40 bg-amber-500/20 px-3 py-1 text-xs font-semibold text-amber-100 hover:bg-amber-500/30"
                  >
                    Reconnect →
                  </button>
                </div>
              );
            })()}
          </div>
        )}

        {/* SOCIAL APP DASHBOARD */}
        {activeTab === "social-dashboard" && (
          <SocialDashboardPanel
            projects={projects}
            accounts={accounts}
            posts={posts}
            youtubeChannels={analyticsChannels}
            socialAnalytics={socialAnalytics}
            analyticsLoading={analyticsLoading}
            publishingIds={publishingIds}
            onApprovePost={(id, publishNow, platform) =>
              handleApprovePost(id, publishNow, platform)
            }
            onRetryPost={(id, platform) => handleRetryPost(id, platform)}
            onRefreshLive={loadAnalytics}
            onSelectProject={(projectId) => setActiveProject(projectId)}
            onNavigateTab={(tab) => selectTab(tab)}
            onOpenConnect={() => setShowConnectModal(true)}
            openRequests={board.requests.length}
            channelAlerts={
              <ChannelAlerts
                channels={board.health}
                busy={boardBusy}
                onAction={runBoardAction}
                onOpenBoard={(projectId) => {
                  setActiveProject(projectId);
                  selectTab("board");
                }}
                onMakeProject={handleMakeProject}
              />
            }
          />
        )}

        {activeTab === "needs-you" && (
          <NeedsYouPanel
            projects={board.projects}
            requests={board.requests.filter((r) =>
              activeProject === "all" || r.projectId === activeProject
            )}
            pendingPosts={pendingPosts.filter(postInProject)}
            failedPosts={recentFailedPosts.filter(postInProject)}
            projectOfAccount={(id) => projectById.get(accountProjectMap.get(id) || "")}
            defaultProjectId={projectById.has(activeProject) ? activeProject : ""}
            publishingIds={publishingIds}
            busy={boardBusy}
            onAction={runBoardAction}
            onApprovePosts={handleApproveGroup}
            onRetryPost={(p) => handleRetryPost(p.id, p.platform)}
            onOpenQueue={() => selectTab("queue")}
          />
        )}

        {activeTab === "board" && (
          <ContentBoardPanel
            projects={board.projects}
            cards={board.cards}
            requests={board.requests}
            activity={board.activity}
            activeProject={activeProject}
            loading={!boardLoaded}
            busy={boardBusy}
            onAction={runBoardAction}
            onNewProject={() => selectTab("accounts")}
            onCreatePost={(card) => {
              setComposeCard(card);
              setActiveProject(card.projectId);
              setSelectedAccounts(
                accounts.filter((a) => a.projectId === card.projectId).map((a) => a.id)
              );
              setYtTitle(card.title.slice(0, 100));
              setFbTitle(card.title);
              setCaption((prev) => prev || card.title);
              selectTab("compose");
            }}
          />
        )}

        {/* OVERVIEW */}
        {activeTab === "overview" && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-bold text-zinc-100">Overview</h2>
                <p className="text-sm text-zinc-400">
                  Manage your social automation from here or let your AI control
                  it via MCP.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => setShowConnectModal(true)}
                  className="inline-flex items-center gap-2 rounded-lg border border-indigo-500/40 bg-indigo-500/15 px-3.5 py-2 text-sm font-medium text-indigo-200 hover:bg-indigo-500/25 transition"
                >
                  <Plus className="h-4 w-4" /> Connect Account
                </button>
                <button
                  onClick={handleRunScheduler}
                  disabled={runningCron}
                  className="inline-flex items-center gap-2 rounded-lg border border-zinc-700 bg-zinc-850 px-3.5 py-2 text-sm font-medium text-zinc-100 hover:bg-zinc-700 disabled:opacity-50"
                >
                  <RefreshCw
                    className={`h-4 w-4 ${runningCron ? "animate-spin" : ""}`}
                  />
                  Run Scheduler
                </button>
                <button
                  onClick={() => selectTab("compose")}
                  className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
                >
                  <Plus className="h-4 w-4" /> New Post
                </button>
              </div>
            </div>

            {PUBLIC_BETA_FREE_MODE && user?.plan === "free" && (
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/8 p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <p className="text-sm font-semibold text-emerald-200">
                    🎉 Founding Creator Public Beta — All Apps Unlocked Free ($0/mo)
                  </p>
                  <p className="text-xs text-zinc-300">
                    You have full access to FlowCrisp Social (10 accounts, 300 posts/mo), WhatsApp Cloud API (2 numbers, 0% markup), and all 38 MCP tools. Early creators lock 50% off forever when paid tiers launch.
                  </p>
                </div>
                <span className="rounded-full border border-emerald-500/40 bg-emerald-500/15 px-3 py-1 text-2xs font-bold text-emerald-300">
                  FOUNDING BETA
                </span>
              </div>
            )}

            {(() => {
              const steps = [
                {
                  done: projects.length > 0,
                  title: "Create a Brand Project",
                  desc: "Organize IG, FB & YouTube accounts by brand (e.g. Clues & Lies).",
                  actionLabel: "Create Project",
                  onClick: () => selectTab("accounts"),
                },
                {
                  done: accounts.length > 0,
                  title: "Connect Your First Social Account",
                  desc: "Link Instagram, Facebook Page, or YouTube channel in 1 click.",
                  actionLabel: "Connect Account",
                  onClick: () => setShowConnectModal(true),
                },
                {
                  done: posts.length > 0,
                  title: "Schedule or Publish a Post",
                  desc: "Upload video/image, pick accounts & schedule on your Calendar.",
                  actionLabel: "Open Compose",
                  onClick: () => selectTab("compose"),
                },
                {
                  done: apiKeys.length > 0 && posts.length > 0,
                  title: "Connect Claude / ChatGPT / n8n via MCP",
                  desc: "Copy your personal API key & paste https://flowcrisp.com/api/mcp.",
                  actionLabel: "MCP Setup",
                  onClick: () => selectTab("ai"),
                },
              ];
              const completed = steps.filter((s) => s.done).length;
              if (completed === steps.length) return null;
              return (
                <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-zinc-100">
                        Quick Start Checklist ({completed}/{steps.length} complete)
                      </h3>
                      <p className="text-xs text-zinc-400">
                        Get your workspace live in under 3 minutes.
                      </p>
                    </div>
                    <div className="h-2 w-36 overflow-hidden rounded-full bg-zinc-850">
                      <div
                        className="h-full rounded-full bg-indigo-500 transition-all"
                        style={{ width: `${(completed / steps.length) * 100}%` }}
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {steps.map((st, idx) => (
                      <div
                        key={st.title}
                        className={`flex items-start justify-between gap-3 rounded-lg border p-3 ${
                          st.done
                            ? "border-emerald-500/30 bg-emerald-500/5"
                            : "border-zinc-800 bg-zinc-950/60"
                        }`}
                      >
                        <div className="flex items-start gap-2.5 min-w-0">
                          <span
                            className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-2xs font-bold ${
                              st.done
                                ? "bg-emerald-500/20 text-emerald-300"
                                : "bg-zinc-850 text-zinc-400"
                            }`}
                          >
                            {st.done ? "✓" : idx + 1}
                          </span>
                          <div className="min-w-0">
                            <p
                              className={`text-xs font-semibold ${
                                st.done ? "text-emerald-300 line-through opacity-80" : "text-zinc-100"
                              }`}
                            >
                              {st.title}
                            </p>
                            <p className="text-2xs text-zinc-400 mt-0.5">{st.desc}</p>
                          </div>
                        </div>
                        {!st.done && (
                          <button
                            type="button"
                            onClick={st.onClick}
                            className="shrink-0 rounded-md border border-indigo-500/40 bg-indigo-500/15 px-2.5 py-1 text-2xs font-semibold text-indigo-200 hover:bg-indigo-500/25"
                          >
                            {st.actionLabel}
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })()}

            {(() => {
              const pendingApprovalCount = posts.filter(
                (p) => p.status === "pending_approval"
              ).length;
              const stats = [
                {
                  label: "Pending Approval",
                  value: pendingApprovalCount,
                  accent:
                    pendingApprovalCount > 0
                      ? "text-indigo-400"
                      : "text-zinc-400",
                  highlight: pendingApprovalCount > 0,
                  sub: pendingApprovalCount > 0 ? "Tap to Review →" : undefined,
                  onClick: () => {
                    setQueueFilter("pending_approval");
                    selectTab("queue");
                  },
                },
                {
                  label: "Connected Accounts",
                  value: accounts.length,
                  accent: "text-indigo-400",
                  highlight: false,
                  onClick: () => selectTab("accounts"),
                },
                {
                  label: "Scheduled",
                  value: scheduledCount,
                  accent: "text-amber-400",
                  highlight: false,
                  onClick: () => {
                    setQueueFilter("scheduled");
                    selectTab("queue");
                  },
                },
                {
                  label: "Published",
                  value: publishedCount,
                  accent: "text-emerald-400",
                  highlight: false,
                  onClick: () => {
                    setQueueFilter("published");
                    selectTab("queue");
                  },
                },
                {
                  label: "Failed",
                  value: failedCount,
                  accent: "text-rose-400",
                  highlight: false,
                  onClick: () => {
                    setQueueFilter("failed");
                    selectTab("queue");
                  },
                },
              ];
              return (
                <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
                  {stats.map((stat) => (
                    <button
                      type="button"
                      key={stat.label}
                      onClick={stat.onClick}
                      className={`text-left rounded-xl border p-5 transition hover:border-indigo-500/50 ${
                        stat.highlight
                          ? "col-span-2 lg:col-span-1 border-indigo-500/50 bg-indigo-500/10"
                          : "border-zinc-800 bg-zinc-900/60"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-medium text-zinc-400">
                          {stat.label}
                        </p>
                        {stat.highlight && (
                          <span className="h-2 w-2 rounded-full bg-indigo-500 animate-pulse" />
                        )}
                      </div>
                      <p className={`mt-2 text-3xl font-bold ${stat.accent}`}>
                        {loading ? "—" : stat.value}
                      </p>
                      {stat.sub && (
                        <p className="mt-1 text-2xs font-semibold text-indigo-300">
                          {stat.sub}
                        </p>
                      )}
                    </button>
                  ))}
                </div>
              );
            })()}

            {/* FlowCrisp Suite — Live Apps & Tools Launcher */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="rounded-xl border border-indigo-500/30 bg-indigo-500/5 p-4 flex flex-col justify-between gap-3">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-300">
                      <Send className="h-3.5 w-3.5" /> FlowCrisp Social
                    </span>
                    <span className="rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 text-3xs font-semibold text-emerald-300">
                      LIVE
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs text-zinc-400">
                    Schedule &amp; publish Reels, Shorts &amp; Posts to Instagram, Facebook Pages, and YouTube (Web Dashboard).
                  </p>
                </div>
                <button
                  onClick={() => selectTab("social-dashboard")}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-300 hover:text-indigo-200"
                >
                  Open Social Dashboard <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4 flex flex-col justify-between gap-3">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-300">
                      <MessageCircle className="h-3.5 w-3.5" /> FlowCrisp WhatsApp
                    </span>
                    <span className="rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 text-3xs font-semibold text-emerald-300">
                      LIVE
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs text-zinc-400">
                    Official Meta WhatsApp Cloud API v27.0 + Coexistence with 0% Meta markup, 2-way chat, broadcasts &amp; AI bot.
                  </p>
                </div>
                <button
                  onClick={() => selectTab("whatsapp")}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-300 hover:text-emerald-200"
                >
                  Open WhatsApp Studio <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-4 flex flex-col justify-between gap-3">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-300">
                      <TrendingUp className="h-3.5 w-3.5" /> YouTube Explorer
                    </span>
                    <span className="rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 text-3xs font-semibold text-emerald-300">
                      LIVE
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs text-zinc-400">
                    Search videos, view official YouTube Data API v3 statistics (views, likes, comments, subscribers), and inspect channels.
                  </p>
                </div>
                <button
                  onClick={() => selectTab("analytics")}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-amber-300 hover:text-amber-200"
                >
                  Open YouTube Explorer <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* AI Control Banner */}
            <div className="rounded-xl border border-indigo-500/30 bg-indigo-500/5 p-5 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h3 className="text-sm font-semibold text-indigo-300 flex items-center gap-2">
                  <Bot className="h-4 w-4" />
                  Control FlowCrisp Social from Claude, ChatGPT, Cursor or Antigravity
                </h3>
                <p className="mt-1 text-xs text-zinc-400">
                  MCP Endpoint: <code className="text-indigo-300">{baseUrl}/api/mcp</code>{" "}
                  • OpenAPI: <code className="text-indigo-300">{baseUrl}/api/openapi.json</code>
                </p>
              </div>
              <button
                onClick={() => selectTab("ai")}
                className="rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
              >
                Copy AI Setup Config →
              </button>
            </div>

            <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 overflow-hidden">
              <div className="border-b border-zinc-800 px-5 py-3.5 flex items-center justify-between">
                <h3 className="text-sm font-semibold text-zinc-100">Recent Activity</h3>
                <button
                  onClick={() => selectTab("queue")}
                  className="text-xs text-indigo-400 hover:text-indigo-300"
                >
                  View all →
                </button>
              </div>
              {posts.length === 0 ? (
                <div className="p-8 text-center text-sm text-zinc-400">
                  No posts yet. Connect a social account or ask your AI via MCP to
                  schedule a post!
                </div>
              ) : (
                <div className="divide-y divide-zinc-800/80">
                  {posts.slice(0, 6).map((post) => (
                    <div
                      key={post.id}
                      className="flex flex-col gap-1.5 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:gap-3"
                    >
                      <div className="min-w-0 sm:flex-1">
                        <div className="flex flex-wrap items-center gap-2 mb-1">
                          <PlatformBadge platform={post.platform} />
                          <span className="text-xs font-medium text-zinc-300">
                            {post.accountFullname}
                          </span>
                          <StatusBadge status={post.status} />
                        </div>
                        <p className="truncate text-sm text-zinc-300">
                          {post.text || "(No caption)"}
                        </p>
                      </div>
                      <div className="text-xs text-zinc-500">
                        {post.scheduledTime
                          ? new Date(post.scheduledTime).toLocaleString()
                          : new Date(post.createdAt).toLocaleString()}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* COMPOSE */}
        {activeTab === "calendar" && (
          <ContentCalendar
            accounts={accounts}
            projects={projects}
            activeProject={activeProject}
            refreshKey={calendarKey}
            onNotify={showToast}
            onChanged={loadAll}
            onOpenPost={(items, initialId) =>
              setEditModalState({
                posts: items as unknown as PostItem[],
                initialPostId: initialId,
              })
            }
            onCreateOnDate={(d) => {
              const pad = (n: number) => String(n).padStart(2, "0");
              setScheduleMode("later");
              setScheduledAt(`${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T10:00`);
              if (activeProject !== "all") {
                setSelectedAccounts(visibleAccounts.map((a) => a.id));
              }
              selectTab("compose");
            }}
          />
        )}

        {activeTab === "compose" && (
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl font-bold text-zinc-100">Compose & Schedule</h2>
              <p className="text-sm text-zinc-400">
                Publish immediately or schedule across Instagram, Facebook, and YouTube.
              </p>
            </div>
            <form
              onSubmit={handleCreatePost}
              className="space-y-5 rounded-xl border border-zinc-800 bg-zinc-900/60 p-6"
            >
              {composeCard && (
                <p className="flex items-center justify-between gap-3 rounded-lg border border-indigo-500/40 bg-indigo-500/10 px-3 py-2 text-xs text-indigo-200">
                  <span className="min-w-0 truncate">
                    From the board: <strong>{composeCard.title}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => setComposeCard(null)}
                    className="shrink-0 font-semibold hover:text-indigo-100"
                  >
                    Unlink
                  </button>
                </p>
              )}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <label className="block text-sm font-medium text-zinc-200">
                    Target Accounts
                    {activeProject !== "all" && (
                      <span className="ml-2 text-xs font-normal text-zinc-500">
                        (filtered by project)
                      </span>
                    )}
                  </label>
                  {visibleAccounts.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        const ids = visibleAccounts.map((a) => a.id);
                        const allOn = ids.every((id) => selectedAccounts.includes(id));
                        setSelectedAccounts((prev) =>
                          allOn
                            ? prev.filter((id) => !ids.includes(id))
                            : Array.from(new Set([...prev, ...ids]))
                        );
                      }}
                      className="text-xs font-medium text-indigo-300 hover:text-indigo-200"
                    >
                      {visibleAccounts.every((a) => selectedAccounts.includes(a.id))
                        ? "Deselect all"
                        : activeProject === "all"
                        ? "Select all"
                        : "Select all in project"}
                    </button>
                  )}
                </div>
                {accounts.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-zinc-700 p-4 text-sm text-zinc-400">
                    No social accounts connected.{" "}
                    <button
                      type="button"
                      onClick={() => setShowConnectModal(true)}
                      className="text-indigo-400 underline hover:text-indigo-300"
                    >
                      Connect account →
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {visibleAccounts.map((acc) => {
                      const checked = selectedAccounts.includes(acc.id);
                      return (
                        <button
                          key={acc.id}
                          type="button"
                          onClick={() =>
                            setSelectedAccounts((prev) =>
                              checked
                                ? prev.filter((id) => id !== acc.id)
                                : [...prev, acc.id]
                            )
                          }
                          className={`flex items-center justify-between rounded-lg border p-3 text-left transition ${
                            checked
                              ? "border-indigo-500 bg-indigo-500/15"
                              : "border-zinc-800 bg-zinc-950/60 hover:border-zinc-700"
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-zinc-100">
                              {acc.fullname}
                            </p>
                            <p className="truncate text-xs text-zinc-400">
                              @{acc.username.replace(/^@+/, "")}
                            </p>
                          </div>
                          <PlatformBadge platform={acc.platform} />
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {(() => {
                const selectedPlatformCount = [
                  hasYouTube,
                  hasInstagram,
                  hasFacebook,
                ].filter(Boolean).length;
                const showSharedBox =
                  selectedPlatformCount <= 1 || useSameText;
                const singleLabel =
                  selectedPlatformCount === 1
                    ? hasYouTube
                      ? "YouTube Description"
                      : hasInstagram
                        ? "Instagram Caption"
                        : "Facebook Post Text"
                    : "Shared Caption / Description (All Selected Platforms)";
                const singlePlaceholder =
                  selectedPlatformCount === 1 && hasYouTube
                    ? "Write your YouTube video description, timestamps, and links..."
                    : selectedPlatformCount === 1 && hasInstagram
                      ? "Write your Instagram caption and hashtags..."
                      : "Write your caption, description, and hashtags...";

                return (
                  <div className="space-y-2.5">
                    {selectedPlatformCount > 1 && (
                      <label className="flex items-center gap-2.5 rounded-lg border border-indigo-500/30 bg-indigo-500/10 px-3.5 py-2.5 text-xs font-medium text-indigo-200 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={useSameText}
                          onChange={(e) => {
                            const next = e.target.checked;
                            setUseSameText(next);
                            if (!next && caption.trim()) {
                              if (!ytDescription) setYtDescription(caption);
                              if (!igCaption) setIgCaption(caption);
                              if (!fbText) setFbText(caption);
                            }
                          }}
                          className="rounded border-zinc-600 bg-zinc-950 text-indigo-500"
                        />
                        Use same title &amp; caption/description for all selected platforms
                        <span className="ml-auto text-2xs text-indigo-300/80">
                          {useSameText ? "Shared mode" : "Custom per platform"}
                        </span>
                      </label>
                    )}

                    {showSharedBox && (
                      <div>
                        <label className="block text-sm font-medium text-zinc-200 mb-1.5">
                          {singleLabel}
                        </label>
                        <textarea
                          rows={4}
                          value={caption}
                          onChange={(e) => setCaption(e.target.value)}
                          placeholder={singlePlaceholder}
                          className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-zinc-100 focus:border-indigo-500 focus:outline-none"
                        />
                      </div>
                    )}
                  </div>
                );
              })()}

              <div>
                <label className="block text-sm font-medium text-zinc-200 mb-1.5">
                  Media (Images / Videos / Reels / Shorts)
                </label>
                <div className="flex flex-wrap gap-2">
                  <input
                    type="url"
                    value={mediaUrlInput}
                    onChange={(e) => setMediaUrlInput(e.target.value)}
                    placeholder="Paste public image/video URL"
                    className="flex-1 min-w-[220px] rounded-lg border border-zinc-800 bg-zinc-950 px-3.5 py-2 text-sm text-zinc-100 focus:border-indigo-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (mediaUrlInput.trim()) {
                        setMediaUrls((p) => [...p, mediaUrlInput.trim()]);
                        setMediaUrlInput("");
                      }
                    }}
                    className="rounded-lg border border-zinc-700 bg-zinc-850 px-3.5 py-2 text-sm text-zinc-200 hover:bg-zinc-700"
                  >
                    Add URL
                  </button>
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-indigo-500/40 bg-indigo-500/15 px-3.5 py-2 text-sm font-medium text-indigo-200 hover:bg-indigo-500/25">
                    <Upload className="h-4 w-4" />
                    {uploadingFile
                      ? uploadProgressLabel || "Uploading..."
                      : "Upload File (up to 5 GB)"}
                    <input
                      type="file"
                      accept="image/*,video/*"
                      onChange={handleFileUpload}
                      className="hidden"
                      disabled={uploadingFile}
                    />
                  </label>
                </div>
                {mediaUrls.length > 0 && (
                  <div className="mt-3 space-y-2">
                    <div className="flex items-center justify-between text-2xs text-zinc-400">
                      <span>
                        {mediaUrls.length} media file{mediaUrls.length > 1 ? "s" : ""} attached (click any thumbnail to preview full size)
                      </span>
                      {mediaUrls.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setMediaUrls([])}
                          className="text-rose-400 hover:text-rose-300"
                        >
                          Clear all
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                      {mediaUrls.map((url, idx) => {
                        const isVideo = /\.(mp4|mov|webm|m4v)(\?|$)/i.test(url);
                        return (
                          <div
                            key={`${url}-${idx}`}
                            className="group relative overflow-hidden rounded-xl border border-zinc-800 bg-zinc-950 flex flex-col"
                          >
                            <button
                              type="button"
                              onClick={() => setPreviewMediaUrl(url)}
                              className="relative aspect-[4/5] w-full overflow-hidden bg-zinc-900 flex items-center justify-center"
                              title="Click to preview full size"
                            >
                              {isVideo ? (
                                <video
                                  src={url}
                                  muted
                                  playsInline
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                <img
                                  src={url}
                                  alt={`Media ${idx + 1}`}
                                  className="h-full w-full object-cover transition group-hover:scale-105"
                                />
                              )}
                              <span className="absolute top-1.5 left-1.5 rounded-full bg-black/75 border border-white/15 px-2 py-0.5 text-3xs font-bold text-white">
                                #{idx + 1}
                              </span>
                              {isVideo && (
                                <span className="absolute bottom-1.5 left-1.5 rounded-full bg-black/75 px-2 py-0.5 text-3xs font-semibold text-white">
                                  VIDEO
                                </span>
                              )}
                            </button>
                            <div className="flex items-center justify-between gap-1 border-t border-zinc-800 px-2 py-1.5 text-3xs">
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  disabled={idx === 0}
                                  onClick={() =>
                                    setMediaUrls((prev) => {
                                      const next = [...prev];
                                      [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
                                      return next;
                                    })
                                  }
                                  className="rounded border border-zinc-800 px-1.5 py-0.5 text-zinc-400 hover:text-zinc-100 disabled:opacity-30"
                                  title="Move left"
                                >
                                  ←
                                </button>
                                <button
                                  type="button"
                                  disabled={idx === mediaUrls.length - 1}
                                  onClick={() =>
                                    setMediaUrls((prev) => {
                                      const next = [...prev];
                                      [next[idx + 1], next[idx]] = [next[idx], next[idx + 1]];
                                      return next;
                                    })
                                  }
                                  className="rounded border border-zinc-800 px-1.5 py-0.5 text-zinc-400 hover:text-zinc-100 disabled:opacity-30"
                                  title="Move right"
                                >
                                  →
                                </button>
                              </div>
                              <button
                                type="button"
                                onClick={() =>
                                  setMediaUrls((p) => p.filter((_, i) => i !== idx))
                                }
                                className="text-rose-400 hover:text-rose-300 font-medium"
                              >
                                Remove
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Full-size Media Preview Lightbox */}
                {previewMediaUrl && (
                  <div
                    onClick={() => setPreviewMediaUrl(null)}
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
                  >
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="relative max-h-[90vh] max-w-3xl w-full rounded-2xl border border-zinc-800 bg-zinc-950 p-4 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <a
                          href={previewMediaUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 truncate text-xs text-indigo-300 hover:text-indigo-200"
                        >
                          <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                          <span className="truncate">{previewMediaUrl}</span>
                        </a>
                        <button
                          type="button"
                          onClick={() => setPreviewMediaUrl(null)}
                          className="rounded-lg border border-zinc-700 bg-zinc-900 p-1.5 text-zinc-300 hover:text-zinc-100"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                      <div className="flex items-center justify-center overflow-hidden rounded-xl bg-black/60 max-h-[75vh]">
                        {/\.(mp4|mov|webm|m4v)(\?|$)/i.test(previewMediaUrl) ? (
                          <video
                            src={previewMediaUrl}
                            controls
                            autoPlay
                            className="max-h-[75vh] w-auto rounded-lg"
                          />
                        ) : (
                          <img
                            src={previewMediaUrl}
                            alt="Full preview"
                            className="max-h-[75vh] w-auto object-contain rounded-lg"
                          />
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Dynamic Platform-Specific Settings */}
              <div className="space-y-4 pt-3 border-t border-zinc-800">
                {!hasYouTube && !hasInstagram && !hasFacebook && (
                  <p className="text-xs text-zinc-500">
                    Select one or more target accounts above to see platform-specific options (YouTube Tags/Thumbnail, Instagram Format, Facebook Link).
                  </p>
                )}

                {hasYouTube && (
                  <div className="rounded-xl border border-red-500/25 bg-red-500/[0.04] p-4 space-y-3.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold uppercase tracking-wider text-red-300">
                        YouTube Options
                      </span>
                      <span className="text-2xs text-zinc-400">
                        Applies to selected YouTube channel(s)
                      </span>
                    </div>

                    {[hasYouTube, hasInstagram, hasFacebook].filter(Boolean).length > 1 &&
                      !useSameText && (
                        <div>
                          <label className="block text-xs font-medium text-zinc-300 mb-1">
                            YouTube Description
                          </label>
                          <textarea
                            rows={3}
                            value={ytDescription}
                            onChange={(e) => setYtDescription(e.target.value)}
                            placeholder="Write your YouTube-specific description, chapters, and links..."
                            className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-red-500/60 focus:outline-none"
                          />
                        </div>
                      )}

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="text-xs font-medium text-zinc-300">
                            Video Title
                          </label>
                          <span className="text-2xs text-zinc-500">
                            {ytTitle.length}/100
                          </span>
                        </div>
                        <input
                          type="text"
                          maxLength={100}
                          value={ytTitle}
                          onChange={(e) => setYtTitle(e.target.value)}
                          placeholder="Defaults to first line of description"
                          className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-red-500/60 focus:outline-none"
                        />
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <label className="text-xs font-medium text-zinc-300">
                            Tags (comma-separated)
                          </label>
                          <span className="text-2xs text-zinc-500">
                            {ytTags
                              .split(",")
                              .map((t) => t.trim())
                              .filter(Boolean).length}{" "}
                            tags
                          </span>
                        </div>
                        <input
                          type="text"
                          value={ytTags}
                          onChange={(e) => setYtTags(e.target.value)}
                          placeholder="e.g. finance, shorts, business tips"
                          className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-red-500/60 focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-zinc-300 mb-1">
                          Privacy
                        </label>
                        <select
                          value={ytPrivacy}
                          onChange={(e) =>
                            setYtPrivacy(
                              e.target.value as "public" | "unlisted" | "private"
                            )
                          }
                          className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
                        >
                          <option value="public">Public</option>
                          <option value="unlisted">Unlisted</option>
                          <option value="private">Private</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-zinc-300 mb-1">
                          Category
                        </label>
                        <select
                          value={ytCategoryId}
                          onChange={(e) => setYtCategoryId(e.target.value)}
                          className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
                        >
                          <option value="22">People &amp; Blogs</option>
                          <option value="27">Education</option>
                          <option value="24">Entertainment</option>
                          <option value="26">Howto &amp; Style</option>
                          <option value="28">Science &amp; Technology</option>
                          <option value="20">Gaming</option>
                          <option value="25">News &amp; Politics</option>
                          <option value="23">Comedy</option>
                          <option value="1">Film &amp; Animation</option>
                          <option value="10">Music</option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-zinc-300 mb-1">
                        Custom Thumbnail (Optional — 1280×720 JPG/PNG)
                      </label>
                      <div className="flex flex-wrap gap-2">
                        <input
                          type="url"
                          value={ytThumbnailUrl}
                          onChange={(e) => setYtThumbnailUrl(e.target.value)}
                          placeholder="Paste thumbnail image URL or upload"
                          className="flex-1 min-w-[200px] rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
                        />
                        <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-850 px-3 py-2 text-xs font-medium text-zinc-200 hover:bg-zinc-700">
                          <Upload className="h-3.5 w-3.5" />
                          {uploadingThumb ? "Uploading..." : "Upload Thumbnail"}
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            onChange={handleThumbnailUpload}
                            className="hidden"
                            disabled={uploadingThumb}
                          />
                        </label>
                        {ytThumbnailUrl && (
                          <button
                            type="button"
                            onClick={() => setYtThumbnailUrl("")}
                            className="rounded-lg border border-zinc-800 px-2.5 py-2 text-xs text-rose-400 hover:bg-zinc-850"
                          >
                            Clear
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-5 pt-1 text-xs text-zinc-300">
                      <label className="inline-flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={ytNotifySubscribers}
                          onChange={(e) => setYtNotifySubscribers(e.target.checked)}
                          className="rounded border-zinc-700 bg-zinc-950 text-indigo-500"
                        />
                        Notify subscribers
                      </label>
                      <label className="inline-flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={ytMadeForKids}
                          onChange={(e) => setYtMadeForKids(e.target.checked)}
                          className="rounded border-zinc-700 bg-zinc-950 text-indigo-500"
                        />
                        Made for Kids (COPPA)
                      </label>
                    </div>
                  </div>
                )}

                {hasInstagram && (
                  <div className="rounded-xl border border-pink-500/25 bg-pink-500/[0.04] p-4 space-y-3.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold uppercase tracking-wider text-pink-300">
                        Instagram Options
                      </span>
                      <span className="text-2xs text-zinc-400">
                        Applies to selected Instagram account(s)
                      </span>
                    </div>

                    {[hasYouTube, hasInstagram, hasFacebook].filter(Boolean).length > 1 &&
                      !useSameText && (
                        <div>
                          <label className="block text-xs font-medium text-zinc-300 mb-1">
                            Instagram Caption
                          </label>
                          <textarea
                            rows={3}
                            value={igCaption}
                            onChange={(e) => setIgCaption(e.target.value)}
                            placeholder="Write your Instagram-specific caption and hashtags..."
                            className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-pink-500/60 focus:outline-none"
                          />
                        </div>
                      )}

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                      <div>
                        <label className="block text-xs font-medium text-zinc-300 mb-1">
                          Post Format
                        </label>
                        <select
                          value={igMediaType}
                          onChange={(e) =>
                            setIgMediaType(
                              e.target.value as "post" | "reel" | "story"
                            )
                          }
                          className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
                        >
                          <option value="reel">Reel / Video</option>
                          <option value="post">Feed Post / Carousel</option>
                          <option value="story">Story</option>
                        </select>
                      </div>

                      {igMediaType === "reel" && (
                        <div className="flex items-end pb-2">
                          <label className="inline-flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={igShareToFeed}
                              onChange={(e) => setIgShareToFeed(e.target.checked)}
                              className="rounded border-zinc-700 bg-zinc-950 text-pink-500"
                            />
                            Share Reel to main profile grid
                          </label>
                        </div>
                      )}

                      {igMediaType === "post" && (
                        <div>
                          <label className="block text-xs font-medium text-zinc-300 mb-1">
                            Alt Text (Optional Accessibility / SEO)
                          </label>
                          <input
                            type="text"
                            value={igAltText}
                            onChange={(e) => setIgAltText(e.target.value)}
                            placeholder="Describe your image for accessibility"
                            className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
                          />
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {hasFacebook && (
                  <div className="rounded-xl border border-blue-500/25 bg-blue-500/[0.04] p-4 space-y-3.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold uppercase tracking-wider text-blue-300">
                        Facebook Page Options
                      </span>
                      <span className="text-2xs text-zinc-400">
                        Applies to selected Facebook Page(s)
                      </span>
                    </div>

                    {[hasYouTube, hasInstagram, hasFacebook].filter(Boolean).length > 1 &&
                      !useSameText && (
                        <div>
                          <label className="block text-xs font-medium text-zinc-300 mb-1">
                            Facebook Post Text
                          </label>
                          <textarea
                            rows={3}
                            value={fbText}
                            onChange={(e) => setFbText(e.target.value)}
                            placeholder="Write your Facebook Page post copy..."
                            className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-blue-500/60 focus:outline-none"
                          />
                        </div>
                      )}

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                      {!(hasYouTube && useSameText) && (
                        <div>
                          <label className="block text-xs font-medium text-zinc-300 mb-1">
                            Video Title (Optional — for Video Posts)
                          </label>
                          <input
                            type="text"
                            value={fbTitle}
                            onChange={(e) => setFbTitle(e.target.value)}
                            placeholder="Optional Facebook video title"
                            className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
                          />
                        </div>
                      )}
                      <div>
                        <label className="block text-xs font-medium text-zinc-300 mb-1">
                          Link Attachment URL (Optional — for Text Posts)
                        </label>
                        <input
                          type="url"
                          value={fbLink}
                          onChange={(e) => setFbLink(e.target.value)}
                          placeholder="https://example.com (used when no media attached)"
                          className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-4 pt-2 border-t border-zinc-800">
                <div className="flex rounded-lg border border-zinc-800 bg-zinc-950 p-1">
                  <button
                    type="button"
                    onClick={() => setScheduleMode("later")}
                    className={`rounded-md px-3 py-1.5 text-xs font-medium ${
                      scheduleMode === "later"
                        ? "bg-indigo-600 text-white"
                        : "text-zinc-400"
                    }`}
                  >
                    Schedule
                  </button>
                  <button
                    type="button"
                    onClick={() => setScheduleMode("now")}
                    className={`rounded-md px-3 py-1.5 text-xs font-medium ${
                      scheduleMode === "now"
                        ? "bg-indigo-600 text-white"
                        : "text-zinc-400"
                    }`}
                  >
                    Publish Now
                  </button>
                </div>
                {scheduleMode === "later" && (
                  <input
                    type="datetime-local"
                    value={scheduledAt}
                    onChange={(e) => setScheduledAt(e.target.value)}
                    required
                    className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
                  />
                )}
                <button
                  type="submit"
                  disabled={submittingPost}
                  className="ml-auto inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                >
                  <Send className="h-4 w-4" />
                  {submittingPost ? "Processing..." : scheduleMode === "later" ? "Schedule Post" : "Publish Now"}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* QUEUE */}
        {activeTab === "queue" && (() => {
          const pendingApprovalCount = posts.filter(
            (p) => p.status === "pending_approval"
          ).length;

          // Group posts that share the same media (or title) + scheduledTime across multiple platforms into 1 card
          type PostGroup = { key: string; items: PostItem[] };
          const rawGroups: PostGroup[] = [];
          const groupMap = new Map<string, PostGroup>();
          for (const post of filteredPosts) {
            const firstMedia = (post.mediaUrls?.[0] || "").trim();
            const titleKey = (post.target?.title ? String(post.target.title) : "").trim();
            const schedKey = post.scheduledTime || "immediate";
            let gKey = `single::${post.id}`;
            if (firstMedia) {
              gKey = `media::${firstMedia}::${schedKey}`;
            } else if (titleKey) {
              gKey = `title::${titleKey}::${schedKey}`;
            }
            const existing = groupMap.get(gKey);
            if (
              existing &&
              !existing.items.some((item) => item.platform === post.platform && item.accountId === post.accountId)
            ) {
              existing.items.push(post);
            } else {
              const uniqueKey = existing ? `${gKey}::${post.id}` : gKey;
              const grp: PostGroup = { key: uniqueKey, items: [post] };
              groupMap.set(uniqueKey, grp);
              rawGroups.push(grp);
            }
          }

          // Published posts of one video become one card, even when each platform
          // was scheduled separately.
          const isPublishedGroup = (g: PostGroup) =>
            g.items.every(
              (p) => p.status === "published" && !publishingIds[p.id]
            );
          const publishedCardOf = new Map<string, PostGroup>();
          for (const records of groupUploads(
            rawGroups.filter(isPublishedGroup).flatMap((g) =>
              g.items.map((post) => ({
                id: post.id,
                accountId: post.accountId,
                projectId: accountProjectMap.get(post.accountId) || null,
                platform: post.platform,
                title: String(post.target?.title || post.text || "").slice(0, 90),
                at: post.publishedAt || post.scheduledTime || post.createdAt,
                url: post.publicUrl,
                mediaUrl: post.mediaUrls?.[0] || null,
                post,
              }))
            )
          )) {
            const card: PostGroup = {
              key: `published::${records[0].id}`,
              items: records.map((rec) => rec.post),
            };
            for (const rec of records) publishedCardOf.set(rec.id, card);
          }
          const groups = Array.from(
            new Set(
              rawGroups.flatMap((g) =>
                isPublishedGroup(g)
                  ? g.items.map((p) => publishedCardOf.get(p.id) || g)
                  : [g]
              )
            )
          );

          const liveByUrl = new Map<
            string,
            { views: number | null; thumbnail: string | null }
          >();
          for (const ch of analyticsChannels) {
            for (const v of ch.videos || []) {
              const k = postUrlKey(v.url);
              if (k) liveByUrl.set(k, { views: v.views, thumbnail: v.thumbnail || null });
            }
          }
          for (const sa of socialAnalytics) {
            for (const p of sa.posts || []) {
              const k = postUrlKey(p.url);
              if (k) {
                liveByUrl.set(k, {
                  views: p.viewCount,
                  thumbnail: p.thumbnailUrl || null,
                });
              }
            }
          }

          return (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-2xl font-bold text-zinc-100">Posts Queue</h2>
                <div className="flex flex-wrap items-center gap-2">
                  {posts.some(
                    (p) => p.status === "scheduled" || p.status === "pending_approval"
                  ) && (
                    <button
                      onClick={() => setShowBulkReschedule(true)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/25 transition"
                    >
                      <CalendarClock className="h-3.5 w-3.5" />
                      Space Queue
                    </button>
                  )}
                  {[
                    ["all", "All"],
                    ["pending_approval", `Pending Approval${pendingApprovalCount > 0 ? ` (${pendingApprovalCount})` : ""}`],
                    ["scheduled", "Scheduled"],
                    ["published", "Published"],
                    ["failed", "Failed"],
                  ].map(([st, label]) => (
                    <button
                      key={st}
                      onClick={() => setQueueFilter(st)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
                        queueFilter === st
                          ? "bg-indigo-600 text-white"
                          : st === "pending_approval" && pendingApprovalCount > 0
                          ? "border border-indigo-500/40 bg-indigo-500/10 text-indigo-300"
                          : "border border-zinc-800 bg-zinc-900 text-zinc-400"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
              <div className={queueFilter === "published" ? "space-y-2" : "space-y-3"}>
                {groups.length === 0 ? (
                  <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-10 text-center text-sm text-zinc-400">
                    No posts found.
                  </div>
                ) : (
                  groups.map((group) => {
                    const primary =
                      group.items.find((p) => p.platform === "youtube") ||
                      group.items[0];
                    const isMulti = group.items.length > 1;
                    const publishingItem = group.items.find(
                      (p) =>
                        Boolean(publishingIds[p.id]) || p.status === "publishing"
                    );
                    const isPublishing = Boolean(publishingItem);
                    const publishingMessage =
                      (publishingItem && publishingIds[publishingItem.id]) ||
                      "Uploading media & publishing to platform... Please wait.";

                    const pendingItems = group.items.filter(
                      (p) => p.status === "pending_approval"
                    );
                    const runnableItems = group.items.filter(
                      (p) => p.status === "scheduled" || p.status === "failed"
                    );
                    const editableItems = group.items.filter(
                      (p) =>
                        p.status === "pending_approval" ||
                        p.status === "scheduled" ||
                        p.status === "failed"
                    );
                    const failedItems = group.items.filter(
                      (p) => p.status === "failed" && p.errorMessage
                    );
                    const liveItems = group.items.filter((p) =>
                      Boolean(p.publicUrl)
                    );

                    const uniqueStatuses = Array.from(
                      new Set(
                        group.items.map((p) =>
                          Boolean(publishingIds[p.id]) || p.status === "publishing"
                            ? "publishing"
                            : p.status
                        )
                      )
                    );
                    const headerStatus = isPublishing
                      ? "publishing"
                      : uniqueStatuses.length === 1
                      ? uniqueStatuses[0]
                      : pendingItems.length > 0
                      ? "pending_approval"
                      : failedItems.length > 0
                      ? "failed"
                      : "scheduled";

                    const uniqueAccountNames = Array.from(
                      new Set(group.items.map((p) => p.accountFullname))
                    );
                    const hasFutureSchedule =
                      Boolean(primary.scheduledTime) &&
                      new Date(primary.scheduledTime!).getTime() >
                        Date.now() + 5000;

                    const displayTitle =
                      group.items.find((p) => p.target?.title)?.target?.title ||
                      "";
                    const captionText = primary.text || "(No caption)";
                    const isLong =
                      captionText.length > 140 ||
                      captionText.split("\n").length > 2;
                    const isExpanded = Boolean(expandedPostIds[group.key]);

                    if (isPublishedGroup(group)) {
                      const project = projectById.get(
                        accountProjectMap.get(primary.accountId) || ""
                      );
                      const publishedAt =
                        primary.publishedAt ||
                        primary.scheduledTime ||
                        primary.createdAt;
                      const platforms = group.items.map((p) => {
                        const k = postUrlKey(p.publicUrl);
                        const live = k ? liveByUrl.get(k) : undefined;
                        return {
                          key: p.id,
                          platform: p.platform,
                          url: p.publicUrl,
                          views: live?.views,
                          label: p.accountFullname,
                          thumbnail:
                            live?.thumbnail ||
                            (k?.startsWith("youtube:")
                              ? `https://i.ytimg.com/vi/${k.slice(8)}/mqdefault.jpg`
                              : null),
                        };
                      });
                      const image = primary.mediaUrls?.find((u) =>
                        /\.(jpe?g|png|webp|gif)(\?|$)/i.test(u)
                      );
                      return (
                        <PublishedPostCard
                          key={group.key}
                          name={project?.name || uniqueAccountNames.join(" • ")}
                          color={project?.color || "#6366f1"}
                          title={String(displayTitle || captionText)}
                          thumbnail={
                            platforms.find(
                              (p) => p.platform === "youtube" && p.thumbnail
                            )?.thumbnail ||
                            platforms.find((p) => p.thumbnail)?.thumbnail ||
                            image ||
                            null
                          }
                          time={new Date(publishedAt).toLocaleString(undefined, {
                            day: "numeric",
                            month: "short",
                            hour: "numeric",
                            minute: "2-digit",
                          })}
                          timeTitle={new Date(publishedAt).toLocaleString()}
                          platforms={platforms}
                          actions={
                            <>
                              <button
                                type="button"
                                aria-expanded={isExpanded}
                                aria-label={isExpanded ? "Hide caption" : "Show caption"}
                                onClick={() =>
                                  setExpandedPostIds((prev) => ({
                                    ...prev,
                                    [group.key]: !prev[group.key],
                                  }))
                                }
                                className="rounded-md p-1.5 text-zinc-400 transition hover:bg-zinc-850 hover:text-zinc-100"
                              >
                                <ChevronDown
                                  className={`h-4 w-4 transition ${
                                    isExpanded ? "rotate-180" : ""
                                  }`}
                                />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  handleDeleteGroup(group.items.map((p) => p.id))
                                }
                                aria-label="Delete"
                                title={
                                  isMulti
                                    ? "Delete all platforms in this post"
                                    : "Delete"
                                }
                                className="rounded-md p-1.5 text-zinc-400 transition hover:text-rose-400"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </>
                          }
                        >
                          {isExpanded && (
                            <p className="mt-2 whitespace-pre-wrap border-t border-zinc-800 px-1 pt-2 text-xs text-zinc-300">
                              {captionText}
                            </p>
                          )}
                        </PublishedPostCard>
                      );
                    }

                    return (
                      <div
                        key={group.key}
                        className={`rounded-xl border p-4 space-y-2.5 ${
                          isPublishing
                            ? "border-sky-500/40 bg-sky-500/5"
                            : pendingItems.length > 0
                            ? "border-indigo-500/40 bg-indigo-500/5"
                            : "border-zinc-800 bg-zinc-900/60"
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <div className="flex items-center gap-1.5">
                              {group.items.map((item) => (
                                <PlatformBadge
                                  key={item.id}
                                  platform={item.platform}
                                />
                              ))}
                            </div>
                            <span className="text-sm font-semibold text-zinc-100">
                              {uniqueAccountNames.join(" • ")}
                            </span>
                            {activeProject === "all" && (() => {
                              const pr = projectById.get(accountProjectMap.get(primary.accountId) || "");
                              return pr ? (
                                <span
                                  className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-3xs font-semibold text-zinc-200"
                                  style={{ borderColor: pr.color }}
                                >
                                  <span className="h-1.5 w-1.5 rounded-full" style={{ background: pr.color }} />
                                  {pr.name}
                                </span>
                              ) : null;
                            })()}
                            {isMulti && (
                              <span className="rounded-full border border-indigo-500/30 bg-indigo-500/10 px-2 py-0.5 text-3xs font-semibold text-indigo-300">
                                {group.items.length} platforms
                              </span>
                            )}
                            <StatusBadge status={headerStatus} />
                            {primary.scheduledTime && (
                              <span className="text-2xs text-zinc-400">
                                • {new Date(primary.scheduledTime).toLocaleString()}
                              </span>
                            )}
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            {!isMulti && liveItems[0]?.publicUrl && (
                              <a
                                href={liveItems[0].publicUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-xs text-emerald-300"
                              >
                                Live <ExternalLink className="h-3 w-3" />
                              </a>
                            )}
                            {!isPublishing && pendingItems.length > 0 && (
                              <>
                                {hasFutureSchedule && (
                                  <button
                                    disabled={isPublishing}
                                    onClick={() =>
                                      handleApproveGroup(pendingItems, false)
                                    }
                                    className="inline-flex items-center gap-1 rounded-md bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 px-3 py-1.5 text-xs font-semibold text-white transition"
                                  >
                                    <Check className="h-3.5 w-3.5" />
                                    Approve &amp; Schedule
                                  </button>
                                )}
                                <button
                                  disabled={isPublishing}
                                  onClick={() =>
                                    handleApproveGroup(pendingItems, true)
                                  }
                                  className="inline-flex items-center gap-1 rounded-md bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 px-3 py-1.5 text-xs font-semibold text-white transition"
                                >
                                  <Play className="h-3 w-3" />
                                  Approve &amp; Publish Now
                                </button>
                              </>
                            )}
                            {!isPublishing && editableItems.length > 0 && (
                              <button
                                type="button"
                                onClick={() =>
                                  setEditModalState({
                                    posts: group.items,
                                    initialPostId: editableItems[0].id,
                                  })
                                }
                                className="inline-flex items-center gap-1 rounded-md border border-zinc-700 bg-zinc-850 hover:bg-zinc-700 px-2.5 py-1 text-xs text-zinc-200 transition"
                              >
                                <CalendarClock className="h-3 w-3" />
                                Edit
                              </button>
                            )}
                            {!isPublishing && runnableItems.length > 0 && (
                              <button
                                disabled={isPublishing}
                                onClick={() =>
                                  handlePublishGroup(runnableItems)
                                }
                                className="inline-flex items-center gap-1 rounded-md border border-indigo-500/30 bg-indigo-500/10 hover:bg-indigo-500/20 disabled:opacity-50 px-2.5 py-1 text-xs text-indigo-300 transition"
                              >
                                <Play className="h-3 w-3" />
                                {runnableItems.every((p) => p.status === "failed")
                                  ? "Retry"
                                  : isMulti && runnableItems.length > 1
                                  ? "Publish All Now"
                                  : "Publish Now"}
                              </button>
                            )}
                            {isPublishing && (
                              <span className="inline-flex items-center gap-1.5 rounded-md border border-sky-500/40 bg-sky-500/15 px-2.5 py-1 text-xs font-semibold text-sky-300">
                                <RefreshCw className="h-3 w-3 animate-spin" />
                                Uploading...
                              </span>
                            )}
                            <button
                              disabled={isPublishing}
                              onClick={() =>
                                handleDeleteGroup(group.items.map((p) => p.id))
                              }
                              className="rounded-md border border-zinc-800 p-1.5 text-zinc-400 hover:text-rose-400 disabled:opacity-40 disabled:pointer-events-none"
                              title={isMulti ? "Delete all platforms in this post" : "Delete"}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>

                        {isMulti && (
                          <div className="flex flex-wrap items-center gap-2 pt-0.5">
                            {group.items.map((item) => {
                              const itemStatus =
                                Boolean(publishingIds[item.id]) ||
                                item.status === "publishing"
                                  ? "publishing"
                                  : item.status;
                              const itemEditable =
                                item.status !== "published" &&
                                item.status !== "publishing";
                              return (
                                <div
                                  key={item.id}
                                  className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-950/60 px-2.5 py-1 text-2xs"
                                >
                                  <span className="capitalize font-semibold text-zinc-200">
                                    {item.platform}
                                  </span>
                                  <span className="text-zinc-500">
                                    ({item.accountFullname})
                                  </span>
                                  <StatusBadge status={itemStatus} />
                                  {item.publicUrl && (
                                    <a
                                      href={item.publicUrl}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="inline-flex items-center gap-0.5 text-emerald-400 hover:underline ml-1"
                                    >
                                      Live <ExternalLink className="h-2.5 w-2.5" />
                                    </a>
                                  )}
                                  {!isPublishing && itemEditable && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setEditModalState({
                                          posts: group.items,
                                          initialPostId: item.id,
                                        })
                                      }
                                      className="ml-1 text-indigo-400 hover:text-indigo-300 font-medium"
                                    >
                                      Edit
                                    </button>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}

                        {isPublishing && (
                          <div className="rounded-lg border border-sky-500/30 bg-sky-500/10 px-3 py-2.5 space-y-1.5">
                            <div className="flex items-center gap-2 text-xs font-medium text-sky-200">
                              <RefreshCw className="h-3.5 w-3.5 animate-spin shrink-0 text-sky-400" />
                              <span>{publishingMessage}</span>
                            </div>
                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-sky-500/10">
                              <div className="h-full w-2/3 animate-pulse rounded-full bg-gradient-to-r from-indigo-500 via-indigo-300 to-indigo-500" />
                            </div>
                          </div>
                        )}

                        {!isPublishing && pendingItems.length > 0 && (
                          <div className="rounded-lg border border-indigo-500/30 bg-indigo-500/10 px-3 py-2 text-xs text-indigo-200">
                            <strong>Waiting for your approval:</strong> This YouTube draft is saved only inside FlowCrisp and will not upload to YouTube until you click Approve above.
                          </div>
                        )}

                        <div className="space-y-1">
                          {displayTitle && (
                            <p className="text-xs font-semibold text-zinc-100">
                              {String(displayTitle)}
                            </p>
                          )}
                          <p
                            className={`text-sm text-zinc-300 ${
                              isExpanded
                                ? "whitespace-pre-wrap"
                                : "line-clamp-2 whitespace-pre-line"
                            }`}
                          >
                            {captionText}
                          </p>
                          {isLong && (
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedPostIds((prev) => ({
                                  ...prev,
                                  [group.key]: !prev[group.key],
                                }))
                              }
                              className="text-xs font-medium text-indigo-400 hover:text-indigo-300 transition"
                            >
                              {isExpanded
                                ? "Show less ▲"
                                : "Show full caption ▼"}
                            </button>
                          )}
                        </div>

                        {!isPublishing &&
                          failedItems.map((item) => (
                            <div
                              key={`err-${item.id}`}
                              className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200"
                            >
                              <strong className="capitalize">
                                {item.platform} Error:
                              </strong>{" "}
                              {item.errorMessage}
                            </div>
                          ))}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })()}

        {/* WHATSAPP CLOUD API + COEXISTENCE */}
        {activeTab === "whatsapp" && (
          <div className="space-y-4">
            {user &&
              user.role !== "admin" &&
              !user.has_all_access &&
              !(user.entitled_apps || []).includes("whatsapp") && (
                <div className="rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="rounded-full bg-emerald-600 px-2.5 py-0.5 text-3xs font-bold text-white">
                        WHATSAPP PRO • 0% META MARKUP
                      </span>
                      <span className="text-xs font-semibold text-emerald-300">
                        ₹599/mo ($15 USD) standalone • ₹899/mo ($25) All-Access
                      </span>
                    </div>
                    <h3 className="mt-2 text-base font-bold text-zinc-100">
                      Upgrade to Activate Live WhatsApp Cloud API, Broadcasts &amp; Team Chat
                    </h3>
                    <p className="mt-1 text-xs text-zinc-300">
                      Starter Sandbox does not include live WhatsApp sending. Unlock Official Meta Cloud API v27.0 + Coexistence at 0% markup — 40%–75% cheaper than legacy BSPs.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setBillingInitialApps(["whatsapp"]);
                      setActiveTab("billing");
                    }}
                    className="shrink-0 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-emerald-700 transition"
                  >
                    Unlock WhatsApp Pro →
                  </button>
                </div>
              )}
            <WhatsAppPanel
              appUrl={settings.appUrl || "https://flowcrisp.com"}
              metaAppId={settings.metaAppId}
              whatsappConfigId={settings.whatsappConfigId}
              whatsappWebhookVerifyToken={settings.whatsappWebhookVerifyToken}
              isAdmin={user?.role === "admin"}
              activeSubTab={whatsappSubTab}
              onSubTabChange={setWhatsappSubTab}
            />
          </div>
        )}

        {/* COMMENTS READER */}
        {activeTab === "comments" && (
          <CommentsReader
            accounts={visibleAccounts}
            onOpenConnect={() => setShowConnectModal(true)}
          />
        )}

        {/* INSTAGRAM DM INBOX */}
        {activeTab === "ig-dms" && (
          <IgMessagesPanel
            accounts={visibleAccounts}
            onOpenConnect={() => setShowConnectModal(true)}
          />
        )}

        {/* ANALYTICS & SEO */}
        {activeTab === "analytics" && (() => {
          const activeChannel = analyticsChannels[selectedAnalyticsIdx] || null;
          const latestUpload = (activeChannel?.videos || [])
            .map((v) => v.publishedAt)
            .filter(Boolean)
            .sort()
            .pop();
          const cleanTopic = seoInput.trim();
          const words = cleanTopic
            .toLowerCase()
            .replace(/[^a-z0-9\s]/g, " ")
            .split(/\s+/)
            .filter((w) => w.length > 2 && !["the", "and", "for", "with", "that", "this", "from", "your", "into", "about"].includes(w));
          const uniqueWords = Array.from(new Set(words));
          const generatedTags = cleanTopic
            ? Array.from(
                new Set([
                  cleanTopic.toLowerCase(),
                  ...uniqueWords.slice(0, 6),
                  ...(uniqueWords.length >= 2
                    ? [
                        `${uniqueWords[0]} ${uniqueWords[1]}`,
                        `${uniqueWords[0]} explained`,
                        `${uniqueWords[0]} tips`,
                        `how to ${uniqueWords.slice(0, 2).join(" ")}`,
                      ]
                    : []),
                  "youtube shorts",
                  "viral",
                  "2026",
                ])
              ).slice(0, 12)
            : [];

          let seoScore = 0;
          const seoChecks: Array<{ ok: boolean; label: string }> = [];
          if (cleanTopic) {
            const lenOk = cleanTopic.length >= 35 && cleanTopic.length <= 70;
            const hasNumber = /\d/.test(cleanTopic);
            const hasHook = /(how|why|secret|truth|mistake|best|top|stop|never|explained|guide|money|real|hidden)/i.test(cleanTopic);
            const notAllCaps = cleanTopic !== cleanTopic.toUpperCase();
            if (lenOk) seoScore += 30;
            else if (cleanTopic.length >= 20) seoScore += 15;
            if (hasNumber) seoScore += 25;
            if (hasHook) seoScore += 25;
            if (notAllCaps) seoScore += 20;
            seoChecks.push(
              { ok: lenOk, label: `Ideal length 35–70 chars (currently ${cleanTopic.length})` },
              { ok: hasHook, label: "Includes curiosity / hook keyword (How, Why, Truth, Best, etc.)" },
              { ok: hasNumber, label: "Includes a specific number or year for higher CTR" },
              { ok: notAllCaps, label: "Clean capitalization (not ALL-CAPS spam)" }
            );
          }

          return (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-2xl font-bold text-zinc-100">Analytics &amp; YouTube SEO</h2>
                  <p className="text-sm text-zinc-400">
                    Live YouTube channel performance, recent video stats, and built-in Title &amp; Tag optimizer.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={loadAnalytics}
                  disabled={analyticsLoading}
                  className="inline-flex items-center gap-2 rounded-lg border border-zinc-700 bg-zinc-850 px-3.5 py-2 text-xs font-medium text-zinc-200 hover:bg-zinc-700 disabled:opacity-50"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${analyticsLoading ? "animate-spin" : ""}`} />
                  {analyticsLoading ? "Refreshing..." : "Refresh Live Stats"}
                </button>
              </div>

              <GrowthPanel accounts={visibleAccounts} />

              <YouTubeResearchPanel
                showToast={showToast}
                onApplyToCompose={(nextTitle, nextTags) => {
                  setYtTitle(nextTitle.slice(0, 100));
                  if (nextTags.length > 0) {
                    setYtTags(nextTags.slice(0, 15).join(", "));
                  }
                  if (selectedAccounts.length === 0) {
                    const ytIds = accounts
                      .filter((a) => a.platform === "youtube")
                      .map((a) => a.id);
                    if (ytIds.length > 0) setSelectedAccounts(ytIds);
                  }
                  selectTab("compose");
                  showToast(
                    "success",
                    "Applied YouTube title & SEO tags to Compose!"
                  );
                }}
              />

              {analyticsLoading && analyticsChannels.length === 0 ? (
                <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-8 text-center text-sm text-zinc-400">
                  Loading live YouTube channel analytics...
                </div>
              ) : analyticsChannels.length === 0 ? (
                <div className="rounded-xl border border-dashed border-zinc-700 bg-zinc-900/40 p-8 text-center space-y-3">
                  <p className="text-sm text-zinc-300">
                    No YouTube channel connected yet.
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowConnectModal(true)}
                    className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                  >
                    <Plus className="h-3.5 w-3.5" /> Connect YouTube Channel
                  </button>
                </div>
              ) : (
                <>
                  {analyticsChannels.length > 1 && (
                    <div className="flex flex-wrap gap-2">
                      {analyticsChannels.map((ch, idx) => (
                        <button
                          key={ch.accountId}
                          type="button"
                          onClick={() => setSelectedAnalyticsIdx(idx)}
                          className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                            selectedAnalyticsIdx === idx
                              ? "border-indigo-500 bg-indigo-500/20 text-indigo-200"
                              : "border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-zinc-200"
                          }`}
                        >
                          {ch.title} (@{ch.handle})
                        </button>
                      ))}
                    </div>
                  )}

                  {activeChannel && (
                    <div className="space-y-5">
                      {activeChannel.error && (
                        <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
                          {activeChannel.error}
                        </div>
                      )}

                      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
                        <div className="rounded-xl border border-zinc-800 bg-zinc-900/70 p-4">
                          <p className="text-xs text-zinc-400">Subscribers</p>
                          <p className="mt-1 text-2xl font-bold text-zinc-100">
                            {activeChannel.subscribers.toLocaleString()}
                          </p>
                          <p className="mt-0.5 text-2xs text-zinc-500">
                            @{activeChannel.handle}
                          </p>
                        </div>
                        <div className="rounded-xl border border-zinc-800 bg-zinc-900/70 p-4">
                          <p className="text-xs text-zinc-400">Total Channel Views</p>
                          <p className="mt-1 text-2xl font-bold text-indigo-300">
                            {activeChannel.totalViews.toLocaleString()}
                          </p>
                          <p className="mt-0.5 text-2xs text-zinc-500">
                            Lifetime views
                          </p>
                        </div>
                        <div className="rounded-xl border border-zinc-800 bg-zinc-900/70 p-4">
                          <p className="text-xs text-zinc-400">Published Videos</p>
                          <p className="mt-1 text-2xl font-bold text-emerald-300">
                            {activeChannel.videoCount.toLocaleString()}
                          </p>
                          <p className="mt-0.5 text-2xs text-zinc-500">
                            Showing latest {activeChannel.videos.length}
                          </p>
                        </div>
                        <div className="rounded-xl border border-zinc-800 bg-zinc-900/70 p-4">
                          <p className="text-xs text-zinc-400">Latest Upload</p>
                          <p className="mt-1 text-2xl font-bold text-amber-300">
                            {latestUpload
                              ? new Date(latestUpload).toLocaleDateString(
                                  undefined,
                                  { day: "numeric", month: "short" }
                                )
                              : "None yet"}
                          </p>
                          <p className="mt-0.5 text-2xs text-zinc-500">
                            Newest video on the channel
                          </p>
                        </div>
                      </div>

                      {activeChannel.analytics28d && (
                        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                          <div className="rounded-xl border border-indigo-500/25 bg-indigo-500/[0.06] p-3.5">
                            <p className="text-2xs text-indigo-300/80">28-Day Views</p>
                            <p className="mt-0.5 text-lg font-bold text-zinc-100">
                              {activeChannel.analytics28d.views28d.toLocaleString()}
                            </p>
                          </div>
                          <div className="rounded-xl border border-indigo-500/25 bg-indigo-500/[0.06] p-3.5">
                            <p className="text-2xs text-indigo-300/80">Watch Time (28d)</p>
                            <p className="mt-0.5 text-lg font-bold text-zinc-100">
                              {activeChannel.analytics28d.watchHours28d.toLocaleString()} hrs
                            </p>
                          </div>
                          <div className="rounded-xl border border-indigo-500/25 bg-indigo-500/[0.06] p-3.5">
                            <p className="text-2xs text-indigo-300/80">Avg View Duration</p>
                            <p className="mt-0.5 text-lg font-bold text-zinc-100">
                              {Math.floor(activeChannel.analytics28d.avgViewDurationSec / 60)}m{" "}
                              {activeChannel.analytics28d.avgViewDurationSec % 60}s
                            </p>
                          </div>
                          <div className="rounded-xl border border-indigo-500/25 bg-indigo-500/[0.06] p-3.5">
                            <p className="text-2xs text-indigo-300/80">
                              {activeChannel.analytics28d.estimatedRevenue28d != null
                                ? "Est. Revenue (28d)"
                                : "Subs Gained (28d)"}
                            </p>
                            <p className="mt-0.5 text-lg font-bold text-emerald-300">
                              {activeChannel.analytics28d.estimatedRevenue28d != null
                                ? `$${activeChannel.analytics28d.estimatedRevenue28d.toLocaleString()}`
                                : `+${activeChannel.analytics28d.subscribersGained28d.toLocaleString()}`}
                            </p>
                          </div>
                        </div>
                      )}

                      {/* Recent Videos Table */}
                      <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 overflow-hidden">
                        <div className="border-b border-zinc-800 px-4 py-3 flex items-center justify-between">
                          <h3 className="text-sm font-semibold text-zinc-100">
                            Recent Videos Performance
                          </h3>
                          <span className="text-xs text-zinc-400">
                            Live from YouTube Data API
                          </span>
                        </div>
                        {activeChannel.videos.length === 0 ? (
                          <div className="p-6 text-center text-xs text-zinc-400">
                            No uploaded videos found on this channel yet.
                          </div>
                        ) : (
                          <div className="divide-y divide-zinc-800/80">
                            {activeChannel.videos.map((v) => (
                              <div
                                key={v.id}
                                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 hover:bg-zinc-900/80"
                              >
                                <div className="flex items-start gap-3 min-w-0">
                                  {v.thumbnail && (
                                    <img
                                      src={v.thumbnail}
                                      alt={v.title}
                                      className="h-14 w-24 shrink-0 rounded-lg object-cover border border-zinc-800"
                                    />
                                  )}
                                  <div className="min-w-0">
                                    <p className="truncate text-sm font-medium text-zinc-100">
                                      {v.title}
                                    </p>
                                    <p className="text-2xs text-zinc-500 mt-0.5">
                                      {v.publishedAt
                                        ? new Date(v.publishedAt).toLocaleDateString()
                                        : ""}
                                      {v.tags.length > 0
                                        ? ` • ${v.tags.length} tags`
                                        : " • No tags"}
                                    </p>
                                    {v.tags.length > 0 && (
                                      <div className="mt-1.5 flex flex-wrap gap-1">
                                        {v.tags.slice(0, 4).map((t) => (
                                          <span
                                            key={t}
                                            className="rounded bg-zinc-850 px-1.5 py-0.5 text-3xs text-zinc-300"
                                          >
                                            #{t}
                                          </span>
                                        ))}
                                      </div>
                                    )}
                                  </div>
                                </div>
                                <div className="flex items-center gap-4 shrink-0 text-xs">
                                  <div className="text-right">
                                    <p className="font-semibold text-zinc-100">
                                      {v.views.toLocaleString()}
                                    </p>
                                    <p className="text-3xs text-zinc-500">Views</p>
                                  </div>
                                  <div className="text-right">
                                    <p className="font-semibold text-emerald-300">
                                      {v.likes.toLocaleString()}
                                    </p>
                                    <p className="text-3xs text-zinc-500">Likes</p>
                                  </div>
                                  <div className="text-right">
                                    <p className="font-semibold text-indigo-300">
                                      {v.comments.toLocaleString()}
                                    </p>
                                    <p className="text-3xs text-zinc-500">Comments</p>
                                  </div>
                                  <a
                                    href={v.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="rounded-lg border border-zinc-700 bg-zinc-850 px-2.5 py-1.5 text-zinc-200 hover:bg-zinc-700 inline-flex items-center gap-1"
                                  >
                                    Watch <ExternalLink className="h-3 w-3" />
                                  </a>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </>
              )}

              {/* Live Instagram & Facebook Reels/Videos Analytics */}
              {socialAnalytics.length > 0 && (() => {
                const activeSocial = socialAnalytics[selectedSocialIdx] || socialAnalytics[0];
                return (
                  <div className="space-y-4 pt-2 border-t border-zinc-800">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="text-lg font-bold text-zinc-100">
                          Instagram &amp; Facebook Live Analytics
                        </h3>
                        <p className="text-xs text-zinc-400">
                          Live Reels &amp; Videos views, likes, and comments from official Meta Graph API (zero credits).
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {socialAnalytics.map((sa, idx) => (
                        <button
                          key={sa.accountId}
                          type="button"
                          onClick={() => setSelectedSocialIdx(idx)}
                          className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                            selectedSocialIdx === idx
                              ? sa.platform === "instagram"
                                ? "border-pink-500 bg-pink-500/20 text-pink-200"
                                : "border-blue-500 bg-blue-500/20 text-blue-200"
                              : "border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-zinc-200"
                          }`}
                        >
                          <span className="uppercase text-3xs mr-1.5 opacity-80">
                            {sa.platform === "instagram" ? "IG" : "FB"}
                          </span>
                          @{sa.username}
                        </button>
                      ))}
                    </div>

                    {activeSocial && (
                      <div className="space-y-4">
                        {activeSocial.error && (
                          <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
                            {activeSocial.error}
                          </div>
                        )}
                        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
                          <div className="rounded-xl border border-zinc-800 bg-zinc-900/70 p-4">
                            <p className="text-xs text-zinc-400">Recent Views (15 posts)</p>
                            <p className="mt-1 text-2xl font-bold text-zinc-100">
                              {activeSocial.totalViews != null
                                ? activeSocial.totalViews.toLocaleString()
                                : "—"}
                            </p>
                            <p className="mt-0.5 text-2xs text-zinc-500 capitalize">
                              {activeSocial.platform} • @{activeSocial.username}
                            </p>
                          </div>
                          <div className="rounded-xl border border-zinc-800 bg-zinc-900/70 p-4">
                            <p className="text-xs text-zinc-400">Total Likes</p>
                            <p className="mt-1 text-2xl font-bold text-pink-300">
                              {activeSocial.totalLikes.toLocaleString()}
                            </p>
                            <p className="mt-0.5 text-2xs text-zinc-500">
                              Across {activeSocial.posts.length} recent posts
                            </p>
                          </div>
                          <div className="rounded-xl border border-zinc-800 bg-zinc-900/70 p-4">
                            <p className="text-xs text-zinc-400">Total Comments</p>
                            <p className="mt-1 text-2xl font-bold text-indigo-300">
                              {activeSocial.totalComments.toLocaleString()}
                            </p>
                            <p className="mt-0.5 text-2xs text-zinc-500">
                              Live Meta Graph count
                            </p>
                          </div>
                          <div className="rounded-xl border border-zinc-800 bg-zinc-900/70 p-4">
                            <p className="text-xs text-zinc-400">Avg Engagement</p>
                            <p className="mt-1 text-2xl font-bold text-amber-300">
                              {activeSocial.avgEngagementRate}%
                            </p>
                            <p className="mt-0.5 text-2xs text-zinc-500">
                              (Likes + Comments) / Views
                            </p>
                          </div>
                        </div>

                        <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 overflow-hidden">
                          <div className="border-b border-zinc-800 px-4 py-3 flex items-center justify-between">
                            <h4 className="text-sm font-semibold text-zinc-100 capitalize">
                              Recent {activeSocial.platform} Reels &amp; Posts
                            </h4>
                            <span className="text-xs text-zinc-400">
                              Live from Meta Graph API
                            </span>
                          </div>
                          {activeSocial.posts.length === 0 ? (
                            <div className="p-6 text-center text-xs text-zinc-400">
                              No recent posts found for @{activeSocial.username}.
                            </div>
                          ) : (
                            <div className="divide-y divide-zinc-800/80">
                              {activeSocial.posts.map((p) => (
                                <div
                                  key={p.id}
                                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 hover:bg-zinc-900/80"
                                >
                                  <div className="flex items-start gap-3 min-w-0">
                                    {p.thumbnailUrl && (
                                      <img
                                        src={p.thumbnailUrl}
                                        alt=""
                                        className="h-12 w-12 shrink-0 rounded-lg object-cover border border-zinc-800"
                                      />
                                    )}
                                    <div className="min-w-0">
                                      <p className="truncate text-sm font-medium text-zinc-100 max-w-md">
                                        {p.title}
                                      </p>
                                      <p className="text-2xs text-zinc-500 mt-0.5">
                                        {p.publishedAt
                                          ? new Date(p.publishedAt).toLocaleDateString()
                                          : ""}{" "}
                                        • {p.mediaType}
                                      </p>
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-4 shrink-0 text-xs">
                                    <div className="text-right">
                                      <p className="font-semibold text-zinc-100">
                                        {p.viewCount != null
                                          ? p.viewCount.toLocaleString()
                                          : "—"}
                                      </p>
                                      <p className="text-3xs text-zinc-500">Views</p>
                                    </div>
                                    <div className="text-right">
                                      <p className="font-semibold text-pink-300">
                                        {p.likeCount.toLocaleString()}
                                      </p>
                                      <p className="text-3xs text-zinc-500">Likes</p>
                                    </div>
                                    <div className="text-right">
                                      <p className="font-semibold text-indigo-300">
                                        {p.commentCount.toLocaleString()}
                                      </p>
                                      <p className="text-3xs text-zinc-500">Comments</p>
                                    </div>
                                    <a
                                      href={p.url}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="rounded-lg border border-zinc-700 bg-zinc-850 px-2.5 py-1.5 text-zinc-200 hover:bg-zinc-700 inline-flex items-center gap-1"
                                    >
                                      Open <ExternalLink className="h-3 w-3" />
                                    </a>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* Built-in YouTube SEO & Tag Optimizer */}
              <div className="rounded-xl border border-indigo-500/30 bg-indigo-500/[0.04] p-5 space-y-4">
                <div className="flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-indigo-400" />
                  <h3 className="text-sm font-semibold text-zinc-100">
                    YouTube Title SEO Checker &amp; Tag Generator
                  </h3>
                </div>
                <p className="text-xs text-zinc-400">
                  Test your video title before publishing — get an instant SEO score, tag pack, and send directly to Compose.
                </p>
                <input
                  type="text"
                  value={seoInput}
                  onChange={(e) => setSeoInput(e.target.value)}
                  placeholder="Enter a video title or topic (e.g. Why 90% of Startups Fail in Year 1)"
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-zinc-100 focus:border-indigo-500 focus:outline-none"
                />

                {cleanTopic && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
                    <div className="rounded-lg border border-zinc-800 bg-zinc-950/80 p-4 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-medium text-zinc-400">
                          Title SEO Score
                        </span>
                        <span
                          className={`text-lg font-bold ${
                            seoScore >= 75
                              ? "text-emerald-400"
                              : seoScore >= 50
                                ? "text-amber-400"
                                : "text-rose-400"
                          }`}
                        >
                          {seoScore}/100
                        </span>
                      </div>
                      <ul className="space-y-1.5 text-xs">
                        {seoChecks.map((c) => (
                          <li
                            key={c.label}
                            className={`flex items-center gap-2 ${
                              c.ok ? "text-emerald-300" : "text-zinc-400"
                            }`}
                          >
                            {c.ok ? (
                              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                            ) : (
                              <AlertCircle className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                            )}
                            {c.label}
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="rounded-lg border border-zinc-800 bg-zinc-950/80 p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-medium text-zinc-400">
                          Suggested YouTube Tags ({generatedTags.length})
                        </span>
                        <button
                          type="button"
                          onClick={() => copyText(generatedTags.join(", "), "seo-tags")}
                          className="inline-flex items-center gap-1 text-xs text-indigo-400 hover:text-indigo-300"
                        >
                          {copiedId === "seo-tags" ? (
                            <Check className="h-3.5 w-3.5" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                          Copy Tags
                        </button>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {generatedTags.map((tag) => (
                          <span
                            key={tag}
                            className="rounded-md border border-zinc-800 bg-zinc-900 px-2 py-1 text-2xs text-zinc-200"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setYtTitle(cleanTopic.slice(0, 100));
                          setYtTags(generatedTags.join(", "));
                          const ytAcc = accounts.find((a) => a.platform === "youtube");
                          if (ytAcc && !selectedAccounts.includes(ytAcc.id)) {
                            setSelectedAccounts((prev) => [...prev, ytAcc.id]);
                          }
                          selectTab("compose");
                          showToast("success", "Title & tags sent to Compose!");
                        }}
                        className="w-full rounded-lg bg-indigo-600 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                      >
                        Apply Title &amp; Tags to Compose →
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          );
        })()}

        {/* ACCOUNTS */}
        {activeTab === "accounts" && (
          <div className="space-y-4">
            {/* Compact Header */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <h2 className="text-xl sm:text-2xl font-bold text-zinc-100 tracking-tight">
                  Social Accounts
                </h2>
                {usage && (
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-2xs font-semibold ${
                      usage.plan.maxAccounts !== -1 &&
                      usage.accountsUsed > usage.plan.maxAccounts
                        ? "border-rose-500/40 bg-rose-500/15 text-rose-400"
                        : usage.plan.maxAccounts !== -1 &&
                          usage.accountsUsed >= usage.plan.maxAccounts
                        ? "border-amber-500/40 bg-amber-500/15 text-amber-400"
                        : "border-zinc-700/80 bg-zinc-900 text-zinc-300"
                    }`}
                  >
                    {usage.accountsUsed} /{" "}
                    {usage.plan.maxAccounts === -1 ? "∞" : usage.plan.maxAccounts}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setProjectsManagerOpen((v) => !v)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                    projectsManagerOpen
                      ? "border-indigo-500/50 bg-indigo-500/15 text-indigo-200"
                      : "border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-zinc-700 hover:text-zinc-100"
                  }`}
                >
                  <Pencil className="h-3.5 w-3.5" />
                  {projectsManagerOpen ? "Hide Projects" : `Projects (${projects.length})`}
                </button>
                {usage && !usage.canAddAccount ? (
                  <button
                    type="button"
                    onClick={() => setActiveTab("billing")}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 px-3.5 py-1.5 text-xs font-semibold text-white transition"
                  >
                    <Crown className="h-3.5 w-3.5" /> Upgrade
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowConnectModal(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 px-3.5 py-1.5 text-xs font-semibold text-white shadow-md shadow-indigo-500/20 transition"
                  >
                    <Plus className="h-3.5 w-3.5" /> Connect
                  </button>
                )}
              </div>
            </div>

            {/* COLLAPSIBLE PROJECTS MANAGER */}
            {projectsManagerOpen && (
            <div className="space-y-3 rounded-xl border border-zinc-800 bg-zinc-900/60 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-300">
                    Manage Brand Projects ({projects.length})
                  </h3>
                  <p className="text-2xs text-zinc-500">
                    Group IG, FB &amp; YouTube accounts by brand. Deleting a project never deletes accounts or posts.
                  </p>
                </div>
              </div>
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    value={newProjectName}
                    onChange={(e) => setNewProjectName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") handleCreateProject();
                    }}
                    placeholder="New project name (e.g. Clues & Lies)"
                    maxLength={60}
                    className="min-w-[200px] flex-1 rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-500"
                  />
                  <input
                    value={newProjectDesc}
                    onChange={(e) => setNewProjectDesc(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") handleCreateProject();
                    }}
                    placeholder="Optional description (e.g. Riddle shorts brand)"
                    maxLength={200}
                    className="min-w-[200px] flex-1 rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-500"
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-2xs text-zinc-500 mr-1">Color:</span>
                    {PROJECT_COLORS.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setNewProjectColor(c)}
                        className={`h-6 w-6 rounded-full border-2 transition ${newProjectColor === c ? "border-white scale-110" : "border-transparent opacity-80 hover:opacity-100"}`}
                        style={{ background: c }}
                        aria-label={`Color ${c}`}
                      />
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={handleCreateProject}
                    disabled={creatingProject || !newProjectName.trim()}
                    className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                  >
                    {creatingProject ? "Creating..." : "Create Project"}
                  </button>
                </div>
              </div>
              {projects.length > 0 && (
                <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                  {projects.map((pr) => {
                    const isEditing = editingProjectId === pr.id;
                    if (isEditing) {
                      return (
                        <div key={pr.id} className="space-y-2.5 rounded-lg border border-indigo-500/50 bg-zinc-950 p-3">
                          <div className="space-y-2">
                            <input
                              value={editProjectName}
                              onChange={(e) => setEditProjectName(e.target.value)}
                              placeholder="Project name"
                              maxLength={60}
                              className="w-full rounded-md border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 text-sm text-zinc-100"
                            />
                            <input
                              value={editProjectDesc}
                              onChange={(e) => setEditProjectDesc(e.target.value)}
                              placeholder="Optional description"
                              maxLength={200}
                              className="w-full rounded-md border border-zinc-800 bg-zinc-900 px-2.5 py-1.5 text-xs text-zinc-200 placeholder:text-zinc-500"
                            />
                          </div>
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap gap-1.5">
                              {PROJECT_COLORS.map((c) => (
                                <button
                                  key={c}
                                  type="button"
                                  onClick={() => setEditProjectColor(c)}
                                  className={`h-5 w-5 rounded-full border-2 ${editProjectColor === c ? "border-white scale-110" : "border-transparent opacity-75"}`}
                                  style={{ background: c }}
                                  aria-label={`Color ${c}`}
                                />
                              ))}
                            </div>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => setEditingProjectId(null)}
                                className="rounded-md border border-zinc-800 px-2.5 py-1 text-xs text-zinc-400 hover:text-zinc-100"
                              >
                                Cancel
                              </button>
                              <button
                                type="button"
                                disabled={savingProject || !editProjectName.trim()}
                                onClick={async () => {
                                  const ok = await handleUpdateProject(pr.id, {
                                    name: editProjectName.trim(),
                                    description: editProjectDesc.trim(),
                                    color: editProjectColor,
                                  });
                                  if (ok) setEditingProjectId(null);
                                }}
                                className="rounded-md bg-indigo-600 px-3 py-1 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                              >
                                {savingProject ? "Saving..." : "Save"}
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    }
                    return (
                      <div key={pr.id} className="flex items-start justify-between gap-2 rounded-lg border border-zinc-800 bg-zinc-950/60 p-3">
                        <div className="flex min-w-0 items-start gap-2.5">
                          <span className="mt-1 h-3 w-3 shrink-0 rounded-full" style={{ background: pr.color }} />
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-zinc-100">{pr.name}</p>
                            {pr.description && (
                              <p className="truncate text-xs text-zinc-400">{pr.description}</p>
                            )}
                            <p className="text-2xs text-zinc-500 mt-0.5">
                              {pr.accountCount || 0} accounts
                              {(pr.platforms || []).length > 0 &&
                                " • " +
                                  (pr.platforms || [])
                                    .map((pl) => (pl === "instagram" ? "IG" : pl === "facebook" ? "FB" : "YT") + "✓")
                                    .join(" ")}
                            </p>
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingProjectId(pr.id);
                              setEditProjectName(pr.name);
                              setEditProjectDesc(pr.description || "");
                              setEditProjectColor(pr.color || PROJECT_COLORS[0]);
                            }}
                            className="inline-flex items-center gap-1 rounded-md border border-zinc-800 px-2 py-1 text-2xs text-zinc-300 hover:border-zinc-700 hover:text-zinc-100"
                          >
                            <Pencil className="h-3 w-3" /> Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteProject(pr.id, pr.name)}
                            className="rounded-md border border-zinc-800 p-1.5 text-zinc-400 hover:text-rose-400"
                            title="Delete project"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
            )}

            {usage &&
              usage.plan.maxAccounts !== -1 &&
              usage.accountsUsed >= usage.plan.maxAccounts && (
                <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="text-xs text-rose-300 space-y-0.5">
                    <p className="font-semibold text-sm">
                      {usage.accountsUsed > usage.plan.maxAccounts
                        ? `Plan Account Limit Exceeded (${usage.accountsUsed} connected / ${usage.plan.maxAccounts} allowed on ${usage.plan.name})`
                        : `Account Limit Reached (${usage.accountsUsed} / ${usage.plan.maxAccounts} on ${usage.plan.name})`}
                    </p>
                    <p>
                      New account connections are blocked until you upgrade your plan or disconnect extra accounts below.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab("billing")}
                    className="rounded-lg bg-indigo-600 hover:bg-indigo-700 px-3.5 py-2 text-xs font-semibold text-white transition"
                  >
                    View Plans &amp; Upgrade →
                  </button>
                </div>
              )}

            {showManualForm && (
              <form
                onSubmit={handleManualAccountSubmit}
                className="rounded-xl border border-zinc-800 bg-zinc-900/80 p-5 space-y-4"
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-zinc-100">
                    Add Account via Manual Access Token
                  </h3>
                  <button
                    type="button"
                    onClick={() => setShowManualForm(false)}
                    className="text-xs text-zinc-400 hover:text-zinc-100"
                  >
                    Close
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <select
                    value={manualAccount.platform}
                    onChange={(e) =>
                      setManualAccount({ ...manualAccount, platform: e.target.value })
                    }
                    className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm"
                  >
                    <option value="instagram">Instagram</option>
                    <option value="facebook">Facebook Page</option>
                    <option value="youtube">YouTube Channel</option>
                  </select>
                  <input
                    type="text"
                    required
                    placeholder="External ID (IG User ID / Page ID / Channel ID)"
                    value={manualAccount.externalId}
                    onChange={(e) =>
                      setManualAccount({ ...manualAccount, externalId: e.target.value })
                    }
                    className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm"
                  />
                  <input
                    type="text"
                    placeholder="Username"
                    value={manualAccount.username}
                    onChange={(e) =>
                      setManualAccount({ ...manualAccount, username: e.target.value })
                    }
                    className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm"
                  />
                  <input
                    type="text"
                    placeholder="Display Name"
                    value={manualAccount.fullname}
                    onChange={(e) =>
                      setManualAccount({ ...manualAccount, fullname: e.target.value })
                    }
                    className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm"
                  />
                  <input
                    type="password"
                    required
                    placeholder="Access Token"
                    value={manualAccount.accessToken}
                    onChange={(e) =>
                      setManualAccount({ ...manualAccount, accessToken: e.target.value })
                    }
                    className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm md:col-span-2"
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="submit"
                    className="rounded-lg bg-indigo-600 px-4 py-1.5 text-xs font-medium text-white"
                  >
                    Save Account
                  </button>
                </div>
              </form>
            )}

            {accounts.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-zinc-800 bg-zinc-900/40 p-10 text-center space-y-3">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-500/15 border border-indigo-500/30 text-indigo-400">
                  <Users className="h-6 w-6" />
                </div>
                <h3 className="text-base font-semibold text-zinc-100">
                  No social accounts connected yet
                </h3>
                <p className="text-sm text-zinc-400 max-w-md mx-auto">
                  Connect your Instagram Business/Creator, Facebook Page, or YouTube channel to start publishing and scheduling with FlowCrisp.
                </p>
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => setShowConnectModal(true)}
                    className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-500/20 transition"
                  >
                    <Plus className="h-4 w-4" /> Connect Account
                  </button>
                </div>
              </div>
            ) : (() => {
              const q = accountsQuery.trim().toLowerCase();
              const filteredAccs = visibleAccounts.filter((acc) => {
                if (
                  accountsPlatformFilter !== "all" &&
                  acc.platform !== accountsPlatformFilter
                ) {
                  return false;
                }
                if (!q) return true;
                return (
                  acc.fullname.toLowerCase().includes(q) ||
                  acc.username.toLowerCase().includes(q) ||
                  acc.platform.toLowerCase().includes(q)
                );
              });
              const cYt = visibleAccounts.filter((a) => a.platform === "youtube").length;
              const cIg = visibleAccounts.filter((a) => a.platform === "instagram").length;
              const cFb = visibleAccounts.filter((a) => a.platform === "facebook").length;

              return (
                <div className="space-y-3">
                  {/* Compact Filter + Search Row */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="inline-flex rounded-lg border border-zinc-800 bg-zinc-950 p-0.5 gap-0.5">
                      {(
                        [
                          ["all", `All (${visibleAccounts.length})`],
                          ["youtube", `YT (${cYt})`],
                          ["instagram", `IG (${cIg})`],
                          ["facebook", `FB (${cFb})`],
                        ] as const
                      ).map(([k, lbl]) => (
                        <button
                          key={k}
                          type="button"
                          onClick={() => setAccountsPlatformFilter(k)}
                          className={`rounded-md px-2.5 py-1 text-2xs font-semibold transition ${
                            accountsPlatformFilter === k
                              ? "bg-indigo-600 text-white"
                              : "text-zinc-400 hover:text-zinc-200"
                          }`}
                        >
                          {lbl}
                        </button>
                      ))}
                    </div>
                    <input
                      type="text"
                      value={accountsQuery}
                      onChange={(e) => setAccountsQuery(e.target.value)}
                      placeholder="Search accounts..."
                      className="w-full sm:w-56 rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-1.5 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-indigo-500 focus:outline-none"
                    />
                  </div>

                  {filteredAccs.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-zinc-800 p-8 text-center text-xs text-zinc-500">
                      No accounts match this filter.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                      {filteredAccs.map((acc) => {
                        const proj = projects.find((p) => p.id === acc.projectId);
                        const hasImg = Boolean(acc.avatarUrl && !brokenAvatars[acc.id]);
                        const initial = (acc.fullname || acc.username || "?").slice(0, 1).toUpperCase();
                        const platDot =
                          acc.platform === "youtube"
                            ? "bg-red-600 text-white"
                            : acc.platform === "instagram"
                            ? "bg-gradient-to-tr from-amber-500 via-pink-500 to-purple-600 text-white"
                            : "bg-blue-600 text-white";
                        const platGrad =
                          acc.platform === "youtube"
                            ? "from-red-500/30 to-rose-500/10 text-red-200"
                            : acc.platform === "instagram"
                            ? "from-pink-500/30 to-purple-500/10 text-pink-200"
                            : "from-blue-500/30 to-indigo-500/10 text-blue-200";
                        const platCode =
                          acc.platform === "youtube"
                            ? "YT"
                            : acc.platform === "instagram"
                            ? "IG"
                            : "FB";
                        const reconnectHref =
                          acc.platform === "instagram"
                            ? "/api/oauth/instagram/start"
                            : acc.platform === "facebook"
                            ? "/api/oauth/meta/start?platform=facebook"
                            : "/api/oauth/youtube/start";

                        return (
                          <div
                            key={acc.id}
                            className="group rounded-xl border border-zinc-800/90 bg-zinc-900/60 hover:border-zinc-700 p-3 flex flex-col gap-2.5 transition"
                          >
                            {/* Top Row: Real Avatar + Name/Handle + Actions */}
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="relative h-10 w-10 shrink-0">
                                {hasImg ? (
                                  <img
                                    src={acc.avatarUrl!}
                                    alt={acc.fullname}
                                    onError={() =>
                                      setBrokenAvatars((prev) => ({
                                        ...prev,
                                        [acc.id]: true,
                                      }))
                                    }
                                    className="h-10 w-10 rounded-full object-cover ring-1 ring-white/10 bg-zinc-950"
                                  />
                                ) : (
                                  <div
                                    className={`h-10 w-10 rounded-full bg-gradient-to-br ${platGrad} ring-1 ring-white/10 flex items-center justify-center text-sm font-bold`}
                                  >
                                    {initial}
                                  </div>
                                )}
                                <span
                                  className={`absolute -bottom-0.5 -right-0.5 h-4 min-w-[16px] px-1 rounded-full ${platDot} ring-2 ring-zinc-900 flex items-center justify-center text-3xs font-bold tracking-tight`}
                                >
                                  {platCode}
                                </span>
                              </div>

                              <div className="min-w-0 flex-1">
                                <p className="text-sm font-semibold text-zinc-100 truncate leading-tight">
                                  {acc.fullname}
                                </p>
                                <p className="text-2xs text-zinc-400 truncate mt-0.5">
                                  @{acc.username.replace(/^@+/, "")}
                                </p>
                              </div>

                              <div className="flex shrink-0 items-center gap-1">
                                <a
                                  href={reconnectHref}
                                  title="Reconnect to refresh token & permissions"
                                  className="inline-flex items-center gap-1 rounded-lg border border-indigo-500/30 bg-indigo-500/10 px-2 py-1 text-2xs font-semibold text-indigo-200 hover:bg-indigo-500/20 transition"
                                >
                                  <RefreshCw className="h-3 w-3" />
                                  <span className="hidden sm:inline">Reconnect</span>
                                </a>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteAccount(acc.id)}
                                  title="Disconnect account"
                                  className="rounded-lg border border-zinc-800 p-1.5 text-zinc-500 hover:border-rose-500/40 hover:text-rose-400 transition"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>

                            <p className="flex flex-wrap gap-x-3 gap-y-0.5 text-2xs text-zinc-500">
                              <span>Connected {formatConnectTime(acc.createdAt)}</span>
                              {acc.reconnectedAt && (
                                <span className="text-zinc-300">
                                  Reconnected {formatConnectTime(acc.reconnectedAt)}
                                </span>
                              )}
                            </p>

                            {/* Compact Footer: Project Picker + Tiny Copy ID Chip */}
                            <div className="flex items-center justify-between gap-2 pt-2 border-t border-zinc-800/70">
                              <div className="flex items-center gap-1.5 min-w-0">
                                <span
                                  className="h-2 w-2 rounded-full shrink-0"
                                  style={{ backgroundColor: proj?.color || "#52525b" }}
                                />
                                <select
                                  value={acc.projectId || ""}
                                  onChange={(e) => handleMoveAccount(acc.id, e.target.value)}
                                  className="max-w-[155px] truncate rounded-md border border-zinc-800/90 bg-zinc-950/80 px-2 py-0.5 text-2xs text-zinc-300 focus:border-indigo-500 focus:outline-none"
                                  title="Assign to brand project"
                                >
                                  <option value="">Unassigned</option>
                                  {projects.map((pr) => (
                                    <option key={pr.id} value={pr.id}>
                                      {pr.name}
                                    </option>
                                  ))}
                                </select>
                              </div>

                              <button
                                type="button"
                                onClick={() => copyText(acc.id, acc.id)}
                                title={`Copy Account ID: ${acc.id}`}
                                className="inline-flex items-center gap-1 rounded-md border border-zinc-800/90 bg-zinc-950/70 px-2 py-0.5 text-3xs font-mono text-zinc-400 hover:text-indigo-300 hover:border-indigo-500/40 transition shrink-0"
                              >
                                {copiedId === acc.id ? (
                                  <>
                                    <Check className="h-2.5 w-2.5 text-emerald-400" />
                                    <span className="text-emerald-300">Copied</span>
                                  </>
                                ) : (
                                  <>
                                    <span>{acc.id.slice(0, 8)}…</span>
                                    <Copy className="h-2.5 w-2.5" />
                                  </>
                                )}
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })()}
          </div>
        )}

        {/* CONNECT YOUR AI (MCP + CHATGPT + REST API) */}
        {activeTab === "ai" && (
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl font-bold text-zinc-100">
                Connect Your AI (MCP, ChatGPT & REST API)
              </h2>
              <p className="text-sm text-zinc-400">
                Let Claude, Cursor, Antigravity, ChatGPT, or n8n manage your
                Instagram, Facebook, and WhatsApp Cloud API workflows
                using your personal API keys. (YouTube uploads, analytics, and
                comments are strictly web-dashboard only and excluded from MCP
                and REST API access.)
              </p>
            </div>

            {/* API Keys */}
            <div className="space-y-3">
              <form
                onSubmit={handleCreateKey}
                className="flex flex-wrap gap-2 rounded-xl border border-zinc-800 bg-zinc-900/60 p-4"
              >
                <input
                  type="text"
                  value={newKeyName}
                  onChange={(e) => setNewKeyName(e.target.value)}
                  placeholder="Key label (e.g. Claude Desktop, ChatGPT, n8n)"
                  className="flex-1 min-w-[220px] rounded-lg border border-zinc-800 bg-zinc-950 px-3.5 py-2 text-sm text-zinc-100"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
                >
                  <Plus className="h-4 w-4" /> Generate Key
                </button>
              </form>

              <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 divide-y divide-zinc-800">
                {apiKeys.map((k) => (
                  <div
                    key={k.id}
                    className="flex flex-wrap items-center justify-between gap-3 p-4"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-zinc-100">{k.name}</p>
                      <code className="break-all text-xs text-indigo-300">{k.keyValue}</code>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => copyText(k.keyValue, k.id)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-850 px-3 py-1.5 text-xs text-zinc-200"
                      >
                        {copiedId === k.id ? "Copied" : "Copy Key"}
                      </button>
                      <button
                        onClick={() => handleDeleteKey(k.id)}
                        className="rounded-lg border border-zinc-800 p-1.5 text-zinc-400 hover:text-rose-400"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* MCP Config */}
            <div className="rounded-xl border border-indigo-500/30 bg-zinc-900/70 p-5 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-sm font-semibold text-zinc-100">
                  1. Claude Desktop / Cursor / Antigravity MCP Config
                </h3>
                <button
                  onClick={() => copyText(mcpSnippet, "mcp-json")}
                  className="shrink-0 whitespace-nowrap rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-700"
                >
                  {copiedId === "mcp-json" ? "Copied!" : "Copy MCP JSON"}
                </button>
              </div>
              <pre className="overflow-x-auto rounded-lg border border-zinc-800 on-ink bg-ink p-4 text-xs text-zinc-300">
                {mcpSnippet}
              </pre>
            </div>

            {/* ChatGPT Custom GPT Actions */}
            <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5 space-y-2.5 text-xs">
              <h3 className="text-sm font-semibold text-zinc-100">
                2. ChatGPT Custom GPT Actions (OpenAPI 3.1)
              </h3>
              <p className="text-zinc-400">
                In ChatGPT → Create GPT → Actions → Import from URL:
              </p>
              <div className="flex items-center justify-between gap-3 rounded-lg bg-zinc-950 border border-zinc-800 px-3 py-2">
                <code className="min-w-0 break-all text-emerald-300">{baseUrl}/api/openapi.json</code>
                <button
                  onClick={() =>
                    copyText(`${baseUrl}/api/openapi.json`, "openapi-url")
                  }
                  className="text-zinc-300 hover:text-zinc-100"
                >
                  {copiedId === "openapi-url" ? "Copied" : "Copy"}
                </button>
              </div>
              <p className="text-zinc-400">
                Authentication: <strong>API Key → Bearer</strong> → paste your key above.
              </p>
            </div>

            {/* FlowCrisp v2 REST API */}
            <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5 space-y-2.5 text-xs">
              <h3 className="text-sm font-semibold text-zinc-100">
                3. FlowCrisp v2 REST API (n8n / Scripts / Other Projects)
              </h3>
              <pre className="overflow-x-auto rounded-lg border border-zinc-800 on-ink bg-ink p-4 text-zinc-300">
{`curl -X POST "${baseUrl}/v2/posts" \\
  -H "Content-Type: application/json" \\
  -H "Authorization: Bearer ${primaryKey}" \\
  -d '{
    "post": {
      "accountId": "${accounts[0]?.id || "YOUR_ACCOUNT_ID"}",
      "content": { "text": "Hello from FlowCrisp!", "mediaUrls": ["https://example.com/reel.mp4"] },
      "target": { "targetType": "instagram", "mediaType": "reel" }
    }
  }'`}
              </pre>
            </div>
          </div>
        )}

        {/* BILLING & PLANS */}
        {activeTab === "billing" && (() => {
          const activePlanId = user?.plan || "free";
          const activePlan = PLANS[activePlanId] || PLANS.free;
          const isFreePlan = activePlanId === "free" && user?.role !== "admin";
          const accountsMax = usage?.plan.maxAccounts ?? activePlan.maxAccounts;
          const accountsUsed = usage?.accountsUsed ?? accounts.length;
          const isOverAccountLimit = accountsMax !== -1 && accountsUsed > accountsMax;
          const postsMax = usage?.plan.maxPostsPerMonth ?? activePlan.maxPostsPerMonth;
          const postsUsed = usage?.postsThisMonth ?? 0;
          const researchMax = usage?.maxResearchPerDay ?? activePlan.dailyResearchLimit;
          const researchUsed = usage?.researchToday ?? 0;
          const waMax = usage?.maxWaNumbers ?? activePlan.maxWaNumbers;
          const waUsed = usage?.waNumbersUsed ?? 0;

          const meterPct = (used: number, max: number) =>
            max <= 0 ? 0 : Math.min(100, Math.round((used / max) * 100));

          return (
            <div className="space-y-8">
              <div>
                <h2 className="text-2xl font-bold text-zinc-100">Plans &amp; Billing</h2>
                <p className="text-sm text-zinc-400 mt-1">
                  Review your active subscription, live usage quotas, and upgrade anytime.
                </p>
              </div>

              {/* ACTIVE SUBSCRIPTION & LIVE USAGE SUMMARY CARD */}
              <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-6 space-y-6 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-zinc-800/80 pb-5">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                        Your Active Plan
                      </span>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-3xs font-bold uppercase tracking-wide ${
                          isFreePlan
                            ? "border-amber-500/40 bg-amber-500/15 text-amber-300"
                            : "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                        }`}
                      >
                        {isFreePlan ? "FREE TIER" : "ACTIVE PAID PLAN"}
                      </span>
                      {user?.has_all_access && (
                        <span className="rounded-full bg-indigo-500/20 border border-indigo-500/40 px-2.5 py-0.5 text-3xs font-bold text-indigo-300">
                          ALL-ACCESS
                        </span>
                      )}
                      {isOverAccountLimit && (
                        <span className="rounded-full border border-rose-500/40 bg-rose-500/15 px-2.5 py-0.5 text-3xs font-bold text-rose-300">
                          OVER ACCOUNT LIMIT
                        </span>
                      )}
                    </div>
                    <h3 className="text-2xl font-bold text-zinc-100">
                      {activePlan.name}
                    </h3>
                    <p className="text-xs text-zinc-400">
                      {activePlan.tagline}
                      {user?.plan_expires_at && !isFreePlan && (
                        <span className="ml-2 text-zinc-300 font-medium">
                          • Valid until{" "}
                          {new Date(user.plan_expires_at).toLocaleDateString()}
                        </span>
                      )}
                    </p>
                  </div>

                  <div className="text-left sm:text-right">
                    <div className="text-2xl font-bold text-zinc-100">
                      {isFreePlan
                        ? "₹0 / mo"
                        : billingCurrency === "INR"
                        ? `₹${activePlan.priceInr.toLocaleString("en-IN")} / mo`
                        : `$${activePlan.priceUsd} / mo`}
                    </div>
                    <p className="text-2xs text-zinc-400 mt-0.5">
                      {isFreePlan ? "No active subscription" : "30-day billing cycle"}
                    </p>
                  </div>
                </div>

                {/* 4 Clean Live Usage Meters */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {/* Social Accounts */}
                  <div
                    className={`rounded-xl border p-4 space-y-2 ${
                      isOverAccountLimit
                        ? "border-rose-500/50 bg-rose-500/10"
                        : "border-zinc-800 bg-zinc-950/60"
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-zinc-400">Social Accounts</span>
                      <span
                        className={`font-bold ${
                          isOverAccountLimit ? "text-rose-400" : "text-zinc-100"
                        }`}
                      >
                        {accountsUsed} / {accountsMax === -1 ? "∞" : accountsMax}
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-zinc-850 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          isOverAccountLimit ? "bg-rose-500" : "bg-indigo-500"
                        }`}
                        style={{
                          width: `${accountsMax === -1 ? 15 : meterPct(accountsUsed, accountsMax)}%`,
                        }}
                      />
                    </div>
                    {isOverAccountLimit && (
                      <p className="text-3xs font-medium text-rose-300">
                        Exceeds {activePlan.name} limit. Upgrade or disconnect extra accounts.
                      </p>
                    )}
                  </div>

                  {/* Monthly Posts */}
                  <div className="rounded-xl border border-zinc-800 bg-zinc-950/60 p-4 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-zinc-400">Monthly Posts</span>
                      <span className="font-bold text-zinc-100">
                        {postsUsed} / {postsMax}
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-zinc-850 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-indigo-500"
                        style={{ width: `${meterPct(postsUsed, postsMax)}%` }}
                      />
                    </div>
                  </div>

                  {/* YT Research / Day */}
                  <div className="rounded-xl border border-zinc-800 bg-zinc-950/60 p-4 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-zinc-400">YT Research / Day</span>
                      <span className="font-bold text-zinc-100">
                        {researchUsed} / {researchMax}
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-zinc-850 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-sky-500"
                        style={{ width: `${meterPct(researchUsed, researchMax)}%` }}
                      />
                    </div>
                  </div>

                  {/* WhatsApp Numbers */}
                  <div className="rounded-xl border border-zinc-800 bg-zinc-950/60 p-4 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-zinc-400">WhatsApp Numbers</span>
                      <span className="font-bold text-zinc-100">
                        {waMax === 0
                          ? "Paid Only"
                          : `${waUsed} / ${waMax === -1 ? "∞" : waMax}`}
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-zinc-850 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-emerald-500"
                        style={{
                          width: `${waMax <= 0 ? 0 : meterPct(waUsed, waMax)}%`,
                        }}
                      />
                    </div>
                  </div>
                </div>

                {/* App Entitlements Row */}
                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <span className="text-2xs font-semibold uppercase tracking-wider text-zinc-400 mr-1">
                    App Access:
                  </span>
                  {(Object.keys(APPS) as Array<keyof typeof APPS>).map((appKey) => {
                    const app = APPS[appKey];
                    const isUnlocked =
                      user?.has_all_access ||
                      (user?.entitled_apps || ["social"]).includes(appKey);
                    const badgeLabel = isUnlocked
                      ? isFreePlan
                        ? "Free Tier"
                        : "Pro Unlocked"
                      : "Paid Plan Required";
                    return (
                      <span
                        key={app.id}
                        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${
                          isUnlocked
                            ? isFreePlan
                              ? "border-indigo-500/30 bg-indigo-500/10 text-indigo-300"
                              : "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                            : "border-zinc-800 bg-zinc-950 text-zinc-400"
                        }`}
                      >
                        <span className="font-semibold">{app.shortName}:</span>
                        <span>{badgeLabel}</span>
                      </span>
                    );
                  })}
                </div>
              </div>

              {/* UPGRADE / CUSTOMIZE SECTION */}
              <div className="space-y-4">
                <div>
                  <h3 className="text-lg font-bold text-zinc-100">
                    {isFreePlan ? "Upgrade Your Plan" : "Change or Expand Your Plan"}
                  </h3>
                  <p className="text-xs text-zinc-400 mt-0.5">
                    Pick a single app or bundle both apps to save 15%.
                  </p>
                </div>

                <PricingBundleBuilder
                  key={(billingInitialApps || ["social", "whatsapp"]).join(",")}
                  mode="billing"
                  currency={billingCurrency}
                  onCurrencyChange={setBillingCurrency}
                  isLoggedIn={true}
                  initialApps={billingInitialApps}
                  currentPlan={user?.plan}
                  payingPlan={payingPlan}
                  onPayRazorpay={handleRazorpayUpgrade}
                  onPayStripe={handleStripeUpgrade}
                />
              </div>
            </div>
          );
        })()}

        {/* ADMIN PANEL */}
        {activeTab === "admin" && user?.role === "admin" && (
          <div className="space-y-8">
            <div>
              <h2 className="text-2xl font-bold text-zinc-100">
                Platform Admin Panel
              </h2>
              <p className="text-sm text-zinc-400">
                Manage users, subscriptions, revenue, and global OAuth / Payment
                keys for flowcrisp.com.
              </p>
            </div>

            {adminStats && (
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
                  <p className="text-xs text-zinc-400">Total Users</p>
                  <p className="mt-1 text-2xl font-bold text-zinc-100">
                    {adminStats.totalUsers}
                  </p>
                </div>
                <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
                  <p className="text-xs text-zinc-400">Total Posts</p>
                  <p className="mt-1 text-2xl font-bold text-indigo-400">
                    {adminStats.totalPosts}
                  </p>
                </div>
                <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
                  <p className="text-xs text-zinc-400">Revenue (INR)</p>
                  <p className="mt-1 text-2xl font-bold text-emerald-400">
                    ₹{adminStats.revenueInr}
                  </p>
                </div>
                <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
                  <p className="text-xs text-zinc-400">Revenue (USD)</p>
                  <p className="mt-1 text-2xl font-bold text-emerald-400">
                    ${adminStats.revenueUsd}
                  </p>
                </div>
              </div>
            )}

            {/* Users Table */}
            <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 overflow-x-auto">
              <div className="border-b border-zinc-800 px-5 py-3.5 text-sm font-semibold text-zinc-100">
                Registered Users
              </div>
              <table className="w-full text-left text-xs">
                <thead className="border-b border-zinc-800 text-zinc-400">
                  <tr>
                    <th className="px-4 py-2.5">User</th>
                    <th className="px-4 py-2.5">Accounts / Posts</th>
                    <th className="px-4 py-2.5">Plan</th>
                    <th className="px-4 py-2.5">Change Plan</th>
                    <th className="px-4 py-2.5">Moderation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/80">
                  {adminUsers.map((u) => (
                    <tr key={u.id} className={u.isSuspended ? "bg-rose-500/5" : ""}>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <p className="font-semibold text-zinc-100">{u.name}</p>
                          {u.isSuspended && (
                            <span className="rounded-full bg-rose-500/20 border border-rose-500/40 px-2 py-0.5 text-3xs font-bold text-rose-300">
                              SUSPENDED
                            </span>
                          )}
                        </div>
                        <p className="text-zinc-400">{u.email}</p>
                      </td>
                      <td className="px-4 py-3 text-zinc-300">
                        {u.accountsCount} accts • {u.postsCount} posts
                      </td>
                      <td className="px-4 py-3 text-indigo-300 font-semibold">
                        {PLANS[u.plan]?.name || u.plan}
                      </td>
                      <td className="px-4 py-3">
                        <select
                          value={u.plan}
                          onChange={(e) =>
                            handleAdminPlanChange(u.id, e.target.value as PlanId)
                          }
                          className="rounded border border-zinc-700 bg-zinc-950 px-2 py-1 text-xs text-zinc-100"
                        >
                          {ALL_PLAN_IDS.map((pid) => (
                            <option key={pid} value={pid}>
                              {PLANS[pid].name} (₹{PLANS[pid].priceInr} / ${PLANS[pid].priceUsd})
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-4 py-3">
                        {u.role !== "admin" ? (
                          <button
                            type="button"
                            onClick={() =>
                              handleAdminToggleSuspend(u.id, !u.isSuspended, u.email)
                            }
                            className={`rounded-md border px-2.5 py-1 text-xs font-semibold transition ${
                              u.isSuspended
                                ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25"
                                : "border-rose-500/40 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20"
                            }`}
                          >
                            {u.isSuspended ? "Unsuspend" : "Suspend"}
                          </button>
                        ) : (
                          <span className="text-2xs text-zinc-500">Admin</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Global Platform Settings */}
            <form
              onSubmit={handleSaveSettings}
              className="space-y-5 rounded-xl border border-zinc-800 bg-zinc-900/60 p-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-zinc-100">
                  Global Platform Credentials (OAuth, Razorpay, Stripe, AI Bot, Cron)
                </h3>
                <div className="flex flex-wrap items-center gap-1.5 text-3xs font-bold">
                  <span
                    className={`rounded-full px-2.5 py-0.5 ${
                      settings.razorpayKeyId.startsWith("rzp_live_")
                        ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                        : settings.razorpayKeyId
                        ? "bg-amber-500/20 text-amber-300 border border-amber-500/30"
                        : "bg-zinc-850 text-zinc-400"
                    }`}
                  >
                    Razorpay:{" "}
                    {settings.razorpayKeyId.startsWith("rzp_live_")
                      ? "LIVE"
                      : settings.razorpayKeyId
                      ? "TEST MODE"
                      : "NOT SET"}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 ${
                      settings.stripeSecretKey.startsWith("sk_live_")
                        ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                        : settings.stripeSecretKey
                        ? "bg-amber-500/20 text-amber-300 border border-amber-500/30"
                        : "bg-zinc-850 text-zinc-400"
                    }`}
                  >
                    Stripe:{" "}
                    {settings.stripeSecretKey.startsWith("sk_live_")
                      ? "LIVE"
                      : settings.stripeSecretKey
                      ? "TEST MODE"
                      : "NOT SET"}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 ${
                      settings.openaiApiKey || settings.geminiApiKey
                        ? "bg-indigo-500/20 text-indigo-300 border border-indigo-500/30"
                        : "bg-zinc-850 text-zinc-400"
                    }`}
                  >
                    AI Chatbot LLM:{" "}
                    {settings.openaiApiKey || settings.geminiApiKey
                      ? "READY"
                      : "BYOK / FALLBACK"}
                  </span>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {(
                  [
                    ["appUrl", "Public App URL", "text", "https://flowcrisp.com"],
                    ["cronSecret", "Cron Secret", "text", "random-secret"],
                    ["metaAppId", "Meta App ID (FB + IG Unified)", "text", ""],
                    ["metaAppSecret", "Meta App Secret (FB + IG Unified)", "password", ""],
                    ["instagramConfigId", "Instagram Unified Login Config ID (config_id)", "text", "From API setup with Unified login"],
                    ["whatsappConfigId", "WhatsApp Embedded Signup Config ID (WHATSAPP_CONFIG_ID)", "text", "Meta Embedded Signup Config ID (Coexistence)"],
                    ["whatsappWebhookVerifyToken", "WhatsApp Webhook Verify Token (WHATSAPP_WEBHOOK_VERIFY_TOKEN)", "password", "Random secret shared with Meta Webhook"],
                    ["instagramAppId", "Legacy Instagram App ID (Optional)", "text", "Only for older Meta apps"],
                    ["instagramAppSecret", "Legacy Instagram App Secret (Optional)", "password", "Only for older Meta apps"],
                    ["googleClientId", "Google Client ID (YouTube)", "text", ""],
                    ["googleClientSecret", "Google Client Secret (YouTube)", "password", ""],
                    ["razorpayKeyId", "Razorpay Key ID (Live: rzp_live_...)", "text", "rzp_live_..."],
                    ["razorpayKeySecret", "Razorpay Key Secret", "password", ""],
                    ["razorpayWebhookSecret", "Razorpay Webhook Secret", "password", "From Razorpay Dashboard → Webhooks"],
                    ["stripeSecretKey", "Stripe Secret Key (Live: sk_live_...)", "password", "sk_live_..."],
                    ["stripeWebhookSecret", "Stripe Webhook Secret (whsec_...)", "password", "whsec_..."],
                    ["openaiApiKey", "OpenAI API Key (Global AI Chatbot Fallback)", "password", "sk-... (optional)"],
                    ["geminiApiKey", "Google Gemini API Key (Global AI Chatbot Fallback)", "password", "AIza... (optional)"],
                  ] as const
                ).map(([field, label, type, placeholder]) => (
                  <div key={field}>
                    <label className="block text-xs font-medium text-zinc-300 mb-1">
                      {label}
                    </label>
                    <input
                      type={type}
                      value={settings[field] || ""}
                      placeholder={placeholder}
                      onChange={(e) =>
                        setSettings({ ...settings, [field]: e.target.value })
                      }
                      className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
                    />
                  </div>
                ))}
              </div>
              <div className="rounded-lg border border-zinc-800 bg-zinc-950/60 p-3 text-xs text-zinc-400 space-y-1">
                <p className="font-medium text-zinc-300">OAuth Callback &amp; Production Webhook URLs:</p>
                <p>• Instagram (Unified Login): <code className="text-pink-300">{settings.appUrl}/api/oauth/instagram/callback</code></p>
                <p>• Facebook Pages: <code className="text-blue-300">{settings.appUrl}/api/oauth/meta/callback</code></p>
                <p>• YouTube: <code className="text-red-300">{settings.appUrl}/api/oauth/youtube/callback</code></p>
                <p>• Meta Data Deletion: <code className="text-zinc-200">{settings.appUrl}/api/oauth/meta/data-deletion</code></p>
                <p>• WhatsApp Webhook: <code className="text-emerald-300">{settings.appUrl}/api/webhooks/whatsapp</code></p>
                <p>• Razorpay Webhook (events: <code>payment.captured</code>, <code>order.paid</code>): <code className="text-indigo-300">{settings.appUrl}/api/billing/razorpay/webhook</code></p>
                <p>• Stripe Webhook (event: <code>checkout.session.completed</code>): <code className="text-sky-300">{settings.appUrl}/api/billing/stripe/webhook</code></p>
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={savingSettings}
                  className="rounded-lg bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                >
                  {savingSettings ? "Saving..." : "Save Global Settings"}
                </button>
              </div>
            </form>
          </div>
        )}
      </main>

      {showConnectModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          onClick={() => setShowConnectModal(false)}
        >
          <div
            className="w-full max-w-lg rounded-2xl border border-zinc-800 bg-zinc-950 p-6 shadow-2xl space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-bold text-zinc-100">
                  Connect a Social Account
                </h3>
                <p className="text-xs text-zinc-400 mt-1">
                  Choose the platform you want to connect to FlowCrisp Social.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowConnectModal(false)}
                className="rounded-lg border border-zinc-800 p-1.5 text-zinc-400 hover:text-zinc-100 hover:bg-zinc-900 transition"
                aria-label="Close modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-2.5">
              {/* Instagram (Direct Instagram Login — no Facebook required) */}
              <a
                href="/api/oauth/instagram/start"
                className="group flex items-center justify-between gap-4 rounded-xl border border-zinc-800 bg-zinc-900/70 p-4 hover:border-pink-500/50 hover:bg-zinc-900 transition"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-tr from-amber-500 via-pink-600 to-fuchsia-600 text-white shadow-md">
                    <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                    </svg>
                  </div>
                  <div className="min-w-0">
                    <div className="font-semibold text-zinc-100 text-sm">
                      Instagram
                    </div>
                    <p className="text-xs text-zinc-400 truncate">
                      Direct Instagram Login — no Facebook Page required
                    </p>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 text-zinc-500 group-hover:text-pink-400 group-hover:translate-x-0.5 transition" />
              </a>

              {/* Facebook */}
              <a
                href="/api/oauth/meta/start?platform=facebook"
                className="group flex items-center justify-between gap-4 rounded-xl border border-zinc-800 bg-zinc-900/70 p-4 hover:border-blue-500/50 hover:bg-zinc-900 transition"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white shadow-md">
                    <svg className="h-5 w-5" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M22 12c0-5.523-4.477-10-10-10S2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.878v-6.987h-2.54V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.988C18.343 21.128 22 16.991 22 12z" />
                    </svg>
                  </div>
                  <div className="min-w-0">
                    <div className="font-semibold text-zinc-100 text-sm">
                      Facebook Page
                    </div>
                    <p className="text-xs text-zinc-400 truncate">
                      Publish text, photos, and videos to your Facebook Pages
                    </p>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 text-zinc-500 group-hover:text-blue-400 group-hover:translate-x-0.5 transition" />
              </a>

              {/* YouTube */}
              <a
                href="/api/oauth/youtube/start"
                className="group flex items-center justify-between gap-4 rounded-xl border border-zinc-800 bg-zinc-900/70 p-4 hover:border-red-500/50 hover:bg-zinc-900 transition"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-red-600 text-white shadow-md">
                    <svg className="h-5 w-5" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
                    </svg>
                  </div>
                  <div className="min-w-0">
                    <div className="font-semibold text-zinc-100 text-sm">
                      YouTube
                    </div>
                    <p className="text-xs text-zinc-400 truncate">
                      Upload and schedule Videos &amp; Shorts to your YouTube channel
                    </p>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 text-zinc-500 group-hover:text-red-400 group-hover:translate-x-0.5 transition" />
              </a>

              {/* Manual Token */}
              <button
                type="button"
                onClick={() => {
                  setShowConnectModal(false);
                  selectTab("accounts");
                  setShowManualForm(true);
                }}
                className="group w-full text-left flex items-center justify-between gap-4 rounded-xl border border-zinc-800/80 bg-zinc-900/40 p-4 hover:border-zinc-600 hover:bg-zinc-900 transition"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-zinc-850 text-zinc-300 border border-zinc-700">
                    <KeyRound className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-semibold text-zinc-200 text-sm">
                      Manual Access Token
                    </div>
                    <p className="text-xs text-zinc-500 truncate">
                      Advanced — connect an account directly with an API token
                    </p>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 text-zinc-500 group-hover:text-zinc-200 group-hover:translate-x-0.5 transition" />
              </button>
            </div>
          </div>
        </div>
      )}

      {editModalState && (
        <EditPostModal
          posts={editModalState.posts}
          accounts={accounts}
          initialPostId={editModalState.initialPostId}
          onClose={() => setEditModalState(null)}
          onSaved={async (msg) => {
            showToast("success", msg);
            await loadAll();
            setCalendarKey((k) => k + 1);
          }}
        />
      )}

      {showBulkReschedule && (
        <BulkRescheduleModal
          posts={posts.filter(postInProject)}
          accounts={visibleAccounts}
          onClose={() => setShowBulkReschedule(false)}
          onSaved={async (msg) => {
            showToast("success", msg);
            await loadAll();
            setCalendarKey((k) => k + 1);
          }}
        />
      )}
    </div>
  );
}
