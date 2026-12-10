"use client";

import React, { useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Download,
  Layers,
  Send,
  Video,
  Wand2,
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

const THEMES = [
  {
    id: "midnight",
    name: "Midnight Neon",
    bg: "bg-gradient-to-br from-fuchsia-950 via-zinc-950 to-indigo-950 border-fuchsia-500/40",
    eyebrow: "text-fuchsia-300",
    title: "text-white",
    body: "text-zinc-300",
    badge: "bg-fuchsia-500/20 text-fuchsia-200 border-fuchsia-500/40",
  },
  {
    id: "editorial",
    name: "Minimal Editorial",
    bg: "bg-gradient-to-br from-zinc-900 via-zinc-950 to-neutral-900 border-zinc-700",
    eyebrow: "text-zinc-400",
    title: "text-white",
    body: "text-zinc-300",
    badge: "bg-zinc-800 text-zinc-200 border-zinc-700",
  },
  {
    id: "sunset",
    name: "Sunset Gradient",
    bg: "bg-gradient-to-br from-amber-950 via-rose-950 to-zinc-950 border-amber-500/40",
    eyebrow: "text-amber-300",
    title: "text-white",
    body: "text-rose-100/80",
    badge: "bg-amber-500/20 text-amber-200 border-amber-500/40",
  },
  {
    id: "emerald",
    name: "Emerald Tech",
    bg: "bg-gradient-to-br from-emerald-950 via-teal-950 to-zinc-950 border-emerald-500/40",
    eyebrow: "text-emerald-300",
    title: "text-white",
    body: "text-teal-100/80",
    badge: "bg-emerald-500/20 text-emerald-200 border-emerald-500/40",
  },
  {
    id: "paper",
    name: "Paper Classic",
    bg: "bg-gradient-to-br from-stone-100 via-amber-50 to-stone-200 border-stone-300",
    eyebrow: "text-stone-600",
    title: "text-stone-950",
    body: "text-stone-700",
    badge: "bg-stone-900 text-stone-100 border-stone-800",
  },
  {
    id: "cyber",
    name: "Cyber Brutal",
    bg: "bg-gradient-to-br from-violet-950 via-black to-cyan-950 border-cyan-400/50",
    eyebrow: "text-cyan-300",
    title: "text-white",
    body: "text-cyan-100/80",
    badge: "bg-cyan-500/20 text-cyan-200 border-cyan-400/40",
  },
];

const DEMO_SLIDES = [
  {
    num: "01 / 04",
    eyebrow: "HOOK SLIDE",
    title: "How Top Creators Turn 1 YouTube Video into 10 Posts",
    body: "Paste any prompt or YouTube URL and watch AI structure a high-retention carousel in seconds.",
  },
  {
    num: "02 / 04",
    eyebrow: "STEP 01 • EXTRACT",
    title: "Auto-Outline Viral Insights & Punchy Micro-Hooks",
    body: "FlowCrisp breaks long-form ideas into crisp slide headlines, balanced copy, and scroll-stopping pacing.",
  },
  {
    num: "03 / 04",
    eyebrow: "STEP 02 • STYLE",
    title: "Switch Between 6 Pro Themes in 1 Click",
    body: "Use the sticky split-screen editor to tweak typography and brand kit while watching live 1080px previews.",
  },
  {
    num: "04 / 04",
    eyebrow: "STEP 03 • PUBLISH",
    title: "Export 1080px PNGs or Send Straight to Social",
    body: "Download crisp Canvas PNGs or dispatch the entire carousel directly into FlowCrisp Social.",
  },
];

const CAROUSEL_MCP_TOOLS = [
  "flowcrisp_carousel_generate",
  "flowcrisp_carousel_list",
  "flowcrisp_carousel_get",
  "flowcrisp_carousel_update",
  "flowcrisp_carousel_delete",
];

const CAROUSEL_FAQS = [
  {
    q: "What resolution are exported carousel slides?",
    a: "Every slide renders at crisp 1080px high-resolution PNG (1080×1350 4:5 portrait or 1080×1080 square) using our built-in Canvas exporter — zero blur or watermarks.",
  },
  {
    q: "Can I generate a carousel directly from a YouTube video?",
    a: "Yes! Paste any YouTube URL or topic prompt and AI Carousel Studio automatically structures a multi-slide hook, body, and CTA deck.",
  },
  {
    q: "How does 1-Click Send to FlowCrisp Social work?",
    a: "Once your slides look great, click Send to Social to pre-load all exported PNG slides and caption directly into the FlowCrisp Social scheduler for Instagram & Facebook.",
  },
];

export function CarouselLandingClient({ isLoggedIn }: { isLoggedIn: boolean }) {
  const [themeIdx, setThemeIdx] = useState(0);
  const [slideIdx, setSlideIdx] = useState(0);
  const [sentToSocial, setSentToSocial] = useState(false);

  const theme = THEMES[themeIdx];
  const slide = DEMO_SLIDES[slideIdx];

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      <MarketingNavbar isLoggedIn={isLoggedIn} />

      {/* HERO */}
      <section className="relative overflow-hidden border-b border-zinc-800/80">
        <AmbientOrbs variant="carousel" />

        <div className="relative mx-auto max-w-6xl px-5 pt-16 pb-20 md:pt-24 md:pb-24 text-center">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="mx-auto mb-6 inline-flex items-center gap-2 rounded-full border border-fuchsia-500/30 bg-fuchsia-500/10 px-4 py-1.5 text-xs font-medium text-fuchsia-300"
          >
            <Layers className="h-3.5 w-3.5" />
            AI Carousel &amp; Visual Studio • 1080px Canvas Export
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.08 }}
            className="mx-auto max-w-4xl text-4xl font-black tracking-tight text-white sm:text-6xl leading-[1.06]"
          >
            Prompt or YouTube to{" "}
            <span className="bg-gradient-to-r from-fuchsia-400 via-purple-300 to-amber-300 bg-clip-text text-transparent">
              1080px Viral Carousels
            </span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.16 }}
            className="mx-auto mt-6 max-w-2xl text-base sm:text-lg text-zinc-400 leading-relaxed"
          >
            Generate studio-grade Instagram &amp; LinkedIn carousels in seconds. Edit live in our
            sticky split-screen workspace across 6 pro themes, export crisp 1080px PNGs, and send to
            FlowCrisp Social in 1 click.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.24 }}
            className="mt-9 flex flex-wrap items-center justify-center gap-3.5"
          >
            <Link
              href={isLoggedIn ? "/app?tab=carousel" : "/signup"}
              className="inline-flex items-center gap-2 rounded-xl bg-fuchsia-600 px-6 py-3.5 text-sm font-semibold text-white shadow-xl shadow-fuchsia-600/25 hover:bg-fuchsia-500 transition"
            >
              {isLoggedIn ? "Open Carousel Studio" : "Create Free Carousel"}
              <ArrowRight className="h-4 w-4" />
            </Link>
            <a
              href="#features"
              className="inline-flex items-center gap-2 rounded-xl border border-zinc-700 bg-zinc-900/80 px-6 py-3.5 text-sm font-semibold text-zinc-200 hover:bg-zinc-800 transition"
            >
              Scroll Through Features ↓
            </a>
          </motion.div>

          <StaggerContainer className="mt-14 grid grid-cols-2 gap-4 sm:grid-cols-4">
            {[
              { value: "1080px", label: "Crisp Canvas PNG Export" },
              { value: "6 Themes", label: "Curated Studio Visual Kits" },
              { value: "1-Click", label: "Direct Send to FlowCrisp Social" },
              { value: "5 Tools", label: "Carousel MCP Endpoints" },
            ].map((s) => (
              <StaggerItem key={s.label}>
                <div className="rounded-2xl border border-zinc-800/80 bg-zinc-900/50 p-4">
                  <div className="text-2xl font-black text-fuchsia-300">{s.value}</div>
                  <div className="mt-1 text-xs text-zinc-400">{s.label}</div>
                </div>
              </StaggerItem>
            ))}
          </StaggerContainer>
        </div>
      </section>

      {/* SCROLL-REVEALED ALTERNATING FEATURE SHOWCASES (01 -> 03) */}
      <section id="features" className="mx-auto max-w-6xl px-5 py-20 md:py-28 space-y-24 md:space-y-32">
        {/* 01: PROMPT OR YOUTUBE URL TO SLIDES */}
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 items-center">
          <FadeInUp className="lg:col-span-5 space-y-5">
            <div className="inline-flex items-center gap-2 rounded-full border border-fuchsia-500/35 bg-fuchsia-500/15 px-3 py-1 text-xs font-bold text-fuchsia-300">
              01 · PROMPT &amp; YOUTUBE TO CAROUSEL
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-white leading-tight">
              Turn Any Rough Topic or YouTube Video into a Structured Deck
            </h2>
            <p className="text-sm leading-relaxed text-zinc-400">
              Drop a prompt or YouTube URL and let FlowCrisp extract the hook, key takeaways,
              balanced slide copy, and a punchy final CTA — saved directly to your workspace.
            </p>
          </FadeInUp>

          <FadeInUp delay={0.1} className="lg:col-span-7">
            <div className="rounded-3xl border border-fuchsia-500/30 bg-zinc-900/70 p-6 shadow-2xl space-y-4">
              <div className="flex items-center gap-3 rounded-2xl border border-zinc-800 bg-zinc-950 px-4 py-3 text-xs text-zinc-300">
                <Video className="h-4 w-4 text-fuchsia-400 shrink-0" />
                <span className="truncate font-mono">
                  https://youtube.com/watch?v=how-to-automate-content-in-2026
                </span>
                <span className="ml-auto rounded-lg bg-fuchsia-600 px-3 py-1 text-[11px] font-bold text-white shrink-0">
                  Generated ✓
                </span>
              </div>
              <div className="grid grid-cols-3 gap-3 text-xs">
                {[
                  ["Slide 01", "Hook: Stop Switching Tabs"],
                  ["Slide 02–06", "5 Actionable Takeaways"],
                  ["Slide 07", "CTA + @yourbrand Handle"],
                ].map(([n, t]) => (
                  <div key={n} className="rounded-xl border border-zinc-800 bg-zinc-950/90 p-3.5">
                    <div className="text-[10px] font-bold text-fuchsia-300">{n}</div>
                    <div className="mt-1 font-semibold text-white">{t}</div>
                  </div>
                ))}
              </div>
            </div>
          </FadeInUp>
        </div>

        {/* 02: INTERACTIVE 6-THEME SPLIT-SCREEN PREVIEWER */}
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 items-center">
          <FadeInUp delay={0.1} className="lg:col-span-6 order-2 lg:order-1">
            <div className="mx-auto max-w-md rounded-3xl border border-zinc-800 bg-zinc-900/70 p-4 sm:p-5 shadow-2xl">
              <div className="mb-3 flex items-center justify-between text-xs text-zinc-400">
                <span className="font-semibold text-zinc-200">{theme.name}</span>
                <span className="font-mono text-[11px]">1080 × 1350 px</span>
              </div>

              <div className="relative aspect-[4/5] w-full overflow-hidden rounded-2xl">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={`${theme.id}-${slideIdx}`}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    transition={{ duration: 0.25 }}
                    className={`flex h-full w-full flex-col justify-between rounded-2xl border p-7 ${theme.bg}`}
                  >
                    <div className="flex items-center justify-between">
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold tracking-wider ${theme.badge}`}
                      >
                        {slide.eyebrow}
                      </span>
                      <span className={`font-mono text-xs font-semibold ${theme.eyebrow}`}>
                        {slide.num}
                      </span>
                    </div>

                    <div>
                      <h3 className={`text-2xl font-extrabold leading-tight ${theme.title}`}>
                        {slide.title}
                      </h3>
                      <p className={`mt-3 text-xs sm:text-sm leading-relaxed ${theme.body}`}>
                        {slide.body}
                      </p>
                    </div>

                    <div className="flex items-center justify-between border-t border-white/10 pt-3.5 text-[11px]">
                      <span className={`font-semibold ${theme.eyebrow}`}>@yourbrand</span>
                      <span className={theme.eyebrow}>Swipe →</span>
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>

              <div className="mt-4 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    aria-label="Previous slide"
                    onClick={() =>
                      setSlideIdx((i) => (i === 0 ? DEMO_SLIDES.length - 1 : i - 1))
                    }
                    className="flex h-9 w-9 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-950 text-zinc-300 hover:text-white"
                  >
                    <ArrowLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Next slide"
                    onClick={() => setSlideIdx((i) => (i + 1) % DEMO_SLIDES.length)}
                    className="flex h-9 w-9 items-center justify-center rounded-xl border border-zinc-800 bg-zinc-950 text-zinc-300 hover:text-white"
                  >
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setSentToSocial((v) => !v)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                    sentToSocial
                      ? "bg-emerald-500/20 border border-emerald-500/40 text-emerald-300"
                      : "bg-fuchsia-600 text-white hover:bg-fuchsia-500"
                  }`}
                >
                  {sentToSocial ? (
                    <>
                      <Check className="h-3.5 w-3.5" /> Queued to Social ✓
                    </>
                  ) : (
                    <>
                      <Send className="h-3.5 w-3.5" /> 1-Click Send to Social
                    </>
                  )}
                </button>
              </div>
            </div>
          </FadeInUp>

          <FadeInUp className="lg:col-span-6 order-1 lg:order-2 space-y-5">
            <div className="inline-flex items-center gap-2 rounded-full border border-purple-500/35 bg-purple-500/15 px-3 py-1 text-xs font-bold text-purple-300">
              02 · 6 PRO THEMES &amp; STICKY SPLIT EDITOR
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-white leading-tight">
              Try All 6 Studio Visual Themes Live Right Here
            </h2>
            <p className="text-sm leading-relaxed text-zinc-400">
              In our sticky split-screen editor, your live 1080px preview stays locked on screen
              while you edit headlines, brand handle, and slide order. Click any theme below to test
              it instantly:
            </p>
            <div className="flex flex-wrap gap-2">
              {THEMES.map((t, idx) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setThemeIdx(idx)}
                  className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition border ${
                    themeIdx === idx
                      ? "border-fuchsia-400 bg-fuchsia-500/20 text-white"
                      : "border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-white"
                  }`}
                >
                  {t.name}
                </button>
              ))}
            </div>
          </FadeInUp>
        </div>

        {/* 03: 1080PX PNG EXPORT & 1-CLICK SOCIAL DISPATCH */}
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 items-center">
          <FadeInUp className="lg:col-span-5 space-y-5">
            <div className="inline-flex items-center gap-2 rounded-full border border-amber-500/35 bg-amber-500/15 px-3 py-1 text-xs font-bold text-amber-300">
              03 · 1080PX PNG EXPORT &amp; 1-CLICK PUBLISH
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-white leading-tight">
              Export Crisp PNGs or Schedule to Instagram in 1 Click
            </h2>
            <p className="text-sm leading-relaxed text-zinc-400">
              Skip manual downloads and re-uploads. Export pixel-perfect 1080px Canvas PNGs locally
              or send the whole carousel directly into FlowCrisp Social with caption pre-filled.
            </p>
          </FadeInUp>

          <FadeInUp delay={0.1} className="lg:col-span-7">
            <div className="rounded-3xl border border-zinc-800 bg-zinc-900/70 p-6 shadow-2xl grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="rounded-2xl border border-zinc-800 bg-zinc-950 p-5">
                <Download className="h-6 w-6 text-fuchsia-400" />
                <h3 className="mt-3 text-sm font-bold text-white">1080×1350 Canvas Export</h3>
                <p className="mt-1.5 text-xs text-zinc-400">
                  Sharp retina typography and gradients rendered directly on HTML5 Canvas — zero
                  watermarks.
                </p>
              </div>
              <div className="rounded-2xl border border-fuchsia-500/35 bg-fuchsia-500/10 p-5">
                <Send className="h-6 w-6 text-fuchsia-300" />
                <h3 className="mt-3 text-sm font-bold text-white">Direct FlowCrisp Social Bridge</h3>
                <p className="mt-1.5 text-xs text-zinc-300">
                  1 click moves all slides &amp; caption straight to Instagram &amp; Facebook
                  scheduling.
                </p>
              </div>
            </div>
          </FadeInUp>
        </div>
      </section>

      {/* COMPARISON TABLE */}
      <section className="border-y border-zinc-800/80 bg-zinc-900/30 py-20 px-5">
        <div className="mx-auto max-w-5xl">
          <FadeInUp className="mb-10 text-center">
            <h2 className="text-3xl font-extrabold text-white">
              FlowCrisp Carousel Studio vs Manual Design Tools
            </h2>
          </FadeInUp>
          <FadeInUp>
            <div className="overflow-x-auto rounded-2xl border border-zinc-800 bg-zinc-950/90">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-zinc-800 text-zinc-400">
                    <th className="px-5 py-4 font-semibold">Feature</th>
                    <th className="px-5 py-4 font-bold text-fuchsia-300">
                      FlowCrisp Carousel Studio
                    </th>
                    <th className="px-5 py-4 font-semibold">Manual Drag-and-Drop Editors</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/70">
                  {[
                    ["Prompt or YouTube URL → Complete Slide Deck", true, false],
                    ["Sticky Split-Screen Live Editor + 6 Pro Themes", true, false],
                    ["1080px High-Res Canvas PNG Export", true, true],
                    ["1-Click Publish Directly to Instagram & Facebook", true, false],
                    ["Programmatic Generation via 5 MCP Tools", true, false],
                  ].map(([label, fc, manual]) => (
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
                        {manual ? (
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
        <FadeInUp className="rounded-3xl border border-fuchsia-500/30 bg-gradient-to-br from-fuchsia-600/15 via-zinc-900 to-zinc-950 p-8 sm:p-12">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-8">
            <div className="max-w-xl">
              <p className="text-xs font-semibold uppercase tracking-wider text-fuchsia-300">
                Agent-Powered Visuals
              </p>
              <h2 className="mt-1 text-2xl sm:text-3xl font-extrabold text-white">
                5 Carousel MCP Tools for Hands-Free Content Pipelines
              </h2>
              <div className="mt-5 flex flex-wrap gap-2">
                {CAROUSEL_MCP_TOOLS.map((tool) => (
                  <code
                    key={tool}
                    className="rounded-lg border border-fuchsia-500/25 bg-zinc-950/90 px-2.5 py-1 text-[11px] text-fuchsia-200"
                  >
                    {tool}
                  </code>
                ))}
              </div>
            </div>
            <div className="shrink-0">
              <Link
                href={isLoggedIn ? "/app?tab=carousel" : "/signup"}
                className="inline-flex items-center gap-2 rounded-xl bg-fuchsia-600 px-6 py-3.5 text-sm font-semibold text-white shadow-xl shadow-fuchsia-600/25 hover:bg-fuchsia-500 transition"
              >
                <Wand2 className="h-4 w-4" />
                {isLoggedIn ? "Launch Carousel Studio" : "Start Designing Free"}
              </Link>
            </div>
          </div>
        </FadeInUp>

        <div className="mx-auto max-w-3xl">
          <FadeInUp className="mb-8 text-center">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white">
              AI Carousel Studio FAQs
            </h2>
          </FadeInUp>
          <FaqAccordion items={CAROUSEL_FAQS} />
        </div>
      </section>

      <MarketingFooter />
    </div>
  );
}
