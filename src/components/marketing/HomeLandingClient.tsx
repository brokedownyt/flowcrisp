"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowRight,
  Bot,
  Check,
  CheckCircle2,
  Copy,
  Globe,
  KeyRound,
  Layers,
  MessageCircle,
  Send,
  ShieldCheck,
  Sparkles,
  Terminal,
  TrendingUp,
  Zap,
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

const MCP_SCENARIOS = [
  {
    id: "social",
    label: "Publish Reel + Short",
    prompt:
      "Schedule my product launch video to Instagram Reels & YouTube Shorts for tomorrow at 7 PM and fetch top comments.",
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

      {/* HERO SECTION */}
      <section className="relative overflow-hidden border-b border-zinc-800/80">
        <AmbientOrbs variant="suite" />

        <div className="relative mx-auto max-w-6xl px-5 pt-16 pb-20 md:pt-24 md:pb-28">
          <div className="text-center">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              className="mx-auto mb-6 inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-4 py-1.5 text-xs font-medium text-indigo-300 backdrop-blur-md"
            >
              <Sparkles className="h-3.5 w-3.5" />
              3 Live AI Apps • 23 Unified MCP Tools • 1 API Key
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.08 }}
              className="mx-auto max-w-4xl text-4xl font-extrabold tracking-tight text-white sm:text-6xl leading-[1.08]"
            >
              One AI-Native SaaS Suite for{" "}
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
              Automate <strong className="text-zinc-200">Instagram, Facebook &amp; YouTube</strong>,
              run <strong className="text-zinc-200">Official WhatsApp Cloud API</strong> with 0%
              message markup, and generate{" "}
              <strong className="text-zinc-200">1080px AI Carousels</strong> — from one clean
              dashboard or directly via{" "}
              <strong className="text-zinc-200">Claude, ChatGPT, Cursor &amp; n8n</strong>.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.24 }}
              className="mt-9 flex flex-wrap items-center justify-center gap-3.5"
            >
              <Link
                href={isLoggedIn ? "/app" : "/signup"}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3.5 text-sm font-semibold text-white shadow-xl shadow-indigo-600/25 hover:bg-indigo-500 transition"
              >
                {isLoggedIn ? "Open FlowCrisp Workspace" : "Start Free in 30 Seconds"}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="#apps"
                className="inline-flex items-center gap-2 rounded-xl border border-zinc-700/90 bg-zinc-900/80 px-6 py-3.5 text-sm font-semibold text-zinc-200 hover:bg-zinc-800 transition backdrop-blur-sm"
              >
                Explore All 3 Live Apps
              </a>
            </motion.div>
          </div>

          {/* Interactive Live Suite Switcher Preview */}
          <motion.div
            initial={{ opacity: 0, y: 28 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.3 }}
            className="mt-14"
          >
            <div className="mx-auto flex w-fit flex-wrap items-center justify-center gap-1.5 rounded-2xl border border-zinc-800 bg-zinc-900/80 p-1.5 backdrop-blur-md">
              {(
                [
                  { id: "social", label: "FlowCrisp Social", icon: Send, dot: "bg-indigo-400" },
                  {
                    id: "whatsapp",
                    label: "FlowCrisp WhatsApp",
                    icon: MessageCircle,
                    dot: "bg-emerald-400",
                  },
                  {
                    id: "carousel",
                    label: "AI Carousel Studio",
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
                    className={`relative flex items-center gap-2 rounded-xl px-4 py-2 text-xs sm:text-sm font-semibold transition ${
                      active ? "text-white" : "text-zinc-400 hover:text-zinc-200"
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="hero-suite-pill"
                        transition={{ type: "spring", stiffness: 360, damping: 28 }}
                        className="absolute inset-0 rounded-xl bg-zinc-800 border border-zinc-700/80 shadow-md"
                      />
                    )}
                    <span className={`relative z-10 h-2 w-2 rounded-full ${tab.dot}`} />
                    <Icon className="relative z-10 h-3.5 w-3.5" />
                    <span className="relative z-10">{tab.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="mt-5 rounded-2xl border border-zinc-800/90 bg-zinc-900/70 p-4 sm:p-6 shadow-2xl shadow-black/50 backdrop-blur-xl">
              {/* Window Top Bar */}
              <div className="mb-5 flex items-center justify-between border-b border-zinc-800/80 pb-3.5">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-rose-500/70" />
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-500/70" />
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-500/70" />
                  <span className="ml-2 rounded-md bg-zinc-950 px-2.5 py-0.5 text-[11px] font-mono text-zinc-400 border border-zinc-800">
                    flowcrisp.com/app?tab=
                    {activeSuite === "social"
                      ? "compose"
                      : activeSuite === "whatsapp"
                      ? "whatsapp"
                      : "carousel"}
                  </span>
                </div>
                <Link
                  href={`/${activeSuite}`}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-300 hover:text-indigo-200"
                >
                  View Full App Page <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>

              <AnimatePresence mode="wait">
                {activeSuite === "social" && (
                  <motion.div
                    key="social-preview"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -12 }}
                    transition={{ duration: 0.28 }}
                    className="grid grid-cols-1 gap-4 md:grid-cols-3"
                  >
                    <div className="rounded-xl border border-indigo-500/30 bg-zinc-950/90 p-4">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-white">Multi-Platform Queue</span>
                        <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                          1-Min Cron
                        </span>
                      </div>
                      <div className="mt-3 space-y-2.5 text-xs">
                        {[
                          { plat: "Instagram Reels", status: "Published ✓", tone: "text-emerald-400" },
                          { plat: "YouTube Shorts", status: "Scheduled 7:00 PM", tone: "text-indigo-300" },
                          { plat: "Facebook Page", status: "Queued", tone: "text-amber-300" },
                        ].map((row) => (
                          <div
                            key={row.plat}
                            className="flex items-center justify-between rounded-lg border border-zinc-800 bg-zinc-900/70 px-3 py-2"
                          >
                            <span className="text-zinc-200">{row.plat}</span>
                            <span className={`font-medium ${row.tone}`}>{row.status}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="rounded-xl border border-zinc-800 bg-zinc-950/90 p-4">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-white">YouTube Outlier Engine</span>
                        <TrendingUp className="h-4 w-4 text-sky-400" />
                      </div>
                      <div className="mt-3 space-y-2.5">
                        <div className="rounded-lg border border-sky-500/25 bg-sky-500/5 p-3">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="font-semibold text-sky-300">9.2x Outlier Score</span>
                            <span className="text-zinc-400">12h Cache</span>
                          </div>
                          <p className="mt-1 text-xs text-zinc-200">
                            &ldquo;Why 90% of SaaS Founders Automate Wrong&rdquo;
                          </p>
                          <p className="mt-1 text-[11px] text-zinc-400">
                            482K views • 18K subs • 8 precision filters
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="rounded-xl border border-zinc-800 bg-zinc-950/90 p-4">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-white">Unified Comments Reader</span>
                        <span className="text-[10px] text-zinc-400">YT + IG + FB</span>
                      </div>
                      <div className="mt-3 space-y-2 text-[11px]">
                        <div className="rounded-lg border border-indigo-500/30 bg-indigo-500/10 p-2.5 text-zinc-200">
                          <span className="font-semibold text-indigo-300">@alex_creates:</span>{" "}
                          &ldquo;Part 2 please! The MCP workflow blew my mind.&rdquo;
                        </div>
                        <div className="rounded-lg border border-zinc-800 bg-zinc-900/70 p-2.5 text-zinc-300">
                          <span className="font-semibold text-zinc-200">@maya.studio:</span>{" "}
                          &ldquo;Exported 40 shoutout comments in 1 click!&rdquo;
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}

                {activeSuite === "whatsapp" && (
                  <motion.div
                    key="whatsapp-preview"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -12 }}
                    transition={{ duration: 0.28 }}
                    className="grid grid-cols-1 gap-4 md:grid-cols-3"
                  >
                    <div className="rounded-xl border border-emerald-500/30 bg-zinc-950/90 p-4">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-white">Cloud API v22.0 + Coexistence</span>
                        <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                          0% Markup
                        </span>
                      </div>
                      <p className="mt-2 text-xs text-zinc-400">
                        Keep using your WhatsApp Business mobile app AND run automated Cloud API
                        templates on the exact same phone number.
                      </p>
                      <div className="mt-3 flex items-center gap-2 text-[11px] text-emerald-300">
                        <CheckCircle2 className="h-3.5 w-3.5" /> 1-Click Meta Embedded Signup
                      </div>
                    </div>

                    <div className="rounded-xl border border-zinc-800 bg-zinc-950/90 p-4">
                      <div className="text-xs font-semibold text-white">
                        Live Auto-Reply &amp; Opt-Out Guard
                      </div>
                      <div className="mt-3 space-y-2 text-[11px]">
                        <div className="w-fit rounded-xl rounded-tl-none bg-zinc-800 px-3 py-1.5 text-zinc-200">
                          Customer: &ldquo;Send wholesale catalog&rdquo;
                        </div>
                        <div className="ml-auto w-fit rounded-xl rounded-tr-none bg-emerald-600/25 border border-emerald-500/30 px-3 py-1.5 text-emerald-100">
                          Auto-Reply (24h Free Window): Here&apos;s our live PDF catalog!
                        </div>
                      </div>
                    </div>

                    <div className="rounded-xl border border-zinc-800 bg-zinc-950/90 p-4">
                      <div className="text-xs font-semibold text-white">
                        Real-Time CRM Webhook Forwarder
                      </div>
                      <div className="mt-3 space-y-1.5 font-mono text-[11px] text-zinc-300">
                        <div className="text-emerald-400">✓ X-Hub-Signature-256 verified</div>
                        <div>→ Forwarded to Google Sheets / CRM</div>
                        <div className="text-zinc-400">Status: delivered → read ✓✓</div>
                      </div>
                    </div>
                  </motion.div>
                )}

                {activeSuite === "carousel" && (
                  <motion.div
                    key="carousel-preview"
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -12 }}
                    transition={{ duration: 0.28 }}
                    className="grid grid-cols-1 gap-4 md:grid-cols-3"
                  >
                    {[
                      {
                        slide: "01 / HOOK",
                        title: "Stop Switching Between 6 SaaS Tabs",
                        bg: "from-fuchsia-600/30 via-purple-900/40 to-zinc-950 border-fuchsia-500/40",
                      },
                      {
                        slide: "02 / VALUE",
                        title: "Generate 1080px Slides from Any YouTube URL",
                        bg: "from-indigo-600/30 via-slate-900/40 to-zinc-950 border-indigo-500/40",
                      },
                      {
                        slide: "03 / CTA",
                        title: "1-Click Publish to Instagram & Facebook",
                        bg: "from-amber-500/25 via-rose-900/30 to-zinc-950 border-amber-500/40",
                      },
                    ].map((card) => (
                      <div
                        key={card.slide}
                        className={`rounded-xl border bg-gradient-to-br p-5 flex flex-col justify-between min-h-[150px] ${card.bg}`}
                      >
                        <span className="text-[10px] font-bold tracking-widest text-zinc-300">
                          {card.slide}
                        </span>
                        <h4 className="mt-3 text-base font-extrabold leading-snug text-white">
                          {card.title}
                        </h4>
                        <span className="mt-4 text-[10px] text-zinc-400">
                          1080×1350 PNG • 6 Pro Themes
                        </span>
                      </div>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>

          {/* Key Metric Strip */}
          <StaggerContainer className="mt-12 grid grid-cols-2 gap-4 sm:grid-cols-4">
            {[
              { value: "3 Live", label: "Integrated AI SaaS Apps" },
              { value: "23 Tools", label: "Unified Streamable MCP Server" },
              { value: "0%", label: "WhatsApp Per-Message Markup" },
              { value: "1 Key", label: "Controls Humans, Claude & n8n" },
            ].map((stat) => (
              <StaggerItem key={stat.label}>
                <div className="rounded-xl border border-zinc-800/80 bg-zinc-900/40 px-4 py-3.5 text-center">
                  <div className="text-xl sm:text-2xl font-extrabold text-white">
                    {stat.value}
                  </div>
                  <div className="mt-0.5 text-xs text-zinc-400">{stat.label}</div>
                </div>
              </StaggerItem>
            ))}
          </StaggerContainer>
        </div>
      </section>

      {/* APPS CATALOG SECTION */}
      <section id="apps" className="mx-auto max-w-6xl px-5 py-20 md:py-24">
        <FadeInUp className="mb-12 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-indigo-400">
              The FlowCrisp Suite
            </p>
            <h2 className="mt-1 text-3xl sm:text-4xl font-bold text-white">
              Dedicated Apps. One Unified Brain.
            </h2>
          </div>
          <p className="max-w-md text-sm text-zinc-400">
            Every app stands strong on its own — and becomes unstoppable together via our shared
            workspace and 23-tool MCP Server.
          </p>
        </FadeInUp>

        <StaggerContainer className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {/* App 1: FlowCrisp Social */}
          <StaggerItem>
            <GlowCard
              accent="indigo"
              className="flex h-full flex-col justify-between bg-gradient-to-b from-indigo-500/10 to-zinc-900/70 p-6"
            >
              <div>
                <div className="mb-4 flex items-center justify-between">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-indigo-500/30 bg-indigo-500/15 text-indigo-300">
                    <Send className="h-5 w-5" />
                  </div>
                  <span className="rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                    LIVE NOW
                  </span>
                </div>
                <h3 className="text-xl font-bold text-white">FlowCrisp Social</h3>
                <p className="mt-2 text-sm leading-relaxed text-zinc-400">
                  Auto-publish &amp; schedule to Instagram, Facebook &amp; YouTube. Includes a
                  Unified Comments Reader and Pro YouTube SEO &amp; Outlier Engine.
                </p>
                <ul className="mt-4 space-y-2 text-xs text-zinc-300">
                  {[
                    "IG Reels, FB Pages & YouTube Shorts",
                    "Unified Comments Reader + JSON/Text Export",
                    "YouTube Outlier Engine (8 Filters + 12h Cache)",
                    "11 Social MCP Tools + /v2 REST API",
                  ].map((item) => (
                    <li key={item} className="flex items-center gap-2">
                      <Check className="h-3.5 w-3.5 text-indigo-400 shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="mt-6 flex items-center justify-between border-t border-zinc-800/80 pt-4">
                <Link
                  href="/social"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-300 hover:text-indigo-200 transition"
                >
                  Explore Social <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href={isLoggedIn ? "/app?tab=compose" : "/signup"}
                  className="text-xs font-medium text-zinc-400 hover:text-white transition"
                >
                  Launch →
                </Link>
              </div>
            </GlowCard>
          </StaggerItem>

          {/* App 2: FlowCrisp WhatsApp */}
          <StaggerItem>
            <GlowCard
              accent="emerald"
              className="flex h-full flex-col justify-between bg-gradient-to-b from-emerald-500/10 to-zinc-900/70 p-6"
            >
              <div>
                <div className="mb-4 flex items-center justify-between">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-emerald-500/30 bg-emerald-500/15 text-emerald-300">
                    <MessageCircle className="h-5 w-5" />
                  </div>
                  <span className="rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                    LIVE NOW
                  </span>
                </div>
                <h3 className="text-xl font-bold text-white">FlowCrisp WhatsApp</h3>
                <p className="mt-2 text-sm leading-relaxed text-zinc-400">
                  Official Meta WhatsApp Cloud API v22.0 + Coexistence with zero per-message markup.
                  Templates, 24h auto-replies, opt-out guard &amp; CRM forwarding.
                </p>
                <ul className="mt-4 space-y-2 text-xs text-zinc-300">
                  {[
                    "0% Markup — Pay Direct Meta Rates Only",
                    "1-Click Embedded Signup + Coexistence Mode",
                    "Auto STOP Opt-Out & 24h Keyword Auto-Replies",
                    "5 WhatsApp MCP Tools + CRM Webhook Forwarder",
                  ].map((item) => (
                    <li key={item} className="flex items-center gap-2">
                      <Check className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="mt-6 flex items-center justify-between border-t border-zinc-800/80 pt-4">
                <Link
                  href="/whatsapp"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-300 hover:text-emerald-200 transition"
                >
                  Explore WhatsApp <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href={isLoggedIn ? "/app?tab=whatsapp" : "/signup"}
                  className="text-xs font-medium text-zinc-400 hover:text-white transition"
                >
                  Launch →
                </Link>
              </div>
            </GlowCard>
          </StaggerItem>

          {/* App 3: AI Carousel Studio */}
          <StaggerItem>
            <GlowCard
              accent="fuchsia"
              className="flex h-full flex-col justify-between bg-gradient-to-b from-fuchsia-500/10 to-zinc-900/70 p-6"
            >
              <div>
                <div className="mb-4 flex items-center justify-between">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-fuchsia-500/30 bg-fuchsia-500/15 text-fuchsia-300">
                    <Layers className="h-5 w-5" />
                  </div>
                  <span className="rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                    LIVE NOW
                  </span>
                </div>
                <h3 className="text-xl font-bold text-white">AI Carousel Studio</h3>
                <p className="mt-2 text-sm leading-relaxed text-zinc-400">
                  Turn any topic prompt or YouTube link into crisp 1080px Instagram carousels with 6
                  pro visual themes, sticky split-screen editing &amp; 1-click publish.
                </p>
                <ul className="mt-4 space-y-2 text-xs text-zinc-300">
                  {[
                    "Prompt or YouTube URL → Complete Slide Deck",
                    "6 Curated Visual Themes + Live Split Editor",
                    "1080px High-Res Canvas PNG Export",
                    "5 Carousel MCP Tools + 1-Click Send to Social",
                  ].map((item) => (
                    <li key={item} className="flex items-center gap-2">
                      <Check className="h-3.5 w-3.5 text-fuchsia-400 shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="mt-6 flex items-center justify-between border-t border-zinc-800/80 pt-4">
                <Link
                  href="/carousel"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-fuchsia-300 hover:text-fuchsia-200 transition"
                >
                  Explore Carousel <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href={isLoggedIn ? "/app?tab=carousel" : "/signup"}
                  className="text-xs font-medium text-zinc-400 hover:text-white transition"
                >
                  Launch →
                </Link>
              </div>
            </GlowCard>
          </StaggerItem>
        </StaggerContainer>

        {/* Coming Soon Banner */}
        <FadeInUp delay={0.1} className="mt-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 rounded-2xl border border-zinc-800/80 bg-zinc-900/40 px-6 py-4">
            <div className="flex items-center gap-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-zinc-800 text-amber-300">
                <Zap className="h-5 w-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-white">
                    AI Faceless Reels Generator
                  </span>
                  <span className="rounded-full bg-zinc-800 px-2 py-0.5 text-[10px] font-semibold text-zinc-400">
                    COMING SOON
                  </span>
                </div>
                <p className="text-xs text-zinc-400">
                  Scripts, voiceovers, animated captions &amp; vertical video renders — included
                  automatically in FlowCrisp All-Access.
                </p>
              </div>
            </div>
            <Link
              href="#pricing"
              className="shrink-0 text-xs font-semibold text-indigo-300 hover:text-indigo-200"
            >
              Lock in All-Access →
            </Link>
          </div>
        </FadeInUp>
      </section>

      {/* UNIFIED MCP & AI AGENT CONTROL */}
      <section
        id="ai-control"
        className="border-y border-zinc-800/80 bg-zinc-900/30 py-20 md:py-24"
      >
        <div className="mx-auto max-w-6xl px-5">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-2 items-start">
            <FadeInUp className="space-y-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-indigo-400">
                Unified MCP Server v2.0.0 • 23 Live Tools
              </p>
              <h2 className="text-3xl sm:text-4xl font-bold text-white leading-tight">
                Let Claude, ChatGPT or Cursor Run Your Entire Stack
              </h2>
              <p className="text-sm leading-relaxed text-zinc-400">
                Every single FlowCrisp app — Social, WhatsApp, and Carousel Studio — exposes native
                tools on one Streamable HTTP MCP endpoint (<code className="text-indigo-300">/api/mcp</code>).
                Discovery is 100% public; execution is locked to your personal API key.
              </p>

              {/* Interactive Prompt Switcher */}
              <div className="space-y-2.5 pt-2">
                <p className="text-xs font-semibold text-zinc-300">
                  Try an AI Agent Scenario:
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
                          : "border-zinc-800 bg-zinc-950/70 text-zinc-400 hover:text-white"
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
                    desc: "Drop-in automation for n8n, Make & scripts",
                  },
                  {
                    icon: <ShieldCheck className="h-4 w-4 text-fuchsia-400" />,
                    title: "Multi-Tenant Isolation",
                    desc: "Per-user API keys, accounts & rate limits",
                  },
                ].map((feat) => (
                  <div
                    key={feat.title}
                    className="rounded-xl border border-zinc-800 bg-zinc-950/70 p-3.5"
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

            {/* Right Interactive Terminal + Config */}
            <FadeInUp delay={0.12} className="space-y-4">
              <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-5 shadow-2xl">
                <div className="mb-3 flex items-center justify-between text-xs">
                  <span className="flex items-center gap-2 font-semibold text-zinc-200">
                    <Terminal className="h-3.5 w-3.5 text-indigo-400" />
                    Live Agent Execution Preview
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
                      <span className="text-zinc-500">User Prompt: </span>
                      &ldquo;{MCP_SCENARIOS[activeMcp].prompt}&rdquo;
                    </div>
                    <div className="text-[11px] font-mono text-indigo-300">
                      → tools/call: <strong>{MCP_SCENARIOS[activeMcp].tool}</strong>
                    </div>
                    <pre className="overflow-x-auto rounded-xl border border-zinc-800/80 bg-black/50 p-3.5 text-[11px] leading-relaxed text-emerald-300">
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
        </div>
      </section>

      {/* PRICING SECTION */}
      <section id="pricing" className="mx-auto max-w-6xl px-5 py-20 md:py-24">
        <FadeInUp className="mb-12 text-center">
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-400">
            Transparent Global Pricing
          </p>
          <h2 className="mt-1 text-3xl sm:text-4xl font-bold text-white">
            Start Free. Scale with Single-App or All-Access.
          </h2>
          <p className="mt-2 text-sm text-zinc-400">
            Pay with International Cards (Stripe) or UPI / Cards (Razorpay). Zero hidden message
            markups.
          </p>

          {/* Currency Switcher */}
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
              Ready to Consolidate Your Growth Stack?
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-sm sm:text-base text-zinc-300">
              Launch FlowCrisp Social, WhatsApp Cloud API &amp; AI Carousel Studio under one login
              and one MCP Server.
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
                href="/whatsapp"
                className="inline-flex items-center gap-2 rounded-xl border border-zinc-700 bg-zinc-950/70 px-6 py-3 text-sm font-semibold text-white hover:bg-zinc-900 transition"
              >
                Explore WhatsApp (0% Markup)
              </Link>
            </div>
          </div>
        </FadeInUp>
      </section>

      <MarketingFooter />
    </div>
  );
}
