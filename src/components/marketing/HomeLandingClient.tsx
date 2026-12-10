"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowRight,
  Bot,
  Check,
  CheckCheck,
  Copy,
  Globe,
  HelpCircle,
  KeyRound,
  Layers,
  Lightbulb,
  MessageCircle,
  Rocket,
  Send,
  ShieldCheck,
  Sparkles,
  Terminal,
  TrendingUp,
  Webhook,
} from "lucide-react";
import type { PlanDefinition } from "@/lib/plans";
import { MarketingNavbar } from "./MarketingNavbar";
import { MarketingFooter } from "./MarketingFooter";
import {
  AmbientOrbs,
  FadeInUp,
  GlowCard,
  StaggerContainer,
  StaggerItem,
} from "./MotionPrimitives";

type SuiteTab = "social" | "whatsapp" | "carousel";

const MARQUEE_ITEMS = [
  "Instagram Graph API",
  "YouTube Data v3",
  "Meta WhatsApp Cloud API v22.0",
  "WhatsApp Coexistence Mode",
  "0% Per-Message Markup",
  "25 Unified MCP Tools",
  "Claude & Cursor Native",
  "ChatGPT OpenAPI Actions",
  "Unified Comments Reader",
  "YouTube Outlier Engine",
  "1080px Canvas Carousel Studio",
  "Google Sheets CRM Forwarder",
];

const MCP_SCENARIOS = [
  {
    id: "social",
    label: "Publish Reel + Short",
    prompt:
      "Schedule my launch video to Instagram Reels & YouTube Shorts for tomorrow at 7 PM and pull top comments.",
    tool: "flowcrisp_publish_post",
    response: `{
  "status": "scheduled",
  "platforms": ["instagram_reels", "youtube_shorts"],
  "scheduled_at": "2026-12-10T19:00:00Z",
  "post_id": "fc_post_9a82f1"
}`,
  },
  {
    id: "whatsapp",
    label: "Send WhatsApp Template",
    prompt:
      "Send the order_confirmation template via Official Cloud API to +1 415 555 0192 with 0% markup.",
    tool: "flowcrisp_wa_send_template",
    response: `{
  "status": "sent",
  "wamid": "wamid.HBgLMTQxNTU1NTAxOTI=",
  "markup_fee": "$0.00 (Direct Meta Rate)",
  "coexistence": true
}`,
  },
  {
    id: "carousel",
    label: "Generate 7-Slide Carousel",
    prompt:
      "Turn my latest YouTube video into a 7-slide Midnight Neon 1080px carousel and queue it to Instagram.",
    tool: "flowcrisp_carousel_generate",
    response: `{
  "carousel_id": "fc_car_44e1c",
  "theme": "midnight_neon",
  "slides": 7,
  "resolution": "1080x1350",
  "ready_for_social": true
}`,
  },
  {
    id: "support",
    label: "Demand a New Tool",
    prompt:
      "Submit a new tool demand on FlowCrisp for an AI LinkedIn Outreach & Lead Finder app.",
    tool: "flowcrisp_submit_support_request",
    response: `{
  "submitted": true,
  "type": "new_tool",
  "boardUrl": "https://flowcrisp.com/support",
  "status": "open"
}`,
  },
];

export function HomeLandingClient({
  isLoggedIn,
  plans,
}: {
  isLoggedIn: boolean;
  plans: PlanDefinition[];
}) {
  const [activeSuite, setActiveSuite] = useState<SuiteTab>("social");
  const [activeMcp, setActiveMcp] = useState(0);
  const [currency, setCurrency] = useState<"USD" | "INR">("USD");
  const [copied, setCopied] = useState(false);

  const mcpSnippet = `{
  "mcpServers": {
    "flowcrisp": {
      "url": "https://flowcrisp.com/api/mcp",
      "headers": {
        "Authorization": "Bearer fc_live_YOUR_API_KEY"
      }
    }
  }
}`;

  const copyMcp = () => {
    navigator.clipboard?.writeText(mcpSnippet);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      <MarketingNavbar isLoggedIn={isLoggedIn} />

      {/* CINEMATIC HERO */}
      <section className="relative overflow-hidden border-b border-zinc-800/80">
        <AmbientOrbs variant="suite" />

        {/* Subtle Top Spotlight Beam */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-1/2 h-[380px] w-[780px] -translate-x-1/2 rounded-full bg-gradient-to-b from-indigo-500/20 via-violet-500/10 to-transparent blur-3xl"
        />

        <div className="relative mx-auto max-w-6xl px-5 pt-14 pb-20 md:pt-24 md:pb-28">
          <div className="text-center">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              className="mx-auto mb-6 inline-flex items-center gap-2.5 rounded-full border border-zinc-700/80 bg-zinc-900/80 px-4 py-1.5 text-xs font-medium text-zinc-200 shadow-lg backdrop-blur-md"
            >
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
              </span>
              3 Live AI Apps • 25 Unified MCP Tools • 0% WhatsApp Markup
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.08 }}
              className="mx-auto max-w-5xl text-4xl font-black tracking-tight text-white sm:text-6xl lg:text-7xl leading-[1.04]"
            >
              The AI-Native Operating System for{" "}
              <span className="bg-gradient-to-r from-indigo-400 via-emerald-300 to-fuchsia-400 bg-clip-text text-transparent">
                Growth &amp; Automation
              </span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.16 }}
              className="mx-auto mt-6 max-w-2xl text-base sm:text-lg text-zinc-400 leading-relaxed"
            >
              Run <strong className="text-zinc-100">FlowCrisp Social</strong> (IG, FB, YouTube +
              Outliers + Comments), <strong className="text-zinc-100">FlowCrisp WhatsApp</strong>{" "}
              (Official Cloud API v22.0 with 0% markup), and{" "}
              <strong className="text-zinc-100">AI Carousel Studio</strong> — from one sleek
              workspace or directly inside <strong className="text-zinc-100">Claude, ChatGPT &amp; Cursor</strong>.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.24 }}
              className="mt-9 flex flex-wrap items-center justify-center gap-3.5"
            >
              <Link
                href={isLoggedIn ? "/app" : "/signup"}
                className="inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3.5 text-sm font-bold text-zinc-950 shadow-xl shadow-white/10 hover:bg-zinc-200 transition"
              >
                {isLoggedIn ? "Open FlowCrisp Workspace" : "Start Free in 30 Seconds"}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="#apps"
                className="inline-flex items-center gap-2 rounded-xl border border-zinc-700/90 bg-zinc-900/80 px-6 py-3.5 text-sm font-semibold text-zinc-100 hover:bg-zinc-800 transition backdrop-blur-sm"
              >
                Explore All 3 Live Apps
              </a>
              <Link
                href="/support?type=new_tool"
                className="inline-flex items-center gap-2 rounded-xl border border-indigo-500/30 bg-indigo-500/10 px-5 py-3.5 text-sm font-semibold text-indigo-200 hover:bg-indigo-500/20 transition"
              >
                <Rocket className="h-4 w-4" />
                Demand a Tool
              </Link>
            </motion.div>
          </div>

          {/* FULL-SCALE INTERACTIVE COMMAND CENTER MOCKUP */}
          <motion.div
            initial={{ opacity: 0, y: 32 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.3 }}
            className="mt-14"
          >
            <div className="rounded-3xl border border-zinc-800/90 bg-zinc-900/75 p-2 sm:p-3 shadow-[0_24px_90px_rgba(0,0,0,0.65)] backdrop-blur-2xl">
              <div className="overflow-hidden rounded-2xl border border-zinc-800/80 bg-zinc-950">
                {/* Window Chrome */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800/80 bg-zinc-900/60 px-4 py-3">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-rose-500/80" />
                    <span className="h-2.5 w-2.5 rounded-full bg-amber-500/80" />
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-500/80" />
                    <span className="ml-2 rounded-md border border-zinc-800 bg-zinc-950 px-2.5 py-0.5 font-mono text-[11px] text-zinc-400">
                      flowcrisp.com/app
                    </span>
                  </div>

                  {/* App Switcher Pills */}
                  <div className="flex items-center gap-1 rounded-xl border border-zinc-800 bg-zinc-950 p-1">
                    {(
                      [
                        { id: "social", label: "Social", icon: Send, dot: "bg-indigo-400" },
                        {
                          id: "whatsapp",
                          label: "WhatsApp",
                          icon: MessageCircle,
                          dot: "bg-emerald-400",
                        },
                        {
                          id: "carousel",
                          label: "Carousel",
                          icon: Layers,
                          dot: "bg-fuchsia-400",
                        },
                      ] as const
                    ).map((tab) => {
                      const Icon = tab.icon;
                      const active = activeSuite === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setActiveSuite(tab.id)}
                          className={`relative flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                            active ? "text-white" : "text-zinc-400 hover:text-zinc-200"
                          }`}
                        >
                          {active && (
                            <motion.span
                              layoutId="command-center-pill"
                              transition={{ type: "spring", stiffness: 360, damping: 28 }}
                              className="absolute inset-0 rounded-lg bg-zinc-800 border border-zinc-700"
                            />
                          )}
                          <span className={`relative z-10 h-1.5 w-1.5 rounded-full ${tab.dot}`} />
                          <Icon className="relative z-10 h-3.5 w-3.5" />
                          <span className="relative z-10">{tab.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  <Link
                    href={`/${activeSuite}`}
                    className="hidden sm:inline-flex items-center gap-1 text-xs font-semibold text-indigo-300 hover:text-indigo-200"
                  >
                    Deep Dive <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>

                {/* Inner Workspace Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-12">
                  {/* Left Mini Sidebar */}
                  <div className="hidden lg:flex lg:col-span-3 flex-col justify-between border-r border-zinc-800/80 bg-zinc-900/30 p-4">
                    <div className="space-y-1.5">
                      <div className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                        Live Apps
                      </div>
                      {(
                        [
                          {
                            id: "social",
                            label: "FlowCrisp Social",
                            sub: "11 MCP Tools",
                            icon: Send,
                            color: "text-indigo-400",
                          },
                          {
                            id: "whatsapp",
                            label: "FlowCrisp WhatsApp",
                            sub: "0% Markup • v22.0",
                            icon: MessageCircle,
                            color: "text-emerald-400",
                          },
                          {
                            id: "carousel",
                            label: "AI Carousel Studio",
                            sub: "6 Themes • 1080px",
                            icon: Layers,
                            color: "text-fuchsia-400",
                          },
                        ] as const
                      ).map((nav) => {
                        const Icon = nav.icon;
                        const active = activeSuite === nav.id;
                        return (
                          <button
                            key={nav.id}
                            type="button"
                            onClick={() => setActiveSuite(nav.id)}
                            className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition ${
                              active
                                ? "bg-zinc-800/90 text-white border border-zinc-700/70"
                                : "text-zinc-400 hover:bg-zinc-900 hover:text-zinc-200"
                            }`}
                          >
                            <Icon className={`h-4 w-4 shrink-0 ${nav.color}`} />
                            <div>
                              <div className="text-xs font-semibold">{nav.label}</div>
                              <div className="text-[10px] text-zinc-500">{nav.sub}</div>
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    <div className="mt-6 rounded-xl border border-zinc-800 bg-zinc-950/80 p-3 text-[11px]">
                      <div className="flex items-center justify-between text-zinc-300 font-semibold">
                        <span>MCP Server</span>
                        <span className="text-emerald-400">● Online</span>
                      </div>
                      <p className="mt-1 text-zinc-500">25 tools exposed on /api/mcp</p>
                    </div>
                  </div>

                  {/* Right Dynamic Interactive Stage */}
                  <div className="lg:col-span-9 p-5 sm:p-6 min-h-[300px]">
                    <AnimatePresence mode="wait">
                      {activeSuite === "social" && (
                        <motion.div
                          key="stage-social"
                          initial={{ opacity: 0, y: 12 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -12 }}
                          transition={{ duration: 0.25 }}
                          className="grid grid-cols-1 gap-4 md:grid-cols-2"
                        >
                          {/* Multi-Platform Publish Queue */}
                          <div className="rounded-2xl border border-indigo-500/25 bg-zinc-900/60 p-4">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-bold text-white">
                                Multi-Platform Auto-Scheduler
                              </span>
                              <span className="rounded-full bg-indigo-500/15 px-2 py-0.5 text-[10px] font-semibold text-indigo-300">
                                1-Min Cron
                              </span>
                            </div>
                            <div className="mt-3.5 space-y-2.5 text-xs">
                              {[
                                {
                                  name: "Instagram Reels",
                                  meta: "9:16 • Auto-published",
                                  status: "LIVE ✓",
                                  pill: "bg-emerald-500/15 text-emerald-300",
                                },
                                {
                                  name: "YouTube Shorts",
                                  meta: "SEO tags + Thumbnail Grid",
                                  status: "7:00 PM",
                                  pill: "bg-indigo-500/15 text-indigo-300",
                                },
                                {
                                  name: "Facebook Page",
                                  meta: "Cross-posted natively",
                                  status: "QUEUED",
                                  pill: "bg-amber-500/15 text-amber-300",
                                },
                              ].map((row) => (
                                <div
                                  key={row.name}
                                  className="flex items-center justify-between rounded-xl border border-zinc-800 bg-zinc-950/90 px-3 py-2.5"
                                >
                                  <div>
                                    <div className="font-semibold text-zinc-100">{row.name}</div>
                                    <div className="text-[10px] text-zinc-500">{row.meta}</div>
                                  </div>
                                  <span
                                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${row.pill}`}
                                  >
                                    {row.status}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>

                          {/* Outlier Velocity + Comments */}
                          <div className="space-y-4">
                            <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4">
                              <div className="flex items-center justify-between">
                                <span className="text-xs font-bold text-white">
                                  YouTube Pro Outlier Velocity
                                </span>
                                <TrendingUp className="h-4 w-4 text-sky-400" />
                              </div>
                              <div className="mt-3 flex items-end gap-2 h-20">
                                {[35, 52, 44, 68, 92, 78, 100].map((h, i) => (
                                  <motion.div
                                    key={i}
                                    initial={{ height: 0 }}
                                    animate={{ height: `${h}%` }}
                                    transition={{ duration: 0.5, delay: i * 0.05 }}
                                    className={`flex-1 rounded-t-md ${
                                      i >= 4
                                        ? "bg-gradient-to-t from-indigo-600 to-sky-400"
                                        : "bg-zinc-800"
                                    }`}
                                  />
                                ))}
                              </div>
                              <div className="mt-2 flex items-center justify-between text-[11px] text-zinc-400">
                                <span>9.4x Outlier Detected</span>
                                <span className="text-sky-300 font-semibold">8 Precision Filters</span>
                              </div>
                            </div>

                            <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-3.5 text-xs">
                              <div className="flex items-center justify-between">
                                <span className="font-bold text-white">Unified Comments Reader</span>
                                <span className="text-[10px] text-indigo-300">YT + IG + FB</span>
                              </div>
                              <p className="mt-1.5 text-[11px] text-zinc-300">
                                <span className="font-semibold text-indigo-300">@creator_pro:</span>{" "}
                                &ldquo;Multi-selected 35 comments and exported JSON in 1 click!&rdquo;
                              </p>
                            </div>
                          </div>
                        </motion.div>
                      )}

                      {activeSuite === "whatsapp" && (
                        <motion.div
                          key="stage-whatsapp"
                          initial={{ opacity: 0, y: 12 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -12 }}
                          transition={{ duration: 0.25 }}
                          className="grid grid-cols-1 gap-4 md:grid-cols-2"
                        >
                          {/* Live Chat & Coexistence */}
                          <div className="rounded-2xl border border-emerald-500/30 bg-zinc-900/60 p-4 flex flex-col justify-between">
                            <div>
                              <div className="flex items-center justify-between border-b border-zinc-800 pb-2.5">
                                <span className="text-xs font-bold text-white">
                                  Cloud API v22.0 + Coexistence
                                </span>
                                <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                                  0% MARKUP
                                </span>
                              </div>
                              <div className="mt-3 space-y-2.5 text-[11px]">
                                <div className="w-fit rounded-xl rounded-tl-none bg-zinc-800 px-3 py-2 text-zinc-200">
                                  Customer: &ldquo;Send your wholesale catalog&rdquo;
                                </div>
                                <div className="ml-auto w-fit rounded-xl rounded-tr-none border border-emerald-500/35 bg-emerald-600/20 px-3 py-2 text-emerald-100">
                                  24h Auto-Reply: Sent PDF catalog + live quote link!{" "}
                                  <CheckCheck className="inline h-3 w-3 text-sky-400" />
                                </div>
                              </div>
                            </div>
                            <div className="mt-3 flex items-center justify-between text-[11px] text-zinc-400 border-t border-zinc-800/80 pt-2.5">
                              <span>Auto STOP Opt-Out Guard</span>
                              <span className="text-emerald-300 font-semibold">Active ✓</span>
                            </div>
                          </div>

                          {/* Webhook + Savings */}
                          <div className="space-y-4">
                            <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4">
                              <div className="flex items-center justify-between text-xs font-bold text-white">
                                <span className="flex items-center gap-1.5">
                                  <Webhook className="h-3.5 w-3.5 text-emerald-400" />
                                  CRM Webhook Forwarder
                                </span>
                                <span className="font-mono text-[10px] text-emerald-400">200 OK</span>
                              </div>
                              <div className="mt-3 space-y-1.5 font-mono text-[11px] text-zinc-300">
                                <div className="text-emerald-400">✓ X-Hub-Signature-256 verified</div>
                                <div>→ 302-safe push to Google Sheets</div>
                                <div className="text-zinc-500">→ Status: sent → delivered → read</div>
                              </div>
                            </div>

                            <div className="rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-4 text-xs">
                              <div className="font-bold text-emerald-200">
                                Keep Your WhatsApp Business App
                              </div>
                              <p className="mt-1 text-[11px] text-zinc-400">
                                1-Click Meta Embedded Signup with Coexistence lets your team reply
                                on mobile while FlowCrisp automates API templates.
                              </p>
                            </div>
                          </div>
                        </motion.div>
                      )}

                      {activeSuite === "carousel" && (
                        <motion.div
                          key="stage-carousel"
                          initial={{ opacity: 0, y: 12 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -12 }}
                          transition={{ duration: 0.25 }}
                          className="grid grid-cols-1 gap-4 md:grid-cols-3"
                        >
                          {[
                            {
                              num: "01 / HOOK",
                              title: "Turn 1 YouTube Link into 7 Slides",
                              bg: "from-fuchsia-600/30 via-purple-950 to-zinc-950 border-fuchsia-500/40",
                            },
                            {
                              num: "02 / DESIGN",
                              title: "6 Pro Themes + Sticky Split Editor",
                              bg: "from-indigo-600/30 via-slate-950 to-zinc-950 border-indigo-500/40",
                            },
                            {
                              num: "03 / PUBLISH",
                              title: "1080px PNG Export & 1-Click Social",
                              bg: "from-amber-500/25 via-rose-950 to-zinc-950 border-amber-500/40",
                            },
                          ].map((card, i) => (
                            <motion.div
                              key={card.num}
                              whileHover={{ y: -6, scale: 1.02 }}
                              transition={{ type: "spring", stiffness: 320, damping: 22 }}
                              className={`flex min-h-[210px] flex-col justify-between rounded-2xl border bg-gradient-to-br p-5 ${card.bg}`}
                            >
                              <div className="flex items-center justify-between text-[10px] font-bold tracking-widest text-zinc-300">
                                <span>{card.num}</span>
                                <span>1080×1350</span>
                              </div>
                              <h4 className="text-lg font-extrabold leading-snug text-white">
                                {card.title}
                              </h4>
                              <div className="flex items-center justify-between border-t border-white/10 pt-2.5 text-[10px] text-zinc-400">
                                <span>@yourbrand</span>
                                <span>Slide 0{i + 1} →</span>
                              </div>
                            </motion.div>
                          ))}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* INFINITE CAPABILITY MARQUEE */}
      <section className="overflow-hidden border-b border-zinc-800/80 bg-zinc-900/30 py-4">
        <div className="relative flex overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_10%,black_90%,transparent)]">
          <div className="animate-flowcrisp-marquee flex items-center gap-3">
            {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((item, idx) => (
              <span
                key={`${item}-${idx}`}
                className="inline-flex items-center gap-2 whitespace-nowrap rounded-full border border-zinc-800 bg-zinc-950/90 px-4 py-1.5 text-xs font-medium text-zinc-300"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-indigo-400" />
                {item}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* 3 LIVE APPS DEEP SHOWCASE (ZERO COMING SOON) */}
      <section id="apps" className="mx-auto max-w-6xl px-5 py-20 md:py-24">
        <FadeInUp className="mb-12 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-indigo-400">
              100% Live Today on flowcrisp.com
            </p>
            <h2 className="mt-1 text-3xl sm:text-4xl font-extrabold text-white">
              Three Flagship Apps. Zero Bloat.
            </h2>
          </div>
          <p className="max-w-md text-sm text-zinc-400">
            Everything listed here is live, battle-tested, and controllable via our dashboard, REST
            API, and 25-tool MCP Server.
          </p>
        </FadeInUp>

        <StaggerContainer className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {/* App 1: Social */}
          <StaggerItem>
            <GlowCard
              accent="indigo"
              className="flex h-full flex-col justify-between bg-gradient-to-b from-indigo-500/12 via-zinc-900/80 to-zinc-950 p-6"
            >
              <div>
                <div className="mb-5 flex items-center justify-between">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-indigo-500/35 bg-indigo-500/15 text-indigo-300">
                    <Send className="h-5 w-5" />
                  </div>
                  <span className="rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold text-emerald-300">
                    LIVE • 11 MCP TOOLS
                  </span>
                </div>
                <h3 className="text-xl font-extrabold text-white">FlowCrisp Social</h3>
                <p className="mt-2 text-sm leading-relaxed text-zinc-400">
                  Publish &amp; schedule to Instagram, Facebook &amp; YouTube, read &amp; export
                  comments across platforms, and uncover viral YouTube outliers.
                </p>
                <ul className="mt-5 space-y-2.5 text-xs text-zinc-300">
                  {[
                    "IG Reels, FB Pages & YouTube Shorts",
                    "Unified Comments Reader + JSON/Text Export",
                    "YouTube Outlier Engine (8 Filters + 12h Cache)",
                    "Thumbnail Preview Grid & 7-Day Auto-Cleanup",
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-indigo-400" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="mt-7 flex items-center justify-between border-t border-zinc-800/80 pt-4">
                <Link
                  href="/social"
                  className="inline-flex items-center gap-1.5 text-sm font-bold text-indigo-300 hover:text-indigo-200 transition"
                >
                  Explore Social <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href={isLoggedIn ? "/app?tab=compose" : "/signup"}
                  className="rounded-lg bg-indigo-500/15 px-3 py-1.5 text-xs font-semibold text-indigo-200 hover:bg-indigo-500/25 transition"
                >
                  Launch
                </Link>
              </div>
            </GlowCard>
          </StaggerItem>

          {/* App 2: WhatsApp */}
          <StaggerItem>
            <GlowCard
              accent="emerald"
              className="flex h-full flex-col justify-between bg-gradient-to-b from-emerald-500/12 via-zinc-900/80 to-zinc-950 p-6"
            >
              <div>
                <div className="mb-5 flex items-center justify-between">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-emerald-500/35 bg-emerald-500/15 text-emerald-300">
                    <MessageCircle className="h-5 w-5" />
                  </div>
                  <span className="rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold text-emerald-300">
                    LIVE • 0% MARKUP
                  </span>
                </div>
                <h3 className="text-xl font-extrabold text-white">FlowCrisp WhatsApp</h3>
                <p className="mt-2 text-sm leading-relaxed text-zinc-400">
                  Official Meta WhatsApp Cloud API v22.0 + Coexistence with zero per-message markup.
                  Templates, 24h auto-replies, STOP opt-out guard &amp; CRM webhooks.
                </p>
                <ul className="mt-5 space-y-2.5 text-xs text-zinc-300">
                  {[
                    "Direct Meta Rates — 0% Per-Message Markup",
                    "1-Click Meta Embedded Signup + Coexistence",
                    "24h Free-Window Keyword Auto-Replies",
                    "HTTP 302-Safe Google Sheets CRM Forwarder",
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="mt-7 flex items-center justify-between border-t border-zinc-800/80 pt-4">
                <Link
                  href="/whatsapp"
                  className="inline-flex items-center gap-1.5 text-sm font-bold text-emerald-300 hover:text-emerald-200 transition"
                >
                  Explore WhatsApp <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href={isLoggedIn ? "/app?tab=whatsapp" : "/signup"}
                  className="rounded-lg bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/25 transition"
                >
                  Launch
                </Link>
              </div>
            </GlowCard>
          </StaggerItem>

          {/* App 3: Carousel Studio */}
          <StaggerItem>
            <GlowCard
              accent="fuchsia"
              className="flex h-full flex-col justify-between bg-gradient-to-b from-fuchsia-500/12 via-zinc-900/80 to-zinc-950 p-6"
            >
              <div>
                <div className="mb-5 flex items-center justify-between">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-fuchsia-500/35 bg-fuchsia-500/15 text-fuchsia-300">
                    <Layers className="h-5 w-5" />
                  </div>
                  <span className="rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold text-emerald-300">
                    LIVE • 5 MCP TOOLS
                  </span>
                </div>
                <h3 className="text-xl font-extrabold text-white">AI Carousel Studio</h3>
                <p className="mt-2 text-sm leading-relaxed text-zinc-400">
                  Turn any prompt or YouTube video into crisp 1080px carousels with 6 curated pro
                  themes, sticky split-screen editing &amp; 1-click social publishing.
                </p>
                <ul className="mt-5 space-y-2.5 text-xs text-zinc-300">
                  {[
                    "Prompt or YouTube URL → Complete Slide Deck",
                    "6 Visual Themes + Live Split-Screen Editor",
                    "1080px High-Res Canvas PNG Export",
                    "1-Click Dispatch Straight to FlowCrisp Social",
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-fuchsia-400" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="mt-7 flex items-center justify-between border-t border-zinc-800/80 pt-4">
                <Link
                  href="/carousel"
                  className="inline-flex items-center gap-1.5 text-sm font-bold text-fuchsia-300 hover:text-fuchsia-200 transition"
                >
                  Explore Carousel <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href={isLoggedIn ? "/app?tab=carousel" : "/signup"}
                  className="rounded-lg bg-fuchsia-500/15 px-3 py-1.5 text-xs font-semibold text-fuchsia-200 hover:bg-fuchsia-500/25 transition"
                >
                  Launch
                </Link>
              </div>
            </GlowCard>
          </StaggerItem>
        </StaggerContainer>
      </section>

      {/* CONSOLIDATE & SAVE SECTION */}
      <section className="border-y border-zinc-800/80 bg-zinc-900/30 py-20 px-5">
        <div className="mx-auto max-w-6xl">
          <FadeInUp className="mb-12 text-center">
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
              Replace 5 Disconnected Subscriptions
            </p>
            <h2 className="mt-1 text-3xl sm:text-4xl font-extrabold text-white">
              One Login. One Bill. Zero Message Markup.
            </h2>
          </FadeInUp>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <FadeInUp className="rounded-2xl border border-zinc-800 bg-zinc-950/80 p-6">
              <div className="flex items-center justify-between border-b border-zinc-800 pb-4">
                <span className="text-sm font-bold text-zinc-300">Fragmented Legacy Stack</span>
                <span className="rounded-full bg-rose-500/15 px-3 py-1 text-xs font-bold text-rose-300">
                  $145+ / month
                </span>
              </div>
              <div className="mt-4 space-y-3 text-xs text-zinc-400">
                {[
                  ["Social Media Scheduler", "$29/mo"],
                  ["YouTube SEO & Outlier Tool", "$39/mo"],
                  ["WhatsApp BSP + 20% Message Markup", "$49+/mo"],
                  ["Carousel / Visual Design Tool", "$15/mo"],
                  ["Webhook / Automation Glue", "$19/mo"],
                ].map(([label, price]) => (
                  <div
                    key={label}
                    className="flex items-center justify-between rounded-xl border border-zinc-800/70 bg-zinc-900/50 px-4 py-2.5"
                  >
                    <span>{label}</span>
                    <span className="font-mono text-zinc-300">{price}</span>
                  </div>
                ))}
              </div>
            </FadeInUp>

            <FadeInUp
              delay={0.08}
              className="rounded-2xl border border-indigo-500/50 bg-gradient-to-br from-indigo-600/15 via-zinc-950 to-emerald-600/10 p-6 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between border-b border-zinc-800 pb-4">
                  <span className="text-sm font-bold text-white">FlowCrisp All-Access Suite</span>
                  <span className="rounded-full bg-emerald-500/20 border border-emerald-500/40 px-3 py-1 text-xs font-bold text-emerald-300">
                    $24 / mo (₹799)
                  </span>
                </div>
                <ul className="mt-5 space-y-3 text-xs sm:text-sm text-zinc-200">
                  {[
                    "FlowCrisp Social (IG, FB, YT + Unified Comments + YT Outliers)",
                    "FlowCrisp WhatsApp (Official Cloud API v22.0 + Coexistence + 0% Markup)",
                    "AI Carousel Studio (6 Pro Themes + 1080px PNG + 1-Click Social)",
                    "Unified 25-Tool Streamable MCP Server + OpenAPI + /v2 REST API",
                    "Direct Support, Feature Requests & Community-Driven Roadmap",
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <Link
                  href={isLoggedIn ? "/app?tab=billing" : "/signup"}
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white hover:bg-indigo-500 transition"
                >
                  {isLoggedIn ? "Upgrade to All-Access" : "Start Free Today"}
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <span className="text-xs text-zinc-400">Save over 80% every month</span>
              </div>
            </FadeInUp>
          </div>
        </div>
      </section>

      {/* UNIFIED 25-TOOL MCP PLAYGROUND */}
      <section id="ai-control" className="mx-auto max-w-6xl px-5 py-20 md:py-24">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-2 items-start">
          <FadeInUp className="space-y-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-indigo-400">
              Unified MCP Server v2.0.0 • 25 Live Tools
            </p>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-white leading-tight">
              Control Every App from Claude, ChatGPT, or Cursor
            </h2>
            <p className="text-sm leading-relaxed text-zinc-400">
              Connect a single endpoint (<code className="text-indigo-300">/api/mcp</code>) and give
              your AI agents full, secure control across Social, WhatsApp, Carousel Studio, and
              Support. Tool discovery is 100% public; execution is locked to your personal API key.
            </p>

            <div className="space-y-2.5 pt-1">
              <p className="text-xs font-semibold text-zinc-300">
                Click a scenario to inspect the live MCP call:
              </p>
              <div className="flex flex-wrap gap-2">
                {MCP_SCENARIOS.map((sc, idx) => (
                  <button
                    key={sc.id}
                    type="button"
                    onClick={() => setActiveMcp(idx)}
                    className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition border ${
                      activeMcp === idx
                        ? "border-indigo-500/60 bg-indigo-500/15 text-indigo-200"
                        : "border-zinc-800 bg-zinc-900/70 text-zinc-400 hover:text-white"
                    }`}
                  >
                    {sc.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              {[
                {
                  icon: <Bot className="h-4 w-4 text-indigo-400" />,
                  title: "Streamable MCP (/api/mcp)",
                  desc: "Claude, Cursor, Antigravity & Windsurf",
                },
                {
                  icon: <Globe className="h-4 w-4 text-emerald-400" />,
                  title: "ChatGPT OpenAPI Actions",
                  desc: "1-click schema at /api/openapi.json",
                },
                {
                  icon: <KeyRound className="h-4 w-4 text-amber-400" />,
                  title: "Clean /v2 REST API",
                  desc: "Automate from n8n, Make & custom scripts",
                },
                {
                  icon: <ShieldCheck className="h-4 w-4 text-fuchsia-400" />,
                  title: "Per-User Isolation",
                  desc: "Dedicated keys, accounts & rate guards",
                },
              ].map((feat) => (
                <div
                  key={feat.title}
                  className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-3.5"
                >
                  <div className="flex items-center gap-2 text-xs font-semibold text-white">
                    {feat.icon}
                    {feat.title}
                  </div>
                  <p className="mt-1 text-xs text-zinc-400">{feat.desc}</p>
                </div>
              ))}
            </div>
          </FadeInUp>

          <FadeInUp delay={0.1} className="space-y-4">
            <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-5 shadow-2xl">
              <div className="mb-3 flex items-center justify-between text-xs">
                <span className="flex items-center gap-2 font-semibold text-zinc-200">
                  <Terminal className="h-3.5 w-3.5 text-indigo-400" />
                  Live MCP Execution Preview
                </span>
                <span className="rounded bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] text-emerald-300">
                  200 OK
                </span>
              </div>

              <AnimatePresence mode="wait">
                <motion.div
                  key={MCP_SCENARIOS[activeMcp].id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.22 }}
                  className="space-y-3"
                >
                  <div className="rounded-xl border border-zinc-800 bg-zinc-900/70 p-3 text-xs text-zinc-200">
                    <span className="text-zinc-500">Prompt: </span>
                    &ldquo;{MCP_SCENARIOS[activeMcp].prompt}&rdquo;
                  </div>
                  <div className="text-[11px] font-mono text-indigo-300">
                    → tools/call: <strong>{MCP_SCENARIOS[activeMcp].tool}</strong>
                  </div>
                  <pre className="overflow-x-auto rounded-xl border border-zinc-800/80 bg-black/60 p-3.5 text-[11px] leading-relaxed text-emerald-300">
                    {MCP_SCENARIOS[activeMcp].response}
                  </pre>
                </motion.div>
              </AnimatePresence>
            </div>

            <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-5">
              <div className="mb-3 flex items-center justify-between text-xs text-zinc-400">
                <span className="font-semibold text-zinc-200">
                  Connect in 10 Seconds (mcpServers)
                </span>
                <button
                  type="button"
                  onClick={copyMcp}
                  className="inline-flex items-center gap-1 rounded-md border border-zinc-800 bg-zinc-900 px-2.5 py-1 text-[11px] font-medium text-zinc-300 hover:text-white transition"
                >
                  {copied ? (
                    <>
                      <Check className="h-3 w-3 text-emerald-400" /> Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" /> Copy JSON
                    </>
                  )}
                </button>
              </div>
              <pre className="overflow-x-auto text-xs leading-relaxed text-zinc-300">
                {mcpSnippet}
              </pre>
            </div>
          </FadeInUp>
        </div>
      </section>

      {/* SUPPORT, FEATURE REQUEST & NEW TOOL DEMAND HUB */}
      <section className="border-y border-zinc-800/80 bg-zinc-900/30 py-20 px-5">
        <div className="mx-auto max-w-6xl">
          <FadeInUp className="mb-10 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-sky-400">
                Built With Our Users
              </p>
              <h2 className="mt-1 text-3xl sm:text-4xl font-extrabold text-white">
                Need Support? Want a Feature or Brand-New Tool?
              </h2>
            </div>
            <Link
              href="/support"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-sky-300 hover:text-sky-200 transition"
            >
              Open Full Support &amp; Ideas Hub <ArrowRight className="h-4 w-4" />
            </Link>
          </FadeInUp>

          <StaggerContainer className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {[
              {
                href: "/support?type=support",
                icon: HelpCircle,
                badge: "DIRECT HELP",
                title: "Request Support",
                desc: "Stuck on OAuth, WhatsApp webhook setup, API keys, or billing? Open a private ticket and get fast engineering help.",
                cta: "Open Support Ticket",
                accent: "border-sky-500/30 hover:border-sky-500/60 text-sky-300",
                iconBg: "bg-sky-500/15 text-sky-300 border-sky-500/30",
              },
              {
                href: "/support?type=feature_request",
                icon: Lightbulb,
                badge: "COMMUNITY BOARD",
                title: "Request a New Feature",
                desc: "Want a new capability inside Social, WhatsApp, or Carousel Studio? Submit it and let the community upvote it.",
                cta: "Request a Feature",
                accent: "border-indigo-500/30 hover:border-indigo-500/60 text-indigo-300",
                iconBg: "bg-indigo-500/15 text-indigo-300 border-indigo-500/30",
              },
              {
                href: "/support?type=new_tool",
                icon: Rocket,
                badge: "TOOL DEMAND",
                title: "Demand a New Tool / App",
                desc: "Tell us which brand-new AI app you want next on FlowCrisp. High-demand tools go straight to the top of our build queue.",
                cta: "Demand a New Tool",
                accent: "border-fuchsia-500/30 hover:border-fuchsia-500/60 text-fuchsia-300",
                iconBg: "bg-fuchsia-500/15 text-fuchsia-300 border-fuchsia-500/30",
              },
            ].map((card) => {
              const Icon = card.icon;
              return (
                <StaggerItem key={card.title}>
                  <Link
                    href={card.href}
                    className={`flex h-full flex-col justify-between rounded-2xl border bg-zinc-950/90 p-6 transition hover:-translate-y-1 ${card.accent}`}
                  >
                    <div>
                      <div className="mb-4 flex items-center justify-between">
                        <div
                          className={`flex h-11 w-11 items-center justify-center rounded-xl border ${card.iconBg}`}
                        >
                          <Icon className="h-5 w-5" />
                        </div>
                        <span className="rounded-full bg-zinc-900 px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-zinc-400">
                          {card.badge}
                        </span>
                      </div>
                      <h3 className="text-lg font-bold text-white">{card.title}</h3>
                      <p className="mt-2 text-xs leading-relaxed text-zinc-400">{card.desc}</p>
                    </div>
                    <span className="mt-6 inline-flex items-center gap-1.5 text-xs font-bold">
                      {card.cta} <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </Link>
                </StaggerItem>
              );
            })}
          </StaggerContainer>
        </div>
      </section>

      {/* PRICING SECTION */}
      <section id="pricing" className="mx-auto max-w-6xl px-5 py-20 md:py-24">
        <FadeInUp className="mb-12 text-center">
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-400">
            Transparent Global Pricing
          </p>
          <h2 className="mt-1 text-3xl sm:text-4xl font-extrabold text-white">
            Start Free. Upgrade Anytime.
          </h2>
          <p className="mt-2 text-sm text-zinc-400">
            Pay with International Cards (Stripe) or UPI / Cards (Razorpay). Zero hidden fees.
          </p>

          <div className="mt-6 inline-flex items-center rounded-xl border border-zinc-800 bg-zinc-900 p-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setCurrency("USD")}
              className={`rounded-lg px-3.5 py-1.5 transition ${
                currency === "USD" ? "bg-indigo-600 text-white" : "text-zinc-400 hover:text-white"
              }`}
            >
              USD ($)
            </button>
            <button
              type="button"
              onClick={() => setCurrency("INR")}
              className={`rounded-lg px-3.5 py-1.5 transition ${
                currency === "INR" ? "bg-indigo-600 text-white" : "text-zinc-400 hover:text-white"
              }`}
            >
              INR (₹)
            </button>
          </div>
        </FadeInUp>

        <StaggerContainer className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-4">
          {plans.map((p) => (
            <StaggerItem key={p.id}>
              <motion.div
                whileHover={{ y: -4 }}
                transition={{ type: "spring", stiffness: 320, damping: 24 }}
                className={`flex h-full flex-col justify-between rounded-2xl border p-6 ${
                  p.highlighted
                    ? "border-indigo-500 bg-gradient-to-b from-indigo-500/15 to-zinc-900/80 shadow-xl shadow-indigo-500/10"
                    : "border-zinc-800 bg-zinc-900/50"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold tracking-wide ${
                        p.scope === "all_access"
                          ? "bg-indigo-600 text-white"
                          : "bg-zinc-800 text-zinc-300"
                      }`}
                    >
                      {p.badge}
                    </span>
                    {p.highlighted && (
                      <span className="rounded-full border border-emerald-500/30 bg-emerald-500/20 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                        BEST VALUE
                      </span>
                    )}
                  </div>
                  <h3 className="mt-3 text-lg font-bold text-white">{p.name}</h3>
                  <p className="mt-1 text-xs text-zinc-400">{p.tagline}</p>

                  <div className="mt-5 flex items-baseline gap-1.5">
                    <span className="text-3xl font-extrabold text-white">
                      {currency === "USD" ? `$${p.priceUsd}` : `₹${p.priceInr}`}
                    </span>
                    <span className="text-xs text-zinc-400">/ mo</span>
                  </div>

                  <ul className="mt-6 space-y-2.5 text-xs text-zinc-300">
                    {p.features.map((f) => (
                      <li key={f} className="flex items-start gap-2">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Link
                  href={isLoggedIn ? "/app?tab=billing" : "/signup"}
                  className={`mt-7 block w-full rounded-xl py-2.5 text-center text-sm font-semibold transition ${
                    p.highlighted
                      ? "bg-indigo-600 text-white hover:bg-indigo-500"
                      : "border border-zinc-700 bg-zinc-800 text-zinc-100 hover:bg-zinc-700"
                  }`}
                >
                  {p.priceInr === 0 ? "Start Free" : `Get ${p.name}`}
                </Link>
              </motion.div>
            </StaggerItem>
          ))}
        </StaggerContainer>
      </section>

      {/* FINAL CTA */}
      <section className="px-5 pb-20">
        <FadeInUp className="mx-auto max-w-6xl">
          <div className="relative overflow-hidden rounded-3xl border border-indigo-500/30 bg-gradient-to-br from-indigo-600/20 via-zinc-900 to-fuchsia-600/15 p-8 sm:p-14 text-center">
            <h2 className="text-2xl sm:text-4xl font-extrabold text-white">
              Ready to Run Your Growth Stack on FlowCrisp?
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-sm sm:text-base text-zinc-300">
              Social Automation, Official WhatsApp Cloud API (0% markup), and AI Carousel Studio —
              all live today under one login and 25 MCP tools.
            </p>
            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <Link
                href={isLoggedIn ? "/app" : "/signup"}
                className="inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-bold text-zinc-950 hover:bg-zinc-200 transition"
              >
                {isLoggedIn ? "Open Dashboard" : "Create Free Account"}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/support"
                className="inline-flex items-center gap-2 rounded-xl border border-zinc-700 bg-zinc-950/70 px-6 py-3 text-sm font-semibold text-white hover:bg-zinc-900 transition"
              >
                <Sparkles className="h-4 w-4 text-sky-400" />
                Request a Feature or Tool
              </Link>
            </div>
          </div>
        </FadeInUp>
      </section>

      <MarketingFooter />
    </div>
  );
}
