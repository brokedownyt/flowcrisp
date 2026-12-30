/**
 * Groups published posts so one video uploaded to several platforms is shown once.
 *
 * Evidence, strongest first:
 *  1. Same FlowCrisp media file (one file sent to YT + IG + FB).
 *  2. Same project, posted within a day, with matching words in the title.
 *  3. Same project, posted within minutes, when only one pairing is possible.
 *
 * A group never holds the same account twice, so two videos on one channel stay apart.
 */

export interface UploadRecord {
  id: string;
  accountId: string;
  projectId: string | null;
  platform: string;
  title: string;
  at: string;
  url: string | null;
  mediaUrl?: string | null;
}

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
const CLOSE_WINDOW = 10 * MINUTE;
const MEDIA_WINDOW = 14 * DAY;

const STOP_WORDS = new Set(
  "the a an and or of to in on at is are was were be it its this that your you for with from just can do did does how what why when who will not but out up his her our they shorts short reel reels video".split(
    " "
  )
);

/** Platform + post ID, so different URL shapes of one post compare equal. */
export function postUrlKey(url?: string | null): string | null {
  if (!url) return null;
  const yt = url.match(
    /(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|live\/))([\w-]{11})/
  );
  if (yt) return `youtube:${yt[1]}`;
  const ig = url.match(/instagram\.com\/(?:[\w.]+\/)?(?:reels?|p|tv)\/([\w-]+)/);
  if (ig) return `instagram:${ig[1]}`;
  if (/facebook\.com\//.test(url)) {
    const ids = url.split(/[?#]/)[0].match(/\d{6,}/g);
    if (ids) return `facebook:${ids[ids.length - 1]}`;
  }
  return url;
}

function words(title: string): Set<string> {
  const tokens = title
    .toLowerCase()
    .replace(/#[\p{L}\p{N}_]+/gu, " ")
    .match(/[\p{L}\p{M}\p{N}]+/gu);
  return new Set(
    (tokens || []).filter(
      (w) => !STOP_WORDS.has(w) && (w.length > 2 || /\d/.test(w))
    )
  );
}

/** True when two titles clearly talk about the same thing. */
export function titlesMatch(a: string, b: string): boolean {
  const wa = words(a);
  const wb = words(b);
  const smaller = Math.min(wa.size, wb.size);
  if (smaller < 2) return false;
  let shared = 0;
  for (const w of wa) if (wb.has(w)) shared++;
  return shared >= 2 && shared / smaller >= 0.3;
}

function sameOpening(a: string, b: string): boolean {
  const norm = (s: string) =>
    s
      .toLowerCase()
      .replace(/#\w+/g, "")
      .replace(/[^\p{L}\p{M}\p{N}]+/gu, " ")
      .trim()
      .slice(0, 32);
  const na = norm(a);
  return na.length >= 10 && na === norm(b);
}

export function groupUploads<T extends UploadRecord>(records: T[]): T[][] {
  type Cluster = { items: T[] };
  const time = (r: T) => new Date(r.at).getTime();
  const sorted = records
    .filter((r) => !Number.isNaN(time(r)))
    .sort((a, b) => time(a) - time(b));

  const clusters = new Set<Cluster>();
  const clusterOf = new Map<T, Cluster>();
  for (const r of sorted) {
    const c = { items: [r] };
    clusters.add(c);
    clusterOf.set(r, c);
  }

  const gap = (a: Cluster, b: Cluster) =>
    Math.min(
      ...a.items.flatMap((x) => b.items.map((y) => Math.abs(time(x) - time(y))))
    );
  const media = (c: Cluster) =>
    new Set(c.items.map((i) => i.mediaUrl).filter(Boolean));
  const differentMedia = (a: Cluster, b: Cluster) => {
    const ma = media(a);
    const mb = media(b);
    return ma.size > 0 && mb.size > 0 && ![...ma].some((m) => mb.has(m));
  };
  const sharesAccount = (a: Cluster, b: Cluster) =>
    a.items.some((x) => b.items.some((y) => x.accountId === y.accountId));
  const sharesPlatform = (a: Cluster, b: Cluster) =>
    a.items.some((x) => b.items.some((y) => x.platform === y.platform));
  const sameProject = (a: Cluster, b: Cluster) =>
    a.items.some((x) =>
      b.items.some((y) => x.projectId !== null && x.projectId === y.projectId)
    );
  const merge = (a: Cluster, b: Cluster) => {
    for (const r of b.items) {
      a.items.push(r);
      clusterOf.set(r, a);
    }
    clusters.delete(b);
  };

  const mergePairs = (
    window: number,
    allowed: (a: T, b: T, ca: Cluster, cb: Cluster) => boolean
  ) => {
    const pairs: Array<[number, T, T]> = [];
    for (let i = 0; i < sorted.length; i++) {
      for (let j = i + 1; j < sorted.length; j++) {
        const distance = time(sorted[j]) - time(sorted[i]);
        if (distance > window) break;
        pairs.push([distance, sorted[i], sorted[j]]);
      }
    }
    pairs.sort((a, b) => a[0] - b[0]);
    for (const [, a, b] of pairs) {
      const ca = clusterOf.get(a)!;
      const cb = clusterOf.get(b)!;
      if (ca !== cb && !sharesAccount(ca, cb) && allowed(a, b, ca, cb)) {
        merge(ca, cb);
      }
    }
  };

  // 1. The same uploaded file.
  mergePairs(
    MEDIA_WINDOW,
    (a, b) =>
      Boolean(a.mediaUrl) &&
      a.mediaUrl === b.mediaUrl &&
      (a.projectId === b.projectId || !a.projectId || !b.projectId)
  );

  // 2. Matching titles. Beyond a few minutes the openings must be identical.
  mergePairs(
    DAY,
    (a, b, ca, cb) =>
      sameProject(ca, cb) &&
      !sharesPlatform(ca, cb) &&
      (Math.abs(time(a) - time(b)) <= CLOSE_WINDOW
        ? titlesMatch(a.title, b.title) ||
          (!differentMedia(ca, cb) && sameOpening(a.title, b.title))
        : !differentMedia(ca, cb) && sameOpening(a.title, b.title))
  );

  // 3. Posted together, unless a second video nearby makes the pairing a guess.
  const hasRival = (a: Cluster, b: Cluster) =>
    [...clusters].some(
      (c) =>
        c !== a &&
        c !== b &&
        sameProject(c, a) &&
        (gap(c, a) <= CLOSE_WINDOW || gap(c, b) <= CLOSE_WINDOW) &&
        (sharesPlatform(c, a) || sharesPlatform(c, b))
    );
  mergePairs(
    CLOSE_WINDOW,
    (_a, _b, ca, cb) =>
      sameProject(ca, cb) &&
      !sharesPlatform(ca, cb) &&
      !differentMedia(ca, cb) &&
      !hasRival(ca, cb)
  );

  return [...clusters].map((c) => c.items);
}
