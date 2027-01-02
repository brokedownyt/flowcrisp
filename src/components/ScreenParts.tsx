import type { ReactNode } from "react";

/**
 * Top of a screen: its name, one line about it, and its buttons. Phones show
 * only the buttons, because the bar above already names the screen.
 */
export function ScreenHead({
  title,
  text,
  children,
  phone = true,
}: {
  title: string;
  text?: ReactNode;
  children?: ReactNode;
  /** false: the buttons are only for larger screens. */
  phone?: boolean;
}) {
  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-x-4 gap-y-2 ${phone && children ? "" : "max-sm:sr-only"}`}
    >
      <div className="sr-only min-w-0 sm:not-sr-only sm:flex-1">
        <h2 className="text-2xl font-bold tracking-tight text-zinc-100">{title}</h2>
        {text && <p className="text-xs text-zinc-400">{text}</p>}
      </div>
      {children && <div className="flex w-full flex-wrap items-center gap-1.5 sm:w-auto">{children}</div>}
    </div>
  );
}

export interface Stat {
  label: string;
  value: ReactNode;
  /** Shown on larger screens; on phones it is the tooltip. */
  hint?: string;
  /** Text colour class, only for a number that asks for attention. */
  tone?: string;
  onClick?: () => void;
}

/** A few numbers side by side in one strip, in place of a card for each. */
export function StatStrip({ items }: { items: Stat[] }) {
  return (
    <div
      className="grid divide-x divide-zinc-800 overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900"
      style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}
    >
      {items.map((s) => {
        const body = (
          <>
            <span className="block truncate text-3xs font-medium text-zinc-500 sm:text-2xs">{s.label}</span>
            <span
              className={`block truncate text-base font-bold tabular-nums sm:text-xl ${s.tone || "text-zinc-100"}`}
            >
              {s.value}
            </span>
            {s.hint && <span className="hidden truncate text-2xs text-zinc-500 sm:block">{s.hint}</span>}
          </>
        );
        const cls = "min-w-0 px-2 py-2 text-left sm:px-4 sm:py-3";
        return s.onClick ? (
          <button
            key={s.label}
            type="button"
            title={s.hint}
            onClick={s.onClick}
            className={`${cls} transition hover:bg-zinc-850`}
          >
            {body}
          </button>
        ) : (
          <div key={s.label} title={s.hint} className={cls}>
            {body}
          </div>
        );
      })}
    </div>
  );
}

/** Chips on one line; on phones the line scrolls sideways instead of wrapping. */
export function ChipRow({ children }: { children: ReactNode }) {
  return (
    <div className="no-scrollbar -mx-4 flex items-center gap-1.5 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">
      {children}
    </div>
  );
}

/** 1,204,000 as 1.2M, so that a number fits in a strip. */
export const shortCount = (n: number) =>
  new Intl.NumberFormat("en", { notation: n >= 10_000 ? "compact" : "standard", maximumFractionDigits: 1 }).format(n);

/** "4 Jan, 11:15 AM"; the year only when it is not this one. */
export const shortWhen = (iso: string) => {
  const d = new Date(iso);
  return d.toLocaleString(undefined, {
    day: "numeric",
    month: "short",
    ...(d.getFullYear() === new Date().getFullYear() ? {} : { year: "numeric" }),
    hour: "numeric",
    minute: "2-digit",
  });
};

/** One video or post with its counts on two lines. The whole row opens it. */
export function MediaRow({
  href,
  thumb,
  wide,
  title,
  note,
  views,
  likes,
  comments,
}: {
  href: string;
  thumb?: string | null;
  /** 16:9 cover instead of a square one. */
  wide?: boolean;
  title: string;
  note: string;
  views: number | null;
  likes: number;
  comments: number;
}) {
  const count = (n: number | null, label: string) => (
    <span className="whitespace-nowrap sm:w-20 sm:text-right">
      <span className="font-semibold tabular-nums text-zinc-100">{n == null ? "–" : n.toLocaleString()}</span>{" "}
      <span className="text-3xs text-zinc-500 sm:block">{label}</span>
    </span>
  );
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="flex items-center gap-2.5 px-3 py-2 transition hover:bg-zinc-850 sm:px-4"
    >
      {thumb && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={thumb}
          alt=""
          className={`h-10 shrink-0 rounded-md border border-zinc-800 object-cover ${wide ? "w-[4.5rem]" : "w-10"}`}
        />
      )}
      <span className="min-w-0 flex-1 sm:flex sm:items-center sm:gap-4">
        <span className="block min-w-0 sm:flex-1">
          <span className="block truncate text-xs font-semibold text-zinc-100 sm:text-sm">{title}</span>
          <span className="hidden text-2xs text-zinc-500 sm:block">{note}</span>
        </span>
        <span className="flex gap-x-3 overflow-hidden text-2xs sm:text-xs">
          {count(views, "views")}
          {count(likes, "likes")}
          {count(comments, "comments")}
        </span>
      </span>
    </a>
  );
}
