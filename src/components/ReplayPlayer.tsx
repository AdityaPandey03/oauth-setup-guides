"use client";

import { useEffect, useReducer, useRef, useState } from "react";
import { partialParse } from "@anthropic-ai/sdk/_vendor/partial-json-parser/parser";
import { PlayCircle, SkipForward } from "lucide-react";
import RunView from "./run/RunView";
import { initialRun, runReducer } from "./run/runState";
import type { Guide } from "@/lib/guide-schema";
import type { RunRecording } from "@/lib/agent/events";

const SPEEDS = [1, 2, 8];

/** Plays a recorded run back through the same view, at its original pace (or faster). */
export default function ReplayPlayer({ recording, guide }: { recording: RunRecording; guide: Guide }) {
  const [state, dispatch] = useReducer(runReducer, initialRun);
  const [speed, setSpeed] = useState(2);
  const [clock, setClock] = useState(0); // virtual ms into the run
  const speedRef = useRef(speed);
  const skip = useRef(false);
  useEffect(() => {
    speedRef.current = speed;
  }, [speed]);

  useEffect(() => {
    dispatch({ type: "reset" });
    skip.current = false;
    let vt = 0;
    let next = 0;
    let last = performance.now();
    const events = recording.events;
    const end = events.length ? events[events.length - 1].t : 0;
    const timer = setInterval(() => {
      const now = performance.now();
      vt = skip.current ? Infinity : vt + (now - last) * speedRef.current;
      last = now;
      let draftChars = -1;
      while (next < events.length && events[next].t <= vt) {
        const { e } = events[next++];
        if (e.type === "draft_at") draftChars = e.chars;
        else dispatch(e as { type: string } & Record<string, unknown>);
      }
      if (draftChars >= 0) {
        try {
          dispatch({ type: "draft", guide: partialParse(recording.rawInput.slice(0, draftChars)) });
        } catch {
          /* skip a draft that doesn't parse */
        }
      }
      setClock(Math.min(vt, end));
      if (next >= events.length) {
        dispatch({ type: "done", guide });
        clearInterval(timer);
      }
    }, 100);
    return () => clearInterval(timer);
  }, [recording, guide]);

  const bar = (
    <div className="flex flex-col items-start gap-2 sm:items-end">
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--muted)]">
        <PlayCircle className="h-3.5 w-3.5 text-[var(--accent)]" aria-hidden />
        Replay of a real run, {new Date(recording.startedAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}
      </span>
      <div className="flex items-center gap-2">
        <div className="flex rounded-full bg-[var(--chip)] p-1" role="group" aria-label="Playback speed">
          {SPEEDS.map((s) => (
            <button
              key={s}
              onClick={() => setSpeed(s)}
              aria-pressed={s === speed}
              className={`h-8 rounded-full px-3 text-xs font-bold tabular-nums transition ${s === speed ? "glass-strong text-[var(--fg)]" : "text-[var(--muted)] hover:text-[var(--fg)]"}`}
            >
              {s}×
            </button>
          ))}
        </div>
        <button onClick={() => (skip.current = true)} className="btn-grad inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-xs font-bold">
          <SkipForward className="h-3.5 w-3.5" aria-hidden /> Skip to the guide
        </button>
      </div>
    </div>
  );

  return <RunView query={recording.query} state={state} elapsed={Math.round(clock / 1000)} bar={bar} />;
}
