"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown, Plus, Search, X } from "lucide-react";

export interface PickerRow {
  value: string;
  label: string;
  /** Dot before the label. */
  color?: string;
  /** Small text at the end of the row: a count, or a tag such as "YT". */
  note?: string | number;
}

const PLATFORM_TAG: Record<string, string> = { youtube: "YT", instagram: "IG", facebook: "FB" };
export const platformTag = (platform: string) => PLATFORM_TAG[platform] || platform;

/** A connected account as a row of the list. */
export const accountRow = (a: {
  id: string;
  platform: string;
  fullname: string;
  username: string;
}): PickerRow => ({
  value: a.id,
  label: a.fullname || a.username,
  note: platformTag(a.platform),
});

/** Above this many choices the list gets a search box and a second column. */
const LONG_LIST = 8;
const PANEL_GAP = 6;
const SCREEN_EDGE = 12;

/**
 * Choosing one of many projects, accounts or channels: a small button that opens
 * a compact A to Z list, as a bottom sheet on phones and a popover on larger
 * screens. Use it instead of a row of chips or a <select>, which both fill the
 * whole phone screen once there are many choices.
 */
export function CompactPicker({
  items,
  noun,
  value,
  onChange,
  label,
  first,
  last,
  onNew,
  showNote = true,
  keepOrder = false,
  disabled,
  id,
  className = "",
}: {
  items: PickerRow[];
  /** What the list holds, in the plural: "projects", "accounts". */
  noun: string;
  value: string;
  onChange: (value: string) => void;
  /** Says what is being chosen; read out on the button and shown on the list. */
  label: string;
  /** Choice above the others, such as "All Projects". */
  first?: PickerRow;
  /** Choice below the others, such as "Unassigned". */
  last?: PickerRow;
  /** Adds a button for making a new one. */
  onNew?: { label: string; run: () => void };
  /** Show the note of the chosen row on the button too. */
  showNote?: boolean;
  /** Keep the given order instead of A to Z, for a short list with its own order. */
  keepOrder?: boolean;
  disabled?: boolean;
  id?: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [place, setPlace] = useState<React.CSSProperties | null>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const long = items.length > LONG_LIST;
  const q = query.trim().toLowerCase();
  const sorted = keepOrder
    ? items
    : [...items].sort((a, b) => a.label.localeCompare(b.label, undefined, { sensitivity: "base", numeric: true }));
  const found = q ? sorted.filter((r) => r.label.toLowerCase().includes(q)) : sorted;
  const two = long && found.length > 1;
  const current = [first, ...sorted, last].find((r) => r?.value === value);

  const close = (refocus = true) => {
    setOpen(false);
    setQuery("");
    if (refocus) buttonRef.current?.focus();
  };
  const choose = (next: string) => {
    close();
    if (next !== value) onChange(next);
  };

  // Phones get a bottom sheet from CSS; larger screens a popover at the button.
  useLayoutEffect(() => {
    if (!open) return;
    const measure = () => {
      const button = buttonRef.current;
      const panel = panelRef.current;
      if (!button || !panel) return;
      if (window.innerWidth < 640) return setPlace(null);
      const at = button.getBoundingClientRect();
      const width = panel.offsetWidth;
      const below = window.innerHeight - at.bottom - PANEL_GAP - SCREEN_EDGE;
      const above = at.top - PANEL_GAP - SCREEN_EDGE;
      const up = below < Math.min(panel.scrollHeight, 320) && above > below;
      setPlace({
        left: Math.max(SCREEN_EDGE, Math.min(at.left, window.innerWidth - width - SCREEN_EDGE)),
        maxHeight: Math.min(440, up ? above : below),
        ...(up ? { bottom: window.innerHeight - at.top + PANEL_GAP } : { top: at.bottom + PANEL_GAP }),
      });
    };
    measure();
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, true);
    return () => {
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", measure, true);
    };
  }, [open]);

  // Start on the chosen row. The search box is not focused, so that the
  // keyboard of a phone does not cover the list; typing a letter goes there.
  useEffect(() => {
    if (!open) return;
    const panel = panelRef.current;
    const start =
      panel?.querySelector<HTMLElement>('[role="option"][aria-selected="true"]') ??
      panel?.querySelector<HTMLElement>('[role="option"]');
    start?.focus({ preventScroll: true });
    start?.scrollIntoView({ block: "nearest" });
  }, [open]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    // The list can sit inside a dialog that also listens for Escape.
    e.stopPropagation();
    const panel = panelRef.current;
    const options = Array.from(panel?.querySelectorAll<HTMLElement>('[role="option"]') ?? []);
    const at = options.indexOf(document.activeElement as HTMLElement);
    const search = panel?.querySelector<HTMLInputElement>("input");
    const typing = document.activeElement === search;
    const go = (i: number) => {
      e.preventDefault();
      options[Math.max(0, Math.min(options.length - 1, i))]?.focus();
    };
    if (e.key === "Escape") {
      e.preventDefault();
      close();
    } else if (e.key === "Tab") {
      e.preventDefault();
      const stops = Array.from(
        panel?.querySelectorAll<HTMLElement>('input, button:not([role="option"]), [role="option"]') ?? []
      );
      const i = stops.indexOf(document.activeElement as HTMLElement);
      stops[(i + (e.shiftKey ? -1 : 1) + stops.length) % stops.length]?.focus();
    } else if (e.key === "ArrowDown") go(at + 1);
    else if (e.key === "ArrowUp") go(at - 1);
    else if (e.key === "Home" && !typing) go(0);
    else if (e.key === "End" && !typing) go(options.length - 1);
    else if (e.key === "Enter" && typing) {
      e.preventDefault();
      if (q && found[0]) choose(found[0].value);
    } else if (search && !typing && e.key.length === 1 && e.key !== " " && !e.ctrlKey && !e.metaKey && !e.altKey) {
      search.focus();
    }
  };

  const row = (r: PickerRow) => {
    const on = r.value === value;
    return (
      <button
        key={r.value}
        type="button"
        role="option"
        aria-selected={on}
        title={r.label}
        onClick={() => choose(r.value)}
        className={`flex min-h-10 w-full min-w-0 items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs font-medium transition focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 sm:min-h-8 ${
          on ? "bg-indigo-500/20 text-indigo-100" : "text-zinc-200 hover:bg-zinc-850"
        }`}
      >
        {r.color && <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: r.color }} />}
        <span className="min-w-0 flex-1 truncate">{r.label}</span>
        {on ? (
          <Check className="h-3.5 w-3.5 shrink-0" />
        ) : (
          r.note !== undefined && <span className="shrink-0 text-2xs text-zinc-500">{r.note}</span>
        )}
      </button>
    );
  };

  return (
    <>
      <button
        ref={buttonRef}
        id={id}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`${label}: ${current?.label ?? "Choose"}`}
        onClick={() => setOpen(true)}
        className={`inline-flex min-w-0 items-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-900 font-medium text-zinc-200 transition hover:bg-zinc-850 disabled:opacity-60 ${
          className || "px-3 py-1.5 text-xs"
        }`}
      >
        {current?.color && (
          <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: current.color }} />
        )}
        <span className="min-w-0 flex-1 truncate text-left">{current?.label ?? "Choose"}</span>
        {showNote && current?.note !== undefined && (
          <span className="shrink-0 text-2xs text-zinc-500">{current.note}</span>
        )}
        <ChevronDown className="h-3.5 w-3.5 shrink-0 text-zinc-500" />
      </button>

      {open &&
        createPortal(
          <div
            className="fixed inset-0 z-[60] bg-black/40 sm:bg-transparent"
            onClick={(e) => {
              e.stopPropagation();
              if (e.target === e.currentTarget) close();
            }}
          >
            <div
              ref={panelRef}
              onKeyDown={onKeyDown}
              style={place ?? undefined}
              className={`fixed inset-x-0 bottom-0 flex max-h-[75dvh] flex-col rounded-t-2xl border border-zinc-800 bg-zinc-900 pb-[env(safe-area-inset-bottom)] shadow-2xl sm:inset-x-auto sm:bottom-auto sm:rounded-xl ${
                long ? "sm:w-[420px]" : "sm:w-64"
              }`}
            >
              <div className="flex items-center gap-2 border-b border-zinc-800 px-3 py-2">
                {long ? (
                  <label className="flex min-w-0 flex-1 items-center gap-2">
                    <Search className="h-4 w-4 shrink-0 text-zinc-500" />
                    <input
                      type="text"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder={`Search ${noun}`}
                      aria-label={`Search ${noun}`}
                      className="min-w-0 flex-1 bg-transparent py-0.5 text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none"
                    />
                  </label>
                ) : (
                  <span className="min-w-0 flex-1 truncate text-2xs font-semibold text-zinc-400">{label}</span>
                )}
                <button
                  type="button"
                  onClick={() => close()}
                  aria-label="Close list"
                  className="shrink-0 rounded-md p-1.5 text-zinc-500 hover:bg-zinc-850 hover:text-zinc-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div
                role="listbox"
                aria-label={label}
                className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-1.5"
              >
                {first && !q && row(first)}
                {/* A to Z runs down the first column, then down the second */}
                <div
                  className={`grid gap-x-1 gap-y-0.5 ${two ? "grid-flow-col grid-cols-2" : ""}`}
                  style={two ? { gridTemplateRows: `repeat(${Math.ceil(found.length / 2)}, auto)` } : undefined}
                >
                  {found.map(row)}
                </div>
                {q && found.length === 0 && (
                  <p className="px-2.5 py-3 text-xs text-zinc-500">No {noun} with this name.</p>
                )}
                {last && !q && row(last)}
              </div>
              {onNew && (
                <div className="border-t border-zinc-800 p-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      close(false);
                      onNew.run();
                    }}
                    className="flex min-h-10 w-full items-center gap-2 rounded-lg px-2.5 text-xs font-semibold text-indigo-300 hover:bg-indigo-500/10 sm:min-h-8"
                  >
                    <Plus className="h-3.5 w-3.5" /> {onNew.label}
                  </button>
                </div>
              )}
            </div>
          </div>,
          document.body
        )}
    </>
  );
}

/** The same list for projects, with their colours and number of accounts. */
export function ProjectPicker({
  projects,
  ...rest
}: {
  projects: Array<{ id: string; name: string; color: string; accountCount?: number }>;
} & Omit<React.ComponentProps<typeof CompactPicker>, "items" | "noun">) {
  return (
    <CompactPicker
      {...rest}
      noun="projects"
      items={projects.map((p) => ({ value: p.id, label: p.name, color: p.color, note: p.accountCount }))}
    />
  );
}
