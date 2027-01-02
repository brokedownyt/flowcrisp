"use client";

import { CompactPicker } from "@/components/CompactPicker";
import { ScreenHead } from "@/components/ScreenParts";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Film,
  GripVertical,
  Plus,
  X,
} from "lucide-react";

export interface CalendarPost {
  id: string;
  accountId: string;
  accountFullname: string;
  accountUsername: string;
  platform: "instagram" | "facebook" | "youtube";
  status: "pending_approval" | "scheduled" | "publishing" | "published" | "failed";
  text: string;
  mediaUrls: string[];
  target?: { title?: string; thumbnailUrl?: string; [key: string]: unknown };
  scheduledTime: string | null;
  publishedAt: string | null;
  publicUrl?: string | null;
  errorMessage?: string | null;
  createdAt: string;
}

interface CalAccount {
  id: string;
  projectId?: string | null;
}

interface CalProject {
  id: string;
  name: string;
  color: string;
}

const STATUS_STYLE: Record<string, { bar: string; badge: string; label: string }> = {
  scheduled: {
    bar: "border-amber-500/40 bg-amber-500/10 text-amber-100",
    badge: "bg-amber-500/20 text-amber-300 border-amber-500/40",
    label: "Scheduled",
  },
  published: {
    bar: "border-emerald-500/40 bg-emerald-500/10 text-emerald-100",
    badge: "bg-emerald-500/20 text-emerald-300 border-emerald-500/40",
    label: "Published",
  },
  pending_approval: {
    bar: "border-blue-500/40 bg-blue-500/10 text-blue-100",
    badge: "bg-blue-500/20 text-blue-300 border-blue-500/40",
    label: "Pending",
  },
  failed: {
    bar: "border-rose-500/40 bg-rose-500/10 text-rose-100",
    badge: "bg-rose-500/20 text-rose-300 border-rose-500/40",
    label: "Failed",
  },
  publishing: {
    bar: "border-sky-500/40 bg-sky-500/10 text-sky-100",
    badge: "bg-sky-500/20 text-sky-300 border-sky-500/40",
    label: "Publishing",
  },
};

const PLATFORM_PILL: Record<string, { short: string; cls: string }> = {
  instagram: { short: "IG", cls: "bg-pink-500/20 text-pink-300 border-pink-500/30" },
  facebook: { short: "FB", cls: "bg-blue-500/20 text-blue-300 border-blue-500/30" },
  youtube: { short: "YT", cls: "bg-red-500/20 text-red-300 border-red-500/30" },
};

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function startOfDay(d: Date) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

function addDays(d: Date, n: number) {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}

function dayKey(d: Date) {
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}

function postDate(p: CalendarPost): Date | null {
  const t = p.scheduledTime || p.publishedAt || p.createdAt;
  const d = t ? new Date(t) : null;
  return d && !Number.isNaN(d.getTime()) ? d : null;
}

function fmtTime(d: Date) {
  return d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

function isVideoUrl(url?: string | null) {
  if (!url) return false;
  return /\.(mp4|mov|webm|m4v|mkv)(\?|$)/i.test(url);
}

interface Group {
  key: string;
  date: Date;
  items: CalendarPost[];
}

export default function ContentCalendar({
  accounts,
  projects,
  activeProject,
  refreshKey,
  onOpenPost,
  onCreateOnDate,
  onNotify,
  onChanged,
}: {
  accounts: CalAccount[];
  projects: CalProject[];
  activeProject: string; // "all" | "none" | projectId
  refreshKey: number;
  onOpenPost: (items: CalendarPost[], initialId: string) => void;
  onCreateOnDate: (date: Date) => void;
  onNotify: (type: "success" | "error", msg: string) => void;
  onChanged: () => void | Promise<void>;
}) {
  const [view, setView] = useState<"month" | "week">("month");
  const [cursor, setCursor] = useState<Date>(() => startOfDay(new Date()));
  const [posts, setPosts] = useState<CalendarPost[]>([]);
  const [loading, setLoading] = useState(false);
  const [platformFilter, setPlatformFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [dragKey, setDragKey] = useState<string | null>(null);
  const [overDay, setOverDay] = useState<string | null>(null);
  const [previewGroup, setPreviewGroup] = useState<Group | null>(null);
  const [previewMediaBroken, setPreviewMediaBroken] = useState(false);

  useEffect(() => {
    setPreviewMediaBroken(false);
  }, [previewGroup]);

  const range = useMemo(() => {
    if (view === "week") {
      const start = addDays(startOfDay(cursor), -cursor.getDay());
      return { start, end: addDays(start, 7) };
    }
    const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
    const start = addDays(first, -first.getDay());
    return { start, end: addDays(start, 42) };
  }, [cursor, view]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({
        from: range.start.toISOString(),
        to: range.end.toISOString(),
      });
      const res = await fetch(`/api/dashboard/posts?${qs.toString()}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load calendar");
      setPosts(data.items || []);
    } catch (err) {
      onNotify("error", err instanceof Error ? err.message : "Failed to load calendar");
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [range.start.getTime(), range.end.getTime()]);

  useEffect(() => {
    load();
  }, [load, refreshKey]);

  const accountProject = useMemo(() => {
    const m = new Map<string, string | null>();
    for (const a of accounts) m.set(a.id, a.projectId || null);
    return m;
  }, [accounts]);

  const projectById = useMemo(
    () => new Map(projects.map((p) => [p.id, p])),
    [projects]
  );

  const groups = useMemo(() => {
    const filtered = posts.filter((p) => {
      const pid = accountProject.get(p.accountId) || null;
      if (activeProject === "none" && pid) return false;
      if (activeProject !== "all" && activeProject !== "none" && pid !== activeProject) {
        return false;
      }
      if (platformFilter !== "all" && p.platform !== platformFilter) return false;
      if (statusFilter !== "all" && p.status !== statusFilter) return false;
      return true;
    });
    const map = new Map<string, Group>();
    for (const p of filtered) {
      const d = postDate(p);
      if (!d) continue;
      const media = (p.mediaUrls?.[0] || "").trim();
      const titleKey = (p.target?.title ? String(p.target.title) : "").trim();
      const iso = d.toISOString();
      const key = media
        ? `m::${media}::${iso}`
        : titleKey
        ? `t::${titleKey}::${iso}`
        : `s::${p.id}`;
      const g = map.get(key);
      if (g) g.items.push(p);
      else map.set(key, { key, date: d, items: [p] });
    }
    return Array.from(map.values()).sort((a, b) => a.date.getTime() - b.date.getTime());
  }, [posts, accountProject, activeProject, platformFilter, statusFilter]);

  const byDay = useMemo(() => {
    const m = new Map<string, Group[]>();
    for (const g of groups) {
      const k = dayKey(g.date);
      const arr = m.get(k) || [];
      arr.push(g);
      m.set(k, arr);
    }
    return m;
  }, [groups]);

  const summary = useMemo(() => {
    const s = { scheduled: 0, published: 0, pending_approval: 0, failed: 0 } as Record<
      string,
      number
    >;
    for (const g of groups) {
      const d = g.date;
      if (d < range.start || d >= range.end) continue;
      const st = g.items[0].status;
      if (st in s) s[st]++;
    }
    return s;
  }, [groups, range]);

  const days = useMemo(() => {
    const count = view === "week" ? 7 : 42;
    return Array.from({ length: count }, (_, i) => addDays(range.start, i));
  }, [range, view]);

  const todayKey = dayKey(new Date());

  const move = (dir: number) => {
    const d = new Date(cursor);
    if (view === "week") d.setDate(d.getDate() + dir * 7);
    else d.setMonth(d.getMonth() + dir, 1);
    setCursor(d);
  };

  const title =
    view === "week"
      ? `${range.start.toLocaleDateString([], { month: "short", day: "numeric" })} – ${addDays(
          range.end,
          -1
        ).toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" })}`
      : cursor.toLocaleDateString([], { month: "long", year: "numeric" });

  const handleDrop = async (target: Date) => {
    const key = dragKey;
    setDragKey(null);
    setOverDay(null);
    if (!key) return;
    const g = groups.find((x) => x.key === key);
    if (!g) return;
    if (dayKey(g.date) === dayKey(target)) return;
    const movable = g.items.filter(
      (p) => p.status === "scheduled" || p.status === "pending_approval"
    );
    if (movable.length === 0) return;

    const next = new Date(target);
    next.setHours(g.date.getHours(), g.date.getMinutes(), 0, 0);
    if (next.getTime() < Date.now()) {
      onNotify("error", "Cannot reschedule to a past date/time. Please drop on a future date.");
      return;
    }

    try {
      const res = await fetch("/api/dashboard/posts", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "bulk_reschedule",
          updates: movable.map((p) => ({ id: p.id, scheduledTime: next.toISOString() })),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Reschedule failed");
      onNotify(
        "success",
        `Rescheduled ${movable.length > 1 ? `${movable.length} linked posts` : "post"} to ${next.toLocaleDateString(
          [],
          { month: "short", day: "numeric" }
        )} at ${fmtTime(next)}`
      );
      await load();
      await onChanged();
    } catch (err) {
      onNotify("error", err instanceof Error ? err.message : "Reschedule failed");
    }
  };

  const handleCardClick = (g: Group) => {
    const hasEditable = g.items.some(
      (p) => p.status !== "published" && p.status !== "publishing"
    );
    if (hasEditable) {
      const firstEditable =
        g.items.find((p) => p.status !== "published" && p.status !== "publishing") ||
        g.items[0];
      onOpenPost(g.items, firstEditable.id);
    } else {
      setPreviewGroup(g);
    }
  };

  const renderCard = (g: Group, withThumb: boolean) => {
    const first = g.items[0];
    const st = STATUS_STYLE[first.status] || STATUS_STYLE.scheduled;
    const draggable = g.items.some(
      (p) => p.status === "scheduled" || p.status === "pending_approval"
    );
    const pid = accountProject.get(first.accountId) || null;
    const proj = pid ? projectById.get(pid) : null;
    const label = (
      first.target?.title ? String(first.target.title) : first.text || "(no caption)"
    ).slice(0, 64);

    const customThumb = first.target?.thumbnailUrl
      ? String(first.target.thumbnailUrl)
      : null;
    const media = first.mediaUrls?.[0] || null;
    const video = isVideoUrl(media);
    const isDragging = dragKey === g.key;

    return (
      <div
        key={g.key}
        draggable={draggable}
        onDragStart={(e) => {
          setDragKey(g.key);
          e.dataTransfer.effectAllowed = "move";
        }}
        onDragEnd={() => {
          setDragKey(null);
          setOverDay(null);
        }}
        onClick={() => handleCardClick(g)}
        title={`${label}\n${g.items
          .map((i) => `${PLATFORM_PILL[i.platform]?.short || i.platform} @${i.accountUsername}`)
          .join(", ")}`}
        className={`cursor-pointer rounded-md border px-1 py-0.5 text-2xs leading-tight sm:px-1.5 sm:py-1 transition hover:brightness-125 ${
          st.bar
        } ${draggable ? "active:cursor-grabbing" : ""} ${isDragging ? "opacity-40" : ""}`}
      >
        {withThumb && (customThumb || media) && (
          <div className="relative mb-1.5 overflow-hidden rounded bg-zinc-950">
            {customThumb || !video ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={customThumb || media || ""}
                alt=""
                className="h-20 w-full object-cover"
              />
            ) : (
              <video
                src={`${media}#t=0.5`}
                muted
                preload="metadata"
                className="h-20 w-full object-cover"
              />
            )}
            {video && (
              <span className="absolute right-1 top-1 inline-flex items-center gap-0.5 rounded bg-black/75 px-1 py-0.5 text-3xs font-semibold text-white">
                <Film className="h-2.5 w-2.5" /> Video
              </span>
            )}
          </div>
        )}
        <div className={`items-center gap-1 ${withThumb ? "flex" : "hidden sm:flex"}`}>
          {draggable && <GripVertical className="hidden h-2.5 w-2.5 shrink-0 opacity-50 sm:block" />}
          {proj && (
            <span
              className="h-1.5 w-1.5 shrink-0 rounded-full"
              style={{ background: proj.color }}
              title={proj.name}
            />
          )}
          <span className="shrink-0 font-semibold">{fmtTime(g.date)}</span>
          <span className="truncate">{label}</span>
        </div>
        <div className={`flex flex-wrap items-center gap-0.5 sm:mt-1 sm:gap-1 ${withThumb ? "mt-1" : ""}`}>
          {g.items.map((i) => {
            const p = PLATFORM_PILL[i.platform] || {
              short: i.platform.slice(0, 2).toUpperCase(),
              cls: "bg-zinc-850 text-zinc-300 border-zinc-700",
            };
            return (
              <span
                key={i.id}
                className={`rounded border px-0.5 py-0 text-3xs font-bold sm:px-1 ${p.cls}`}
              >
                {p.short}
              </span>
            );
          })}
          {!withThumb && video && (
            <Film className="ml-auto hidden h-2.5 w-2.5 shrink-0 opacity-70 sm:block" />
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      <ScreenHead
        title="Content Calendar"
        text="Drag a scheduled post to another day to move it. Its time and platforms stay the same."
      >
          <CompactPicker
            label="Platform"
            noun="platforms"
            keepOrder
            items={[
              { value: "all", label: "All platforms" },
              { value: "instagram", label: "Instagram" },
              { value: "facebook", label: "Facebook" },
              { value: "youtube", label: "YouTube" },
            ]}
            value={platformFilter}
            onChange={setPlatformFilter}
            className="flex-1 px-2.5 py-1.5 text-xs sm:flex-none"
          />
          <CompactPicker
            label="Status"
            noun="statuses"
            keepOrder
            items={[
              { value: "all", label: "All statuses" },
              { value: "scheduled", label: "Scheduled" },
              { value: "published", label: "Published" },
              { value: "pending_approval", label: "Pending approval" },
              { value: "failed", label: "Failed" },
            ]}
            value={statusFilter}
            onChange={setStatusFilter}
            className="flex-1 px-2.5 py-1.5 text-xs sm:flex-none"
          />
          <div className="flex overflow-hidden rounded-lg border border-zinc-800">
            {(["month", "week"] as const).map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setView(v)}
                className={`px-3 py-1.5 text-xs font-medium capitalize transition ${
                  view === v
                    ? "bg-indigo-500/20 text-indigo-200"
                    : "bg-zinc-900 text-zinc-400 hover:text-zinc-100"
                }`}
              >
                {v}
              </button>
            ))}
          </div>
      </ScreenHead>

      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => move(-1)}
            className="rounded-lg border border-zinc-800 p-1.5 text-zinc-300 hover:bg-zinc-850"
            aria-label="Previous"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => move(1)}
            className="rounded-lg border border-zinc-800 p-1.5 text-zinc-300 hover:bg-zinc-850"
            aria-label="Next"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setCursor(startOfDay(new Date()))}
            className="rounded-lg border border-zinc-800 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-zinc-850"
          >
            Today
          </button>
          <span className="ml-1 text-sm font-bold text-zinc-100 sm:ml-2 sm:text-lg">{title}</span>
          {loading && <span className="text-xs text-zinc-500">Loading…</span>}
        </div>
        <div className="flex flex-wrap gap-x-3 gap-y-1 text-2xs sm:text-xs">
          <span className="text-amber-300">● {summary.scheduled} scheduled</span>
          <span className="text-emerald-300">● {summary.published} published</span>
          <span className="text-blue-300">● {summary.pending_approval} pending</span>
          <span className="text-rose-300">● {summary.failed} failed</span>
        </div>
      </div>

      <div className="overflow-x-auto rounded-xl border border-zinc-800 bg-zinc-900/40">
        <div className="sm:min-w-[720px]">
          {/* Phones: the month as small marks, the week as a list of days */}
          <div
            className={`grid-cols-7 border-b border-zinc-800 bg-zinc-900/80 ${view === "week" ? "hidden sm:grid" : "grid"}`}
          >
            {DAY_NAMES.map((d) => (
              <div
                key={d}
                className="py-1.5 text-center text-3xs font-semibold text-zinc-500 sm:px-2 sm:py-2 sm:text-2xs"
              >
                {d}
              </div>
            ))}
          </div>
          <div className={`grid sm:grid-cols-7 ${view === "week" ? "grid-cols-1" : "grid-cols-7"}`}>
            {days.map((d) => {
              const k = dayKey(d);
              const list = byDay.get(k) || [];
              const inMonth = view === "week" || d.getMonth() === cursor.getMonth();
              const isToday = k === todayKey;
              const maxShow = view === "week" ? 50 : 3;
              const isPast = startOfDay(d).getTime() < startOfDay(new Date()).getTime();
              return (
                <div
                  key={k}
                  onDragOver={(e) => {
                    if (dragKey) {
                      e.preventDefault();
                      setOverDay(k);
                    }
                  }}
                  onDragLeave={() => setOverDay((cur) => (cur === k ? null : cur))}
                  onDrop={(e) => {
                    e.preventDefault();
                    handleDrop(d);
                  }}
                  className={`group relative min-w-0 border-b border-r border-zinc-800/70 p-1 transition sm:p-1.5 ${
                    view === "week" ? "sm:min-h-[340px]" : "min-h-16 sm:min-h-[118px]"
                  } ${inMonth ? "" : "bg-zinc-950/50 opacity-60"} ${
                    overDay === k ? "bg-indigo-500/10 ring-1 ring-inset ring-indigo-500/50" : ""
                  }`}
                >
                  <div className="mb-1 flex items-center justify-between">
                    <span
                      className={`inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-2xs font-semibold ${
                        isToday ? "bg-indigo-600 text-white" : "text-zinc-400"
                      }`}
                    >
                      {d.getDate()}
                      {view === "week" && (
                        <span className="pl-1 sm:hidden">
                          {d.toLocaleDateString(undefined, { weekday: "short" })}
                        </span>
                      )}
                    </span>
                    {!isPast && (
                      <button
                        type="button"
                        onClick={() => onCreateOnDate(d)}
                        className="rounded p-0.5 text-zinc-500 opacity-0 transition hover:bg-zinc-850 hover:text-zinc-100 group-hover:opacity-100"
                        title="Create post on this day"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                  <div className="space-y-1">
                    {list.slice(0, maxShow).map((g) => renderCard(g, view === "week"))}
                    {list.length > maxShow && (
                      <button
                        type="button"
                        onClick={() => {
                          setCursor(d);
                          setView("week");
                        }}
                        className="w-full text-left text-3xs font-medium text-indigo-300 hover:underline"
                      >
                        +{list.length - maxShow} more
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* READ-ONLY PREVIEW MODAL FOR PUBLISHED / PUBLISHING POSTS */}
      {previewGroup && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setPreviewGroup(null)}
        >
          <div
            className="w-full max-w-lg rounded-2xl border border-zinc-800 bg-zinc-950 p-5 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-zinc-100">Published Post Details</h3>
                <p className="text-xs text-zinc-400">
                  {previewGroup.date.toLocaleString()}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewGroup(null)}
                className="rounded-lg border border-zinc-800 p-1.5 text-zinc-400 hover:text-zinc-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {previewGroup.items[0]?.mediaUrls?.[0] && (
              previewMediaBroken ? (
                <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4 text-center text-xs text-zinc-400">
                  Local media was auto-archived after publishing. Use the <span className="text-indigo-300 font-medium">Live ↗</span> link below to view the published post.
                </div>
              ) : (
                <div className="overflow-hidden rounded-xl border border-zinc-800 bg-black">
                  {isVideoUrl(previewGroup.items[0].mediaUrls[0]) ? (
                    <video
                      src={previewGroup.items[0].mediaUrls[0]}
                      controls
                      onError={() => setPreviewMediaBroken(true)}
                      className="max-h-64 w-full object-contain"
                    />
                  ) : (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={previewGroup.items[0].mediaUrls[0]}
                      alt=""
                      onError={() => setPreviewMediaBroken(true)}
                      className="max-h-64 w-full object-contain"
                    />
                  )}
                </div>
              )
            )}

            {previewGroup.items[0]?.target?.title && (
              <div>
                <p className="text-2xs font-semibold uppercase tracking-wide text-zinc-500">
                  Title
                </p>
                <p className="text-sm font-semibold text-zinc-100">
                  {String(previewGroup.items[0].target.title)}
                </p>
              </div>
            )}

            {previewGroup.items[0]?.text && (
              <div>
                <p className="text-2xs font-semibold uppercase tracking-wide text-zinc-500">
                  Caption / Description
                </p>
                <p className="max-h-36 overflow-y-auto whitespace-pre-wrap rounded-lg border border-zinc-800 bg-zinc-900/60 p-2.5 text-xs text-zinc-200">
                  {previewGroup.items[0].text}
                </p>
              </div>
            )}

            <div className="space-y-2">
              <p className="text-2xs font-semibold uppercase tracking-wide text-zinc-500">
                Platforms ({previewGroup.items.length})
              </p>
              {previewGroup.items.map((item) => {
                const p = PLATFORM_PILL[item.platform] || {
                  short: item.platform,
                  cls: "bg-zinc-850 text-zinc-300 border-zinc-700",
                };
                const st = STATUS_STYLE[item.status] || STATUS_STYLE.published;
                return (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-zinc-800 bg-zinc-900/50 px-3 py-2 text-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className={`rounded border px-1.5 py-0.5 text-3xs font-bold ${p.cls}`}>
                        {p.short}
                      </span>
                      <span className="truncate font-medium text-zinc-100">
                        {item.accountFullname}
                      </span>
                      <span className={`rounded-full border px-2 py-0.5 text-3xs font-medium ${st.badge}`}>
                        {st.label}
                      </span>
                    </div>
                    {item.publicUrl && (
                      <a
                        href={item.publicUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex shrink-0 items-center gap-1 font-medium text-indigo-300 hover:text-indigo-200"
                      >
                        Live <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
