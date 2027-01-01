"use client";

import React from "react";
import { motion } from "framer-motion";

export function FadeInUp({
  children,
  delay = 0,
  y = 24,
  className = "",
}: {
  children: React.ReactNode;
  delay?: number;
  y?: number;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.55, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function StaggerContainer({
  children,
  className = "",
  staggerDelay = 0.08,
}: {
  children: React.ReactNode;
  className?: string;
  staggerDelay?: number;
}) {
  return (
    <motion.div
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, margin: "-60px" }}
      variants={{
        hidden: {},
        visible: {
          transition: {
            staggerChildren: staggerDelay,
          },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: 20 },
        visible: {
          opacity: 1,
          y: 0,
          transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function GlowCard({
  children,
  className = "",
  accent = "indigo",
}: {
  children: React.ReactNode;
  className?: string;
  accent?: "indigo" | "emerald" | "fuchsia" | "zinc";
}) {
  const accentRing = {
    indigo: "hover:border-indigo-500/50 hover:shadow-indigo-500/15",
    emerald: "hover:border-emerald-500/50 hover:shadow-emerald-500/15",
    fuchsia: "hover:border-fuchsia-500/50 hover:shadow-fuchsia-500/15",
    zinc: "hover:border-zinc-700 hover:shadow-zinc-500/10",
  }[accent];

  return (
    <motion.div
      whileHover={{ y: -4 }}
      transition={{ type: "spring", stiffness: 320, damping: 24 }}
      className={`rounded-2xl border border-zinc-800/90 bg-zinc-900/60 backdrop-blur-sm shadow-xl  transition-colors ${accentRing} ${className}`}
    >
      {children}
    </motion.div>
  );
}

/** One quiet brand-coloured wash behind a hero. */
export function AmbientOrbs({
  variant = "suite",
}: {
  variant?: "suite" | "social" | "whatsapp";
}) {
  const wash =
    variant === "whatsapp" ? "from-emerald-500/16" : "from-indigo-500/16";

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-x-0 top-0 h-[520px] bg-gradient-to-b ${wash} to-transparent`}
    />
  );
}

export function FaqAccordion({
  items,
}: {
  items: Array<{ q: string; a: string }>;
}) {
  const [openIdx, setOpenIdx] = React.useState<number | null>(0);

  return (
    <div className="space-y-3">
      {items.map((item, idx) => {
        const open = openIdx === idx;
        return (
          <div
            key={item.q}
            className="overflow-hidden rounded-2xl border border-zinc-800/90 bg-zinc-900/60 transition-colors hover:border-zinc-700"
          >
            <button
              type="button"
              onClick={() => setOpenIdx(open ? null : idx)}
              className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold text-zinc-100"
            >
              <span>{item.q}</span>
              <span
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-zinc-700 bg-zinc-950 text-xs text-zinc-300 transition-transform ${
                  open ? "rotate-45 text-indigo-300 border-indigo-500/50" : ""
                }`}
              >
                +
              </span>
            </button>
            {open && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.2 }}
                className="border-t border-zinc-800/70 px-5 py-3.5 text-xs sm:text-sm leading-relaxed text-zinc-400"
              >
                {item.a}
              </motion.div>
            )}
          </div>
        );
      })}
    </div>
  );
}

