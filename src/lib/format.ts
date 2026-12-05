import type { EvidenceStatus, Owner, Range } from "./guide-schema";

const UNIT: Record<Range["unit"], [string, string]> = {
  minutes: ["min", "min"],
  hours: ["h", "h"],
  days: ["day", "days"],
  weeks: ["week", "weeks"],
};

export function fmtRange(r: Range | null | undefined): string {
  if (!r || typeof r.min !== "number") return "—";
  const [one, many] = UNIT[r.unit] ?? [r.unit, r.unit];
  if (r.min === r.max) return `${r.min} ${r.min === 1 ? one : many}`;
  return `${r.min}–${r.max} ${many}`;
}

const MINUTES: Record<Range["unit"], number> = { minutes: 1, hours: 60, days: 60 * 24, weeks: 60 * 24 * 7 };
export const toMinutes = (r: Range | null | undefined, which: "min" | "max" = "max") =>
  r && typeof r[which] === "number" ? r[which] * (MINUTES[r.unit] ?? 1) : 0;

export const OWNER: Record<Owner, { label: string; short: string; cls: string }> = {
  agent: {
    label: "Agent can do",
    short: "Agent",
    cls: "bg-emerald-50 text-emerald-800 ring-emerald-600/20 dark:bg-emerald-950 dark:text-emerald-300 dark:ring-emerald-400/30",
  },
  agent_drafts: {
    label: "Agent drafts, you submit",
    short: "Agent drafts",
    cls: "bg-sky-50 text-sky-800 ring-sky-600/20 dark:bg-sky-950 dark:text-sky-300 dark:ring-sky-400/30",
  },
  you: {
    label: "You",
    short: "You",
    cls: "bg-amber-50 text-amber-900 ring-amber-600/25 dark:bg-amber-950 dark:text-amber-300 dark:ring-amber-400/30",
  },
  provider: {
    label: "Waiting on provider",
    short: "Provider",
    cls: "bg-zinc-100 text-zinc-700 ring-zinc-500/20 dark:bg-zinc-800 dark:text-zinc-300 dark:ring-zinc-400/30",
  },
};

export const EVIDENCE: Record<EvidenceStatus, { label: string; cls: string; help: string }> = {
  tested: {
    label: "Tested",
    cls: "bg-emerald-600 text-white ring-emerald-700 dark:bg-emerald-500 dark:text-emerald-950",
    help: "We did this hands-on in a real account.",
  },
  verified: {
    label: "Verified",
    cls: "bg-emerald-50 text-emerald-800 ring-emerald-600/30 dark:bg-emerald-950 dark:text-emerald-300 dark:ring-emerald-400/30",
    help: "A separate check re-read the cited official page and it supports the claim.",
  },
  documented: {
    label: "Documented",
    cls: "bg-sky-50 text-sky-800 ring-sky-600/20 dark:bg-sky-950 dark:text-sky-300 dark:ring-sky-400/30",
    help: "Stated in an official source; not independently re-checked.",
  },
  uncertain: {
    label: "Uncertain",
    cls: "bg-amber-50 text-amber-900 ring-amber-600/25 dark:bg-amber-950 dark:text-amber-300 dark:ring-amber-400/30",
    help: "Community reports or inference, or sources disagree.",
  },
};

export const DIFFICULTY = ["", "Self-serve in minutes", "Easy", "Moderate", "Hard", "Gated or paid"];
