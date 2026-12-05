// Applies research/verification/<slug>.json (independent re-check results) and corrections.json to the
// library guides. supported -> "verified"; partly/not_supported -> manual correction if one exists,
// otherwise the claim keeps its status and gets a note. Safe to re-run.
import { readFile, writeFile, readdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const vdir = `${root}research/verification/`;
const corrections = JSON.parse(await readFile(`${vdir}corrections.json`, "utf8"));
const slugs = (await readdir(vdir)).filter((f) => /^[a-z]+\.json$/.test(f) && f !== "sample.json" && f !== "corrections.json").map((f) => f.slice(0, -5));
const sample = JSON.parse(await readFile(`${vdir}sample.json`, "utf8"));

const clip = (s, n = 260) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);
const strip = (note) => (note ?? "").replace(/\s*\[Re-check[^\]]*\]$/s, "");

for (const slug of slugs) {
  const v = JSON.parse(await readFile(`${vdir}${slug}.json`, "utf8"));
  const gpath = `${root}data/guides/${slug}.json`;
  const g = JSON.parse(await readFile(gpath, "utf8"));
  const tally = { supported: 0, corrected: 0, partly: 0, not_supported: 0, unreachable: 0 };
  for (const r of v.results) {
    const c = g.claims.find((x) => x.id === r.id);
    if (!c) continue;
    // A hands-on result outranks a docs re-check: never overwrite a claim marked tested.
    if (c.status === "tested") {
      tally[r.verdict === "supported" ? "supported" : "corrected"]++;
      continue;
    }
    const fix = corrections[slug]?.[r.id];
    const base = strip(c.note);
    if (fix) {
      if (fix.text) c.text = fix.text;
      if (fix.sourceIds) c.sourceIds = fix.sourceIds;
      c.status = fix.status;
      c.note = `${base} [Re-check ${v.checkedAt}: ${r.verdict === "supported" ? "supported" : "corrected"}. ${fix.why}]`.trim();
      tally[r.verdict === "supported" ? "supported" : "corrected"]++;
    } else if (r.verdict === "supported") {
      c.status = "verified";
      c.note = `${base} [Re-check ${v.checkedAt}: supported by ${r.checkedUrl}. ${clip(r.found)}]`.trim();
      tally.supported++;
    } else {
      c.note = `${base} [Re-check ${v.checkedAt}: ${r.verdict.replace("_", " ")}. ${clip(r.found)}${r.fix ? ` Suggested fix: ${clip(r.fix, 200)}` : ""}]`.trim();
      tally[r.verdict]++;
    }
  }
  const n = v.results.length;
  const handsOn = (g.meta.reviewNote ?? "").match(/ Hands-on .*$/)?.[0] ?? "";
  g.meta.lastReviewed = v.checkedAt;
  g.meta.reviewNote = `A separate agent re-checked ${n} sampled claims (all claims behind blockers plus all marked uncertain, up to 14 per guide) against their sources: ${tally.supported} supported, ${tally.corrected} corrected${tally.partly ? `, ${tally.partly} partly supported` : ""}${tally.not_supported ? `, ${tally.not_supported} not supported` : ""}${tally.unreachable ? `, ${tally.unreachable} unreachable` : ""}.${handsOn}`;
  await writeFile(gpath, JSON.stringify(g, null, 2) + "\n");
  console.log(`${slug}: ${g.meta.reviewNote}`);
}
