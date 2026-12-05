"use client";

import { useState } from "react";
import Link from "next/link";
import LiveGenerator from "./LiveGenerator";

type Recorded = { slug: string; name: string; seconds: number | null };

/**
 * On a public deploy without a server key, a visitor brings their own Anthropic key for one run.
 * The key lives only in this component's memory and in the one request that uses it.
 */
export default function GeneratePanel({ query, mode, recorded }: { query: string; mode: "server-key" | "claude-code" | "visitor-key"; recorded: Recorded[] }) {
  const [key, setKey] = useState<string | null>(null);
  const [draftKey, setDraftKey] = useState("");
  const [note, setNote] = useState<string | null>(null);

  if (mode !== "visitor-key" || key) {
    return (
      <LiveGenerator
        query={query}
        apiKey={key ?? undefined}
        onNeedsKey={(message) => {
          setKey(null);
          setNote(message);
        }}
      />
    );
  }

  const valid = /^sk-ant-[A-Za-z0-9_-]{20,200}$/.test(draftKey.trim());
  return (
    <div className="mx-auto max-w-2xl space-y-6 pt-4">
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold tracking-tight">Research “{query}” live</h1>
        <p className="text-[var(--muted-strong)]">
          This public copy of the demo doesn&apos;t pay for model calls. To watch the agent research {query} now, paste your own
          Anthropic API key. It is sent once, to this site&apos;s server, for this one run. It is not stored, logged or put in the
          URL. A run usually takes 2–4 minutes and the cost shows when it finishes.
        </p>
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (valid) {
            setNote(null);
            setKey(draftKey.trim());
          }
        }}
        className="flex flex-col gap-2 sm:flex-row"
      >
        <input
          type="password"
          autoComplete="off"
          spellCheck={false}
          value={draftKey}
          onChange={(e) => setDraftKey(e.target.value)}
          placeholder="sk-ant-…"
          aria-label="Anthropic API key"
          className="h-11 min-w-0 flex-1 rounded-lg border border-[var(--line)] bg-[var(--card)] px-3 font-mono text-sm outline-none focus:border-[var(--muted)]"
        />
        <button
          type="submit"
          disabled={!valid}
          className="h-11 rounded-lg bg-[var(--ink)] px-4 font-medium text-[var(--bg)] disabled:opacity-40"
        >
          Start research
        </button>
      </form>
      {note && <p className="text-sm text-red-700 dark:text-red-300">{note}</p>}
      <div className="rounded-xl bg-[var(--card)] p-4 text-sm ring-1 ring-[var(--line)]">
        <p className="font-medium">No key? Watch a real run instead.</p>
        <p className="mt-1 text-[var(--muted)]">
          These were recorded from the same agent, unedited, and play back at their real pace (or faster).
        </p>
        {recorded.length ? (
          <ul className="mt-3 flex flex-wrap gap-2">
            {recorded.map((r) => (
              <li key={r.slug}>
                <Link href={`/runs/${r.slug}`} className="inline-block rounded-lg px-3 py-1.5 no-underline ring-1 ring-inset ring-[var(--line)] hover:ring-[var(--muted)]">
                  {r.name}
                  {r.seconds ? <span className="text-[var(--muted)]"> · {Math.round(r.seconds / 60)} min</span> : null}
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-[var(--muted)]">No recorded runs yet.</p>
        )}
        <p className="mt-3">
          Or read a <Link href="/#library">checked library guide</Link>.
        </p>
      </div>
    </div>
  );
}
