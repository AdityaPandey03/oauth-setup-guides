import "server-only";
import { matchToolkits, composioCatalog } from "../composio";
import { userMessage } from "./prompt";
import { runApiAgent } from "./api-engine";
import { runClaudeCodeAgent } from "./claude-code-engine";
import type { AgentEvent, EngineResult } from "./events";

/**
 * Which engine runs a live guide:
 * - "server-key": the server has ANTHROPIC_API_KEY and pays for every run.
 * - "claude-code": local only (GUIDE_ENGINE=claude-code). Runs the Claude Code CLI on the
 *   author's Claude plan. Never used on Vercel: a personal plan must not serve public traffic.
 * - "visitor-key": the default for a public deploy with no key. Each visitor brings their own
 *   Anthropic key for one run; it is used for that request only and never stored or logged.
 */
export type EngineMode = "server-key" | "claude-code" | "visitor-key";

export function engineMode(): EngineMode {
  if (process.env.ANTHROPIC_API_KEY) return "server-key";
  if (process.env.GUIDE_ENGINE === "claude-code" && !process.env.VERCEL) return "claude-code";
  return "visitor-key";
}

export const looksLikeKey = (k: unknown): k is string => typeof k === "string" && /^sk-ant-[A-Za-z0-9_-]{20,200}$/.test(k.trim());

export async function runAgent(
  query: string,
  emit: (e: AgentEvent) => void,
  signal: AbortSignal,
  opts: { visitorKey?: string },
): Promise<EngineResult> {
  emit({ type: "status", text: `Checking Composio's catalog of ${composioCatalog.toolkits.length} OAuth toolkits` });
  const matches = matchToolkits(query);
  emit({ type: "composio", matches });
  const userText = userMessage({ query, composio: matches, today: new Date().toISOString().slice(0, 10) });

  const mode = engineMode();
  if (mode === "server-key") return runApiAgent(query, emit, signal, { apiKey: process.env.ANTHROPIC_API_KEY!, paidBy: "server-key", userText });
  if (mode === "claude-code") return runClaudeCodeAgent(query, emit, signal, { userText });
  if (!opts.visitorKey) throw new Error("This demo needs an Anthropic API key for live runs.");
  return runApiAgent(query, emit, signal, { apiKey: opts.visitorKey, paidBy: "visitor-key", userText });
}
