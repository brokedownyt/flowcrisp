import Link from "next/link";
import {
  Sparkles,
  Bot,
  Send,
  KeyRound,
  Check,
  ArrowRight,
  Zap,
  Globe,
  ShieldCheck,
  Layers,
} from "lucide-react";
import { getCurrentUser } from "@/lib/session";
import { PLAN_ORDER, PLANS } from "@/lib/plans";

export const dynamic = "force-dynamic";

export default async function LandingPage() {
  const user = await getCurrentUser();

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      {/* Navbar */}
      <header className="sticky top-0 z-30 border-b border-zinc-800/80 bg-zinc-950/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-lg shadow-indigo-500/20">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <span className="text-base font-bold tracking-tight text-white">
                FlowCrisp
              </span>
              <span className="ml-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-2 py-0.5 text-[10px] font-medium text-indigo-300">
                flowcrisp.com
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm text-zinc-400">
            <a href="#apps" className="hover:text-white transition">
              Apps
            </a>
            <a href="#ai-control" className="hover:text-white transition">
              AI & MCP Control
            </a>
            <a href="#pricing" className="hover:text-white transition">
              Pricing
            </a>
            <Link href="/llms.txt" className="hover:text-white transition">
              llms.txt
            </Link>
          </nav>

          <div className="flex items-center gap-2.5">
            {user ? (
              <Link
                href="/app"
                className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500"
              >
                Open Dashboard <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="rounded-lg px-3.5 py-2 text-sm font-medium text-zinc-300 hover:text-white"
                >
                  Log in
                </Link>
                <Link
                  href="/signup"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500"
                >
                  Start Free <ArrowRight className="h-4 w-4" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden border-b border-zinc-800/80">
        <div className="mx-auto max-w-6xl px-5 py-20 md:py-28 text-center">
          <div className="mx-auto mb-6 inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-4 py-1.5 text-xs font-medium text-indigo-300">
            <Bot className="h-3.5 w-3.5" />
            Built for Humans & AI Agents (MCP + OpenAPI + Blotato-Compatible /v2)
          </div>

          <h1 className="mx-auto max-w-4xl text-4xl font-extrabold tracking-tight text-white sm:text-6xl leading-[1.1]">
            Automate Social Media from Our Dashboard or{" "}
            <span className="bg-gradient-to-r from-indigo-400 via-violet-400 to-pink-400 bg-clip-text text-transparent">
              Directly from Your AI
            </span>
          </h1>

          <p className="mx-auto mt-6 max-w-2xl text-base sm:text-lg text-zinc-400 leading-relaxed">
            Publish & schedule Reels, Shorts, Carousels, and Posts to{" "}
            <strong className="text-zinc-200">
              Instagram, Facebook, and YouTube
            </strong>
            . Connect <strong className="text-zinc-200">Claude, ChatGPT, Cursor, or n8n</strong>{" "}
            with one API key — at a fraction of Blotato&apos;s cost.
          </p>

          <div className="mt-9 flex flex-wrap items-center justify-center gap-3.5">
            <Link
              href={user ? "/app" : "/signup"}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 hover:bg-indigo-500 transition"
            >
              {user ? "Go to FlowCrisp Social" : "Create Free Account"}
              <ArrowRight className="h-4 w-4" />
            </Link>
            <a
              href="#ai-control"
              className="inline-flex items-center gap-2 rounded-xl border border-zinc-700 bg-zinc-900 px-6 py-3.5 text-sm font-semibold text-zinc-200 hover:bg-zinc-800 transition"
            >
              <Bot className="h-4 w-4 text-indigo-400" />
              See How AI Controls It
            </a>
          </div>
        </div>
      </section>

      {/* Apps Catalog */}
      <section id="apps" className="mx-auto max-w-6xl px-5 py-20">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-indigo-400">
              FlowCrisp Suite
            </p>
            <h2 className="mt-1 text-3xl font-bold text-white">
              AI Apps Live on flowcrisp.com
            </h2>
          </div>
          <p className="text-sm text-zinc-400">
            Subscribe to a single app or unlock everything with All-Access.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {/* App 1: FlowCrisp Social (LIVE) */}
          <div className="rounded-2xl border border-indigo-500/40 bg-gradient-to-b from-indigo-500/10 to-zinc-900/70 p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-4">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-600/20 text-indigo-300 border border-indigo-500/30">
                  <Send className="h-5 w-5" />
                </div>
                <span className="rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                  LIVE NOW
                </span>
              </div>
              <h3 className="text-lg font-bold text-white">
                FlowCrisp Social
              </h3>
              <p className="mt-2 text-sm text-zinc-400 leading-relaxed">
                Schedule & publish to Instagram, Facebook & YouTube. Includes a
                built-in MCP Server for Claude/Cursor, OpenAPI for ChatGPT, and
                drop-in Blotato v2 REST API.
              </p>
            </div>
            <Link
              href={user ? "/app" : "/signup"}
              className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-300 hover:text-indigo-200"
            >
              Launch FlowCrisp Social <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {/* App 2: AI Carousel & Visual Studio (LIVE) */}
          <div className="rounded-2xl border border-fuchsia-500/40 bg-gradient-to-b from-fuchsia-500/10 to-zinc-900/70 p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-4">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-fuchsia-600/20 text-fuchsia-300 border border-fuchsia-500/30">
                  <Layers className="h-5 w-5" />
                </div>
                <span className="rounded-full bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                  LIVE NOW
                </span>
              </div>
              <h3 className="text-lg font-bold text-white">
                AI Carousel & Visual Studio
              </h3>
              <p className="mt-2 text-sm text-zinc-400 leading-relaxed">
                Turn any prompt or YouTube video into styled 1080px Instagram
                carousels with 6 pro themes and send them directly to FlowCrisp
                Social in 1 click.
              </p>
            </div>
            <Link
              href={user ? "/app?tab=carousel" : "/signup"}
              className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-fuchsia-300 hover:text-fuchsia-200"
            >
              Launch Carousel Studio <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {/* Upcoming App 3 */}
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-6 flex flex-col justify-between opacity-85">
            <div>
              <div className="flex items-center justify-between mb-4">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-zinc-800 text-zinc-300">
                  <Zap className="h-5 w-5" />
                </div>
                <span className="rounded-full bg-zinc-800 px-2.5 py-0.5 text-[11px] font-medium text-zinc-400">
                  COMING SOON
                </span>
              </div>
              <h3 className="text-lg font-bold text-white">
                AI Faceless Reels Generator
              </h3>
              <p className="mt-2 text-sm text-zinc-400 leading-relaxed">
                Generate scripts, voiceovers, captions, and vertical videos —
                then auto-schedule to Reels & YouTube Shorts.
              </p>
            </div>
            <span className="mt-6 text-xs text-zinc-500">
              Included in FlowCrisp All-Access
            </span>
          </div>
        </div>
      </section>

      {/* AI Control / MCP Showcase */}
      <section
        id="ai-control"
        className="border-y border-zinc-800/80 bg-zinc-900/30 py-20"
      >
        <div className="mx-auto max-w-6xl px-5 grid grid-cols-1 lg:grid-cols-2 gap-10 items-center">
          <div className="space-y-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-indigo-400">
              AI-First Architecture
            </p>
            <h2 className="text-3xl font-bold text-white">
              Let Your Own AI Run Your Social Media
            </h2>
            <p className="text-sm text-zinc-400 leading-relaxed">
              Just tell Claude, Cursor, ChatGPT, or your custom AI agent:{" "}
              <span className="text-zinc-200 italic">
                &ldquo;Schedule this Reel on my Instagram and YouTube Shorts for
                tomorrow at 7 PM.&rdquo;
              </span>{" "}
              Your AI securely calls our Streamable HTTP MCP Server using your
              personal API key.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              {[
                {
                  icon: <Bot className="h-4 w-4 text-indigo-400" />,
                  title: "MCP Server (/api/mcp)",
                  desc: "Works with Claude, Cursor, Antigravity & Windsurf",
                },
                {
                  icon: <Globe className="h-4 w-4 text-emerald-400" />,
                  title: "ChatGPT Actions",
                  desc: "1-click import via /api/openapi.json",
                },
                {
                  icon: <KeyRound className="h-4 w-4 text-amber-400" />,
                  title: "Blotato-Compatible /v2",
                  desc: "Drop-in replacement for n8n & existing scripts",
                },
                {
                  icon: <ShieldCheck className="h-4 w-4 text-pink-400" />,
                  title: "Per-User Isolation",
                  desc: "Every user gets their own isolated keys & accounts",
                },
              ].map((feat) => (
                <div
                  key={feat.title}
                  className="rounded-xl border border-zinc-800 bg-zinc-950/70 p-3.5"
                >
                  <div className="flex items-center gap-2 font-semibold text-xs text-white">
                    {feat.icon}
                    {feat.title}
                  </div>
                  <p className="mt-1 text-xs text-zinc-400">{feat.desc}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-5 shadow-2xl">
            <div className="mb-3 flex items-center justify-between text-xs text-zinc-400">
              <span className="font-semibold text-zinc-200">
                Claude / Cursor / Antigravity MCP Config
              </span>
              <span className="rounded bg-indigo-500/15 px-2 py-0.5 text-indigo-300">
                mcpServers
              </span>
            </div>
            <pre className="overflow-x-auto text-xs text-zinc-300 leading-relaxed">
{`{
  "mcpServers": {
    "flowcrisp": {
      "url": "https://flowcrisp.com/api/mcp",
      "headers": {
        "Authorization": "Bearer fc_live_YOUR_API_KEY"
      }
    }
  }
}`}
            </pre>
            <div className="mt-4 border-t border-zinc-800 pt-3 text-xs text-zinc-400">
              Tools unlocked for your AI:{" "}
              <code className="text-indigo-300">flowcrisp_list_accounts</code>,{" "}
              <code className="text-indigo-300">flowcrisp_publish_post</code>,{" "}
              <code className="text-indigo-300">flowcrisp_list_posts</code>,{" "}
              <code className="text-indigo-300">flowcrisp_get_post_status</code>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="mx-auto max-w-6xl px-5 py-20">
        <div className="text-center mb-12">
          <p className="text-xs font-semibold uppercase tracking-wider text-indigo-400">
            Single-App or All-Access Bundle
          </p>
          <h2 className="mt-1 text-3xl font-bold text-white">
            Pay for Just One App, or Unlock Everything with All-Access
          </h2>
          <p className="mt-2 text-sm text-zinc-400">
            Pay with UPI / Cards (Razorpay) or International Cards (Stripe). Start free, upgrade anytime.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {PLAN_ORDER.map((planKey) => {
            const p = PLANS[planKey];
            return (
              <div
                key={p.id}
                className={`rounded-2xl border p-6 flex flex-col justify-between ${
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
                      <span className="rounded-full bg-emerald-500/20 border border-emerald-500/30 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                        BEST VALUE
                      </span>
                    )}
                  </div>
                  <h3 className="mt-3 text-lg font-bold text-white">{p.name}</h3>
                  <p className="mt-1 text-xs text-zinc-400">{p.tagline}</p>

                  <div className="mt-5 flex items-baseline gap-2">
                    <span className="text-3xl font-extrabold text-white">
                      ₹{p.priceInr}
                    </span>
                    <span className="text-xs text-zinc-400">
                      / mo {p.priceUsd > 0 ? `(or $${p.priceUsd})` : ""}
                    </span>
                  </div>

                  <ul className="mt-6 space-y-2.5 text-xs text-zinc-300">
                    {p.features.map((f) => (
                      <li key={f} className="flex items-start gap-2">
                        <Check className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Link
                  href={user ? `/app?tab=billing` : `/signup`}
                  className={`mt-7 block w-full rounded-xl py-2.5 text-center text-sm font-semibold transition ${
                    p.highlighted
                      ? "bg-indigo-600 text-white hover:bg-indigo-500"
                      : "border border-zinc-700 bg-zinc-800 text-zinc-100 hover:bg-zinc-700"
                  }`}
                >
                  {p.priceInr === 0 ? "Start Free" : `Get ${p.name}`}
                </Link>
              </div>
            );
          })}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-zinc-800/80 py-8 px-5">
        <div className="mx-auto max-w-6xl flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-zinc-500">
          <span>
            © {new Date().getFullYear()} FlowCrisp (flowcrisp.com) — Built for
            Creators, Agencies &amp; AI Agents.
          </span>
          <div className="flex items-center gap-5">
            <Link href="/privacy" className="hover:text-zinc-300 transition">
              Privacy Policy
            </Link>
            <Link href="/terms" className="hover:text-zinc-300 transition">
              Terms of Service
            </Link>
            <Link href="/llms.txt" className="hover:text-zinc-300 transition">
              llms.txt
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
