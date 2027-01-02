// Client-safe content board types, constants and channel alert rules (no DB imports).

export const BOARD_STAGES = [
  { id: "idea", label: "Idea" },
  { id: "script", label: "Script" },
  { id: "making", label: "Making" },
  { id: "review", label: "Review" },
  { id: "scheduled", label: "Scheduled" },
  { id: "published", label: "Published" },
] as const;
export type BoardStage = (typeof BOARD_STAGES)[number]["id"];
export const BOARD_STAGE_IDS = BOARD_STAGES.map((s) => s.id) as BoardStage[];

/** API help text for the optional date of an imported card or request. */
export const BOARD_HAPPENED_AT_HELP =
  "When this really happened (ISO-8601, in the past). Only for records you bring over from another tool, so that the project's last work date stays true. Default: now.";

export const BOARD_ANSWER_IN_HELP =
  "Name of the chat where the owner has to answer. Send answerIn or answerUrl only if you cannot read the answer from FlowCrisp later: the request then shows that place instead of Approve or Done.";
export const BOARD_ANSWER_URL_HELP = "Link to that chat, for the 'Answer in chat' button.";

export const POSTING_GOALS = [
  { id: "daily", label: "Every day", days: 1 },
  { id: "3_per_week", label: "3 times a week", days: 7 / 3 },
  { id: "weekly", label: "Once a week", days: 7 },
  { id: "biweekly", label: "Every 2 weeks", days: 14 },
  { id: "monthly", label: "Once a month", days: 30 },
] as const;
export type PostingGoal = (typeof POSTING_GOALS)[number]["id"] | "";

/** Used until the owner picks a posting goal. */
const DEFAULT_GOAL_DAYS = 7;
const DAY_MS = 86_400_000;

export type CardFormat = "" | "short" | "long" | "photo";

export interface BoardCard {
  id: string;
  projectId: string;
  externalKey: string | null;
  title: string;
  stage: BoardStage;
  stageNote: string;
  notes: string;
  format: CardFormat;
  linkUrl: string;
  dueAt: string | null;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export type RequestKind = "approval" | "todo";
export type RequestStatus = "open" | "approved" | "changes" | "done" | "dismissed";

export interface BoardRequest {
  id: string;
  projectId: string;
  cardId: string | null;
  cardTitle: string | null;
  kind: RequestKind;
  title: string;
  detail: string;
  linkUrl: string;
  /** Set when the one who asked cannot read answers here: the owner answers in that chat. */
  answerIn: string;
  answerUrl: string;
  status: RequestStatus;
  responseNote: string;
  createdAt: string;
  respondedAt: string | null;
}

export interface BoardActivity {
  id: string;
  projectId: string;
  cardId: string | null;
  actor: "user" | "ai" | "system";
  text: string;
  createdAt: string;
}

export interface BoardProject {
  id: string;
  name: string;
  slug: string;
  color: string;
  postingGoal: PostingGoal;
  paused: boolean;
  snoozeUntil: string | null;
  aiInstructions: string;
  lastWorkAt: string | null;
  createdAt: string;
}

export type HealthStatus =
  | "forgotten"
  | "ready"
  | "late"
  | "ok"
  | "snoozed"
  | "paused";

export interface ChannelHealth {
  /** Project id, or `account:<id>` for a connected account that has no project. */
  id: string;
  projectId: string | null;
  accountId: string | null;
  name: string;
  color: string;
  platforms: string[];
  postingGoal: PostingGoal;
  paused: boolean;
  snoozeUntil: string | null;
  lastVideoAt: string | null;
  lastWorkAt: string | null;
  nextScheduledAt: string | null;
  /** Videos in Review or waiting for approval. */
  readyCount: number;
  status: HealthStatus;
  reason: string;
}

export function goalDays(goal: PostingGoal): number {
  return POSTING_GOALS.find((g) => g.id === goal)?.days ?? DEFAULT_GOAL_DAYS;
}

function daysSince(iso: string | null, now: number): number | null {
  if (!iso) return null;
  const t = new Date(iso).getTime();
  return Number.isNaN(t) ? null : Math.max(0, (now - t) / DAY_MS);
}

function plural(n: number, word: string): string {
  return `${n} ${word}${n === 1 ? "" : "s"}`;
}

/**
 * Decides whether a channel needs a nudge. "Late" alone is not "forgotten":
 * recent work on the board means the owner is on it.
 */
export function channelStatus(
  input: {
    postingGoal: PostingGoal;
    paused: boolean;
    snoozeUntil: string | null;
    lastVideoAt: string | null;
    lastWorkAt: string | null;
    nextScheduledAt: string | null;
    readyCount: number;
    createdAt: string;
  },
  now = Date.now()
): { status: HealthStatus; reason: string } {
  if (input.paused) return { status: "paused", reason: "Paused by you" };
  if (input.snoozeUntil && new Date(input.snoozeUntil).getTime() > now) {
    return { status: "snoozed", reason: "Reminder set" };
  }
  if (input.nextScheduledAt && new Date(input.nextScheduledAt).getTime() > now) {
    return { status: "ok", reason: "Next post is scheduled" };
  }

  const allowed = goalDays(input.postingGoal) + 1;
  const videoGap = daysSince(input.lastVideoAt, now);
  // A channel that never posted is measured from the day it was added
  const gap = videoGap ?? daysSince(input.createdAt, now) ?? 0;
  if (gap <= allowed) {
    return {
      status: "ok",
      reason: videoGap == null ? "New channel, nothing posted yet" : "On track",
    };
  }

  if (input.readyCount > 0) {
    return {
      status: "ready",
      reason: `${plural(input.readyCount, "video")} ready for your check, nothing scheduled`,
    };
  }
  const workGap = daysSince(input.lastWorkAt, now);
  if (workGap != null && workGap <= Math.max(3, allowed)) {
    return { status: "late", reason: "Work is going on, but no video is out yet" };
  }
  const days = Math.floor(Math.min(gap, workGap ?? gap));
  return {
    status: "forgotten",
    reason:
      videoGap == null
        ? `Nothing posted and no work for ${plural(days, "day")}`
        : `No video and no work for ${plural(days, "day")}`,
  };
}

const STATUS_ORDER: Record<HealthStatus, number> = {
  forgotten: 0,
  ready: 1,
  late: 2,
  ok: 3,
  snoozed: 4,
  paused: 5,
};

export function sortHealth(rows: ChannelHealth[]): ChannelHealth[] {
  const at = (r: ChannelHealth) =>
    r.lastVideoAt ? new Date(r.lastVideoAt).getTime() : 0;
  return [...rows].sort(
    (a, b) => STATUS_ORDER[a.status] - STATUS_ORDER[b.status] || at(a) - at(b)
  );
}

export function needsAttention(h: ChannelHealth): boolean {
  return h.status === "forgotten" || h.status === "ready" || h.status === "late";
}
