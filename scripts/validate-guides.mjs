// Checks every library guide: required fields, enums, and that every claimId/sourceId resolves.
// Usage: node scripts/validate-guides.mjs [file ...]   (default: data/guides/*.json)
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";

import { fileURLToPath } from "node:url";
const dir = fileURLToPath(new URL("../data/guides/", import.meta.url));
const files = process.argv.slice(2).length ? process.argv.slice(2) : (await readdir(dir)).filter((f) => f.endsWith(".json")).map((f) => path.join(dir, f));

const OWNERS = ["agent", "agent_drafts", "you", "provider"];
const STATUS = ["tested", "verified", "documented", "uncertain"];
const UNITS = ["minutes", "hours", "days", "weeks"];
const KINDS = ["official_docs", "official_policy", "composio_docs", "community", "hands_on"];
const TOP = ["slug", "name", "website", "category", "developerPortal", "docsUrl", "composio", "verdict", "difficulty", "milestones", "blockers", "prerequisites", "steps", "oauth", "scopes", "catches", "handoff", "claims", "sources", "openQuestions", "tests", "meta"];

let failed = 0;
for (const f of files) {
  const errs = [];
  let g;
  try {
    g = JSON.parse(await readFile(f, "utf8"));
  } catch (e) {
    console.log(`✗ ${path.basename(f)}: not valid JSON (${e.message})`);
    failed++;
    continue;
  }
  for (const k of TOP) if (!(k in g)) errs.push(`missing ${k}`);
  const claimIds = new Set((g.claims ?? []).map((c) => c.id));
  const sourceIds = new Set((g.sources ?? []).map((s) => s.id));
  const range = (r, where) => {
    if (r === null) return;
    if (!r || typeof r.min !== "number" || typeof r.max !== "number" || !UNITS.includes(r.unit) || r.min > r.max) errs.push(`bad range at ${where}`);
  };
  const refs = (ids, where) => (ids ?? []).forEach((id) => !claimIds.has(id) && errs.push(`${where} cites missing claim ${id}`));

  const ms = (g.milestones ?? []).map((m) => m.id);
  if (!ms.includes("first_test") || !ms.includes("production")) errs.push("milestones need first_test and production");
  (g.milestones ?? []).forEach((m, i) => (range(m.activeWork, `milestones[${i}].activeWork`), range(m.wait, `milestones[${i}].wait`)));
  (g.steps ?? []).forEach((s, i) => {
    if (!OWNERS.includes(s.owner)) errs.push(`steps[${i}] bad owner ${s.owner}`);
    if (!["first_test", "production"].includes(s.requiredFor)) errs.push(`steps[${i}] bad requiredFor`);
    range(s.activeTime, `steps[${i}].activeTime`);
    range(s.wait, `steps[${i}].wait`);
    refs(s.claimIds, `steps[${i}]`);
  });
  (g.prerequisites ?? []).forEach((p, i) => !OWNERS.includes(p.owner) && errs.push(`prerequisites[${i}] bad owner`));
  (g.blockers ?? []).forEach((b, i) => refs(b.claimIds, `blockers[${i}]`));
  (g.catches ?? []).forEach((c, i) => refs(c.claimIds, `catches[${i}]`));
  refs(g.oauth?.claimIds, "oauth");
  (g.claims ?? []).forEach((c) => {
    if (!STATUS.includes(c.status)) errs.push(`claim ${c.id} bad status ${c.status}`);
    if (!c.sourceIds?.length) errs.push(`claim ${c.id} has no source`);
    (c.sourceIds ?? []).forEach((s) => !sourceIds.has(s) && errs.push(`claim ${c.id} cites missing source ${s}`));
  });
  (g.sources ?? []).forEach((s) => {
    if (!KINDS.includes(s.kind)) errs.push(`source ${s.id} bad kind ${s.kind}`);
    if (!/^https:\/\//.test(s.url)) errs.push(`source ${s.id} url not https`);
  });
  const used = new Set((g.claims ?? []).flatMap((c) => c.sourceIds ?? []));
  const unused = [...sourceIds].filter((s) => !used.has(s));
  const counts = STATUS.map((s) => `${(g.claims ?? []).filter((c) => c.status === s).length} ${s}`).join(", ");
  if (errs.length) {
    failed++;
    console.log(`✗ ${path.basename(f)}\n  - ${errs.slice(0, 20).join("\n  - ")}`);
  } else {
    console.log(`✓ ${path.basename(f)}: ${g.steps.length} steps, ${g.claims.length} claims (${counts}), ${g.sources.length} sources${unused.length ? `, unused sources: ${unused.join(" ")}` : ""}`);
  }
}
process.exit(failed ? 1 : 0);
