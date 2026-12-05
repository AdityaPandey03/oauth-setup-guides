"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import Link from "next/link";

type Match = { slug: string; name: string } | null;

export default function GenerateForm({ libraryIndex }: { libraryIndex: { slug: string; name: string; aliases: string[] }[] }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [match, setMatch] = useState<Match>(null);

  const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
  const findMatch = (query: string): Match => {
    const key = norm(query.replace(/^https?:\/\//, "").replace(/^www\./, "").split(/[./]/)[0] ?? "");
    return libraryIndex.find((g) => g.aliases.includes(key)) ?? null;
  };

  const go = (query: string) => router.push(`/generate?q=${encodeURIComponent(query.trim())}`);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const query = q.trim();
        if (query.length < 2) return;
        const m = findMatch(query);
        if (m && !match) {
          setMatch(m);
          return;
        }
        go(query);
      }}
      className="space-y-3"
    >
      <div className="flex flex-col gap-2 sm:flex-row">
        <label htmlFor="app" className="sr-only">
          App name or website
        </label>
        <input
          id="app"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setMatch(null);
          }}
          maxLength={120}
          placeholder="Any app name or website, e.g. Calendly or pipedrive.com"
          className="h-12 flex-1 rounded-xl border border-[var(--line)] bg-[var(--card)] px-4 text-base outline-none ring-[var(--accent)] focus:ring-2"
        />
        <button type="submit" className="h-12 rounded-xl bg-[var(--ink)] px-5 font-medium text-[var(--bg)] hover:opacity-90">
          Research it live
        </button>
      </div>
      {match && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl bg-[var(--card)] p-3 text-sm ring-1 ring-[var(--line)]">
          <span>
            <strong>{match.name}</strong> already has a checked guide.
          </span>
          <Link href={`/guides/${match.slug}`} className="font-medium">
            Open it
          </Link>
          <button type="button" onClick={() => go(q)} className="text-[var(--muted-strong)] underline underline-offset-2">
            Research it live anyway
          </button>
        </div>
      )}
      <p className="text-sm text-[var(--muted)]">
        An agent reads the provider&apos;s docs and writes a guide in about 2–4 minutes. Every claim links to the page it came
        from, and claims it could not back up are marked uncertain.
      </p>
    </form>
  );
}
