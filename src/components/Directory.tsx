"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

type Row = { name: string; slug: string; managedOAuth: boolean; guide: string | null };

export default function Directory({ rows, source, fetchedAt }: { rows: Row[]; source: string; fetchedAt: string }) {
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<"all" | "managed" | "byo">("all");
  const shown = useMemo(() => {
    const k = q.toLowerCase().replace(/[^a-z0-9]/g, "");
    return rows
      .filter((r) => filter === "all" || (filter === "managed" ? r.managedOAuth : !r.managedOAuth))
      .filter((r) => !k || r.name.toLowerCase().replace(/[^a-z0-9]/g, "").includes(k) || r.slug.toLowerCase().includes(k));
  }, [rows, q, filter]);
  const managed = rows.filter((r) => r.managedOAuth).length;

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={`Filter ${rows.length} toolkits`}
          className="h-10 flex-1 rounded-lg border border-[var(--line)] bg-[var(--card)] px-3 text-sm outline-none ring-[var(--accent)] focus:ring-2"
        />
        <div className="flex gap-1 text-sm" role="group" aria-label="Filter by who provides the OAuth app">
          {(
            [
              ["all", `All ${rows.length}`],
              ["managed", `Composio-managed ${managed}`],
              ["byo", `Bring your own ${rows.length - managed}`],
            ] as const
          ).map(([k, label]) => (
            <button
              key={k}
              onClick={() => setFilter(k)}
              aria-pressed={filter === k}
              className={`h-10 rounded-lg px-3 ring-1 ring-[var(--line)] ${filter === k ? "bg-[var(--ink)] text-[var(--bg)]" : "bg-[var(--card)]"}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <ul className="max-h-[28rem] divide-y divide-[var(--line)] overflow-y-auto rounded-xl border border-[var(--line)] bg-[var(--card)]">
        {shown.slice(0, 200).map((r) => (
          <li key={r.slug} className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
            <div className="min-w-0">
              <span className="font-medium">{r.name}</span>{" "}
              <span className="font-mono text-xs text-[var(--muted)]">{r.slug}</span>
            </div>
            <div className="flex shrink-0 items-center gap-3">
              <span className={`text-xs ${r.managedOAuth ? "text-emerald-700 dark:text-emerald-400" : "text-[var(--muted)]"}`}>
                {r.managedOAuth ? "Composio-managed" : "Bring your own"}
              </span>
              {r.guide ? (
                <Link href={`/guides/${r.guide}`} className="font-medium">
                  Guide
                </Link>
              ) : (
                <Link href={`/generate?q=${encodeURIComponent(r.name)}`}>Generate</Link>
              )}
            </div>
          </li>
        ))}
        {shown.length === 0 && <li className="p-3 text-sm text-[var(--muted)]">No match. Use the box at the top to research any app.</li>}
      </ul>
      <p className="text-xs text-[var(--muted)]">
        From Composio&apos;s public catalog of OAuth toolkits (<a href={source.replace(/\.md$/, "")}>source</a>, fetched {fetchedAt}).
        {shown.length > 200 && ` Showing 200 of ${shown.length}.`}
      </p>
    </div>
  );
}
