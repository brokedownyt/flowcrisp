import crypto from "crypto";
import { ensureDb } from "@/lib/db";
import { resolveUserProjectId } from "@/lib/projects";
import {
  BOARD_STAGE_IDS,
  BOARD_STAGES,
  POSTING_GOALS,
  channelStatus,
  sortHealth,
  type BoardActivity,
  type BoardCard,
  type BoardProject,
  type BoardRequest,
  type BoardStage,
  type CardFormat,
  type ChannelHealth,
  type PostingGoal,
  type RequestKind,
  type RequestStatus,
} from "@/lib/board.shared";

export type Actor = "user" | "ai" | "system";
type Row = Record<string, unknown>;

const MAX_CARDS_PER_USER = 5000;
const MAX_OPEN_REQUESTS = 200;
const PUBLISHED_SHOWN_DAYS = 30;

/** Error whose message is safe to show to the caller. */
export class BoardError extends Error {
  constructor(
    message: string,
    public status = 400
  ) {
    super(message);
  }
}

const str = (v: unknown) => (v == null ? "" : String(v));
const orNull = (v: unknown) => (v == null || v === "" ? null : String(v));

function cleanUrl(v: unknown): string {
  const url = str(v).trim().slice(0, 1000);
  if (!url) return "";
  if (!/^https?:\/\//i.test(url)) {
    throw new BoardError("Links must start with http:// or https://");
  }
  return url;
}

function cleanDate(v: unknown): string | null {
  const raw = str(v).trim();
  if (!raw) return null;
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) throw new BoardError(`Invalid date '${raw}'.`);
  return d.toISOString();
}

/** When work really happened, for records brought over from another tool. Never in the future. */
function workTime(v: unknown): string {
  const now = new Date().toISOString();
  const at = cleanDate(v);
  return at && at < now ? at : now;
}

function cleanStage(v: unknown): BoardStage {
  const s = str(v).trim().toLowerCase() as BoardStage;
  if (!BOARD_STAGE_IDS.includes(s)) {
    throw new BoardError(`Stage must be one of: ${BOARD_STAGE_IDS.join(", ")}.`);
  }
  return s;
}

function cleanFormat(v: unknown): CardFormat {
  const f = str(v).trim().toLowerCase();
  if (f && !["short", "long", "photo"].includes(f)) {
    throw new BoardError("Format must be short, long or photo.");
  }
  return f as CardFormat;
}

function toCard(r: Row): BoardCard {
  return {
    id: str(r.id),
    projectId: str(r.project_id),
    externalKey: orNull(r.external_key),
    title: str(r.title),
    stage: str(r.stage) as BoardStage,
    stageNote: str(r.stage_note),
    notes: str(r.notes),
    format: str(r.format) as CardFormat,
    linkUrl: str(r.link_url),
    dueAt: orNull(r.due_at),
    publishedAt: orNull(r.published_at),
    createdAt: str(r.created_at),
    updatedAt: str(r.updated_at),
  };
}

function toRequest(r: Row): BoardRequest {
  return {
    id: str(r.id),
    projectId: str(r.project_id),
    cardId: orNull(r.card_id),
    cardTitle: orNull(r.card_title),
    kind: str(r.kind) as RequestKind,
    title: str(r.title),
    detail: str(r.detail),
    linkUrl: str(r.link_url),
    answerIn: str(r.answer_in),
    answerUrl: str(r.answer_url),
    status: str(r.status) as RequestStatus,
    responseNote: str(r.response_note),
    createdAt: str(r.created_at),
    respondedAt: orNull(r.responded_at),
  };
}

function toProject(r: Row): BoardProject {
  return {
    id: str(r.id),
    name: str(r.name),
    slug: str(r.slug),
    color: str(r.color),
    postingGoal: str(r.posting_goal) as PostingGoal,
    paused: Number(r.is_paused || 0) === 1,
    snoozeUntil: orNull(r.snooze_until),
    aiInstructions: str(r.ai_instructions),
    lastWorkAt: orNull(r.last_work_at),
    createdAt: str(r.created_at),
  };
}

async function requireProject(userId: string, ref: unknown): Promise<string> {
  const id = await resolveUserProjectId(userId, str(ref));
  if (!id) {
    throw new BoardError(
      str(ref) ? `Project '${str(ref)}' not found.` : "Choose a project.",
      404
    );
  }
  return id;
}

async function getCard(userId: string, cardId: string): Promise<BoardCard> {
  const db = await ensureDb();
  const res = await db.execute({
    sql: "SELECT * FROM board_cards WHERE id = ? AND user_id = ? LIMIT 1",
    args: [cardId, userId],
  });
  if (!res.rows[0]) throw new BoardError("Card not found.", 404);
  return toCard(res.rows[0] as Row);
}

/** Adds a line to the project's history. Work by a person or an AI also counts as "last work". */
async function log(
  userId: string,
  projectId: string,
  cardId: string | null,
  actor: Actor,
  text: string,
  at = new Date().toISOString()
) {
  const db = await ensureDb();
  await db.execute({
    sql: `INSERT INTO board_activity (id, user_id, project_id, card_id, actor, text, created_at)
          VALUES (?, ?, ?, ?, ?, ?, ?)`,
    args: [crypto.randomUUID(), userId, projectId, cardId, actor, text.slice(0, 300), at],
  });
  if (actor !== "system") {
    await db.execute({
      sql: "UPDATE social_projects SET last_work_at = ? WHERE id = ? AND user_id = ? AND COALESCE(last_work_at, '') < ?",
      args: [at, projectId, userId, at],
    });
  }
}

const stageLabel = (s: BoardStage) =>
  BOARD_STAGES.find((x) => x.id === s)?.label || s;

// ---------------------------------------------------------------------------
// Cards
// ---------------------------------------------------------------------------
export interface CardInput {
  cardId?: unknown;
  externalKey?: unknown;
  project?: unknown;
  title?: unknown;
  stage?: unknown;
  stageNote?: unknown;
  notes?: unknown;
  format?: unknown;
  linkUrl?: unknown;
  dueAt?: unknown;
  happenedAt?: unknown;
}

/** Creates a card, or updates the one named by `cardId` or by `project` + `externalKey`. */
export async function saveCard(
  userId: string,
  input: CardInput,
  actor: Actor
): Promise<{ card: BoardCard; created: boolean }> {
  const db = await ensureDb();
  const now = workTime(input.happenedAt);
  const externalKey = str(input.externalKey).trim().slice(0, 120) || null;

  let existing: BoardCard | null = null;
  let projectId = "";
  if (input.cardId) {
    existing = await getCard(userId, str(input.cardId));
    projectId = existing.projectId;
  } else {
    projectId = await requireProject(userId, input.project);
    if (externalKey) {
      const res = await db.execute({
        sql: "SELECT * FROM board_cards WHERE user_id = ? AND project_id = ? AND external_key = ? LIMIT 1",
        args: [userId, projectId, externalKey],
      });
      if (res.rows[0]) existing = toCard(res.rows[0] as Row);
    }
  }

  const title =
    input.title !== undefined
      ? str(input.title).trim().slice(0, 200)
      : existing?.title || "";
  if (!title) throw new BoardError("A card needs a title.");

  const next = {
    title,
    stage: input.stage !== undefined ? cleanStage(input.stage) : existing?.stage || "idea",
    stageNote:
      input.stageNote !== undefined
        ? str(input.stageNote).trim().slice(0, 120)
        : existing?.stageNote || "",
    notes:
      input.notes !== undefined ? str(input.notes).trim().slice(0, 5000) : existing?.notes || "",
    format: input.format !== undefined ? cleanFormat(input.format) : existing?.format || "",
    linkUrl: input.linkUrl !== undefined ? cleanUrl(input.linkUrl) : existing?.linkUrl || "",
    dueAt: input.dueAt !== undefined ? cleanDate(input.dueAt) : existing?.dueAt || null,
  };
  const publishedAt =
    next.stage === "published" ? existing?.publishedAt || now : null;

  if (existing) {
    // A script that sends the same card again is not new work
    const same = (Object.keys(next) as Array<keyof typeof next>).every(
      (k) => next[k] === existing[k]
    );
    if (same) return { card: existing, created: false };
    await db.execute({
      sql: `UPDATE board_cards SET title = ?, stage = ?, stage_note = ?, notes = ?, format = ?,
              link_url = ?, due_at = ?, published_at = ?, updated_at = ?
            WHERE id = ? AND user_id = ?`,
      args: [
        next.title, next.stage, next.stageNote, next.notes, next.format,
        next.linkUrl, next.dueAt, publishedAt, now, existing.id, userId,
      ],
    });
    const moved = existing.stage !== next.stage;
    if (moved && actor === "user" && ["scheduled", "published"].includes(existing.stage)) {
      // The owner took the card back, so its old posts must not push it forward again
      await db.execute({
        sql: "UPDATE posts SET card_id = '' WHERE card_id = ? AND user_id = ?",
        args: [existing.id, userId],
      });
    }
    const text = moved
      ? `Moved "${next.title}" to ${stageLabel(next.stage)}`
      : next.stageNote && next.stageNote !== existing.stageNote
        ? `"${next.title}": ${next.stageNote}`
        : `Updated "${next.title}"`;
    await log(userId, projectId, existing.id, actor, text, now);
    return { card: await getCard(userId, existing.id), created: false };
  }

  const count = await db.execute({
    sql: "SELECT COUNT(*) AS c FROM board_cards WHERE user_id = ?",
    args: [userId],
  });
  if (Number(count.rows[0]?.c || 0) >= MAX_CARDS_PER_USER) {
    throw new BoardError("The board is full. Delete old cards first.", 429);
  }
  const id = crypto.randomUUID();
  await db.execute({
    sql: `INSERT INTO board_cards (id, user_id, project_id, external_key, title, stage, stage_note,
            notes, format, link_url, due_at, published_at, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    args: [
      id, userId, projectId, externalKey, next.title, next.stage, next.stageNote,
      next.notes, next.format, next.linkUrl, next.dueAt, publishedAt, now, now,
    ],
  });
  await log(userId, projectId, id, actor, `Added "${next.title}" to ${stageLabel(next.stage)}`, now);
  return { card: await getCard(userId, id), created: true };
}

export async function deleteCard(userId: string, cardId: string, actor: Actor) {
  const card = await getCard(userId, cardId);
  const db = await ensureDb();
  await db.batch(
    [
      { sql: "DELETE FROM board_cards WHERE id = ? AND user_id = ?", args: [cardId, userId] },
      { sql: "DELETE FROM board_requests WHERE card_id = ? AND user_id = ? AND status = 'open'", args: [cardId, userId] },
      { sql: "UPDATE posts SET card_id = NULL WHERE card_id = ? AND user_id = ?", args: [cardId, userId] },
    ],
    "write"
  );
  await log(userId, card.projectId, null, actor, `Deleted "${card.title}"`);
}

/** Checks that a card belongs to the user before a post is tied to it. */
export async function resolveCardId(userId: string, cardId: unknown): Promise<string | null> {
  const id = str(cardId).trim();
  return id ? (await getCard(userId, id)).id : null;
}

const titleKey = (t: string) =>
  t
    .toLowerCase()
    .replace(/#[\p{L}\p{N}_]+/gu, " ")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();

/**
 * Keeps cards in step with FlowCrisp posts: a card follows the posts tied to it,
 * and a post with the same title in the same project is tied automatically.
 */
async function syncCardsWithPosts(userId: string) {
  const db = await ensureDb();
  const [cardRes, postRes] = await Promise.all([
    db.execute({
      sql: "SELECT id, project_id, title, stage, created_at FROM board_cards WHERE user_id = ? AND stage != 'published'",
      args: [userId],
    }),
    db.execute({
      sql: `SELECT p.id, p.card_id, p.status, p.published_at, p.scheduled_time, p.updated_at, p.target_config, a.project_id
            FROM posts p JOIN social_accounts a ON a.id = p.account_id
            WHERE p.user_id = ? AND p.status IN ('pending_approval', 'scheduled', 'publishing', 'published')
            ORDER BY p.created_at DESC LIMIT 500`,
      args: [userId],
    }),
  ]);
  if (cardRes.rows.length === 0 || postRes.rows.length === 0) return;

  const byTitle = new Map<string, string>();
  for (const c of cardRes.rows) {
    const key = titleKey(str(c.title));
    if (key.length >= 8) byTitle.set(`${str(c.project_id)}|${key}`, str(c.id));
  }
  const cards = new Map(cardRes.rows.map((c) => [str(c.id), c as Row]));
  const linked = new Map<string, Row[]>();
  for (const p of postRes.rows as unknown as Row[]) {
    let cardId = orNull(p.card_id);
    if (p.card_id == null && p.project_id) {
      let title = "";
      try {
        title = str((JSON.parse(str(p.target_config) || "{}") as Row).title);
      } catch {
        // unreadable target config: no title to match
      }
      cardId = byTitle.get(`${str(p.project_id)}|${titleKey(title)}`) || null;
      if (cardId) {
        await db.execute({
          sql: "UPDATE posts SET card_id = ? WHERE id = ? AND user_id = ?",
          args: [cardId, str(p.id), userId],
        });
      }
    }
    if (cardId && cards.has(cardId)) {
      linked.set(cardId, [...(linked.get(cardId) || []), p]);
    }
  }

  for (const [cardId, posts] of linked) {
    const card = cards.get(cardId)!;
    const live = posts.find((p) => str(p.status) === "published");
    const queued = posts.some((p) => str(p.status) !== "pending_approval");
    const stage: BoardStage = live ? "published" : queued ? "scheduled" : "review";
    if (str(card.stage) === stage) continue;
    const at = live
      ? str(live.published_at) || str(live.scheduled_time) || str(live.updated_at)
      : null;
    await db.execute({
      sql: "UPDATE board_cards SET stage = ?, published_at = ?, updated_at = ? WHERE id = ? AND user_id = ?",
      args: [stage, at, new Date().toISOString(), cardId, userId],
    });
    await log(userId, str(card.project_id), cardId, "system",
      `"${str(card.title)}" ${live ? "is live" : queued ? "is scheduled" : "has a draft waiting for approval"}`);
  }
}

// ---------------------------------------------------------------------------
// Requests: what waits for the owner
// ---------------------------------------------------------------------------
export async function createRequest(
  userId: string,
  input: {
    project?: unknown;
    cardId?: unknown;
    kind?: unknown;
    title?: unknown;
    detail?: unknown;
    linkUrl?: unknown;
    answerIn?: unknown;
    answerUrl?: unknown;
    happenedAt?: unknown;
  },
  actor: Actor
): Promise<BoardRequest> {
  const now = workTime(input.happenedAt);
  const card = input.cardId ? await getCard(userId, str(input.cardId)) : null;
  const projectId = card ? card.projectId : await requireProject(userId, input.project);
  const title = str(input.title).trim().slice(0, 200);
  if (!title) throw new BoardError("Say what is needed in 'title'.");
  const kind = str(input.kind || "approval").trim() as RequestKind;
  if (kind !== "approval" && kind !== "todo") {
    throw new BoardError("Kind must be approval or todo.");
  }

  const detail = str(input.detail).trim().slice(0, 3000);
  const linkUrl = cleanUrl(input.linkUrl);
  const answerIn = str(input.answerIn).trim().slice(0, 80);
  const answerUrl = cleanUrl(input.answerUrl);

  const db = await ensureDb();
  const open = await db.execute({
    sql: "SELECT id, project_id, title, COALESCE(card_id, '') AS card_id FROM board_requests WHERE user_id = ? AND status = 'open'",
    args: [userId],
  });
  // Asking the same thing twice updates the request that is already open
  const same = open.rows.find(
    (r) =>
      str(r.project_id) === projectId &&
      str(r.title) === title &&
      str(r.card_id) === (card?.id || "")
  );
  if (same) {
    // Only what was sent changes; an empty field keeps the earlier text
    await db.execute({
      sql: `UPDATE board_requests SET detail = COALESCE(NULLIF(?, ''), detail), link_url = COALESCE(NULLIF(?, ''), link_url),
              answer_in = COALESCE(NULLIF(?, ''), answer_in), answer_url = COALESCE(NULLIF(?, ''), answer_url)
            WHERE id = ? AND user_id = ?`,
      args: [detail, linkUrl, answerIn, answerUrl, str(same.id), userId],
    });
    return getRequest(userId, str(same.id));
  }
  if (open.rows.length >= MAX_OPEN_REQUESTS) {
    throw new BoardError("Too many open requests. Answer or remove some first.", 429);
  }

  const id = crypto.randomUUID();
  await db.execute({
    sql: `INSERT INTO board_requests (id, user_id, project_id, card_id, kind, title, detail, link_url, answer_in, answer_url, status, created_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'open', ?)`,
    args: [
      id, userId, projectId, card?.id || null, kind, title,
      detail, linkUrl, answerIn, answerUrl, now,
    ],
  });
  await log(userId, projectId, card?.id || null, actor,
    kind === "approval" ? `Asked for approval: ${title}` : `Added a to-do: ${title}`, now);
  return getRequest(userId, id);
}

const REQUEST_SELECT = `SELECT r.*, c.title AS card_title FROM board_requests r
  LEFT JOIN board_cards c ON c.id = r.card_id`;

async function getRequest(userId: string, id: string): Promise<BoardRequest> {
  const db = await ensureDb();
  const res = await db.execute({
    sql: `${REQUEST_SELECT} WHERE r.id = ? AND r.user_id = ? LIMIT 1`,
    args: [id, userId],
  });
  if (!res.rows[0]) throw new BoardError("Request not found.", 404);
  return toRequest(res.rows[0] as Row);
}

export async function listRequests(
  userId: string,
  opts: { project?: unknown; status?: unknown; requestId?: unknown } = {}
): Promise<BoardRequest[]> {
  if (opts.requestId) return [await getRequest(userId, str(opts.requestId))];
  const clauses = ["r.user_id = ?"];
  const args: string[] = [userId];
  if (opts.project) {
    clauses.push("r.project_id = ?");
    args.push(await requireProject(userId, opts.project));
  }
  const status = str(opts.status).trim();
  if (status && status !== "all") {
    clauses.push("r.status = ?");
    args.push(status);
  }
  const db = await ensureDb();
  const res = await db.execute({
    sql: `${REQUEST_SELECT} WHERE ${clauses.join(" AND ")} ORDER BY r.created_at DESC LIMIT 100`,
    args,
  });
  return res.rows.map((r) => toRequest(r as Row));
}

/** Only the signed-in owner answers. An AI can withdraw its own question, never approve it. */
export async function answerRequest(
  userId: string,
  id: string,
  status: RequestStatus,
  note: unknown,
  actor: Actor
): Promise<BoardRequest> {
  const req = await getRequest(userId, id);
  // An answer given here would never reach a chat that does not read FlowCrisp
  const answeredElsewhere = Boolean(req.answerIn || req.answerUrl);
  const allowed: RequestStatus[] =
    actor === "user" && !answeredElsewhere
      ? req.kind === "approval"
        ? ["approved", "changes", "dismissed"]
        : ["done", "dismissed"]
      : ["dismissed"];
  if (!allowed.includes(status)) {
    throw new BoardError(`This request can only be: ${allowed.join(", ")}.`);
  }
  if (req.status !== "open") throw new BoardError("This request is already answered.", 409);
  const responseNote = str(note).trim().slice(0, 1000);
  if (status === "changes" && !responseNote) {
    throw new BoardError("Write what should change.");
  }
  const db = await ensureDb();
  await db.execute({
    sql: "UPDATE board_requests SET status = ?, response_note = ?, responded_at = ? WHERE id = ? AND user_id = ? AND status = 'open'",
    args: [status, responseNote, new Date().toISOString(), id, userId],
  });
  const verb = {
    approved: "Approved",
    changes: "Changes asked",
    done: "Done",
    dismissed: "Removed",
    open: "Opened",
  }[status];
  await log(userId, req.projectId, req.cardId, actor,
    `${verb}: ${req.title}${responseNote ? ` (${responseNote})` : ""}`);
  return getRequest(userId, id);
}

// ---------------------------------------------------------------------------
// Project settings
// ---------------------------------------------------------------------------
export async function updateProjectSettings(
  userId: string,
  projectRef: unknown,
  patch: {
    postingGoal?: unknown;
    paused?: unknown;
    snoozeDays?: unknown;
    aiInstructions?: unknown;
  }
) {
  const projectId = await requireProject(userId, projectRef);
  const sets: string[] = [];
  const args: (string | number | null)[] = [];
  if (patch.postingGoal !== undefined) {
    const goal = str(patch.postingGoal);
    if (goal && !POSTING_GOALS.some((g) => g.id === goal)) {
      throw new BoardError("Unknown posting goal.");
    }
    sets.push("posting_goal = ?");
    args.push(goal);
  }
  if (patch.paused !== undefined) {
    sets.push("is_paused = ?", "snooze_until = NULL");
    args.push(patch.paused ? 1 : 0);
  }
  if (patch.snoozeDays !== undefined) {
    const days = Math.min(Math.max(Number(patch.snoozeDays) || 0, 0), 90);
    sets.push("snooze_until = ?");
    args.push(days ? new Date(Date.now() + days * 86_400_000).toISOString() : null);
  }
  if (patch.aiInstructions !== undefined) {
    sets.push("ai_instructions = ?");
    args.push(str(patch.aiInstructions).trim().slice(0, 4000));
  }
  if (sets.length === 0) throw new BoardError("Nothing to change.");
  const db = await ensureDb();
  await db.execute({
    sql: `UPDATE social_projects SET ${sets.join(", ")}, updated_at = ? WHERE id = ? AND user_id = ?`,
    args: [...args, new Date().toISOString(), projectId, userId],
  });
}

/** API and MCP posts stop while the owner has the project paused. */
export async function assertAccountNotPaused(userId: string, accountId: string) {
  const db = await ensureDb();
  const res = await db.execute({
    sql: `SELECT p.name FROM social_accounts a JOIN social_projects p ON p.id = a.project_id
          WHERE a.id = ? AND a.user_id = ? AND p.is_paused = 1 LIMIT 1`,
    args: [accountId, userId],
  });
  if (res.rows[0]) {
    throw new BoardError(
      `The owner paused '${str(res.rows[0].name)}'. Nothing new can be posted until they resume it in FlowCrisp.`,
      409
    );
  }
}

// ---------------------------------------------------------------------------
// Reading the board
// ---------------------------------------------------------------------------
async function readCards(userId: string, projectId: string | null): Promise<BoardCard[]> {
  const db = await ensureDb();
  const since = new Date(Date.now() - PUBLISHED_SHOWN_DAYS * 86_400_000).toISOString();
  const res = await db.execute({
    sql: `SELECT * FROM board_cards
          WHERE user_id = ? ${projectId ? "AND project_id = ?" : ""}
            AND (stage != 'published' OR COALESCE(published_at, updated_at) >= ?)
          ORDER BY updated_at DESC LIMIT 1000`,
    args: projectId ? [userId, projectId, since] : [userId, since],
  });
  return res.rows.map((r) => toCard(r as Row));
}

async function readProjects(userId: string): Promise<BoardProject[]> {
  const db = await ensureDb();
  const res = await db.execute({
    sql: "SELECT * FROM social_projects WHERE user_id = ? ORDER BY created_at ASC",
    args: [userId],
  });
  return res.rows.map((r) => toProject(r as Row));
}

/** Everything the web dashboard needs for the board, Needs You and channel alerts. */
export async function getBoardForDashboard(userId: string) {
  await syncCardsWithPosts(userId);
  const db = await ensureDb();
  const [projects, cards, requests, activityRes, accRes, postRes] = await Promise.all([
    readProjects(userId),
    readCards(userId, null),
    listRequests(userId, { status: "open" }),
    db.execute({
      sql: "SELECT * FROM board_activity WHERE user_id = ? ORDER BY created_at DESC LIMIT 60",
      args: [userId],
    }),
    db.execute({
      sql: "SELECT id, project_id, platform, username, fullname, last_upload_at, created_at FROM social_accounts WHERE user_id = ?",
      args: [userId],
    }),
    db.execute({
      sql: `SELECT account_id,
              MAX(CASE WHEN status = 'published' THEN COALESCE(published_at, scheduled_time, created_at) END) AS last_at,
              MIN(CASE WHEN status = 'scheduled' AND scheduled_time > ? THEN scheduled_time END) AS next_at,
              SUM(CASE WHEN status = 'pending_approval' THEN 1 ELSE 0 END) AS pending
            FROM posts WHERE user_id = ? GROUP BY account_id`,
      args: [new Date().toISOString(), userId],
    }),
  ]);

  const postByAcc = new Map(postRes.rows.map((r) => [str(r.account_id), r as Row]));
  const accounts = accRes.rows.map((r) => ({
    id: str(r.id),
    projectId: orNull(r.project_id),
    platform: str(r.platform),
    name: str(r.fullname) || str(r.username),
    createdAt: str(r.created_at),
    lastAt: [orNull(r.last_upload_at), orNull(postByAcc.get(str(r.id))?.last_at)],
    nextAt: orNull(postByAcc.get(str(r.id))?.next_at),
    pending: Number(postByAcc.get(str(r.id))?.pending || 0),
  }));
  const extreme = (list: Array<string | null>, pick: "min" | "max") => {
    const ts = list.flatMap((x) => {
      const t = x ? new Date(x).getTime() : NaN;
      return Number.isNaN(t) ? [] : [t];
    });
    return ts.length ? new Date(Math[pick](...ts)).toISOString() : null;
  };

  const health: ChannelHealth[] = projects.map((p) => {
    const own = accounts.filter((a) => a.projectId === p.id);
    const base = {
      postingGoal: p.postingGoal,
      paused: p.paused,
      snoozeUntil: p.snoozeUntil,
      lastVideoAt: extreme(
        [
          ...own.flatMap((a) => a.lastAt),
          ...cards.filter((c) => c.projectId === p.id).map((c) => c.publishedAt),
        ],
        "max"
      ),
      lastWorkAt: p.lastWorkAt,
      nextScheduledAt: extreme(own.map((a) => a.nextAt), "min"),
      // One video waits once on each platform, so platforms are not added up
      readyCount: Math.max(
        cards.filter((c) => c.projectId === p.id && c.stage === "review").length,
        ...own.map((a) => a.pending)
      ),
    };
    return {
      id: p.id,
      projectId: p.id,
      accountId: null,
      name: p.name,
      color: p.color,
      platforms: [...new Set(own.map((a) => a.platform))],
      ...base,
      ...channelStatus({ ...base, createdAt: p.createdAt }),
    };
  });
  // Accounts without a project are channels too, so none of them gets lost
  for (const a of accounts.filter((x) => !projects.some((p) => p.id === x.projectId))) {
    const base = {
      postingGoal: "" as PostingGoal,
      paused: false,
      snoozeUntil: null,
      lastVideoAt: extreme(a.lastAt, "max"),
      lastWorkAt: null,
      nextScheduledAt: a.nextAt,
      readyCount: a.pending,
    };
    health.push({
      id: `account:${a.id}`,
      projectId: null,
      accountId: a.id,
      name: a.name,
      color: "#71717a",
      platforms: [a.platform],
      ...base,
      ...channelStatus({ ...base, createdAt: a.createdAt }),
    });
  }

  return {
    projects,
    cards,
    requests,
    activity: activityRes.rows.map(
      (r): BoardActivity => ({
        id: str(r.id),
        projectId: str(r.project_id),
        cardId: orNull(r.card_id),
        actor: str(r.actor) as BoardActivity["actor"],
        text: str(r.text),
        createdAt: str(r.created_at),
      })
    ),
    health: sortHealth(health),
  };
}

/**
 * Board for AI agents (REST and MCP): one project with its cards, or a summary of all.
 * Holds only what was typed into FlowCrisp:
 * no connected-channel data, per YouTube API Services Developer Policies III.I.15.
 */
export async function getBoardForAgents(userId: string, projectRef?: unknown) {
  const projectId = projectRef ? await requireProject(userId, projectRef) : null;
  await syncCardsWithPosts(userId);
  const [projects, cards, requests] = await Promise.all([
    readProjects(userId),
    readCards(userId, projectId),
    listRequests(userId, { project: projectId || undefined }),
  ]);
  const recent = Date.now() - 14 * 86_400_000;
  return {
    stages: BOARD_STAGE_IDS,
    projects: projects
      .filter((p) => !projectId || p.id === projectId)
      .map((p) => ({
        projectId: p.id,
        name: p.name,
        slug: p.slug,
        paused: p.paused,
        instructions: p.aiInstructions,
        postingGoal: p.postingGoal || null,
        lastWorkAt: p.lastWorkAt,
        stageCounts: Object.fromEntries(
          BOARD_STAGE_IDS.map((s) => [
            s,
            cards.filter((c) => c.projectId === p.id && c.stage === s).length,
          ])
        ),
        ...(projectId ? { cards } : {}),
        requests: requests.filter(
          (r) =>
            r.projectId === p.id &&
            (r.status === "open" || new Date(r.respondedAt || 0).getTime() >= recent)
        ),
      })),
  };
}

/** Removes the board data of a project that is being deleted. */
export async function deleteProjectBoard(userId: string, projectId: string) {
  const db = await ensureDb();
  await db.batch(
    [
      {
        sql: "UPDATE posts SET card_id = NULL WHERE user_id = ? AND card_id IN (SELECT id FROM board_cards WHERE project_id = ?)",
        args: [userId, projectId],
      },
      ...["board_cards", "board_requests", "board_activity"].map((t) => ({
        sql: `DELETE FROM ${t} WHERE project_id = ? AND user_id = ?`,
        args: [projectId, userId],
      })),
    ],
    "write"
  );
}
