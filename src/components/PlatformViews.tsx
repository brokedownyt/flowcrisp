"use client";

import { useEffect, useState } from "react";
import { ChevronDown } from "lucide-react";
import { compact, type Progress } from "@/components/growthData";

export interface PlatformViewRow {
  id: string;
  name: string;
  /** Small text before the number, such as "22 subs". */
  note: string;
  progress?: Progress | null;
  views: number | null;
  error?: string;
}

export interface PlatformViewGroup {
  platform: "facebook" | "instagram" | "youtube";
  name: string;
  /** "7 pages" */
  size: string;
  /** Connected accounts, also those whose numbers are not loaded yet. */
  accounts: number;
  /** What the views count, in one sentence. */
  meaning: string;
  rows: PlatformViewRow[];
  /** Undefined while the user has not confirmed that all YouTube channels are their own. */
  total?: number | null;
  progress?: Progress | null;
  /** The total was added up from several YouTube channels; taking the confirmation back hides it. */
  addedUp?: { onHide: () => void };
}

export const PLATFORM_COLOR = { facebook: "bg-blue-500", instagram: "bg-pink-500", youtube: "bg-red-500" };
const FIRST_ROWS = 5;
const STORE = "fc_platform_views_closed";

/**
 * Views of every account, grouped by platform. Tapping a platform folds its list
 * into one summary line; tapping again opens it. The choice is remembered.
 */
export function PlatformViews({ groups }: { groups: PlatformViewGroup[] }) {
  const [closed, setClosed] = useState<string[]>([]);
  const [full, setFull] = useState<string[]>([]);

  useEffect(() => {
    const saved = window.localStorage.getItem(STORE);
    // Read after the first paint, so that server and browser draw the same page
    if (saved) queueMicrotask(() => setClosed(saved.split(",")));
  }, []);

  const flip = (list: string[], p: string) => (list.includes(p) ? list.filter((x) => x !== p) : [...list, p]);
  const toggle = (p: string) => {
    const next = flip(closed, p);
    setClosed(next);
    window.localStorage.setItem(STORE, next.join(","));
  };

  return (
    <div className="divide-y divide-zinc-800">
      {groups.map((g) => {
        const open = !closed.includes(g.platform);
        const rows = [...g.rows].sort((a, b) => (b.views ?? -1) - (a.views ?? -1));
        const shown = full.includes(g.platform) ? rows : rows.slice(0, FIRST_ROWS);
        const top = rows.find((r) => !r.error && r.views != null);
        return (
          <section key={g.platform} aria-label={g.name} className="py-2.5 first:pt-0 last:pb-0">
            <button
              type="button"
              aria-expanded={open}
              onClick={() => toggle(g.platform)}
              className="flex w-full items-center gap-2 text-left text-xs"
            >
              <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${PLATFORM_COLOR[g.platform]}`} />
              <span className="text-sm font-bold text-zinc-100">{g.name}</span>
              <span className="min-w-0 flex-1 truncate text-2xs text-zinc-500">{g.size}</span>
              {g.total != null && (
                <span className="shrink-0 font-bold tabular-nums text-zinc-100">{compact(g.total)}</span>
              )}
              <ChevronDown
                className={`h-4 w-4 shrink-0 text-zinc-500 transition-transform ${open ? "rotate-180" : ""}`}
              />
            </button>

            {open ? (
              rows.length === 0 ? (
                <p className="pt-1.5 text-2xs text-zinc-500">Nothing loaded yet.</p>
              ) : (
                <>
                  <ul className="mt-1 divide-y divide-zinc-800/70">
                    {shown.map((r) => (
                      <li key={r.id} className="flex items-center gap-2 py-1.5 text-xs">
                        <span className="min-w-0 flex-1 truncate font-medium text-zinc-200">{r.name}</span>
                        {r.error ? (
                          <span title={r.error} className="shrink-0 text-2xs text-amber-300">
                            Could not load
                          </span>
                        ) : (
                          <>
                            <span
                              title={r.progress ? `${r.progress.value} ${r.progress.when}` : undefined}
                              className={`shrink-0 text-3xs tabular-nums ${r.progress?.up ? "font-semibold text-emerald-300" : "text-zinc-500"}`}
                            >
                              {r.progress?.up ? r.progress.value : r.note}
                            </span>
                            <span className="w-14 shrink-0 text-right font-bold tabular-nums text-zinc-100">
                              {r.views == null ? "–" : compact(r.views)}
                            </span>
                          </>
                        )}
                      </li>
                    ))}
                  </ul>
                  <div className="flex flex-wrap gap-x-4 text-2xs font-semibold text-indigo-300">
                    {rows.length > FIRST_ROWS && (
                      <button
                        type="button"
                        onClick={() => setFull(flip(full, g.platform))}
                        className="pt-1 hover:text-indigo-200"
                      >
                        {full.includes(g.platform) ? "Show fewer" : `Show all ${rows.length}`}
                      </button>
                    )}
                    {g.addedUp && (
                      <button type="button" onClick={g.addedUp.onHide} className="pt-1 hover:text-indigo-200">
                        Hide the total
                      </button>
                    )}
                  </div>
                </>
              )
            ) : (
              top && (
                <p className="mt-1 flex justify-between gap-2 text-3xs tabular-nums text-zinc-500">
                  <span className="truncate">Most viewed: {top.name}</span>
                  <span>{compact(top.views!)}</span>
                </p>
              )
            )}
          </section>
        );
      })}
    </div>
  );
}
