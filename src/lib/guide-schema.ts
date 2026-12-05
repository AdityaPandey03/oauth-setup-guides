// One schema for both hand-checked library guides and live agent-generated guides.
// The live agent's submit_guide tool uses the JSON Schema exported at the bottom,
// so a generated guide renders with exactly the same page as a library guide.

/** Who does a step. Each step says why it belongs to that party. */
export type Owner =
  | "agent" // an agent with browser/API access to the developer's own account can do it end to end
  | "agent_drafts" // an agent prepares it (copy, config, scope justification, video script); the developer reviews and submits
  | "you" // needs the developer: identity, legal acceptance, payment, DNS/domain, business documents, recording
  | "provider"; // waiting on the provider (review queue, approval)

/**
 * How much to trust a claim.
 * tested     – we did it hands-on in a real account (see guide.tests)
 * verified   – a separate check re-read the cited official source and it supports the claim
 * documented – stated in an official source, not independently re-checked
 * uncertain  – community reports, inference, or sources disagree
 */
export type EvidenceStatus = "tested" | "verified" | "documented" | "uncertain";

export type SourceKind = "official_docs" | "official_policy" | "composio_docs" | "community" | "hands_on";

export interface Source {
  id: string; // "s1"
  title: string;
  url: string;
  kind: SourceKind;
  accessed: string; // YYYY-MM-DD
  /** Live guides only: set by the server from the agent's own tool calls, never by the model. */
  seenAs?: "fetched" | "search_result" | "not_seen";
}

export interface Claim {
  id: string; // "c1"
  text: string; // one checkable sentence
  sourceIds: string[];
  status: EvidenceStatus;
  note?: string; // e.g. what the verifier found, or why it is uncertain
}

export type TimeUnit = "minutes" | "hours" | "days" | "weeks";
export interface Range {
  min: number;
  max: number;
  unit: TimeUnit;
}

/** The two moments a developer cares about: "can I build today?" and "when can I launch?" */
export interface Milestone {
  id: "first_test" | "production";
  label: string; // "Connect your own test account" / "Any user can connect"
  activeWork: Range; // hands-on time
  wait: Range | null; // provider review / approval wait; null when none
  what: string; // what you can do at this point
  limits: string; // limits that still apply (e.g. 100 test users, 7-day refresh tokens)
}

export type Phase = "prepare" | "register" | "configure" | "test" | "review" | "launch";

export interface Step {
  id: string;
  phase: Phase;
  title: string;
  detail: string; // what to do, concretely, including exact field names/values where known
  owner: Owner;
  ownerWhy: string; // why this owner (e.g. "accepting Google Cloud terms is a legal act")
  activeTime: Range;
  wait: Range | null;
  requiredFor: "first_test" | "production";
  links: { label: string; url: string }[];
  claimIds: string[];
}

export interface Guide {
  slug: string; // "gmail"
  name: string; // "Gmail (Google Workspace)"
  website: string;
  category: string; // "Email", "Chat", "CRM", "Commerce", "Social"
  developerPortal: string; // where the OAuth app is created
  docsUrl: string; // main OAuth doc
  composio: {
    toolkitSlug: string | null; // e.g. "GMAIL"
    managedOAuth: boolean | null; // from Composio's managed-auth catalog
    note: string; // what this means for the developer
  };
  verdict: {
    headline: string; // one line: the decision the developer should make
    summary: string; // 2–3 sentences
  };
  difficulty: 1 | 2 | 3 | 4 | 5; // 1 = self-serve in minutes, 5 = gated/paid/long review
  milestones: Milestone[]; // exactly first_test and production
  blockers: { title: string; detail: string; severity: "hard" | "soft"; claimIds: string[] }[];
  prerequisites: { item: string; detail: string; owner: Owner }[];
  steps: Step[];
  oauth: {
    authorizeUrl: string | null;
    tokenUrl: string | null;
    pkce: string | null; // "required" / "supported" / "not supported" / null when unknown
    refreshTokens: string | null; // lifetime/rotation notes
    redirectUriRules: string | null; // https only? localhost allowed? exact match?
    claimIds: string[];
  };
  scopes: { scope: string; tier: string; needsReview: boolean; note: string }[];
  catches: { title: string; detail: string; claimIds: string[] }[]; // nuances that bite people
  handoff: { agentCan: string[]; youMust: string[] };
  claims: Claim[];
  sources: Source[];
  openQuestions: string[]; // what remains uncertain, stated plainly
  tests: { date: string; what: string; result: string; minutes: number | null; account: string }[];
  meta: {
    generatedBy: "library" | "live-agent";
    model: string | null;
    createdAt: string; // ISO
    lastReviewed: string | null; // YYYY-MM-DD
    reviewNote: string | null;
    query?: string; // live guides: what the developer typed
    usage?: { inputTokens: number; outputTokens: number; searches: number; fetches: number; seconds: number; estimatedUsd: number };
    // Live guides: which engine ran and who paid. "claude-code" runs on the author's Claude plan
    // (estimatedUsd is then the API-equivalent cost, not a charge).
    engine?: "anthropic-api" | "claude-code";
    paidBy?: "server-key" | "visitor-key" | "claude-plan";
  };
}

// ---------------------------------------------------------------------------
// JSON Schema (draft-07 subset accepted by Claude strict tool use).
// Every object: additionalProperties false + all properties required.
// ---------------------------------------------------------------------------

const str = { type: "string" } as const;
const strArr = { type: "array", items: str } as const;
const nullableStr = { anyOf: [{ type: "string" }, { type: "null" }] } as const;
const owner = { type: "string", enum: ["agent", "agent_drafts", "you", "provider"] } as const;
const range = {
  type: "object",
  additionalProperties: false,
  required: ["min", "max", "unit"],
  properties: {
    min: { type: "number" },
    max: { type: "number" },
    unit: { type: "string", enum: ["minutes", "hours", "days", "weeks"] },
  },
} as const;
const nullableRange = { anyOf: [range, { type: "null" }] } as const;
const obj = (properties: Record<string, unknown>) => ({
  type: "object",
  additionalProperties: false,
  required: Object.keys(properties),
  properties,
});

export const guideJsonSchema = obj({
  slug: str,
  name: str,
  website: str,
  category: str,
  developerPortal: str,
  docsUrl: str,
  composio: obj({ toolkitSlug: nullableStr, managedOAuth: { anyOf: [{ type: "boolean" }, { type: "null" }] }, note: str }),
  verdict: obj({ headline: str, summary: str }),
  difficulty: { type: "integer", enum: [1, 2, 3, 4, 5] },
  milestones: {
    type: "array",
    items: obj({
      id: { type: "string", enum: ["first_test", "production"] },
      label: str,
      activeWork: range,
      wait: nullableRange,
      what: str,
      limits: str,
    }),
  },
  blockers: {
    type: "array",
    items: obj({ title: str, detail: str, severity: { type: "string", enum: ["hard", "soft"] }, claimIds: strArr }),
  },
  prerequisites: { type: "array", items: obj({ item: str, detail: str, owner }) },
  steps: {
    type: "array",
    items: obj({
      id: str,
      phase: { type: "string", enum: ["prepare", "register", "configure", "test", "review", "launch"] },
      title: str,
      detail: str,
      owner,
      ownerWhy: str,
      activeTime: range,
      wait: nullableRange,
      requiredFor: { type: "string", enum: ["first_test", "production"] },
      links: { type: "array", items: obj({ label: str, url: str }) },
      claimIds: strArr,
    }),
  },
  oauth: obj({
    authorizeUrl: nullableStr,
    tokenUrl: nullableStr,
    pkce: nullableStr,
    refreshTokens: nullableStr,
    redirectUriRules: nullableStr,
    claimIds: strArr,
  }),
  scopes: { type: "array", items: obj({ scope: str, tier: str, needsReview: { type: "boolean" }, note: str }) },
  catches: { type: "array", items: obj({ title: str, detail: str, claimIds: strArr }) },
  handoff: obj({ agentCan: strArr, youMust: strArr }),
  claims: {
    type: "array",
    items: obj({
      id: str,
      text: str,
      sourceIds: strArr,
      status: { type: "string", enum: ["tested", "verified", "documented", "uncertain"] },
      note: str,
    }),
  },
  sources: {
    type: "array",
    items: obj({
      id: str,
      title: str,
      url: str,
      kind: { type: "string", enum: ["official_docs", "official_policy", "composio_docs", "community", "hands_on"] },
      accessed: str,
    }),
  },
  openQuestions: strArr,
});
