"use client";

import { useState } from "react";
import Link from "next/link";
import type { Guide } from "@/lib/guide-schema";

function costLine(guide: Guide): string | null {
  const u = guide.meta.usage;
  if (!u) return null;
  const usd = `$${u.estimatedUsd.toFixed(2)}`;
  if (guide.meta.paidBy === "claude-plan") {
    return `Run through Claude Code on a Claude plan, so no API charge; the same run on the API would cost about ${usd}.`;
  }
  if (guide.meta.paidBy === "visitor-key") return `Model cost about ${usd}, paid with the visitor's own API key.`;
  return `Model cost about ${usd}.`;
}

export default function LiveBanner({ guide, replayHref }: { guide: Guide; replayHref?: string }) {
  const [copied, setCopied] = useState(false);
  const u = guide.meta.usage;
  const opened = guide.sources.filter((s) => s.seenAs === "fetched").length;
  const unchecked = guide.claims.filter((c) => c.status === "uncertain").length;
  const cost = costLine(guide);
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[var(--card)] px-4 py-3 text-sm ring-1 ring-[var(--line)]">
      <p className="min-w-0 flex-1">
        <strong>Written by an AI agent</strong>
        {u ? ` in ${u.seconds}s from ${u.searches} searches and ${opened} pages it opened` : ""},{" "}
        {new Date(guide.meta.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
        {guide.meta.model ? ` (${guide.meta.model})` : ""}. Not reviewed by a person. {unchecked} of {guide.claims.length} claims are
        marked uncertain.
        {cost ? <span className="text-[var(--muted)]"> {cost}</span> : null}
        {replayHref ? (
          <>
            {" "}
            <Link href={replayHref}>Watch how it was researched</Link>
          </>
        ) : null}
      </p>
      <button
        onClick={async () => {
          await navigator.clipboard.writeText(window.location.href);
          setCopied(true);
          setTimeout(() => setCopied(false), 2000);
        }}
        className="h-9 rounded-lg bg-[var(--ink)] px-3 font-medium text-[var(--bg)]"
      >
        {copied ? "Link copied" : "Copy share link"}
      </button>
    </div>
  );
}
