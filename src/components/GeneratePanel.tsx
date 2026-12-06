"use client";

import { useState } from "react";
import Link from "next/link";
import { BookOpen, KeyRound, Lock, Play, Sparkles } from "lucide-react";
import LiveGenerator from "./LiveGenerator";
import AppIcon from "./ui/AppIcon";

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
    <div className="mx-auto max-w-2xl space-y-5 pt-4">
      <div className="glass-strong sheen relative overflow-hidden rounded-[32px] p-6 sm:p-9">
        <div aria-hidden className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full opacity-30 blur-3xl" style={{ background: "var(--grad)" }} />
        <div className="relative flex items-center gap-4">
          <AppIcon name={query} size={60} />
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--muted)]">Live research</p>
            <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{query}</h1>
          </div>
        </div>
        <p className="relative mt-5 leading-relaxed text-[var(--muted-strong)]">
          This public copy of the demo doesn&apos;t pay for model calls. To watch the agent research {query} now, paste your own
          Anthropic API key. A run usually takes 2–4 minutes, and the cost shows when it finishes.
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (valid) {
              setNote(null);
              setKey(draftKey.trim());
            }
          }}
          className="relative mt-6 flex flex-col gap-2 sm:flex-row"
        >
          <label className="flex h-14 min-w-0 flex-1 items-center gap-3 rounded-full bg-[var(--chip)] px-5 ring-[var(--accent)] focus-within:ring-2">
            <KeyRound className="h-4 w-4 shrink-0 text-[var(--muted)]" aria-hidden />
            <span className="sr-only">Anthropic API key</span>
            <input
              type="password"
              autoComplete="off"
              spellCheck={false}
              value={draftKey}
              onChange={(e) => setDraftKey(e.target.value)}
              placeholder="sk-ant-…"
              className="w-full bg-transparent font-mono text-base outline-none placeholder:text-[var(--muted)] sm:text-sm"
            />
          </label>
          <button type="submit" disabled={!valid} className="btn-grad inline-flex h-14 items-center justify-center gap-2 rounded-full px-6 font-bold">
            <Sparkles className="h-4 w-4" aria-hidden /> Start research
          </button>
        </form>
        <p className="relative mt-3 flex items-center gap-1.5 text-xs text-[var(--muted)]">
          <Lock className="h-3 w-3" aria-hidden /> Sent once to this site&apos;s server for this one run. Not stored, logged or put in the URL.
        </p>
        {note && <p className="relative mt-3 text-sm font-semibold text-rose-700 dark:text-rose-300">{note}</p>}
      </div>

      <div className="glass sheen rounded-[28px] p-5 sm:p-6">
        <p className="font-extrabold">No key? Watch a real run instead.</p>
        <p className="mt-1 text-sm text-[var(--muted)]">Recorded from the same agent, unedited. They play back at their real pace, or faster.</p>
        {recorded.length ? (
          <ul className="mt-4 grid gap-2 sm:grid-cols-3">
            {recorded.map((r) => (
              <li key={r.slug}>
                <Link
                  href={`/runs/${r.slug}`}
                  className="group flex items-center gap-3 rounded-2xl bg-[var(--chip)] p-2.5 text-[var(--fg)] no-underline transition hover:bg-[var(--line)]"
                >
                  <AppIcon name={r.name} size={36} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-bold">{r.name}</span>
                    {r.seconds ? <span className="text-xs text-[var(--muted)]">{Math.round(r.seconds / 60)} min run</span> : null}
                  </span>
                  <Play className="h-4 w-4 fill-current text-[var(--accent)] transition group-hover:scale-110" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-sm text-[var(--muted)]">No recorded runs yet.</p>
        )}
        <Link href="/#library" className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold">
          <BookOpen className="h-4 w-4" aria-hidden /> Or read a checked library guide
        </Link>
      </div>
    </div>
  );
}
