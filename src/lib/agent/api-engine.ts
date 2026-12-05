import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { partialParse } from "@anthropic-ai/sdk/_vendor/partial-json-parser/parser";
import type { BetaMessageStreamParams } from "@anthropic-ai/sdk/resources/beta/messages/messages";
import { guideJsonSchema } from "../guide-schema";
import { SYSTEM_PROMPT } from "./prompt";
import { checkGuideShape } from "./grounding";
import { finalizeGuide } from "./finalize";
import { normalizeUrl, type AgentEvent, type EngineResult } from "./events";

// Engine 1: the Claude API with server-side web search and web fetch. Used when the server has
// ANTHROPIC_API_KEY, or when a visitor supplies their own key for one run.

type MessageParam = Anthropic.Beta.Messages.BetaMessageParam;
type ContentBlock = Anthropic.Beta.Messages.BetaContentBlock;

export const API_MODEL = process.env.GUIDE_AGENT_MODEL || "claude-opus-5-5";

// List prices used only for the cost estimate shown in the UI (USD). Check
// https://platform.claude.com/docs/en/about-claude/pricing before relying on them.
const PRICE = { inputPerM: 4, outputPerM: 20, cacheReadPerM: 0.2, cacheWritePerM: 5, perSearch: 0.01 };

const SUBMIT_TOOL = {
  name: "submit_guide",
  description:
    "Submit the finished OAuth setup guide. Call exactly once, after research. The input must follow the schema exactly.",
  strict: true,
  eager_input_streaming: true,
  input_schema: guideJsonSchema as Anthropic.Beta.Messages.BetaTool.InputSchema,
};

const TOOLS: Anthropic.Beta.Messages.BetaToolUnion[] = [
  { type: "web_search_20260209", name: "web_search", max_uses: 10 },
  { type: "web_fetch_20260209", name: "web_fetch", max_uses: 10, max_content_tokens: 20000 },
  SUBMIT_TOOL,
];

export async function runApiAgent(
  query: string,
  emit: (e: AgentEvent) => void,
  signal: AbortSignal,
  opts: { apiKey: string; paidBy: "server-key" | "visitor-key"; userText: string },
): Promise<EngineResult> {
  const started = Date.now();
  const client = new Anthropic({ apiKey: opts.apiKey });

  const messages: MessageParam[] = [{ role: "user", content: opts.userText }];

  // Everything the agent actually saw, used afterwards to check its citations.
  const fetched = new Map<string, string | null>(); // url -> title
  const searchResults = new Set<string>();
  const requestedFetch = new Map<string, string>(); // tool_use_id -> requested url
  const usage = { inputTokens: 0, outputTokens: 0, cacheRead: 0, cacheWrite: 0, searches: 0, fetches: 0 };

  let submitted: Record<string, unknown> | null = null;
  let rawInput = "";
  let nudges = 0;
  let badSubmits = 0;
  let jsonRetries = 0;
  // Newer request options first; if the API rejects them (400), fall back to the plain request once.
  let advanced = true;

  emit({ type: "status", text: "Researching the provider's developer docs" });

  for (let turn = 0; turn < 12 && !submitted; turn++) {
    const body: BetaMessageStreamParams = {
      model: API_MODEL,
      max_tokens: 64000,
      thinking: { type: "adaptive" },
      output_config: { effort: "medium" },
      cache_control: { type: "ephemeral" },
      system: SYSTEM_PROMPT,
      tools: TOOLS,
      messages,
    };
    if (advanced) {
      Object.assign(body, {
        betas: ["thinking-display-updates-2026-08-18", "server-side-fallback-2026-07-01"],
        fallbacks: "default",
        thinking: { type: "adaptive", display: "updates" },
      });
    }
    const stream = client.beta.messages.stream(body, { signal });

    // Progress notes between tool calls arrive as thinking blocks under display: "updates".
    let progress = "";
    stream.on("thinking", (delta) => {
      progress += delta;
    });
    // The guide streams in as the model writes the submit_guide input; keep the raw JSON text.
    const submitIndex = new Set<number>();
    let raw = "";
    let lastDraft = 0;
    stream.on("streamEvent", (ev) => {
      if (ev.type === "content_block_start" && ev.content_block.type === "tool_use" && ev.content_block.name === "submit_guide") {
        submitIndex.add(ev.index);
        raw = "";
      } else if (ev.type === "content_block_delta" && ev.delta.type === "input_json_delta" && submitIndex.has(ev.index)) {
        raw += ev.delta.partial_json;
        const now = Date.now();
        if (now - lastDraft > 350) {
          lastDraft = now;
          const snapshot = safePartial(raw);
          if (snapshot && "verdict" in snapshot) emit({ type: "draft", guide: snapshot, chars: raw.length });
        }
      }
    });
    stream.on("contentBlock", (block: ContentBlock) => {
      if (block.type === "thinking") {
        const text = progress.trim();
        progress = "";
        if (text && text !== "This part of the response was interrupted before it finished.") emit({ type: "progress", text });
      } else if (block.type === "server_tool_use") {
        const input = block.input as { query?: string; url?: string };
        if (block.name === "web_search" && input.query) emit({ type: "search", id: block.id, query: input.query });
        if (block.name === "web_fetch" && input.url) {
          requestedFetch.set(block.id, input.url);
          emit({ type: "fetch", id: block.id, url: input.url });
        }
      } else if (block.type === "web_search_tool_result") {
        if (Array.isArray(block.content)) {
          const results = block.content.map((r) => ({ title: r.title, url: r.url }));
          results.forEach((r) => searchResults.add(normalizeUrl(r.url)));
          emit({ type: "search_results", id: block.tool_use_id, results: results.slice(0, 6) });
        } else {
          emit({ type: "search_results", id: block.tool_use_id, results: [], error: block.content.error_code });
        }
      } else if (block.type === "web_fetch_tool_result") {
        if (block.content.type === "web_fetch_result") {
          const title = block.content.content.title ?? null;
          fetched.set(normalizeUrl(block.content.url), title);
          const requested = requestedFetch.get(block.tool_use_id);
          if (requested) fetched.set(normalizeUrl(requested), title); // count the URL as cited before any redirect
          emit({ type: "fetch_result", id: block.tool_use_id, url: block.content.url, title });
        } else {
          emit({ type: "fetch_result", id: block.tool_use_id, url: requestedFetch.get(block.tool_use_id) ?? "", title: null, error: block.content.error_code });
        }
      }
    });

    let message: Anthropic.Beta.Messages.BetaMessage;
    try {
      message = await stream.finalMessage();
      jsonRetries = 0;
    } catch (err) {
      if (err instanceof Anthropic.BadRequestError && advanced && turn === 0) {
        advanced = false; // an option this account or model doesn't accept: retry plainly
        turn--;
        continue;
      }
      // An unparseable streamed tool input or a dropped connection: re-issue the turn (twice at most).
      if (err instanceof Anthropic.APIError || signal.aborted || jsonRetries++ >= 2) throw err;
      continue;
    }

    usage.inputTokens += message.usage.input_tokens;
    usage.outputTokens += message.usage.output_tokens;
    usage.cacheRead += message.usage.cache_read_input_tokens ?? 0;
    usage.cacheWrite += message.usage.cache_creation_input_tokens ?? 0;
    usage.searches += message.usage.server_tool_use?.web_search_requests ?? 0;
    usage.fetches += message.usage.server_tool_use?.web_fetch_requests ?? 0;

    if (message.stop_reason === "refusal") throw new Error("The model declined this request.");
    if (message.stop_reason === "max_tokens") throw new Error("The guide was too long to finish. Try again.");

    messages.push({ role: "assistant", content: message.content });

    if (message.stop_reason === "pause_turn") continue; // server tools hit their per-turn limit; resume

    const toolUse = message.content.find(
      (b): b is Anthropic.Beta.Messages.BetaToolUseBlock => b.type === "tool_use" && b.name === "submit_guide",
    );
    if (!toolUse) {
      if (nudges++ >= 1) throw new Error("The agent finished without writing a guide.");
      messages.push({ role: "user", content: "Call submit_guide now with what you found." });
      continue;
    }

    const problems = checkGuideShape(toolUse.input);
    if (problems.length) {
      if (badSubmits++ >= 1) throw new Error(`The guide did not match the schema: ${problems.slice(0, 3).join("; ")}`);
      messages.push({
        role: "user",
        content: [
          {
            type: "tool_result",
            tool_use_id: toolUse.id,
            is_error: true,
            content: `INVALID_INPUT: ${problems.slice(0, 10).join("; ")}. Call submit_guide again with the complete guide.`,
          },
        ],
      });
      continue;
    }
    submitted = toolUse.input as Record<string, unknown>;
    rawInput = raw || JSON.stringify(submitted);
  }

  if (!submitted) throw new Error("The agent ran out of turns before writing a guide.");

  emit({ type: "status", text: "Checking every citation against the pages the agent opened" });
  const estimatedUsd =
    (usage.inputTokens * PRICE.inputPerM +
      usage.outputTokens * PRICE.outputPerM +
      usage.cacheRead * PRICE.cacheReadPerM +
      usage.cacheWrite * PRICE.cacheWritePerM) /
      1_000_000 +
    usage.searches * PRICE.perSearch;

  const guide = finalizeGuide(submitted, { fetched, searchResults }, {
    query,
    model: API_MODEL,
    seconds: Math.round((Date.now() - started) / 1000),
    engine: "anthropic-api",
    paidBy: opts.paidBy,
    usage: {
      inputTokens: usage.inputTokens + usage.cacheRead + usage.cacheWrite,
      outputTokens: usage.outputTokens,
      searches: usage.searches,
      fetches: usage.fetches,
      estimatedUsd,
    },
  });
  return { guide, rawInput };
}

export function safePartial(raw: string): Record<string, unknown> | null {
  try {
    const v = partialParse(raw);
    return v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}
