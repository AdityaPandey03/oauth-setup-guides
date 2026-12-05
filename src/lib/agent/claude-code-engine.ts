import "server-only";
import { spawn } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { createInterface } from "node:readline";
import { guideJsonSchema } from "../guide-schema";
import { CLAUDE_CODE_SYSTEM_PROMPT } from "./prompt";
import { checkGuideShape } from "./grounding";
import { finalizeGuide } from "./finalize";
import { safePartial } from "./api-engine";
import { normalizeUrl, type AgentEvent, type EngineResult } from "./events";

// Engine 2: the Claude Code CLI running headless on the developer's own machine, signed in with
// their Claude plan. No API key and no per-call charge. Local use only: a Claude plan must not
// power a public website, so engine.ts never picks this on Vercel.
//
// The CLI runs with only WebSearch and WebFetch, in an empty temp folder, with no user settings,
// hooks or MCP servers, and with --json-schema so the guide comes back as validated JSON.

const CLI = process.env.CLAUDE_CODE_BIN || "claude";
const CLI_MODEL = process.env.GUIDE_CLI_MODEL || ""; // empty: the CLI's default model
const TIMEOUT_MS = 8 * 60_000;

/** Don't pass on API keys (the plan pays, never an API account) or a parent Claude session's settings. */
function childEnv(): NodeJS.ProcessEnv {
  const env = {} as NodeJS.ProcessEnv;
  for (const [k, v] of Object.entries(process.env)) if (!/^(CLAUDE|ANTHROPIC_)/.test(k)) env[k] = v;
  return env;
}

type Json = Record<string, unknown>;
const isObj = (v: unknown): v is Json => typeof v === "object" && v !== null && !Array.isArray(v);

export async function runClaudeCodeAgent(
  query: string,
  emit: (e: AgentEvent) => void,
  signal: AbortSignal,
  opts: { userText: string },
): Promise<EngineResult> {
  const started = Date.now();
  const dir = await mkdtemp(path.join(tmpdir(), "guide-run-"));
  const args = [
    "-p",
    opts.userText,
    "--system-prompt",
    CLAUDE_CODE_SYSTEM_PROMPT,
    "--json-schema",
    JSON.stringify(guideJsonSchema),
    "--tools",
    "WebSearch,WebFetch",
    "--allowedTools",
    "WebSearch,WebFetch",
    "--permission-mode",
    "dontAsk",
    "--strict-mcp-config",
    "--setting-sources",
    "project",
    "--no-session-persistence",
    "--effort",
    "medium",
    "--output-format",
    "stream-json",
    "--verbose",
    "--include-partial-messages",
    ...(CLI_MODEL ? ["--model", CLI_MODEL] : []),
  ];

  // turbopackIgnore: the CLI is an external program, not a project file to trace into the bundle.
  const child = spawn(/*turbopackIgnore: true*/ CLI, args, { cwd: dir, env: childEnv(), stdio: ["ignore", "pipe", "pipe"] });
  const exited = new Promise<number | null>((resolve) => child.on("close", resolve));
  let spawnError: Error | null = null;
  child.on("error", (err) => (spawnError = err));
  let stderr = "";
  child.stderr.on("data", (d) => (stderr = (stderr + String(d)).slice(-2000)));
  const kill = () => child.kill("SIGTERM");
  signal.addEventListener("abort", kill);
  const timer = setTimeout(kill, TIMEOUT_MS);

  const fetched = new Map<string, string | null>();
  const searchResults = new Set<string>();
  const searches = new Set<string>();
  const requestedFetch = new Map<string, string>();
  const seenBlocks = new Set<string>();
  let fetchCount = 0;
  let model = CLI_MODEL || "claude-code-default";
  let raw = "";
  let capturing = false;
  let wroteGuide = false; // after the guide is written, the CLI adds a chat summary; don't show it
  let lastDraft = 0;
  let result: Json | null = null;

  emit({ type: "status", text: "Researching the provider's developer docs" });

  try {
    for await (const line of createInterface({ input: child.stdout })) {
      let o: Json;
      try {
        o = JSON.parse(line) as Json;
      } catch {
        continue;
      }
      if (o.type === "system" && o.subtype === "init" && typeof o.model === "string") {
        model = o.model.replace(/\[.*\]$/, "");
      } else if (o.type === "stream_event" && isObj(o.event)) {
        const ev = o.event;
        if (ev.type === "content_block_start" && isObj(ev.content_block)) {
          capturing = ev.content_block.type === "tool_use" && ev.content_block.name === "StructuredOutput";
          if (capturing) raw = "";
        } else if (ev.type === "content_block_delta" && isObj(ev.delta) && capturing && ev.delta.type === "input_json_delta") {
          raw += String(ev.delta.partial_json ?? "");
          const now = Date.now();
          if (now - lastDraft > 350) {
            lastDraft = now;
            const snap = safePartial(raw);
            if (snap && "verdict" in snap) emit({ type: "draft", guide: snap, chars: raw.length });
          }
        } else if (ev.type === "content_block_stop" && capturing) {
          capturing = false;
          wroteGuide = true;
          const snap = safePartial(raw);
          if (snap) emit({ type: "draft", guide: snap, chars: raw.length });
        }
      } else if (o.type === "assistant" && isObj(o.message) && Array.isArray(o.message.content)) {
        for (const b of o.message.content as Json[]) {
          if (b.type === "text" && typeof b.text === "string" && b.text.trim() && !wroteGuide) {
            const key = `text:${b.text.slice(0, 80)}`;
            if (seenBlocks.has(key)) continue;
            seenBlocks.add(key);
            emit({ type: "progress", text: b.text.trim().slice(0, 400) });
          } else if (b.type === "tool_use" && typeof b.id === "string" && !seenBlocks.has(b.id)) {
            seenBlocks.add(b.id);
            const input = isObj(b.input) ? b.input : {};
            if (b.name === "WebSearch" && typeof input.query === "string") {
              searches.add(b.id);
              emit({ type: "search", id: b.id, query: input.query });
            } else if (b.name === "WebFetch" && typeof input.url === "string") {
              requestedFetch.set(b.id, input.url);
              emit({ type: "fetch", id: b.id, url: input.url });
            }
          }
        }
      } else if (o.type === "user" && isObj(o.message) && Array.isArray(o.message.content)) {
        const detail = o.tool_use_result;
        for (const b of o.message.content as Json[]) {
          if (b.type !== "tool_result" || typeof b.tool_use_id !== "string") continue;
          const id = b.tool_use_id;
          const text = typeof b.content === "string" ? b.content : "";
          if (requestedFetch.has(id)) {
            const requested = requestedFetch.get(id)!;
            const code = isObj(detail) && typeof detail.code === "number" ? detail.code : null;
            const finalUrl = isObj(detail) && typeof detail.url === "string" ? detail.url : requested;
            if (!b.is_error && (code === null || code < 400)) {
              fetchCount++;
              fetched.set(normalizeUrl(finalUrl), null);
              fetched.set(normalizeUrl(requested), null);
              emit({ type: "fetch_result", id, url: finalUrl, title: null });
            } else {
              const why = isObj(detail) && typeof detail.codeText === "string" ? `${code} ${detail.codeText}` : text.slice(0, 80) || "failed";
              emit({ type: "fetch_result", id, url: requested, title: null, error: why });
            }
          } else if (searches.has(id)) {
            const results = searchLinks(detail, text);
            results.forEach((r) => searchResults.add(normalizeUrl(r.url)));
            emit(
              b.is_error
                ? { type: "search_results", id, results: [], error: text.slice(0, 80) || "failed" }
                : { type: "search_results", id, results: results.slice(0, 6) },
            );
          }
        }
      } else if (o.type === "result") {
        result = o;
      }
    }
    const code = await exited;
    if (spawnError) {
      throw new Error(
        (spawnError as NodeJS.ErrnoException).code === "ENOENT"
          ? "Claude Code is not installed on this machine (the `claude` command was not found)."
          : `Could not start Claude Code: ${(spawnError as Error).message}`,
      );
    }
    if (signal.aborted) throw new Error("Stopped.");
    if (!result) throw new Error(`Claude Code exited (${code ?? "killed"}) without a result. ${stderr.slice(-300)}`.trim());
    if (result.is_error) {
      const msg = String(result.result ?? "unknown error");
      if (/401|authenticat|log ?in/i.test(msg)) throw new Error("Claude Code is not signed in. Run `claude auth login` in a terminal, then try again.");
      throw new Error(`Claude Code stopped: ${msg.slice(0, 300)}`);
    }
    const submitted = result.structured_output;
    if (!isObj(submitted)) throw new Error("The agent finished without writing a guide.");
    const problems = checkGuideShape(submitted);
    if (problems.length) throw new Error(`The guide did not match the schema: ${problems.slice(0, 3).join("; ")}`);

    emit({ type: "status", text: "Checking every citation against the pages the agent opened" });
    const totals = { input: 0, output: 0 };
    if (isObj(result.modelUsage)) {
      for (const m of Object.values(result.modelUsage)) {
        if (!isObj(m)) continue;
        totals.input += Number(m.inputTokens ?? 0) + Number(m.cacheReadInputTokens ?? 0) + Number(m.cacheCreationInputTokens ?? 0);
        totals.output += Number(m.outputTokens ?? 0);
      }
    }
    const guide = finalizeGuide(submitted, { fetched, searchResults }, {
      query,
      model,
      seconds: Math.round((Date.now() - started) / 1000),
      engine: "claude-code",
      paidBy: "claude-plan",
      usage: {
        inputTokens: totals.input,
        outputTokens: totals.output,
        searches: searches.size,
        fetches: fetchCount,
        estimatedUsd: Number(result.total_cost_usd ?? 0), // API-equivalent; not charged on a plan
      },
    });
    return { guide, rawInput: raw || JSON.stringify(submitted) };
  } finally {
    clearTimeout(timer);
    signal.removeEventListener("abort", kill);
    if (child.exitCode === null) child.kill("SIGTERM");
    await rm(dir, { recursive: true, force: true }).catch(() => {});
  }
}

/** WebSearch results: structured in tool_use_result.results, or as a "Links: [...]" line in the text. */
function searchLinks(detail: unknown, text: string): { title: string; url: string }[] {
  const out: { title: string; url: string }[] = [];
  const push = (v: unknown) => {
    if (isObj(v) && typeof v.url === "string") out.push({ title: typeof v.title === "string" ? v.title : v.url, url: v.url });
  };
  if (isObj(detail) && Array.isArray(detail.results)) {
    for (const r of detail.results) {
      if (isObj(r) && Array.isArray(r.content)) r.content.forEach(push);
      else push(r);
    }
  }
  if (!out.length) {
    const m = text.match(/Links:\s*(\[[\s\S]*?\])\s*(\n|$)/);
    if (m) {
      try {
        (JSON.parse(m[1]) as unknown[]).forEach(push);
      } catch {
        /* ignore */
      }
    }
  }
  return out;
}
