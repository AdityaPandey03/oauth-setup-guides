import type { Claim, Guide, Source } from "../guide-schema";
import { composioCatalog } from "../composio";

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

/**
 * Light structural check of the streamed submit_guide input. Strict tool use constrains the
 * model to the schema, but eager input streaming skips server-side validation, so a cut-off or
 * malformed input has to be caught here before it is saved and rendered.
 */
export function checkGuideShape(input: unknown): string[] {
  const p: string[] = [];
  if (!isObj(input)) return ["input is not an object"];
  for (const k of ["slug", "name", "website", "category", "developerPortal", "docsUrl"]) {
    if (typeof input[k] !== "string") p.push(`${k} must be a string`);
  }
  for (const k of ["composio", "verdict", "oauth", "handoff"]) if (!isObj(input[k])) p.push(`${k} must be an object`);
  for (const k of ["milestones", "blockers", "prerequisites", "steps", "scopes", "catches", "claims", "sources", "openQuestions"]) {
    if (!Array.isArray(input[k])) p.push(`${k} must be an array`);
  }
  if (isObj(input.verdict) && typeof input.verdict.headline !== "string") p.push("verdict.headline missing");
  const ms = input.milestones;
  if (Array.isArray(ms)) {
    const ids = ms.map((m) => (isObj(m) ? m.id : null));
    if (!ids.includes("first_test") || !ids.includes("production")) p.push("milestones need first_test and production");
  }
  if (Array.isArray(input.steps) && input.steps.length === 0) p.push("steps is empty");
  if (Array.isArray(input.steps)) {
    input.steps.forEach((s, i) => {
      if (!isObj(s) || typeof s.title !== "string" || typeof s.owner !== "string" || !isObj(s.activeTime)) p.push(`steps[${i}] incomplete`);
    });
  }
  if (Array.isArray(input.claims)) {
    input.claims.forEach((c, i) => {
      if (!isObj(c) || typeof c.text !== "string" || !Array.isArray(c.sourceIds)) p.push(`claims[${i}] incomplete`);
    });
  }
  return p;
}

const safeUrl = (u: unknown): string | null => {
  if (typeof u !== "string") return null;
  try {
    const url = new URL(u);
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : null;
  } catch {
    return null;
  }
};

/**
 * Checks the agent's citations against what it actually opened in this run, and downgrades
 * claims that rest on pages it never saw. Also replaces the model's Composio status with the
 * catalog's, and drops any non-http(s) link.
 */
export function groundSources(
  guide: Guide,
  seen: { fetched: Map<string, string | null>; searchResults: Set<string> },
  normalize: (u: string) => string = (u) => u,
): Guide {
  const sources: Source[] = [];
  for (const s of guide.sources) {
    const url = safeUrl(s.url);
    if (!url) continue;
    const key = normalize(url);
    const seenAs: Source["seenAs"] = seen.fetched.has(key) ? "fetched" : seen.searchResults.has(key) ? "search_result" : "not_seen";
    sources.push({ ...s, url, seenAs });
  }
  const byId = new Map(sources.map((s) => [s.id, s]));

  const claims: Claim[] = guide.claims.map((c) => {
    const cited = c.sourceIds.map((id) => byId.get(id)).filter((s): s is Source => Boolean(s));
    let status = c.status === "tested" || c.status === "verified" ? "documented" : c.status;
    let note = c.note ?? "";
    if (cited.length === 0) {
      status = "uncertain";
      note = `No source cited. ${note}`.trim();
    } else if (cited.every((s) => s.seenAs === "not_seen")) {
      status = "uncertain";
      note = `The cited page was not opened during research, so the citation is unchecked. ${note}`.trim();
    } else if (status === "documented" && cited.every((s) => s.seenAs !== "fetched")) {
      note = `Based on a search-result snippet; the page itself was not opened. ${note}`.trim();
    }
    return { ...c, status, note };
  });

  // Composio status comes from the catalog, not the model.
  const slug = guide.composio?.toolkitSlug?.toUpperCase() ?? null;
  const toolkit = slug ? composioCatalog.toolkits.find((t) => t.slug === slug) : undefined;
  const composio = toolkit
    ? { ...guide.composio, toolkitSlug: toolkit.slug, managedOAuth: toolkit.managedOAuth }
    : { ...guide.composio, toolkitSlug: null, managedOAuth: null };

  return {
    ...guide,
    website: safeUrl(guide.website) ?? "",
    developerPortal: safeUrl(guide.developerPortal) ?? "",
    docsUrl: safeUrl(guide.docsUrl) ?? "",
    composio,
    steps: guide.steps.map((s) => ({
      ...s,
      links: (s.links ?? []).map((l) => ({ ...l, url: safeUrl(l.url) ?? "" })).filter((l) => l.url),
    })),
    sources,
    claims,
  };
}
