"use client";

import React, { useEffect, useState, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import {
  LayoutDashboard,
  Send,
  CalendarClock,
  Users,
  KeyRound,
  Settings,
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
  Terminal,
  Sparkles,
} from "lucide-react";

type TabId =
  | "overview"
  | "compose"
  | "queue"
  | "accounts"
  | "api"
  | "settings";

interface AccountItem {
  id: string;
  platform: "instagram" | "facebook" | "youtube";
  externalId: string;
  parentAccountId: string | null;
  username: string;
  fullname: string;
  avatarUrl: string | null;
  tokenExpiresAt: string | null;
  createdAt: string;
}

interface PostItem {
  id: string;
  accountId: string;
  accountUsername: string;
  accountFullname: string;
  platform: "instagram" | "facebook" | "youtube";
  status: "scheduled" | "publishing" | "published" | "failed";
  text: string;
  mediaUrls: string[];
  target: Record<string, unknown>;
  scheduledTime: string | null;
  publishedAt: string | null;
  publicUrl: string | null;
  errorMessage: string | null;
  retryCount: number;
  createdAt: string;
}

interface ApiKeyItem {
  id: string;
  name: string;
  keyValue: string;
  isActive: boolean;
  lastUsedAt: string | null;
  createdAt: string;
}

interface AppSettings {
  appUrl: string;
  cronSecret: string;
  metaAppId: string;
  metaAppSecret: string;
  googleClientId: string;
  googleClientSecret: string;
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
  const searchParams = useSearchParams();
  const [activeTab, setActiveTab] = useState<TabId>("overview");
  const [accounts, setAccounts] = useState<AccountItem[]>([]);
  const [posts, setPosts] = useState<PostItem[]>([]);
  const [apiKeys, setApiKeys] = useState<ApiKeyItem[]>([]);
  const [settings, setSettings] = useState<AppSettings>({
    appUrl: "http://localhost:3000",
    cronSecret: "",
    metaAppId: "",
    metaAppSecret: "",
    googleClientId: "",
    googleClientSecret: "",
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

  // Queue filter
  const [queueFilter, setQueueFilter] = useState<string>("all");

  // Manual account connect modal
  const [showManualForm, setShowManualForm] = useState(false);
  const [manualAccount, setManualAccount] = useState({
    platform: "instagram",
    externalId: "",
    username: "",
    fullname: "",
    accessToken: "",
    refreshToken: "",
  });

  // New API Key
  const [newKeyName, setNewKeyName] = useState("");
  const [runningCron, setRunningCron] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);

  const showToast = useCallback((type: "success" | "error", text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 5000);
  }, []);

  const copyText = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [accRes, postRes, keyRes, setRes] = await Promise.all([
        fetch("/api/dashboard/accounts"),
        fetch("/api/dashboard/posts"),
        fetch("/api/dashboard/keys"),
        fetch("/api/dashboard/settings"),
      ]);
      const [accData, postData, keyData, setData] = await Promise.all([
        accRes.json(),
        postRes.json(),
        keyRes.json(),
        setRes.json(),
      ]);
      setAccounts(accData.items || []);
      setPosts(postData.items || []);
      setApiKeys(keyData.items || []);
      if (setData.settings) setSettings(setData.settings);
    } catch {
      showToast("error", "Failed to load dashboard data.");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  useEffect(() => {
    const tab = searchParams.get("tab") as TabId | null;
    if (
      tab &&
      ["overview", "compose", "queue", "accounts", "api", "settings"].includes(
        tab
      )
    ) {
      setActiveTab(tab);
    }
    const err = searchParams.get("error");
    if (err) showToast("error", err);
    const connected = searchParams.get("connected");
    if (connected) {
      showToast("success", `Successfully connected ${connected} account(s)!`);
    }
  }, [searchParams, showToast]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingFile(true);
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/media/upload", {
        method: "POST",
        body: form,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Upload failed");
      setMediaUrls((prev) => [...prev, data.url]);
      showToast("success", `Uploaded ${file.name}`);
    } catch (err) {
      showToast(
        "error",
        err instanceof Error ? err.message : "Failed to upload file"
      );
    } finally {
      setUploadingFile(false);
      e.target.value = "";
    }
  };

  const addMediaUrl = () => {
    const trimmed = mediaUrlInput.trim();
    if (!trimmed) return;
    setMediaUrls((prev) => [...prev, trimmed]);
    setMediaUrlInput("");
  };

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedAccounts.length === 0) {
      showToast("error", "Please select at least one social account.");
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
        showToast(
          "error",
          `Some posts failed: ${failed[0].errorMessage || "Check queue"}`
        );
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
      setActiveTab("queue");
    } catch (err) {
      showToast(
        "error",
        err instanceof Error ? err.message : "Error submitting post"
      );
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
      showToast(
        "error",
        err instanceof Error ? err.message : "Failed to run scheduler"
      );
    } finally {
      setRunningCron(false);
    }
  };

  const handleRetryPost = async (id: string) => {
    try {
      const res = await fetch("/api/dashboard/posts", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, action: "retry" }),
      });
      const data = await res.json();
      if (data.outcome?.status === "published") {
        showToast("success", "Post published successfully!");
      } else {
        showToast(
          "error",
          data.outcome?.errorMessage || "Post failed again — check error details."
        );
      }
      await loadAll();
    } catch {
      showToast("error", "Retry request failed.");
    }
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
      body: JSON.stringify({ name: newKeyName || "New Project Key" }),
    });
    if (res.ok) {
      setNewKeyName("");
      showToast("success", "New API key generated!");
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

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const res = await fetch("/api/dashboard/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      if (!res.ok) throw new Error("Failed to save settings");
      showToast("success", "Settings saved!");
      await loadAll();
    } catch {
      showToast("error", "Could not save settings.");
    } finally {
      setSavingSettings(false);
    }
  };

  const scheduledCount = posts.filter((p) => p.status === "scheduled").length;
  const publishedCount = posts.filter((p) => p.status === "published").length;
  const failedCount = posts.filter((p) => p.status === "failed").length;
  const primaryKey = apiKeys[0]?.keyValue || "YOUR_API_KEY";
  const baseUrl = settings.appUrl || "https://your-domain.com";

  const filteredPosts =
    queueFilter === "all"
      ? posts
      : posts.filter((p) => p.status === queueFilter);

  const navItems: Array<{ id: TabId; label: string; icon: React.ReactNode }> = [
    {
      id: "overview",
      label: "Overview",
      icon: <LayoutDashboard className="h-4 w-4" />,
    },
    {
      id: "compose",
      label: "Compose & Schedule",
      icon: <Send className="h-4 w-4" />,
    },
    {
      id: "queue",
      label: "Posts Queue",
      icon: <CalendarClock className="h-4 w-4" />,
    },
    {
      id: "accounts",
      label: "Social Accounts",
      icon: <Users className="h-4 w-4" />,
    },
    {
      id: "api",
      label: "API Keys & Docs",
      icon: <KeyRound className="h-4 w-4" />,
    },
    {
      id: "settings",
      label: "Settings",
      icon: <Settings className="h-4 w-4" />,
    },
  ];

  return (
    <div className="flex min-h-screen flex-col md:flex-row bg-zinc-950 text-zinc-100">
      {/* Sidebar */}
      <aside className="w-full md:w-64 shrink-0 border-b md:border-b-0 md:border-r border-zinc-800/80 bg-zinc-900/50 p-4 flex flex-col justify-between">
        <div>
          <div className="flex items-center gap-2.5 px-2 py-2 mb-6">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-lg shadow-indigo-500/20">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-bold tracking-tight text-white">
                PostFlow Hub
              </h1>
              <p className="text-[11px] text-zinc-400">
                Self-Hosted Blotato API
              </p>
            </div>
          </div>

          <nav className="space-y-1">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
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

        <div className="mt-6 rounded-xl border border-zinc-800 bg-zinc-900/80 p-3 text-xs text-zinc-400">
          <div className="flex items-center justify-between mb-1.5">
            <span className="font-medium text-zinc-300">Drop-In API</span>
            <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] text-emerald-300">
              /v2 Ready
            </span>
          </div>
          <p className="leading-relaxed">
            Use <code className="text-indigo-300">{baseUrl}/v2</code> in all
            your projects instead of Blotato.
          </p>
        </div>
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

        {/* OVERVIEW TAB */}
        {activeTab === "overview" && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-bold text-white">Overview</h2>
                <p className="text-sm text-zinc-400">
                  Central auto-posting & scheduling engine for Instagram,
                  Facebook, and YouTube.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={handleRunScheduler}
                  disabled={runningCron}
                  className="inline-flex items-center gap-2 rounded-lg border border-zinc-700 bg-zinc-800 px-3.5 py-2 text-sm font-medium text-zinc-100 hover:bg-zinc-700 disabled:opacity-50"
                >
                  <RefreshCw
                    className={`h-4 w-4 ${runningCron ? "animate-spin" : ""}`}
                  />
                  Run Scheduler Now
                </button>
                <button
                  onClick={() => setActiveTab("compose")}
                  className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500"
                >
                  <Plus className="h-4 w-4" />
                  New Post
                </button>
              </div>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                {
                  label: "Connected Accounts",
                  value: accounts.length,
                  accent: "text-indigo-400",
                },
                {
                  label: "Scheduled Queue",
                  value: scheduledCount,
                  accent: "text-amber-400",
                },
                {
                  label: "Published Posts",
                  value: publishedCount,
                  accent: "text-emerald-400",
                },
                {
                  label: "Failed Posts",
                  value: failedCount,
                  accent: "text-rose-400",
                },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5"
                >
                  <p className="text-xs font-medium text-zinc-400">
                    {stat.label}
                  </p>
                  <p className={`mt-2 text-3xl font-bold ${stat.accent}`}>
                    {loading ? "—" : stat.value}
                  </p>
                </div>
              ))}
            </div>

            {/* Quick Drop-In API Banner */}
            <div className="rounded-xl border border-indigo-500/30 bg-indigo-500/5 p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold text-indigo-300 flex items-center gap-2">
                    <Terminal className="h-4 w-4" />
                    Replace Blotato in ALL your projects in 10 seconds
                  </h3>
                  <p className="mt-1 text-xs text-zinc-400">
                    Swap{" "}
                    <code className="text-zinc-300">
                      https://backend.blotato.com/v2
                    </code>{" "}
                    with{" "}
                    <code className="text-indigo-300">{baseUrl}/v2</code> and
                    pass your API key in the{" "}
                    <code className="text-indigo-300">blotato-api-key</code>{" "}
                    header.
                  </p>
                </div>
                <button
                  onClick={() => setActiveTab("api")}
                  className="rounded-lg border border-indigo-500/40 bg-indigo-500/15 px-3 py-1.5 text-xs font-medium text-indigo-200 hover:bg-indigo-500/25"
                >
                  View API Keys & Snippets
                </button>
              </div>
            </div>

            {/* Recent Posts */}
            <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 overflow-hidden">
              <div className="border-b border-zinc-800 px-5 py-3.5 flex items-center justify-between">
                <h3 className="text-sm font-semibold text-white">
                  Recent Activity
                </h3>
                <button
                  onClick={() => setActiveTab("queue")}
                  className="text-xs text-indigo-400 hover:text-indigo-300"
                >
                  View all →
                </button>
              </div>
              {posts.length === 0 ? (
                <div className="p-8 text-center text-sm text-zinc-400">
                  No posts yet. Connect a social account and compose your first
                  post, or call <code className="text-indigo-300">POST /v2/posts</code>{" "}
                  from any of your projects!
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

        {/* COMPOSE & SCHEDULE TAB */}
        {activeTab === "compose" && (
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl font-bold text-white">
                Compose & Schedule
              </h2>
              <p className="text-sm text-zinc-400">
                Publish immediately or schedule across Instagram, Facebook, and
                YouTube at once.
              </p>
            </div>

            <form
              onSubmit={handleCreatePost}
              className="space-y-5 rounded-xl border border-zinc-800 bg-zinc-900/60 p-6"
            >
              {/* Target Accounts */}
              <div>
                <label className="block text-sm font-medium text-zinc-200 mb-2">
                  Select Target Accounts
                </label>
                {accounts.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-zinc-700 p-4 text-sm text-zinc-400">
                    No social accounts connected yet.{" "}
                    <button
                      type="button"
                      onClick={() => setActiveTab("accounts")}
                      className="text-indigo-400 underline"
                    >
                      Connect Instagram, Facebook, or YouTube →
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
                              @{acc.username}
                            </p>
                          </div>
                          <PlatformBadge platform={acc.platform} />
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Caption / Description */}
              <div>
                <label className="block text-sm font-medium text-zinc-200 mb-1.5">
                  Caption / Description
                </label>
                <textarea
                  rows={4}
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  placeholder="Write your caption, description, and hashtags..."
                  className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              {/* Media Upload / URLs */}
              <div>
                <label className="block text-sm font-medium text-zinc-200 mb-1.5">
                  Media (Images / Videos / Reels / Shorts)
                </label>
                <div className="flex flex-wrap gap-2">
                  <input
                    type="url"
                    value={mediaUrlInput}
                    onChange={(e) => setMediaUrlInput(e.target.value)}
                    placeholder="Paste public image/video URL (https://...)"
                    className="flex-1 min-w-[220px] rounded-lg border border-zinc-800 bg-zinc-950 px-3.5 py-2 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-indigo-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={addMediaUrl}
                    className="rounded-lg border border-zinc-700 bg-zinc-800 px-3.5 py-2 text-sm font-medium text-zinc-200 hover:bg-zinc-700"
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
                            setMediaUrls((prev) =>
                              prev.filter((_, i) => i !== idx)
                            )
                          }
                          className="text-rose-400 hover:text-rose-300"
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Platform-specific Options */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-zinc-800">
                <div>
                  <label className="block text-xs font-medium text-zinc-400 mb-1">
                    YouTube Video Title (optional)
                  </label>
                  <input
                    type="text"
                    value={ytTitle}
                    onChange={(e) => setYtTitle(e.target.value)}
                    placeholder="Defaults to first line of caption"
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-400 mb-1">
                    YouTube Privacy
                  </label>
                  <select
                    value={ytPrivacy}
                    onChange={(e) =>
                      setYtPrivacy(
                        e.target.value as "public" | "unlisted" | "private"
                      )
                    }
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-indigo-500 focus:outline-none"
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
                      setIgMediaType(
                        e.target.value as "post" | "reel" | "story"
                      )
                    }
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-indigo-500 focus:outline-none"
                  >
                    <option value="reel">Reel / Video</option>
                    <option value="post">Feed Post / Carousel</option>
                    <option value="story">Story</option>
                  </select>
                </div>
              </div>

              {/* Schedule Timing */}
              <div className="flex flex-wrap items-center gap-4 pt-2 border-t border-zinc-800">
                <div className="flex rounded-lg border border-zinc-800 bg-zinc-950 p-1">
                  <button
                    type="button"
                    onClick={() => setScheduleMode("later")}
                    className={`rounded-md px-3 py-1.5 text-xs font-medium ${
                      scheduleMode === "later"
                        ? "bg-indigo-600 text-white"
                        : "text-zinc-400 hover:text-zinc-200"
                    }`}
                  >
                    Schedule for Later
                  </button>
                  <button
                    type="button"
                    onClick={() => setScheduleMode("now")}
                    className={`rounded-md px-3 py-1.5 text-xs font-medium ${
                      scheduleMode === "now"
                        ? "bg-indigo-600 text-white"
                        : "text-zinc-400 hover:text-zinc-200"
                    }`}
                  >
                    Publish Immediately
                  </button>
                </div>

                {scheduleMode === "later" && (
                  <input
                    type="datetime-local"
                    value={scheduledAt}
                    onChange={(e) => setScheduledAt(e.target.value)}
                    required
                    className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-indigo-500 focus:outline-none"
                  />
                )}

                <button
                  type="submit"
                  disabled={submittingPost}
                  className="ml-auto inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"
                >
                  <Send className="h-4 w-4" />
                  {submittingPost
                    ? "Processing..."
                    : scheduleMode === "later"
                    ? "Schedule Post"
                    : "Publish Now"}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* POSTS QUEUE TAB */}
        {activeTab === "queue" && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-2xl font-bold text-white">Posts Queue</h2>
                <p className="text-sm text-zinc-400">
                  Track scheduled, published, and failed posts across all
                  projects.
                </p>
              </div>
              <div className="flex items-center gap-2">
                {["all", "scheduled", "published", "failed"].map((st) => (
                  <button
                    key={st}
                    onClick={() => setQueueFilter(st)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium capitalize transition ${
                      queueFilter === st
                        ? "bg-indigo-600 text-white"
                        : "border border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-zinc-200"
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
                  No posts matching this filter.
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
                            className="inline-flex items-center gap-1 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-xs text-emerald-300 hover:bg-emerald-500/20"
                          >
                            View Live <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                        {(post.status === "scheduled" ||
                          post.status === "failed") && (
                          <button
                            onClick={() => handleRetryPost(post.id)}
                            className="inline-flex items-center gap-1 rounded-md border border-indigo-500/30 bg-indigo-500/10 px-2.5 py-1 text-xs text-indigo-300 hover:bg-indigo-500/20"
                          >
                            <Play className="h-3 w-3" />
                            {post.status === "failed" ? "Retry" : "Publish Now"}
                          </button>
                        )}
                        <button
                          onClick={() => handleDeletePost(post.id)}
                          className="rounded-md border border-zinc-800 p-1.5 text-zinc-400 hover:border-rose-500/40 hover:text-rose-400"
                          title="Delete post"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <p className="text-sm text-zinc-300 whitespace-pre-wrap">
                      {post.text || "(No text caption)"}
                    </p>

                    {post.mediaUrls.length > 0 && (
                      <div className="flex flex-wrap gap-2 text-xs text-zinc-400">
                        {post.mediaUrls.map((m, i) => (
                          <a
                            key={i}
                            href={m}
                            target="_blank"
                            rel="noreferrer"
                            className="truncate max-w-xs rounded bg-zinc-950 border border-zinc-800 px-2 py-1 hover:text-indigo-300"
                          >
                            Media #{i + 1}: {m}
                          </a>
                        ))}
                      </div>
                    )}

                    {post.errorMessage && (
                      <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
                        <strong>Error:</strong> {post.errorMessage}
                      </div>
                    )}

                    <div className="flex flex-wrap gap-4 text-[11px] text-zinc-500">
                      <span>ID: {post.id}</span>
                      {post.scheduledTime && (
                        <span>
                          Scheduled:{" "}
                          {new Date(post.scheduledTime).toLocaleString()}
                        </span>
                      )}
                      {post.publishedAt && (
                        <span>
                          Published:{" "}
                          {new Date(post.publishedAt).toLocaleString()}
                        </span>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* SOCIAL ACCOUNTS TAB */}
        {activeTab === "accounts" && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-2xl font-bold text-white">
                  Social Accounts
                </h2>
                <p className="text-sm text-zinc-400">
                  Connect your Instagram Business/Creator, Facebook Pages, and
                  YouTube channels.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <a
                  href="/api/oauth/meta/start"
                  className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-pink-600 to-blue-600 px-4 py-2 text-sm font-medium text-white hover:opacity-90"
                >
                  Connect Instagram & Facebook
                </a>
                <a
                  href="/api/oauth/youtube/start"
                  className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-500"
                >
                  Connect YouTube
                </a>
                <button
                  onClick={() => setShowManualForm((v) => !v)}
                  className="rounded-lg border border-zinc-700 bg-zinc-800 px-3.5 py-2 text-sm font-medium text-zinc-200 hover:bg-zinc-700"
                >
                  + Manual Token
                </button>
              </div>
            </div>

            {showManualForm && (
              <form
                onSubmit={handleManualAccountSubmit}
                className="rounded-xl border border-zinc-800 bg-zinc-900/80 p-5 space-y-4"
              >
                <h3 className="text-sm font-semibold text-white">
                  Manually Add Account Token
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <select
                    value={manualAccount.platform}
                    onChange={(e) =>
                      setManualAccount({
                        ...manualAccount,
                        platform: e.target.value,
                      })
                    }
                    className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm"
                  >
                    <option value="instagram">Instagram Business/Creator</option>
                    <option value="facebook">Facebook Page</option>
                    <option value="youtube">YouTube Channel</option>
                  </select>
                  <input
                    type="text"
                    required
                    placeholder="External ID (IG User ID / FB Page ID / YT Channel ID)"
                    value={manualAccount.externalId}
                    onChange={(e) =>
                      setManualAccount({
                        ...manualAccount,
                        externalId: e.target.value,
                      })
                    }
                    className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm"
                  />
                  <input
                    type="text"
                    placeholder="Username (e.g. mybrand)"
                    value={manualAccount.username}
                    onChange={(e) =>
                      setManualAccount({
                        ...manualAccount,
                        username: e.target.value,
                      })
                    }
                    className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm"
                  />
                  <input
                    type="text"
                    placeholder="Display Name"
                    value={manualAccount.fullname}
                    onChange={(e) =>
                      setManualAccount({
                        ...manualAccount,
                        fullname: e.target.value,
                      })
                    }
                    className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm"
                  />
                  <input
                    type="password"
                    required
                    placeholder="Access Token"
                    value={manualAccount.accessToken}
                    onChange={(e) =>
                      setManualAccount({
                        ...manualAccount,
                        accessToken: e.target.value,
                      })
                    }
                    className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm md:col-span-2"
                  />
                  <input
                    type="password"
                    placeholder="Refresh Token (optional, for YouTube)"
                    value={manualAccount.refreshToken}
                    onChange={(e) =>
                      setManualAccount({
                        ...manualAccount,
                        refreshToken: e.target.value,
                      })
                    }
                    className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm md:col-span-2"
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowManualForm(false)}
                    className="rounded-lg border border-zinc-700 px-3 py-1.5 text-xs text-zinc-300"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="rounded-lg bg-indigo-600 px-4 py-1.5 text-xs font-medium text-white hover:bg-indigo-500"
                  >
                    Save Account
                  </button>
                </div>
              </form>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {accounts.length === 0 ? (
                <div className="md:col-span-2 rounded-xl border border-zinc-800 bg-zinc-900/60 p-10 text-center text-sm text-zinc-400">
                  No accounts connected yet. First add your Meta / Google app
                  credentials in <strong>Settings</strong>, then click Connect
                  above.
                </div>
              ) : (
                accounts.map((acc) => (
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
                      <p className="text-xs text-zinc-400">@{acc.username}</p>
                      <div className="flex items-center gap-2 pt-1">
                        <code className="rounded bg-zinc-950 border border-zinc-800 px-2 py-0.5 text-[11px] text-indigo-300">
                          accountId: {acc.id}
                        </code>
                        <button
                          onClick={() => copyText(acc.id, acc.id)}
                          className="text-zinc-400 hover:text-white"
                          title="Copy accountId for API calls"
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
                      className="rounded-md border border-zinc-800 p-1.5 text-zinc-400 hover:border-rose-500/40 hover:text-rose-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* API KEYS & MIGRATION TAB */}
        {activeTab === "api" && (
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl font-bold text-white">
                API Keys & Blotato Drop-In Guide
              </h2>
              <p className="text-sm text-zinc-400">
                Use these keys in all your other projects, scripts, or n8n
                workflows instead of Blotato.
              </p>
            </div>

            {/* Create Key */}
            <form
              onSubmit={handleCreateKey}
              className="flex flex-wrap gap-2 rounded-xl border border-zinc-800 bg-zinc-900/60 p-4"
            >
              <input
                type="text"
                value={newKeyName}
                onChange={(e) => setNewKeyName(e.target.value)}
                placeholder="Project name (e.g. YouTube Automation, n8n, Client App)"
                className="flex-1 min-w-[220px] rounded-lg border border-zinc-800 bg-zinc-950 px-3.5 py-2 text-sm text-zinc-100 focus:border-indigo-500 focus:outline-none"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500"
              >
                <Plus className="h-4 w-4" /> Generate Key
              </button>
            </form>

            {/* Key List */}
            <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 divide-y divide-zinc-800">
              {apiKeys.map((k) => (
                <div
                  key={k.id}
                  className="flex flex-wrap items-center justify-between gap-3 p-4"
                >
                  <div>
                    <p className="text-sm font-semibold text-white">{k.name}</p>
                    <code className="text-xs text-indigo-300">{k.keyValue}</code>
                    <p className="text-[11px] text-zinc-500 mt-0.5">
                      Last used:{" "}
                      {k.lastUsedAt
                        ? new Date(k.lastUsedAt).toLocaleString()
                        : "Never"}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => copyText(k.keyValue, k.id)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-1.5 text-xs text-zinc-200 hover:bg-zinc-700"
                    >
                      {copiedId === k.id ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-400" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          Copy Key
                        </>
                      )}
                    </button>
                    <button
                      onClick={() => handleDeleteKey(k.id)}
                      className="rounded-lg border border-zinc-800 p-1.5 text-zinc-400 hover:border-rose-500/40 hover:text-rose-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Code Example */}
            <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-white">
                  Drop-In Blotato-Compatible REST API Example
                </h3>
                <span className="text-xs text-emerald-400">
                  Same payload & header as Blotato v2
                </span>
              </div>
              <pre className="overflow-x-auto rounded-lg border border-zinc-800 bg-zinc-950 p-4 text-xs text-zinc-300 leading-relaxed">
{`# 1. List your connected accounts (get accountId)
curl -X GET "${baseUrl}/v2/users/me/accounts" \\
  -H "blotato-api-key: ${primaryKey}"

# 2. Publish or Schedule a Post (Instagram / Facebook / YouTube)
curl -X POST "${baseUrl}/v2/posts" \\
  -H "Content-Type: application/json" \\
  -H "blotato-api-key: ${primaryKey}" \\
  -d '{
    "post": {
      "accountId": "${accounts[0]?.id || "YOUR_ACCOUNT_ID"}",
      "content": {
        "text": "Posted automatically from my own PostFlow Hub!",
        "mediaUrls": ["https://example.com/reel.mp4"],
        "platform": "${accounts[0]?.platform || "instagram"}"
      },
      "target": {
        "targetType": "${accounts[0]?.platform || "instagram"}",
        "title": "My YouTube Short Title",
        "privacyStatus": "public",
        "mediaType": "reel"
      }
    },
    "scheduledTime": "2026-12-15T14:00:00Z"
  }'

# 3. Check Post Status
curl -X GET "${baseUrl}/v2/posts/POST_SUBMISSION_ID" \\
  -H "blotato-api-key: ${primaryKey}"`}
              </pre>
            </div>
          </div>
        )}

        {/* SETTINGS TAB */}
        {activeTab === "settings" && (
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl font-bold text-white">Settings</h2>
              <p className="text-sm text-zinc-400">
                Configure your domain, Meta Developer App, Google Cloud OAuth,
                and Cron secret.
              </p>
            </div>

            <form
              onSubmit={handleSaveSettings}
              className="space-y-5 rounded-xl border border-zinc-800 bg-zinc-900/60 p-6"
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-zinc-300 mb-1">
                    Public App URL (no trailing slash)
                  </label>
                  <input
                    type="url"
                    value={settings.appUrl}
                    onChange={(e) =>
                      setSettings({ ...settings, appUrl: e.target.value })
                    }
                    placeholder="https://post.yourdomain.com"
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-300 mb-1">
                    Cron Secret (protects /api/cron/publish)
                  </label>
                  <input
                    type="text"
                    value={settings.cronSecret}
                    onChange={(e) =>
                      setSettings({ ...settings, cronSecret: e.target.value })
                    }
                    placeholder="random-secret-string"
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-300 mb-1">
                    Meta App ID (Instagram + Facebook)
                  </label>
                  <input
                    type="text"
                    value={settings.metaAppId}
                    onChange={(e) =>
                      setSettings({ ...settings, metaAppId: e.target.value })
                    }
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-300 mb-1">
                    Meta App Secret
                  </label>
                  <input
                    type="password"
                    value={settings.metaAppSecret}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        metaAppSecret: e.target.value,
                      })
                    }
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-zinc-300 mb-1">
                    Google Client ID (YouTube Data API v3)
                  </label>
                  <input
                    type="text"
                    value={settings.googleClientId}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        googleClientId: e.target.value,
                      })
                    }
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-300 mb-1">
                    Google Client Secret
                  </label>
                  <input
                    type="password"
                    value={settings.googleClientSecret}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        googleClientSecret: e.target.value,
                      })
                    }
                    className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-zinc-100 focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={savingSettings}
                  className="rounded-lg bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"
                >
                  {savingSettings ? "Saving..." : "Save Settings"}
                </button>
              </div>
            </form>

            {/* OAuth Redirect URIs & cPanel Cron helper */}
            <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-5 space-y-4 text-xs">
              <h3 className="text-sm font-semibold text-white">
                OAuth Redirect URIs & cPanel Cron Command
              </h3>
              <div className="space-y-2">
                <p className="text-zinc-400">
                  Add these exact Redirect URIs in Meta Developers & Google
                  Cloud Console:
                </p>
                <div className="flex items-center justify-between rounded-lg bg-zinc-950 border border-zinc-800 px-3 py-2">
                  <code className="text-pink-300">
                    {baseUrl}/api/oauth/meta/callback
                  </code>
                  <button
                    onClick={() =>
                      copyText(`${baseUrl}/api/oauth/meta/callback`, "meta-uri")
                    }
                    className="text-zinc-400 hover:text-white"
                  >
                    {copiedId === "meta-uri" ? "Copied" : "Copy"}
                  </button>
                </div>
                <div className="flex items-center justify-between rounded-lg bg-zinc-950 border border-zinc-800 px-3 py-2">
                  <code className="text-red-300">
                    {baseUrl}/api/oauth/youtube/callback
                  </code>
                  <button
                    onClick={() =>
                      copyText(
                        `${baseUrl}/api/oauth/youtube/callback`,
                        "yt-uri"
                      )
                    }
                    className="text-zinc-400 hover:text-white"
                  >
                    {copiedId === "yt-uri" ? "Copied" : "Copy"}
                  </button>
                </div>
              </div>

              <div className="space-y-2 pt-2 border-t border-zinc-800">
                <p className="text-zinc-400">
                  cPanel / BonzerIndia Cron Job (run every 1 minute —{" "}
                  <code>* * * * *</code>):
                </p>
                <div className="flex items-center justify-between rounded-lg bg-zinc-950 border border-zinc-800 px-3 py-2">
                  <code className="text-emerald-300 truncate pr-3">
                    {`curl -s "${baseUrl}/api/cron/publish?secret=${
                      settings.cronSecret || "YOUR_CRON_SECRET"
                    }" > /dev/null 2>&1`}
                  </code>
                  <button
                    onClick={() =>
                      copyText(
                        `curl -s "${baseUrl}/api/cron/publish?secret=${
                          settings.cronSecret || "YOUR_CRON_SECRET"
                        }" > /dev/null 2>&1`,
                        "cron-cmd"
                      )
                    }
                    className="text-zinc-400 hover:text-white shrink-0"
                  >
                    {copiedId === "cron-cmd" ? "Copied" : "Copy"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
