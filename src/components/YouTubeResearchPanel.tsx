"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  Search,
  Flame,
  Users,
  Sparkles,
  ExternalLink,
  Copy,
  Send,
  TrendingUp,
  Tag,
  AlertCircle,
  Clock,
  X,
} from "lucide-react";
import type {
  ChannelAuditResult,
  KeywordResearchResult,
  OutlierSearchResult,
  ResearchHistoryItem,
  ResearchVideoItem,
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

function OutlierBadge({ score }: { score: number }) {
  const cls =
    score >= 3
      ? "bg-amber-500/20 text-amber-300 border-amber-500/40"
      : score >= 1.5
      ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/40"
      : "bg-zinc-800 text-zinc-400 border-zinc-700";
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-bold ${cls}`}
    >
      {score >= 2 && <Flame className="h-3 w-3" />}
      {score.toFixed(1)}×
    </span>
  );
}

export default function YouTubeResearchPanel({
  onApplyToCompose,
  showToast,
}: YouTubeResearchPanelProps) {
  const [mode, setMode] = useState<"keywords" | "outliers" | "channel">("keywords");
  const [history, setHistory] = useState<ResearchHistoryItem[]>([]);

  // Keyword state
  const [keyword, setKeyword] = useState("");
  const [regionCode, setRegionCode] = useState("US");
  const [kwDays, setKwDays] = useState<string>("90");
  const [kwLoading, setKwLoading] = useState(false);
  const [kwResult, setKwResult] = useState<KeywordResearchResult | null>(null);

  // Outlier state
  const [niche, setNiche] = useState("");
  const [outlierDays, setOutlierDays] = useState<number>(30);
  const [duration, setDuration] = useState<"any" | "short" | "medium" | "long">("any");
  const [minOutlier, setMinOutlier] = useState<number>(2);
  const [outlierSort, setOutlierSort] = useState<"relevance" | "viewCount" | "date">("relevance");
  const [outlierRegion, setOutlierRegion] = useState<string>("ANY");
  const [outlierLang, setOutlierLang] = useState<string>("any");
  const [maxChannelSubs, setMaxChannelSubs] = useState<string>("any");
  const [minViews, setMinViews] = useState<number>(10000);
  const [outlierLoading, setOutlierLoading] = useState(false);
  const [outlierResult, setOutlierResult] = useState<OutlierSearchResult | null>(null);

  // Channel audit state
  const [channelQuery, setChannelQuery] = useState("");
  const [channelLoading, setChannelLoading] = useState(false);
  const [channelResult, setChannelResult] = useState<ChannelAuditResult | null>(null);

  const loadHistory = useCallback(async (autoHydrate = false) => {
    try {
      const res = await fetch("/api/dashboard/youtube-research");
      if (!res.ok) return;
      const data = (await res.json()) as { history?: ResearchHistoryItem[] };
      const items = data.history || [];
      setHistory(items);

      if (autoHydrate && items.length > 0) {
        const latestKw = items.find((i) => i.mode === "keywords");
        const latestOut = items.find((i) => i.mode === "outliers");
        const latestCh = items.find((i) => i.mode === "channel");

        if (latestKw) {
          setKeyword(latestKw.query);
          setKwResult(latestKw.payload as KeywordResearchResult);
        }
        if (latestOut) {
          setNiche(latestOut.query);
          setOutlierResult(latestOut.payload as OutlierSearchResult);
        }
        if (latestCh) {
          setChannelQuery(latestCh.query);
          setChannelResult(latestCh.payload as ChannelAuditResult);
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
    if (item.mode === "keywords") {
      setKeyword(item.query);
      setKwResult(item.payload as KeywordResearchResult);
    } else if (item.mode === "outliers") {
      setNiche(item.query);
      setOutlierResult(item.payload as OutlierSearchResult);
    } else {
      setChannelQuery(item.query);
      setChannelResult(item.payload as ChannelAuditResult);
    }
  };

  const deleteHistoryItem = async (id: string) => {
    try {
      const res = await fetch(
        `/api/dashboard/youtube-research?id=${encodeURIComponent(id)}`,
        { method: "DELETE" }
      );
      if (res.ok) {
        setHistory((prev) => prev.filter((h) => h.id !== id));
      }
    } catch {
      // ignore
    }
  };

  const runKeywords = async (overrideKw?: string) => {
    const q = (overrideKw ?? keyword).trim();
    if (!q) {
      showToast("error", "Enter a YouTube keyword or topic to research.");
      return;
    }
    if (overrideKw) setKeyword(overrideKw);
    setKwLoading(true);
    try {
      const res = await fetch("/api/dashboard/youtube-research", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "keywords",
          keyword: q,
          regionCode,
          publishedDays: kwDays === "all" ? null : Number(kwDays),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast("error", data.error || "Keyword research failed.");
        return;
      }
      setKwResult(data as KeywordResearchResult);
      loadHistory(false);
    } catch {
      showToast("error", "Network error during keyword research.");
    } finally {
      setKwLoading(false);
    }
  };

  const runOutliers = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!niche.trim()) {
      showToast("error", "Enter a niche or topic to scan for viral outliers.");
      return;
    }
    setOutlierLoading(true);
    try {
      const res = await fetch("/api/dashboard/youtube-research", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "outliers",
          niche: niche.trim(),
          publishedDays: outlierDays,
          duration,
          minOutlierScore: minOutlier,
          sortBy: outlierSort,
          regionCode: outlierRegion,
          relevanceLanguage: outlierLang,
          maxChannelSubs: maxChannelSubs === "any" ? null : Number(maxChannelSubs),
          minViews,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast("error", data.error || "Outlier scan failed.");
        return;
      }
      setOutlierResult(data as OutlierSearchResult);
      loadHistory(false);
    } catch {
      showToast("error", "Network error during outlier scan.");
    } finally {
      setOutlierLoading(false);
    }
  };

  const runChannelAudit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!channelQuery.trim()) {
      showToast("error", "Enter a YouTube @handle or channel URL.");
      return;
    }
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
        showToast("error", data.error || "Channel audit failed.");
        return;
      }
      setChannelResult(data as ChannelAuditResult);
      loadHistory(false);
    } catch {
      showToast("error", "Network error during channel audit.");
    } finally {
      setChannelLoading(false);
    }
  };

  const copyTags = (tags: string[]) => {
    navigator.clipboard.writeText(tags.join(", "));
    showToast("success", `Copied ${tags.length} YouTube tags to clipboard!`);
  };

  const renderVideoRow = (v: ResearchVideoItem) => (
    <div
      key={v.id}
      className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-zinc-800 bg-zinc-950/70 p-3 hover:border-zinc-700 transition"
    >
      <div className="flex items-start gap-3 min-w-0">
        {v.thumbnail && (
          <img
            src={v.thumbnail}
            alt={v.title}
            className="h-16 w-28 shrink-0 rounded-lg object-cover border border-zinc-800"
          />
        )}
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <OutlierBadge score={v.outlierScore} />
            <a
              href={v.url}
              target="_blank"
              rel="noreferrer"
              className="text-xs font-semibold text-white hover:text-indigo-300 line-clamp-2"
            >
              {v.title}
            </a>
          </div>
          <p className="text-[11px] text-zinc-400">
            <span className="text-zinc-300 font-medium">{v.channelTitle}</span> •{" "}
            {fmtNum(v.channelSubscribers)} subs • Avg {fmtNum(v.channelAvgViews)} views
          </p>
          <div className="flex flex-wrap items-center gap-3 text-[11px] text-zinc-400">
            <span className="text-emerald-300 font-semibold">
              {fmtNum(v.views)} views
            </span>
            {v.viewsToSubsRatio > 0 && (
              <span className="text-indigo-300 font-medium">
                {v.viewsToSubsRatio}× subs
              </span>
            )}
            <span>{fmtNum(v.viewsPerDay)}/day</span>
            <span>{v.engagementRate}% eng</span>
            <span>{v.daysOld}d ago</span>
          </div>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-1.5">
        <button
          type="button"
          onClick={() => onApplyToCompose(v.title, v.tags)}
          className="inline-flex items-center gap-1 rounded-lg bg-indigo-600/20 border border-indigo-500/30 px-2.5 py-1.5 text-[11px] font-semibold text-indigo-200 hover:bg-indigo-600/35"
          title="Use as inspiration in Compose"
        >
          <Send className="h-3 w-3" />
          Use in Compose
        </button>
        <a
          href={v.url}
          target="_blank"
          rel="noreferrer"
          className="rounded-lg border border-zinc-800 bg-zinc-900 p-1.5 text-zinc-400 hover:text-white"
          title="Watch on YouTube"
        >
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </div>
    </div>
  );

  const activeMeta =
    mode === "keywords"
      ? kwResult?.meta
      : mode === "outliers"
      ? outlierResult?.meta
      : channelResult?.meta;

  return (
    <div className="rounded-2xl border border-indigo-500/30 bg-gradient-to-b from-indigo-500/5 to-zinc-900/70 p-5 space-y-5">
      {/* Header + Sub-tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <TrendingUp className="h-4 w-4 text-indigo-400" />
            <h3 className="text-base font-bold text-white">
              YouTube Keyword & Outlier Research Engine
            </h3>
            <span className="rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
              LIVE + MCP ENABLED
            </span>
            {activeMeta && (
              <span
                className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                  activeMeta.cached
                    ? "border-sky-500/30 bg-sky-500/15 text-sky-300"
                    : "border-zinc-700 bg-zinc-800/80 text-zinc-300"
                }`}
              >
                {activeMeta.cached
                  ? "⚡ Cached (0 YT Quota)"
                  : `Live Scan • ${activeMeta.dailyUsed}/${activeMeta.dailyLimit} today`}
              </span>
            )}
          </div>
          <p className="text-xs text-zinc-400 mt-0.5">
            Live YouTube Search Demand, Competition Scores, Viral Outliers (2×–10×+), and Competitor Channel Audits with 12-hour smart caching.
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-zinc-800 bg-zinc-950 p-1 text-xs">
          {[
            { id: "keywords" as const, label: "Keyword Research", icon: <Search className="h-3.5 w-3.5" /> },
            { id: "outliers" as const, label: "Viral Outliers", icon: <Flame className="h-3.5 w-3.5" /> },
            { id: "channel" as const, label: "Channel Audit", icon: <Users className="h-3.5 w-3.5" /> },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setMode(t.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-semibold transition ${
                mode === t.id
                  ? "bg-indigo-600 text-white"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              {t.icon}
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Persistent Recent Research History Strip */}
      {history.length > 0 && (
        <div className="rounded-xl border border-zinc-800/80 bg-zinc-950/60 p-3 space-y-2">
          <div className="flex items-center justify-between text-[11px] text-zinc-400">
            <span className="inline-flex items-center gap-1.5 font-semibold text-zinc-300">
              <Clock className="h-3.5 w-3.5 text-indigo-400" />
              Recent Research History ({history.length}) — click any to reopen instantly (0 quota)
            </span>
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {history.map((item) => (
              <div
                key={item.id}
                onClick={() => openHistoryItem(item)}
                className="group flex shrink-0 cursor-pointer items-center gap-2 rounded-lg border border-zinc-800 bg-zinc-900/90 px-2.5 py-1.5 hover:border-indigo-500/50 transition"
              >
                <span className="text-indigo-400">
                  {item.mode === "keywords" ? (
                    <Search className="h-3 w-3" />
                  ) : item.mode === "outliers" ? (
                    <Flame className="h-3 w-3 text-amber-400" />
                  ) : (
                    <Users className="h-3 w-3 text-emerald-400" />
                  )}
                </span>
                <div className="min-w-0">
                  <p className="max-w-[160px] truncate text-xs font-semibold text-white">
                    {item.query}
                  </p>
                  {item.summaryLabel && (
                    <p className="max-w-[160px] truncate text-[10px] text-zinc-400">
                      {item.summaryLabel}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    deleteHistoryItem(item.id);
                  }}
                  className="ml-1 rounded p-0.5 text-zinc-500 opacity-60 hover:bg-rose-500/15 hover:text-rose-300 hover:opacity-100"
                  title="Remove from history"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* MODE 1: KEYWORD RESEARCH */}
      {mode === "keywords" && (
        <div className="space-y-4">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              runKeywords();
            }}
            className="grid grid-cols-1 md:grid-cols-12 gap-2.5"
          >
            <input
              type="text"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="Enter keyword or topic (e.g. ai automation, personal finance, faceless youtube)..."
              className="md:col-span-6 rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-xs text-white placeholder-zinc-500 focus:border-indigo-500 focus:outline-none"
            />
            <select
              value={regionCode}
              onChange={(e) => setRegionCode(e.target.value)}
              className="md:col-span-2 rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2.5 text-xs text-white"
            >
              <option value="US">Region: US</option>
              <option value="IN">Region: India</option>
              <option value="GB">Region: UK</option>
              <option value="CA">Region: Canada</option>
              <option value="AU">Region: Australia</option>
            </select>
            <select
              value={kwDays}
              onChange={(e) => setKwDays(e.target.value)}
              className="md:col-span-2 rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2.5 text-xs text-white"
            >
              <option value="30">Last 30 Days</option>
              <option value="90">Last 90 Days</option>
              <option value="365">Last 1 Year</option>
              <option value="all">All Time</option>
            </select>
            <button
              type="submit"
              disabled={kwLoading}
              className="md:col-span-2 inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"
            >
              <Search className="h-3.5 w-3.5" />
              {kwLoading ? "Scanning..." : "Research"}
            </button>
          </form>

          {kwResult && (
            <div className="space-y-4">
              {kwResult.note && (
                <div className="flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{kwResult.note}</span>
                </div>
              )}

              {/* Score Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="rounded-xl border border-indigo-500/30 bg-indigo-500/10 p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-indigo-200">
                      Opportunity Score
                    </span>
                    <span className="rounded-full bg-indigo-500/20 px-2 py-0.5 text-[10px] font-bold text-indigo-200">
                      {kwResult.scores.verdict}
                    </span>
                  </div>
                  <p className="mt-2 text-3xl font-extrabold text-white">
                    {kwResult.scores.opportunityScore}
                    <span className="text-sm font-normal text-zinc-400"> / 100</span>
                  </p>
                </div>

                <div className="rounded-xl border border-zinc-800 bg-zinc-950/70 p-4">
                  <span className="text-xs font-medium text-zinc-400">
                    Search Demand
                  </span>
                  <p className="mt-2 text-3xl font-extrabold text-emerald-400">
                    {kwResult.scores.demandScore}
                    <span className="text-sm font-normal text-zinc-500"> / 100</span>
                  </p>
                  {kwResult.hasLiveYouTubeData && (
                    <p className="mt-1 text-[11px] text-zinc-400">
                      Median: {fmtNum(kwResult.stats.medianViews)} views • Avg:{" "}
                      {fmtNum(kwResult.stats.avgViews)}
                    </p>
                  )}
                </div>

                <div className="rounded-xl border border-zinc-800 bg-zinc-950/70 p-4">
                  <span className="text-xs font-medium text-zinc-400">
                    Competition
                  </span>
                  <p
                    className={`mt-2 text-3xl font-extrabold ${
                      kwResult.scores.competitionScore <= 45
                        ? "text-emerald-400"
                        : kwResult.scores.competitionScore <= 70
                        ? "text-amber-400"
                        : "text-rose-400"
                    }`}
                  >
                    {kwResult.scores.competitionScore}
                    <span className="text-sm font-normal text-zinc-500"> / 100</span>
                  </p>
                  {kwResult.hasLiveYouTubeData && (
                    <p className="mt-1 text-[11px] text-zinc-400">
                      Avg channel: {fmtNum(kwResult.stats.avgChannelSubs)} subs •{" "}
                      {kwResult.stats.avgOutlierScore}× avg outlier
                    </p>
                  )}
                </div>
              </div>

              {/* Autocomplete + Top Tags */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="rounded-xl border border-zinc-800 bg-zinc-950/60 p-4 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-semibold text-white flex items-center gap-1.5">
                      <Sparkles className="h-3.5 w-3.5 text-indigo-400" />
                      Live YouTube Autocomplete Suggestions (Click to Research)
                    </h4>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {kwResult.autocompleteSuggestions.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => runKeywords(s)}
                        className="rounded-full border border-zinc-700 bg-zinc-900 px-2.5 py-1 text-[11px] text-zinc-200 hover:border-indigo-500 hover:text-indigo-200 transition"
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="rounded-xl border border-zinc-800 bg-zinc-950/60 p-4 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-semibold text-white flex items-center gap-1.5">
                      <Tag className="h-3.5 w-3.5 text-emerald-400" />
                      Top Ranking Competitor Tags
                    </h4>
                    {kwResult.topTags.length > 0 && (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            copyTags(kwResult.topTags.map((t) => t.tag))
                          }
                          className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 px-2 py-1 text-[10px] text-zinc-300 hover:bg-zinc-800"
                        >
                          <Copy className="h-3 w-3" /> Copy
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onApplyToCompose(
                              kwResult.keyword,
                              kwResult.topTags.map((t) => t.tag)
                            )
                          }
                          className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2 py-1 text-[10px] font-semibold text-white hover:bg-indigo-500"
                        >
                          Apply to Compose
                        </button>
                      </div>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {kwResult.topTags.map((t) => (
                      <span
                        key={t.tag}
                        className="rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] text-emerald-200"
                      >
                        #{t.tag}
                        {t.count > 1 && (
                          <span className="ml-1 text-[10px] opacity-70">
                            ×{t.count}
                          </span>
                        )}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Top Ranking Videos */}
              {kwResult.videos.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                    Top Ranking Videos (Sorted by Outlier Multiplier)
                  </h4>
                  <div className="space-y-2">
                    {kwResult.videos.slice(0, 12).map(renderVideoRow)}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* MODE 2: VIRAL OUTLIER FINDER */}
      {mode === "outliers" && (
        <div className="space-y-4">
          <form onSubmit={runOutliers} className="space-y-2.5">
            {/* Row 1: Niche + Search Button */}
            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                type="text"
                value={niche}
                onChange={(e) => setNiche(e.target.value)}
                placeholder="Enter exact niche or topic (e.g. business documentary, ai tools, personal finance, faceless shorts)..."
                className="flex-1 rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-xs text-white placeholder-zinc-500 focus:border-indigo-500 focus:outline-none"
              />
              <button
                type="submit"
                disabled={outlierLoading}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-500 px-5 py-2.5 text-xs font-bold text-zinc-950 hover:bg-amber-400 disabled:opacity-50"
              >
                <Flame className="h-3.5 w-3.5" />
                {outlierLoading ? "Scanning 25 Videos..." : "Find Viral Outliers"}
              </button>
            </div>

            {/* Row 2: Precision Filters (Zero extra YT quota!) */}
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
              <div>
                <label className="block text-[10px] text-zinc-400 mb-1">Strategy</label>
                <select
                  value={outlierSort}
                  onChange={(e) =>
                    setOutlierSort(e.target.value as "relevance" | "viewCount" | "date")
                  }
                  className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-2 py-1.5 text-[11px] text-white"
                >
                  <option value="relevance">Best Niche Match</option>
                  <option value="viewCount">Highest Views</option>
                  <option value="date">Newest Rising</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] text-zinc-400 mb-1">Channel Size</label>
                <select
                  value={maxChannelSubs}
                  onChange={(e) => setMaxChannelSubs(e.target.value)}
                  className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-2 py-1.5 text-[11px] text-white"
                >
                  <option value="any">Any Size</option>
                  <option value="10000">Micro (&lt;10K)</option>
                  <option value="50000">Small (&lt;50K)</option>
                  <option value="250000">Mid (&lt;250K)</option>
                  <option value="1000000">Under 1M</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] text-zinc-400 mb-1">Min Views</label>
                <select
                  value={minViews}
                  onChange={(e) => setMinViews(Number(e.target.value))}
                  className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-2 py-1.5 text-[11px] text-white"
                >
                  <option value={0}>Any Views</option>
                  <option value={5000}>5K+ Views</option>
                  <option value={10000}>10K+ Views</option>
                  <option value={50000}>50K+ Views</option>
                  <option value={100000}>100K+ Views</option>
                  <option value={500000}>500K+ Views</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] text-zinc-400 mb-1">Multiplier</label>
                <select
                  value={minOutlier}
                  onChange={(e) => setMinOutlier(Number(e.target.value))}
                  className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-2 py-1.5 text-[11px] text-white"
                >
                  <option value={1.5}>1.5×+ Avg</option>
                  <option value={2}>2×+ Avg</option>
                  <option value={3}>3×+ Avg</option>
                  <option value={5}>5×+ Avg</option>
                  <option value={10}>10×+ Viral</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] text-zinc-400 mb-1">Timeframe</label>
                <select
                  value={outlierDays}
                  onChange={(e) => setOutlierDays(Number(e.target.value))}
                  className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-2 py-1.5 text-[11px] text-white"
                >
                  <option value={7}>Last 7 Days</option>
                  <option value={14}>Last 14 Days</option>
                  <option value={30}>Last 30 Days</option>
                  <option value={90}>Last 90 Days</option>
                  <option value={180}>Last 6 Months</option>
                  <option value={365}>Last 1 Year</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] text-zinc-400 mb-1">Format</label>
                <select
                  value={duration}
                  onChange={(e) =>
                    setDuration(e.target.value as "any" | "short" | "medium" | "long")
                  }
                  className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-2 py-1.5 text-[11px] text-white"
                >
                  <option value="any">Any Length</option>
                  <option value="short">Shorts (&lt;4m)</option>
                  <option value="medium">Medium (4-20m)</option>
                  <option value="long">Long (&gt;20m)</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] text-zinc-400 mb-1">Region</label>
                <select
                  value={outlierRegion}
                  onChange={(e) => setOutlierRegion(e.target.value)}
                  className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-2 py-1.5 text-[11px] text-white"
                >
                  <option value="ANY">Global</option>
                  <option value="US">US</option>
                  <option value="IN">India</option>
                  <option value="GB">UK</option>
                  <option value="CA">Canada</option>
                  <option value="AU">Australia</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] text-zinc-400 mb-1">Language</label>
                <select
                  value={outlierLang}
                  onChange={(e) => setOutlierLang(e.target.value)}
                  className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-2 py-1.5 text-[11px] text-white"
                >
                  <option value="any">Any Lang</option>
                  <option value="en">English</option>
                  <option value="hi">Hindi</option>
                  <option value="es">Spanish</option>
                </select>
              </div>
            </div>
          </form>

          {outlierResult && (
            <div className="space-y-3">
              {outlierResult.filterNotice && (
                <div className="flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{outlierResult.filterNotice}</span>
                </div>
              )}

              {outlierResult.topPatterns.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="text-zinc-400 font-medium">
                    Winning Title Patterns:
                  </span>
                  {outlierResult.topPatterns.map((p) => (
                    <span
                      key={p}
                      className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-amber-300"
                    >
                      {p}
                    </span>
                  ))}
                </div>
              )}

              <div className="space-y-2">
                {outlierResult.outliers.map(renderVideoRow)}
              </div>
            </div>
          )}
        </div>
      )}

      {/* MODE 3: COMPETITOR CHANNEL AUDIT */}
      {mode === "channel" && (
        <div className="space-y-4">
          <form
            onSubmit={runChannelAudit}
            className="flex flex-col sm:flex-row gap-2.5"
          >
            <input
              type="text"
              value={channelQuery}
              onChange={(e) => setChannelQuery(e.target.value)}
              placeholder="Enter any YouTube @handle or URL (e.g. @AliAbdaal, @MrBeast, https://youtube.com/@...)"
              className="flex-1 rounded-xl border border-zinc-700 bg-zinc-950 px-3.5 py-2.5 text-xs text-white placeholder-zinc-500 focus:border-indigo-500 focus:outline-none"
            />
            <button
              type="submit"
              disabled={channelLoading}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"
            >
              <Users className="h-3.5 w-3.5" />
              {channelLoading ? "Auditing..." : "Audit Channel"}
            </button>
          </form>

          {channelResult && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="rounded-xl border border-zinc-800 bg-zinc-950/70 p-3.5">
                  <p className="text-[11px] text-zinc-400">Channel</p>
                  <p className="mt-1 text-sm font-bold text-white truncate">
                    {channelResult.channel.title}
                  </p>
                  <p className="text-[11px] text-indigo-300">
                    @{channelResult.channel.handle || "channel"}
                  </p>
                </div>
                <div className="rounded-xl border border-zinc-800 bg-zinc-950/70 p-3.5">
                  <p className="text-[11px] text-zinc-400">Subscribers</p>
                  <p className="mt-1 text-xl font-extrabold text-white">
                    {fmtNum(channelResult.channel.subscribers)}
                  </p>
                </div>
                <div className="rounded-xl border border-zinc-800 bg-zinc-950/70 p-3.5">
                  <p className="text-[11px] text-zinc-400">Avg Views / Video</p>
                  <p className="mt-1 text-xl font-extrabold text-emerald-400">
                    {fmtNum(channelResult.channel.avgViewsPerVideo)}
                  </p>
                </div>
                <div className="rounded-xl border border-zinc-800 bg-zinc-950/70 p-3.5">
                  <p className="text-[11px] text-zinc-400">Avg Engagement</p>
                  <p className="mt-1 text-xl font-extrabold text-amber-300">
                    {channelResult.channel.avgEngagementRate}%
                  </p>
                </div>
              </div>

              {channelResult.topTags.length > 0 && (
                <div className="rounded-xl border border-zinc-800 bg-zinc-950/60 p-3.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-white">
                      Most-Used Channel Tags
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        copyTags(channelResult.topTags.map((t) => t.tag))
                      }
                      className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 px-2 py-1 text-[10px] text-zinc-300 hover:bg-zinc-800"
                    >
                      <Copy className="h-3 w-3" /> Copy All
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {channelResult.topTags.map((t) => (
                      <span
                        key={t.tag}
                        className="rounded-full border border-zinc-700 bg-zinc-900 px-2.5 py-0.5 text-[11px] text-zinc-200"
                      >
                        #{t.tag} ({t.count})
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-2">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                  Top Performing Outlier Videos on {channelResult.channel.title}
                </h4>
                {channelResult.topOutliers.map(renderVideoRow)}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
