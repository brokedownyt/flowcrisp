"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowRight,
  Bot,
  CalendarClock,
  Check,
  Download,
  Filter,
  Grid,
  MessageSquare,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  TrendingUp,
  X,
} from "lucide-react";
import { MarketingNavbar } from "./MarketingNavbar";
import { MarketingFooter } from "./MarketingFooter";
import {
  AmbientOrbs,
  FadeInUp,
  GlowCard,
  StaggerContainer,
  StaggerItem,
} from "./MotionPrimitives";

type DemoTab = "publisher" | "comments" | "outliers";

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
  "flowcrisp_publish_post",
  "flowcrisp_list_posts",
  "flowcrisp_get_post_status",
  "flowcrisp_delete_post",
  "flowcrisp_youtube_seo_score",
  "flowcrisp_youtube_keyword_research",
  "flowcrisp_youtube_find_outliers",
  "flowcrisp_youtube_channel_audit",
  "flowcrisp_list_account_posts",
  "flowcrisp_get_post_comments",
];

export function SocialLandingClient({ isLoggedIn }: { isLoggedIn: boolean }) {
  const [demoTab, setDemoTab] = useState<DemoTab>("publisher");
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

        <div className="relative mx-auto max-w-6xl px-5 pt-16 pb-20 md:pt-24 md:pb-28">
          <div className="text-center">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              className="mx-auto mb-6 inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-4 py-1.5 text-xs font-medium text-indigo-300"
            >
              <Send className="h-3.5 w-3.5" />
              FlowCrisp Social • IG, FB, YouTube + Comments + Outlier Engine
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.08 }}
              className="mx-auto max-w-4xl text-4xl font-extrabold tracking-tight text-white sm:text-6xl leading-[1.08]"
            >
              Publish Everywhere.{" "}
              <span className="bg-gradient-to-r from-indigo-400 via-sky-300 to-violet-400 bg-clip-text text-transparent">
                Spot Viral Outliers.
              </span>{" "}
              Read Every Comment.
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.16 }}
              className="mx-auto mt-6 max-w-2xl text-base sm:text-lg text-zinc-400 leading-relaxed"
            >
              Replace separate social schedulers, YouTube SEO tools, and comment scrapers with one
              lightning-fast workspace — controllable from our UI or directly by your AI agents via
              11 Social MCP tools.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.24 }}
              className="mt-9 flex flex-wrap items-center justify-center gap-3.5"
            >
              <Link
                href={isLoggedIn ? "/app?tab=compose" : "/signup"}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3.5 text-sm font-semibold text-white shadow-xl shadow-indigo-600/25 hover:bg-indigo-500 transition"
              >
                {isLoggedIn ? "Launch FlowCrisp Social" : "Start Free with Social"}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="#interactive-demo"
                className="inline-flex items-center gap-2 rounded-xl border border-zinc-700 bg-zinc-900/80 px-6 py-3.5 text-sm font-semibold text-zinc-200 hover:bg-zinc-800 transition"
              >
                Try Interactive Demo
              </a>
            </motion.div>
          </div>

          {/* INTERACTIVE PRODUCT DEMO */}
          <motion.div
            id="interactive-demo"
            initial={{ opacity: 0, y: 28 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.3 }}
            className="mt-14"
          >
            <div className="mx-auto flex w-fit flex-wrap items-center justify-center gap-1.5 rounded-2xl border border-zinc-800 bg-zinc-900/80 p-1.5">
              {(
                [
                  { id: "publisher", label: "Multi-Platform Queue", icon: CalendarClock },
                  { id: "comments", label: "Unified Comments Reader", icon: MessageSquare },
                  { id: "outliers", label: "YouTube Outlier Engine", icon: TrendingUp },
                ] as const
              ).map((tab) => {
                const Icon = tab.icon;
                const active = demoTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setDemoTab(tab.id)}
                    className={`relative flex items-center gap-2 rounded-xl px-4 py-2 text-xs sm:text-sm font-semibold transition ${
                      active ? "text-white" : "text-zinc-400 hover:text-zinc-200"
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="social-demo-pill"
                        transition={{ type: "spring", stiffness: 360, damping: 28 }}
                        className="absolute inset-0 rounded-xl bg-indigo-600/25 border border-indigo-500/40"
                      />
                    )}
                    <Icon className="relative z-10 h-3.5 w-3.5 text-indigo-300" />
                    <span className="relative z-10">{tab.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="mt-5 rounded-2xl border border-zinc-800 bg-zinc-900/70 p-5 sm:p-7 shadow-2xl backdrop-blur-xl">
              <AnimatePresence mode="wait">
                {demoTab === "publisher" && (
                  <motion.div
                    key="demo-publisher"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.24 }}
                    className="grid grid-cols-1 gap-6 lg:grid-cols-2 items-center"
                  >
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-bold text-white">
                          Simultaneous Multi-Platform Dispatch
                        </span>
                        <span className="rounded-full bg-indigo-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-300">
                          1-Min Precision Cron
                        </span>
                      </div>
                      <p className="text-xs leading-relaxed text-zinc-400">
                        Upload once, preview in our Thumbnail Grid, and publish natively to
                        Instagram Reels, Facebook Pages, and YouTube Shorts. Temporary media
                        auto-cleans after 7 days.
                      </p>
                      <button
                        type="button"
                        onClick={() => setPublishedNow((v) => !v)}
                        className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-indigo-500 transition"
                      >
                        <Sparkles className="h-3.5 w-3.5" />
                        {publishedNow ? "Reset Simulation" : "Simulate 1-Click Publish"}
                      </button>
                    </div>

                    <div className="space-y-3">
                      {[
                        {
                          name: "Instagram Reels (@brand_hq)",
                          type: "9:16 Video • 1080p",
                          done: "Published via Graph API ✓",
                          queued: "Scheduled • 7:00 PM UTC",
                        },
                        {
                          name: "YouTube Shorts (Main Channel)",
                          type: "Shorts • SEO Tags Applied",
                          done: "Published via YouTube Data v3 ✓",
                          queued: "Scheduled • 7:00 PM UTC",
                        },
                        {
                          name: "Facebook Page (Official)",
                          type: "Native Video + Caption",
                          done: "Published to Feed ✓",
                          queued: "Scheduled • 7:00 PM UTC",
                        },
                      ].map((row, i) => (
                        <motion.div
                          key={row.name}
                          animate={{
                            borderColor: publishedNow
                              ? "rgba(16, 185, 129, 0.45)"
                              : "rgba(39, 39, 42, 1)",
                          }}
                          transition={{ delay: i * 0.1 }}
                          className="flex items-center justify-between rounded-xl border bg-zinc-950/90 px-4 py-3"
                        >
                          <div>
                            <div className="text-xs font-semibold text-white">{row.name}</div>
                            <div className="text-[11px] text-zinc-500">{row.type}</div>
                          </div>
                          <span
                            className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                              publishedNow
                                ? "bg-emerald-500/15 text-emerald-300"
                                : "bg-zinc-800 text-zinc-300"
                            }`}
                          >
                            {publishedNow ? row.done : row.queued}
                          </span>
                        </motion.div>
                      ))}
                    </div>
                  </motion.div>
                )}

                {demoTab === "comments" && (
                  <motion.div
                    key="demo-comments"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.24 }}
                    className="grid grid-cols-1 gap-6 lg:grid-cols-3"
                  >
                    <div className="lg:col-span-2 space-y-2.5">
                      <div className="flex items-center justify-between text-xs text-zinc-400">
                        <span>Click comments to select for video shoutout export:</span>
                        <span className="font-semibold text-indigo-300">
                          {selectedComments.length} selected
                        </span>
                      </div>
                      {DEMO_COMMENTS.map((c) => {
                        const checked = selectedComments.includes(c.id);
                        return (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => toggleComment(c.id)}
                            className={`w-full text-left rounded-xl border p-3.5 transition ${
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
                                <span className="font-semibold text-white">{c.author}</span>
                                <span className="rounded bg-zinc-800 px-1.5 py-0.5 text-[10px] text-zinc-300">
                                  {c.platform}
                                </span>
                              </div>
                              <span className="text-[11px] text-zinc-400">{c.likes} likes</span>
                            </div>
                            <p className="mt-1.5 pl-6 text-xs text-zinc-300">{c.text}</p>
                          </button>
                        );
                      })}
                    </div>

                    <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-4 flex flex-col justify-between">
                      <div>
                        <div className="flex items-center justify-between text-xs font-semibold text-white">
                          <span>Live JSON Export</span>
                          <Download className="h-3.5 w-3.5 text-indigo-400" />
                        </div>
                        <pre className="mt-3 max-h-48 overflow-auto rounded-lg bg-black/60 p-3 text-[10px] text-emerald-300">
                          {JSON.stringify(
                            DEMO_COMMENTS.filter((c) => selectedComments.includes(c.id)).map(
                              ({ platform, author, text }) => ({ platform, author, text })
                            ),
                            null,
                            2
                          )}
                        </pre>
                      </div>
                      <p className="mt-3 text-[11px] text-zinc-500">
                        Built for Q&amp;A creators, riddle channels &amp; AI comment workflows via{" "}
                        <code className="text-indigo-300">/v2/comments</code>.
                      </p>
                    </div>
                  </motion.div>
                )}

                {demoTab === "outliers" && (
                  <motion.div
                    key="demo-outliers"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.24 }}
                    className="space-y-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-2">
                        {["All", "Long-Form", "Shorts", "Under 30d"].map((f) => (
                          <button
                            key={f}
                            type="button"
                            onClick={() => setOutlierFilter(f)}
                            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition border ${
                              outlierFilter === f
                                ? "border-sky-500/50 bg-sky-500/15 text-sky-200"
                                : "border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-white"
                            }`}
                          >
                            {f}
                          </button>
                        ))}
                      </div>
                      <span className="text-[11px] text-zinc-400">
                        8 Precision Filters • 12h SQLite Cache • Daily Quota Guard
                      </span>
                    </div>

                    <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                      {filteredOutliers.map((item) => (
                        <div
                          key={item.title}
                          className="rounded-xl border border-zinc-800 bg-zinc-950/90 p-4"
                        >
                          <div className="flex items-center justify-between">
                            <span className="rounded-full bg-sky-500/15 border border-sky-500/30 px-2.5 py-0.5 text-[11px] font-bold text-sky-300">
                              {item.score} Outlier
                            </span>
                            <span className="text-[11px] text-zinc-500">{item.tag}</span>
                          </div>
                          <h4 className="mt-3 text-sm font-bold text-white leading-snug">
                            {item.title}
                          </h4>
                          <div className="mt-3 flex items-center justify-between border-t border-zinc-800/80 pt-2.5 text-[11px] text-zinc-400">
                            <span>{item.channel}</span>
                            <span className="text-zinc-200 font-medium">
                              {item.views} views • {item.subs} subs
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        </div>
      </section>

      {/* FEATURE BENTO GRID */}
      <section className="mx-auto max-w-6xl px-5 py-20">
        <FadeInUp className="mb-12 text-center">
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-400">
            Engineered for Creators &amp; Agencies
          </p>
          <h2 className="mt-1 text-3xl sm:text-4xl font-bold text-white">
            Everything You Need to Research, Publish &amp; Engage
          </h2>
        </FadeInUp>

        <StaggerContainer className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {[
            {
              icon: Grid,
              title: "Visual Thumbnail Preview Grid",
              desc: "Inspect your scheduled Reels, Shorts, and carousels in a crisp grid before they go live.",
            },
            {
              icon: MessageSquare,
              title: "Unified Comments Reader",
              desc: "Search, sort, multi-select, and export YouTube, Instagram & Facebook comments in JSON or plain text.",
            },
            {
              icon: Filter,
              title: "8-Filter Outlier Research",
              desc: "Filter by view velocity, channel size, duration, publish window & outlier ratio — backed by 12h SQLite caching.",
            },
            {
              icon: Trash2,
              title: "7-Day Upload Auto-Cleanup",
              desc: "Keep storage lean and fast with automated cleanup of published temporary media files.",
            },
            {
              icon: ShieldCheck,
              title: "Daily Quota Guard & History",
              desc: "Never burn your YouTube API quota unexpectedly. Every research scan is saved to persistent history.",
            },
            {
              icon: Bot,
              title: "11 Native Social MCP Tools",
              desc: "Let Claude, Cursor, ChatGPT or n8n schedule posts, audit channels, and pull comments automatically.",
            },
          ].map((feat) => {
            const Icon = feat.icon;
            return (
              <StaggerItem key={feat.title}>
                <GlowCard accent="indigo" className="h-full p-6">
                  <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl border border-indigo-500/30 bg-indigo-500/15 text-indigo-300">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-base font-bold text-white">{feat.title}</h3>
                  <p className="mt-2 text-xs leading-relaxed text-zinc-400">{feat.desc}</p>
                </GlowCard>
              </StaggerItem>
            );
          })}
        </StaggerContainer>
      </section>

      {/* COMPARISON TABLE */}
      <section className="border-y border-zinc-800/80 bg-zinc-900/30 py-20 px-5">
        <div className="mx-auto max-w-5xl">
          <FadeInUp className="mb-10 text-center">
            <p className="text-xs font-semibold uppercase tracking-wider text-indigo-400">
              Why Switch to FlowCrisp Social
            </p>
            <h2 className="mt-1 text-3xl font-bold text-white">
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
                    <th className="px-5 py-4 font-semibold">Standalone YT SEO Tools</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/70">
                  {[
                    ["IG Reels + FB + YT Shorts Scheduling", true, true, false],
                    ["Unified Comments Reader + JSON Export", true, false, false],
                    ["YouTube Outlier Engine (8 Filters + Cache)", true, false, true],
                    ["Native Streamable MCP Server (11 Tools)", true, false, false],
                    ["REST /v2 API Included on Free & Pro", true, false, false],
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

      {/* MCP TOOLS CLOUD */}
      <section className="mx-auto max-w-6xl px-5 py-20">
        <FadeInUp className="rounded-3xl border border-indigo-500/30 bg-gradient-to-br from-indigo-600/15 via-zinc-900 to-zinc-950 p-8 sm:p-12">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-8">
            <div className="max-w-xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-indigo-300">
                Built for Autonomous Agents
              </p>
              <h2 className="mt-1 text-2xl sm:text-3xl font-bold text-white">
                11 Live Social MCP Tools Ready Out of the Box
              </h2>
              <p className="mt-2 text-sm text-zinc-400">
                Connect <code className="text-indigo-300">https://flowcrisp.com/api/mcp</code> to
                Claude, ChatGPT, Cursor, or Antigravity and let your AI research outliers, audit
                channels, read viewer comments, and publish posts.
              </p>
              <div className="mt-5 flex flex-wrap gap-2">
                {SOCIAL_MCP_TOOLS.map((tool) => (
                  <code
                    key={tool}
                    className="rounded-lg border border-indigo-500/25 bg-zinc-950/90 px-2.5 py-1 text-[11px] text-indigo-200"
                  >
                    {tool}
                  </code>
                ))}
              </div>
            </div>

            <div className="shrink-0">
              <Link
                href={isLoggedIn ? "/app?tab=compose" : "/signup"}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3.5 text-sm font-semibold text-white shadow-xl shadow-indigo-600/25 hover:bg-indigo-500 transition"
              >
                {isLoggedIn ? "Open FlowCrisp Social" : "Create Free Account"}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </FadeInUp>
      </section>

      <MarketingFooter />
    </div>
  );
}
