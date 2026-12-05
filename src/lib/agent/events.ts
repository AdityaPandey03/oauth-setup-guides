import type { Guide } from "../guide-schema";

/** Events streamed to the browser while the agent works. Shared by both engines and by replays. */
export type AgentEvent =
  | { type: "status"; text: string }
  | { type: "composio"; matches: { name: string; slug: string; managedOAuth: boolean; docs: string }[] }
  | { type: "progress"; text: string }
  | { type: "search"; id: string; query: string }
  | { type: "search_results"; id: string; results: { title: string; url: string }[]; error?: string }
  | { type: "fetch"; id: string; url: string }
  | { type: "fetch_result"; id: string; url: string; title: string | null; error?: string }
  // `chars` is how much of the guide's JSON had been written; replays rebuild the draft from it.
  | { type: "draft"; guide: unknown; chars: number }
  | { type: "done"; guide: Guide }
  | { type: "error"; message: string };

/** A recorded run: every event with its time offset, minus the bulky drafts (rebuilt from rawInput). */
export type RecordedEvent = { t: number; e: Exclude<AgentEvent, { type: "draft" | "done" }> | { type: "draft_at"; chars: number } };
export type RunRecording = { version: 1; query: string; startedAt: string; events: RecordedEvent[]; rawInput: string };

export type EngineResult = { guide: Guide; rawInput: string };

export function normalizeUrl(url: string): string {
  try {
    const u = new URL(url);
    u.hash = "";
    for (const p of [...u.searchParams.keys()]) if (p.startsWith("utm_")) u.searchParams.delete(p);
    return `${u.hostname.replace(/^www\./, "")}${u.pathname.replace(/\/$/, "")}${u.search}`.toLowerCase();
  } catch {
    return url.toLowerCase();
  }
}
