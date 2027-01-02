"use client";

import { useState } from "react";
import { Check, CheckCircle2, ExternalLink, ListTodo, Loader2, MessageCircle, Play, RotateCcw } from "lucide-react";
import { ProjectPicker } from "@/components/CompactPicker";
import { ScreenHead } from "@/components/ScreenParts";
import type { BoardAction } from "@/components/ContentBoardPanel";
import type { BoardProject, BoardRequest } from "@/lib/board.shared";

export interface WaitingPost {
  id: string;
  accountId: string;
  platform: string;
  text: string;
  target?: { title?: string };
  scheduledTime: string | null;
  errorMessage: string | null;
}

const PLATFORM: Record<string, string> = {
  youtube: "YouTube",
  instagram: "Instagram",
  facebook: "Facebook",
};

const rowCls = "rounded-xl border border-zinc-800 bg-zinc-900 p-3";
const primaryBtn =
  "inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50";
const quietBtn =
  "inline-flex items-center gap-1 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-semibold text-zinc-200 hover:bg-zinc-850 disabled:opacity-50";

function when(iso: string): string {
  return new Date(iso).toLocaleString(undefined, {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
}

function RequestRow({
  request,
  project,
  busy,
  onAction,
}: {
  request: BoardRequest;
  project?: BoardProject;
  busy: boolean;
  onAction: BoardAction;
}) {
  const [changing, setChanging] = useState(false);
  const [note, setNote] = useState("");
  const answer = (status: string) =>
    onAction({ action: "answer_request", id: request.id, status, note });
  // The one who asked cannot read answers from here, so no button may look like an answer
  const elsewhere = Boolean(request.answerIn || request.answerUrl);

  return (
    <div className={rowCls}>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-1">
          <ProjectLine project={project} extra={request.cardTitle || undefined} />
          <p className="text-sm font-semibold text-zinc-100">{request.title}</p>
          {request.detail && (
            <p className="whitespace-pre-wrap text-xs text-zinc-400">{request.detail}</p>
          )}
          {request.linkUrl && (
            <a
              href={request.linkUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-300 hover:text-indigo-200"
            >
              <ExternalLink className="h-3.5 w-3.5" /> Open to check
            </a>
          )}
          {elsewhere && (
            <p className="text-2xs text-zinc-500">
              {request.answerIn ? `Waits for your answer in: ${request.answerIn}` : "Waits for your answer in its chat"}
            </p>
          )}
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-1.5">
          {elsewhere ? (
            request.answerUrl && (
              <a href={request.answerUrl} target="_blank" rel="noreferrer" className={primaryBtn}>
                <MessageCircle className="h-3.5 w-3.5" /> Answer in chat
              </a>
            )
          ) : request.kind === "approval" ? (
            <>
              <button type="button" disabled={busy} onClick={() => answer("approved")} className={primaryBtn}>
                <Check className="h-3.5 w-3.5" /> Approve
              </button>
              <button type="button" disabled={busy} onClick={() => setChanging((v) => !v)} className={quietBtn}>
                Changes
              </button>
            </>
          ) : (
            <button type="button" disabled={busy} onClick={() => answer("done")} className={primaryBtn}>
              <Check className="h-3.5 w-3.5" /> Done
            </button>
          )}
          <button
            type="button"
            disabled={busy}
            onClick={() => answer("dismissed")}
            title={elsewhere ? "Only takes it off this list. It does not answer the chat." : undefined}
            className="px-2 py-1.5 text-xs font-medium text-zinc-500 hover:text-zinc-200"
          >
            {elsewhere ? "Hide" : "Remove"}
          </button>
        </div>
      </div>
      {changing && (
        <form
          className="mt-3 flex flex-col gap-2 sm:flex-row"
          onSubmit={(e) => {
            e.preventDefault();
            answer("changes");
          }}
        >
          <input
            autoFocus
            required
            maxLength={1000}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="What should change?"
            aria-label="What should change?"
            className="min-w-0 flex-1 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-500"
          />
          <button
            type="submit"
            disabled={busy}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            Send
          </button>
        </form>
      )}
    </div>
  );
}

function ProjectLine({ project, extra }: { project?: { name: string; color: string }; extra?: string }) {
  if (!project && !extra) return null;
  return (
    <p className="flex min-w-0 items-center gap-1.5 text-2xs text-zinc-500">
      {project && (
        <>
          <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: project.color }} />
          <span className="font-semibold text-zinc-300">{project.name}</span>
        </>
      )}
      {extra && <span className="truncate">{extra}</span>}
    </p>
  );
}

export default function NeedsYouPanel<P extends WaitingPost>({
  projects,
  requests,
  pendingPosts,
  failedPosts,
  projectOfAccount,
  defaultProjectId,
  publishingIds,
  busy,
  onAction,
  onApprovePosts,
  onRetryPost,
  onOpenQueue,
}: {
  projects: BoardProject[];
  requests: BoardRequest[];
  pendingPosts: P[];
  failedPosts: P[];
  projectOfAccount: (accountId: string) => { name: string; color: string } | undefined;
  defaultProjectId: string;
  publishingIds: Record<string, string>;
  busy: boolean;
  onAction: BoardAction;
  onApprovePosts: (posts: P[], publishNow: boolean) => void;
  onRetryPost: (post: P) => void;
  onOpenQueue: () => void;
}) {
  const [todo, setTodo] = useState("");
  const [todoProject, setTodoProject] = useState("");
  const todoTarget = todoProject || defaultProjectId || projects[0]?.id || "";

  // One video for several platforms is one decision
  const groups = new Map<string, P[]>();
  for (const p of pendingPosts) {
    const key = [
      projectOfAccount(p.accountId)?.name,
      (p.target?.title || p.text).trim().slice(0, 80).toLowerCase(),
      p.scheduledTime,
    ].join("|");
    groups.set(key, [...(groups.get(key) || []), p]);
  }
  const empty = requests.length + groups.size + failedPosts.length === 0;

  return (
    <div className="space-y-4 sm:space-y-6">
      <ScreenHead title="Needs You" text="Everything that waits for your answer, in one list." />

      {empty && (
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-10 text-center">
          <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-400" />
          <p className="mt-2 text-sm font-semibold text-zinc-100">Nothing waits for you</p>
          <p className="text-xs text-zinc-500">Approvals, to-dos and failed posts will appear here.</p>
        </div>
      )}

      {requests.length > 0 && (
        <section className="space-y-2">
          <h3 className="text-sm font-bold text-zinc-100">Approvals and to-dos ({requests.length})</h3>
          {requests.map((r) => (
            <RequestRow
              key={r.id}
              request={r}
              project={projects.find((p) => p.id === r.projectId)}
              busy={busy}
              onAction={onAction}
            />
          ))}
        </section>
      )}

      {failedPosts.length > 0 && (
        <section className="space-y-2">
          <h3 className="text-sm font-bold text-zinc-100">Posts that failed ({failedPosts.length})</h3>
          {failedPosts.map((p) => (
            <div key={p.id} className={`${rowCls} flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between`}>
              <div className="min-w-0 space-y-1">
                <ProjectLine project={projectOfAccount(p.accountId)} extra={PLATFORM[p.platform] || p.platform} />
                <p className="truncate text-sm font-semibold text-zinc-100">{p.target?.title || p.text}</p>
                {p.errorMessage && <p className="line-clamp-2 text-xs text-red-300">{p.errorMessage}</p>}
              </div>
              <button
                type="button"
                disabled={Boolean(publishingIds[p.id])}
                onClick={() => onRetryPost(p)}
                className={`${quietBtn} shrink-0 self-start`}
              >
                {publishingIds[p.id] ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <RotateCcw className="h-3.5 w-3.5" />
                )}
                Try again
              </button>
            </div>
          ))}
        </section>
      )}

      {groups.size > 0 && (
        <section className="space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-zinc-100">Posts to approve ({groups.size})</h3>
            <button
              type="button"
              onClick={onOpenQueue}
              className="text-xs font-semibold text-indigo-300 hover:text-indigo-200"
            >
              Edit in Posts Queue
            </button>
          </div>
          {[...groups.entries()].map(([key, posts]) => {
            const first = posts[0];
            const working = posts.some((p) => publishingIds[p.id]);
            return (
              <div key={key} className={`${rowCls} flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between`}>
                <div className="min-w-0 space-y-1">
                  <ProjectLine
                    project={projectOfAccount(first.accountId)}
                    extra={[...new Set(posts.map((p) => PLATFORM[p.platform] || p.platform))].join(", ")}
                  />
                  <p className="truncate text-sm font-semibold text-zinc-100">
                    {first.target?.title || first.text || "Draft"}
                  </p>
                  <p className="text-xs text-zinc-500">
                    {first.scheduledTime ? `Planned for ${when(first.scheduledTime)}` : "No time set"}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    disabled={working}
                    onClick={() => onApprovePosts(posts, false)}
                    className={primaryBtn}
                  >
                    {working ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
                    Approve
                  </button>
                  <button
                    type="button"
                    disabled={working}
                    onClick={() => onApprovePosts(posts, true)}
                    className={quietBtn}
                  >
                    <Play className="h-3 w-3" /> Post now
                  </button>
                </div>
              </div>
            );
          })}
        </section>
      )}

      {projects.length > 0 && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const ok = await onAction({
              action: "create_request",
              kind: "todo",
              project: todoTarget,
              title: todo,
            });
            if (ok) setTodo("");
          }}
          className="flex flex-wrap items-center gap-2 rounded-xl border border-dashed border-zinc-700 p-2.5"
        >
          <ListTodo className="hidden h-4 w-4 shrink-0 text-zinc-500 sm:block" />
          <input
            required
            maxLength={200}
            value={todo}
            onChange={(e) => setTodo(e.target.value)}
            placeholder="Add a to-do for yourself"
            aria-label="New to-do"
            className="w-full min-w-0 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-500 sm:w-auto sm:flex-1"
          />
          <ProjectPicker
            label="Project of the to-do"
            projects={projects}
            value={todoTarget}
            onChange={setTodoProject}
            className="min-w-0 flex-1 px-3 py-2 text-xs sm:w-48 sm:flex-none"
          />
          <button type="submit" disabled={busy || !todo.trim()} className={`${quietBtn} justify-center py-2`}>
            Add
          </button>
        </form>
      )}
    </div>
  );
}
