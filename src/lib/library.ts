import type { Guide } from "./guide-schema";
import gmail from "../../data/guides/gmail.json";
import slack from "../../data/guides/slack.json";
import hubspot from "../../data/guides/hubspot.json";
import shopify from "../../data/guides/shopify.json";
import x from "../../data/guides/x.json";

// Hand-checked library. Order runs from "minutes, no review" to "weeks of review / paid gate".
export const library: Guide[] = [hubspot, slack, gmail, shopify, x] as unknown as Guide[];

export const getLibraryGuide = (slug: string) => library.find((g) => g.slug === slug) ?? null;

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

/** Does a typed query name one of the library apps? ("gmail", "slack.com", "Twitter") */
export function findLibraryMatch(query: string): Guide | null {
  const q = norm(query.replace(/^https?:\/\//, "").replace(/^www\./, "").split(/[./]/)[0] ?? "");
  if (!q) return null;
  const aliases: Record<string, string[]> = {
    gmail: ["gmail", "google", "googleworkspace", "googlemail"],
    x: ["x", "twitter", "xcom"],
  };
  return (
    library.find((g) => norm(g.slug) === q || norm(g.name).startsWith(q) || (aliases[g.slug] ?? []).includes(q)) ?? null
  );
}
