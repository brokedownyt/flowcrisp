"use client";

import { Eye, ExternalLink, Play } from "lucide-react";
import type { ReactNode } from "react";

export interface PublishedPlatform {
  key: string;
  platform: string;
  url: string | null;
  /** undefined: views not loaded here. null: platform did not return views. */
  views?: number | null;
  label?: string;
}

const PLATFORM_STYLE: Record<string, { short: string; dot: string }> = {
  youtube: { short: "YT", dot: "bg-red-500" },
  instagram: { short: "Insta", dot: "bg-pink-500" },
  facebook: { short: "FB", dot: "bg-blue-500" },
};
const PLATFORM_ORDER = ["youtube", "instagram", "facebook"];

function formatViews(n: number | null): string {
  if (n == null) return "–";
  if (n >= 1e6) return (n / 1e6).toFixed(1).replace(/\.0$/, "") + "M";
  if (n >= 1e3) return (n / 1e3).toFixed(1).replace(/\.0$/, "") + "K";
  return String(Math.round(n));
}

function PlatformPill({ item }: { item: PublishedPlatform }) {
  const style = PLATFORM_STYLE[item.platform] || {
    short: item.platform,
    dot: "bg-zinc-500",
  };
  const body = (
    <>
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
      <span className="text-zinc-400">{style.short}</span>
      {item.views !== undefined ? (
        <>
          <span className="font-semibold text-zinc-100">
            {formatViews(item.views)}
          </span>
          <Eye className="h-3 w-3 text-zinc-500" />
        </>
      ) : (
        item.url && <ExternalLink className="h-2.5 w-2.5 text-zinc-500" />
      )}
    </>
  );
  const base =
    "inline-flex items-center gap-1 rounded-md bg-zinc-850/70 px-1.5 py-0.5 text-2xs leading-4";
  return item.url ? (
    <a
      href={item.url}
      target="_blank"
      rel="noopener noreferrer"
      title={item.label}
      className={`${base} transition hover:bg-zinc-700`}
    >
      {body}
    </a>
  ) : (
    <span title={item.label} className={base}>
      {body}
    </span>
  );
}

/** One published video, with every platform it went to on a single line. */
export default function PublishedPostCard({
  name,
  color,
  title,
  thumbnail,
  shape,
  time,
  timeTitle,
  platforms,
  actions,
  children,
}: {
  name: string;
  color: string;
  title: string;
  thumbnail: string | null;
  /** Shorts get a vertical cover and long videos a wide one; otherwise square. */
  shape?: "short" | "long" | "photo" | null;
  time: string;
  timeTitle?: string;
  platforms: PublishedPlatform[];
  actions?: ReactNode;
  children?: ReactNode;
}) {
  const ordered = [...platforms].sort(
    (a, b) =>
      PLATFORM_ORDER.indexOf(a.platform) - PLATFORM_ORDER.indexOf(b.platform)
  );
  return (
    <div className="rounded-xl border border-zinc-800/80 bg-zinc-950/60 p-2 transition hover:border-zinc-700">
      <div className="flex items-center gap-2.5">
        <div
          className={`relative flex shrink-0 items-center justify-center overflow-hidden rounded-lg bg-zinc-850 ${
            shape === "short"
              ? "h-16 w-9"
              : shape === "long"
                ? "h-12 w-[5.25rem]"
                : "h-14 w-14"
          }`}
        >
          <Play className="h-4 w-4 text-zinc-500" />
          {thumbnail && (
            <img
              src={thumbnail}
              alt=""
              loading="lazy"
              onError={(e) => {
                e.currentTarget.style.display = "none";
              }}
              className="absolute inset-0 h-full w-full object-cover"
            />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1">
            <p className="min-w-0 flex-1 truncate text-xs font-semibold leading-5 text-zinc-100">
              {title}
            </p>
            {actions && (
              <div className="-my-1 flex shrink-0 items-center">{actions}</div>
            )}
          </div>
          <div className="flex items-center gap-1.5 text-2xs leading-4 text-zinc-400">
            <span
              className="h-1.5 w-1.5 shrink-0 rounded-full"
              style={{ backgroundColor: color }}
            />
            <span className="truncate">{name}</span>
            <span className="shrink-0 text-zinc-500" title={timeTitle}>
              · {time}
            </span>
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-1">
            {ordered.map((p) => (
              <PlatformPill key={p.key} item={p} />
            ))}
          </div>
        </div>
      </div>
      {children}
    </div>
  );
}
