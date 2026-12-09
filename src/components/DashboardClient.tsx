"use client";

import React, { useEffect, useState, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  LayoutDashboard,
  Send,
  CalendarClock,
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
  KeyRound,
} from "lucide-react";
import {
  APPS,
  PLAN_ORDER,
  PLANS,
  type PaidPlanId,
  type PlanId,
} from "@/lib/plans";

type TabId =
  | "overview"
  | "compose"
  | "queue"
  | "accounts"
  | "ai"
  | "billing"
  | "admin";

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
  canAddAccount: boolean;
  canCreatePost: boolean;
}

interface AccountItem {
  id: string;
  platform: "instagram" | "facebook" | "youtube";
  externalId: string;
  username: string;
  fullname: string;
  createdAt: string;
}

interface PostItem {
  id: string;
  accountId: string;
  accountFullname: string;
  platform: "instagram" | "facebook" | "youtube";
  status: "scheduled" | "publishing" | "published" | "failed";
  text: string;
  mediaUrls: string[];
  scheduledTime: string | null;
  publishedAt: string | null;
  publicUrl: string | null;
  errorMessage: string | null;
  createdAt: string;
}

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
  googleClientId: string;
  googleClientSecret: string;
  razorpayKeyId: string;
  razorpayKeySecret: string;
  razorpayWebhookSecret: string;
  stripeSecretKey: string;
  stripeWebhookSecret: string;
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
  }
}

function PlatformBadge({ platform }: { platform: string }) {
  const styles: Record<string, string> = {
    instagram:
      "bg-gradient-to-r from-pink-500/20 to-purple-500/20 text-pink-300 border-pink-500/30",
    facebook: "bg-blue-500/15 text-blue-300 border-blue-500/30",
    youtube: "bg-red-500/15 text-red-300 border-red-500/30",
  };
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${
        styles[platform] || "bg-zinc-800 text-zinc-300 border-zinc-700"
      }`}
    >
      {platform}
    </span>
  );
}

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    published: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
    scheduled: "bg-amber-500/15 text-amber-300 border-amber-500/30",
    publishing: "bg-sky-500/15 text-sky-300 border-sky-500/30",
    failed: "bg-rose-500/15 text-rose-300 border-rose-500/30",
  };
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${
        styles[status] || "bg-zinc-800 text-zinc-300 border-zinc-700"
      }`}
    >
      {status === "published" && <CheckCircle2 className="h-3 w-3" />}
      {status === "scheduled" && <Clock className="h-3 w-3" />}
      {status === "failed" && <AlertCircle className="h-3 w-3" />}
      {status}
    </span>
  );
}

export default function DashboardClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [activeTab, setActiveTab] = useState<TabId>("overview");
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [usage, setUsage] = useState<UsageInfo | null>(null);
  const [accounts, setAccounts] = useState<AccountItem[]>([]);
  const [posts, setPosts] = useState<PostItem[]>([]);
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
    googleClientId: "",
    googleClientSecret: "",
    razorpayKeyId: "",
    razorpayKeySecret: "",
    razorpayWebhookSecret: "",
    stripeSecretKey: "",
    stripeWebhookSecret: "",
  });

  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Compose state
  const [selectedAccounts, setSelectedAccounts] = useState<string[]>([]);
  const [caption, setCaption] = useState("");
  const [mediaUrlInput, setMediaUrlInput] = useState("");
  const [mediaUrls, setMediaUrls] = useState<string[]>([]);
  const [scheduleMode, setScheduleMode] = useState<"now" | "later">("later");
  const [scheduledAt, setScheduledAt] = useState("");
  const [ytTitle, setYtTitle] = useState("");
  const [ytPrivacy, setYtPrivacy] = useState<"public" | "unlisted" | "private">(
    "public"
  );
  const [igMediaType, setIgMediaType] = useState<"post" | "reel" | "story">(
    "reel"
  );
  const [submittingPost, setSubmittingPost] = useState(false);
  const [uploadingFile, setUploadingFile] = useState(false);

  const [queueFilter, setQueueFilter] = useState<string>("all");
  const [showConnectModal, setShowConnectModal] = useState(false);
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

  const selectTab = useCallback((nextTab: TabId) => {
    setActiveTab(nextTab);
    if (typeof window !== "undefined") {
      const nextUrl = nextTab === "overview" ? "/app" : `/app?tab=${nextTab}`;
      window.history.replaceState(null, "", nextUrl);
    }
  }, []);

  useEffect(() => {
    const tab = searchParams.get("tab") as TabId | null;
    const validTabs: TabId[] = [
      "overview",
      "compose",
      "queue",
      "accounts",
      "ai",
      "billing",
      "admin",
    ];
    const resolvedTab = tab && validTabs.includes(tab) ? tab : null;
    if (resolvedTab) {
      setActiveTab(resolvedTab);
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
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/media/upload", { method: "POST", body: form });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Upload failed");
      setMediaUrls((prev) => [...prev, data.url]);
      showToast("success", `Uploaded ${file.name}`);
    } catch (err) {
      showToast("error", err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploadingFile(false);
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
      const res = await fetch("/api/dashboard/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          accountIds: selectedAccounts,
          text: caption,
          mediaUrls,
          scheduledTime,
          target: {
            title: ytTitle || undefined,
            privacyStatus: ytPrivacy,
            mediaType: igMediaType,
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
        setMediaUrls([]);
        setYtTitle("");
      }
      await loadAll();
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

  const handleRetryPost = async (id: string) => {
    const res = await fetch("/api/dashboard/posts", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, action: "retry" }),
    });
    const data = await res.json();
    if (data.outcome?.status === "published") {
      showToast("success", "Post published!");
    } else {
      showToast("error", data.outcome?.errorMessage || "Post failed again.");
    }
    await loadAll();
  };

  const handleDeletePost = async (id: string) => {
    await fetch(`/api/dashboard/posts?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    showToast("success", "Post deleted.");
    await loadAll();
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

  const filteredPosts =
    queueFilter === "all"
      ? posts
      : posts.filter((p) => p.status === queueFilter);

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

  const navItems: Array<{ id: TabId; label: string; icon: React.ReactNode }> = [
    { id: "overview", label: "Overview", icon: <LayoutDashboard className="h-4 w-4" /> },
    { id: "compose", label: "Compose & Schedule", icon: <Send className="h-4 w-4" /> },
    { id: "queue", label: "Posts Queue", icon: <CalendarClock className="h-4 w-4" /> },
    { id: "accounts", label: "Social Accounts", icon: <Users className="h-4 w-4" /> },
    { id: "ai", label: "Connect Your AI (MCP)", icon: <Bot className="h-4 w-4" /> },
    { id: "billing", label: "Plans & Billing", icon: <CreditCard className="h-4 w-4" /> },
    ...(user?.role === "admin"
      ? [{ id: "admin" as TabId, label: "Admin Panel", icon: <Shield className="h-4 w-4" /> }]
      : []),
  ];

  return (
    <div className="flex min-h-screen flex-col md:flex-row bg-zinc-950 text-zinc-100">
      {/* Sidebar */}
      <aside className="w-full md:w-64 shrink-0 border-b md:border-b-0 md:border-r border-zinc-800/80 bg-zinc-900/50 p-4 flex flex-col justify-between">
        <div>
          <div className="flex items-center gap-2.5 px-2 py-2 mb-5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-lg shadow-indigo-500/20">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-bold tracking-tight text-white">
                FlowCrisp
              </h1>
              <p className="text-[11px] text-zinc-400">FlowCrisp Social</p>
            </div>
          </div>

          <nav className="space-y-1">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => selectTab(item.id)}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                  activeTab === item.id
                    ? "bg-indigo-500/15 text-indigo-300 border border-indigo-500/30"
                    : "text-zinc-400 hover:bg-zinc-800/70 hover:text-zinc-100 border border-transparent"
                }`}
              >
                {item.icon}
                {item.label}
              </button>
            ))}
          </nav>
        </div>

        {/* User Profile & Usage */}
        {user && (
          <div className="mt-6 space-y-3 rounded-xl border border-zinc-800 bg-zinc-900/90 p-3.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate font-semibold text-white">{user.name}</p>
                <p className="truncate text-[11px] text-zinc-400">{user.email}</p>
              </div>
              <span className="rounded-full bg-indigo-500/20 border border-indigo-500/30 px-2 py-0.5 text-[10px] font-semibold uppercase text-indigo-300">
                {user.plan}
              </span>
            </div>

            {usage && (
              <div className="space-y-1 text-[11px] text-zinc-400 border-t border-zinc-800 pt-2">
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
              </div>
            )}

            <button
              onClick={handleLogout}
              className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-zinc-800 py-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-white transition"
            >
              <LogOut className="h-3.5 w-3.5" /> Log out
            </button>
          </div>
        )}
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto p-5 md:p-8 max-w-6xl w-full mx-auto">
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

        {/* OVERVIEW */}
        {activeTab === "overview" && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-bold text-white">Overview</h2>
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
                  className="inline-flex items-center gap-2 rounded-lg border border-zinc-700 bg-zinc-800 px-3.5 py-2 text-sm font-medium text-zinc-100 hover:bg-zinc-700 disabled:opacity-50"
                >
                  <RefreshCw
                    className={`h-4 w-4 ${runningCron ? "animate-spin" : ""}`}
                  />
                  Run Scheduler
                </button>
                <button
                  onClick={() => selectTab("compose")}
                  className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500"
                >
                  <Plus className="h-4 w-4" /> New Post
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { label: "Connected Accounts", value: accounts.length, accent: "text-indigo-400" },
                { label: "Scheduled", value: scheduledCount, accent: "text-amber-400" },
                { label: "Published", value: publishedCount, accent: "text-emerald-400" },
                { label: "Failed", value: failedCount, accent: "text-rose-400" },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5"
                >
                  <p className="text-xs font-medium text-zinc-400">{stat.label}</p>
                  <p className={`mt-2 text-3xl font-bold ${stat.accent}`}>
                    {loading ? "—" : stat.value}
                  </p>
                </div>
              ))}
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
                className="rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-500"
              >
                Copy AI Setup Config →
              </button>
            </div>

            <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 overflow-hidden">
              <div className="border-b border-zinc-800 px-5 py-3.5 flex items-center justify-between">
                <h3 className="text-sm font-semibold text-white">Recent Activity</h3>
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
                      className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 mb-1">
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
        {activeTab === "compose" && (
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl font-bold text-white">Compose & Schedule</h2>
              <p className="text-sm text-zinc-400">
                Publish immediately or schedule across Instagram, Facebook, and YouTube.
              </p>
            </div>
            <form
              onSubmit={handleCreatePost}
              className="space-y-5 rounded-xl border border-zinc-800 bg-zinc-900/60 p-6"
            >
              <div>
                <label className="block text-sm font-medium text-zinc-200 mb-2">
                  Target Accounts
                </label>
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
                    {accounts.map((acc) => {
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
                            <p className="truncate text-sm font-medium text-white">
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

              <div>
                <label className="block text-sm font-medium text-zinc-200 mb-1.5">
                  Caption / Description
                </label>
                <textarea
                  rows={4}
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  placeholder="Write your caption and hashtags..."
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-zinc-100 focus:border-indigo-500 focus:outline-none"
                />
              </div>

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
                    className="rounded-lg border border-zinc-700 bg-zinc-800 px-3.5 py-2 text-sm text-zinc-200 hover:bg-zinc-700"
                  >
                    Add URL
                  </button>
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-indigo-500/40 bg-indigo-500/15 px-3.5 py-2 text-sm font-medium text-indigo-200 hover:bg-indigo-500/25">
                    <Upload className="h-4 w-4" />
                    {uploadingFile ? "Uploading..." : "Upload File"}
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
                  <div className="mt-3 space-y-1.5">
                    {mediaUrls.map((url, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-300"
                      >
                        <span className="truncate pr-3">{url}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setMediaUrls((p) => p.filter((_, i) => i !== idx))
                          }
                          className="text-rose-400"
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-zinc-800">
                <div>
                  <label className="block text-xs font-medium text-zinc-400 mb-1">
                    YouTube Title
                  </label>
                  <input
                    type="text"
                    value={ytTitle}
                    onChange={(e) => setYtTitle(e.target.value)}
                    placeholder="Defaults to first line"
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-400 mb-1">
                    YouTube Privacy
                  </label>
                  <select
                    value={ytPrivacy}
                    onChange={(e) =>
                      setYtPrivacy(e.target.value as "public" | "unlisted" | "private")
                    }
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
                  >
                    <option value="public">Public</option>
                    <option value="unlisted">Unlisted</option>
                    <option value="private">Private</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-400 mb-1">
                    Instagram Format
                  </label>
                  <select
                    value={igMediaType}
                    onChange={(e) =>
                      setIgMediaType(e.target.value as "post" | "reel" | "story")
                    }
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100"
                  >
                    <option value="reel">Reel / Video</option>
                    <option value="post">Feed Post / Carousel</option>
                    <option value="story">Story</option>
                  </select>
                </div>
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
                  className="ml-auto inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"
                >
                  <Send className="h-4 w-4" />
                  {submittingPost ? "Processing..." : scheduleMode === "later" ? "Schedule Post" : "Publish Now"}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* QUEUE */}
        {activeTab === "queue" && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-2xl font-bold text-white">Posts Queue</h2>
              <div className="flex gap-2">
                {["all", "scheduled", "published", "failed"].map((st) => (
                  <button
                    key={st}
                    onClick={() => setQueueFilter(st)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium capitalize ${
                      queueFilter === st
                        ? "bg-indigo-600 text-white"
                        : "border border-zinc-800 bg-zinc-900 text-zinc-400"
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-3">
              {filteredPosts.length === 0 ? (
                <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-10 text-center text-sm text-zinc-400">
                  No posts found.
                </div>
              ) : (
                filteredPosts.map((post) => (
                  <div
                    key={post.id}
                    className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4 space-y-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <PlatformBadge platform={post.platform} />
                        <span className="text-sm font-semibold text-white">
                          {post.accountFullname}
                        </span>
                        <StatusBadge status={post.status} />
                      </div>
                      <div className="flex items-center gap-2">
                        {post.publicUrl && (
                          <a
                            href={post.publicUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-xs text-emerald-300"
                          >
                            Live <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                        {(post.status === "scheduled" || post.status === "failed") && (
                          <button
                            onClick={() => handleRetryPost(post.id)}
                            className="inline-flex items-center gap-1 rounded-md border border-indigo-500/30 bg-indigo-500/10 px-2.5 py-1 text-xs text-indigo-300"
                          >
                            <Play className="h-3 w-3" />
                            {post.status === "failed" ? "Retry" : "Publish Now"}
                          </button>
                        )}
                        <button
                          onClick={() => handleDeletePost(post.id)}
                          className="rounded-md border border-zinc-800 p-1.5 text-zinc-400 hover:text-rose-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                    <p className="text-sm text-zinc-300 whitespace-pre-wrap">
                      {post.text || "(No caption)"}
                    </p>
                    {post.errorMessage && (
                      <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
                        <strong>Error:</strong> {post.errorMessage}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* ACCOUNTS */}
        {activeTab === "accounts" && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-2xl font-bold text-white">Social Accounts</h2>
                <p className="text-sm text-zinc-400">
                  Connect your Instagram Business/Creator, Facebook Pages, and YouTube channels.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setShowConnectModal(true)}
                  className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-indigo-500/20 transition"
                >
                  <Plus className="h-4 w-4" /> Connect Account
                </button>
              </div>
            </div>

            {showManualForm && (
              <form
                onSubmit={handleManualAccountSubmit}
                className="rounded-xl border border-zinc-800 bg-zinc-900/80 p-5 space-y-4"
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-white">
                    Add Account via Manual Access Token
                  </h3>
                  <button
                    type="button"
                    onClick={() => setShowManualForm(false)}
                    className="text-xs text-zinc-400 hover:text-white"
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
                <h3 className="text-base font-semibold text-white">
                  No social accounts connected yet
                </h3>
                <p className="text-sm text-zinc-400 max-w-md mx-auto">
                  Connect your Instagram Business/Creator, Facebook Page, or YouTube channel to start publishing and scheduling with FlowCrisp.
                </p>
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => setShowConnectModal(true)}
                    className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-500/20 transition"
                  >
                    <Plus className="h-4 w-4" /> Connect Account
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {accounts.map((acc) => (
                  <div
                    key={acc.id}
                    className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4 flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0 space-y-1.5">
                      <div className="flex items-center gap-2">
                        <PlatformBadge platform={acc.platform} />
                        <span className="font-semibold text-white truncate">
                          {acc.fullname}
                        </span>
                      </div>
                      <p className="text-xs text-zinc-400">@{acc.username.replace(/^@+/, "")}</p>
                      <div className="flex items-center gap-2 pt-1">
                        <code className="rounded bg-zinc-950 border border-zinc-800 px-2 py-0.5 text-[11px] text-indigo-300">
                          {acc.id}
                        </code>
                        <button
                          onClick={() => copyText(acc.id, acc.id)}
                          className="text-zinc-400 hover:text-white"
                        >
                          {copiedId === acc.id ? (
                            <Check className="h-3.5 w-3.5 text-emerald-400" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                        </button>
                      </div>
                    </div>
                    <button
                      onClick={() => handleDeleteAccount(acc.id)}
                      className="rounded-md border border-zinc-800 p-1.5 text-zinc-400 hover:text-rose-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* CONNECT YOUR AI (MCP + CHATGPT + REST API) */}
        {activeTab === "ai" && (
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl font-bold text-white">
                Connect Your AI (MCP, ChatGPT & REST API)
              </h2>
              <p className="text-sm text-zinc-400">
                Let Claude, Cursor, Antigravity, ChatGPT, or n8n control your
                accounts directly using your personal API keys.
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
                  className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500"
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
                    <div>
                      <p className="text-sm font-semibold text-white">{k.name}</p>
                      <code className="text-xs text-indigo-300">{k.keyValue}</code>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => copyText(k.keyValue, k.id)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-1.5 text-xs text-zinc-200"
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
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-white">
                  1. Claude Desktop / Cursor / Antigravity MCP Config
                </h3>
                <button
                  onClick={() => copyText(mcpSnippet, "mcp-json")}
                  className="rounded-lg bg-indigo-600 px-3 py-1 text-xs font-medium text-white"
                >
                  {copiedId === "mcp-json" ? "Copied!" : "Copy MCP JSON"}
                </button>
              </div>
              <pre className="overflow-x-auto rounded-lg border border-zinc-800 bg-zinc-950 p-4 text-xs text-zinc-300">
                {mcpSnippet}
              </pre>
            </div>

            {/* ChatGPT Custom GPT Actions */}
            <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5 space-y-2.5 text-xs">
              <h3 className="text-sm font-semibold text-white">
                2. ChatGPT Custom GPT Actions (OpenAPI 3.1)
              </h3>
              <p className="text-zinc-400">
                In ChatGPT → Create GPT → Actions → Import from URL:
              </p>
              <div className="flex items-center justify-between rounded-lg bg-zinc-950 border border-zinc-800 px-3 py-2">
                <code className="text-emerald-300">{baseUrl}/api/openapi.json</code>
                <button
                  onClick={() =>
                    copyText(`${baseUrl}/api/openapi.json`, "openapi-url")
                  }
                  className="text-zinc-300 hover:text-white"
                >
                  {copiedId === "openapi-url" ? "Copied" : "Copy"}
                </button>
              </div>
              <p className="text-zinc-400">
                Authentication: <strong>API Key → Bearer</strong> → paste your key above.
              </p>
            </div>

            {/* Blotato Drop-In REST */}
            <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5 space-y-2.5 text-xs">
              <h3 className="text-sm font-semibold text-white">
                3. Blotato-Compatible REST API (n8n / Scripts / Other Projects)
              </h3>
              <pre className="overflow-x-auto rounded-lg border border-zinc-800 bg-zinc-950 p-4 text-zinc-300">
{`curl -X POST "${baseUrl}/v2/posts" \\
  -H "Content-Type: application/json" \\
  -H "blotato-api-key: ${primaryKey}" \\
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
        {activeTab === "billing" && (
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl font-bold text-white">Plans & Billing</h2>
              <p className="text-sm text-zinc-400">
                Current plan:{" "}
                <strong className="text-indigo-300">
                  {user?.plan ? PLANS[user.plan]?.name || user.plan : "Starter Free"}
                </strong>
                {user?.has_all_access && (
                  <span className="ml-2 rounded-full bg-indigo-500/20 border border-indigo-500/40 px-2 py-0.5 text-[10px] font-semibold text-indigo-300">
                    ALL-ACCESS UNLOCKED
                  </span>
                )}
                . Choose a Single-App plan or unlock every FlowCrisp app with All-Access.
              </p>
            </div>

            {/* Active App Entitlements Strip */}
            <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-3">
                Your FlowCrisp App Access
              </p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {(Object.keys(APPS) as Array<keyof typeof APPS>).map((appKey) => {
                  const app = APPS[appKey];
                  const isUnlocked =
                    user?.has_all_access ||
                    (user?.entitled_apps || ["social"]).includes(appKey);
                  return (
                    <div
                      key={app.id}
                      className={`rounded-lg border p-3 flex items-center justify-between ${
                        isUnlocked
                          ? "border-emerald-500/30 bg-emerald-500/5"
                          : "border-zinc-800 bg-zinc-950/60 opacity-75"
                      }`}
                    >
                      <div>
                        <p className="text-xs font-semibold text-white">
                          {app.name}
                        </p>
                        <p className="text-[11px] text-zinc-400">
                          {app.status === "live" ? "Live Now" : "Coming Soon"}
                        </p>
                      </div>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          isUnlocked
                            ? "bg-emerald-500/20 text-emerald-300"
                            : "bg-zinc-800 text-zinc-400"
                        }`}
                      >
                        {isUnlocked ? "UNLOCKED" : "ALL-ACCESS"}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
              {PLAN_ORDER.map((pid) => {
                const p = PLANS[pid];
                const isCurrent = user?.plan === pid;
                return (
                  <div
                    key={pid}
                    className={`rounded-2xl border p-6 flex flex-col justify-between ${
                      p.highlighted
                        ? "border-indigo-500 bg-indigo-500/10"
                        : "border-zinc-800 bg-zinc-900/60"
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                            p.scope === "all_access"
                              ? "bg-indigo-600 text-white"
                              : "bg-zinc-800 text-zinc-300"
                          }`}
                        >
                          {p.badge}
                        </span>
                      </div>
                      <h3 className="text-lg font-bold text-white">{p.name}</h3>
                      <p className="mt-1 text-xs text-zinc-400">{p.tagline}</p>
                      <div className="mt-4 text-2xl font-extrabold text-white">
                        ₹{p.priceInr}
                        <span className="text-xs font-normal text-zinc-400">
                          /mo {p.priceUsd > 0 ? `(or $${p.priceUsd})` : ""}
                        </span>
                      </div>
                      <ul className="mt-5 space-y-2 text-xs text-zinc-300">
                        {p.features.map((f) => (
                          <li key={f} className="flex items-start gap-2">
                            <Check className="h-3.5 w-3.5 text-emerald-400 shrink-0 mt-0.5" />
                            <span>{f}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="mt-6 space-y-2">
                      {isCurrent ? (
                        <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 py-2 text-center text-xs font-semibold text-emerald-300">
                          Current Active Plan
                        </div>
                      ) : pid === "free" ? (
                        <div className="text-center text-xs text-zinc-500 py-2">
                          Included by default
                        </div>
                      ) : (
                        <>
                          <button
                            onClick={() => handleRazorpayUpgrade(pid)}
                            disabled={payingPlan !== null}
                            className="w-full rounded-lg bg-indigo-600 py-2 text-xs font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"
                          >
                            {payingPlan === `rzp_${pid}`
                              ? "Opening Razorpay..."
                              : `Pay ₹${p.priceInr} (UPI / Razorpay)`}
                          </button>
                          <button
                            onClick={() => handleStripeUpgrade(pid)}
                            disabled={payingPlan !== null}
                            className="w-full rounded-lg border border-zinc-700 bg-zinc-800 py-2 text-xs font-semibold text-zinc-100 hover:bg-zinc-700 disabled:opacity-50"
                          >
                            {payingPlan === `stripe_${pid}`
                              ? "Redirecting..."
                              : `Pay $${p.priceUsd} USD (Stripe)`}
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ADMIN PANEL */}
        {activeTab === "admin" && user?.role === "admin" && (
          <div className="space-y-8">
            <div>
              <h2 className="text-2xl font-bold text-white">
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
                  <p className="mt-1 text-2xl font-bold text-white">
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
              <div className="border-b border-zinc-800 px-5 py-3.5 text-sm font-semibold text-white">
                Registered Users
              </div>
              <table className="w-full text-left text-xs">
                <thead className="border-b border-zinc-800 text-zinc-400">
                  <tr>
                    <th className="px-4 py-2.5">User</th>
                    <th className="px-4 py-2.5">Accounts / Posts</th>
                    <th className="px-4 py-2.5">Plan</th>
                    <th className="px-4 py-2.5">Change Plan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/80">
                  {adminUsers.map((u) => (
                    <tr key={u.id}>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-white">{u.name}</p>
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
                          <option value="free">Starter Free</option>
                          <option value="social_pro">Social Pro (Single App)</option>
                          <option value="all_access">FlowCrisp All-Access</option>
                          <option value="agency">Agency Unlimited</option>
                        </select>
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
              <h3 className="text-sm font-semibold text-white">
                Global Platform Credentials (OAuth, Razorpay, Stripe, Cron)
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {(
                  [
                    ["appUrl", "Public App URL", "text", "https://flowcrisp.com"],
                    ["cronSecret", "Cron Secret", "text", "random-secret"],
                    ["metaAppId", "Meta App ID (FB + IG Unified)", "text", ""],
                    ["metaAppSecret", "Meta App Secret (FB + IG Unified)", "password", ""],
                    ["instagramConfigId", "Instagram Unified Login Config ID (config_id)", "text", "From API setup with Unified login"],
                    ["instagramAppId", "Legacy Instagram App ID (Optional)", "text", "Only for older Meta apps"],
                    ["instagramAppSecret", "Legacy Instagram App Secret (Optional)", "password", "Only for older Meta apps"],
                    ["googleClientId", "Google Client ID (YouTube)", "text", ""],
                    ["googleClientSecret", "Google Client Secret (YouTube)", "password", ""],
                    ["razorpayKeyId", "Razorpay Key ID", "text", "rzp_live_..."],
                    ["razorpayKeySecret", "Razorpay Key Secret", "password", ""],
                    ["stripeSecretKey", "Stripe Secret Key", "password", "sk_live_..."],
                    ["stripeWebhookSecret", "Stripe Webhook Secret", "password", "whsec_..."],
                  ] as const
                ).map(([field, label, type, placeholder]) => (
                  <div key={field}>
                    <label className="block text-xs font-medium text-zinc-300 mb-1">
                      {label}
                    </label>
                    <input
                      type={type}
                      value={settings[field]}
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
                <p className="font-medium text-zinc-300">OAuth Callback Redirect URIs:</p>
                <p>• Instagram (Unified Login): <code className="text-pink-300">{settings.appUrl}/api/oauth/instagram/callback</code></p>
                <p>• Facebook Pages: <code className="text-blue-300">{settings.appUrl}/api/oauth/meta/callback</code></p>
                <p>• YouTube: <code className="text-red-300">{settings.appUrl}/api/oauth/youtube/callback</code></p>
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={savingSettings}
                  className="rounded-lg bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"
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
                <h3 className="text-lg font-bold text-white">
                  Connect a Social Account
                </h3>
                <p className="text-xs text-zinc-400 mt-1">
                  Choose the platform you want to connect to FlowCrisp Social.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowConnectModal(false)}
                className="rounded-lg border border-zinc-800 p-1.5 text-zinc-400 hover:text-white hover:bg-zinc-900 transition"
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
                    <div className="font-semibold text-white text-sm">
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
                    <div className="font-semibold text-white text-sm">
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
                    <div className="font-semibold text-white text-sm">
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
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-zinc-800 text-zinc-300 border border-zinc-700">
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
    </div>
  );
}
