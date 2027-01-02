"use client";

import { platformTag } from "@/components/CompactPicker";
import { ChipRow } from "@/components/ScreenParts";
import { useEffect, useRef, useState } from "react";

interface GrowthPoint {
  day: string;
  followers: number | null;
  views: number | null;
}

interface GrowthAccount {
  id: string;
  platform: string;
  username: string;
  fullname: string;
}

type Metric = "views" | "followers";

const RANGES = [7, 30, 90] as const;
const DAY_MS = 86_400_000;
const HEIGHT = 220;
const PAD = { top: 16, right: 16, bottom: 26, left: 54 };

const PLATFORM: Record<string, string> = {
  youtube: "YouTube",
  instagram: "Instagram",
  facebook: "Facebook",
};

interface GrowthData {
  youtubeHistory: boolean;
  accounts: Record<string, GrowthPoint[]>;
}

async function requestGrowth(init?: RequestInit): Promise<GrowthData> {
  const res = await fetch("/api/dashboard/growth", init);
  if (!res.ok) throw new Error("Request failed");
  return res.json();
}

const toDay = (ms: number) => new Date(ms).toISOString().slice(0, 10);
const daysBack = (days: number) => toDay(Date.now() - days * DAY_MS);

function compact(n: number): string {
  const abs = Math.abs(n);
  const sign = n < 0 ? "-" : "";
  if (abs >= 1e6) return `${sign}${(abs / 1e6).toFixed(2).replace(/\.?0+$/, "")}M`;
  if (abs >= 1e4) return `${sign}${(abs / 1e3).toFixed(1).replace(/\.0$/, "")}K`;
  return `${sign}${abs.toLocaleString("en-US")}`;
}

const dayLabel = (day: string) =>
  new Date(`${day}T00:00:00Z`).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });

interface Reading {
  day: string;
  value: number;
}

/** Recorded counts of the window, starting with the last one known on its first day. */
function readings(points: GrowthPoint[], startDay: string, metric: Metric): Reading[] {
  const all = points.flatMap((p) => (p[metric] == null ? [] : [{ day: p.day, value: p[metric] }]));
  const before = all.filter((r) => r.day <= startDay);
  return [...before.slice(-1), ...all.filter((r) => r.day > startDay)];
}

function niceTicks(min: number, max: number): number[] {
  const span = Math.max(max - min, 1);
  const raw = span / 4;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = Math.max(1, [1, 2, 5, 10].map((m) => m * mag).find((s) => s >= raw) || raw);
  const ticks: number[] = [];
  for (let t = Math.floor(min / step) * step; t < max + step; t += step) ticks.push(Math.round(t));
  return ticks;
}

/** Enough decimals that two neighbouring ticks never read the same. */
function tickLabel(t: number, step: number, top: number): string {
  const [unit, suffix] = top >= 1e6 ? [1e6, "M"] : top >= 1e4 ? [1e3, "K"] : [1, ""];
  if (unit === 1) return t.toLocaleString("en-US");
  const digits = Math.max(0, Math.ceil(-Math.log10(step / unit) - 1e-9));
  return `${(t / unit).toFixed(digits)}${suffix}`;
}

function CountChart({ data, label }: { data: Reading[]; label: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [hover, setHover] = useState<number | null>(null);

  useEffect(() => {
    if (!box.current) return;
    const ro = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    ro.observe(box.current);
    return () => ro.disconnect();
  }, []);

  const last = data.length - 1;
  const at = Math.min(hover ?? last, last);
  const values = data.map((d) => d.value);
  const ticks = niceTicks(Math.min(...values), Math.max(...values));
  const lo = ticks[0];
  const hi = ticks[ticks.length - 1];
  const t0 = Date.parse(data[0].day);
  const t1 = Date.parse(data[last].day);
  const innerW = Math.max(width - PAD.left - PAD.right, 1);
  const innerH = HEIGHT - PAD.top - PAD.bottom;
  const x = (i: number) => PAD.left + ((Date.parse(data[i].day) - t0) / (t1 - t0 || 1)) * innerW;
  const y = (v: number) => PAD.top + (1 - (v - lo) / (hi - lo || 1)) * innerH;
  const line = data.map((d, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(d.value).toFixed(1)}`).join("");
  const labelEvery = Math.max(1, Math.ceil(data.length / Math.max(2, Math.floor(innerW / 90))));

  return (
    <div ref={box} className="relative">
      {width > 0 && (
        <svg
          width={width}
          height={HEIGHT}
          role="img"
          tabIndex={0}
          aria-label={`${label}: ${compact(data[0].value)} on ${dayLabel(data[0].day)}, ${compact(data[last].value)} on ${dayLabel(data[last].day)}`}
          className="block touch-pan-y outline-offset-2"
          onPointerMove={(e) => {
            const px = e.clientX - e.currentTarget.getBoundingClientRect().left;
            let near = 0;
            data.forEach((_, i) => {
              if (Math.abs(x(i) - px) < Math.abs(x(near) - px)) near = i;
            });
            setHover(near);
          }}
          onPointerLeave={() => setHover(null)}
          onBlur={() => setHover(null)}
          onKeyDown={(e) => {
            if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
            e.preventDefault();
            setHover(Math.min(last, Math.max(0, at + (e.key === "ArrowLeft" ? -1 : 1))));
          }}
        >
          {ticks.map((t) => (
            <g key={t}>
              <line x1={PAD.left} x2={width - PAD.right} y1={y(t)} y2={y(t)} stroke="var(--color-zinc-800)" />
              <text x={PAD.left - 8} y={y(t) + 4} textAnchor="end" fontSize={11} fill="var(--color-zinc-500)">
                {tickLabel(t, ticks[1] - ticks[0], hi)}
              </text>
            </g>
          ))}
          {data.map((d, i) =>
            i % labelEvery === 0 && (i === 0 || x(i) < width - PAD.right - 20) ? (
              <text
                key={d.day}
                x={x(i)}
                y={HEIGHT - 6}
                textAnchor={i === 0 ? "start" : "middle"}
                fontSize={11}
                fill="var(--color-zinc-500)"
              >
                {dayLabel(d.day)}
              </text>
            ) : null
          )}
          <path
            d={line}
            fill="none"
            stroke="var(--color-indigo-400)"
            strokeWidth={2}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          {hover != null && (
            <line x1={x(at)} x2={x(at)} y1={PAD.top} y2={HEIGHT - PAD.bottom} stroke="var(--color-zinc-600)" />
          )}
          <circle
            cx={x(at)}
            cy={y(data[at].value)}
            r={4.5}
            fill="var(--color-indigo-400)"
            stroke="var(--color-zinc-900)"
            strokeWidth={2}
          />
        </svg>
      )}
      {hover != null && (
        <div
          className="pointer-events-none absolute top-0 z-10 rounded-lg border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 text-2xs text-zinc-400 shadow-lg"
          style={x(at) > width / 2 ? { right: width - x(at) + 10 } : { left: x(at) + 10 }}
        >
          <p className="text-sm font-bold tabular-nums text-zinc-100">{data[at].value.toLocaleString("en-US")}</p>
          <p>{dayLabel(data[at].day)}</p>
        </div>
      )}
    </div>
  );
}

/** Counts at the start and end of the window; one reading alone is only "now". */
function ThenNow({ data }: { data: Reading[] }) {
  if (data.length === 0) return <span className="text-zinc-500">–</span>;
  const now = data[data.length - 1];
  return (
    <>
      {data.length > 1 && (
        <span className="text-zinc-500" title={dayLabel(data[0].day)}>
          {compact(data[0].value)} →{" "}
        </span>
      )}
      <span className="font-semibold text-zinc-100">{compact(now.value)}</span>
    </>
  );
}

/**
 * Daily counts of each account, shown exactly as the platforms reported them.
 * YouTube API Services Developer Policies III.E.4 allow showing dated history but not
 * calculated metrics, so nothing here adds channels up or computes a difference.
 */
export default function GrowthPanel({ accounts }: { accounts: GrowthAccount[] }) {
  const [history, setHistory] = useState<Record<string, GrowthPoint[]> | null>(null);
  const [youtubeHistory, setYoutubeHistory] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [days, setDays] = useState<(typeof RANGES)[number]>(30);
  const [metric, setMetric] = useState<Metric>("views");
  const [accountId, setAccountId] = useState<string | null>(null);

  const show = (data: GrowthData) => {
    setHistory(data.accounts);
    setYoutubeHistory(data.youtubeHistory);
    setError("");
  };

  useEffect(() => {
    requestGrowth().then(show).catch(() => setError("Could not load your history. Please reload the page."));
  }, []);

  const switchYouTube = async (on: boolean) => {
    setSaving(true);
    try {
      show(
        await requestGrowth({
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ youtubeHistory: on }),
        })
      );
    } catch {
      setError("Could not save. Please try again.");
    }
    setSaving(false);
  };

  const tracked = accounts.filter((a) => history?.[a.id]?.length);
  const hasYouTube = accounts.some((a) => a.platform === "youtube");
  const focus =
    tracked.find((a) => a.id === accountId) ||
    tracked.find((a) => history![a.id].length > 1) ||
    tracked[0] ||
    null;
  const startDay = daysBack(days);
  const series = focus ? readings(history![focus.id], startDay, metric) : [];
  const nameOf = (a: GrowthAccount) => a.fullname || a.username;
  const metricLabel =
    metric === "views" ? "Views" : focus?.platform === "youtube" ? "Subscribers" : "Followers";

  const chip = (on: boolean) =>
    `shrink-0 rounded-full border px-3 py-1 text-xs font-medium ${
      on
        ? "border-indigo-600 bg-indigo-600 text-white"
        : "border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-zinc-100"
    }`;

  return (
    <section className="space-y-3 rounded-xl border border-zinc-800 bg-zinc-900 p-3 sm:p-4">
      <div>
        <h3 className="text-sm font-bold text-zinc-100">Growth</h3>
        <p className="text-2xs text-zinc-500">
          Counts saved once a day, so you can see which account is rising.
        </p>
      </div>

      {hasYouTube && history && !youtubeHistory && (
        <div className="flex flex-col gap-3 rounded-xl border border-indigo-500/40 bg-indigo-500/10 p-3.5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-zinc-300">
            <strong className="text-zinc-100">Save YouTube history too?</strong> Once a day FlowCrisp stores the view
            and subscriber counts of your connected channels. Turn it off any time and the history is deleted. See the{" "}
            <a href="/privacy" target="_blank" className="font-semibold text-indigo-300 underline">
              privacy policy
            </a>
            .
          </p>
          <button
            type="button"
            disabled={saving}
            onClick={() => switchYouTube(true)}
            className="shrink-0 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            Turn on
          </button>
        </div>
      )}

      {error && <p className="text-sm text-red-300">{error}</p>}
      {!history ? (
        !error && <p className="py-4 text-center text-xs text-zinc-400">Loading...</p>
      ) : !focus ? (
        <p className="py-4 text-center text-xs text-zinc-400">
          Nothing saved yet. The first counts appear within an hour, and the line starts the day after.
        </p>
      ) : (
        <>
          <ChipRow>
            {RANGES.map((r) => (
              <button key={r} type="button" aria-pressed={days === r} onClick={() => setDays(r)} className={chip(days === r)}>
                <span aria-label={`${r} days`}>{r}d</span>
              </button>
            ))}
            <span className="mx-1 h-4 w-px shrink-0 bg-zinc-700" />
            {(["views", "followers"] as const).map((m) => (
              <button key={m} type="button" aria-pressed={metric === m} onClick={() => setMetric(m)} className={chip(metric === m)}>
                {m === "views" ? "Views" : "Followers"}
              </button>
            ))}
          </ChipRow>

          <div>
            <p className="text-xs text-zinc-400">
              {nameOf(focus)}, {PLATFORM[focus.platform] || focus.platform}: {metricLabel.toLowerCase()}
            </p>
            {series.length > 1 ? (
              <>
                <p className="mb-1 text-2xl font-bold text-zinc-100">
                  {compact(series[series.length - 1].value)}
                  <span className="ml-2 text-xs font-medium text-zinc-500">
                    {compact(series[0].value)} on {dayLabel(series[0].day)}
                  </span>
                </p>
                <CountChart data={series} label={`${nameOf(focus)} ${metricLabel.toLowerCase()}`} />
              </>
            ) : (
              <p className="mt-2 rounded-xl bg-zinc-850 px-3 py-3 text-center text-xs text-zinc-400">
                {series.length === 1
                  ? `${compact(series[0].value)} on ${dayLabel(series[0].day)}. The line appears after the second day.`
                  : "This platform did not report this number."}
              </p>
            )}
          </div>

          <table className="w-full text-left text-xs">
            <thead className="text-2xs text-zinc-500">
              <tr className="border-b border-zinc-800">
                <th className="py-1.5 pr-3 font-semibold">Account</th>
                <th className="px-2 py-1.5 text-right font-semibold">Views</th>
                <th className="py-1.5 pl-2 text-right font-semibold">Followers</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800 tabular-nums">
              {tracked.map((a) => (
                <tr key={a.id} className={focus.id === a.id ? "bg-indigo-500/10" : ""}>
                  <td className="w-full max-w-0 py-1.5 pr-3">
                    <span className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setAccountId(a.id)}
                      className="min-w-0 truncate text-left font-semibold text-zinc-100 underline-offset-2 hover:underline"
                    >
                      {nameOf(a)}
                    </button>
                    <span className="shrink-0 text-3xs text-zinc-500" title={PLATFORM[a.platform] || a.platform}>
                      {platformTag(a.platform)}
                    </span>
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-2 py-1.5 text-right">
                    <ThenNow data={readings(history[a.id], startDay, "views")} />
                  </td>
                  <td className="whitespace-nowrap py-1.5 pl-2 text-right">
                    <ThenNow data={readings(history[a.id], startDay, "followers")} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="text-2xs text-zinc-500">
            YouTube counts are the channel totals as YouTube reports them, and it rounds large subscriber counts.
            Instagram and Facebook report no channel total, so their views are the sum of the posts FlowCrisp has tracked.
            {youtubeHistory && hasYouTube && (
              <>
                {" "}
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => switchYouTube(false)}
                  className="font-semibold text-indigo-300 underline hover:text-indigo-200"
                >
                  Turn off YouTube history and delete it
                </button>
              </>
            )}
          </p>
        </>
      )}
    </section>
  );
}
