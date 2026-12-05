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
    cls: "bg-emerald-500/12 text-emerald-700 ring-emerald-500/25 dark:text-emerald-300",
  },
  agent_drafts: {
    label: "Agent drafts, you submit",
    short: "Agent drafts",
    cls: "bg-sky-500/12 text-sky-700 ring-sky-500/25 dark:text-sky-300",
  },
  you: {
    label: "You",
    short: "You",
    cls: "bg-amber-500/14 text-amber-800 ring-amber-500/30 dark:text-amber-300",
  },
  provider: {
    label: "Waiting on provider",
    short: "Provider",
    cls: "bg-violet-500/12 text-violet-700 ring-violet-500/25 dark:text-violet-300",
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
    cls: "bg-emerald-500/12 text-emerald-700 ring-emerald-500/30 dark:text-emerald-300",
    help: "A separate check re-read the cited official page and it supports the claim.",
  },
  documented: {
    label: "Documented",
    cls: "bg-sky-500/12 text-sky-700 ring-sky-500/25 dark:text-sky-300",
    help: "Stated in an official source; not independently re-checked.",
  },
  uncertain: {
    label: "Uncertain",
    cls: "bg-amber-500/14 text-amber-800 ring-amber-500/30 dark:text-amber-300",
    help: "Community reports or inference, or sources disagree.",
  },
};

export const DIFFICULTY = ["", "Self-serve in minutes", "Easy", "Moderate", "Hard", "Gated or paid"];
