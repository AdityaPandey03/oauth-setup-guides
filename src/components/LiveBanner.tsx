"use client";

import { useState } from "react";
import Link from "next/link";
import { Bot, Check, Link2, PlayCircle } from "lucide-react";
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
    <div className="glass-strong sheen flex flex-col gap-4 rounded-[28px] p-4 text-sm sm:flex-row sm:items-center sm:p-5">
      <span className="btn-grad inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl">
        <Bot className="h-5 w-5" aria-hidden />
      </span>
      <p className="min-w-0 flex-1 leading-relaxed">
        <strong>Written by an AI agent</strong>
        {u ? ` in ${u.seconds}s from ${u.searches} searches and ${opened} pages it opened` : ""},{" "}
        {new Date(guide.meta.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
        {guide.meta.model ? ` (${guide.meta.model})` : ""}. Not reviewed by a person. {unchecked} of {guide.claims.length} claims are
        marked uncertain.
        {cost ? <span className="text-[var(--muted)]"> {cost}</span> : null}
      </p>
      <div className="flex shrink-0 flex-wrap gap-2">
        {replayHref && (
          <Link
            href={replayHref}
            className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[var(--chip)] px-4 text-xs font-bold text-[var(--fg)] no-underline transition hover:bg-[var(--line)]"
          >
            <PlayCircle className="h-4 w-4" aria-hidden /> Watch the run
          </Link>
        )}
        <button
          onClick={async () => {
            await navigator.clipboard.writeText(window.location.href);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
          }}
          className="btn-grad inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-xs font-bold"
        >
          {copied ? <Check className="h-4 w-4" aria-hidden /> : <Link2 className="h-4 w-4" aria-hidden />}
          {copied ? "Link copied" : "Copy share link"}
        </button>
      </div>
    </div>
  );
}
