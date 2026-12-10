"use client";

import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  CheckCircle2,
  ChevronUp,
  HelpCircle,
  Lightbulb,
  Loader2,
  Rocket,
  Send,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import type {
  SupportAppScope,
  SupportRequestItem,
  SupportRequestType,
  SupportStatus,
} from "@/lib/support";
import { MarketingNavbar } from "./MarketingNavbar";
import { MarketingFooter } from "./MarketingFooter";
import { AmbientOrbs, FadeInUp } from "./MotionPrimitives";

const REQUEST_TYPES: Array<{
  id: SupportRequestType;
  label: string;
  desc: string;
  icon: typeof HelpCircle;
  accent: string;
}> = [
  {
    id: "support",
    label: "Request Support",
    desc: "Account help, API/MCP setup, or bug report",
    icon: HelpCircle,
    accent: "border-sky-500/50 bg-sky-500/15 text-sky-200",
  },
  {
    id: "feature_request",
    label: "Request a Feature",
    desc: "Suggest an upgrade to Social, WhatsApp, or Carousel",
    icon: Lightbulb,
    accent: "border-indigo-500/50 bg-indigo-500/15 text-indigo-200",
  },
  {
    id: "new_tool",
    label: "Demand a New Tool",
    desc: "Tell us which brand-new AI app FlowCrisp should build next",
    icon: Rocket,
    accent: "border-fuchsia-500/50 bg-fuchsia-500/15 text-fuchsia-200",
  },
];

const STATUS_BADGE: Record<SupportStatus, string> = {
  open: "bg-zinc-800 text-zinc-300 border-zinc-700",
  in_review: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  planned: "bg-indigo-500/15 text-indigo-300 border-indigo-500/30",
  resolved: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
};

export function SupportHubClient({
  isLoggedIn,
  isAdmin,
  initialName,
  initialEmail,
  initialType,
  initialCommunity,
  initialMyRequests,
}: {
  isLoggedIn: boolean;
  isAdmin: boolean;
  initialName: string;
  initialEmail: string;
  initialType: SupportRequestType;
  initialCommunity: SupportRequestItem[];
  initialMyRequests: SupportRequestItem[];
}) {
  const [type, setType] = useState<SupportRequestType>(initialType);
  const [appScope, setAppScope] = useState<SupportAppScope>(
    initialType === "new_tool" ? "new_app" : "suite"
  );
  const [name, setName] = useState(initialName);
  const [email, setEmail] = useState(initialEmail);
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<"normal" | "high">("normal");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const [community, setCommunity] = useState<SupportRequestItem[]>(initialCommunity);
  const [myRequests, setMyRequests] = useState<SupportRequestItem[]>(initialMyRequests);
  const [boardTab, setBoardTab] = useState<"community" | "mine">("community");
  const [filterType, setFilterType] = useState<"all" | "feature_request" | "new_tool">("all");
  const [upvotedIds, setUpvotedIds] = useState<string[]>([]);

  useEffect(() => {
    if (type === "new_tool") {
      setAppScope("new_app");
    } else if (appScope === "new_app") {
      setAppScope("suite");
    }
  }, [type, appScope]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccessMsg("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/support", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          type,
          appScope,
          subject,
          description,
          priority,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not submit request.");
        return;
      }

      const created = data.item as SupportRequestItem;
      if (created.type !== "support") {
        setCommunity((prev) => [created, ...prev]);
      }
      if (isLoggedIn) {
        setMyRequests((prev) => [created, ...prev]);
      }
      setSubject("");
      setDescription("");
      setSuccessMsg(
        created.type === "support"
          ? `Support ticket #${created.id} submitted! Our team will respond to ${created.email}.`
          : `Submitted! Your ${
              created.type === "new_tool" ? "new tool demand" : "feature request"
            } is now live on the community board.`
      );
    } catch {
      setError("Network error while submitting. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpvote = async (id: string) => {
    if (upvotedIds.includes(id)) return;
    setUpvotedIds((prev) => [...prev, id]);
    setCommunity((prev) =>
      prev.map((item) => (item.id === id ? { ...item, upvotes: item.upvotes + 1 } : item))
    );
    try {
      await fetch("/api/support", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "upvote", id }),
      });
    } catch {
      // optimistic UI already updated
    }
  };

  const handleAdminStatus = async (id: string, status: SupportStatus) => {
    setCommunity((prev) => prev.map((item) => (item.id === id ? { ...item, status } : item)));
    setMyRequests((prev) => prev.map((item) => (item.id === id ? { ...item, status } : item)));
    await fetch("/api/support", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "admin_update", id, status, adminNote: "" }),
    });
  };

  const filteredCommunity =
    filterType === "all"
      ? community
      : community.filter((item) => item.type === filterType);

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      <MarketingNavbar isLoggedIn={isLoggedIn} />

      <section className="relative overflow-hidden border-b border-zinc-800/80">
        <AmbientOrbs variant="suite" />

        <div className="relative mx-auto max-w-6xl px-5 pt-14 pb-20">
          <div className="text-center">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="mx-auto mb-5 inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-4 py-1.5 text-xs font-medium text-indigo-300"
            >
              <Sparkles className="h-3.5 w-3.5" />
              FlowCrisp Support, Feature Requests &amp; New Tool Demands
            </motion.div>
            <motion.h1
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.06 }}
              className="mx-auto max-w-3xl text-3xl font-extrabold tracking-tight text-white sm:text-5xl leading-tight"
            >
              Need Help or Want Us to Build a{" "}
              <span className="bg-gradient-to-r from-indigo-400 via-sky-300 to-fuchsia-400 bg-clip-text text-transparent">
                New Feature or Tool?
              </span>
            </motion.h1>
            <p className="mx-auto mt-4 max-w-2xl text-sm sm:text-base text-zinc-400">
              We build FlowCrisp directly around what creators, agencies &amp; businesses ask for.
              Open a support ticket, request a feature, or demand a brand-new AI app — and upvote
              community ideas below.
            </p>
          </div>

          {/* 3 Category Selector Cards */}
          <div className="mt-10 grid grid-cols-1 gap-3.5 md:grid-cols-3">
            {REQUEST_TYPES.map((item) => {
              const Icon = item.icon;
              const active = type === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setType(item.id)}
                  className={`rounded-2xl border p-4 text-left transition ${
                    active
                      ? item.accent
                      : "border-zinc-800 bg-zinc-900/60 text-zinc-300 hover:border-zinc-700"
                  }`}
                >
                  <div className="flex items-center gap-2.5 font-bold text-sm text-white">
                    <Icon className="h-4 w-4 shrink-0" />
                    {item.label}
                  </div>
                  <p className="mt-1 text-xs text-zinc-400">{item.desc}</p>
                </button>
              );
            })}
          </div>

          {/* Main 2-Column Layout: Form + Live Board */}
          <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
            {/* Submission Form */}
            <FadeInUp className="lg:col-span-5 rounded-2xl border border-zinc-800 bg-zinc-900/80 p-6 shadow-2xl backdrop-blur-xl">
              <h2 className="text-lg font-bold text-white">
                {type === "support"
                  ? "Open a Support Ticket"
                  : type === "feature_request"
                  ? "Request a New Feature"
                  : "Demand a Brand-New FlowCrisp Tool"}
              </h2>
              <p className="mt-1 text-xs text-zinc-400">
                {type === "support"
                  ? "Private ticket — only visible to you and the FlowCrisp engineering team."
                  : "Published on the live community board so other users can upvote it."}
              </p>

              <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-zinc-300 mb-1">
                      Your Name
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Alex Rivera"
                      className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-xs text-white placeholder-zinc-500 focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-zinc-300 mb-1">
                      Email Address
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@company.com"
                      className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-xs text-white placeholder-zinc-500 focus:border-indigo-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-zinc-300 mb-1">
                      Related App
                    </label>
                    <select
                      value={appScope}
                      onChange={(e) => setAppScope(e.target.value as SupportAppScope)}
                      className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-xs text-white focus:border-indigo-500 focus:outline-none"
                    >
                      <option value="suite">FlowCrisp Suite / General</option>
                      <option value="social">FlowCrisp Social</option>
                      <option value="whatsapp">FlowCrisp WhatsApp</option>
                      <option value="carousel">AI Carousel Studio</option>
                      <option value="new_app">Brand-New Tool / App</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-zinc-300 mb-1">
                      Priority
                    </label>
                    <select
                      value={priority}
                      onChange={(e) => setPriority(e.target.value as "normal" | "high")}
                      className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-xs text-white focus:border-indigo-500 focus:outline-none"
                    >
                      <option value="normal">Normal</option>
                      <option value="high">High / Urgent</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-zinc-300 mb-1">
                    {type === "new_tool" ? "Tool / App Name Idea" : "Subject"}
                  </label>
                  <input
                    type="text"
                    required
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder={
                      type === "support"
                        ? "e.g., Need help connecting Instagram Business account"
                        : type === "feature_request"
                        ? "e.g., Bulk CSV scheduler for WhatsApp broadcasts"
                        : "e.g., AI LinkedIn Lead Finder & Outreach App"
                    }
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-xs text-white placeholder-zinc-500 focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-zinc-300 mb-1">
                    Details
                  </label>
                  <textarea
                    required
                    rows={4}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Explain your use-case, problem, or exact workflow you want FlowCrisp to solve..."
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-950 px-3.5 py-2.5 text-xs text-white placeholder-zinc-500 focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                {error && (
                  <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200">
                    {error}
                  </div>
                )}
                {successMsg && (
                  <div className="flex items-start gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-200">
                    <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>{successMsg}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 hover:bg-indigo-500 disabled:opacity-60 transition"
                >
                  {submitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                  {type === "support"
                    ? "Submit Support Ticket"
                    : type === "feature_request"
                    ? "Submit Feature Request"
                    : "Submit New Tool Demand"}
                </button>
              </form>
            </FadeInUp>

            {/* Right: Live Community Feature & Tool Demand Board */}
            <FadeInUp
              delay={0.08}
              className="lg:col-span-7 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-6 backdrop-blur-xl"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 pb-4">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setBoardTab("community")}
                    className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                      boardTab === "community"
                        ? "bg-indigo-600 text-white"
                        : "bg-zinc-950 text-zinc-400 hover:text-white"
                    }`}
                  >
                    Community Demands ({community.length})
                  </button>
                  {isLoggedIn && (
                    <button
                      type="button"
                      onClick={() => setBoardTab("mine")}
                      className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                        boardTab === "mine"
                          ? "bg-indigo-600 text-white"
                          : "bg-zinc-950 text-zinc-400 hover:text-white"
                      }`}
                    >
                      {isAdmin
                        ? `All Tickets (Admin: ${myRequests.length})`
                        : `My Submissions (${myRequests.length})`}
                    </button>
                  )}
                </div>

                {boardTab === "community" && (
                  <div className="flex items-center gap-1.5 text-[11px]">
                    {(
                      [
                        { id: "all", label: "All" },
                        { id: "feature_request", label: "Features" },
                        { id: "new_tool", label: "New Tools" },
                      ] as const
                    ).map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setFilterType(f.id)}
                        className={`rounded-lg px-2.5 py-1 font-medium transition ${
                          filterType === f.id
                            ? "bg-zinc-800 text-white"
                            : "text-zinc-400 hover:text-white"
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="mt-4 space-y-3 max-h-[560px] overflow-y-auto pr-1">
                {boardTab === "community" ? (
                  filteredCommunity.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-zinc-800 bg-zinc-950/60 p-8 text-center">
                      <Rocket className="mx-auto h-7 w-7 text-indigo-400" />
                      <p className="mt-3 text-sm font-semibold text-white">
                        Be the first to demand a feature or new tool!
                      </p>
                      <p className="mt-1 text-xs text-zinc-400">
                        Submit your idea on the left — it will appear here immediately for others
                        to upvote.
                      </p>
                    </div>
                  ) : (
                    filteredCommunity.map((item) => {
                      const voted = upvotedIds.includes(item.id);
                      return (
                        <div
                          key={item.id}
                          className="flex items-start gap-3.5 rounded-xl border border-zinc-800/90 bg-zinc-950/80 p-4"
                        >
                          <button
                            type="button"
                            onClick={() => handleUpvote(item.id)}
                            className={`flex flex-col items-center justify-center rounded-xl border px-2.5 py-2 text-xs font-bold transition shrink-0 ${
                              voted
                                ? "border-indigo-500/60 bg-indigo-500/20 text-indigo-200"
                                : "border-zinc-800 bg-zinc-900 text-zinc-300 hover:border-indigo-500/40"
                            }`}
                          >
                            <ChevronUp className="h-4 w-4" />
                            <span>{item.upvotes}</span>
                          </button>

                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                  item.type === "new_tool"
                                    ? "bg-fuchsia-500/15 text-fuchsia-300"
                                    : "bg-indigo-500/15 text-indigo-300"
                                }`}
                              >
                                {item.type === "new_tool" ? "NEW TOOL DEMAND" : "FEATURE REQUEST"}
                              </span>
                              <span
                                className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase ${
                                  STATUS_BADGE[item.status]
                                }`}
                              >
                                {item.status.replace("_", " ")}
                              </span>
                              <span className="text-[11px] text-zinc-500">
                                by {item.name}
                              </span>
                            </div>

                            <h3 className="mt-1.5 text-sm font-bold text-white">
                              {item.subject}
                            </h3>
                            <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                              {item.description}
                            </p>

                            {isAdmin && (
                              <div className="mt-3 flex items-center gap-2 border-t border-zinc-800/70 pt-2.5 text-[11px]">
                                <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                                <span className="text-zinc-400">Admin Status:</span>
                                {(["open", "in_review", "planned", "resolved"] as const).map(
                                  (st) => (
                                    <button
                                      key={st}
                                      type="button"
                                      onClick={() => handleAdminStatus(item.id, st)}
                                      className={`rounded px-2 py-0.5 font-medium ${
                                        item.status === st
                                          ? "bg-indigo-600 text-white"
                                          : "bg-zinc-900 text-zinc-400 hover:text-white"
                                      }`}
                                    >
                                      {st.replace("_", " ")}
                                    </button>
                                  )
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )
                ) : myRequests.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-zinc-800 bg-zinc-950/60 p-8 text-center text-xs text-zinc-400">
                    No support tickets or requests submitted yet.
                  </div>
                ) : (
                  myRequests.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-xl border border-zinc-800/90 bg-zinc-950/80 p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="rounded-full bg-zinc-800 px-2 py-0.5 text-[10px] font-semibold uppercase text-zinc-300">
                            {item.type.replace("_", " ")}
                          </span>
                          <span
                            className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase ${
                              STATUS_BADGE[item.status]
                            }`}
                          >
                            {item.status.replace("_", " ")}
                          </span>
                        </div>
                        <span className="font-mono text-[10px] text-zinc-500">{item.id}</span>
                      </div>
                      <h3 className="mt-2 text-sm font-bold text-white">{item.subject}</h3>
                      <p className="mt-1 text-xs text-zinc-400">{item.description}</p>
                      {isAdmin && (
                        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-zinc-800/70 pt-2 text-[11px] text-zinc-400">
                          <span>
                            From: <strong className="text-zinc-200">{item.name}</strong> (
                            {item.email})
                          </span>
                          <div className="flex gap-1.5">
                            {(["open", "in_review", "planned", "resolved"] as const).map((st) => (
                              <button
                                key={st}
                                type="button"
                                onClick={() => handleAdminStatus(item.id, st)}
                                className={`rounded px-2 py-0.5 font-medium ${
                                  item.status === st
                                    ? "bg-indigo-600 text-white"
                                    : "bg-zinc-900 text-zinc-400 hover:text-white"
                                }`}
                              >
                                {st.replace("_", " ")}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </FadeInUp>
          </div>
        </div>
      </section>

      <MarketingFooter />
    </div>
  );
}
