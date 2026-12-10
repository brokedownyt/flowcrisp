"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Bot,
  Check,
  CheckCheck,
  Copy,
  HelpCircle,
  Layers,
  Lightbulb,
  MessageCircle,
  MessageSquare,
  Rocket,
  Send,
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
  StaggerContainer,
  StaggerItem,
} from "./MotionPrimitives";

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

export function HomeLandingClient({
  isLoggedIn,
  plans,
}: {
  isLoggedIn: boolean;
  plans: PlanDefinition[];
}) {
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

      {/* HERO SECTION */}
      <section className="relative overflow-hidden border-b border-zinc-800/80">
        <AmbientOrbs variant="suite" />

        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-1/2 h-[380px] w-[780px] -translate-x-1/2 rounded-full bg-gradient-to-b from-indigo-500/20 via-violet-500/10 to-transparent blur-3xl"
        />

        <div className="relative mx-auto max-w-6xl px-5 pt-14 pb-20 md:pt-24 md:pb-24">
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
              Your All-in-One AI Suite for{" "}
              <span className="bg-gradient-to-r from-indigo-400 via-emerald-300 to-fuchsia-400 bg-clip-text text-transparent">
                Social, WhatsApp &amp; Visuals
              </span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.16 }}
              className="mx-auto mt-6 max-w-2xl text-base sm:text-lg text-zinc-400 leading-relaxed"
            >
              Automate <strong className="text-zinc-100">Instagram, Facebook &amp; YouTube</strong>,
              run <strong className="text-zinc-100">Official WhatsApp Cloud API</strong> with 0%
              per-message markup, and generate{" "}
              <strong className="text-zinc-100">1080px AI Carousels</strong> — from one unified
              dashboard or directly from{" "}
              <strong className="text-zinc-100">Claude, ChatGPT &amp; Cursor</strong>.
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
                {isLoggedIn ? "Open FlowCrisp Workspace" : "Start for FREE"}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="#apps"
                className="inline-flex items-center gap-2 rounded-xl border border-zinc-700/90 bg-zinc-900/80 px-6 py-3.5 text-sm font-semibold text-zinc-100 hover:bg-zinc-800 transition backdrop-blur-sm"
              >
                Scroll Through All Apps ↓
              </a>
              <Link
                href="/support?type=new_tool"
                className="inline-flex items-center gap-2 rounded-xl border border-indigo-500/30 bg-indigo-500/10 px-5 py-3.5 text-sm font-semibold text-indigo-200 hover:bg-indigo-500/20 transition"
              >
                <Rocket className="h-4 w-4" />
                Demand a New Tool
              </Link>
            </motion.div>

            {/* Quick Trust Chips */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.35 }}
              className="mt-7 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-zinc-400"
            >
              <span className="inline-flex items-center gap-1.5">
                <Check className="h-3.5 w-3.5 text-emerald-400" /> Official Meta &amp; YouTube APIs
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Check className="h-3.5 w-3.5 text-emerald-400" /> No Credit Card Needed
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Check className="h-3.5 w-3.5 text-emerald-400" /> 0% WhatsApp Message Markup
              </span>
            </motion.div>
          </div>

          {/* LIVE UNIFIED SUITE SNAPSHOT (ALL 3 APPS VISIBLE AT ONCE) */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.3 }}
            className="mt-14 rounded-3xl border border-zinc-800/90 bg-zinc-900/70 p-3 sm:p-4 shadow-[0_24px_90px_rgba(0,0,0,0.65)] backdrop-blur-2xl"
          >
            <div className="mb-3 flex items-center justify-between px-2 text-xs text-zinc-400">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-rose-500/80" />
                <span className="h-2.5 w-2.5 rounded-full bg-amber-500/80" />
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500/80" />
                <span className="ml-2 font-mono text-[11px] text-zinc-400">
                  flowcrisp.com — Live Unified Suite
                </span>
              </div>
              <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold text-emerald-300">
                25 MCP TOOLS ONLINE
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              <Link
                href="/social"
                className="group rounded-2xl border border-indigo-500/30 bg-gradient-to-br from-indigo-500/12 to-zinc-950 p-4 transition hover:border-indigo-400/70"
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-2 text-xs font-bold text-white">
                    <Send className="h-4 w-4 text-indigo-400" /> FlowCrisp Social
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 text-zinc-500 group-hover:text-indigo-300 group-hover:translate-x-0.5 transition" />
                </div>
                <p className="mt-2 text-[11px] text-zinc-400">
                  IG Reels + FB + YT Shorts • Comments Reader • 8-Filter Outlier Engine
                </p>
                <div className="mt-3 flex items-center justify-between rounded-lg bg-zinc-900/90 px-3 py-2 text-[11px]">
                  <span className="text-zinc-300">9.4x Outlier Found</span>
                  <span className="font-semibold text-indigo-300">11 MCP Tools</span>
                </div>
              </Link>

              <Link
                href="/whatsapp"
                className="group rounded-2xl border border-emerald-500/30 bg-gradient-to-br from-emerald-500/12 to-zinc-950 p-4 transition hover:border-emerald-400/70"
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-2 text-xs font-bold text-white">
                    <MessageCircle className="h-4 w-4 text-emerald-400" /> FlowCrisp WhatsApp
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 text-zinc-500 group-hover:text-emerald-300 group-hover:translate-x-0.5 transition" />
                </div>
                <p className="mt-2 text-[11px] text-zinc-400">
                  Cloud API v22.0 + Coexistence • 24h Auto-Replies • CRM Forwarder
                </p>
                <div className="mt-3 flex items-center justify-between rounded-lg bg-zinc-900/90 px-3 py-2 text-[11px]">
                  <span className="text-emerald-300 font-semibold">0% Message Markup</span>
                  <span className="text-zinc-400">5 MCP Tools</span>
                </div>
              </Link>

              <Link
                href="/carousel"
                className="group rounded-2xl border border-fuchsia-500/30 bg-gradient-to-br from-fuchsia-500/12 to-zinc-950 p-4 transition hover:border-fuchsia-400/70"
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-2 text-xs font-bold text-white">
                    <Layers className="h-4 w-4 text-fuchsia-400" /> AI Carousel Studio
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 text-zinc-500 group-hover:text-fuchsia-300 group-hover:translate-x-0.5 transition" />
                </div>
                <p className="mt-2 text-[11px] text-zinc-400">
                  Prompt / YouTube → 1080px Slides • 6 Pro Themes • 1-Click Publish
                </p>
                <div className="mt-3 flex items-center justify-between rounded-lg bg-zinc-900/90 px-3 py-2 text-[11px]">
                  <span className="text-zinc-300">1080×1350 PNG Ready</span>
                  <span className="font-semibold text-fuchsia-300">5 MCP Tools</span>
                </div>
              </Link>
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

      {/* IMPACT STATS BAND */}
      <section className="border-b border-zinc-800/80 bg-zinc-950 py-14 px-5">
        <div className="mx-auto max-w-6xl">
          <StaggerContainer className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {[
              { value: "3 Live", label: "Flagship AI SaaS Apps", color: "text-indigo-400" },
              { value: "0%", label: "WhatsApp Per-Message Markup", color: "text-emerald-400" },
              { value: "25 Tools", label: "Unified MCP Server (/api/mcp)", color: "text-fuchsia-400" },
              { value: "80%+", label: "Saved vs 5 Separate Tools", color: "text-sky-400" },
            ].map((stat) => (
              <StaggerItem key={stat.label}>
                <div className="rounded-2xl border border-zinc-800/90 bg-zinc-900/40 p-5 text-center">
                  <div className={`text-3xl sm:text-4xl font-black ${stat.color}`}>
                    {stat.value}
                  </div>
                  <div className="mt-1.5 text-xs text-zinc-400">{stat.label}</div>
                </div>
              </StaggerItem>
            ))}
          </StaggerContainer>
        </div>
      </section>

      {/* SCROLL-REVEALED ALTERNATING FEATURE SHOWCASES (NO CLICK TABS NEEDED!) */}
      <section id="apps" className="mx-auto max-w-6xl px-5 py-20 md:py-28 space-y-24 md:space-y-32">
        <FadeInUp className="text-center max-w-3xl mx-auto">
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-400">
            Scroll to Explore the Entire FlowCrisp Suite
          </p>
          <h2 className="mt-2 text-3xl sm:text-5xl font-extrabold text-white leading-tight">
            Every App Live Today. Zero Coming Soon.
          </h2>
          <p className="mt-3 text-sm sm:text-base text-zinc-400">
            Keep scrolling to see how FlowCrisp Social, WhatsApp Cloud API, AI Carousel Studio, and
            our 25-tool MCP Server work together seamlessly.
          </p>
        </FadeInUp>

        {/* ROW 01: FLOWCRISP SOCIAL */}
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 items-center">
          <FadeInUp className="lg:col-span-5 space-y-5">
            <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/35 bg-indigo-500/15 px-3 py-1 text-xs font-bold text-indigo-300">
              01 · FLOWCRISP SOCIAL
            </div>
            <h3 className="text-3xl sm:text-4xl font-extrabold text-white leading-tight">
              Publish Everywhere. Spot Viral Outliers. Read Every Comment.
            </h3>
            <p className="text-sm leading-relaxed text-zinc-400">
              Auto-schedule Reels, Shorts, and Posts across Instagram, Facebook &amp; YouTube.
              Uncover breakout YouTube videos with our 8-filter Outlier Engine (12h cache) and
              export viewer comments across all 3 platforms in 1 click.
            </p>
            <ul className="space-y-2.5 text-xs sm:text-sm text-zinc-300">
              {[
                "1-Minute Precision Scheduler + Thumbnail Preview Grid",
                "Unified Comments Reader (YT + IG + FB) with JSON/Text Export",
                "YouTube Pro Outlier Engine (8 Precision Filters + Daily Quota Guard)",
                "11 Social MCP Tools + Clean /v2 REST API",
              ].map((pt) => (
                <li key={pt} className="flex items-start gap-2.5">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-indigo-400" />
                  <span>{pt}</span>
                </li>
              ))}
            </ul>
            <div className="pt-2 flex flex-wrap items-center gap-3">
              <Link
                href="/social"
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-500 transition"
              >
                Explore FlowCrisp Social <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href={isLoggedIn ? "/app?tab=compose" : "/signup"}
                className="text-xs font-semibold text-zinc-300 hover:text-white transition"
              >
                Launch App →
              </Link>
            </div>
          </FadeInUp>

          {/* Animated Social Visual */}
          <FadeInUp delay={0.12} className="lg:col-span-7">
            <div className="rounded-3xl border border-indigo-500/30 bg-gradient-to-br from-indigo-950/50 via-zinc-900/90 to-zinc-950 p-5 sm:p-6 shadow-2xl space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="rounded-2xl border border-zinc-800 bg-zinc-950/90 p-4">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-white">Multi-Platform Queue</span>
                    <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                      LIVE
                    </span>
                  </div>
                  <div className="mt-3 space-y-2 text-xs">
                    {[
                      ["Instagram Reels", "Published ✓", "text-emerald-400"],
                      ["YouTube Shorts", "Scheduled 7 PM", "text-indigo-300"],
                      ["Facebook Page", "Published ✓", "text-emerald-400"],
                    ].map(([p, s, c]) => (
                      <div
                        key={p}
                        className="flex items-center justify-between rounded-lg border border-zinc-800/80 bg-zinc-900/70 px-3 py-2"
                      >
                        <span className="text-zinc-200">{p}</span>
                        <span className={`font-semibold ${c}`}>{s}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-2xl border border-zinc-800 bg-zinc-950/90 p-4">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-white">YouTube Outlier Velocity</span>
                    <TrendingUp className="h-4 w-4 text-sky-400" />
                  </div>
                  <div className="mt-4 flex items-end gap-2 h-24">
                    {[30, 48, 40, 65, 92, 82, 100].map((h, i) => (
                      <motion.div
                        key={i}
                        initial={{ height: 0 }}
                        whileInView={{ height: `${h}%` }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.55, delay: i * 0.06 }}
                        className={`flex-1 rounded-t-md ${
                          i >= 4
                            ? "bg-gradient-to-t from-indigo-600 to-sky-400"
                            : "bg-zinc-800"
                        }`}
                      />
                    ))}
                  </div>
                  <div className="mt-2.5 flex items-center justify-between text-[11px] text-zinc-400">
                    <span>9.4x Breakout Video</span>
                    <span className="text-sky-300 font-semibold">12h Cache</span>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-indigo-500/25 bg-indigo-500/10 p-4 flex items-start gap-3">
                <MessageSquare className="h-5 w-5 text-indigo-300 shrink-0 mt-0.5" />
                <div className="text-xs">
                  <div className="font-bold text-white">
                    Unified Comments Reader — YT + IG + FB
                  </div>
                  <p className="mt-0.5 text-zinc-300">
                    &ldquo;Multi-selected 40 viewer answers and exported clean JSON for our next
                    video shoutout in 10 seconds!&rdquo;
                  </p>
                </div>
              </div>
            </div>
          </FadeInUp>
        </div>

        {/* ROW 02: FLOWCRISP WHATSAPP (ALTERNATING: VISUAL LEFT, COPY RIGHT) */}
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 items-center">
          {/* Animated WhatsApp Visual */}
          <FadeInUp delay={0.12} className="lg:col-span-7 order-2 lg:order-1">
            <div className="rounded-3xl border border-emerald-500/30 bg-gradient-to-br from-emerald-950/50 via-zinc-900/90 to-zinc-950 p-5 sm:p-6 shadow-2xl space-y-4">
              <div className="flex items-center justify-between border-b border-zinc-800 pb-3.5">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-full border border-emerald-500/40 bg-emerald-500/20 text-emerald-300">
                    <MessageCircle className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-white">
                      Official Meta Cloud API v22.0 + Coexistence
                    </div>
                    <div className="text-[11px] text-zinc-400">
                      WhatsApp Business App + API on Same Number
                    </div>
                  </div>
                </div>
                <span className="rounded-full bg-emerald-500/20 border border-emerald-500/40 px-2.5 py-0.5 text-[10px] font-bold text-emerald-300">
                  0% MARKUP
                </span>
              </div>

              <div className="space-y-2.5 text-xs">
                <motion.div
                  initial={{ opacity: 0, x: -12 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.4 }}
                  className="w-fit max-w-[85%] rounded-2xl rounded-tl-none bg-zinc-800 px-4 py-2.5 text-zinc-100"
                >
                  Customer: &ldquo;Hi! Send me your wholesale catalog and pricing.&rdquo;
                </motion.div>
                <motion.div
                  initial={{ opacity: 0, x: 12 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.4, delay: 0.15 }}
                  className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-tr-none border border-emerald-500/35 bg-emerald-600/20 px-4 py-2.5 text-emerald-50"
                >
                  Auto-Reply (24h Free Window): &ldquo;Here is our 2026 wholesale catalog + live
                  pricing sheet! Reply STOP anytime to opt out.&rdquo;{" "}
                  <CheckCheck className="inline h-3.5 w-3.5 text-sky-400 ml-1" />
                </motion.div>
              </div>

              <div className="rounded-2xl border border-zinc-800 bg-zinc-950/90 p-3.5 font-mono text-[11px] space-y-1">
                <div className="flex items-center justify-between text-emerald-400">
                  <span className="flex items-center gap-1.5">
                    <Webhook className="h-3.5 w-3.5" /> X-Hub-Signature-256 verified ✓
                  </span>
                  <span>200 OK</span>
                </div>
                <div className="text-zinc-300">
                  → Forwarded non-blocking (302-safe) to Google Sheets CRM
                </div>
                <div className="text-zinc-500">
                  → Delivery receipts logged: sent → delivered → read
                </div>
              </div>
            </div>
          </FadeInUp>

          <FadeInUp className="lg:col-span-5 order-1 lg:order-2 space-y-5">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/35 bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-300">
              02 · FLOWCRISP WHATSAPP
            </div>
            <h3 className="text-3xl sm:text-4xl font-extrabold text-white leading-tight">
              Official WhatsApp Cloud API with Zero Per-Message Markup
            </h3>
            <p className="text-sm leading-relaxed text-zinc-400">
              Why pay 15%–25% markup on every conversation to legacy BSPs? Connect in 1 click with
              Meta Embedded Signup, keep your WhatsApp Business mobile app active via Coexistence,
              and pay Meta directly.
            </p>
            <ul className="space-y-2.5 text-xs sm:text-sm text-zinc-300">
              {[
                "0% Per-Message Markup — Direct Meta Rates Only",
                "1-Click Meta Embedded Signup + Coexistence Mode",
                "Live Template Sync, Quick-Create & B2B Starter Pack",
                "Auto STOP Opt-Out Guard + 24h Keyword Auto-Replies",
                "HTTP 302-Safe CRM Forwarder (Google Sheets Ready) + 5 MCP Tools",
              ].map((pt) => (
                <li key={pt} className="flex items-start gap-2.5">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                  <span>{pt}</span>
                </li>
              ))}
            </ul>
            <div className="pt-2 flex flex-wrap items-center gap-3">
              <Link
                href="/whatsapp"
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-500 transition"
              >
                Explore FlowCrisp WhatsApp <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href={isLoggedIn ? "/app?tab=whatsapp" : "/signup"}
                className="text-xs font-semibold text-zinc-300 hover:text-white transition"
              >
                Connect Free →
              </Link>
            </div>
          </FadeInUp>
        </div>

        {/* ROW 03: AI CAROUSEL & VISUAL STUDIO */}
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 items-center">
          <FadeInUp className="lg:col-span-5 space-y-5">
            <div className="inline-flex items-center gap-2 rounded-full border border-fuchsia-500/35 bg-fuchsia-500/15 px-3 py-1 text-xs font-bold text-fuchsia-300">
              03 · AI CAROUSEL &amp; VISUAL STUDIO
            </div>
            <h3 className="text-3xl sm:text-4xl font-extrabold text-white leading-tight">
              Turn Any Prompt or YouTube Link into 1080px Viral Carousels
            </h3>
            <p className="text-sm leading-relaxed text-zinc-400">
              Go from a rough idea or YouTube video URL to a publish-ready Instagram &amp; LinkedIn
              carousel in under 60 seconds. Tweak slides in our sticky split-screen editor across 6
              pro themes and dispatch straight to FlowCrisp Social in 1 click.
            </p>
            <ul className="space-y-2.5 text-xs sm:text-sm text-zinc-300">
              {[
                "Prompt or YouTube URL → Complete Multi-Slide Deck",
                "6 Curated Pro Themes + Sticky Split-Screen Live Editor",
                "1080×1350 Crisp Canvas PNG Export",
                "1-Click Send to FlowCrisp Social + 5 Carousel MCP Tools",
              ].map((pt) => (
                <li key={pt} className="flex items-start gap-2.5">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-fuchsia-400" />
                  <span>{pt}</span>
                </li>
              ))}
            </ul>
            <div className="pt-2 flex flex-wrap items-center gap-3">
              <Link
                href="/carousel"
                className="inline-flex items-center gap-2 rounded-xl bg-fuchsia-600 px-5 py-3 text-sm font-semibold text-white hover:bg-fuchsia-500 transition"
              >
                Explore Carousel Studio <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href={isLoggedIn ? "/app?tab=carousel" : "/signup"}
                className="text-xs font-semibold text-zinc-300 hover:text-white transition"
              >
                Design Free →
              </Link>
            </div>
          </FadeInUp>

          {/* Animated Fanned 1080px Carousel Cards */}
          <FadeInUp delay={0.12} className="lg:col-span-7">
            <div className="rounded-3xl border border-fuchsia-500/30 bg-gradient-to-br from-fuchsia-950/40 via-zinc-900/90 to-zinc-950 p-5 sm:p-6 shadow-2xl">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                {[
                  {
                    num: "01 / HOOK",
                    title: "Turn 1 YouTube Link into 7 High-Retention Slides",
                    bg: "from-fuchsia-600/35 via-purple-950 to-zinc-950 border-fuchsia-500/40",
                  },
                  {
                    num: "02 / THEME",
                    title: "Switch 6 Studio Themes Live in Split-Screen",
                    bg: "from-indigo-600/35 via-slate-950 to-zinc-950 border-indigo-500/40",
                  },
                  {
                    num: "03 / SHIP",
                    title: "Export 1080px PNGs or 1-Click Publish",
                    bg: "from-amber-500/30 via-rose-950 to-zinc-950 border-amber-500/40",
                  },
                ].map((slide, idx) => (
                  <motion.div
                    key={slide.num}
                    whileHover={{ y: -8, scale: 1.02 }}
                    transition={{ type: "spring", stiffness: 320, damping: 22 }}
                    className={`flex min-h-[220px] flex-col justify-between rounded-2xl border bg-gradient-to-br p-4 ${slide.bg}`}
                  >
                    <div className="flex items-center justify-between text-[10px] font-bold tracking-wider text-zinc-300">
                      <span>{slide.num}</span>
                      <span>1080px</span>
                    </div>
                    <h4 className="text-base font-extrabold leading-snug text-white">
                      {slide.title}
                    </h4>
                    <div className="flex items-center justify-between border-t border-white/10 pt-2.5 text-[10px] text-zinc-400">
                      <span>@yourbrand</span>
                      <span>0{idx + 1} →</span>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
          </FadeInUp>
        </div>

        {/* ROW 04: UNIFIED 25-TOOL MCP SERVER (ALTERNATING: TERMINAL LEFT, COPY RIGHT) */}
        <div id="ai-control" className="grid grid-cols-1 gap-10 lg:grid-cols-12 items-center">
          <FadeInUp delay={0.12} className="lg:col-span-7 order-2 lg:order-1 space-y-4">
            <div className="rounded-3xl border border-zinc-800 bg-zinc-950 p-5 sm:p-6 shadow-2xl">
              <div className="mb-3.5 flex items-center justify-between text-xs">
                <span className="flex items-center gap-2 font-bold text-white">
                  <Terminal className="h-4 w-4 text-indigo-400" />
                  Streamable MCP Server (https://flowcrisp.com/api/mcp)
                </span>
                <button
                  type="button"
                  onClick={copyMcp}
                  className="inline-flex items-center gap-1 rounded-lg border border-zinc-800 bg-zinc-900 px-2.5 py-1 text-[11px] font-semibold text-zinc-300 hover:text-white transition"
                >
                  {copied ? (
                    <>
                      <Check className="h-3 w-3 text-emerald-400" /> Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" /> Copy Config
                    </>
                  )}
                </button>
              </div>
              <pre className="overflow-x-auto rounded-2xl border border-zinc-800/80 bg-black/60 p-4 text-xs leading-relaxed text-zinc-200">
                {mcpSnippet}
              </pre>
              <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-2 text-center text-[11px]">
                {[
                  ["11 Tools", "Social & YT SEO", "text-indigo-300"],
                  ["5 Tools", "WhatsApp API", "text-emerald-300"],
                  ["5 Tools", "Carousel Studio", "text-fuchsia-300"],
                  ["4 Tools", "Suite & Support", "text-sky-300"],
                ].map(([count, label, color]) => (
                  <div
                    key={label}
                    className="rounded-xl border border-zinc-800 bg-zinc-900/60 px-2.5 py-2"
                  >
                    <div className={`font-bold ${color}`}>{count}</div>
                    <div className="text-[10px] text-zinc-400">{label}</div>
                  </div>
                ))}
              </div>
            </div>
          </FadeInUp>

          <FadeInUp className="lg:col-span-5 order-1 lg:order-2 space-y-5">
            <div className="inline-flex items-center gap-2 rounded-full border border-sky-500/35 bg-sky-500/15 px-3 py-1 text-xs font-bold text-sky-300">
              04 · AI-NATIVE MCP &amp; REST HUB
            </div>
            <h3 className="text-3xl sm:text-4xl font-extrabold text-white leading-tight">
              Run Your Entire Stack from Claude, ChatGPT, or Cursor
            </h3>
            <p className="text-sm leading-relaxed text-zinc-400">
              Every single FlowCrisp app is 100% controllable by AI agents out of the box. Paste
              one JSON snippet into Claude, Cursor, Antigravity, or ChatGPT Actions and automate
              publishing, WhatsApp templates, carousels, and even support tickets.
            </p>
            <div className="flex flex-wrap gap-2 text-xs">
              <Link
                href="/llms.txt"
                className="rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 font-mono text-zinc-300 hover:text-white transition"
              >
                /llms.txt
              </Link>
              <Link
                href="/api/openapi.json"
                className="rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 font-mono text-zinc-300 hover:text-white transition"
              >
                /api/openapi.json
              </Link>
              <span className="rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 font-mono text-emerald-300">
                25 Publicly Discoverable Tools
              </span>
            </div>
          </FadeInUp>
        </div>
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
                    "Direct Support, Feature Requests & Community-Driven Tool Demands",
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

      {/* SUPPORT, FEATURE REQUEST & NEW TOOL DEMAND HUB */}
      <section className="mx-auto max-w-6xl px-5 py-20">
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
            Open Support &amp; Ideas Hub <ArrowRight className="h-4 w-4" />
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
                  className={`flex h-full flex-col justify-between rounded-2xl border bg-zinc-900/60 p-6 transition hover:-translate-y-1 ${card.accent}`}
                >
                  <div>
                    <div className="mb-4 flex items-center justify-between">
                      <div
                        className={`flex h-11 w-11 items-center justify-center rounded-xl border ${card.iconBg}`}
                      >
                        <Icon className="h-5 w-5" />
                      </div>
                      <span className="rounded-full bg-zinc-950 px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-zinc-400">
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
      </section>

      {/* PRICING SECTION */}
      <section id="pricing" className="border-t border-zinc-800/80 bg-zinc-900/20 py-20 md:py-24 px-5">
        <div className="mx-auto max-w-6xl">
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
        </div>
      </section>

      {/* FINAL CTA */}
      <section className="px-5 py-20">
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
