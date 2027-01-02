"use client";

import { useState } from "react";
import { ChevronRight } from "lucide-react";
import { compact } from "@/components/growthData";
import { PLATFORM_COLOR, type PlatformViewGroup } from "@/components/PlatformViews";

/**
 * One total per platform with its progress; platforms are never added to each other.
 * YouTube allows adding up channels of one owner only, so its total waits for the user's word.
 */
export function PlatformTotals({
  groups,
  youtubeHistory,
  onConfirmYouTube,
  onOpenGrowth,
}: {
  groups: PlatformViewGroup[];
  youtubeHistory: boolean;
  /** Called with true when daily YouTube counts should be saved as well. */
  onConfirmYouTube: (saveHistory: boolean) => Promise<void>;
  onOpenGrowth: () => void;
}) {
  const [asking, setAsking] = useState(false);
  const [saveHistory, setSaveHistory] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const shown = groups.filter((g) => g.accounts > 0);
  if (shown.length === 0) return null;
  const youtube = shown.find((g) => g.platform === "youtube");
  const unconfirmed = youtube?.total === undefined;

  const confirm = async () => {
    setSaving(true);
    setError("");
    try {
      await onConfirmYouTube(saveHistory);
      setAsking(false);
    } catch {
      setError("Could not save. Please try again.");
    }
    setSaving(false);
  };

  return (
    <section aria-label="Views per platform" className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900">
      <div
        className="grid divide-x divide-zinc-800"
        style={{ gridTemplateColumns: `repeat(${shown.length}, minmax(0, 1fr))` }}
      >
        {shown.map((g) => (
          <div key={g.platform} title={g.meaning} className="min-w-0 px-2 py-2 sm:px-4 sm:py-3">
            <span className="flex items-center gap-1 text-3xs font-medium tracking-tight text-zinc-500 sm:text-2xs sm:tracking-normal">
              <span className={`h-1.5 w-1.5 shrink-0 rounded-full sm:h-2 sm:w-2 ${PLATFORM_COLOR[g.platform]}`} />
              <span className="truncate">{g.name} views</span>
            </span>
            {g.total === undefined ? (
              <button
                type="button"
                aria-expanded={asking}
                onClick={() => setAsking(!asking)}
                className="mt-1 inline-flex items-center rounded-lg border border-zinc-700 py-1 pl-2 pr-1 text-2xs font-semibold text-zinc-200 hover:bg-zinc-850"
              >
                Show total <ChevronRight className={`h-3 w-3 transition-transform ${asking ? "rotate-90" : ""}`} />
              </button>
            ) : (
              <>
                <span className="block truncate text-base font-bold tabular-nums text-zinc-100 sm:text-xl">
                  {g.total == null ? "–" : compact(g.total)}
                </span>
                {g.progress ? (
                  <span className="flex flex-wrap gap-x-1 text-3xs tabular-nums text-zinc-500 sm:text-2xs">
                    <span className={g.progress.up ? "font-semibold text-emerald-300" : "font-semibold text-zinc-400"}>
                      {g.progress.value}
                    </span>
                    {g.progress.when}
                  </span>
                ) : g.platform === "youtube" && !youtubeHistory ? (
                  <button
                    type="button"
                    onClick={onOpenGrowth}
                    className="text-left text-3xs font-semibold text-indigo-300 hover:text-indigo-200 sm:text-2xs"
                  >
                    Track progress
                  </button>
                ) : (
                  g.total != null && (
                    <span className="block text-3xs text-zinc-500 sm:text-2xs">Progress from tomorrow</span>
                  )
                )}
              </>
            )}
          </div>
        ))}
      </div>

      {youtube && unconfirmed && asking && (
        <div className="space-y-2 border-t border-zinc-800 p-3 text-xs text-zinc-300 sm:px-4">
          <p>
            <strong className="text-zinc-100">Do all {youtube.accounts} YouTube channels belong to you?</strong>{" "}
            YouTube allows adding up channels of one owner only. If some belong to a client, leave this off.
          </p>
          {!youtubeHistory && (
            <label className="flex items-start gap-2">
              <input
                type="checkbox"
                checked={saveHistory}
                onChange={(e) => setSaveHistory(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-indigo-600"
              />
              <span>
                Also save my YouTube counts once a day, to show progress. You can delete them any time in Analytics.
              </span>
            </label>
          )}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={saving}
              onClick={confirm}
              className="rounded-lg bg-indigo-600 px-3.5 py-2 font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              Yes, all are mine
            </button>
            <button
              type="button"
              onClick={() => setAsking(false)}
              className="rounded-lg border border-zinc-700 px-3.5 py-2 font-semibold text-zinc-200 hover:bg-zinc-850"
            >
              No
            </button>
            {error && <span className="text-red-300">{error}</span>}
          </div>
        </div>
      )}
      {youtube?.addedUp && (
        <p className="border-t border-zinc-800 px-2 py-1.5 text-3xs text-zinc-500 sm:px-4">
          The YouTube total is added up by FlowCrisp from your channels. It is not a number from YouTube.
        </p>
      )}
    </section>
  );
}
