import type { Metadata } from "next";
import Link from "next/link";
import { library } from "@/lib/library";
import { EVIDENCE, OWNER } from "@/lib/format";
import corrections from "../../../research/verification/corrections.json";

export const metadata: Metadata = { title: "Method · OAuth Setup Guides" };

function H({ children }: { children: React.ReactNode }) {
  return <h2 className="mb-3 mt-12 text-xl font-extrabold tracking-tight sm:text-2xl">{children}</h2>;
}

export default function Method() {
  const claims = library.flatMap((g) => g.claims);
  const by = (s: string) => claims.filter((c) => c.status === s).length;
  const tests = library.flatMap((g) => g.tests.map((t) => ({ ...t, app: g.name })));
  return (
    <div className="glass-strong sheen mx-auto max-w-3xl rounded-[32px] p-6 text-[15px] leading-relaxed sm:p-10">
      <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--accent)]">Method</p>
      <h1 className="mt-1 text-3xl font-extrabold tracking-[-0.03em] sm:text-5xl">How these guides are made</h1>
      <p className="mt-3 text-[var(--muted-strong)]">
        The developer&apos;s real question is not &ldquo;how does OAuth work&rdquo;. It is &ldquo;can I build today, when can I
        launch, and what could stop me&rdquo;. Every guide is organised around that.
      </p>

      <H>What a provider OAuth app is</H>
      <p>
        Three things get confused. The <strong>provider OAuth app</strong> is registered once with Slack, Google and so on: it
        holds the client ID and secret, the redirect URLs, the scopes it may ask for, and the name and logo users see on the
        consent screen. Your <strong>integration</strong> (an auth config in Composio) points at one OAuth app. Each{" "}
        <strong>user connection</strong> is a token issued when one of your users clicks Allow on that consent screen.
      </p>
      <div className="my-5 grid gap-2 sm:grid-cols-[1fr_auto_1fr_auto_1fr] sm:items-stretch">
        {[
          ["Provider OAuth app", "One per product. Client ID and secret, redirect URLs, scopes, consent-screen branding. Approval and review apply here."],
          ["Your integration", "Your agent's config that uses the app. In Composio: an auth config, with Composio's managed app or your own."],
          ["Users' connections", "One token per user, issued when they click Allow. Limits like 100 test users or 25 connections apply here."],
        ].map(([t, d], i, all) => (
          <div key={t} className="contents">
            <div className="rounded-2xl bg-[var(--chip)] p-4 text-sm">
              <p className="font-extrabold">{t}</p>
              <p className="mt-1 text-[var(--muted-strong)]">{d}</p>
            </div>
            {i < all.length - 1 && <span className="hidden items-center justify-center text-xl text-[var(--muted)] sm:flex" aria-hidden>→</span>}
          </div>
        ))}
      </div>
      <p>
        That is why the first question is whether you need your own app at all. With a Composio-managed app, users see
        Composio on the consent screen and you can connect them today. With your own app you control the name, scopes and rate
        limits, but the provider&apos;s review is on you, and that is what these guides cover.
      </p>

      <H>Two milestones, not one timeline</H>
      <p>
        Most providers let you connect your own test account within an hour, and then make you wait days or weeks before
        strangers can connect. Mixing the two is why developers can&apos;t tell whether setup is &ldquo;an hour or weeks&rdquo;. Each
        guide gives both: <strong>first test</strong> (what you can build today, and its limits) and <strong>production</strong>{" "}
        (any user can connect). Each has hands-on work and approval wait as separate numbers, because an hour of work and three
        weeks of waiting are planned differently.
      </p>

      <H>Who does each step</H>
      <ul className="space-y-2">
        {(Object.keys(OWNER) as (keyof typeof OWNER)[]).map((k) => (
          <li key={k} className="flex gap-3">
            <span className={`h-fit whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-bold ring-1 ring-inset ${OWNER[k].cls}`}>{OWNER[k].label}</span>
            <span>
              {k === "agent" && "An agent with access to your own signed-in developer account could do it end to end: console forms, app manifests, redirect URIs, a test OAuth run."}
              {k === "agent_drafts" && "The agent can prepare it, but a person must review and submit: privacy policy, scope justifications, the review submission, a demo-video script."}
              {k === "you" && "Needs your identity, legal acceptance, money or proof of ownership: creating accounts, accepting terms, paying, DNS verification, recording a video, a paid security assessment."}
              {k === "provider" && "Time spent in the provider's queue. Nobody can speed this up, so it is planned around, not worked on."}
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-[var(--muted-strong)]">
        The line is drawn at legal and identity acts, not at technical difficulty. An agent can fill in a consent screen, but
        it should not accept terms of service or send a security assessment fee for you.
      </p>

      <H>Evidence levels</H>
      <ul className="space-y-2">
        {(Object.keys(EVIDENCE) as (keyof typeof EVIDENCE)[]).map((k) => (
          <li key={k} className="flex gap-3">
            <span className={`h-fit whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-bold ring-1 ring-inset ${EVIDENCE[k].cls}`}>{EVIDENCE[k].label}</span>
            <span>{EVIDENCE[k].help}</span>
          </li>
        ))}
      </ul>
      <p className="mt-2">
        Across the library: {claims.length} claims, {by("tested")} tested, {by("verified")} verified, {by("documented")}{" "}
        documented, {by("uncertain")} uncertain. Approval times are the weakest evidence: most providers publish none, so those
        numbers come from forum reports and are marked uncertain.
      </p>

      <H>How the library was built</H>
      <ol className="list-decimal space-y-2 pl-5">
        <li>
          <strong>Catalog.</strong> Composio&apos;s public managed-auth page lists which toolkits Composio already supplies an OAuth
          app for. A script pulls it into the app (687 toolkits), so every guide starts with &ldquo;do you need to do this at all?&rdquo;.
        </li>
        <li>
          <strong>Research agents.</strong> One agent per app, briefed with the same rubric the live agent uses (
          <code>research/BRIEF.md</code>). They read official docs and wrote structured guides where every claim points to its
          sources.
        </li>
        <li>
          <strong>Independent re-check.</strong> Separate agents, with no stake in the draft, re-opened the cited pages for a
          sample of claims: every claim behind a blocker, plus every claim marked uncertain. Verdicts and corrections are kept
          in <code>research/verification/</code>; a &ldquo;partly supported&rdquo; claim was rewritten, not rounded up.
        </li>
        <li>
          <strong>Hands-on setup.</strong> {tests.length
            ? `${tests.length} setup attempts in real accounts (${[...new Set(tests.map((t) => t.app))].join(", ")}), recorded under each guide.`
            : "No setup has been attempted in real accounts yet; each guide says so where the results would go."}{" "}
          No app was submitted for review.
        </li>
      </ol>

      <H>What the checks changed</H>
      <p>The re-check found 8 claims only partly supported. Each was rewritten or kept uncertain, not rounded up:</p>
      <ul className="mt-3 space-y-1.5 text-sm">
        {Object.entries(corrections as Record<string, Record<string, { why?: string }> | string>)
          .filter(([app]) => !app.startsWith("_"))
          .flatMap(([app, items]) =>
            Object.entries(items as Record<string, { why?: string }>).map(([id, x]) => (
              <li key={app + id} className="flex gap-2">
                <span className="shrink-0 rounded-full bg-[var(--chip)] px-2 py-0.5 font-mono text-[11px] font-bold">
                  {app} {id}
                </span>
                <span className="text-[var(--muted-strong)]">{x.why}</span>
              </li>
            )),
          )}
      </ul>
      {tests.length > 0 && (
        <>
          <p className="mt-5">Hands-on, in a real account:</p>
          <ul className="mt-3 space-y-2 text-sm">
            {tests.map((t, i) => (
              <li key={i} className="rounded-2xl bg-[var(--chip)] p-3">
                <p className="font-bold">
                  {t.app}: {t.what}
                </p>
                <p className="mt-1 text-[var(--muted-strong)]">{t.result}</p>
              </li>
            ))}
          </ul>
        </>
      )}

      <H>How a live guide is made</H>
      <ol className="list-decimal space-y-2 pl-5">
        <li>The input is matched against Composio&apos;s catalog and the library.</li>
        <li>
          Claude (with web search and web fetch) researches the provider with the same rubric and writes the guide through
          one tool call, whose schema is the same one the library uses, so the page renders identically. You watch the
          searches, the pages it opens and the guide filling in.
        </li>
        <li>
          The server then checks every citation against the pages the agent actually opened in that run. A claim that rests
          only on a page it never opened is downgraded to uncertain, whatever the model said. Composio&apos;s managed status is
          taken from the catalog, not from the model.
        </li>
        <li>
          The guide is saved with a recording of the run, and gets a share link. It is labelled as agent-written and not
          reviewed, and the link can replay how it was researched.
        </li>
      </ol>
      <p className="mt-3">
        Who pays for the model: on the author&apos;s laptop, live runs go through Claude Code on a Claude plan (no API key, no
        per-call charge). A personal plan must not serve a public website, so the public copy asks each visitor for their own
        Anthropic API key, used for one run and never stored. Anyone without a key can watch recorded real runs instead. With
        a server key set, the same code runs for everyone.
      </p>

      <H>From 5 apps to 100</H>
      <p>
        The same agent runs as a batch over a priority list (most-requested toolkits without Composio-managed OAuth first). Each
        guide then enters a review queue: a verifier re-checks blocker and uncertain claims, and a person signs off before it is
        listed. Guides go stale when providers change policy (every one of these five changed something material in 2025 or 2026), so each
        guide records when it was checked, and a scheduled re-run can diff the new guide against the old one and flag changes for
        review.
      </p>

      <H>Limits</H>
      <ul className="list-disc space-y-1 pl-5">
        <li>Approval times are mostly community reports. Providers rarely publish them.</li>
        <li>No app was taken through a real provider review; that needs a real product and weeks.</li>
        <li>Live guides are only as good as what the agent finds in a few minutes; they are labelled and never auto-listed.</li>
        <li>The live endpoint is rate-limited per IP; the limit is in memory, so it is per server instance.</li>
        <li>The public copy only runs live with a visitor&apos;s own API key; otherwise it shows recorded runs.</li>
      </ul>
      <p className="mt-8">
        <Link href="/">Back to the library</Link>
      </p>
    </div>
  );
}
