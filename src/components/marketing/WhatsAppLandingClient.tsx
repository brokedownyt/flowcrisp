"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowRight,
  Bot,
  Check,
  CheckCheck,
  FileText,
  Lock,
  MessageCircle,
  Send,
  ShieldAlert,
  Smartphone,
  Webhook,
  X,
  Zap,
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

type SimMessage = {
  id: number;
  from: "customer" | "bot" | "system";
  text: string;
  time: string;
};

const INITIAL_CHAT: SimMessage[] = [
  {
    id: 1,
    from: "bot",
    text: "Welcome to FlowCrisp Demo Store! Reply CATALOG, PRICE, or STOP to test live Cloud API rules.",
    time: "10:02 AM",
  },
];

const WA_MCP_TOOLS = [
  "flowcrisp_wa_list_accounts",
  "flowcrisp_wa_list_templates",
  "flowcrisp_wa_send_template",
  "flowcrisp_wa_send_text",
  "flowcrisp_wa_get_messages",
];

export function WhatsAppLandingClient({ isLoggedIn }: { isLoggedIn: boolean }) {
  const [messages, setMessages] = useState<SimMessage[]>(INITIAL_CHAT);
  const [optedOut, setOptedOut] = useState(false);
  const [webhookEvents, setWebhookEvents] = useState<string[]>([
    "GET /api/webhooks/whatsapp → timingSafeEqual verified ✓",
    "Meta Cloud API v22.0 + Coexistence connected ✓",
  ]);

  const triggerCustomerMessage = (trigger: "CATALOG" | "PRICE" | "STOP") => {
    const now = "10:04 AM";
    const idBase = Date.now();

    if (trigger === "STOP") {
      setOptedOut(true);
      setMessages((prev) => [
        ...prev,
        { id: idBase, from: "customer", text: "STOP", time: now },
        {
          id: idBase + 1,
          from: "system",
          text: "OPT-OUT detected automatically. Future outbound marketing templates blocked for this contact.",
          time: now,
        },
      ]);
      setWebhookEvents((prev) => [
        "POST X-Hub-Signature-256 verified ✓",
        "Auto OPT-OUT flag saved to wa_contacts (STOP)",
        "CRM Webhook Forwarded (200 OK → Google Sheets)",
        ...prev.slice(0, 2),
      ]);
      return;
    }

    setOptedOut(false);
    const replyText =
      trigger === "CATALOG"
        ? "Here is our 2026 Wholesale Catalog PDF + live order link. (Sent inside 24h free window — $0 Meta fee!)"
        : "Starter wholesale MOQ starts at 50 units with direct factory dispatch. Reply with your quantity for an instant quote!";

    setMessages((prev) => [
      ...prev,
      { id: idBase, from: "customer", text: trigger, time: now },
      { id: idBase + 1, from: "bot", text: replyText, time: now },
    ]);
    setWebhookEvents((prev) => [
      "POST X-Hub-Signature-256 verified ✓",
      `Keyword rule matched: "${trigger}" → 24h free auto-reply sent`,
      "CRM Webhook Forwarded (HTTP 302-safe → Google Sheets)",
      ...prev.slice(0, 2),
    ]);
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      <MarketingNavbar isLoggedIn={isLoggedIn} />

      {/* HERO */}
      <section className="relative overflow-hidden border-b border-zinc-800/80">
        <AmbientOrbs variant="whatsapp" />

        <div className="relative mx-auto max-w-6xl px-5 pt-16 pb-20 md:pt-24 md:pb-28">
          <div className="text-center">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45 }}
              className="mx-auto mb-6 inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-4 py-1.5 text-xs font-medium text-emerald-300"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              Official Meta WhatsApp Cloud API v22.0 + Coexistence
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.08 }}
              className="mx-auto max-w-4xl text-4xl font-extrabold tracking-tight text-white sm:text-6xl leading-[1.08]"
            >
              Official WhatsApp API.{" "}
              <span className="bg-gradient-to-r from-emerald-400 via-teal-300 to-cyan-400 bg-clip-text text-transparent">
                Zero Per-Message Markup.
              </span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.16 }}
              className="mx-auto mt-6 max-w-2xl text-base sm:text-lg text-zinc-400 leading-relaxed"
            >
              Stop paying 15%–25% markup per WhatsApp conversation to WATI, AiSensy, or Twilio.
              Connect in 1 click via <strong className="text-zinc-200">Meta Embedded Signup</strong>,
              keep using your WhatsApp Business mobile app with{" "}
              <strong className="text-zinc-200">Coexistence</strong>, and automate templates,
              auto-replies &amp; CRM webhooks via UI or MCP.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.24 }}
              className="mt-9 flex flex-wrap items-center justify-center gap-3.5"
            >
              <Link
                href={isLoggedIn ? "/app?tab=whatsapp" : "/signup"}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-3.5 text-sm font-semibold text-white shadow-xl shadow-emerald-600/25 hover:bg-emerald-500 transition"
              >
                {isLoggedIn ? "Open FlowCrisp WhatsApp" : "Connect WhatsApp Free"}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="#wa-simulator"
                className="inline-flex items-center gap-2 rounded-xl border border-zinc-700 bg-zinc-900/80 px-6 py-3.5 text-sm font-semibold text-zinc-200 hover:bg-zinc-800 transition"
              >
                Test Live Auto-Reply Simulator
              </a>
            </motion.div>
          </div>

          {/* LIVE INTERACTIVE WHATSAPP SIMULATOR */}
          <motion.div
            id="wa-simulator"
            initial={{ opacity: 0, y: 28 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.3 }}
            className="mt-14 grid grid-cols-1 gap-6 lg:grid-cols-12 items-stretch"
          >
            {/* Left: Simulated WhatsApp Phone */}
            <div className="lg:col-span-7 rounded-2xl border border-emerald-500/30 bg-zinc-900/80 p-5 shadow-2xl backdrop-blur-xl flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between border-b border-zinc-800 pb-3.5">
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                      <MessageCircle className="h-4 w-4" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2 text-sm font-bold text-white">
                        FlowCrisp Business API
                        {optedOut ? (
                          <span className="rounded-full bg-rose-500/20 border border-rose-500/40 px-2 py-0.5 text-[10px] font-semibold text-rose-300">
                            OPT-OUT
                          </span>
                        ) : (
                          <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                            Coexistence Active
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-zinc-400">
                        Cloud API v22.0 • 24h Service Window Open
                      </div>
                    </div>
                  </div>
                  <span className="text-[11px] font-mono text-zinc-500">0% markup</span>
                </div>

                {/* Chat Thread */}
                <div className="mt-4 max-h-60 space-y-2.5 overflow-y-auto pr-1">
                  <AnimatePresence initial={false}>
                    {messages.map((m) => (
                      <motion.div
                        key={m.id}
                        initial={{ opacity: 0, y: 8, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        transition={{ duration: 0.22 }}
                        className={`flex ${
                          m.from === "customer"
                            ? "justify-start"
                            : m.from === "system"
                            ? "justify-center"
                            : "justify-end"
                        }`}
                      >
                        {m.from === "system" ? (
                          <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-[11px] font-medium text-rose-200">
                            {m.text}
                          </div>
                        ) : (
                          <div
                            className={`max-w-[82%] rounded-2xl px-3.5 py-2 text-xs leading-relaxed ${
                              m.from === "customer"
                                ? "rounded-tl-none bg-zinc-800 text-zinc-100"
                                : "rounded-tr-none bg-emerald-600/25 border border-emerald-500/35 text-emerald-50"
                            }`}
                          >
                            <p>{m.text}</p>
                            <div className="mt-1 flex items-center justify-end gap-1 text-[10px] text-zinc-400">
                              <span>{m.time}</span>
                              {m.from === "bot" && (
                                <CheckCheck className="h-3 w-3 text-sky-400" />
                              )}
                            </div>
                          </div>
                        )}
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </div>
              </div>

              {/* Interactive Trigger Buttons */}
              <div className="mt-4 border-t border-zinc-800 pt-3.5">
                <p className="mb-2 text-[11px] text-zinc-400">
                  Simulate an incoming customer WhatsApp message:
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => triggerCustomerMessage("CATALOG")}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3.5 py-2 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/25 transition"
                  >
                    <Send className="h-3 w-3" /> Send &ldquo;CATALOG&rdquo;
                  </button>
                  <button
                    type="button"
                    onClick={() => triggerCustomerMessage("PRICE")}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-teal-500/40 bg-teal-500/15 px-3.5 py-2 text-xs font-semibold text-teal-200 hover:bg-teal-500/25 transition"
                  >
                    <Send className="h-3 w-3" /> Send &ldquo;PRICE&rdquo;
                  </button>
                  <button
                    type="button"
                    onClick={() => triggerCustomerMessage("STOP")}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/15 px-3.5 py-2 text-xs font-semibold text-rose-200 hover:bg-rose-500/25 transition"
                  >
                    <ShieldAlert className="h-3 w-3" /> Send &ldquo;STOP&rdquo; (Test Opt-Out)
                  </button>
                </div>
              </div>
            </div>

            {/* Right: Real-Time Webhook & CRM Pipeline */}
            <div className="lg:col-span-5 rounded-2xl border border-zinc-800 bg-zinc-950/90 p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
                  <span className="flex items-center gap-2 text-xs font-bold text-white">
                    <Webhook className="h-4 w-4 text-emerald-400" />
                    Multi-Tenant Webhook &amp; CRM Forwarder
                  </span>
                  <span className="rounded bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] text-emerald-300">
                    LIVE
                  </span>
                </div>

                <div className="mt-4 space-y-2 font-mono text-[11px]">
                  {webhookEvents.map((ev, idx) => (
                    <motion.div
                      key={`${ev}-${idx}`}
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      className="rounded-lg border border-zinc-800/90 bg-zinc-900/70 px-3 py-2 text-zinc-200"
                    >
                      <span className="text-emerald-400 mr-1.5">›</span>
                      {ev}
                    </motion.div>
                  ))}
                </div>
              </div>

              <div className="mt-5 rounded-xl border border-zinc-800 bg-zinc-900/50 p-3.5 text-xs text-zinc-400">
                <strong className="text-zinc-200">Google Sheets &amp; Apps Script Ready:</strong>{" "}
                Our non-blocking CRM webhook forwarder follows HTTP 302 redirects automatically so
                inbound leads land straight in your spreadsheet or CRM in milliseconds.
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* FEATURE BENTO GRID */}
      <section className="mx-auto max-w-6xl px-5 py-20">
        <FadeInUp className="mb-12 text-center">
          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
            Production-Grade Cloud API Infrastructure
          </p>
          <h2 className="mt-1 text-3xl sm:text-4xl font-bold text-white">
            Built for High-Volume Businesses &amp; AI Workflows
          </h2>
        </FadeInUp>

        <StaggerContainer className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {[
            {
              icon: Smartphone,
              title: "Meta Embedded Signup + Coexistence",
              desc: "Connect your WABA in 60 seconds and keep using the official WhatsApp Business mobile app on the exact same number.",
            },
            {
              icon: FileText,
              title: "Live Template Sync & Starter Packs",
              desc: "Sync approved Meta templates, quick-create new ones, or deploy our 1-click B2B Wholesale Starter Pack instantly.",
            },
            {
              icon: Zap,
              title: "24h Free-Window Auto-Replies",
              desc: "Trigger instant keyword-matched replies inside Meta's 24-hour customer service window with zero conversation cost.",
            },
            {
              icon: Lock,
              title: "Timing-Safe Signature Verification",
              desc: "Every Meta webhook is verified with X-Hub-Signature-256 and logged idempotently with sent/delivered/read/failed status.",
            },
            {
              icon: ShieldAlert,
              title: "Automatic STOP Opt-Out Guard",
              desc: "Instant compliance: contacts replying STOP are flagged with an OPT-OUT badge and protected from accidental outreach.",
            },
            {
              icon: Bot,
              title: "5 WhatsApp MCP Tools + REST API",
              desc: "Let Claude, ChatGPT, or n8n list templates, dispatch messages, and read live inbox history via /v2/whatsapp/* or /api/mcp.",
            },
          ].map((feat) => {
            const Icon = feat.icon;
            return (
              <StaggerItem key={feat.title}>
                <GlowCard accent="emerald" className="h-full p-6">
                  <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-500/30 bg-emerald-500/15 text-emerald-300">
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

      {/* COMPARISON TABLE: FLOWCRISP VS WATI / AISENSY / TWILIO */}
      <section className="border-y border-zinc-800/80 bg-zinc-900/30 py-20 px-5">
        <div className="mx-auto max-w-5xl">
          <FadeInUp className="mb-10 text-center">
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
              Transparent Cost Advantage
            </p>
            <h2 className="mt-1 text-3xl font-bold text-white">
              FlowCrisp WhatsApp vs Legacy BSPs
            </h2>
            <p className="mt-2 text-sm text-zinc-400">
              Pay Meta directly with 0% per-message markup — save thousands every year as you scale.
            </p>
          </FadeInUp>

          <FadeInUp>
            <div className="overflow-x-auto rounded-2xl border border-zinc-800 bg-zinc-950/90">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-zinc-800 text-zinc-400">
                    <th className="px-5 py-4 font-semibold">Feature</th>
                    <th className="px-5 py-4 font-bold text-emerald-300">FlowCrisp WhatsApp</th>
                    <th className="px-5 py-4 font-semibold">WATI</th>
                    <th className="px-5 py-4 font-semibold">AiSensy</th>
                    <th className="px-5 py-4 font-semibold">Twilio</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/70">
                  {[
                    ["Per-Message Markup on Meta Rates", "0% (Direct Meta)", "15–20% Markup", "10–15% Markup", "Per-Msg Fee"],
                    ["WhatsApp Business App Coexistence", true, false, false, false],
                    ["Native MCP Server for Claude / AI Agents", true, false, false, false],
                    ["HTTP 302-Safe Google Sheets CRM Forwarder", true, false, false, false],
                    ["Auto STOP Opt-Out Detection & Enforcement", true, true, true, false],
                    ["Included in All-Access AI Suite", true, false, false, false],
                  ].map(([label, fc, wati, aisensy, twilio]) => (
                    <tr key={String(label)} className="hover:bg-zinc-900/40">
                      <td className="px-5 py-3.5 font-medium text-zinc-200">{label}</td>
                      <td className="px-5 py-3.5 font-semibold text-emerald-400">
                        {typeof fc === "string" ? (
                          fc
                        ) : (
                          <span className="inline-flex items-center gap-1">
                            <Check className="h-4 w-4" /> Yes
                          </span>
                        )}
                      </td>
                      {[wati, aisensy, twilio].map((val, idx) => (
                        <td key={idx} className="px-5 py-3.5 text-zinc-400">
                          {typeof val === "string" ? (
                            <span className="text-rose-300/90">{val}</span>
                          ) : val ? (
                            <Check className="h-4 w-4 text-zinc-400" />
                          ) : (
                            <X className="h-4 w-4 text-zinc-600" />
                          )}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </FadeInUp>
        </div>
      </section>

      {/* MCP TOOLS CTA */}
      <section className="mx-auto max-w-6xl px-5 py-20">
        <FadeInUp className="rounded-3xl border border-emerald-500/30 bg-gradient-to-br from-emerald-600/15 via-zinc-900 to-zinc-950 p-8 sm:p-12">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-8">
            <div className="max-w-xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
                AI-Native Messaging
              </p>
              <h2 className="mt-1 text-2xl sm:text-3xl font-bold text-white">
                5 WhatsApp MCP Tools Ready for Your AI Agents
              </h2>
              <p className="mt-2 text-sm text-zinc-400">
                Give Claude, ChatGPT, or custom agents controlled access to list templates, send
                approved notifications, and inspect customer threads securely.
              </p>
              <div className="mt-5 flex flex-wrap gap-2">
                {WA_MCP_TOOLS.map((tool) => (
                  <code
                    key={tool}
                    className="rounded-lg border border-emerald-500/25 bg-zinc-950/90 px-2.5 py-1 text-[11px] text-emerald-200"
                  >
                    {tool}
                  </code>
                ))}
              </div>
            </div>

            <div className="shrink-0">
              <Link
                href={isLoggedIn ? "/app?tab=whatsapp" : "/signup"}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-3.5 text-sm font-semibold text-white shadow-xl shadow-emerald-600/25 hover:bg-emerald-500 transition"
              >
                {isLoggedIn ? "Launch FlowCrisp WhatsApp" : "Start Free with WhatsApp"}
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
