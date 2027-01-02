"use client";

import { useState } from "react";
import {
  ArrowRight,
  Bot,
  CalendarDays,
  ExternalLink,
  Loader2,
  PauseCircle,
  PlayCircle,
  Plus,
  Send,
  Trash2,
  X,
} from "lucide-react";
import { ProjectPicker } from "@/components/CompactPicker";
import { ChipRow, ScreenHead } from "@/components/ScreenParts";
import {
  BOARD_STAGES,
  POSTING_GOALS,
  type BoardActivity,
  type BoardCard,
  type BoardProject,
  type BoardRequest,
  type BoardStage,
  type CardFormat,
} from "@/lib/board.shared";

/** Runs one board action; resolves to true when it was saved. */
export type BoardAction = (body: Record<string, unknown>) => Promise<boolean>;

const inputCls =
  "w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-indigo-400 focus:outline-none";
const labelCls = "mb-1 block text-2xs font-semibold text-zinc-400";

const FORMATS: Array<{ id: CardFormat; label: string }> = [
  { id: "", label: "Not set" },
  { id: "short", label: "Short / Reel" },
  { id: "long", label: "Long video" },
  { id: "photo", label: "Photo" },
];

function ago(iso: string): string {
  const m = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (m < 1) return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  return h < 48 ? `${h}h ago` : `${Math.round(h / 24)}d ago`;
}

/** A planned date is a plain calendar day stored as UTC midnight; a published time is local. */
const shortDate = (iso: string, timeZone?: string) =>
  new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short", timeZone });

const ACTOR_LABEL = { user: "You", ai: "AI", system: "FlowCrisp" } as const;

function ActivityList({ items }: { items: BoardActivity[] }) {
  return (
    <ul className="space-y-1.5">
      {items.map((a) => (
        <li key={a.id} className="flex items-baseline gap-2 text-xs text-zinc-300">
          <span className="shrink-0 text-2xs font-semibold text-zinc-500 sm:w-16">
            {ACTOR_LABEL[a.actor]}
          </span>
          <span className="min-w-0 flex-1 truncate sm:whitespace-normal sm:break-words" title={a.text}>{a.text}</span>
          <span className="shrink-0 text-2xs text-zinc-500">{ago(a.createdAt)}</span>
        </li>
      ))}
    </ul>
  );
}

// ---------------------------------------------------------------------------
// Pause, posting goal and instructions of the selected project
// ---------------------------------------------------------------------------
function ProjectSettings({
  project,
  busy,
  onAction,
}: {
  project: BoardProject;
  busy: boolean;
  onAction: BoardAction;
}) {
  const [text, setText] = useState(project.aiInstructions);
  const changed = text.trim() !== project.aiInstructions;
  const save = (patch: Record<string, unknown>) =>
    onAction({ action: "project_settings", project: project.id, ...patch });

  return (
    <div className="grid gap-4 rounded-2xl border border-zinc-800 bg-zinc-900 p-4 md:grid-cols-[1fr_240px]">
      <div>
        <label htmlFor="ai-instructions" className="flex items-center gap-1.5 text-sm font-semibold text-zinc-100">
          <Bot className="h-4 w-4 text-indigo-400" /> Instructions for your AI
        </label>
        <p className="mb-2 mt-0.5 text-2xs text-zinc-500">
          Claude, ChatGPT or any connected AI reads this before it works on {project.name}.
        </p>
        <textarea
          id="ai-instructions"
          rows={3}
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={4000}
          placeholder="Example: Max 3 Shorts a day. Next topic: old forts. Never use real faces."
          className={inputCls}
        />
        {changed && (
          <button
            type="button"
            disabled={busy}
            onClick={() => save({ aiInstructions: text })}
            className="mt-2 rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            Save instructions
          </button>
        )}
      </div>
      <div className="space-y-3">
        <div>
          <label htmlFor="posting-goal" className={labelCls}>
            Posting goal
          </label>
          <select
            id="posting-goal"
            value={project.postingGoal}
            disabled={busy}
            onChange={(e) => save({ postingGoal: e.target.value })}
            className={inputCls}
          >
            <option value="">Not set</option>
            {POSTING_GOALS.map((g) => (
              <option key={g.id} value={g.id}>
                {g.label}
              </option>
            ))}
          </select>
        </div>
        <button
          type="button"
          disabled={busy}
          onClick={() => save({ paused: !project.paused })}
          className={`inline-flex w-full items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold disabled:opacity-50 ${
            project.paused
              ? "border-amber-500/50 bg-amber-500/15 text-amber-200"
              : "border-zinc-700 bg-zinc-900 text-zinc-200 hover:bg-zinc-850"
          }`}
        >
          {project.paused ? <PlayCircle className="h-4 w-4" /> : <PauseCircle className="h-4 w-4" />}
          {project.paused ? "Paused. Resume" : "Pause this project"}
        </button>
        <p className="text-2xs text-zinc-500">
          While paused, your AI cannot post here and you get no alerts. Posts already scheduled still go out.
        </p>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Card editor
// ---------------------------------------------------------------------------
function CardEditor({
  card,
  stage,
  projects,
  defaultProjectId,
  requests,
  activity,
  busy,
  onAction,
  onClose,
  onCreatePost,
}: {
  card: BoardCard | null;
  stage: BoardStage;
  projects: BoardProject[];
  defaultProjectId: string;
  requests: BoardRequest[];
  activity: BoardActivity[];
  busy: boolean;
  onAction: BoardAction;
  onClose: () => void;
  onCreatePost: (card: BoardCard) => void;
}) {
  const [form, setForm] = useState({
    project: card?.projectId || defaultProjectId,
    title: card?.title || "",
    stage: card?.stage || stage,
    stageNote: card?.stageNote || "",
    format: card?.format || ("" as CardFormat),
    dueAt: card?.dueAt ? card.dueAt.slice(0, 10) : "",
    linkUrl: card?.linkUrl || "",
    notes: card?.notes || "",
  });
  const [confirmDelete, setConfirmDelete] = useState(false);
  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await onAction({
      action: "save_card",
      ...form,
      ...(card ? { cardId: card.id } : {}),
    });
    if (ok) onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center sm:p-4"
      onClick={onClose}
    >
      <form
        role="dialog"
        aria-modal="true"
        aria-label={card ? "Edit card" : "New card"}
        onSubmit={submit}
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => e.key === "Escape" && onClose()}
        className="max-h-[92vh] w-full max-w-xl space-y-4 overflow-y-auto rounded-t-2xl border border-zinc-800 bg-zinc-900 p-5 shadow-2xl sm:rounded-2xl"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-zinc-100">{card ? "Edit card" : "New card"}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-lg border border-zinc-800 p-1.5 text-zinc-400 hover:bg-zinc-850"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {requests.map((r) => (
          <p
            key={r.id}
            className="rounded-lg border border-sky-500/30 bg-sky-500/10 px-3 py-2 text-xs text-sky-200"
          >
            Waiting for you: {r.title}
          </p>
        ))}

        <div>
          <label htmlFor="card-title" className={labelCls}>
            Title
          </label>
          <input
            id="card-title"
            autoFocus
            required
            maxLength={200}
            value={form.title}
            onChange={(e) => set({ title: e.target.value })}
            placeholder="What is this video about?"
            className={inputCls}
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="card-project" className={labelCls}>
              Project
            </label>
            <ProjectPicker
              id="card-project"
              label="Project"
              projects={projects}
              value={form.project}
              disabled={Boolean(card)}
              onChange={(project) => set({ project })}
              className="w-full px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="card-stage" className={labelCls}>
              Stage
            </label>
            <select
              id="card-stage"
              value={form.stage}
              onChange={(e) => set({ stage: e.target.value as BoardStage })}
              className={inputCls}
            >
              {BOARD_STAGES.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="card-note" className={labelCls}>
              Progress note (shown on the card)
            </label>
            <input
              id="card-note"
              maxLength={120}
              value={form.stageNote}
              onChange={(e) => set({ stageNote: e.target.value })}
              placeholder="Voice done, editing left"
              className={inputCls}
            />
          </div>
          <div>
            <label htmlFor="card-due" className={labelCls}>
              Planned date
            </label>
            <input
              id="card-due"
              type="date"
              value={form.dueAt}
              onChange={(e) => set({ dueAt: e.target.value })}
              className={inputCls}
            />
          </div>
          <div>
            <label htmlFor="card-format" className={labelCls}>
              Format
            </label>
            <select
              id="card-format"
              value={form.format}
              onChange={(e) => set({ format: e.target.value as CardFormat })}
              className={inputCls}
            >
              {FORMATS.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="card-link" className={labelCls}>
              Link (script, preview or video)
            </label>
            <input
              id="card-link"
              type="url"
              value={form.linkUrl}
              onChange={(e) => set({ linkUrl: e.target.value })}
              placeholder="https://"
              className={inputCls}
            />
          </div>
        </div>

        <div>
          <label htmlFor="card-notes" className={labelCls}>
            Notes
          </label>
          <textarea
            id="card-notes"
            rows={3}
            maxLength={5000}
            value={form.notes}
            onChange={(e) => set({ notes: e.target.value })}
            className={inputCls}
          />
        </div>

        {activity.length > 0 && (
          <div>
            <p className={labelCls}>History</p>
            <ActivityList items={activity.slice(0, 8)} />
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2 border-t border-zinc-800 pt-4">
          <button
            type="submit"
            disabled={busy || !form.title.trim()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            {card ? "Save" : "Add card"}
          </button>
          {card && card.stage !== "published" && (
            <button
              type="button"
              onClick={() => onCreatePost(card)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-500/40 bg-indigo-500/15 px-3.5 py-2 text-xs font-semibold text-indigo-200 hover:bg-indigo-500/25"
            >
              <Send className="h-3.5 w-3.5" /> Create post from this card
            </button>
          )}
          {card && (
            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                if (!confirmDelete) return setConfirmDelete(true);
                if (await onAction({ action: "delete_card", id: card.id })) onClose();
              }}
              className="ml-auto inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold text-red-300 hover:bg-red-500/10 disabled:opacity-50"
            >
              <Trash2 className="h-3.5 w-3.5" /> {confirmDelete ? "Yes, delete it" : "Delete"}
            </button>
          )}
        </div>
      </form>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Board
// ---------------------------------------------------------------------------
export default function ContentBoardPanel({
  projects,
  cards,
  requests,
  activity,
  activeProject,
  loading,
  busy,
  onAction,
  onCreatePost,
  onNewProject,
}: {
  projects: BoardProject[];
  cards: BoardCard[];
  requests: BoardRequest[];
  activity: BoardActivity[];
  /** "all", "none" or a project id */
  activeProject: string;
  loading: boolean;
  busy: boolean;
  onAction: BoardAction;
  onCreatePost: (card: BoardCard) => void;
  onNewProject: () => void;
}) {
  const [editor, setEditor] = useState<{ card: BoardCard | null; stage: BoardStage } | null>(null);
  const [allUpdates, setAllUpdates] = useState(false);
  const [mobileStage, setMobileStage] = useState<BoardStage>("idea");
  const [dragId, setDragId] = useState<string | null>(null);
  const [overStage, setOverStage] = useState<BoardStage | null>(null);

  const selected = projects.find((p) => p.id === activeProject) || null;
  const inScope = (projectId: string) => !selected || projectId === selected.id;
  const shown = cards.filter((c) => inScope(c.projectId));
  const projectById = new Map(projects.map((p) => [p.id, p]));
  const updates = activity.filter((a) => inScope(a.projectId)).slice(0, 12);

  const move = (card: BoardCard, stage: BoardStage) => {
    if (card.stage !== stage) onAction({ action: "save_card", cardId: card.id, stage });
  };

  if (!loading && projects.length === 0) {
    return (
      <div className="space-y-4 rounded-2xl border border-dashed border-zinc-700 bg-zinc-900 p-10 text-center">
        <h2 className="text-xl font-bold text-zinc-100">Content Board</h2>
        <p className="mx-auto max-w-md text-sm text-zinc-400">
          Follow every video from idea to published. Create a project for your channel first, then add cards to it.
        </p>
        <button
          type="button"
          onClick={onNewProject}
          className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
        >
          <Plus className="h-3.5 w-3.5" /> Create a project
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-3 sm:space-y-5">
      <ScreenHead
        title="Content Board"
        text="Every video from idea to published. Cards move to Published on their own when the post goes live."
      >
        <button
          type="button"
          onClick={() => setEditor({ card: null, stage: "idea" })}
          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 sm:flex-none"
        >
          <Plus className="h-3.5 w-3.5" /> Add card
        </button>
      </ScreenHead>

      {selected ? (
        <ProjectSettings
          key={`${selected.id}:${selected.aiInstructions}`}
          project={selected}
          busy={busy}
          onAction={onAction}
        />
      ) : (
        <p className="text-2xs text-zinc-500">
          Pick one project above to pause it, set its goal or instruct your AI.
        </p>
      )}

      {/* Phone: one stage at a time */}
      <div className="lg:hidden">
        <ChipRow>
        {BOARD_STAGES.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => setMobileStage(s.id)}
            className={`shrink-0 rounded-full border px-3 py-1 text-xs font-medium ${
              mobileStage === s.id
                ? "border-indigo-600 bg-indigo-600 text-white"
                : "border-zinc-800 bg-zinc-900 text-zinc-400"
            }`}
          >
            {s.label} {shown.filter((c) => c.stage === s.id).length}
          </button>
        ))}
        </ChipRow>
      </div>

      <div className="grid gap-2.5 lg:grid-cols-6">
        {BOARD_STAGES.map((s, i) => {
          const list = shown.filter((c) => c.stage === s.id);
          const next = BOARD_STAGES[i + 1];
          return (
            <section
              key={s.id}
              aria-label={s.label}
              onDragOver={(e) => {
                e.preventDefault();
                setOverStage(s.id);
              }}
              onDrop={() => {
                const card = shown.find((c) => c.id === dragId);
                setDragId(null);
                setOverStage(null);
                if (card) move(card, s.id);
              }}
              className={`min-w-0 rounded-2xl border p-2 lg:block lg:min-h-64 ${
                mobileStage === s.id ? "block" : "hidden"
              } ${
                dragId && overStage === s.id
                  ? "border-indigo-400 bg-indigo-500/10"
                  : "border-zinc-800 bg-zinc-850/60"
              }`}
            >
              <div className="flex items-center justify-between px-1.5 pb-2 pt-1">
                <h3 className="text-xs font-bold text-zinc-200">
                  {s.label} <span className="font-medium text-zinc-500">{list.length}</span>
                </h3>
                <button
                  type="button"
                  onClick={() => setEditor({ card: null, stage: s.id })}
                  aria-label={`Add a card to ${s.label}`}
                  className="rounded-md p-1 text-zinc-500 hover:bg-zinc-800 hover:text-zinc-100"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="space-y-2">
                {list.slice(0, 40).map((c) => {
                  const project = projectById.get(c.projectId);
                  const waiting = requests.some((r) => r.cardId === c.id);
                  const date = c.stage === "published" ? c.publishedAt : c.dueAt;
                  const late =
                    c.stage !== "published" && c.dueAt && new Date(c.dueAt).getTime() < Date.now() - 86_400_000;
                  return (
                    <article
                      key={c.id}
                      draggable
                      onDragStart={() => setDragId(c.id)}
                      onDragEnd={() => {
                        setDragId(null);
                        setOverStage(null);
                      }}
                      className={`group rounded-xl border border-zinc-800 bg-zinc-900 p-2.5 shadow-sm transition hover:border-zinc-700 ${
                        dragId === c.id ? "opacity-50" : ""
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setEditor({ card: c, stage: c.stage })}
                        className="block w-full text-left"
                      >
                        {!selected && project && (
                          <span className="mb-1 flex items-center gap-1.5 text-3xs font-medium text-zinc-500">
                            <span
                              className="h-1.5 w-1.5 shrink-0 rounded-full"
                              style={{ backgroundColor: project.color }}
                            />
                            <span className="truncate">{project.name}</span>
                          </span>
                        )}
                        <span className="line-clamp-3 break-words text-xs font-semibold text-zinc-100">
                          {c.title}
                        </span>
                        {c.stageNote && (
                          <span className="mt-1.5 inline-block rounded-md bg-zinc-850 px-1.5 py-0.5 text-3xs text-zinc-400">
                            {c.stageNote}
                          </span>
                        )}
                        {waiting && (
                          <span className="mt-1.5 block text-3xs font-semibold text-sky-300">
                            Waiting for you
                          </span>
                        )}
                      </button>
                      <div className="mt-1.5 flex min-h-6 items-center gap-2 text-3xs text-zinc-500">
                        {date && (
                          <span className={`inline-flex items-center gap-1 ${late ? "font-semibold text-red-300" : ""}`}>
                            <CalendarDays className="h-3 w-3" /> {shortDate(date, c.stage === "published" ? undefined : "UTC")}
                          </span>
                        )}
                        {c.linkUrl && (
                          <a
                            href={c.linkUrl}
                            target="_blank"
                            rel="noreferrer"
                            aria-label="Open link"
                            className="text-indigo-400 hover:text-indigo-200"
                          >
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                        {next && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => move(c, next.id)}
                            title={`Move to ${next.label}`}
                            aria-label={`Move to ${next.label}`}
                            className="ml-auto rounded-md border border-zinc-800 p-1 text-zinc-400 hover:bg-zinc-850 hover:text-zinc-100 disabled:opacity-40"
                          >
                            <ArrowRight className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })}
                {list.length > 40 && (
                  <p className="px-1.5 text-3xs text-zinc-500">
                    {list.length - 40} more. Pick a project above to see fewer cards.
                  </p>
                )}
                {list.length === 0 && (
                  <p className="px-1.5 py-4 text-center text-2xs text-zinc-500">
                    {loading ? "Loading..." : "Empty"}
                  </p>
                )}
              </div>
            </section>
          );
        })}
      </div>

      {updates.length > 0 && (
        <div className="rounded-xl border border-zinc-800 bg-zinc-900 p-3 sm:p-4">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="text-sm font-bold text-zinc-100">Latest updates</h3>
            {updates.length > 5 && (
              <button
                type="button"
                onClick={() => setAllUpdates((v) => !v)}
                className="text-2xs font-semibold text-indigo-300 hover:text-indigo-200"
              >
                {allUpdates ? "Show fewer" : `Show all ${updates.length}`}
              </button>
            )}
          </div>
          <ActivityList items={allUpdates ? updates : updates.slice(0, 5)} />
        </div>
      )}

      {editor && (
        <CardEditor
          card={editor.card}
          stage={editor.stage}
          projects={projects}
          defaultProjectId={selected?.id || projects[0]?.id || ""}
          requests={editor.card ? requests.filter((r) => r.cardId === editor.card!.id) : []}
          activity={editor.card ? activity.filter((a) => a.cardId === editor.card!.id) : []}
          busy={busy}
          onAction={onAction}
          onClose={() => setEditor(null)}
          onCreatePost={(c) => {
            setEditor(null);
            onCreatePost(c);
          }}
        />
      )}
    </div>
  );
}
