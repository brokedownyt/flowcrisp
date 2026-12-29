"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Check,
  CheckSquare,
  Copy,
  ExternalLink,
  Eye,
  Heart,
  Loader2,
  MessageSquare,
  RefreshCw,
  Reply,
  Search,
  Send,
  Square,
  ThumbsUp,
  Video,
} from "lucide-react";

interface AccountOption {
  id: string;
  platform: string;
  external_id?: string;
  username: string;
  fullname: string;
  avatar_url?: string | null;
}

interface PostSummary {
  id: string;
  platform: "youtube" | "instagram" | "facebook";
  title: string;
  caption: string;
  url: string;
  thumbnailUrl: string | null;
  mediaType: string;
  publishedAt: string;
  likeCount: number;
  commentCount: number;
  viewCount: number | null;
}

interface CommentReply {
  id: string;
  authorName: string;
  authorHandle: string | null;
  authorAvatarUrl: string | null;
  text: string;
  likeCount: number;
  publishedAt: string;
}

interface CommentItem {
  id: string;
  platform: "youtube" | "instagram" | "facebook";
  postId: string;
  authorName: string;
  authorHandle: string | null;
  authorAvatarUrl: string | null;
  text: string;
  likeCount: number;
  replyCount: number;
  publishedAt: string;
  replies: CommentReply[];
}

function platformBadge(platform: string) {
  if (platform === "youtube") {
    return "bg-red-500/15 text-red-300 border-red-500/30";
  }
  if (platform === "instagram") {
    return "bg-pink-500/15 text-pink-300 border-pink-500/30";
  }
  return "bg-blue-500/15 text-blue-300 border-blue-500/30";
}

function formatDate(iso: string) {
  try {
    return new Date(iso).toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  } catch {
    return iso;
  }
}

export default function CommentsReader({
  accounts,
  onOpenConnect,
}: {
  accounts: AccountOption[];
  onOpenConnect: () => void;
}) {
  const supportedAccounts = useMemo(
    () =>
      accounts.filter((a) =>
        ["youtube", "instagram", "facebook"].includes(a.platform)
      ),
    [accounts]
  );

  const [selectedAccountId, setSelectedAccountId] = useState<string>("");
  const [posts, setPosts] = useState<PostSummary[]>([]);
  const [loadingPosts, setLoadingPosts] = useState(false);
  const [postsError, setPostsError] = useState("");

  const [selectedPostId, setSelectedPostId] = useState<string>("");
  const [youtubeUrl, setYoutubeUrl] = useState<string>("");
  const [activeSourceLabel, setActiveSourceLabel] = useState<string>("");

  const [comments, setComments] = useState<CommentItem[]>([]);
  const [loadingComments, setLoadingComments] = useState(false);
  const [commentsError, setCommentsError] = useState("");

  const [sort, setSort] = useState<"top" | "newest">("top");
  const [searchQuery, setSearchQuery] = useState("");
  const [minLikes, setMinLikes] = useState<number>(0);

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copiedBulk, setCopiedBulk] = useState<string | null>(null);

  const [replyOpenId, setReplyOpenId] = useState<string | null>(null);
  const [replyDraft, setReplyDraft] = useState<string>("");
  const [replySending, setReplySending] = useState(false);
  const [replyError, setReplyError] = useState<string>("");

  async function handleSendReply(comment: CommentItem) {
    const clean = replyDraft.trim();
    if (!clean || !selectedAccountId) return;
    setReplySending(true);
    setReplyError("");
    try {
      const res = await fetch("/api/dashboard/comments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          accountId: selectedAccountId,
          commentId: comment.id,
          text: clean,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to send reply");
      setComments((prev) =>
        prev.map((item) =>
          item.id === comment.id
            ? {
                ...item,
                replyCount: item.replyCount + 1,
                replies: [
                  ...(item.replies || []),
                  {
                    id: data.reply?.id || `local-${Date.now()}`,
                    authorName:
                      selectedAccount?.fullname ||
                      selectedAccount?.username ||
                      "You",
                    authorHandle: selectedAccount?.username
                      ? `@${selectedAccount.username}`
                      : null,
                    authorAvatarUrl: null,
                    text: clean,
                    likeCount: 0,
                    publishedAt: new Date().toISOString(),
                  },
                ],
              }
            : item
        )
      );
      setReplyDraft("");
      setReplyOpenId(null);
    } catch (err) {
      setReplyError(err instanceof Error ? err.message : "Failed to send reply");
    } finally {
      setReplySending(false);
    }
  }

  useEffect(() => {
    if (!selectedAccountId && supportedAccounts.length > 0) {
      setSelectedAccountId(supportedAccounts[0].id);
    }
  }, [supportedAccounts, selectedAccountId]);

  const selectedAccount = useMemo(
    () => supportedAccounts.find((a) => a.id === selectedAccountId) || null,
    [supportedAccounts, selectedAccountId]
  );

  async function loadPosts(accountId: string) {
    if (!accountId) return;
    setLoadingPosts(true);
    setPostsError("");
    setPosts([]);
    setSelectedPostId("");
    try {
      const res = await fetch(
        `/api/dashboard/comments?action=posts&accountId=${encodeURIComponent(
          accountId
        )}&limit=15`
      );
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to load posts");
      }
      setPosts(data.posts || []);
    } catch (err) {
      setPostsError(
        err instanceof Error ? err.message : "Failed to load posts"
      );
    } finally {
      setLoadingPosts(false);
    }
  }

  useEffect(() => {
    if (selectedAccountId) {
      loadPosts(selectedAccountId);
    }
  }, [selectedAccountId]);

  async function loadCommentsForPost(
    post: PostSummary,
    overrideSort?: "top" | "newest"
  ) {
    if (!selectedAccountId) return;
    setSelectedPostId(post.id);
    setActiveSourceLabel(
      `${post.platform.toUpperCase()} • ${post.title.slice(0, 60)}`
    );
    setLoadingComments(true);
    setCommentsError("");
    setSelectedIds(new Set());

    const activeSort = overrideSort || sort;
    try {
      const res = await fetch(
        `/api/dashboard/comments?action=comments&accountId=${encodeURIComponent(
          selectedAccountId
        )}&postId=${encodeURIComponent(post.id)}&sort=${activeSort}&limit=100`
      );
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to load comments");
      }
      setComments(data.comments || []);
    } catch (err) {
      setComments([]);
      setCommentsError(
        err instanceof Error ? err.message : "Failed to load comments"
      );
    } finally {
      setLoadingComments(false);
    }
  }

  async function loadDirectYouTubeComments(overrideSort?: "top" | "newest") {
    const clean = youtubeUrl.trim();
    if (!clean) return;
    setSelectedPostId("");
    setActiveSourceLabel(`YOUTUBE URL • ${clean}`);
    setLoadingComments(true);
    setCommentsError("");
    setSelectedIds(new Set());

    const activeSort = overrideSort || sort;
    try {
      const res = await fetch(
        `/api/dashboard/comments?action=comments&youtubeUrl=${encodeURIComponent(
          clean
        )}&sort=${activeSort}&limit=100`
      );
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to load YouTube comments");
      }
      setComments(data.comments || []);
    } catch (err) {
      setComments([]);
      setCommentsError(
        err instanceof Error ? err.message : "Failed to load YouTube comments"
      );
    } finally {
      setLoadingComments(false);
    }
  }

  const filteredComments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    let list = comments.filter((c) => {
      if (minLikes > 0 && c.likeCount < minLikes) return false;
      if (!q) return true;
      return (
        c.text.toLowerCase().includes(q) ||
        c.authorName.toLowerCase().includes(q) ||
        (c.authorHandle || "").toLowerCase().includes(q)
      );
    });
    if (sort === "top") {
      list = [...list].sort((a, b) => b.likeCount - a.likeCount);
    } else {
      list = [...list].sort(
        (a, b) =>
          new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
      );
    }
    return list;
  }, [comments, searchQuery, minLikes, sort]);

  function toggleSelect(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function copySingleComment(c: CommentItem) {
    const text = `${c.authorHandle || c.authorName}: "${c.text}"`;
    await navigator.clipboard.writeText(text);
    setCopiedId(c.id);
    setTimeout(() => setCopiedId(null), 1500);
  }

  async function copySelectedAs(format: "json" | "text") {
    const picked =
      selectedIds.size > 0
        ? filteredComments.filter((c) => selectedIds.has(c.id))
        : filteredComments.slice(0, 10);
    if (picked.length === 0) return;

    if (format === "json") {
      const payload = picked.map((c) => ({
        platform: c.platform,
        postId: c.postId,
        authorName: c.authorName,
        authorHandle: c.authorHandle,
        authorAvatarUrl: c.authorAvatarUrl,
        text: c.text,
        likeCount: c.likeCount,
        publishedAt: c.publishedAt,
      }));
      await navigator.clipboard.writeText(JSON.stringify(payload, null, 2));
    } else {
      const lines = picked.map(
        (c, i) =>
          `${i + 1}. ${c.authorHandle || c.authorName} (${c.likeCount} likes): ${c.text}`
      );
      await navigator.clipboard.writeText(lines.join("\n"));
    }

    setCopiedBulk(format);
    setTimeout(() => setCopiedBulk(null), 1800);
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <MessageSquare className="h-5 w-5 text-violet-400" />
            Comments Reader
          </h1>
          <p className="text-xs text-zinc-400 mt-0.5">
            Read &amp; export viewer comments from YouTube, Instagram, and Facebook
            Pages — ready for video shoutouts, Q&amp;As, and riddle reveals.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenConnect}
          className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-xs font-medium text-zinc-200 hover:bg-zinc-800 transition self-start sm:self-auto"
        >
          + Connect / Reconnect Account
        </button>
      </div>

      {/* Direct YouTube URL Bar */}
      <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-3.5">
        <div className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Video className="h-4 w-4 text-red-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={youtubeUrl}
              onChange={(e) => setYoutubeUrl(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") loadDirectYouTubeComments();
              }}
              placeholder="Quick YouTube lookup: paste any YouTube Video / Shorts URL or 11-char ID..."
              className="w-full rounded-lg border border-zinc-800 bg-zinc-950 pl-9 pr-3 py-2 text-xs text-white placeholder:text-zinc-500 focus:border-violet-500 focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={() => loadDirectYouTubeComments()}
            disabled={!youtubeUrl.trim() || loadingComments}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-500 disabled:opacity-50 transition"
          >
            {loadingComments && !selectedPostId ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <MessageSquare className="h-3.5 w-3.5" />
            )}
            Fetch YT Comments
          </button>
        </div>
      </div>

      {/* Main 2-Column Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Connected Account + Recent Posts */}
        <div className="lg:col-span-5 rounded-xl border border-zinc-800 bg-zinc-900/60 p-4 space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <label className="text-xs font-semibold text-zinc-300 uppercase tracking-wide">
              Connected Account
            </label>
            {selectedAccountId && (
              <button
                type="button"
                onClick={() => loadPosts(selectedAccountId)}
                disabled={loadingPosts}
                className="inline-flex items-center gap-1 text-[11px] text-zinc-400 hover:text-white transition"
              >
                <RefreshCw
                  className={`h-3 w-3 ${loadingPosts ? "animate-spin" : ""}`}
                />
                Refresh Posts
              </button>
            )}
          </div>

          {supportedAccounts.length === 0 ? (
            <div className="rounded-lg border border-dashed border-zinc-800 p-5 text-center space-y-2">
              <p className="text-xs text-zinc-400">
                No YouTube, Instagram, or Facebook accounts connected yet.
              </p>
              <button
                type="button"
                onClick={onOpenConnect}
                className="rounded-lg bg-violet-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-violet-500 transition"
              >
                Connect Account
              </button>
            </div>
          ) : (
            <>
              <select
                value={selectedAccountId}
                onChange={(e) => setSelectedAccountId(e.target.value)}
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-white focus:border-violet-500 focus:outline-none"
              >
                {supportedAccounts.map((acc) => (
                  <option key={acc.id} value={acc.id}>
                    [{acc.platform.toUpperCase()}] {acc.fullname} (@{acc.username})
                  </option>
                ))}
              </select>

              {postsError && (
                <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-300">
                  {postsError}
                </div>
              )}

              {loadingPosts ? (
                <div className="flex items-center justify-center py-10 text-xs text-zinc-400 gap-2">
                  <Loader2 className="h-4 w-4 animate-spin text-violet-400" />
                  Loading recent posts from {selectedAccount?.platform}...
                </div>
              ) : posts.length === 0 ? (
                <div className="rounded-lg border border-zinc-800/80 bg-zinc-950/60 p-5 text-center text-xs text-zinc-500">
                  No recent posts found on this account.
                </div>
              ) : (
                <div className="space-y-2 max-h-[560px] overflow-y-auto pr-1">
                  {posts.map((post) => {
                    const active = selectedPostId === post.id;
                    return (
                      <button
                        key={post.id}
                        type="button"
                        onClick={() => loadCommentsForPost(post)}
                        className={`w-full text-left flex gap-3 rounded-xl border p-2.5 transition ${
                          active
                            ? "border-violet-500 bg-violet-500/10"
                            : "border-zinc-800 bg-zinc-950/60 hover:border-zinc-700"
                        }`}
                      >
                        {post.thumbnailUrl ? (
                          <img
                            src={post.thumbnailUrl}
                            alt=""
                            className="h-14 w-14 rounded-lg object-cover shrink-0 bg-zinc-900"
                          />
                        ) : (
                          <div className="h-14 w-14 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center justify-center shrink-0 text-zinc-600">
                            <MessageSquare className="h-5 w-5" />
                          </div>
                        )}
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded border ${platformBadge(
                                post.platform
                              )}`}
                            >
                              {post.platform}
                            </span>
                            <span className="text-[10px] text-zinc-500">
                              {formatDate(post.publishedAt)}
                            </span>
                          </div>
                          <p className="text-xs font-medium text-zinc-100 line-clamp-2">
                            {post.title}
                          </p>
                          <div className="flex items-center gap-3 text-[11px] text-zinc-400">
                            {post.viewCount != null && (
                              <span className="inline-flex items-center gap-1 text-zinc-200 font-medium">
                                {post.viewCount.toLocaleString()}
                                <Eye className="h-3 w-3 text-sky-400" />
                              </span>
                            )}
                            <span className="inline-flex items-center gap-1">
                              <MessageSquare className="h-3 w-3 text-violet-400" />
                              {post.commentCount.toLocaleString()}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <Heart className="h-3 w-3 text-pink-400" />
                              {post.likeCount.toLocaleString()}
                            </span>
                            <a
                              href={post.url}
                              target="_blank"
                              rel="noreferrer"
                              onClick={(e) => e.stopPropagation()}
                              className="ml-auto text-zinc-500 hover:text-white"
                              title="Open original post"
                            >
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>

        {/* Right: Comments Feed + Filters + Export */}
        <div className="lg:col-span-7 rounded-xl border border-zinc-800 bg-zinc-900/60 p-4 flex flex-col space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <h2 className="text-sm font-semibold text-white">
                Viewer Comments{" "}
                {comments.length > 0 && (
                  <span className="text-xs font-normal text-zinc-400">
                    ({filteredComments.length} shown)
                  </span>
                )}
              </h2>
              {activeSourceLabel && (
                <p className="text-[11px] text-zinc-400 truncate max-w-md">
                  {activeSourceLabel}
                </p>
              )}
            </div>

            {filteredComments.length > 0 && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => copySelectedAs("text")}
                  className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 text-[11px] font-medium text-zinc-200 hover:bg-zinc-800 transition"
                >
                  {copiedBulk === "text" ? (
                    <Check className="h-3 w-3 text-emerald-400" />
                  ) : (
                    <Copy className="h-3 w-3" />
                  )}
                  {selectedIds.size > 0
                    ? `Copy ${selectedIds.size} Text`
                    : "Copy Top 10"}
                </button>
                <button
                  type="button"
                  onClick={() => copySelectedAs("json")}
                  className="inline-flex items-center gap-1 rounded-lg bg-violet-600 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-violet-500 transition"
                >
                  {copiedBulk === "json" ? (
                    <Check className="h-3 w-3 text-emerald-200" />
                  ) : (
                    <Copy className="h-3 w-3" />
                  )}
                  {selectedIds.size > 0
                    ? `Export ${selectedIds.size} JSON`
                    : "Export JSON"}
                </button>
              </div>
            )}
          </div>

          {/* Filters Row */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
            <div className="sm:col-span-6 relative">
              <Search className="h-3.5 w-3.5 text-zinc-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search comments or @username..."
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 pl-8 pr-3 py-1.5 text-xs text-white placeholder:text-zinc-500 focus:border-violet-500 focus:outline-none"
              />
            </div>
            <div className="sm:col-span-3">
              <select
                value={sort}
                onChange={(e) => {
                  const nextSort =
                    e.target.value === "newest" ? "newest" : "top";
                  setSort(nextSort);
                }}
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs text-white focus:border-violet-500 focus:outline-none"
              >
                <option value="top">Sort: Most Liked</option>
                <option value="newest">Sort: Newest</option>
              </select>
            </div>
            <div className="sm:col-span-3">
              <input
                type="number"
                min={0}
                value={minLikes || ""}
                onChange={(e) =>
                  setMinLikes(Math.max(0, Number(e.target.value) || 0))
                }
                placeholder="Min likes"
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-xs text-white placeholder:text-zinc-500 focus:border-violet-500 focus:outline-none"
              />
            </div>
          </div>

          {commentsError && (
            <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-300">
              {commentsError}
            </div>
          )}

          {loadingComments ? (
            <div className="flex items-center justify-center py-16 text-xs text-zinc-400 gap-2">
              <Loader2 className="h-4 w-4 animate-spin text-violet-400" />
              Fetching viewer comments...
            </div>
          ) : filteredComments.length === 0 ? (
            <div className="rounded-xl border border-dashed border-zinc-800 p-10 text-center space-y-1.5">
              <MessageSquare className="h-7 w-7 text-zinc-600 mx-auto" />
              <p className="text-xs font-medium text-zinc-300">
                {comments.length > 0
                  ? "No comments match your search/like filter."
                  : "Select any post on the left or paste a YouTube URL above."}
              </p>
              <p className="text-[11px] text-zinc-500">
                Tip: Check multiple comments and click Export JSON to feed viewer
                shoutouts directly into your video pipeline.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5 max-h-[540px] overflow-y-auto pr-1">
              {filteredComments.map((c) => {
                const checked = selectedIds.has(c.id);
                return (
                  <div
                    key={c.id}
                    className={`rounded-xl border p-3 transition ${
                      checked
                        ? "border-violet-500/60 bg-violet-500/10"
                        : "border-zinc-800 bg-zinc-950/70"
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <button
                        type="button"
                        onClick={() => toggleSelect(c.id)}
                        className="mt-0.5 text-zinc-400 hover:text-violet-400 shrink-0"
                        title="Select comment for export"
                      >
                        {checked ? (
                          <CheckSquare className="h-4 w-4 text-violet-400" />
                        ) : (
                          <Square className="h-4 w-4" />
                        )}
                      </button>

                      {c.authorAvatarUrl ? (
                        <img
                          src={c.authorAvatarUrl}
                          alt=""
                          className="h-8 w-8 rounded-full object-cover shrink-0 bg-zinc-900"
                        />
                      ) : (
                        <div className="h-8 w-8 rounded-full bg-zinc-800 flex items-center justify-center text-xs font-semibold text-zinc-300 shrink-0">
                          {(c.authorName || "?").slice(0, 1).toUpperCase()}
                        </div>
                      )}

                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-semibold text-white">
                            {c.authorName}
                          </span>
                          {c.authorHandle && (
                            <span className="text-[11px] text-zinc-400">
                              {c.authorHandle}
                            </span>
                          )}
                          <span className="text-[10px] text-zinc-500">
                            {formatDate(c.publishedAt)}
                          </span>
                          <span className="ml-auto inline-flex items-center gap-1 text-[11px] text-zinc-400">
                            <ThumbsUp className="h-3 w-3 text-violet-400" />
                            {c.likeCount.toLocaleString()}
                          </span>
                          {selectedAccountId && (
                            <button
                              type="button"
                              onClick={() => {
                                if (replyOpenId === c.id) {
                                  setReplyOpenId(null);
                                  setReplyDraft("");
                                  setReplyError("");
                                } else {
                                  setReplyOpenId(c.id);
                                  setReplyDraft("");
                                  setReplyError("");
                                }
                              }}
                              className="inline-flex items-center gap-1 rounded border border-zinc-800 px-1.5 py-0.5 text-[10px] text-zinc-300 hover:bg-zinc-800 transition"
                            >
                              <Reply className="h-2.5 w-2.5" />
                              Reply
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => copySingleComment(c)}
                            className="inline-flex items-center gap-1 rounded border border-zinc-800 px-1.5 py-0.5 text-[10px] text-zinc-300 hover:bg-zinc-800 transition"
                          >
                            {copiedId === c.id ? (
                              <>
                                <Check className="h-2.5 w-2.5 text-emerald-400" />
                                Copied
                              </>
                            ) : (
                              <>
                                <Copy className="h-2.5 w-2.5" />
                                Copy
                              </>
                            )}
                          </button>
                        </div>

                        <p className="text-xs text-zinc-200 whitespace-pre-wrap break-words leading-relaxed">
                          {c.text}
                        </p>

                        {replyOpenId === c.id && (
                          <div className="mt-2 space-y-1.5">
                            <div className="flex items-center gap-1.5">
                              <input
                                type="text"
                                value={replyDraft}
                                onChange={(e) => setReplyDraft(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === "Enter" && !e.shiftKey) {
                                    e.preventDefault();
                                    handleSendReply(c);
                                  }
                                }}
                                placeholder={`Reply to ${c.authorName}...`}
                                className="flex-1 rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 text-xs text-white placeholder:text-zinc-500 focus:border-violet-500 focus:outline-none"
                              />
                              <button
                                type="button"
                                disabled={replySending || !replyDraft.trim()}
                                onClick={() => handleSendReply(c)}
                                className="inline-flex items-center gap-1 rounded-lg bg-violet-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-violet-500 disabled:opacity-50"
                              >
                                {replySending ? (
                                  <Loader2 className="h-3 w-3 animate-spin" />
                                ) : (
                                  <Send className="h-3 w-3" />
                                )}
                                Send
                              </button>
                            </div>
                            {replyError && (
                              <p className="text-[11px] text-red-400">{replyError}</p>
                            )}
                          </div>
                        )}

                        {c.replies && c.replies.length > 0 && (
                          <div className="mt-2 pl-3 border-l border-zinc-800 space-y-1.5">
                            {c.replies.slice(0, 3).map((r) => (
                              <div key={r.id} className="text-[11px] text-zinc-400">
                                <span className="font-semibold text-zinc-300">
                                  {r.authorName}:
                                </span>{" "}
                                {r.text}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
