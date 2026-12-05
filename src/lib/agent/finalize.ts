import "server-only";
import type { Guide } from "../guide-schema";
import { groundSources } from "./grounding";
import { normalizeUrl } from "./events";

/** Shared last step of both engines: ground citations in what the agent saw, then stamp meta. */
export function finalizeGuide(
  submitted: Record<string, unknown>,
  seen: { fetched: Map<string, string | null>; searchResults: Set<string> },
  info: {
    query: string;
    model: string;
    seconds: number;
    engine: NonNullable<Guide["meta"]["engine"]>;
    paidBy: NonNullable<Guide["meta"]["paidBy"]>;
    usage: { inputTokens: number; outputTokens: number; searches: number; fetches: number; estimatedUsd: number };
  },
): Guide {
  const guide = groundSources(submitted as unknown as Guide, seen, normalizeUrl);
  guide.tests = [];
  guide.meta = {
    generatedBy: "live-agent",
    model: info.model,
    createdAt: new Date().toISOString(),
    lastReviewed: null,
    reviewNote: null,
    query: info.query,
    engine: info.engine,
    paidBy: info.paidBy,
    usage: { ...info.usage, seconds: info.seconds, estimatedUsd: Math.round(info.usage.estimatedUsd * 100) / 100 },
  };
  return guide;
}
