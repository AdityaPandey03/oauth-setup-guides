import catalog from "../../data/composio-toolkits.json";

export interface Toolkit {
  name: string;
  slug: string;
  managedOAuth: boolean;
  docs: string;
}

export const composioCatalog = catalog as {
  source: string;
  fetchedAt: string;
  managed: number;
  byo: number;
  toolkits: Toolkit[];
};

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

/** Turn "https://www.calendly.com/pricing" or "Calendly" into a comparable key ("calendly"). */
export function keyFromQuery(query: string): string {
  const q = query.trim();
  try {
    const url = new URL(/^https?:\/\//i.test(q) ? q : `https://${q}`);
    if (url.hostname.includes(".")) {
      const parts = url.hostname.replace(/^www\./, "").split(".");
      // api.notion.com -> notion, app.hubspot.com -> hubspot, mail.google.com -> google
      return norm(parts.length > 2 ? parts[parts.length - 2] : parts[0]);
    }
  } catch {
    // not a URL; fall through
  }
  return norm(q);
}

/**
 * Best-effort match of a developer's input against Composio's OAuth toolkit catalog.
 * Exact slug/name match first, then a prefix match ("google calendar" -> GOOGLECALENDAR).
 * Several toolkits can share a brand (SLACK and SLACKBOT), so callers get all close matches.
 */
export function matchToolkits(query: string): Toolkit[] {
  const key = keyFromQuery(query);
  if (key.length < 2) return [];
  const exact = composioCatalog.toolkits.filter((t) => norm(t.slug) === key || norm(t.name) === key);
  if (exact.length) {
    const family = composioCatalog.toolkits.filter(
      (t) => !exact.includes(t) && norm(t.slug).startsWith(key) && norm(t.slug).length <= key.length + 6,
    );
    return [...exact, ...family].slice(0, 4);
  }
  return composioCatalog.toolkits.filter((t) => norm(t.slug).startsWith(key) || norm(t.name).startsWith(key)).slice(0, 4);
}
