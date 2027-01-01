"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  Search,
  Users,
  ExternalLink,
  Copy,
  Send,
  Tag,
  Clock,
  X,
  ThumbsUp,
  MessageSquare,
  Eye,
} from "lucide-react";
import type {
  ChannelExplorerResult,
  ExplorerVideoItem,
  ResearchHistoryItem,
  VideoSearchResult,
} from "@/lib/youtubeResearch";

interface YouTubeResearchPanelProps {
  onApplyToCompose: (title: string, tags: string[]) => void;
  showToast: (type: "success" | "error", text: string) => void;
}

function fmtNum(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
}

function fmtDate(iso: string): string {
  if (!iso) return "";
  try {
    return new Date(iso).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  } catch {
    return iso;
  }
}

export default function YouTubeResearchPanel({
  onApplyToCompose,
  showToast,
}: YouTubeResearchPanelProps) {
  const [mode, setMode] = useState<"videos" | "channel">("videos");
  const [history, setHistory] = useState<ResearchHistoryItem[]>([]);

  // Video search state
  const [videoQuery, setVideoQuery] = useState("");
  const [regionCode, setRegionCode] = useState("ANY");
  const [publishedDays, setPublishedDays] = useState<string>("90");
  const [duration, setDuration] = useState<"any" | "short" | "medium" | "long">("any");
  const [sortBy, setSortBy] = useState<"relevance" | "viewCount" | "date">("relevance");
  const [videoLoading, setVideoLoading] = useState(false);
  const [videoResult, setVideoResult] = useState<VideoSearchResult | null>(null);

  // Channel explorer state
  const [channelQuery, setChannelQuery] = useState("");
  const [channelLoading, setChannelLoading] = useState(false);
  const [channelResult, setChannelResult] = useState<ChannelExplorerResult | null>(null);

  const loadHistory = useCallback(async (autoHydrate = false) => {
    try {
      const res = await fetch("/api/dashboard/youtube-research");
      if (!res.ok) return;
      const data = (await res.json()) as { history?: ResearchHistoryItem[] };
      const items = data.history || [];
      setHistory(items);

      if (autoHydrate && items.length > 0) {
        const latestVid = items.find((i) => i.mode === "videos");
        const latestCh = items.find((i) => i.mode === "channel");

        if (latestVid) {
          setVideoQuery(latestVid.query);
          setVideoResult(latestVid.payload as VideoSearchResult);
        }
        if (latestCh) {
          setChannelQuery(latestCh.query);
          setChannelResult(latestCh.payload as ChannelExplorerResult);
        }
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    loadHistory(true);
  }, [loadHistory]);

  const openHistoryItem = (item: ResearchHistoryItem) => {
    setMode(item.mode);
    if (item.mode === "videos") {
      setVideoQuery(item.query);
      setVideoResult(item.payload as VideoSearchResult);
    } else {
      setChannelQuery(item.query);
      setChannelResult(item.payload as ChannelExplorerResult);
    }
  };

  const deleteHistoryItem = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setHistory((prev) => prev.filter((h) => h.id !== id));
    await fetch(`/api/dashboard/youtube-research?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
  };

  const runVideoSearch = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!videoQuery.trim()) return;
    setVideoLoading(true);
    try {
      const res = await fetch("/api/dashboard/youtube-research", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "videos",
          query: videoQuery.trim(),
          regionCode,
          duration,
          sortBy,
          publishedDays: publishedDays === "all" ? null : Number(publishedDays),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast("error", data.error || "Video search failed.");
        return;
      }
      setVideoResult(data as VideoSearchResult);
      loadHistory(false);
    } catch (err) {
      showToast("error", err instanceof Error ? err.message : "Network error");
    } finally {
      setVideoLoading(false);
    }
  };

  const runChannelExplorer = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!channelQuery.trim()) return;
    setChannelLoading(true);
    try {
      const res = await fetch("/api/dashboard/youtube-research", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "channel",
          query: channelQuery.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast("error", data.error || "Channel lookup failed.");
        return;
      }
      setChannelResult(data as ChannelExplorerResult);
      loadHistory(false);
    } catch (err) {
      showToast("error", err instanceof Error ? err.message : "Network error");
    } finally {
      setChannelLoading(false);
    }
  };

  const copyText = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    showToast("success", `${label} copied!`);
  };

  const renderVideoCard = (v: ExplorerVideoItem) => (
    <div
      key={v.id}
      className="flex flex-col sm:flex-row gap-3.5 rounded-xl border border-zinc-800 bg-zinc-950/70 p-3.5 hover:border-zinc-700 transition"
    >
      {v.thumbnail && (
        <a
          href={v.url}
          target="_blank"
          rel="noopener noreferrer"
          className="relative shrink-0 sm:w-44 aspect-video rounded-lg overflow-hidden bg-zinc-900 border border-zinc-800"
        >
          <img
            src={v.thumbnail}
            alt={v.title}
            className="h-full w-full object-cover"
          />
        </a>
      )}
      <div className="min-w-0 flex-1 space-y-2">
        <div className="flex items-start justify-between gap-2">
          <a
            href={v.url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm font-semibold text-zinc-100 hover:text-indigo-300 line-clamp-2"
          >
            {v.title}
          </a>
          <a
            href={v.url}
            target="_blank"
            rel="noopener noreferrer"
            className="shrink-0 text-zinc-500 hover:text-zinc-100"
            title="Watch on YouTube"
          >
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>

        <p className="text-xs text-zinc-400">
          {v.channelTitle}
          {v.channelSubscribers > 0 && ` • ${fmtNum(v.channelSubscribers)} subscribers`}
          {v.publishedAt && ` • Published ${fmtDate(v.publishedAt)}`}
        </p>

        <div className="flex flex-wrap items-center gap-3 text-xs text-zinc-300">
          <span className="inline-flex items-center gap-1">
            <Eye className="h-3.5 w-3.5 text-zinc-500" />
            {v.views.toLocaleString()} views
          </span>
          <span className="inline-flex items-center gap-1">
            <ThumbsUp className="h-3.5 w-3.5 text-zinc-500" />
            {v.likes.toLocaleString()} likes
          </span>
          <span className="inline-flex items-center gap-1">
            <MessageSquare className="h-3.5 w-3.5 text-zinc-500" />
            {v.comments.toLocaleString()} comments
          </span>
        </div>

        {v.tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-1">
            {v.tags.slice(0, 6).map((t) => (
              <span
                key={t}
                className="inline-flex items-center gap-1 rounded-md border border-zinc-800 bg-zinc-900 px-2 py-0.5 text-2xs text-zinc-400"
              >
                <Tag className="h-2.5 w-2.5" /> {t}
              </span>
            ))}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <button
            type="button"
            onClick={() => onApplyToCompose(v.title, v.tags)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-500/40 bg-indigo-500/15 px-2.5 py-1 text-2xs font-medium text-indigo-200 hover:bg-indigo-500/25"
          >
            <Send className="h-3 w-3" /> Use in Compose
          </button>
          {v.tags.length > 0 && (
            <button
              type="button"
              onClick={() => copyText(v.tags.join(", "), "Tags")}
              className="inline-flex items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1 text-2xs text-zinc-300 hover:text-zinc-100"
            >
              <Copy className="h-3 w-3" /> Copy Tags
            </button>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-bold text-zinc-100">
            YouTube Video &amp; Channel Explorer
          </h3>
          <p className="text-xs text-zinc-400">
            Web-dashboard-only explorer displaying official, unmodified YouTube Data API v3 video and channel statistics.
          </p>
        </div>
        <div className="inline-flex rounded-xl border border-zinc-800 bg-zinc-900 p-1 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setMode("videos")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition ${
              mode === "videos"
                ? "bg-indigo-600 text-white"
                : "text-zinc-400 hover:text-zinc-100"
            }`}
          >
            <Search className="h-3.5 w-3.5" /> Video Search
          </button>
          <button
            type="button"
            onClick={() => setMode("channel")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition ${
              mode === "channel"
                ? "bg-indigo-600 text-white"
                : "text-zinc-400 hover:text-zinc-100"
            }`}
          >
            <Users className="h-3.5 w-3.5" /> Channel Explorer
          </button>
        </div>
      </div>

      {/* Recent Searches */}
      {history.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 text-2xs font-medium text-zinc-500">
            <Clock className="h-3 w-3" /> Recent:
          </span>
          {history.slice(0, 8).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => openHistoryItem(item)}
              className="group inline-flex items-center gap-1.5 rounded-full border border-zinc-800 bg-zinc-900 px-2.5 py-1 text-2xs text-zinc-300 hover:border-indigo-500/40 hover:text-zinc-100"
            >
              <span>{item.query}</span>
              <span className="text-zinc-500">({item.summaryLabel})</span>
              <X
                className="h-3 w-3 text-zinc-500 hover:text-rose-400"
                onClick={(e) => deleteHistoryItem(e, item.id)}
              />
            </button>
          ))}
        </div>
      )}

      {mode === "videos" && (
        <div className="space-y-4">
          <form
            onSubmit={runVideoSearch}
            className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4 space-y-3"
          >
            <div className="flex flex-wrap gap-2">
              <input
                type="text"
                value={videoQuery}
                onChange={(e) => setVideoQuery(e.target.value)}
                placeholder="Search YouTube videos (e.g. personal finance, cooking tutorials)..."
                className="flex-1 min-w-[220px] rounded-lg border border-zinc-700 bg-zinc-950 px-3.5 py-2 text-sm text-zinc-100 placeholder-zinc-500 focus:border-indigo-500 focus:outline-none"
              />
              <button
                type="submit"
                disabled={videoLoading || !videoQuery.trim()}
                className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                <Search className="h-4 w-4" />
                {videoLoading ? "Searching..." : "Search Videos"}
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as "relevance" | "viewCount" | "date")}
                className="rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-zinc-200"
              >
                <option value="relevance">Sort: Relevance</option>
                <option value="viewCount">Sort: View Count</option>
                <option value="date">Sort: Upload Date</option>
              </select>

              <select
                value={duration}
                onChange={(e) => setDuration(e.target.value as "any" | "short" | "medium" | "long")}
                className="rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-zinc-200"
              >
                <option value="any">Duration: Any</option>
                <option value="short">Short (&lt; 4 min)</option>
                <option value="medium">Medium (4–20 min)</option>
                <option value="long">Long (&gt; 20 min)</option>
              </select>

              <select
                value={publishedDays}
                onChange={(e) => setPublishedDays(e.target.value)}
                className="rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-zinc-200"
              >
                <option value="7">Last 7 days</option>
                <option value="30">Last 30 days</option>
                <option value="90">Last 90 days</option>
                <option value="365">Last 1 year</option>
                <option value="all">All time</option>
              </select>

              <select
                value={regionCode}
                onChange={(e) => setRegionCode(e.target.value)}
                className="rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-zinc-200"
              >
                <option value="ANY">Region: Worldwide</option>
                <option value="US">United States</option>
                <option value="IN">India</option>
                <option value="GB">United Kingdom</option>
                <option value="CA">Canada</option>
                <option value="AU">Australia</option>
              </select>
            </div>
          </form>

          {videoResult && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-400">
                <span>
                  Showing <strong className="text-zinc-100">{videoResult.videos.length}</strong> official YouTube Data API v3 results for &ldquo;{videoResult.query}&rdquo;
                </span>
                {videoResult.meta && (
                  <span>
                    {videoResult.meta.cached ? "12h Cache" : "Live API"} • Daily Searches:{" "}
                    {videoResult.meta.dailyUsed}/{videoResult.meta.dailyLimit}
                  </span>
                )}
              </div>

              {videoResult.videos.length === 0 ? (
                <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-6 text-center text-xs text-zinc-400">
                  No matching videos returned by YouTube Data API v3. Try broadening your filters.
                </div>
              ) : (
                <div className="space-y-3">
                  {videoResult.videos.map(renderVideoCard)}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {mode === "channel" && (
        <div className="space-y-4">
          <form
            onSubmit={runChannelExplorer}
            className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4 flex flex-wrap gap-2"
          >
            <input
              type="text"
              value={channelQuery}
              onChange={(e) => setChannelQuery(e.target.value)}
              placeholder="Enter YouTube @handle, Channel URL, or Channel ID (UC...)..."
              className="flex-1 min-w-[220px] rounded-lg border border-zinc-700 bg-zinc-950 px-3.5 py-2 text-sm text-zinc-100 placeholder-zinc-500 focus:border-indigo-500 focus:outline-none"
            />
            <button
              type="submit"
              disabled={channelLoading || !channelQuery.trim()}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              <Users className="h-4 w-4" />
              {channelLoading ? "Loading..." : "Inspect Channel"}
            </button>
          </form>

          {channelResult && (
            <div className="space-y-4">
              <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  {channelResult.channel.thumbnail && (
                    <img
                      src={channelResult.channel.thumbnail}
                      alt={channelResult.channel.title}
                      className="h-14 w-14 rounded-full border border-zinc-700 object-cover"
                    />
                  )}
                  <div>
                    <h4 className="text-base font-bold text-zinc-100">
                      {channelResult.channel.title}
                    </h4>
                    <p className="text-xs text-zinc-400">
                      {channelResult.channel.handle || channelResult.channel.id}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-4 text-xs">
                  <div>
                    <p className="text-zinc-500">Subscribers</p>
                    <p className="text-sm font-bold text-zinc-100">
                      {channelResult.channel.subscribers.toLocaleString()}
                    </p>
                  </div>
                  <div>
                    <p className="text-zinc-500">Total Views</p>
                    <p className="text-sm font-bold text-zinc-100">
                      {channelResult.channel.totalViews.toLocaleString()}
                    </p>
                  </div>
                  <div>
                    <p className="text-zinc-500">Videos</p>
                    <p className="text-sm font-bold text-zinc-100">
                      {channelResult.channel.videoCount.toLocaleString()}
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <p className="text-xs font-semibold text-zinc-400">
                  Recent Uploads (Official YouTube Data API v3)
                </p>
                {channelResult.videos.map(renderVideoCard)}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
