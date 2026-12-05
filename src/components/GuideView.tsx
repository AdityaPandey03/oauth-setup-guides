import type { Claim, Guide, Milestone, Source, Step } from "@/lib/guide-schema";
import { DIFFICULTY, EVIDENCE, OWNER, fmtRange, toMinutes } from "@/lib/format";

// Renders library guides, saved live guides and the half-written draft that streams in while
// the agent works, so every field is treated as possibly missing.

const arr = <T,>(v: T[] | undefined | null): T[] => (Array.isArray(v) ? v.filter(Boolean) : []);
const ext = (url: string) => ({ href: url, target: "_blank", rel: "noopener noreferrer" });

function Pill({ cls, children, title }: { cls: string; children: React.ReactNode; title?: string }) {
  return (
    <span title={title} className={`inline-flex items-center whitespace-nowrap rounded-md px-1.5 py-0.5 text-xs font-medium ring-1 ring-inset ${cls}`}>
      {children}
    </span>
  );
}

function OwnerBadge({ owner }: { owner: Step["owner"] }) {
  const o = OWNER[owner] ?? OWNER.you;
  return <Pill cls={o.cls}>{o.label}</Pill>;
}

function ClaimChips({ ids, claims }: { ids: string[] | undefined; claims: Map<string, Claim> }) {
  const list = arr(ids)
    .map((id) => claims.get(id))
    .filter((c): c is Claim => Boolean(c));
  if (!list.length) return null;
  return (
    <span className="inline-flex flex-wrap gap-1 align-middle">
      {list.map((c) => {
        const e = EVIDENCE[c.status] ?? EVIDENCE.uncertain;
        return (
          <a key={c.id} href={`#claim-${c.id}`} title={`${e.label}: ${c.text}`} className={`rounded px-1 text-[11px] font-medium ring-1 ring-inset no-underline ${e.cls}`}>
            {c.id} · {e.label}
          </a>
        );
      })}
    </span>
  );
}

function Section({ id, title, children, hint }: { id: string; title: string; children: React.ReactNode; hint?: string }) {
  return (
    <section id={id} className="scroll-mt-20">
      <div className="mb-3 flex items-baseline justify-between gap-4">
        <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
        {hint && <p className="text-xs text-[var(--muted)]">{hint}</p>}
      </div>
      {children}
    </section>
  );
}

function TimeBar({ m }: { m: Milestone }) {
  // Log scale so minutes of work and weeks of waiting fit on one bar.
  const work = Math.log10(1 + toMinutes(m.activeWork));
  const wait = m.wait ? Math.log10(1 + toMinutes(m.wait)) : 0;
  const total = Math.max(work + wait, 0.01);
  return (
    <div className="mt-3 flex h-2.5 w-full overflow-hidden rounded-full bg-[var(--track)]" aria-hidden>
      <div className="h-full bg-[var(--ink)]" style={{ width: `${(work / total) * 100}%` }} />
      {wait > 0 && <div className="h-full stripes" style={{ width: `${(wait / total) * 100}%` }} />}
    </div>
  );
}

function MilestoneCard({ m, index }: { m: Milestone; index: number }) {
  return (
    <div className="rounded-xl border border-[var(--line)] bg-[var(--card)] p-4">
      <p className="text-xs font-medium uppercase tracking-wide text-[var(--muted)]">
        {index === 0 ? "Milestone 1 · Build today" : "Milestone 2 · Launch"}
      </p>
      <h3 className="mt-1 font-semibold">{m.label}</h3>
      <dl className="mt-3 grid grid-cols-2 gap-2 text-sm">
        <div>
          <dt className="text-xs text-[var(--muted)]">Hands-on work</dt>
          <dd className="font-semibold tabular-nums">{fmtRange(m.activeWork)}</dd>
        </div>
        <div>
          <dt className="text-xs text-[var(--muted)]">Approval wait</dt>
          <dd className="font-semibold tabular-nums">{m.wait ? fmtRange(m.wait) : "None"}</dd>
        </div>
      </dl>
      <TimeBar m={m} />
      {m.what && <p className="mt-3 text-sm">{m.what}</p>}
      {m.limits && (
        <p className="mt-2 text-sm text-[var(--muted)]">
          <span className="font-medium text-[var(--fg)]">Limits: </span>
          {m.limits}
        </p>
      )}
    </div>
  );
}

function StepCard({ s, n, claims }: { s: Step; n: number; claims: Map<string, Claim> }) {
  return (
    <li className="relative rounded-xl border border-[var(--line)] bg-[var(--card)] p-4">
      <div className="flex flex-wrap items-start gap-x-3 gap-y-2">
        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--ink)] text-xs font-semibold text-[var(--bg)]">{n}</span>
        <h4 className="min-w-0 flex-1 font-semibold leading-6">{s.title}</h4>
        <div className="flex flex-wrap gap-1.5">
          {s.owner && <OwnerBadge owner={s.owner} />}
          {s.activeTime && <Pill cls="bg-[var(--chip)] text-[var(--fg)] ring-[var(--line)]">{fmtRange(s.activeTime)}</Pill>}
          {s.wait && <Pill cls="stripes-soft text-[var(--fg)] ring-[var(--line)]">wait {fmtRange(s.wait)}</Pill>}
        </div>
      </div>
      <div className="mt-2 space-y-2 pl-9 text-sm">
        {s.detail && <p className="whitespace-pre-line">{s.detail}</p>}
        {s.ownerWhy && <p className="text-[var(--muted)]">Why: {s.ownerWhy}</p>}
        {(arr(s.links).length > 0 || arr(s.claimIds).length > 0) && (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            {arr(s.links).map((l) => (
              <a key={l.url} {...ext(l.url)} className="text-sm">
                {l.label} ↗
              </a>
            ))}
            <ClaimChips ids={s.claimIds} claims={claims} />
          </div>
        )}
      </div>
    </li>
  );
}

function SourceLink({ s }: { s: Source }) {
  const seen =
    s.seenAs === "fetched" ? "opened by agent" : s.seenAs === "search_result" ? "search snippet only" : s.seenAs === "not_seen" ? "not opened" : null;
  return (
    <span className="block">
      <a {...ext(s.url)}>{s.title || s.url}</a>
      <span className="text-xs text-[var(--muted)]">
        {" "}
        · {s.kind?.replace("_", " ")}
        {seen && ` · ${seen}`}
      </span>
    </span>
  );
}

export default function GuideView({ guide, draft = false }: { guide: Partial<Guide>; draft?: boolean }) {
  const claims = new Map(arr(guide.claims).map((c) => [c.id, c]));
  const sources = new Map(arr(guide.sources).map((s) => [s.id, s]));
  const milestones = arr(guide.milestones);
  const steps = arr(guide.steps);
  const testSteps = steps.filter((s) => s.requiredFor !== "production");
  const prodSteps = steps.filter((s) => s.requiredFor === "production");
  const counts = arr(guide.claims).reduce<Record<string, number>>((acc, c) => ((acc[c.status] = (acc[c.status] ?? 0) + 1), acc), {});
  const c = guide.composio;
  const tests = arr(guide.tests);

  return (
    <article className="space-y-10">
      {/* Header */}
      <header className="space-y-4">
        <div className="flex flex-wrap items-center gap-2 text-sm text-[var(--muted)]">
          {guide.category && <span>{guide.category}</span>}
          {guide.difficulty && (
            <>
              <span aria-hidden>·</span>
              <span>
                Difficulty {guide.difficulty}/5 · {DIFFICULTY[guide.difficulty]}
              </span>
            </>
          )}
          {guide.website && (
            <>
              <span aria-hidden>·</span>
              <a {...ext(guide.website)}>{guide.website.replace(/^https?:\/\//, "").replace(/\/$/, "")}</a>
            </>
          )}
        </div>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{guide.name || "…"}</h1>
        {guide.verdict?.headline && (
          <div className="rounded-xl border-l-4 border-[var(--ink)] bg-[var(--card)] p-4 shadow-sm ring-1 ring-[var(--line)]">
            <p className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">Verdict</p>
            <p className="mt-1 text-lg font-semibold leading-snug">{guide.verdict.headline}</p>
            {guide.verdict.summary && <p className="mt-2 text-[15px] text-[var(--muted-strong)]">{guide.verdict.summary}</p>}
          </div>
        )}
        {c && (c.toolkitSlug || c.note) && (
          <div className="flex flex-col gap-1 rounded-xl bg-[var(--card)] p-4 ring-1 ring-[var(--line)] sm:flex-row sm:items-start sm:gap-3">
            <Pill
              cls={
                c.managedOAuth
                  ? "bg-emerald-50 text-emerald-800 ring-emerald-600/20 dark:bg-emerald-950 dark:text-emerald-300"
                  : "bg-zinc-100 text-zinc-700 ring-zinc-500/20 dark:bg-zinc-800 dark:text-zinc-300"
              }
            >
              Composio {c.toolkitSlug ?? "—"} ·{" "}
              {c.managedOAuth === true ? "managed OAuth available" : c.managedOAuth === false ? "bring your own OAuth app" : "not in catalog"}
            </Pill>
            {c.note && <p className="text-sm">{c.note}</p>}
          </div>
        )}
      </header>

      {milestones.length > 0 && (
        <Section id="time" title="How long it takes" hint="Solid = your hands-on time · striped = waiting on the provider (log scale)">
          <div className="grid gap-3 md:grid-cols-2">
            {milestones.map((m, i) => (
              <MilestoneCard key={m.id ?? i} m={m} index={i} />
            ))}
          </div>
        </Section>
      )}

      {arr(guide.blockers).length > 0 && (
        <Section id="blockers" title="What can block or delay approval">
          <ul className="space-y-2">
            {arr(guide.blockers).map((b, i) => (
              <li key={i} className="flex items-start gap-3 rounded-xl border border-[var(--line)] bg-[var(--card)] p-3 text-sm">
                <Pill cls={b.severity === "hard" ? "bg-red-50 text-red-800 ring-red-600/20 dark:bg-red-950 dark:text-red-300" : "bg-amber-50 text-amber-900 ring-amber-600/25 dark:bg-amber-950 dark:text-amber-300"}>
                  {b.severity === "hard" ? "Hard gate" : "Delay risk"}
                </Pill>
                <div className="min-w-0">
                  <p className="font-medium">{b.title}</p>
                  <p className="text-[var(--muted-strong)]">{b.detail}</p>
                  <ClaimChips ids={b.claimIds} claims={claims} />
                </div>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {arr(guide.prerequisites).length > 0 && (
        <Section id="before" title="Have these ready first">
          <ul className="grid gap-2 sm:grid-cols-2">
            {arr(guide.prerequisites).map((p, i) => (
              <li key={i} className="rounded-xl border border-[var(--line)] bg-[var(--card)] p-3 text-sm">
                <div className="flex items-start justify-between gap-2">
                  <p className="font-medium">{p.item}</p>
                  {p.owner && <OwnerBadge owner={p.owner} />}
                </div>
                <p className="mt-1 text-[var(--muted-strong)]">{p.detail}</p>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {steps.length > 0 && (
        <Section id="steps" title="Steps" hint="Each step says who does it and why">
          {testSteps.length > 0 && (
            <>
              <h3 className="mb-2 text-sm font-semibold text-[var(--muted-strong)]">To your first test connection</h3>
              <ol className="mb-6 space-y-2">
                {testSteps.map((s, i) => (
                  <StepCard key={s.id ?? i} s={s} n={i + 1} claims={claims} />
                ))}
              </ol>
            </>
          )}
          {prodSteps.length > 0 && (
            <>
              <h3 className="mb-2 text-sm font-semibold text-[var(--muted-strong)]">To production (any user can connect)</h3>
              <ol className="space-y-2">
                {prodSteps.map((s, i) => (
                  <StepCard key={s.id ?? i} s={s} n={testSteps.length + i + 1} claims={claims} />
                ))}
              </ol>
            </>
          )}
        </Section>
      )}

      {guide.handoff && (arr(guide.handoff.agentCan).length > 0 || arr(guide.handoff.youMust).length > 0) && (
        <Section id="handoff" title="What an agent can do for you, and where you take over">
          <div className="grid gap-3 md:grid-cols-2">
            <div className="rounded-xl border border-[var(--line)] bg-[var(--card)] p-4">
              <p className="mb-2"><Pill cls={OWNER.agent.cls}>Agent can do</Pill></p>
              <ul className="list-disc space-y-1 pl-5 text-sm">
                {arr(guide.handoff.agentCan).map((x, i) => <li key={i}>{x}</li>)}
              </ul>
            </div>
            <div className="rounded-xl border border-[var(--line)] bg-[var(--card)] p-4">
              <p className="mb-2"><Pill cls={OWNER.you.cls}>You must</Pill></p>
              <ul className="list-disc space-y-1 pl-5 text-sm">
                {arr(guide.handoff.youMust).map((x, i) => <li key={i}>{x}</li>)}
              </ul>
            </div>
          </div>
        </Section>
      )}

      {arr(guide.catches).length > 0 && (
        <Section id="catches" title="Catches">
          <ul className="space-y-2">
            {arr(guide.catches).map((x, i) => (
              <li key={i} className="rounded-xl border border-[var(--line)] bg-[var(--card)] p-3 text-sm">
                <p className="font-medium">{x.title}</p>
                <p className="text-[var(--muted-strong)]">{x.detail}</p>
                <ClaimChips ids={x.claimIds} claims={claims} />
              </li>
            ))}
          </ul>
        </Section>
      )}

      {(guide.oauth || arr(guide.scopes).length > 0) && (
        <Section id="reference" title="OAuth reference">
          {guide.oauth && (
            <dl className="divide-y divide-[var(--line)] rounded-xl border border-[var(--line)] bg-[var(--card)] text-sm">
              {(
                [
                  ["Authorize URL", guide.oauth.authorizeUrl],
                  ["Token URL", guide.oauth.tokenUrl],
                  ["PKCE", guide.oauth.pkce],
                  ["Refresh tokens", guide.oauth.refreshTokens],
                  ["Redirect URI rules", guide.oauth.redirectUriRules],
                  ["Developer portal", guide.developerPortal],
                  ["Main OAuth doc", guide.docsUrl],
                ] as const
              ).map(([k, v]) => (
                <div key={k} className="grid gap-1 p-3 sm:grid-cols-[10rem_1fr]">
                  <dt className="text-[var(--muted)]">{k}</dt>
                  <dd className="min-w-0 break-words font-mono text-[13px]">{v || "Unknown"}</dd>
                </div>
              ))}
              {arr(guide.oauth.claimIds).length > 0 && (
                <div className="p-3">
                  <ClaimChips ids={guide.oauth.claimIds} claims={claims} />
                </div>
              )}
            </dl>
          )}
          {arr(guide.scopes).length > 0 && (
            <div className="mt-3 overflow-x-auto rounded-xl border border-[var(--line)] bg-[var(--card)]">
              <table className="w-full text-left text-sm">
                <thead className="text-xs text-[var(--muted)]">
                  <tr>
                    <th className="p-3 font-medium">Scope</th>
                    <th className="p-3 font-medium">Tier</th>
                    <th className="p-3 font-medium">Review?</th>
                    <th className="p-3 font-medium">Note</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--line)]">
                  {arr(guide.scopes).map((s, i) => (
                    <tr key={i} className="align-top">
                      <td className="p-3 font-mono text-[13px] break-all">{s.scope}</td>
                      <td className="p-3">{s.tier}</td>
                      <td className="p-3">{s.needsReview ? "Yes" : "No"}</td>
                      <td className="p-3 text-[var(--muted-strong)]">{s.note}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Section>
      )}

      {(tests.length > 0 || guide.meta?.generatedBy === "library") && !draft && (
        <Section id="tests" title="What we tried hands-on">
          {tests.length ? (
            <ul className="space-y-2">
              {tests.map((t, i) => (
                <li key={i} className="rounded-xl border border-[var(--line)] bg-[var(--card)] p-3 text-sm">
                  <div className="flex flex-wrap items-center gap-2">
                    <Pill cls={EVIDENCE.tested.cls}>Tested {t.date}</Pill>
                    <span className="font-medium">{t.what}</span>
                    {t.minutes != null && <span className="text-[var(--muted)]">· {t.minutes} min</span>}
                  </div>
                  <p className="mt-1 text-[var(--muted-strong)]">{t.result}</p>
                  <p className="mt-1 text-xs text-[var(--muted)]">Account: {t.account}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-[var(--muted)]">Not attempted for this app. The guidance rests on the sources below.</p>
          )}
        </Section>
      )}

      {arr(guide.claims).length > 0 && (
        <Section
          id="evidence"
          title="Evidence"
          hint={Object.entries(counts)
            .map(([k, v]) => `${v} ${EVIDENCE[k as keyof typeof EVIDENCE]?.label.toLowerCase() ?? k}`)
            .join(" · ")}
        >
          <div className="overflow-x-auto rounded-xl border border-[var(--line)] bg-[var(--card)]">
            <table className="w-full text-left text-sm">
              <thead className="text-xs text-[var(--muted)]">
                <tr>
                  <th className="w-12 p-3 font-medium">#</th>
                  <th className="p-3 font-medium">Claim</th>
                  <th className="p-3 font-medium">Status</th>
                  <th className="p-3 font-medium">Sources</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--line)]">
                {arr(guide.claims).map((cl) => {
                  const e = EVIDENCE[cl.status] ?? EVIDENCE.uncertain;
                  return (
                    <tr key={cl.id} id={`claim-${cl.id}`} className="scroll-mt-20 align-top target:bg-[var(--chip)]">
                      <td className="p-3 font-mono text-xs text-[var(--muted)]">{cl.id}</td>
                      <td className="p-3">
                        {cl.text}
                        {cl.note && <p className="mt-1 text-xs text-[var(--muted)]">{cl.note}</p>}
                      </td>
                      <td className="p-3">
                        <Pill cls={e.cls} title={e.help}>{e.label}</Pill>
                      </td>
                      <td className="min-w-48 p-3">
                        {arr(cl.sourceIds).map((sid) => {
                          const s = sources.get(sid);
                          return s ? <SourceLink key={sid} s={s} /> : null;
                        })}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-xs text-[var(--muted)]">
            {Object.values(EVIDENCE)
              .map((e) => `${e.label}: ${e.help}`)
              .join(" ")}
          </p>
        </Section>
      )}

      {arr(guide.openQuestions).length > 0 && (
        <Section id="open" title="Still uncertain">
          <ul className="list-disc space-y-1 pl-5 text-sm">
            {arr(guide.openQuestions).map((q, i) => <li key={i}>{q}</li>)}
          </ul>
        </Section>
      )}
    </article>
  );
}
