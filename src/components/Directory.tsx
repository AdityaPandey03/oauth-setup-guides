"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowUpRight, BookOpen, Search, ShieldCheck, Sparkles } from "lucide-react";
import AppIcon from "./ui/AppIcon";

type Row = { name: string; slug: string; managedOAuth: boolean; guide: string | null };

const SHOW = 120;

export default function Directory({ rows, source, fetchedAt }: { rows: Row[]; source: string; fetchedAt: string }) {
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<"all" | "managed" | "byo">("all");
  const shown = useMemo(() => {
    const k = q.toLowerCase().replace(/[^a-z0-9]/g, "");
    return rows
      .filter((r) => filter === "all" || (filter === "managed" ? r.managedOAuth : !r.managedOAuth))
      .filter((r) => !k || r.name.toLowerCase().replace(/[^a-z0-9]/g, "").includes(k) || r.slug.toLowerCase().includes(k))
      .sort((a, b) => Number(Boolean(b.guide)) - Number(Boolean(a.guide)));
  }, [rows, q, filter]);
  const managed = rows.filter((r) => r.managedOAuth).length;

  return (
    <div className="glass sheen rounded-[28px] p-3 sm:p-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <label className="flex h-12 flex-1 items-center gap-2 rounded-2xl bg-[var(--chip)] px-4">
          <Search className="h-4 w-4 text-[var(--muted)]" aria-hidden />
          <span className="sr-only">Filter toolkits</span>
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={`Search ${rows.length} toolkits`}
            className="w-full bg-transparent text-base outline-none placeholder:text-[var(--muted)] sm:text-sm"
          />
        </label>
        <div className="flex gap-1 rounded-2xl bg-[var(--chip)] p-1 text-sm" role="group" aria-label="Filter by who provides the OAuth app">
          {(
            [
              ["all", "All", "All", rows.length],
              ["managed", "Managed", "Managed", managed],
              ["byo", "Bring your own", "Own app", rows.length - managed],
            ] as const
          ).map(([k, label, short, n]) => (
            <button
              key={k}
              onClick={() => setFilter(k)}
              aria-pressed={filter === k}
              className={`h-10 flex-1 whitespace-nowrap rounded-xl px-2 font-semibold sm:px-3 transition sm:flex-none ${
                filter === k ? "glass-strong text-[var(--fg)]" : "text-[var(--muted)] hover:text-[var(--fg)]"
              }`}
            >
              <span className="hidden sm:inline">{label}</span>
              <span className="sm:hidden">{short}</span> <span className="tabular-nums opacity-60">{n}</span>
            </button>
          ))}
        </div>
      </div>

      <ul className="scroll-quiet mt-3 grid max-h-[34rem] gap-1.5 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-3">
        {shown.slice(0, SHOW).map((r) => (
          <li key={r.slug}>
            <Link
              href={r.guide ? `/guides/${r.guide}` : `/generate?q=${encodeURIComponent(r.name)}`}
              className="group flex items-center gap-3 rounded-2xl px-2.5 py-2 text-[var(--fg)] no-underline transition hover:bg-[var(--chip)]"
            >
              <AppIcon name={r.name} size={36} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold">{r.name}</span>
                <span className={`flex items-center gap-1 text-[11px] ${r.managedOAuth ? "text-emerald-600 dark:text-emerald-400" : "text-[var(--muted)]"}`}>
                  {r.managedOAuth && <ShieldCheck className="h-3 w-3" aria-hidden />}
                  {r.managedOAuth ? "Composio-managed" : "Bring your own"}
                </span>
              </span>
              <span
                className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
                  r.guide ? "btn-grad" : "bg-[var(--chip)] text-[var(--muted-strong)] opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100"
                }`}
              >
                {r.guide ? <BookOpen className="h-3 w-3" /> : <Sparkles className="h-3 w-3" />}
                {r.guide ? "Guide" : "Generate"}
                <ArrowUpRight className="h-3 w-3" />
              </span>
            </Link>
          </li>
        ))}
        {shown.length === 0 && (
          <li className="col-span-full p-4 text-sm text-[var(--muted)]">No match. Use the search box at the top to research any app.</li>
        )}
      </ul>
      <p className="mt-3 px-2 text-xs text-[var(--muted)]">
        From Composio&apos;s public catalog of OAuth toolkits (<a href={source.replace(/\.md$/, "")}>source</a>, fetched {fetchedAt}).
        {shown.length > SHOW && ` Showing ${SHOW} of ${shown.length}; search to narrow.`}
      </p>
    </div>
  );
}
