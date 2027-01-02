"use client";

import { useState } from "react";
import { AlertTriangle, BellOff, CheckCircle2, Clock, PauseCircle, PlayCircle } from "lucide-react";
import type { BoardAction } from "@/components/ContentBoardPanel";
import {
  POSTING_GOALS,
  needsAttention,
  type ChannelHealth,
  type HealthStatus,
} from "@/lib/board.shared";
import { isSameProjectName } from "@/lib/projects.shared";

const STATUS: Record<HealthStatus, { label: string; cls: string; icon: typeof Clock }> = {
  forgotten: { label: "No work, no video", cls: "bg-red-500/15 text-red-300", icon: AlertTriangle },
  ready: { label: "Ready, not posted", cls: "bg-sky-500/15 text-sky-300", icon: Clock },
  late: { label: "Work on, video late", cls: "bg-amber-500/15 text-amber-300", icon: Clock },
  ok: { label: "On track", cls: "bg-emerald-500/15 text-emerald-300", icon: CheckCircle2 },
  snoozed: { label: "Reminder set", cls: "bg-zinc-850 text-zinc-400", icon: BellOff },
  paused: { label: "Paused", cls: "bg-zinc-850 text-zinc-400", icon: PauseCircle },
};

const PLATFORM: Record<string, string> = {
  youtube: "YouTube",
  instagram: "Instagram",
  facebook: "Facebook",
};

function daysAgo(iso: string | null, never: string): string {
  if (!iso) return never;
  const d = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
  return d <= 0 ? "Today" : d === 1 ? "Yesterday" : `${d} days ago`;
}

export default function ChannelAlerts({
  channels,
  busy,
  onAction,
  onOpenBoard,
  onMakeProject,
}: {
  channels: ChannelHealth[];
  busy: boolean;
  onAction: BoardAction;
  onOpenBoard: (projectId: string) => void;
  onMakeProject: (accountId: string, name: string) => void;
}) {
  const [showAll, setShowAll] = useState(false);
  if (channels.length === 0) return null;
  const attention = channels.filter(needsAttention);
  const rows = showAll ? channels : attention;
  const settings = (c: ChannelHealth, patch: Record<string, unknown>) =>
    onAction({ action: "project_settings", project: c.projectId, ...patch });

  return (
    <section className="rounded-2xl border border-zinc-800 bg-zinc-900 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-bold text-zinc-100">Channel Alert</h3>
          <p className="text-xs text-zinc-400">
            {attention.length === 0
              ? `All ${channels.length} channels are on track.`
              : `${attention.length} of ${channels.length} channels need a look.`}
          </p>
        </div>
        {channels.length > attention.length && (
          <button
            type="button"
            onClick={() => setShowAll((v) => !v)}
            className="rounded-lg border border-zinc-700 px-3 py-1.5 text-xs font-semibold text-zinc-200 hover:bg-zinc-850"
          >
            {showAll ? "Show alerts only" : "Show all channels"}
          </button>
        )}
      </div>

      {rows.length > 0 && (
        <ul className="mt-3 divide-y divide-zinc-800">
          {rows.map((c) => {
            const s = STATUS[c.status];
            return (
              <li
                key={c.id}
                className="grid gap-x-4 gap-y-2 py-3 lg:grid-cols-[minmax(0,1fr)_230px_350px] lg:items-center"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: c.color }}
                    />
                    {c.projectId ? (
                      <button
                        type="button"
                        onClick={() => onOpenBoard(c.projectId!)}
                        className="truncate text-sm font-bold text-zinc-100 underline-offset-2 hover:underline"
                      >
                        {c.name}
                      </button>
                    ) : (
                      <span className="truncate text-sm font-bold text-zinc-100">{c.name}</span>
                    )}
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-3xs font-semibold ${s.cls}`}
                    >
                      <s.icon className="h-3 w-3" /> {s.label}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-zinc-400">{c.reason}</p>
                  <p className="text-2xs text-zinc-500">
                    {c.platforms.map((p) => PLATFORM[p] || p).join(", ") || "No account connected"}
                  </p>
                </div>

                <dl className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <dt className="text-2xs text-zinc-500">Last video</dt>
                    <dd className="font-semibold text-zinc-100">{daysAgo(c.lastVideoAt, "Never")}</dd>
                  </div>
                  <div>
                    <dt className="text-2xs text-zinc-500">Last work</dt>
                    <dd className="font-semibold text-zinc-100">
                      {daysAgo(c.lastWorkAt, "Not recorded")}
                    </dd>
                  </div>
                </dl>

                {c.projectId ? (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <select
                      value={c.postingGoal}
                      disabled={busy}
                      onChange={(e) => settings(c, { postingGoal: e.target.value })}
                      aria-label={`Posting goal of ${c.name}`}
                      className="rounded-lg border border-zinc-700 bg-zinc-900 px-2 py-1.5 text-xs text-zinc-200"
                    >
                      <option value="">Set posting goal</option>
                      {POSTING_GOALS.map((g) => (
                        <option key={g.id} value={g.id}>
                          {g.label}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => settings(c, { paused: !c.paused })}
                      className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 px-2.5 py-1.5 text-xs font-semibold text-zinc-200 hover:bg-zinc-850 disabled:opacity-50"
                    >
                      {c.paused ? <PlayCircle className="h-3.5 w-3.5" /> : <PauseCircle className="h-3.5 w-3.5" />}
                      {c.paused ? "Resume" : "Pause"}
                    </button>
                    {needsAttention(c) && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => settings(c, { snoozeDays: 7 })}
                        className="rounded-lg border border-zinc-700 px-2.5 py-1.5 text-xs font-semibold text-zinc-200 hover:bg-zinc-850 disabled:opacity-50"
                      >
                        Remind in 7 days
                      </button>
                    )}
                    {c.status === "snoozed" && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => settings(c, { snoozeDays: 0 })}
                        className="rounded-lg border border-zinc-700 px-2.5 py-1.5 text-xs font-semibold text-zinc-200 hover:bg-zinc-850 disabled:opacity-50"
                      >
                        Cancel reminder
                      </button>
                    )}
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => onMakeProject(c.accountId!, c.name)}
                    className="justify-self-start rounded-lg border border-indigo-500/40 bg-indigo-500/15 px-3 py-1.5 text-xs font-semibold text-indigo-200 hover:bg-indigo-500/25 disabled:opacity-50"
                  >
                    {channels.some((p) => !p.accountId && isSameProjectName(p.name, c.name))
                      ? "Add to its project"
                      : "Make a project"}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
