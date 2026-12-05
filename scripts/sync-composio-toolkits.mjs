// Pulls Composio's public "Managed OAuth apps" catalog and writes data/composio-toolkits.json.
// Source: https://docs.composio.dev/toolkits/managed-auth.md (no API key needed).
// Usage: node scripts/sync-composio-toolkits.mjs [path-to-local-markdown]
import { readFile, writeFile } from "node:fs/promises";

const SOURCE = "https://docs.composio.dev/toolkits/managed-auth.md";
const local = process.argv[2];
const md = local ? await readFile(local, "utf8") : await (await fetch(SOURCE)).text();

const toolkits = [];
let section = null;
for (const line of md.split("\n")) {
  if (line.startsWith("## Composio-managed OAuth")) section = "managed";
  else if (line.startsWith("## Bring your own OAuth")) section = "byo";
  else if (line.startsWith("## ")) section = null;
  const m = section && line.match(/^\| \[(.+?)\]\((.+?)\) \| `([A-Z0-9_]+)` \|/);
  if (m) toolkits.push({ name: m[1], slug: m[3], managedOAuth: section === "managed", docs: `https://docs.composio.dev${m[2].replace(/\.md$/, "")}` });
}
const managed = toolkits.filter((t) => t.managedOAuth).length;
if (managed < 50 || toolkits.length < 300) throw new Error(`Parse looks wrong: ${managed} managed / ${toolkits.length} total`);
await writeFile(
  new URL("../data/composio-toolkits.json", import.meta.url),
  JSON.stringify({ source: SOURCE, fetchedAt: new Date().toISOString().slice(0, 10), managed, byo: toolkits.length - managed, toolkits }, null, 1) + "\n",
);
console.log(`Wrote ${toolkits.length} toolkits (${managed} managed, ${toolkits.length - managed} bring-your-own)`);
