/** Daily counts of the connected accounts, as the dashboard reads them. */
export interface GrowthPoint {
  day: string;
  followers: number | null;
  views: number | null;
}

export interface GrowthData {
  youtubeHistory: boolean;
  /** YouTube accounts the user confirmed as their own, so their views may be added up. */
  youtubeOwnChannels: string[];
  accounts: Record<string, GrowthPoint[]>;
}

export interface Reading {
  day: string;
  value: number;
}

const DAY_MS = 86_400_000;

export async function requestGrowth(change?: {
  youtubeHistory?: boolean;
  youtubeOwnChannels?: string[];
}): Promise<GrowthData> {
  const res = await fetch(
    "/api/dashboard/growth",
    change && {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(change),
    }
  );
  if (!res.ok) throw new Error("Request failed");
  return res.json();
}

const toDay = (ms: number) => new Date(ms).toISOString().slice(0, 10);
export const daysBack = (days: number) => toDay(Date.now() - days * DAY_MS);

export function compact(n: number): string {
  const abs = Math.abs(n);
  const sign = n < 0 ? "-" : "";
  if (abs >= 1e6) return `${sign}${(abs / 1e6).toFixed(2).replace(/\.?0+$/, "")}M`;
  if (abs >= 1e4) return `${sign}${(abs / 1e3).toFixed(1).replace(/\.0$/, "")}K`;
  return `${sign}${abs.toLocaleString("en-US")}`;
}

export const dayLabel = (day: string) =>
  new Date(`${day}T00:00:00Z`).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });

/** Recorded counts of the window, starting with the last one known on its first day. */
export function readings(
  points: GrowthPoint[],
  startDay: string,
  metric: "views" | "followers"
): Reading[] {
  const all = points.flatMap((p) => (p[metric] == null ? [] : [{ day: p.day, value: p[metric] }]));
  const before = all.filter((r) => r.day <= startDay);
  return [...before.slice(-1), ...all.filter((r) => r.day > startDay)];
}

export interface Progress {
  /** "+12.3K"; for YouTube "was 118K", since its counts are shown but not subtracted. */
  value: string;
  /** "in 7 days", "since 2 Jan", "on 26 Dec" */
  when: string;
  up: boolean;
}

interface Counted {
  /** Newest count, null when the platform could not be read and nothing is saved. */
  now: number | null;
  points: GrowthPoint[];
}

/** Instagram and Facebook: how many views came in over the last week of saved counts. */
export function gained(accounts: Counted[]): Progress | null {
  let sum = 0;
  let since = "";
  for (const a of accounts) {
    const start = readings(a.points, daysBack(7), "views")[0];
    if (!start || a.now == null) continue;
    sum += Math.max(0, a.now - start.value);
    if (!since || start.day < since) since = start.day;
  }
  if (!since) return null;
  return {
    value: `+${compact(sum)}`,
    when: since === daysBack(7) ? "in 7 days" : `since ${dayLabel(since)}`,
    up: sum > 0,
  };
}

/** YouTube: the count of a week ago, next to today's. */
export function weekAgo(channels: Counted[]): Progress | null {
  const saved = channels.map((c) => readings(c.points, daysBack(7), "views"));
  if (!saved.length || saved.some((r) => !r.length)) return null;
  // The first day on which every channel has a count
  const day = saved.map((r) => r[0].day).reduce((a, b) => (a > b ? a : b));
  if (day === daysBack(0)) return null;
  const sum = saved.reduce((s, r) => s + r.filter((x) => x.day <= day).slice(-1)[0].value, 0);
  return { value: `was ${compact(sum)}`, when: `on ${dayLabel(day)}`, up: false };
}
