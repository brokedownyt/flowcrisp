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
  MessageCircle,
  Send,
  ShieldAlert,
  Smartphone,
  Webhook,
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
    text: "Welcome! Reply CATALOG, PRICE, or STOP to test live Cloud API rules & automatic opt-out.",
    time: "10:02 AM",
  },
];

const WA_MCP_TOOLS = [
  "flowcrisp_wa_list_accounts",
  "flowcrisp_wa_list_templates",
  "flowcrisp_wa_send_template",
  "flowcrisp_wa_send_text",
  "flowcrisp_wa_get_messages",
  "flowcrisp_wa_list_contacts",
  "flowcrisp_wa_import_contacts",
  "flowcrisp_wa_create_campaign",
  "flowcrisp_wa_send_interactive",
];

const WA_FAQS = [
  {
    q: "Does FlowCrisp charge any per-message markup on WhatsApp API?",
    a: "Zero! FlowCrisp charges 0% per-message markup. You connect directly to Meta's Official WhatsApp Cloud API v22.0 and pay Meta's direct rates only — saving 15%–25% compared to legacy BSPs.",
  },
  {
    q: "Can I keep using the WhatsApp Business mobile app on the same phone number?",
    a: "Yes! FlowCrisp supports Meta's Official Coexistence Mode via 1-Click Meta Embedded Signup, allowing your team to keep replying on the mobile app while FlowCrisp runs Cloud API templates and auto-replies on the same number.",
  },
  {
    q: "How does the Google Sheets / CRM Webhook Forwarder work?",
    a: "Every incoming message and delivery status verified by X-Hub-Signature-256 is forwarded non-blocking to your webhook URL. Our forwarder automatically follows HTTP 302 redirects so Google Apps Script / Google Sheets endpoints work seamlessly.",
  },
  {
    q: "How does automatic STOP opt-out protection work?",
    a: "Whenever a contact replies STOP, UNSUBSCRIBE, or opt-out keywords, FlowCrisp immediately flags them with an OPT-OUT badge in your SQLite database and blocks accidental outbound marketing messages.",
  },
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

        <div className="relative mx-auto max-w-6xl px-5 pt-16 pb-20 md:pt-24 md:pb-24 text-center">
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
            className="mx-auto max-w-4xl text-4xl font-black tracking-tight text-white sm:text-6xl leading-[1.06]"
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
            Stop paying 15%–25% markup per conversation to WATI, AiSensy, or Twilio. Connect in 1
            click via <strong className="text-zinc-200">Meta Embedded Signup</strong>, keep your
            WhatsApp Business mobile app active with{" "}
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
              href="#features"
              className="inline-flex items-center gap-2 rounded-xl border border-zinc-700 bg-zinc-900/80 px-6 py-3.5 text-sm font-semibold text-zinc-200 hover:bg-zinc-800 transition"
            >
              Scroll Through Features ↓
            </a>
          </motion.div>

          {/* Impact Metrics */}
          <StaggerContainer className="mt-14 grid grid-cols-2 gap-4 sm:grid-cols-4">
            {[
              { value: "98%", label: "WhatsApp Message Open Rate" },
              { value: "0%", label: "FlowCrisp Per-Message Markup" },
              { value: "24h Free", label: "Customer Service Auto-Replies" },
              { value: "v22.0", label: "Official Meta Cloud API + Coexistence" },
            ].map((s) => (
              <StaggerItem key={s.label}>
                <div className="rounded-2xl border border-zinc-800/80 bg-zinc-900/50 p-4">
                  <div className="text-2xl font-black text-emerald-300">{s.value}</div>
                  <div className="mt-1 text-xs text-zinc-400">{s.label}</div>
                </div>
              </StaggerItem>
            ))}
          </StaggerContainer>
        </div>
      </section>

      {/* SCROLL-REVEALED ALTERNATING FEATURE SHOWCASES (01 -> 04) */}
      <section id="features" className="mx-auto max-w-6xl px-5 py-20 md:py-28 space-y-24 md:space-y-32">
        {/* 01: COEXISTENCE + EMBEDDED SIGNUP */}
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 items-center">
          <FadeInUp className="lg:col-span-5 space-y-5">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/35 bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-300">
              01 · COEXISTENCE &amp; EMBEDDED SIGNUP
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-white leading-tight">
              Keep Your WhatsApp Business App AND Unlock Cloud API
            </h2>
            <p className="text-sm leading-relaxed text-zinc-400">
              No need to abandon your phone or buy a second SIM. Connect via 1-Click Meta Embedded
              Signup with Coexistence Mode (or Manual Connect) and run automated API workflows
              alongside your mobile WhatsApp Business app.
            </p>
            <ul className="space-y-2 text-xs sm:text-sm text-zinc-300">
              {[
                "1-Click Meta Embedded Signup with Coexistence support",
                "Manual Phone Number ID + System User Token option",
                "Multi-tenant isolated SQLite storage per workspace",
              ].map((pt) => (
                <li key={pt} className="flex items-start gap-2">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                  <span>{pt}</span>
                </li>
              ))}
            </ul>
          </FadeInUp>

          <FadeInUp delay={0.1} className="lg:col-span-7">
            <div className="rounded-3xl border border-emerald-500/30 bg-zinc-900/70 p-6 shadow-2xl grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-5">
                <Smartphone className="h-6 w-6 text-emerald-400" />
                <h3 className="mt-3 text-sm font-bold text-white">WhatsApp Business Mobile App</h3>
                <p className="mt-1.5 text-xs text-zinc-400">
                  Keep chatting 1:1 with VIP clients, sending voice notes &amp; checking status on
                  your existing phone.
                </p>
                <span className="mt-4 inline-block rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold text-emerald-300">
                  SYNCED LIVE ✓
                </span>
              </div>
              <div className="rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-5">
                <Bot className="h-6 w-6 text-emerald-300" />
                <h3 className="mt-3 text-sm font-bold text-white">FlowCrisp Cloud API v22.0</h3>
                <p className="mt-1.5 text-xs text-zinc-300">
                  Simultaneously fire approved templates, 24h auto-replies, CRM webhooks &amp; MCP
                  agent actions on the exact same number.
                </p>
                <span className="mt-4 inline-block rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[10px] font-bold text-emerald-200">
                  0% MARKUP ACTIVE ✓
                </span>
              </div>
            </div>
          </FadeInUp>
        </div>

        {/* 02: INTERACTIVE AUTO-REPLY & STOP OPT-OUT GUARD */}
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 items-center">
          <FadeInUp delay={0.1} className="lg:col-span-7 order-2 lg:order-1">
            <div className="rounded-3xl border border-emerald-500/30 bg-zinc-900/80 p-5 shadow-2xl">
              <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-300">
                    <MessageCircle className="h-4 w-4" />
                  </div>
                  <div className="text-xs font-bold text-white flex items-center gap-2">
                    Live Inbox Simulator
                    {optedOut ? (
                      <span className="rounded-full bg-rose-500/20 border border-rose-500/40 px-2 py-0.5 text-[10px] text-rose-300">
                        OPT-OUT
                      </span>
                    ) : (
                      <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] text-emerald-300">
                        24h Window Open
                      </span>
                    )}
                  </div>
                </div>
                <span className="font-mono text-[10px] text-zinc-500">Click below to test</span>
              </div>

              <div className="mt-4 max-h-56 space-y-2.5 overflow-y-auto pr-1">
                <AnimatePresence initial={false}>
                  {messages.map((m) => (
                    <motion.div
                      key={m.id}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      className={`flex ${
                        m.from === "customer"
                          ? "justify-start"
                          : m.from === "system"
                          ? "justify-center"
                          : "justify-end"
                      }`}
                    >
                      {m.from === "system" ? (
                        <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-[11px] text-rose-200">
                          {m.text}
                        </div>
                      ) : (
                        <div
                          className={`max-w-[82%] rounded-2xl px-3.5 py-2 text-xs ${
                            m.from === "customer"
                              ? "rounded-tl-none bg-zinc-800 text-zinc-100"
                              : "rounded-tr-none bg-emerald-600/25 border border-emerald-500/35 text-emerald-50"
                          }`}
                        >
                          <p>{m.text}</p>
                          <div className="mt-1 flex items-center justify-end gap-1 text-[10px] text-zinc-400">
                            <span>{m.time}</span>
                            {m.from === "bot" && <CheckCheck className="h-3 w-3 text-sky-400" />}
                          </div>
                        </div>
                      )}
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>

              <div className="mt-4 flex flex-wrap gap-2 border-t border-zinc-800 pt-3.5">
                <button
                  type="button"
                  onClick={() => triggerCustomerMessage("CATALOG")}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/25 transition"
                >
                  <Send className="h-3 w-3" /> Send &ldquo;CATALOG&rdquo;
                </button>
                <button
                  type="button"
                  onClick={() => triggerCustomerMessage("PRICE")}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-teal-500/40 bg-teal-500/15 px-3 py-1.5 text-xs font-semibold text-teal-200 hover:bg-teal-500/25 transition"
                >
                  <Send className="h-3 w-3" /> Send &ldquo;PRICE&rdquo;
                </button>
                <button
                  type="button"
                  onClick={() => triggerCustomerMessage("STOP")}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-500/15 px-3 py-1.5 text-xs font-semibold text-rose-200 hover:bg-rose-500/25 transition"
                >
                  <ShieldAlert className="h-3 w-3" /> Test &ldquo;STOP&rdquo; Opt-Out
                </button>
              </div>
            </div>
          </FadeInUp>

          <FadeInUp className="lg:col-span-5 order-1 lg:order-2 space-y-5">
            <div className="inline-flex items-center gap-2 rounded-full border border-teal-500/35 bg-teal-500/15 px-3 py-1 text-xs font-bold text-teal-300">
              02 · 24H AUTO-REPLIES &amp; OPT-OUT GUARD
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-white leading-tight">
              Instant Keyword Auto-Replies &amp; Automatic STOP Compliance
            </h2>
            <p className="text-sm leading-relaxed text-zinc-400">
              Reply automatically to customer inquiries inside Meta&apos;s free 24-hour service
              window. If anyone replies STOP, FlowCrisp immediately flags them with an{" "}
              <code className="text-rose-300">OPT-OUT</code> badge to protect your phone quality
              rating.
            </p>
          </FadeInUp>
        </div>

        {/* 03: LIVE TEMPLATE SYNC & STARTER PACKS */}
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 items-center">
          <FadeInUp className="lg:col-span-5 space-y-5">
            <div className="inline-flex items-center gap-2 rounded-full border border-cyan-500/35 bg-cyan-500/15 px-3 py-1 text-xs font-bold text-cyan-300">
              03 · LIVE META TEMPLATES &amp; STARTER PACK
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-white leading-tight">
              Sync, Create &amp; Dispatch Approved Templates in Seconds
            </h2>
            <p className="text-sm leading-relaxed text-zinc-400">
              Pull all existing Meta templates in 1 click, submit new templates right from the
              dashboard, or deploy our 1-click B2B Wholesale Starter Pack and track real-time{" "}
              <code className="text-emerald-300">sent / delivered / read / failed</code> receipts.
            </p>
          </FadeInUp>

          <FadeInUp delay={0.1} className="lg:col-span-7">
            <div className="rounded-3xl border border-zinc-800 bg-zinc-900/70 p-5 sm:p-6 shadow-2xl space-y-3">
              {[
                {
                  name: "order_confirmation_v1",
                  cat: "UTILITY",
                  status: "APPROVED",
                  preview: "Hi {{1}}, your order #{{2}} is confirmed and ships today!",
                },
                {
                  name: "wholesale_catalog_drop",
                  cat: "MARKETING",
                  status: "APPROVED",
                  preview: "New seasonal wholesale pricing is live! Reply CATALOG for PDF.",
                },
                {
                  name: "payment_receipt_instant",
                  cat: "UTILITY",
                  status: "APPROVED",
                  preview: "Received {{1}} for Invoice #{{2}}. Thank you for your business!",
                },
              ].map((tpl) => (
                <div
                  key={tpl.name}
                  className="rounded-2xl border border-zinc-800 bg-zinc-950/90 p-4"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-2 font-mono font-bold text-white">
                      <FileText className="h-3.5 w-3.5 text-emerald-400" />
                      {tpl.name}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-zinc-800 px-2 py-0.5 text-[10px] text-zinc-300">
                        {tpl.cat}
                      </span>
                      <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-bold text-emerald-300">
                        {tpl.status}
                      </span>
                    </div>
                  </div>
                  <p className="mt-2 text-xs text-zinc-400">{tpl.preview}</p>
                </div>
              ))}
            </div>
          </FadeInUp>
        </div>

        {/* 04: REAL-TIME CRM WEBHOOK FORWARDER */}
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 items-center">
          <FadeInUp delay={0.1} className="lg:col-span-7 order-2 lg:order-1">
            <div className="rounded-3xl border border-zinc-800 bg-zinc-950 p-5 sm:p-6 shadow-2xl">
              <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
                <span className="flex items-center gap-2 text-xs font-bold text-white">
                  <Webhook className="h-4 w-4 text-emerald-400" />
                  Live Webhook &amp; CRM Forwarder Pipeline
                </span>
                <span className="rounded bg-emerald-500/15 px-2 py-0.5 font-mono text-[10px] text-emerald-300">
                  302-SAFE
                </span>
              </div>
              <div className="mt-4 space-y-2 font-mono text-[11px]">
                {webhookEvents.map((ev, idx) => (
                  <div
                    key={`${ev}-${idx}`}
                    className="rounded-xl border border-zinc-800 bg-zinc-900/70 px-3.5 py-2.5 text-zinc-200"
                  >
                    <span className="text-emerald-400 mr-2">›</span>
                    {ev}
                  </div>
                ))}
              </div>
            </div>
          </FadeInUp>

          <FadeInUp className="lg:col-span-5 order-1 lg:order-2 space-y-5">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/35 bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-300">
              04 · CRM WEBHOOK FORWARDER &amp; MCP
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-white leading-tight">
              Push Every Inbound Lead Straight to Google Sheets or Your CRM
            </h2>
            <p className="text-sm leading-relaxed text-zinc-400">
              Every Meta event is verified with timing-safe{" "}
              <code className="text-emerald-300">X-Hub-Signature-256</code> and forwarded
              non-blocking with HTTP 302 redirect support — ready for Google Apps Script, n8n,
              Make, or custom backends.
            </p>
          </FadeInUp>
        </div>
      </section>

      {/* GO LIVE IN 4 STEPS */}
      <section className="border-y border-zinc-800/80 bg-zinc-900/30 py-20 px-5">
        <div className="mx-auto max-w-6xl">
          <FadeInUp className="mb-12 text-center">
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
              Go Live in Minutes
            </p>
            <h2 className="mt-1 text-3xl font-extrabold text-white">
              4 Simple Steps to Official WhatsApp Cloud API
            </h2>
          </FadeInUp>

          <StaggerContainer className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              ["01", "Create Free Account", "Sign up on FlowCrisp in 30 seconds — no credit card required."],
              ["02", "1-Click Meta Signup", "Connect your Meta Business Portfolio with Coexistence enabled."],
              ["03", "Sync Templates & Rules", "Load approved Meta templates & set 24h keyword auto-replies."],
              ["04", "Automate via UI or MCP", "Send templates, forward leads to CRM, or control via Claude."],
            ].map(([num, title, desc]) => (
              <StaggerItem key={num}>
                <div className="h-full rounded-2xl border border-zinc-800 bg-zinc-950/90 p-5">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-500/15 font-mono text-xs font-bold text-emerald-300 border border-emerald-500/30">
                    {num}
                  </span>
                  <h3 className="mt-4 text-base font-bold text-white">{title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">{desc}</p>
                </div>
              </StaggerItem>
            ))}
          </StaggerContainer>
        </div>
      </section>

      {/* WHATSAPP PRICING */}
      <section id="pricing" className="mx-auto max-w-6xl px-5 pt-20">
        <FadeInUp className="mb-10 text-center">
          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
            Simple, Transparent WhatsApp Pricing
          </p>
          <h2 className="mt-1 text-3xl sm:text-4xl font-extrabold text-white">
            40%–75% Cheaper Than WATI &amp; AiSensy — With 0% Meta Markup
          </h2>
          <p className="mx-auto mt-2 max-w-2xl text-sm text-zinc-400">
            Buy FlowCrisp WhatsApp standalone or bundle with Social &amp; Carousel Studio for 28% All-Access savings.
            Pay Meta&apos;s direct conversation rates with zero FlowCrisp markup.
          </p>
        </FadeInUp>

        <StaggerContainer className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {[
            {
              badge: "STANDALONE WHATSAPP",
              name: "WhatsApp Pro",
              priceInr: "₹599",
              priceUsd: "$15",
              compare: "vs WATI ₹2,499/mo + 15–20% markup",
              href: isLoggedIn ? "/app?tab=billing&apps=whatsapp" : "/signup?apps=whatsapp",
              highlight: true,
              features: [
                "1 Official Meta WhatsApp Number + Coexistence",
                "0% Markup on Meta Conversation Rates",
                "2-Way Team Chat Inbox + Interactive Buttons & Media",
                "Bulk Broadcast Campaigns + 5,000 CSV CRM Contacts",
                "Auto-Reply Rules, STOP Guard, Sheets CRM & 9 MCP Tools",
              ],
            },
            {
              badge: "ALL 3 APPS • SAVE 28%",
              name: "FlowCrisp All-Access",
              priceInr: "₹899",
              priceUsd: "$25",
              compare: "WhatsApp + Social + AI Carousel Studio",
              href: isLoggedIn ? "/app?tab=billing&apps=social,whatsapp,carousel" : "/signup?apps=social,whatsapp,carousel",
              highlight: false,
              features: [
                "2 WhatsApp Numbers & 25,000 CRM Contacts (0% Markup)",
                "FlowCrisp Social (25 Accounts, 1,500 Posts/mo, YT SEO)",
                "Unlimited 1080px AI Carousel Studio + Brand Kits",
                "All 28 Unified MCP Tools & REST API",
              ],
            },
            {
              badge: "MULTI-CLIENT SCALE",
              name: "Agency Unlimited",
              priceInr: "₹1,999",
              priceUsd: "$59",
              compare: "Built for agencies & high-volume D2C brands",
              href: isLoggedIn ? "/app?tab=billing" : "/signup",
              highlight: false,
              features: [
                "5 WhatsApp Business Numbers (0% Markup)",
                "Unlimited CSV CRM Contacts & Broadcast Campaigns",
                "Unlimited Social Accounts + 5,000 Posts/mo",
                "Multi-Project API Keys & Priority Support",
              ],
            },
          ].map((tier) => (
            <StaggerItem key={tier.name}>
              <div
                className={`flex h-full flex-col justify-between rounded-2xl border p-6 ${
                  tier.highlight
                    ? "border-emerald-500 bg-gradient-to-b from-emerald-500/15 to-zinc-950 shadow-xl shadow-emerald-500/10"
                    : "border-zinc-800 bg-zinc-900/60"
                }`}
              >
                <div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold tracking-wide ${
                      tier.highlight
                        ? "bg-emerald-500 text-zinc-950"
                        : "bg-zinc-800 text-zinc-300"
                    }`}
                  >
                    {tier.badge}
                  </span>
                  <h3 className="mt-3 text-xl font-extrabold text-white">{tier.name}</h3>
                  <div className="mt-3 flex items-baseline gap-2">
                    <span className="text-3xl font-extrabold text-white">{tier.priceInr}</span>
                    <span className="text-xs text-zinc-400">/ mo ({tier.priceUsd} USD)</span>
                  </div>
                  <p className="mt-1 text-[11px] font-medium text-emerald-400">{tier.compare}</p>
                  <ul className="mt-5 space-y-2.5 text-xs text-zinc-300">
                    {tier.features.map((f) => (
                      <li key={f} className="flex items-start gap-2">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <Link
                  href={tier.href}
                  className={`mt-6 flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-bold transition ${
                    tier.highlight
                      ? "bg-emerald-500 text-zinc-950 hover:bg-emerald-400"
                      : "border border-zinc-700 bg-zinc-800 text-white hover:bg-zinc-700"
                  }`}
                >
                  Get {tier.name}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </StaggerItem>
          ))}
        </StaggerContainer>
      </section>

      {/* COMPARISON TABLE */}
      <section className="mx-auto max-w-5xl px-5 py-20">
        <FadeInUp className="mb-10 text-center">
          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
            Transparent Cost Advantage
          </p>
          <h2 className="mt-1 text-3xl font-extrabold text-white">
            FlowCrisp WhatsApp vs Legacy BSPs
          </h2>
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
                  ["Monthly Platform Price", "₹599 / $15 mo", "₹2,499 / $49 mo", "₹999–₹2,399 mo", "Pay-per-msg"],
                  ["Per-Message Markup on Meta Rates", "0% (Direct Meta)", "15–20% Markup", "10–15% Markup", "Per-Msg Fee"],
                  ["WhatsApp Business App Coexistence", true, false, false, false],
                  ["2-Way Team Chat + Bulk Broadcasts", true, true, true, false],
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
      </section>

      {/* MCP TOOLS + FAQ */}
      <section className="mx-auto max-w-6xl px-5 pb-20 space-y-20">
        <FadeInUp className="rounded-3xl border border-emerald-500/30 bg-gradient-to-br from-emerald-600/15 via-zinc-900 to-zinc-950 p-8 sm:p-12">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-8">
            <div className="max-w-xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
                AI-Native Messaging
              </p>
              <h2 className="mt-1 text-2xl sm:text-3xl font-extrabold text-white">
                9 WhatsApp MCP Tools Ready for Your AI Agents
              </h2>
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
                href={isLoggedIn ? "/app?tab=billing&apps=whatsapp" : "/signup?apps=whatsapp"}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-3.5 text-sm font-semibold text-white shadow-xl shadow-emerald-600/25 hover:bg-emerald-500 transition"
              >
                {isLoggedIn ? "Get WhatsApp Pro (₹599/mo)" : "Launch WhatsApp Pro"}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </FadeInUp>

        <div className="mx-auto max-w-3xl">
          <FadeInUp className="mb-8 text-center">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white">
              WhatsApp Cloud API FAQs
            </h2>
          </FadeInUp>
          <FaqAccordion items={WA_FAQS} />
        </div>
      </section>

      <MarketingFooter />
    </div>
  );
}
