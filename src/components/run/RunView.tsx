"use client";

import Link from "next/link";
import GuideView from "../GuideView";
import LiveBanner from "../LiveBanner";
import type { RunState } from "./runState";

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
  /** Replaces the status line, e.g. replay controls. */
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
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[var(--card)] px-4 py-3 ring-1 ring-[var(--line)]">
          <p className="text-sm">
            {!error && <span className="pulse-dot mr-2 inline-block h-2 w-2 rounded-full bg-emerald-500 align-middle" />}
            <strong>{error ? "Stopped" : "Researching"}</strong> “{query}” · {elapsed}s · {searches} searches · {pages} pages opened
          </p>
          {bar}
          {matches && !bar && (
            <p className="text-xs text-[var(--muted)]">
              {matches.length
                ? `Composio catalog: ${matches.map((m) => `${m.name} (${m.managedOAuth ? "managed OAuth" : "bring your own"})`).join(", ")}`
                : "Not in Composio's OAuth catalog"}
            </p>
          )}
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-red-300 bg-red-50 p-4 text-sm text-red-900 dark:border-red-900 dark:bg-red-950 dark:text-red-200">
          <p>{error}</p>
          <div className="mt-2 flex gap-4">
            {onRetry && (
              <button onClick={onRetry} className="font-medium underline underline-offset-2">
                Try again
              </button>
            )}
            <Link href="/">Back to the library</Link>
          </div>
        </div>
      )}

      <div className={`grid gap-8 ${guide ? "" : "lg:grid-cols-[18rem_1fr]"}`}>
        {!guide && (
          <aside className="lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto">
            <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">Agent activity</h2>
            <ol className="space-y-2 text-sm">
              {log.map((x, i) => (
                <li key={i} className="border-l-2 border-[var(--line)] pl-3">
                  {x.kind === "status" && <p className="font-medium">{x.text}</p>}
                  {x.kind === "progress" && <p className="italic text-[var(--muted-strong)]">{x.text}</p>}
                  {x.kind === "search" && (
                    <div>
                      <p>
                        <span className="text-[var(--muted)]">Searched</span> {x.query}
                      </p>
                      {x.results && (
                        <p className="text-xs text-[var(--muted)]">
                          {x.results.length} results{x.results.length ? ": " : ""}
                          {x.results.slice(0, 3).map((r) => host(r.url)).join(", ")}
                        </p>
                      )}
                      {x.error && <p className="text-xs text-red-600">Search failed ({x.error})</p>}
                    </div>
                  )}
                  {x.kind === "fetch" && (
                    <div>
                      <p className="break-words">
                        <span className="text-[var(--muted)]">{x.done ? (x.error ? "Could not open" : "Read") : "Opening"}</span>{" "}
                        {x.title || shortUrl(x.url)}
                      </p>
                      {x.title && <p className="truncate text-xs text-[var(--muted)]">{x.url}</p>}
                    </div>
                  )}
                </li>
              ))}
              {!finished && (
                <li className="border-l-2 border-[var(--line)] pl-3 text-[var(--muted)]">
                  <span className="pulse-dot">●</span> working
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
              <p className="mb-4 text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">Writing the guide…</p>
              <GuideView guide={draft} draft />
            </div>
          ) : (
            !error && (
              <div className="rounded-xl border border-dashed border-[var(--line)] p-8 text-sm text-[var(--muted)]">
                The guide appears here as the agent writes it. It is reading the provider&apos;s developer docs, review
                policies and pricing first.
              </div>
            )
          )}
        </div>
      </div>
    </div>
  );
}
