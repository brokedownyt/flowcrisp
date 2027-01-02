"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Bot,
  Check,
  Download,
  Send,
  Sparkles,
  TrendingUp,
  X,
} from "lucide-react";
import { MarketingNavbar } from "./MarketingNavbar";
import { MarketingFooter } from "./MarketingFooter";
import {
  AmbientOrbs,
  FadeInUp,
  FaqAccordion,
  StaggerContainer,
  StaggerItem,
} from "./MotionPrimitives";

const DEMO_COMMENTS = [
  {
    id: "c1",
    platform: "YouTube",
    author: "@nova_builds",
    text: "The answer to riddle #4 is definitely The Clockmaker! Please shout me out in part 2!",
    likes: 412,
  },
  {
    id: "c2",
    platform: "Instagram",
    author: "@design.by.sam",
    text: "Tried this workflow today — cut my scheduling time from 2 hours down to 5 minutes.",
    likes: 189,
  },
  {
    id: "c3",
    platform: "Facebook",
    author: "Elena Rostova",
    text: "Can you cover how to automate YouTube Shorts + Reels together next week?",
    likes: 94,
  },
];

const DEMO_OUTLIERS = [
  {
    title: "I Replaced 5 SaaS Subscriptions with One AI Agent",
    channel: "Creator Lab",
    views: "640K",
    subs: "22K",
    score: "11.4x",
    tag: "Long-Form",
  },
  {
    title: "The 3-Second Hook Formula Nobody Talks About",
    channel: "Viral Mechanics",
    views: "1.2M",
    subs: "48K",
    score: "9.8x",
    tag: "Shorts",
  },
  {
    title: "How Small Channels Hit 100K Views in 14 Days",
    channel: "Growth Signals",
    views: "310K",
    subs: "14K",
    score: "8.2x",
    tag: "Under 30d",
  },
];

const SOCIAL_MCP_TOOLS = [
  "flowcrisp_list_accounts",
  "flowcrisp_list_projects",
  "flowcrisp_create_project",
  "flowcrisp_assign_account_project",
  "flowcrisp_get_board",
  "flowcrisp_save_card",
  "flowcrisp_ask_owner",
  "flowcrisp_publish_post",
  "flowcrisp_list_posts",
  "flowcrisp_get_post_status",
  "flowcrisp_delete_post",
  "flowcrisp_list_account_posts",
  "flowcrisp_recent_social_metrics",
  "flowcrisp_social_dashboard_summary",
  "flowcrisp_reply_to_comment",
  "flowcrisp_list_ig_messages",
  "flowcrisp_send_ig_message",
  "flowcrisp_get_post_comments",
];

const SOCIAL_FAQS = [
  {
    q: "Which social platforms does FlowCrisp Social support?",
    a: "FlowCrisp Social natively connects to Instagram Business/Creator accounts (Reels, Posts, Carousels), Facebook Pages, and YouTube Channels (Long-form & Shorts) using official Meta Graph and YouTube Data v3 APIs.",
  },
  {
    q: "How does the Unified Comments Reader work?",
    a: "Inside the FlowCrisp web dashboard, connect your YouTube, Instagram, or Facebook accounts to search, sort, multi-select, and export viewer comments as JSON or plain text.",
  },
  {
    q: "Does FlowCrisp Social protect my YouTube API quota during Explorer searches?",
    a: "Yes! Every web-dashboard search is backed by a 12-hour SQLite cache, a daily quota guard, and persistent search history so repeat lookups cost zero extra quota.",
  },
  {
    q: "Can Claude, ChatGPT, or n8n publish posts automatically?",
    a: "Yes for Instagram and Facebook Pages — all 18 Social MCP tools are live on https://flowcrisp.com/api/mcp, with core publishing also available on our /v2 REST API. YouTube uploads, scheduling, analytics, and comments are strictly first-party web-dashboard features initiated directly by the authenticated creator and are excluded from MCP and external REST API access.",
  },
];

export function SocialLandingClient({ isLoggedIn }: { isLoggedIn: boolean }) {
  const [selectedComments, setSelectedComments] = useState<string[]>(["c1", "c2"]);
  const [outlierFilter, setOutlierFilter] = useState<string>("All");
  const [publishedNow, setPublishedNow] = useState(false);

  const toggleComment = (id: string) => {
    setSelectedComments((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const filteredOutliers =
    outlierFilter === "All"
      ? DEMO_OUTLIERS
      : DEMO_OUTLIERS.filter((o) => o.tag === outlierFilter);

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      <MarketingNavbar isLoggedIn={isLoggedIn} />

      {/* HERO */}
      <section className="relative overflow-hidden border-b border-zinc-800/80">
        <AmbientOrbs variant="social" />

        <div className="relative mx-auto max-w-6xl px-5 pt-16 pb-20 md:pt-24 md:pb-24 text-center">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="mx-auto mb-6 inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-4 py-1.5 text-xs font-medium text-indigo-300"
          >
            <Send className="h-3.5 w-3.5" />
            FlowCrisp Social • IG, FB, YouTube + Comments + YouTube Explorer
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.08 }}
            className="mx-auto max-w-4xl text-4xl font-extrabold tracking-tight text-zinc-100 sm:text-6xl leading-[1.06]"
          >
            Publish Everywhere.{" "}
            <span className="text-indigo-400">
              Explore Channels.
            </span>{" "}
            Read Every Comment.
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.16 }}
            className="mx-auto mt-6 max-w-2xl text-base sm:text-lg text-zinc-400 leading-relaxed"
          >
            Replace separate social schedulers and comment readers with one
            lightning-fast web dashboard — plus 18 MCP tools for Instagram &amp; Facebook Page
            automation (YouTube is strictly web-dashboard-only).
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.24 }}
            className="mt-9 flex flex-wrap items-center justify-center gap-3.5"
          >
            <Link
              href={isLoggedIn ? "/app?tab=compose" : "/signup"}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3.5 text-sm font-semibold text-white shadow-xl shadow-indigo-600/25 hover:bg-indigo-700 transition"
            >
              {isLoggedIn ? "Launch FlowCrisp Social" : "Start Free with Social"}
              <ArrowRight className="h-4 w-4" />
            </Link>
            <a
              href="#features"
              className="inline-flex items-center gap-2 rounded-xl border border-zinc-700 bg-zinc-900/80 px-6 py-3.5 text-sm font-semibold text-zinc-200 hover:bg-zinc-850 transition"
            >
              Scroll Through Features ↓
            </a>
          </motion.div>

          {/* Key Metric Strip */}
          <StaggerContainer className="mt-14 grid grid-cols-2 gap-4 sm:grid-cols-4">
            {[
              { value: "3 Platforms", label: "Instagram, Facebook & YouTube (Web)" },
              { value: "API v3", label: "Official YouTube Explorer" },
              { value: "1-Min", label: "Precision Auto-Publish Cron" },
              { value: "18 Tools", label: "IG & FB Social MCP Endpoints" },
            ].map((s) => (
              <StaggerItem key={s.label}>
                <div className="rounded-2xl border border-zinc-800/80 bg-zinc-900/50 p-4">
                  <div className="text-2xl font-extrabold text-indigo-300">{s.value}</div>
                  <div className="mt-1 text-xs text-zinc-400">{s.label}</div>
                </div>
              </StaggerItem>
            ))}
          </StaggerContainer>
        </div>
      </section>

      {/* SCROLL-REVEALED ALTERNATING FEATURE SHOWCASES */}
      <section id="features" className="mx-auto max-w-6xl px-5 py-20 md:py-28 space-y-24 md:space-y-32">
        {/* 01: MULTI-PLATFORM PUBLISHER */}
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 items-center">
          <FadeInUp className="lg:col-span-5 space-y-5">
            <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/35 bg-indigo-500/15 px-3 py-1 text-xs font-bold text-indigo-300">
              01 · MULTI-PLATFORM PUBLISHER
            </div>
            <h2 className="text-3xl sm:text-4xl font-bold text-zinc-100 leading-tight">
              Upload Once. Schedule &amp; Publish Everywhere Automatically.
            </h2>
            <p className="text-sm leading-relaxed text-zinc-400">
              Preview your upcoming Reels, Shorts, and Carousels in our visual Thumbnail Preview
              Grid, schedule down to the exact minute, and let 7-day auto-cleanup keep storage lean.
            </p>
            <button
              type="button"
              onClick={() => setPublishedNow((v) => !v)}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-indigo-700 transition"
            >
              <Sparkles className="h-3.5 w-3.5" />
              {publishedNow ? "Reset Dispatch Preview" : "Simulate 1-Click Publish"}
            </button>
          </FadeInUp>

          <FadeInUp delay={0.1} className="lg:col-span-7">
            <div className="rounded-3xl border border-indigo-500/30 bg-zinc-900/70 p-5 sm:p-6 shadow-2xl space-y-3">
              {[
                {
                  name: "Instagram Reels (@brand_hq)",
                  type: "9:16 Video • 1080p • Thumbnail Preview Grid",
                  done: "Published via Graph API ✓",
                  queued: "Scheduled • 7:00 PM UTC",
                },
                {
                  name: "YouTube Shorts (Main Channel)",
                  type: "Shorts • SEO Title & Tags Applied",
                  done: "Published via YouTube Data v3 ✓",
                  queued: "Scheduled • 7:00 PM UTC",
                },
                {
                  name: "Facebook Page (Official)",
                  type: "Native Video + Cross-Posted Caption",
                  done: "Published to Feed ✓",
                  queued: "Scheduled • 7:00 PM UTC",
                },
              ].map((row, i) => (
                <motion.div
                  key={row.name}
                  animate={{
                    borderColor: publishedNow
                      ? "rgba(16, 185, 129, 0.5)"
                      : "rgba(39, 39, 42, 1)",
                  }}
                  transition={{ delay: i * 0.08 }}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border bg-zinc-950/90 px-4 py-3.5"
                >
                  <div>
                    <div className="text-xs sm:text-sm font-bold text-zinc-100">{row.name}</div>
                    <div className="text-2xs text-zinc-500">{row.type}</div>
                  </div>
                  <span
                    className={`rounded-full px-3 py-1 text-2xs font-bold ${
                      publishedNow
                        ? "bg-emerald-500/15 text-emerald-300"
                        : "bg-zinc-850 text-zinc-300"
                    }`}
                  >
                    {publishedNow ? row.done : row.queued}
                  </span>
                </motion.div>
              ))}
            </div>
          </FadeInUp>
        </div>

        {/* 02: UNIFIED COMMENTS READER */}
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 items-center">
          <FadeInUp delay={0.1} className="lg:col-span-7 order-2 lg:order-1">
            <div className="rounded-3xl border border-zinc-800 bg-zinc-900/70 p-5 sm:p-6 shadow-2xl space-y-4">
              <div className="space-y-2.5">
                {DEMO_COMMENTS.map((c) => {
                  const checked = selectedComments.includes(c.id);
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => toggleComment(c.id)}
                      className={`w-full text-left rounded-2xl border p-3.5 transition ${
                        checked
                          ? "border-indigo-500/50 bg-indigo-500/10"
                          : "border-zinc-800 bg-zinc-950/80 hover:border-zinc-700"
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2">
                          <span
                            className={`flex h-4 w-4 items-center justify-center rounded border ${
                              checked
                                ? "border-indigo-400 bg-indigo-500 text-white"
                                : "border-zinc-600"
                            }`}
                          >
                            {checked && <Check className="h-3 w-3" />}
                          </span>
                          <span className="font-bold text-zinc-100">{c.author}</span>
                          <span className="rounded bg-zinc-850 px-1.5 py-0.5 text-3xs text-zinc-300">
                            {c.platform}
                          </span>
                        </div>
                        <span className="text-2xs text-zinc-400">{c.likes} likes</span>
                      </div>
                      <p className="mt-1.5 pl-6 text-xs text-zinc-300">{c.text}</p>
                    </button>
                  );
                })}
              </div>

              <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-3.5">
                <div className="flex items-center justify-between text-xs font-bold text-zinc-100">
                  <span>Live JSON Shoutout Export ({selectedComments.length} selected)</span>
                  <Download className="h-3.5 w-3.5 text-indigo-400" />
                </div>
                <pre className="mt-2 max-h-32 overflow-auto rounded-lg on-ink bg-ink p-2.5 text-3xs text-white">
                  {JSON.stringify(
                    DEMO_COMMENTS.filter((c) => selectedComments.includes(c.id)).map(
                      ({ platform, author, text }) => ({ platform, author, text })
                    ),
                    null,
                    2
                  )}
                </pre>
              </div>
            </div>
          </FadeInUp>

          <FadeInUp className="lg:col-span-5 order-1 lg:order-2 space-y-5">
            <div className="inline-flex items-center gap-2 rounded-full border border-violet-500/35 bg-violet-500/15 px-3 py-1 text-xs font-bold text-violet-300">
              02 · UNIFIED COMMENTS READER
            </div>
            <h2 className="text-3xl sm:text-4xl font-bold text-zinc-100 leading-tight">
              Read, Filter &amp; Export Viewer Comments Across YT, IG &amp; FB
            </h2>
            <p className="text-sm leading-relaxed text-zinc-400">
              Built for Q&amp;A creators, riddle channels, and community managers. Pull comments
              from connected accounts or any public YouTube video URL, select winners, and export
              JSON or plain text in 1 click — or fetch them via{" "}
              <code className="text-indigo-300">/v2/comments</code>.
            </p>
          </FadeInUp>
        </div>

        {/* 03: YOUTUBE VIDEO & CHANNEL EXPLORER */}
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 items-center">
          <FadeInUp className="lg:col-span-5 space-y-5">
            <div className="inline-flex items-center gap-2 rounded-full border border-sky-500/35 bg-sky-500/15 px-3 py-1 text-xs font-bold text-sky-300">
              03 · YOUTUBE VIDEO &amp; CHANNEL EXPLORER
            </div>
            <h2 className="text-3xl sm:text-4xl font-bold text-zinc-100 leading-tight">
              Search Videos &amp; Inspect Official YouTube API Statistics
            </h2>
            <p className="text-sm leading-relaxed text-zinc-400">
              Search videos and channels inside your FlowCrisp web dashboard using official YouTube
              Data API v3 filters (duration, publish date, region, native sort order). Displays
              strictly unmodified YouTube API fields (views, likes, comments, subscribers, and tags)
              with 12-hour caching and daily quota protection.
            </p>
            <div className="flex flex-wrap gap-2">
              {["All", "Long-Form", "Shorts", "Under 30d"].map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setOutlierFilter(f)}
                  className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition border ${
                    outlierFilter === f
                      ? "border-sky-500/60 bg-sky-500/15 text-sky-200"
                      : "border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-zinc-100"
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </FadeInUp>

          <FadeInUp delay={0.1} className="lg:col-span-7">
            <div className="rounded-3xl border border-sky-500/25 bg-zinc-900/70 p-5 sm:p-6 shadow-2xl space-y-3">
              {filteredOutliers.map((item) => (
                <div
                  key={item.title}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-800 bg-zinc-950/90 p-4"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="rounded-full bg-sky-500/15 border border-sky-500/30 px-2.5 py-0.5 text-2xs font-bold text-sky-300">
                        YouTube Data API v3
                      </span>
                      <span className="text-2xs text-zinc-500">{item.tag}</span>
                    </div>
                    <h4 className="mt-2 text-sm font-bold text-zinc-100">{item.title}</h4>
                    <p className="mt-0.5 text-2xs text-zinc-400">
                      {item.channel} • {item.views} views • {item.subs} subscribers
                    </p>
                  </div>
                  <TrendingUp className="h-5 w-5 text-sky-400 shrink-0" />
                </div>
              ))}
            </div>
          </FadeInUp>
        </div>
      </section>

      {/* COMPARISON TABLE */}
      <section className="border-y border-zinc-800/80 bg-zinc-900/30 py-20 px-5">
        <div className="mx-auto max-w-5xl">
          <FadeInUp className="mb-10 text-center">
            <p className="text-xs font-semibold uppercase tracking-wider text-indigo-400">
              Why Switch to FlowCrisp Social
            </p>
            <h2 className="mt-1 text-3xl font-bold text-zinc-100">
              Replace 3 Subscriptions with 1 AI-Native Tool
            </h2>
          </FadeInUp>

          <FadeInUp>
            <div className="overflow-x-auto rounded-2xl border border-zinc-800 bg-zinc-950/90">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-zinc-800 text-zinc-400">
                    <th className="px-5 py-4 font-semibold">Capability</th>
                    <th className="px-5 py-4 font-bold text-indigo-300">FlowCrisp Social</th>
                    <th className="px-5 py-4 font-semibold">Traditional Schedulers</th>
                    <th className="px-5 py-4 font-semibold">Standalone Comment Tools</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/70">
                  {[
                    ["IG Reels + FB + YT Shorts Scheduling", true, true, false],
                    ["Unified Comments Reader + JSON Export", true, false, true],
                    ["YouTube Video & Channel Explorer (Official API v3, Web Dashboard)", true, false, false],
                    ["Native Streamable MCP Server (18 IG/FB Social Tools)", true, false, false],
                    ["REST /v2 API Included on Free & Pro (IG/FB)", true, false, false],
                  ].map(([label, fc, sched, seo]) => (
                    <tr key={String(label)} className="hover:bg-zinc-900/40">
                      <td className="px-5 py-3.5 font-medium text-zinc-200">{label}</td>
                      <td className="px-5 py-3.5">
                        {fc ? (
                          <span className="inline-flex items-center gap-1 font-semibold text-emerald-400">
                            <Check className="h-4 w-4" /> Included
                          </span>
                        ) : (
                          <X className="h-4 w-4 text-zinc-600" />
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-zinc-400">
                        {sched ? (
                          <Check className="h-4 w-4 text-zinc-400" />
                        ) : (
                          <X className="h-4 w-4 text-zinc-600" />
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-zinc-400">
                        {seo ? (
                          <Check className="h-4 w-4 text-zinc-400" />
                        ) : (
                          <X className="h-4 w-4 text-zinc-600" />
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </FadeInUp>
        </div>
      </section>

      {/* MCP TOOLS + FAQ */}
      <section className="mx-auto max-w-6xl px-5 py-20 space-y-20">
        <FadeInUp className="rounded-3xl on-ink bg-ink p-8 sm:p-12">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-8">
            <div className="max-w-xl">
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-indigo-300">
                <Bot className="h-4 w-4" /> Built for Instagram &amp; Facebook Automation
              </p>
              <h2 className="mt-1 text-2xl sm:text-3xl font-bold text-zinc-100">
                18 Live IG &amp; FB Social MCP Tools Ready Out of the Box
              </h2>
              <p className="mt-2 text-xs text-zinc-400">
                Note: YouTube uploads, scheduling, analytics, and comments are strictly first-party
                web-dashboard features and are excluded from MCP and external REST API access.
              </p>
              <div className="mt-5 flex flex-wrap gap-2">
                {SOCIAL_MCP_TOOLS.map((tool) => (
                  <code
                    key={tool}
                    className="rounded-lg border border-indigo-500/25 bg-zinc-950/90 px-2.5 py-1 text-2xs text-indigo-200"
                  >
                    {tool}
                  </code>
                ))}
              </div>
            </div>
            <div className="shrink-0">
              <Link
                href={isLoggedIn ? "/app?tab=compose" : "/signup"}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3.5 text-sm font-semibold text-white shadow-xl shadow-indigo-600/25 hover:bg-indigo-700 transition"
              >
                {isLoggedIn ? "Open FlowCrisp Social" : "Create Free Account"}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </FadeInUp>

        <div className="mx-auto max-w-3xl">
          <FadeInUp className="mb-8 text-center">
            <h2 className="text-2xl sm:text-3xl font-bold text-zinc-100">
              FlowCrisp Social FAQs
            </h2>
          </FadeInUp>
          <FaqAccordion items={SOCIAL_FAQS} />
        </div>
      </section>

      <MarketingFooter />
    </div>
  );
}
