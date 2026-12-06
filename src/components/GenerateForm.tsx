"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Search, Sparkles } from "lucide-react";

type Match = { slug: string; name: string } | null;

const TRY = ["Notion", "Zoom", "Pipedrive", "QuickBooks", "Figma"];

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
      className="space-y-4"
    >
      {/* Airbnb-style search pill */}
      <div className="glass-strong sheen group flex items-center gap-2 rounded-full p-2 pl-5 transition focus-within:shadow-[0_0_0_4px_rgba(255,56,92,.15),var(--glass-shadow-lg)] sm:pl-7">
        <Search className="h-5 w-5 shrink-0 text-[var(--muted)]" aria-hidden />
        <div className="min-w-0 flex-1">
          <label htmlFor="app" className="block text-[11px] font-bold uppercase tracking-wider text-[var(--fg)]">
            <span className="sm:hidden">Which app?</span>
            <span className="hidden sm:inline">Which app does your agent need?</span>
          </label>
          <input
            id="app"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setMatch(null);
            }}
            maxLength={120}
            autoComplete="off"
            placeholder="e.g. Calendly or pipedrive.com"
            className="w-full bg-transparent text-base text-[var(--fg)] outline-none sm:text-[15px] placeholder:text-[var(--muted)]"
          />
        </div>
        <button type="submit" className="btn-grad flex h-12 shrink-0 items-center gap-2 rounded-full px-4 font-semibold sm:h-14 sm:px-6">
          <Sparkles className="h-4 w-4" aria-hidden />
          <span className="hidden sm:inline">Research live</span>
          <span className="sm:hidden">Go</span>
        </button>
      </div>

      {match && (
        <div className="glass rise flex flex-wrap items-center gap-3 rounded-2xl px-4 py-3 text-sm">
          <span>
            <strong>{match.name}</strong> already has a checked guide.
          </span>
          <Link href={`/guides/${match.slug}`} className="inline-flex items-center gap-1 font-semibold">
            Open it <ArrowRight className="h-3.5 w-3.5" />
          </Link>
          <button type="button" onClick={() => go(q)} className="text-[var(--muted-strong)] underline underline-offset-2">
            Research it live anyway
          </button>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2 pl-2 text-sm">
        <span className="text-[var(--muted)]">Try</span>
        {TRY.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => go(t)}
            className="glass rounded-full px-3 py-1 text-[13px] font-medium text-[var(--muted-strong)] transition hover:text-[var(--fg)] hover:shadow-[var(--glass-shadow-lg)]"
          >
            {t}
          </button>
        ))}
      </div>
    </form>
  );
}
