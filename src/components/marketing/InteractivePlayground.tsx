"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Bot,
  CalendarDays,
  Check,
  Copy,
  Layers,
  Send,
  Sparkles,
} from "lucide-react";

type PlaygroundTab = "calendar" | "compose" | "mcp";
type McpClient = "claude" | "cursor" | "chatgpt" | "antigravity" | "n8n";

interface DemoPost {
  id: string;
  day: number; // 0..6 (Mon..Sun)
  time: string;
  title: string;
  brand: "clues" | "tech";
  platforms: Array<"IG" | "FB" | "YT">;
  status: "scheduled" | "published";
}

const INITIAL_POSTS: DemoPost[] = [
  {
    id: "p1",
    day: 0,
    time: "10:00 AM",
    title: "3-Digit Lock Riddle #42",
    brand: "clues",
    platforms: ["IG", "FB", "YT"],
    status: "published",
  },
  {
    id: "p2",
    day: 1,
    time: "6:00 PM",
    title: "Why AI Agents Need MCP",
    brand: "tech",
    platforms: ["IG", "YT"],
    status: "scheduled",
  },
  {
    id: "p3",
    day: 2,
    time: "11:30 AM",
    title: "Detective Puzzle: Missing Key",
    brand: "clues",
    platforms: ["IG", "FB", "YT"],
    status: "scheduled",
  },
  {
    id: "p4",
    day: 4,
    time: "7:00 PM",
    title: "0% WhatsApp API Breakdown",
    brand: "tech",
    platforms: ["IG", "FB"],
    status: "scheduled",
  },
];

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const MCP_CONFIGS: Record<
  McpClient,
  { label: string; hint: string; snippet: string }
> = {
  claude: {
    label: "Claude Desktop",
    hint: "Paste into claude_desktop_config.json (or Settings → Connectors → Add Custom Connector):",
    snippet: `{
  "mcpServers": {
    "flowcrisp": {
      "url": "https://flowcrisp.com/api/mcp",
      "headers": {
        "Authorization": "Bearer fc_live_YOUR_API_KEY"
      }
    }
  }
}`,
  },
  cursor: {
    label: "Cursor",
    hint: "Paste into .cursor/mcp.json in your project or global Cursor MCP settings:",
    snippet: `{
  "mcpServers": {
    "flowcrisp": {
      "type": "http",
      "url": "https://flowcrisp.com/api/mcp",
      "headers": {
        "Authorization": "Bearer fc_live_YOUR_API_KEY"
      }
    }
  }
}`,
  },
  antigravity: {
    label: "Antigravity",
    hint: "Add FlowCrisp as a Streamable HTTP MCP server in Antigravity Customizations:",
    snippet: `{
  "mcpServers": {
    "flowcrisp": {
      "serverUrl": "https://flowcrisp.com/api/mcp",
      "headers": {
        "Authorization": "Bearer fc_live_YOUR_API_KEY"
      }
    }
  }
}`,
  },
  chatgpt: {
    label: "ChatGPT Actions",
    hint: "Import our live OpenAPI 3.1 schema directly in Custom GPT → Actions:",
    snippet: `Schema URL: https://flowcrisp.com/api/openapi.json
Auth Type:  API Key (Bearer)
Header:     Authorization: Bearer fc_live_YOUR_API_KEY`,
  },
  n8n: {
    label: "n8n",
    hint: "Add an MCP Client Tool node (or HTTP Request node to /v2/*) in your n8n workflow:",
    snippet: `Endpoint:   https://flowcrisp.com/api/mcp
Transport:  HTTP Streamable (JSON-RPC 2.0)
Header:     x-api-key: fc_live_YOUR_API_KEY`,
  },
};

export function InteractivePlayground({ isLoggedIn }: { isLoggedIn: boolean }) {
  const [tab, setTab] = useState<PlaygroundTab>("calendar");
  const [brandFilter, setBrandFilter] = useState<"all" | "clues" | "tech">("all");
  const [demoPosts, setDemoPosts] = useState<DemoPost[]>(INITIAL_POSTS);
  const [shiftedCount, setShiftedCount] = useState(0);

  // Composer demo state
  const [demoCaption, setDemoCaption] = useState(
    "Launching our new reel across Instagram, Facebook & YouTube in 1 click with FlowCrisp! 🚀 #creators #automation"
  );
  const [demoPlatforms, setDemoPlatforms] = useState<Array<"IG" | "FB" | "YT">>([
    "IG",
    "FB",
    "YT",
  ]);
  const [demoScheduled, setDemoScheduled] = useState(false);

  // MCP installer state
  const [mcpClient, setMcpClient] = useState<McpClient>("claude");
  const [copied, setCopied] = useState(false);

  const visiblePosts = demoPosts.filter((p) =>
    brandFilter === "all" ? true : p.brand === brandFilter
  );

  const handleSpaceQueue = () => {
    setDemoPosts((prev) =>
      prev.map((p) =>
        p.status === "scheduled" ? { ...p, day: (p.day + 1) % 7 } : p
      )
    );
    setShiftedCount((c) => c + 1);
  };

  const toggleDemoPlatform = (pl: "IG" | "FB" | "YT") => {
    setDemoScheduled(false);
    setDemoPlatforms((prev) =>
      prev.includes(pl)
        ? prev.length > 1
          ? prev.filter((x) => x !== pl)
          : prev
        : [...prev, pl]
    );
  };

  const handleCopyMcp = () => {
    navigator.clipboard.writeText(MCP_CONFIGS[mcpClient].snippet);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <section
      id="playground"
      className="border-b border-zinc-800/80 bg-zinc-950 py-20 px-5"
    >
      <div className="mx-auto max-w-6xl space-y-8">
        <div className="text-center space-y-2">
          <div className="mx-auto inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3.5 py-1 text-xs font-semibold text-indigo-300">
            <Sparkles className="h-3.5 w-3.5" /> Try Interactive Preview — No Signup Needed
          </div>
          <h2 className="text-3xl sm:text-4xl font-bold text-zinc-100">
            Experience FlowCrisp Before You Sign Up
          </h2>
          <p className="mx-auto max-w-2xl text-sm text-zinc-400">
            Test brand-filtered Content Calendar scheduling, Multi-Platform Compose, and our
            1-click MCP installer right here.
          </p>
        </div>

        <div className="overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900/50 shadow-2xl">
          {/* Top Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-800 bg-zinc-900/90 px-4 py-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  {
                    id: "calendar",
                    label: "Visual Calendar & Projects",
                    icon: <CalendarDays className="h-3.5 w-3.5" />,
                  },
                  {
                    id: "compose",
                    label: "Multi-Platform Compose",
                    icon: <Send className="h-3.5 w-3.5" />,
                  },
                  {
                    id: "mcp",
                    label: "1-Click MCP Installer",
                    icon: <Bot className="h-3.5 w-3.5" />,
                  },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                    tab === t.id
                      ? "border-indigo-500/60 bg-indigo-500/20 text-indigo-100"
                      : "border-zinc-800 bg-zinc-950/60 text-zinc-400 hover:text-zinc-100"
                  }`}
                >
                  {t.icon}
                  {t.label}
                </button>
              ))}
            </div>
            <Link
              href={isLoggedIn ? "/app" : "/signup"}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 transition"
            >
              {isLoggedIn ? "Open Live Dashboard" : "Launch Free Beta"}{" "}
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {/* TAB 1: CALENDAR & PROJECTS */}
          {tab === "calendar" && (
            <div className="p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-2xs font-semibold uppercase tracking-wide text-zinc-500 mr-1">
                    Project:
                  </span>
                  <button
                    type="button"
                    onClick={() => setBrandFilter("all")}
                    className={`rounded-full border px-3 py-1 text-xs font-medium ${
                      brandFilter === "all"
                        ? "border-indigo-500/60 bg-indigo-500/20 text-indigo-100"
                        : "border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-zinc-100"
                    }`}
                  >
                    All Brands (4)
                  </button>
                  <button
                    type="button"
                    onClick={() => setBrandFilter("clues")}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${
                      brandFilter === "clues"
                        ? "border-amber-500 bg-zinc-850 text-zinc-100"
                        : "border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-zinc-100"
                    }`}
                  >
                    <span className="h-2 w-2 rounded-full bg-amber-500" />
                    Clues &amp; Lies (2)
                  </button>
                  <button
                    type="button"
                    onClick={() => setBrandFilter("tech")}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${
                      brandFilter === "tech"
                        ? "border-emerald-500 bg-zinc-850 text-zinc-100"
                        : "border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-zinc-100"
                    }`}
                  >
                    <span className="h-2 w-2 rounded-full bg-emerald-500" />
                    Tech Breakdown (2)
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleSpaceQueue}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/25 transition"
                  >
                    <Layers className="h-3.5 w-3.5" /> Shift Scheduled +1 Day
                  </button>
                  {shiftedCount > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setDemoPosts(INITIAL_POSTS);
                        setShiftedCount(0);
                      }}
                      className="rounded-lg border border-zinc-800 px-2.5 py-1.5 text-xs text-zinc-400 hover:text-zinc-100"
                    >
                      Reset
                    </button>
                  )}
                </div>
              </div>

              <div className="overflow-x-auto">
                <div className="grid min-w-[680px] grid-cols-7 gap-2">
                  {DAYS.map((dayName, idx) => {
                    const dayItems = visiblePosts.filter((p) => p.day === idx);
                    return (
                      <div
                        key={dayName}
                        className="min-h-[150px] rounded-xl border border-zinc-800/90 bg-zinc-950/70 p-2 space-y-2"
                      >
                        <div className="flex items-center justify-between text-2xs font-semibold text-zinc-400">
                          <span>{dayName}</span>
                          <span className="text-zinc-600">{idx + 12}</span>
                        </div>
                        {dayItems.map((item) => (
                          <div
                            key={item.id}
                            className={`rounded-lg border p-2 text-2xs space-y-1 transition-all ${
                              item.status === "published"
                                ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-100"
                                : "border-amber-500/40 bg-amber-500/10 text-amber-100"
                            }`}
                          >
                            <div className="flex items-center gap-1">
                              <span
                                className={`h-1.5 w-1.5 rounded-full ${
                                  item.brand === "clues"
                                    ? "bg-amber-500"
                                    : "bg-emerald-500"
                                }`}
                              />
                              <span className="font-semibold">{item.time}</span>
                            </div>
                            <p className="font-medium leading-snug text-zinc-100">
                              {item.title}
                            </p>
                            <div className="flex flex-wrap gap-1">
                              {item.platforms.map((pl) => (
                                <span
                                  key={pl}
                                  className="rounded bg-zinc-850 text-zinc-300 px-1 py-0.5 text-3xs font-bold"
                                >
                                  {pl}
                                </span>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    );
                  })}
                </div>
              </div>
              <p className="text-2xs text-zinc-500">
                Tip: Click &ldquo;Shift Scheduled +1 Day&rdquo; — published posts stay locked while scheduled multi-platform posts move together!
              </p>
            </div>
          )}

          {/* TAB 2: MULTI-PLATFORM COMPOSER */}
          {tab === "compose" && (
            <div className="grid grid-cols-1 gap-6 p-5 md:grid-cols-2">
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-2">
                    Select Target Platforms
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {(
                      [
                        { id: "IG", label: "Instagram Reels", color: "border-pink-500/50 bg-pink-500/15 text-pink-200" },
                        { id: "FB", label: "Facebook Page", color: "border-blue-500/50 bg-blue-500/15 text-blue-200" },
                        { id: "YT", label: "YouTube (Web Dashboard)", color: "border-red-500/50 bg-red-500/15 text-red-200" },
                      ] as const
                    ).map((pl) => {
                      const active = demoPlatforms.includes(pl.id);
                      return (
                        <button
                          key={pl.id}
                          type="button"
                          onClick={() => toggleDemoPlatform(pl.id)}
                          className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                            active
                              ? pl.color
                              : "border-zinc-800 bg-zinc-950 text-zinc-500 hover:text-zinc-300"
                          }`}
                        >
                          {active ? "✓ " : "+ "}
                          {pl.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                    Caption / Description ({demoCaption.length} chars)
                  </label>
                  <textarea
                    rows={4}
                    value={demoCaption}
                    onChange={(e) => {
                      setDemoCaption(e.target.value);
                      setDemoScheduled(false);
                    }}
                    className="w-full rounded-xl border border-zinc-800 bg-zinc-950 p-3 text-xs text-zinc-100 focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setDemoScheduled(true)}
                  className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 transition"
                >
                  <Send className="h-3.5 w-3.5" /> Simulate Schedule to{" "}
                  {demoPlatforms.length} Platform{demoPlatforms.length > 1 ? "s" : ""}
                </button>
              </div>

              <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-zinc-100">Live Queue Card Preview</span>
                  <span
                    className={`rounded-full border px-2 py-0.5 text-3xs font-bold ${
                      demoScheduled
                        ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                        : "border-amber-500/40 bg-amber-500/15 text-amber-300"
                    }`}
                  >
                    {demoScheduled ? "✓ Queued in Calendar" : "Draft Preview"}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {demoPlatforms.map((pl) => (
                    <span
                      key={pl}
                      className="rounded-md border border-zinc-700 bg-zinc-900 px-2 py-0.5 text-3xs font-bold text-zinc-200"
                    >
                      {pl === "IG" ? "Instagram" : pl === "FB" ? "Facebook Page" : "YouTube"}
                    </span>
                  ))}
                </div>
                <p className="whitespace-pre-wrap text-xs text-zinc-300 leading-relaxed">
                  {demoCaption || "(Empty caption)"}
                </p>
                <div className="pt-2 border-t border-zinc-800/80 text-2xs text-zinc-500">
                  Supports chunked video uploads, custom YouTube thumbnails, auto tag sanitization &amp; 1-click multi-platform rescheduling.
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: 1-CLICK MCP INSTALLER */}
          {tab === "mcp" && (
            <div className="p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  {(Object.keys(MCP_CONFIGS) as McpClient[]).map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => {
                        setMcpClient(c);
                        setCopied(false);
                      }}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                        mcpClient === c
                          ? "border-indigo-500/60 bg-indigo-500/20 text-indigo-100"
                          : "border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-zinc-100"
                      }`}
                    >
                      {MCP_CONFIGS[c].label}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={handleCopyMcp}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-850 px-3 py-1.5 text-xs font-semibold text-zinc-100 hover:bg-zinc-700 transition"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-400" /> Copied!
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" /> Copy Config
                    </>
                  )}
                </button>
              </div>
              <p className="text-xs text-zinc-400">{MCP_CONFIGS[mcpClient].hint}</p>
              <pre className="overflow-x-auto rounded-xl border border-zinc-800 on-ink bg-ink p-4 text-xs text-indigo-200 font-mono leading-relaxed">
                {MCP_CONFIGS[mcpClient].snippet}
              </pre>
              <p className="text-2xs text-zinc-500">
                26 live MCP tools (10 IG &amp; FB Social + 11 WhatsApp Cloud API + 5 Suite). YouTube features remain strictly web-dashboard-only inside <code className="text-zinc-300">flowcrisp.com/app</code>.
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
