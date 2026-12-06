"use client";

import Link from "next/link";
import { Check, Clock, Globe, Loader2, MessageSquareText, Radio, Search, ShieldCheck, Sparkles, X } from "lucide-react";
import GuideView from "../GuideView";
import LiveBanner from "../LiveBanner";
import AppIcon from "../ui/AppIcon";
import type { LogItem, RunState } from "./runState";

const host = (u: string) => {
  try {
    return new URL(u).hostname.replace(/^www\./, "");
  } catch {
    return u;
  }
};

/** "developers.docusign.com/platform/go-live" for pages that came back without a title. */
const shortUrl = (u: string) => {
  try {
    const x = new URL(u);
    return `${x.hostname.replace(/^www\./, "")}${x.pathname.replace(/\/$/, "")}`;
  } catch {
    return u;
  }
};

function LogIcon({ x }: { x: LogItem }) {
  const base = "inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-xl";
  if (x.kind === "status") return <span className={`${base} btn-grad`}><Sparkles className="h-3.5 w-3.5" /></span>;
  if (x.kind === "progress") return <span className={`${base} bg-[var(--chip)] text-[var(--muted-strong)]`}><MessageSquareText className="h-3.5 w-3.5" /></span>;
  if (x.kind === "search") return <span className={`${base} bg-sky-500/15 text-sky-600 dark:text-sky-300`}><Search className="h-3.5 w-3.5" /></span>;
  if (x.error) return <span className={`${base} bg-rose-500/15 text-rose-600`}><X className="h-3.5 w-3.5" /></span>;
  if (x.done) return <span className={`${base} bg-emerald-500/15 text-emerald-600 dark:text-emerald-300`}><Check className="h-3.5 w-3.5" /></span>;
  return <span className={`${base} bg-violet-500/15 text-violet-600 dark:text-violet-300`}><Loader2 className="h-3.5 w-3.5 animate-spin" /></span>;
}

/** The live view: agent activity on the left, the guide filling in on the right. Used live and for replays. */
export default function RunView({
  query,
  state,
  elapsed,
  onRetry,
  bar,
  replayHref,
}: {
  query: string;
  state: RunState;
  elapsed: number;
  onRetry?: () => void;
  /** Extra controls in the status bar, e.g. replay speed. */
  bar?: React.ReactNode;
  replayHref?: string;
}) {
  const { log, matches, draft, guide, error } = state;
  const finished = Boolean(guide) || Boolean(error);
  const searches = log.filter((x) => x.kind === "search").length;
  const pages = log.filter((x) => x.kind === "fetch" && x.done && !x.error).length;

  return (
    <div className="space-y-6">
      {guide ? (
        <LiveBanner guide={guide} replayHref={replayHref} />
      ) : (
        <div className="glass-strong sheen flex flex-col gap-4 rounded-[28px] p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="flex items-center gap-4">
            <span className="relative">
              <AppIcon name={query} size={52} />
              {!error && (
                <span className="absolute -right-1 -top-1 flex h-3.5 w-3.5">
                  <span className="ping-soft absolute inline-flex h-full w-full rounded-full bg-emerald-400" />
                  <span className="relative inline-flex h-3.5 w-3.5 rounded-full border-2 border-white bg-emerald-500" />
                </span>
              )}
            </span>
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--muted)]">{error ? "Stopped" : "Researching live"}</p>
              <p className="truncate text-xl font-extrabold tracking-tight">{query}</p>
              <div className="mt-1.5 flex flex-wrap gap-1.5 text-xs font-semibold">
                <span className="inline-flex items-center gap-1 rounded-full bg-[var(--chip)] px-2 py-0.5 tabular-nums">
                  <Clock className="h-3 w-3" /> {elapsed}s
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-[var(--chip)] px-2 py-0.5 tabular-nums">
                  <Search className="h-3 w-3" /> {searches} searches
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-[var(--chip)] px-2 py-0.5 tabular-nums">
                  <Globe className="h-3 w-3" /> {pages} pages read
                </span>
                {matches && (
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 ${
                      matches.some((m) => m.managedOAuth) ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300" : "bg-[var(--chip)]"
                    }`}
                  >
                    <ShieldCheck className="h-3 w-3" />
                    {matches.length
                      ? `Composio: ${matches.map((m) => `${m.name} (${m.managedOAuth ? "managed" : "bring your own"})`).join(", ")}`
                      : "Not in Composio's catalog"}
                  </span>
                )}
              </div>
            </div>
          </div>
          {bar}
        </div>
      )}

      {error && (
        <div className="glass rounded-3xl p-5 text-sm">
          <p className="font-bold text-rose-700 dark:text-rose-300">{error}</p>
          <div className="mt-3 flex gap-3">
            {onRetry && (
              <button onClick={onRetry} className="btn-grad rounded-full px-4 py-2 text-xs font-bold">
                Try again
              </button>
            )}
            <Link href="/" className="rounded-full bg-[var(--chip)] px-4 py-2 text-xs font-bold text-[var(--fg)] no-underline">
              Back to the library
            </Link>
          </div>
        </div>
      )}

      {/* minmax(0,…) columns: long one-line log entries truncate instead of widening the page on phones. */}
      <div className={`grid grid-cols-[minmax(0,1fr)] gap-6 ${guide ? "" : "lg:grid-cols-[20rem_minmax(0,1fr)]"}`}>
        {!guide && (
          <aside className="glass sheen scroll-quiet h-fit min-w-0 rounded-[28px] p-4 lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)] lg:overflow-y-auto">
            <h2 className="mb-3 flex items-center gap-2 px-1 text-xs font-bold uppercase tracking-[0.14em] text-[var(--muted)]">
              <Radio className="h-3.5 w-3.5 text-[var(--accent)]" /> Agent activity
            </h2>
            <ol className="space-y-1">
              {log.map((x, i) => (
                <li key={i} className="rise flex gap-3 rounded-2xl px-1 py-1.5 text-sm">
                  <LogIcon x={x} />
                  <div className="min-w-0 flex-1 pt-0.5">
                    {x.kind === "status" && <p className="font-bold">{x.text}</p>}
                    {x.kind === "progress" && <p className="italic leading-snug text-[var(--muted-strong)]">{x.text}</p>}
                    {x.kind === "search" && (
                      <>
                        <p className="leading-snug">
                          <span className="text-[var(--muted)]">Searched </span>
                          <span className="font-semibold">{x.query}</span>
                        </p>
                        {x.results && (
                          <p className="mt-0.5 truncate text-xs text-[var(--muted)]">
                            {x.results.length} results{x.results.length ? " · " : ""}
                            {x.results.slice(0, 3).map((r) => host(r.url)).join(", ")}
                          </p>
                        )}
                        {x.error && <p className="text-xs text-rose-600">Search failed ({x.error})</p>}
                      </>
                    )}
                    {x.kind === "fetch" && (
                      <>
                        <p className="break-words leading-snug">
                          <span className="text-[var(--muted)]">{x.done ? (x.error ? "Couldn't open " : "Read ") : "Opening "}</span>
                          <span className="font-semibold">{x.title || shortUrl(x.url)}</span>
                        </p>
                        {x.title && <p className="truncate text-xs text-[var(--muted)]">{x.url}</p>}
                      </>
                    )}
                  </div>
                </li>
              ))}
              {!finished && (
                <li className="flex items-center gap-3 px-1 py-1.5 text-sm text-[var(--muted)]">
                  <span className="inline-flex h-7 w-7 items-center justify-center rounded-xl bg-[var(--chip)]">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  </span>
                  working…
                </li>
              )}
            </ol>
          </aside>
        )}

        <div className="min-w-0">
          {guide ? (
            <GuideView guide={guide} />
          ) : draft ? (
            <div>
              <p className="mb-4 inline-flex items-center gap-2 rounded-full bg-[var(--chip)] px-3 py-1 text-xs font-bold uppercase tracking-[0.14em] text-[var(--muted)]">
                <Loader2 className="h-3 w-3 animate-spin" /> Writing the guide
              </p>
              <GuideView guide={draft} draft />
            </div>
          ) : (
            !error && (
              <div className="glass sheen rounded-[32px] p-6 sm:p-8">
                <div className="flex items-center gap-4">
                  <div className="h-16 w-16 animate-pulse rounded-2xl bg-[var(--chip)]" />
                  <div className="flex-1 space-y-2">
                    <div className="h-3 w-24 animate-pulse rounded-full bg-[var(--chip)]" />
                    <div className="h-7 w-48 animate-pulse rounded-full bg-[var(--chip)]" />
                  </div>
                </div>
                <div className="mt-8 space-y-2.5">
                  <div className="h-4 w-11/12 animate-pulse rounded-full bg-[var(--chip)]" />
                  <div className="h-4 w-4/5 animate-pulse rounded-full bg-[var(--chip)]" />
                  <div className="h-4 w-2/3 animate-pulse rounded-full bg-[var(--chip)]" />
                </div>
                <div className="mt-8 grid gap-3 sm:grid-cols-2">
                  <div className="h-36 animate-pulse rounded-3xl bg-[var(--chip)]" />
                  <div className="h-36 animate-pulse rounded-3xl bg-[var(--chip)]" />
                </div>
                <p className="mt-6 text-sm text-[var(--muted)]">
                  The guide appears here as the agent writes it. It reads the provider&apos;s developer docs, review policies and
                  pricing first.
                </p>
              </div>
            )
          )}
        </div>
      </div>
    </div>
  );
}
