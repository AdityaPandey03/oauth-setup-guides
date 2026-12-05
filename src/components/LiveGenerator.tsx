"use client";

import { useEffect, useReducer, useRef, useState } from "react";
import RunView from "./run/RunView";
import { initialRun, runReducer } from "./run/runState";

/** Starts a live run on the server and renders its event stream as it arrives. */
export default function LiveGenerator({ query, apiKey, onNeedsKey }: { query: string; apiKey?: string; onNeedsKey?: (message: string) => void }) {
  const [state, dispatch] = useReducer(runReducer, initialRun);
  const [elapsed, setElapsed] = useState(0);
  const [run, setRun] = useState(0);
  const [savedId, setSavedId] = useState<string | null>(null);
  const started = useRef(0);

  useEffect(() => {
    const ctrl = new AbortController();
    started.current = Date.now();
    dispatch({ type: "reset" });
    setSavedId(null);
    const timer = setInterval(() => setElapsed(Math.round((Date.now() - started.current) / 1000)), 500);

    (async () => {
      try {
        const res = await fetch("/api/generate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ query, apiKey }),
          signal: ctrl.signal,
        });
        if (!res.ok || !res.body) {
          const body = (await res.json().catch(() => ({}))) as { error?: string; needsKey?: boolean };
          const message = body.error ?? `Request failed (${res.status}).`;
          if (body.needsKey && onNeedsKey) onNeedsKey(message);
          else dispatch({ type: "error", message });
          return;
        }
        const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
        let buf = "";
        for (;;) {
          const { value, done } = await reader.read();
          if (done) break;
          buf += value;
          let i: number;
          while ((i = buf.indexOf("\n\n")) >= 0) {
            const chunk = buf.slice(0, i);
            buf = buf.slice(i + 2);
            const line = chunk.split("\n").find((x) => x.startsWith("data: "));
            if (!line) continue;
            const e = JSON.parse(line.slice(6)) as { type: string } & Record<string, unknown>;
            if (e.type === "saved") {
              setSavedId(e.id as string);
              window.history.replaceState(null, "", `/g/${e.id as string}`);
            } else dispatch(e);
          }
        }
      } catch (err) {
        if (!ctrl.signal.aborted) dispatch({ type: "error", message: err instanceof Error ? err.message : "Connection lost." });
      } finally {
        clearInterval(timer);
      }
    })();

    return () => {
      ctrl.abort();
      clearInterval(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- a new run starts only on a new query, key or retry
  }, [query, apiKey, run]);

  return (
    <RunView
      query={query}
      state={state}
      elapsed={elapsed}
      onRetry={() => setRun((r) => r + 1)}
      replayHref={savedId ? `/g/${savedId}/replay` : undefined}
    />
  );
}
