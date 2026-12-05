import type { Guide } from "@/lib/guide-schema";

export type LogItem =
  | { kind: "status"; text: string }
  | { kind: "progress"; text: string }
  | { kind: "search"; id: string; query: string; results?: { title: string; url: string }[]; error?: string }
  | { kind: "fetch"; id: string; url: string; title?: string | null; done?: boolean; error?: string };

export type Match = { name: string; slug: string; managedOAuth: boolean; docs: string };

export type RunState = {
  log: LogItem[];
  matches: Match[] | null;
  draft: Partial<Guide> | null;
  guide: Guide | null;
  error: string | null;
};

export const initialRun: RunState = { log: [], matches: null, draft: null, guide: null, error: null };

/** Applies one agent event (live from the server, or from a recording) to the view state. */
export function runReducer(s: RunState, e: { type: string } & Record<string, unknown>): RunState {
  switch (e.type) {
    case "reset":
      return initialRun;
    case "status":
      return { ...s, log: [...s.log, { kind: "status", text: e.text as string }] };
    case "progress":
      return { ...s, log: [...s.log, { kind: "progress", text: e.text as string }] };
    case "composio":
      return { ...s, matches: e.matches as Match[] };
    case "search":
      return { ...s, log: [...s.log, { kind: "search", id: e.id as string, query: e.query as string }] };
    case "search_results":
      return {
        ...s,
        log: s.log.map((x) =>
          x.kind === "search" && x.id === e.id
            ? { ...x, results: e.results as { title: string; url: string }[], error: e.error as string | undefined }
            : x,
        ),
      };
    case "fetch":
      return { ...s, log: [...s.log, { kind: "fetch", id: e.id as string, url: e.url as string }] };
    case "fetch_result":
      return {
        ...s,
        log: s.log.map((x) =>
          x.kind === "fetch" && x.id === e.id
            ? { ...x, done: true, url: (e.url as string) || x.url, title: e.title as string | null, error: e.error as string | undefined }
            : x,
        ),
      };
    case "draft":
      return { ...s, draft: e.guide as Partial<Guide> };
    case "done":
      return { ...s, guide: e.guide as Guide };
    case "error":
      return { ...s, error: e.message as string };
    default:
      return s;
  }
}
