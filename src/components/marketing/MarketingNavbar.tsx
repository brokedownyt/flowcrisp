"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowRight,
  ChevronDown,
  Layers,
  Menu,
  MessageCircle,
  Send,
  X,
} from "lucide-react";

const PRODUCT_LINKS = [
  {
    href: "/social",
    name: "FlowCrisp Social",
    desc: "Multi-platform auto-poster, Comments Reader & YT Outliers",
    icon: Send,
    color: "text-indigo-400 bg-indigo-500/15 border-indigo-500/30",
  },
  {
    href: "/whatsapp",
    name: "FlowCrisp WhatsApp",
    desc: "Official Cloud API v22.0 + Coexistence, 0% message markup",
    icon: MessageCircle,
    color: "text-emerald-400 bg-emerald-500/15 border-emerald-500/30",
  },
  {
    href: "/carousel",
    name: "AI Carousel Studio",
    desc: "Prompt & YouTube to 1080px slides with 6 pro themes",
    icon: Layers,
    color: "text-fuchsia-400 bg-fuchsia-500/15 border-fuchsia-500/30",
  },
];

export function MarketingNavbar({ isLoggedIn }: { isLoggedIn: boolean }) {
  const pathname = usePathname();
  const [productsOpen, setProductsOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-zinc-800/80 bg-zinc-950/80 backdrop-blur-xl">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3.5">
        {/* Brand */}
        <Link href="/" className="flex items-center gap-2.5 select-none shrink-0">
          <img
            src="/logo.png"
            alt="FlowCrisp"
            className="h-9 w-9 rounded-xl object-cover shadow-lg shadow-indigo-500/20"
          />
          <span className="text-base font-bold tracking-tight text-white">
            FlowCrisp
          </span>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-1 text-sm text-zinc-400">
          {/* Products Dropdown */}
          <div
            className="relative"
            onMouseEnter={() => setProductsOpen(true)}
            onMouseLeave={() => setProductsOpen(false)}
          >
            <button
              type="button"
              onClick={() => setProductsOpen((v) => !v)}
              className={`inline-flex items-center gap-1 rounded-lg px-3 py-2 transition ${
                pathname === "/social" ||
                pathname === "/whatsapp" ||
                pathname === "/carousel"
                  ? "text-white font-medium bg-zinc-900"
                  : "hover:text-white hover:bg-zinc-900/60"
              }`}
            >
              Apps
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform ${
                  productsOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            <AnimatePresence>
              {productsOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 8, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.98 }}
                  transition={{ duration: 0.16 }}
                  className="absolute left-0 top-full pt-2 w-80 z-50"
                >
                  <div className="rounded-2xl border border-zinc-800 bg-zinc-950/95 p-2 shadow-2xl shadow-black/60 backdrop-blur-xl">
                    {PRODUCT_LINKS.map((item) => {
                      const Icon = item.icon;
                      const active = pathname === item.href;
                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          onClick={() => setProductsOpen(false)}
                          className={`flex items-start gap-3 rounded-xl p-2.5 transition ${
                            active
                              ? "bg-zinc-900 text-white"
                              : "hover:bg-zinc-900/80 text-zinc-300"
                          }`}
                        >
                          <div
                            className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${item.color}`}
                          >
                            <Icon className="h-4 w-4" />
                          </div>
                          <div>
                            <div className="text-xs font-semibold text-white">
                              {item.name}
                            </div>
                            <div className="mt-0.5 text-[11px] leading-snug text-zinc-400">
                              {item.desc}
                            </div>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <Link
            href="/social"
            className={`rounded-lg px-3 py-2 transition ${
              pathname === "/social"
                ? "text-indigo-300 font-medium bg-indigo-500/10"
                : "hover:text-white hover:bg-zinc-900/60"
            }`}
          >
            Social
          </Link>
          <Link
            href="/whatsapp"
            className={`rounded-lg px-3 py-2 transition ${
              pathname === "/whatsapp"
                ? "text-emerald-300 font-medium bg-emerald-500/10"
                : "hover:text-white hover:bg-zinc-900/60"
            }`}
          >
            WhatsApp
          </Link>
          <Link
            href="/carousel"
            className={`rounded-lg px-3 py-2 transition ${
              pathname === "/carousel"
                ? "text-fuchsia-300 font-medium bg-fuchsia-500/10"
                : "hover:text-white hover:bg-zinc-900/60"
            }`}
          >
            Carousel
          </Link>
          <Link
            href="/#ai-control"
            className="rounded-lg px-3 py-2 hover:text-white hover:bg-zinc-900/60 transition"
          >
            MCP &amp; AI
          </Link>
          <Link
            href="/#pricing"
            className="rounded-lg px-3 py-2 hover:text-white hover:bg-zinc-900/60 transition"
          >
            Pricing
          </Link>
          <Link
            href="/support"
            className={`rounded-lg px-3 py-2 transition ${
              pathname === "/support"
                ? "text-sky-300 font-medium bg-sky-500/10"
                : "hover:text-white hover:bg-zinc-900/60"
            }`}
          >
            Support
          </Link>
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-2 shrink-0">
          {isLoggedIn ? (
            <Link
              href="/app"
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-indigo-600 px-3.5 py-2 text-xs sm:text-sm font-semibold text-white shadow-lg shadow-indigo-600/20 hover:bg-indigo-500 transition"
            >
              Open Dashboard <ArrowRight className="h-4 w-4" />
            </Link>
          ) : (
            <>
              <Link
                href="/login"
                className="hidden sm:inline-block rounded-lg px-3 py-2 text-sm font-medium text-zinc-300 hover:text-white transition"
              >
                Log in
              </Link>
              <Link
                href="/signup"
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-indigo-600 px-3.5 py-2 text-xs sm:text-sm font-semibold text-white shadow-lg shadow-indigo-600/20 hover:bg-indigo-500 transition"
              >
                Start Free <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </>
          )}

          <button
            type="button"
            aria-label="Toggle Menu"
            onClick={() => setMobileOpen((v) => !v)}
            className="md:hidden inline-flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-900 text-zinc-300 hover:text-white"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="md:hidden overflow-hidden border-t border-zinc-800 bg-zinc-950/98"
          >
            <div className="space-y-1 px-5 py-4">
              <p className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                FlowCrisp Apps
              </p>
              {PRODUCT_LINKS.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center gap-3 rounded-xl px-2.5 py-2.5 text-sm font-medium text-zinc-200 hover:bg-zinc-900"
                  >
                    <div
                      className={`flex h-8 w-8 items-center justify-center rounded-lg border ${item.color}`}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-white">{item.name}</div>
                      <div className="text-[11px] text-zinc-400">{item.desc}</div>
                    </div>
                  </Link>
                );
              })}

              <div className="my-2 border-t border-zinc-800/80 pt-2 flex flex-wrap gap-2">
                <Link
                  href="/#ai-control"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg bg-zinc-900 px-3 py-2 text-xs font-medium text-zinc-300"
                >
                  MCP &amp; AI
                </Link>
                <Link
                  href="/#pricing"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg bg-zinc-900 px-3 py-2 text-xs font-medium text-zinc-300"
                >
                  Pricing
                </Link>
                <Link
                  href="/support"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg bg-zinc-900 px-3 py-2 text-xs font-medium text-sky-300"
                >
                  Support &amp; Ideas
                </Link>
                <Link
                  href="/llms.txt"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg bg-zinc-900 px-3 py-2 text-xs font-medium text-zinc-300"
                >
                  llms.txt
                </Link>
                {!isLoggedIn && (
                  <Link
                    href="/login"
                    onClick={() => setMobileOpen(false)}
                    className="rounded-lg bg-zinc-900 px-3 py-2 text-xs font-medium text-zinc-300"
                  >
                    Log in
                  </Link>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
