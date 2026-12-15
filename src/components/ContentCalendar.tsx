"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";

export interface CalendarPost {
  id: string;
  accountId: string;
  accountFullname: string;
  accountUsername: string;
  platform: "instagram" | "facebook" | "youtube";
  status: "pending_approval" | "scheduled" | "publishing" | "published" | "failed";
  text: string;
  mediaUrls: string[];
  target?: { title?: string; [key: string]: unknown };
  scheduledTime: string | null;
  publishedAt: string | null;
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

const STATUS_STYLE: Record<string, { bar: string; label: string }> = {
  scheduled: { bar: "border-amber-500/40 bg-amber-500/10 text-amber-200", label: "Scheduled" },
  published: { bar: "border-emerald-500/40 bg-emerald-500/10 text-emerald-200", label: "Published" },
  pending_approval: { bar: "border-indigo-500/40 bg-indigo-500/10 text-indigo-200", label: "Pending" },
  failed: { bar: "border-rose-500/40 bg-rose-500/10 text-rose-200", label: "Failed" },
  publishing: { bar: "border-sky-500/40 bg-sky-500/10 text-sky-200", label: "Publishing" },
};

const PLATFORM_SHORT: Record<string, string> = { instagram: "IG", facebook: "FB", youtube: "YT" };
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
  const projectById = useMemo(() => new Map(projects.map((p) => [p.id, p])), [projects]);

  const groups = useMemo(() => {
    const filtered = posts.filter((p) => {
      const pid = accountProject.get(p.accountId) || null;
      if (activeProject === "none" && pid) return false;
      if (activeProject !== "all" && activeProject !== "none" && pid !== activeProject) return false;
      if (platformFilter !== "all" && p.platform !== platformFilter) return false;
      if (statusFilter !== "all" && p.status !== statusFilter) return false;
      return true;
    });
    const map = new Map<string, Group>();
    for (const p of filtered) {
      const d = postDate(p);
      if (!d) continue;
      const media = (p.mediaUrls?.[0] || "").trim();
      const key = media ? `m::${media}::${d.toISOString()}` : `s::${p.id}`;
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
    const s = { scheduled: 0, published: 0, pending_approval: 0, failed: 0 } as Record<string, number>;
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
      ? `${range.start.toLocaleDateString([], { month: "short", day: "numeric" })} – ${addDays(range.end, -1).toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" })}`
      : cursor.toLocaleDateString([], { month: "long", year: "numeric" });

  const handleDrop = async (target: Date) => {
    const key = dragKey;
    setDragKey(null);
    setOverDay(null);
    if (!key) return;
    const g = groups.find((x) => x.key === key);
    if (!g) return;
    if (dayKey(g.date) === dayKey(target)) return;
    const movable = g.items.filter((p) => p.status === "scheduled" || p.status === "pending_approval");
    if (movable.length === 0) return;
    const next = new Date(target);
    next.setHours(g.date.getHours(), g.date.getMinutes(), 0, 0);
    if (next.getTime() < Date.now()) {
      onNotify("error", "Past date par reschedule nahi ho sakta. Future date choose karo.");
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
      onNotify("success", `Moved to ${next.toLocaleDateString([], { month: "short", day: "numeric" })} at ${fmtTime(next)}`);
      await load();
      await onChanged();
    } catch (err) {
      onNotify("error", err instanceof Error ? err.message : "Reschedule failed");
    }
  };

  const renderCard = (g: Group, withThumb: boolean) => {
    const first = g.items[0];
    const st = STATUS_STYLE[first.status] || STATUS_STYLE.scheduled;
    const draggable = first.status === "scheduled" || first.status === "pending_approval";
    const pid = accountProject.get(first.accountId) || null;
    const proj = pid ? projectById.get(pid) : null;
    const label = (first.target?.title ? String(first.target.title) : first.text || "(no caption)").slice(0, 60);
    const thumb = first.mediaUrls?.[0];
    const isVideo = thumb ? /\.(mp4|mov|webm|m4v)(\?|$)/i.test(thumb) : false;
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
        onClick={() => onOpenPost(g.items, first.id)}
        title={`${label}\n${g.items.map((i) => `${PLATFORM_SHORT[i.platform]} @${i.accountUsername}`).join(", ")}`}
        className={`cursor-pointer rounded-md border px-1.5 py-1 text-[11px] leading-tight transition hover:brightness-125 ${st.bar} ${draggable ? "active:cursor-grabbing" : ""}`}
      >
        {withThumb && thumb && !isVideo && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={thumb} alt="" className="mb-1 h-16 w-full rounded object-cover" />
        )}
        <div className="flex items-center gap-1">
          {proj && <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: proj.color }} />}
          <span className="shrink-0 font-semibold">{fmtTime(g.date)}</span>
          <span className="truncate">{label}</span>
        </div>
        <div className="mt-0.5 flex gap-1 text-[9px] font-bold opacity-80">
          {g.items.map((i) => (
            <span key={i.id}>{PLATFORM_SHORT[i.platform]}</span>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-white">Content Calendar</h2>
          <p className="text-sm text-zinc-400">
            Drag &amp; drop scheduled posts to reschedule. Time of day stays the same.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={platformFilter}
            onChange={(e) => setPlatformFilter(e.target.value)}
            className="rounded-lg border border-zinc-800 bg-zinc-900 px-2 py-1.5 text-xs text-zinc-200"
          >
            <option value="all">All platforms</option>
            <option value="instagram">Instagram</option>
            <option value="facebook">Facebook</option>
            <option value="youtube">YouTube</option>
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-zinc-800 bg-zinc-900 px-2 py-1.5 text-xs text-zinc-200"
          >
            <option value="all">All statuses</option>
            <option value="scheduled">Scheduled</option>
            <option value="published">Published</option>
            <option value="pending_approval">Pending approval</option>
            <option value="failed">Failed</option>
          </select>
          <div className="flex overflow-hidden rounded-lg border border-zinc-800">
            {(["month", "week"] as const).map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setView(v)}
                className={`px-3 py-1.5 text-xs font-medium capitalize ${view === v ? "bg-indigo-500/20 text-indigo-200" : "bg-zinc-900 text-zinc-400 hover:text-white"}`}
              >
                {v}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => move(-1)} className="rounded-lg border border-zinc-800 p-1.5 text-zinc-300 hover:bg-zinc-800">
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button type="button" onClick={() => move(1)} className="rounded-lg border border-zinc-800 p-1.5 text-zinc-300 hover:bg-zinc-800">
            <ChevronRight className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setCursor(startOfDay(new Date()))}
            className="rounded-lg border border-zinc-800 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:bg-zinc-800"
          >
            Today
          </button>
          <span className="ml-2 text-lg font-semibold text-white">{title}</span>
          {loading && <span className="text-xs text-zinc-500">Loading…</span>}
        </div>
        <div className="flex flex-wrap gap-3 text-xs">
          <span className="text-amber-300">● {summary.scheduled} scheduled</span>
          <span className="text-emerald-300">● {summary.published} published</span>
          <span className="text-indigo-300">● {summary.pending_approval} pending</span>
          <span className="text-rose-300">● {summary.failed} failed</span>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/40">
        <div className="grid grid-cols-7 border-b border-zinc-800 bg-zinc-900/80">
          {DAY_NAMES.map((d) => (
            <div key={d} className="px-2 py-2 text-center text-[11px] font-semibold uppercase tracking-wide text-zinc-400">
              {d}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7">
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
                className={`group relative border-b border-r border-zinc-800/70 p-1.5 ${view === "week" ? "min-h-[320px]" : "min-h-[112px]"} ${inMonth ? "" : "bg-zinc-950/50 opacity-60"} ${overDay === k ? "bg-indigo-500/10 ring-1 ring-inset ring-indigo-500/50" : ""}`}
              >
                <div className="mb-1 flex items-center justify-between">
                  <span
                    className={`inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[11px] font-semibold ${isToday ? "bg-indigo-600 text-white" : "text-zinc-400"}`}
                  >
                    {d.getDate()}
                  </span>
                  {!isPast && (
                    <button
                      type="button"
                      onClick={() => onCreateOnDate(d)}
                      className="rounded p-0.5 text-zinc-500 opacity-0 transition hover:bg-zinc-800 hover:text-white group-hover:opacity-100"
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
                      className="w-full text-left text-[10px] font-medium text-indigo-300 hover:underline"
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
  );
}
