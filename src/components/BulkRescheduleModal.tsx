"use client";

import React, { useMemo, useState } from "react";
import { CalendarClock, Check, RefreshCw, Sparkles, X } from "lucide-react";

export interface BulkReschedulePost {
  id: string;
  accountId: string;
  accountFullname: string;
  platform: "instagram" | "facebook" | "youtube";
  status: "pending_approval" | "scheduled" | "publishing" | "published" | "failed";
  text: string;
  mediaUrls: string[];
  target?: { title?: string; [key: string]: unknown };
  scheduledTime: string | null;
}

export interface BulkRescheduleAccount {
  id: string;
  platform: "instagram" | "facebook" | "youtube";
  username: string;
  fullname: string;
}

type GapPreset = "2-3" | "2" | "3" | "1" | "custom";
type TimeMode = "preferred" | "keep";

const STAGGER_OFFSETS_MIN = [0, 14, -4, 21, 5, -9, 18, -1, 13, -5, 24, 3, 16, -6, 20, 6, 11];

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function defaultStartDateLocal(daysAhead = 2): string {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

function formatLocalSlot(iso: string | null): string {
  if (!iso) return "Unscheduled";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "Invalid";
  return d.toLocaleString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function postLabel(p: BulkReschedulePost): string {
  const t = p.target?.title ? String(p.target.title).trim() : "";
  if (t) return t;
  const firstLine = (p.text || "").split("\n").find((l) => l.trim()) || "Untitled post";
  return firstLine.trim();
}

function platformBadgeStyle(platform: string): string {
  if (platform === "youtube") return "bg-red-500/15 text-red-300 border-red-500/30";
  if (platform === "instagram") return "bg-pink-500/15 text-pink-300 border-pink-500/30";
  return "bg-blue-500/15 text-blue-300 border-blue-500/30";
}

interface PlannedUpdate {
  post: BulkReschedulePost;
  newIso: string;
  gapDaysFromPrev: number | null;
}

export default function BulkRescheduleModal({
  posts,
  accounts,
  onClose,
  onSaved,
}: {
  posts: BulkReschedulePost[];
  accounts: BulkRescheduleAccount[];
  onClose: () => void;
  onSaved: (message: string) => Promise<void> | void;
}) {
  const [includeScheduled, setIncludeScheduled] = useState(true);
  const [includePending, setIncludePending] = useState(true);

  const eligiblePosts = useMemo(() => {
    return posts.filter((p) => {
      if (p.status === "scheduled") return includeScheduled;
      if (p.status === "pending_approval") return includePending;
      return false;
    });
  }, [posts, includeScheduled, includePending]);

  const accountSummary = useMemo(() => {
    const acctMap = new Map(accounts.map((a) => [a.id, a]));
    const countMap = new Map<string, { accountId: string; name: string; username: string; platform: string; count: number }>();
    for (const p of eligiblePosts) {
      const existing = countMap.get(p.accountId);
      if (existing) {
        existing.count += 1;
      } else {
        const a = acctMap.get(p.accountId);
        countMap.set(p.accountId, {
          accountId: p.accountId,
          name: a?.fullname || p.accountFullname || "Account",
          username: a?.username || "",
          platform: a?.platform || p.platform,
          count: 1,
        });
      }
    }
    return Array.from(countMap.values()).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  }, [eligiblePosts, accounts]);

  const [excludedAccountIds, setExcludedAccountIds] = useState<Set<string>>(() => new Set());
  const [gapPreset, setGapPreset] = useState<GapPreset>("2-3");
  const [customMinDays, setCustomMinDays] = useState(2);
  const [customMaxDays, setCustomMaxDays] = useState(3);
  const [startDate, setStartDate] = useState<string>(() => defaultStartDateLocal(2));
  const [timeMode, setTimeMode] = useState<TimeMode>("preferred");
  const [preferredTime, setPreferredTime] = useState("20:23");
  const [staggerMinutes, setStaggerMinutes] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const toggleAccount = (accountId: string) => {
    setExcludedAccountIds((prev) => {
      const next = new Set(prev);
      if (next.has(accountId)) next.delete(accountId);
      else next.add(accountId);
      return next;
    });
  };

  const selectAllAccounts = () => setExcludedAccountIds(new Set());
  const clearAllAccounts = () =>
    setExcludedAccountIds(new Set(accountSummary.map((a) => a.accountId)));

  const { minGap, maxGap } = useMemo(() => {
    if (gapPreset === "2-3") return { minGap: 2, maxGap: 3 };
    if (gapPreset === "2") return { minGap: 2, maxGap: 2 };
    if (gapPreset === "3") return { minGap: 3, maxGap: 3 };
    if (gapPreset === "1") return { minGap: 1, maxGap: 1 };
    const lo = Math.max(1, Math.min(30, Number(customMinDays) || 1));
    const hi = Math.max(lo, Math.min(30, Number(customMaxDays) || lo));
    return { minGap: lo, maxGap: hi };
  }, [gapPreset, customMinDays, customMaxDays]);

  const plannedByAccount = useMemo(() => {
    const [sy, sm, sd] = startDate.split("-").map(Number);
    const [ph, pm] = preferredTime.split(":").map(Number);
    const validStart = Number.isFinite(sy) && Number.isFinite(sm) && Number.isFinite(sd);
    const baseHour = Number.isFinite(ph) ? ph : 20;
    const baseMin = Number.isFinite(pm) ? pm : 23;

    const result: Array<{
      accountId: string;
      name: string;
      username: string;
      platform: string;
      items: PlannedUpdate[];
    }> = [];

    if (!validStart) return result;

    for (const acc of accountSummary) {
      if (excludedAccountIds.has(acc.accountId)) continue;
      const accPosts = eligiblePosts
        .filter((p) => p.accountId === acc.accountId)
        .sort((a, b) => {
          const ta = a.scheduledTime ? new Date(a.scheduledTime).getTime() : Number.MAX_SAFE_INTEGER;
          const tb = b.scheduledTime ? new Date(b.scheduledTime).getTime() : Number.MAX_SAFE_INTEGER;
          return ta - tb;
        });

      if (accPosts.length === 0) continue;

      let dayOffset = 0;
      const items: PlannedUpdate[] = [];
      const minFutureMs = Date.now() + 5 * 60 * 1000;

      accPosts.forEach((post, idx) => {
        let gapUsed: number | null = null;
        if (idx > 0) {
          gapUsed = minGap === maxGap ? minGap : (idx - 1) % 2 === 0 ? minGap : maxGap;
          dayOffset += gapUsed;
        }

        let targetHour = baseHour;
        let targetMin = baseMin;

        if (timeMode === "keep" && post.scheduledTime) {
          const oldDt = new Date(post.scheduledTime);
          if (!Number.isNaN(oldDt.getTime())) {
            targetHour = oldDt.getHours();
            targetMin = oldDt.getMinutes();
          }
        } else if (staggerMinutes) {
          const delta = STAGGER_OFFSETS_MIN[idx % STAGGER_OFFSETS_MIN.length];
          const totalMins = Math.max(0, Math.min(23 * 60 + 58, baseHour * 60 + baseMin + delta));
          targetHour = Math.floor(totalMins / 60);
          targetMin = totalMins % 60;
          if (targetMin === 0 || targetMin === 30) targetMin += 3;
        }

        const slot = new Date(sy, sm - 1, sd + dayOffset, targetHour, targetMin, 0, 0);
        if (slot.getTime() < minFutureMs) {
          slot.setDate(slot.getDate() + 1);
        }

        items.push({
          post,
          newIso: slot.toISOString(),
          gapDaysFromPrev: gapUsed,
        });
      });

      result.push({
        accountId: acc.accountId,
        name: acc.name,
        username: acc.username,
        platform: acc.platform,
        items,
      });
    }

    return result;
  }, [
    accountSummary,
    excludedAccountIds,
    eligiblePosts,
    startDate,
    preferredTime,
    timeMode,
    staggerMinutes,
    minGap,
    maxGap,
  ]);

  const flatUpdates = useMemo(
    () =>
      plannedByAccount.flatMap((g) =>
        g.items.map((item) => ({
          id: item.post.id,
          scheduledTime: item.newIso,
        }))
      ),
    [plannedByAccount]
  );

  const handleApply = async () => {
    if (flatUpdates.length === 0) return;
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/dashboard/posts", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "bulk_reschedule",
          updates: flatUpdates,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to reschedule posts.");
        setSaving(false);
        return;
      }
      await onSaved(
        `Rescheduled ${data.updatedCount ?? flatUpdates.length} post(s) across ${plannedByAccount.length} account(s)!`
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Network error");
      setSaving(false);
    }
  };

  const tzLabel = useMemo(() => {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone;
    } catch {
      return "Local Time";
    }
  }, []);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget && !saving) onClose();
      }}
    >
      <div className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-zinc-800 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-400">
              <CalendarClock className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-zinc-100">Space Queue (Bulk Reschedule)</h3>
              <p className="text-xs text-zinc-400">
                Spread scheduled posts evenly per channel ({tzLabel}) — preview before applying
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={saving}
            className="rounded-lg p-2 text-zinc-400 hover:bg-zinc-850 hover:text-zinc-100"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
          {/* Controls Grid */}
          <div className="grid gap-4 md:grid-cols-2">
            {/* Accounts selection */}
            <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold uppercase tracking-wide text-zinc-300">
                  Channels / Accounts ({accountSummary.length - excludedAccountIds.size}/{accountSummary.length})
                </label>
                <div className="flex gap-2 text-xs">
                  <button
                    type="button"
                    onClick={selectAllAccounts}
                    className="text-indigo-400 hover:text-indigo-300"
                  >
                    Select all
                  </button>
                  <span className="text-zinc-700">·</span>
                  <button
                    type="button"
                    onClick={clearAllAccounts}
                    className="text-zinc-400 hover:text-zinc-200"
                  >
                    Clear
                  </button>
                </div>
              </div>
              <p className="text-2xs text-zinc-400">
                Uncheck any channel you want to skip — its schedule will stay untouched.
              </p>
              <div className="max-h-44 space-y-1.5 overflow-y-auto pr-1">
                {accountSummary.length === 0 ? (
                  <p className="text-xs text-zinc-500">No scheduled or pending posts found.</p>
                ) : (
                  accountSummary.map((acc) => {
                    const checked = !excludedAccountIds.has(acc.accountId);
                    return (
                      <label
                        key={acc.accountId}
                        className={`flex cursor-pointer items-center justify-between rounded-lg border px-3 py-2 text-xs transition ${
                          checked
                            ? "border-indigo-500/40 bg-indigo-500/10 text-zinc-100"
                            : "border-zinc-800 bg-zinc-950/50 text-zinc-500"
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleAccount(acc.accountId)}
                            className="h-3.5 w-3.5 accent-indigo-500"
                          />
                          <span
                            className={`rounded border px-1.5 py-0.5 text-3xs font-semibold uppercase ${platformBadgeStyle(
                              acc.platform
                            )}`}
                          >
                            {acc.platform === "youtube" ? "YT" : acc.platform === "instagram" ? "IG" : "FB"}
                          </span>
                          <span className="truncate font-medium">
                            {acc.name}
                            {acc.username ? ` (${acc.username})` : ""}
                          </span>
                        </div>
                        <span className="ml-2 shrink-0 rounded-full bg-zinc-850 px-2 py-0.5 text-2xs text-zinc-300">
                          {acc.count}
                        </span>
                      </label>
                    );
                  })
                )}
              </div>
              <div className="flex flex-wrap gap-4 border-t border-zinc-800 pt-2.5 text-xs text-zinc-300">
                <label className="flex cursor-pointer items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={includeScheduled}
                    onChange={(e) => setIncludeScheduled(e.target.checked)}
                    className="h-3.5 w-3.5 accent-indigo-500"
                  />
                  Scheduled
                </label>
                <label className="flex cursor-pointer items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={includePending}
                    onChange={(e) => setIncludePending(e.target.checked)}
                    className="h-3.5 w-3.5 accent-indigo-500"
                  />
                  Pending Approval
                </label>
              </div>
            </div>

            {/* Spacing & Time settings */}
            <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4 space-y-3.5">
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-zinc-300">
                  Gap Between Posts (Per Channel)
                </label>
                <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                  {(
                    [
                      ["2-3", "2–3 days"],
                      ["2", "Every 2 days"],
                      ["3", "Every 3 days"],
                      ["1", "Daily (1 day)"],
                      ["custom", "Custom"],
                    ] as Array<[GapPreset, string]>
                  ).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setGapPreset(val)}
                      className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                        gapPreset === val
                          ? "border-indigo-500 bg-indigo-600 text-white"
                          : "border-zinc-800 bg-zinc-950 text-zinc-400 hover:border-zinc-700 hover:text-zinc-200"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                {gapPreset === "custom" && (
                  <div className="mt-2 flex items-center gap-2 text-xs text-zinc-300">
                    <span>Min</span>
                    <input
                      type="number"
                      min={1}
                      max={30}
                      value={customMinDays}
                      onChange={(e) => setCustomMinDays(Number(e.target.value))}
                      className="w-16 rounded-lg border border-zinc-700 bg-zinc-950 px-2 py-1 text-zinc-100"
                    />
                    <span>Max</span>
                    <input
                      type="number"
                      min={1}
                      max={30}
                      value={customMaxDays}
                      onChange={(e) => setCustomMaxDays(Number(e.target.value))}
                      className="w-16 rounded-lg border border-zinc-700 bg-zinc-950 px-2 py-1 text-zinc-100"
                    />
                    <span className="text-zinc-400">days</span>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-zinc-300">
                    First Post Date
                  </label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-100"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-zinc-300">
                    Time of Day
                  </label>
                  <select
                    value={timeMode}
                    onChange={(e) => setTimeMode(e.target.value as TimeMode)}
                    className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 text-xs text-zinc-100"
                  >
                    <option value="preferred">Preferred time</option>
                    <option value="keep">Keep existing time</option>
                  </select>
                </div>
              </div>

              {timeMode === "preferred" && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-zinc-800 bg-zinc-950/70 px-3 py-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-zinc-400">Slot:</span>
                    <input
                      type="time"
                      value={preferredTime}
                      onChange={(e) => setPreferredTime(e.target.value)}
                      className="rounded border border-zinc-700 bg-zinc-900 px-2 py-1 text-xs text-zinc-100"
                    />
                  </div>
                  <label className="flex cursor-pointer items-center gap-1.5 text-xs text-zinc-300">
                    <input
                      type="checkbox"
                      checked={staggerMinutes}
                      onChange={(e) => setStaggerMinutes(e.target.checked)}
                      className="h-3.5 w-3.5 accent-indigo-500"
                    />
                    Natural minute offset
                  </label>
                </div>
              )}
            </div>
          </div>

          {/* Preview */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="flex items-center gap-1.5 text-sm font-semibold text-zinc-100">
                <Sparkles className="h-4 w-4 text-indigo-400" />
                Live Schedule Preview ({flatUpdates.length} post{flatUpdates.length === 1 ? "" : "s"})
              </h4>
              {excludedAccountIds.size > 0 && (
                <span className="text-xs text-zinc-400">
                  {excludedAccountIds.size} excluded account{excludedAccountIds.size === 1 ? "" : "s"} untouched
                </span>
              )}
            </div>

            {plannedByAccount.length === 0 ? (
              <div className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-6 text-center text-xs text-zinc-500">
                Select at least one account with scheduled posts to preview the new timetable.
              </div>
            ) : (
              <div className="space-y-3">
                {plannedByAccount.map((group) => (
                  <div
                    key={group.accountId}
                    className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/40"
                  >
                    <div className="flex items-center justify-between border-b border-zinc-800 bg-zinc-900/80 px-4 py-2">
                      <div className="flex items-center gap-2">
                        <span
                          className={`rounded border px-1.5 py-0.5 text-3xs font-semibold uppercase ${platformBadgeStyle(
                            group.platform
                          )}`}
                        >
                          {group.platform}
                        </span>
                        <span className="text-xs font-semibold text-zinc-100">
                          {group.name}
                          {group.username ? ` (${group.username})` : ""}
                        </span>
                      </div>
                      <span className="text-2xs text-zinc-400">
                        {group.items.length} post{group.items.length === 1 ? "" : "s"}
                      </span>
                    </div>
                    <div className="divide-y divide-zinc-800/70">
                      {group.items.map((item, idx) => (
                        <div
                          key={item.post.id}
                          className="flex flex-col gap-1 px-4 py-2 text-xs sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="w-5 shrink-0 font-mono text-2xs text-zinc-500">
                              {idx + 1}.
                            </span>
                            <span className="truncate text-zinc-200">{postLabel(item.post)}</span>
                          </div>
                          <div className="flex shrink-0 items-center gap-2 text-2xs">
                            <span className="text-zinc-500 line-through">
                              {formatLocalSlot(item.post.scheduledTime)}
                            </span>
                            <span className="text-zinc-600">&rarr;</span>
                            <span className="font-semibold text-emerald-300">
                              {formatLocalSlot(item.newIso)}
                            </span>
                            {item.gapDaysFromPrev !== null && (
                              <span className="rounded bg-zinc-850 px-1.5 py-0.5 text-3xs text-zinc-400">
                                +{item.gapDaysFromPrev}d
                              </span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {error && (
            <div className="rounded-lg border border-red-500/40 bg-red-500/10 px-4 py-2.5 text-xs text-red-300">
              {error}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-800 bg-zinc-950 px-6 py-4">
          <p className="text-xs text-zinc-400">
            Only updates <span className="text-zinc-200">scheduled</span> /{" "}
            <span className="text-zinc-200">pending approval</span> posts. Published posts are never touched.
          </p>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded-lg border border-zinc-700 bg-zinc-900 px-4 py-2 text-xs font-medium text-zinc-300 hover:bg-zinc-850"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleApply}
              disabled={saving || flatUpdates.length === 0}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              {saving ? (
                <>
                  <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                  Applying...
                </>
              ) : (
                <>
                  <Check className="h-3.5 w-3.5" />
                  Apply to {flatUpdates.length} Post{flatUpdates.length === 1 ? "" : "s"}
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
