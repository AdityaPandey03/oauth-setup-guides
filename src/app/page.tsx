import Link from "next/link";
import GenerateForm from "@/components/GenerateForm";
import Directory from "@/components/Directory";
import { library } from "@/lib/library";
import { composioCatalog } from "@/lib/composio";
import { recordedRuns } from "@/lib/recorded";
import { DIFFICULTY, fmtRange } from "@/lib/format";

const SLUG_FOR_TOOLKIT: Record<string, string> = { GMAIL: "gmail", SLACK: "slack", HUBSPOT: "hubspot", SHOPIFY: "shopify", TWITTER: "x" };
const ALIASES: Record<string, string[]> = {
  gmail: ["gmail", "google", "googleworkspace", "googlemail"],
  slack: ["slack"],
  hubspot: ["hubspot"],
  shopify: ["shopify", "myshopify"],
  x: ["x", "twitter", "xcom"],
};

export default function Home() {
  const rows = composioCatalog.toolkits.map((t) => ({ ...t, guide: SLUG_FOR_TOOLKIT[t.slug] ?? null }));
  return (
    <div className="space-y-16">
      <section className="space-y-6 pt-4">
        <div className="max-w-3xl space-y-3">
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Know what it takes to get an OAuth app approved before you start.
          </h1>
          <p className="text-lg text-[var(--muted-strong)]">
            For developers whose AI agent needs users to connect an app. Each guide says where to start, how much hands-on work
            it is, how long approval takes, what can block it, and which steps an agent can do for you.
          </p>
        </div>
        <GenerateForm libraryIndex={library.map((g) => ({ slug: g.slug, name: g.name, aliases: ALIASES[g.slug] ?? [g.slug] }))} />
        {recordedRuns.length > 0 && (
          <p className="text-sm text-[var(--muted)]">
            Or watch a recorded live run, unedited:{" "}
            {recordedRuns.map((r, i) => (
              <span key={r.slug}>
                {i > 0 && ", "}
                <Link href={`/runs/${r.slug}`}>{r.guide.name}</Link>
                {r.guide.meta.usage ? ` (${Math.round(r.guide.meta.usage.seconds / 60)} min)` : ""}
              </span>
            ))}
            .
          </p>
        )}
      </section>

      <section id="library" className="scroll-mt-20 space-y-4">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">Library: checked guides</h2>
          <p className="text-sm text-[var(--muted)]">
            Five apps that cover the range: from self-serve in minutes to weeks of security review or a paid API tier. Claims
            were drafted by research agents from official docs, then separate agents re-checked a sample against the cited pages.
          </p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {library.map((g) => {
            const test = g.milestones.find((m) => m.id === "first_test");
            const prod = g.milestones.find((m) => m.id === "production");
            const tested = g.claims.filter((c) => c.status === "tested" || c.status === "verified").length;
            return (
              <Link
                key={g.slug}
                href={`/guides/${g.slug}`}
                className="group flex flex-col rounded-xl border border-[var(--line)] bg-[var(--card)] p-4 text-[var(--fg)] no-underline transition hover:border-[var(--muted)]"
              >
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-semibold">{g.name}</h3>
                  <span
                    className={`whitespace-nowrap rounded-md px-1.5 py-0.5 text-[11px] font-medium ring-1 ring-inset ${
                      g.composio.managedOAuth
                        ? "bg-emerald-50 text-emerald-800 ring-emerald-600/20 dark:bg-emerald-950 dark:text-emerald-300"
                        : "bg-zinc-100 text-zinc-700 ring-zinc-500/20 dark:bg-zinc-800 dark:text-zinc-300"
                    }`}
                  >
                    {g.composio.managedOAuth ? "Composio-managed" : "Bring your own"}
                  </span>
                </div>
                <p className="mt-1 text-xs text-[var(--muted)]">
                  {g.category} · {DIFFICULTY[g.difficulty]}
                </p>
                <p className="mt-3 line-clamp-3 text-sm text-[var(--muted-strong)]">{g.verdict.headline}</p>
                <dl className="mt-auto grid grid-cols-2 gap-2 pt-4 text-xs">
                  <div>
                    <dt className="text-[var(--muted)]">First test</dt>
                    <dd className="font-semibold tabular-nums">{test ? fmtRange(test.activeWork) : "—"}</dd>
                  </div>
                  <div>
                    <dt className="text-[var(--muted)]">Approval wait</dt>
                    <dd className="font-semibold tabular-nums">{prod?.wait ? fmtRange(prod.wait) : "None"}</dd>
                  </div>
                </dl>
                <p className="mt-3 text-[11px] text-[var(--muted)]">
                  {g.claims.length} claims · {tested} checked or tested · {g.tests.length ? `${g.tests.length} hands-on test${g.tests.length > 1 ? "s" : ""}` : "docs only"}
                </p>
              </Link>
            );
          })}
        </div>
      </section>

      <section id="directory" className="scroll-mt-20 space-y-4">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">All {composioCatalog.toolkits.length} OAuth apps in Composio&apos;s catalog</h2>
          <p className="text-sm text-[var(--muted)]">
            For {composioCatalog.managed} of them Composio already supplies the OAuth app, so a developer can connect users
            without any of this. For the other {composioCatalog.byo}, they must create their own. Pick any app to generate a guide.
          </p>
        </div>
        <Directory rows={rows} source={composioCatalog.source} fetchedAt={composioCatalog.fetchedAt} />
      </section>
    </div>
  );
}
