import Anthropic from "@anthropic-ai/sdk";
import { engineMode, looksLikeKey, runAgent } from "@/lib/agent/engine";
import type { AgentEvent, RecordedEvent, RunRecording } from "@/lib/agent/events";
import { newGuideId, saveRun } from "@/lib/store";

export const runtime = "nodejs";
export const maxDuration = 300; // research usually takes 2–4 minutes

// Best-effort per-IP limit so a public demo can't be used to burn server time (or the server's
// key). In-memory, so it is per server instance; good enough for a demo, not for production.
const hits = new Map<string, number[]>();
const PER_HOUR = Number(process.env.GENERATIONS_PER_HOUR || 5);

function limited(ip: string): boolean {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 3_600_000);
  if (recent.length >= PER_HOUR) return true;
  hits.set(ip, [...recent, now]);
  return false;
}

export async function POST(req: Request) {
  let query = "";
  let visitorKey: string | undefined;
  try {
    const body = (await req.json()) as { query?: unknown; apiKey?: unknown };
    query = typeof body.query === "string" ? body.query.replace(/[\u0000-\u001f]/g, " ").trim() : "";
    if (looksLikeKey(body.apiKey)) visitorKey = body.apiKey.trim();
  } catch {
    // fall through to validation
  }
  if (query.length < 2 || query.length > 120) {
    return Response.json({ error: "Enter an app name or website (2–120 characters)." }, { status: 400 });
  }
  const mode = engineMode();
  if (mode === "visitor-key" && !visitorKey) {
    return Response.json({ error: "Paste an Anthropic API key (it starts with sk-ant-) to run the agent live.", needsKey: true }, { status: 401 });
  }
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (mode !== "claude-code" && limited(ip)) {
    return Response.json({ error: `Limit reached: ${PER_HOUR} live guides per hour. Try a library guide meanwhile.` }, { status: 429 });
  }

  const encoder = new TextEncoder();
  const startedAt = Date.now();
  const recorded: RecordedEvent[] = [];

  const stream = new ReadableStream({
    async start(controller) {
      let open = true;
      const write = (e: AgentEvent | { type: "saved"; id: string }) => {
        if (open) controller.enqueue(encoder.encode(`data: ${JSON.stringify(e)}\n\n`));
      };
      // Every event goes to the browser and into the recording (drafts as a character count only).
      const send = (e: AgentEvent) => {
        const t = Date.now() - startedAt;
        if (e.type === "draft") recorded.push({ t, e: { type: "draft_at", chars: e.chars } });
        else if (e.type !== "done") recorded.push({ t, e });
        write(e);
      };
      // Comment lines keep proxies from closing the connection during long silent stretches.
      const ping = setInterval(() => open && controller.enqueue(encoder.encode(": ping\n\n")), 15_000);
      try {
        const { guide, rawInput } = await runAgent(query, send, req.signal, { visitorKey });
        const id = newGuideId(guide.slug || query);
        const recording: RunRecording = { version: 1, query, startedAt: new Date(startedAt).toISOString(), events: recorded, rawInput };
        await saveRun(id, guide, recording);
        send({ type: "done", guide });
        write({ type: "saved", id });
      } catch (err) {
        let message = "Something went wrong while researching. Try again.";
        if (err instanceof Anthropic.AuthenticationError) {
          message = visitorKey ? "Anthropic rejected that API key. Check it and try again." : "Live generation is not configured on this server.";
        } else if (err instanceof Anthropic.PermissionDeniedError) message = "That API key is not allowed to use this model or web search.";
        else if (err instanceof Anthropic.RateLimitError) message = "The model is rate limited right now. Try again in a minute.";
        else if (err instanceof Anthropic.APIError) message = `Model API error (${err.status}). Try again.`;
        else if (err instanceof Error && !req.signal.aborted) message = err.message;
        // Log the error type and status only: never the request body, which may hold a visitor's key.
        console.error("generate failed:", err instanceof Anthropic.APIError ? `${err.name} ${err.status}` : err instanceof Error ? err.message : "unknown");
        send({ type: "error", message });
      } finally {
        clearInterval(ping);
        open = false;
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      "X-Accel-Buffering": "no",
    },
  });
}
