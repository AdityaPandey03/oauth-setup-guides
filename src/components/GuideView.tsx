import {
  ArrowUpRight,
  Bot,
  Building2,
  Check,
  CircleHelp,
  ClipboardList,
  Clock,
  Code2,
  FileSearch,
  FlaskConical,
  Hourglass,
  ListChecks,
  Lock,
  PenLine,
  Rocket,
  ShieldCheck,
  Sparkles,
  TriangleAlert,
  User,
  type LucideIcon,
} from "lucide-react";
import type { Claim, Guide, Milestone, Source, Step } from "@/lib/guide-schema";
import { DIFFICULTY, EVIDENCE, OWNER, fmtRange, toMinutes } from "@/lib/format";
import AppIcon, { appColors } from "./ui/AppIcon";

// Renders library guides, saved live guides and the half-written draft that streams in while
// the agent works, so every field is treated as possibly missing.

const arr = <T,>(v: T[] | undefined | null): T[] => (Array.isArray(v) ? v.filter(Boolean) : []);
const ext = (url: string) => ({ href: url, target: "_blank", rel: "noopener noreferrer" });

const OWNER_ICON: Record<Step["owner"], LucideIcon> = { agent: Bot, agent_drafts: PenLine, you: User, provider: Building2 };

function Pill({ cls, children, title }: { cls: string; children: React.ReactNode; title?: string }) {
  return (
    <span title={title} className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-bold ring-1 ring-inset ${cls}`}>
      {children}
    </span>
  );
}

function OwnerBadge({ owner }: { owner: Step["owner"] }) {
  const o = OWNER[owner] ?? OWNER.you;
  const Icon = OWNER_ICON[owner] ?? User;
  return (
    <Pill cls={o.cls}>
      <Icon className="h-3 w-3" aria-hidden />
      {o.label}
    </Pill>
  );
}

function ClaimChips({ ids, claims }: { ids: string[] | undefined; claims: Map<string, Claim> }) {
  const list = arr(ids)
    .map((id) => claims.get(id))
    .filter((c): c is Claim => Boolean(c));
  if (!list.length) return null;
  return (
    <span className="mt-2 inline-flex flex-wrap gap-1 align-middle">
      {list.map((c) => {
        const e = EVIDENCE[c.status] ?? EVIDENCE.uncertain;
        return (
          <a
            key={c.id}
            href={`#claim-${c.id}`}
            title={`${e.label}: ${c.text}`}
            className={`rounded-full px-1.5 py-px text-[10px] font-bold ring-1 ring-inset no-underline transition hover:brightness-110 ${e.cls}`}
          >
            {c.id} · {e.label}
          </a>
        );
      })}
    </span>
  );
}

function Section({ id, title, icon: Icon, children, hint }: { id: string; title: string; icon: LucideIcon; children: React.ReactNode; hint?: string }) {
  return (
    <section id={id} className="scroll-mt-40">
      <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between sm:gap-4">
        <h2 className="flex items-center gap-2.5 text-xl font-extrabold tracking-tight sm:text-2xl">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl" style={{ background: "var(--grad-soft)" }}>
            <Icon className="h-[18px] w-[18px] text-[var(--accent)]" aria-hidden />
          </span>
          {title}
        </h2>
        {hint && <p className="text-xs text-[var(--muted)] sm:text-right">{hint}</p>}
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
    <div className="mt-5 flex h-3 w-full gap-1 overflow-hidden rounded-full bg-[var(--track)] p-0.5" aria-hidden>
      <div className="bar-work h-full rounded-full" style={{ width: `${(work / total) * 100}%` }} />
      {wait > 0 && <div className="stripes h-full rounded-full" style={{ width: `${(wait / total) * 100}%` }} />}
    </div>
  );
}

function MilestoneCard({ m, index }: { m: Milestone; index: number }) {
  const Icon = index === 0 ? FlaskConical : Rocket;
  return (
    <div className="glass sheen rounded-[28px] p-6">
      <div className="flex items-center gap-3">
        <span className="btn-grad inline-flex h-10 w-10 items-center justify-center rounded-2xl">
          <Icon className="h-5 w-5" aria-hidden />
        </span>
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--muted)]">
            {index === 0 ? "Milestone 1 · Build today" : "Milestone 2 · Launch"}
          </p>
          <h3 className="font-bold leading-snug">{m.label}</h3>
        </div>
      </div>
      <dl className="mt-5 grid grid-cols-2 gap-3">
        <div>
          <dt className="flex items-center gap-1 text-xs text-[var(--muted)]">
            <Clock className="h-3.5 w-3.5" aria-hidden /> Hands-on work
          </dt>
          <dd className="mt-0.5 text-2xl font-extrabold tracking-tight tabular-nums sm:text-3xl">{fmtRange(m.activeWork)}</dd>
        </div>
        <div>
          <dt className="flex items-center gap-1 text-xs text-[var(--muted)]">
            <Hourglass className="h-3.5 w-3.5" aria-hidden /> Approval wait
          </dt>
          <dd className="mt-0.5 text-2xl font-extrabold tracking-tight tabular-nums sm:text-3xl">{m.wait ? fmtRange(m.wait) : "None"}</dd>
        </div>
      </dl>
      <TimeBar m={m} />
      {m.what && <p className="mt-5 text-sm leading-relaxed">{m.what}</p>}
      {m.limits && (
        <p className="mt-3 rounded-2xl bg-[var(--chip)] px-3.5 py-2.5 text-sm leading-relaxed text-[var(--muted-strong)]">
          <span className="font-bold text-[var(--fg)]">Limits until then: </span>
          {m.limits}
        </p>
      )}
    </div>
  );
}

function StepCard({ s, n, claims }: { s: Step; n: number; claims: Map<string, Claim> }) {
  return (
    <li className="relative pl-14">
      <span className="btn-grad absolute left-0 top-3 inline-flex h-10 w-10 items-center justify-center rounded-2xl text-sm font-extrabold">{n}</span>
      <div className="glass sheen rounded-3xl p-5">
        <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
          {/* min width keeps the title readable on phones: the badges wrap below it instead of squeezing it. */}
          <h4 className="min-w-[60%] flex-1 font-bold leading-snug">{s.title}</h4>
          <div className="flex flex-wrap gap-1.5">
            {s.owner && <OwnerBadge owner={s.owner} />}
            {s.activeTime && (
              <Pill cls="bg-[var(--chip)] text-[var(--fg)] ring-[var(--line)]">
                <Clock className="h-3 w-3" aria-hidden />
                {fmtRange(s.activeTime)}
              </Pill>
            )}
            {s.wait && (
              <Pill cls="stripes-soft text-[var(--fg)] ring-violet-500/25">
                <Hourglass className="h-3 w-3" aria-hidden />
                wait {fmtRange(s.wait)}
              </Pill>
            )}
          </div>
        </div>
        <div className="mt-2 space-y-2 text-sm leading-relaxed">
          {s.detail && <p className="whitespace-pre-line text-[var(--muted-strong)]">{s.detail}</p>}
          {s.ownerWhy && (
            <p className="text-xs text-[var(--muted)]">
              <span className="font-bold">Why this owner:</span> {s.ownerWhy}
            </p>
          )}
          {(arr(s.links).length > 0 || arr(s.claimIds).length > 0) && (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              {arr(s.links).map((l) => (
                <a key={l.url} {...ext(l.url)} className="inline-flex items-center gap-0.5 text-sm font-semibold">
                  {l.label}
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden />
                </a>
              ))}
              <ClaimChips ids={s.claimIds} claims={claims} />
            </div>
          )}
        </div>
      </div>
    </li>
  );
}

function StepList({ steps, start, claims }: { steps: Step[]; start: number; claims: Map<string, Claim> }) {
  return (
    <ol className="relative space-y-3 before:absolute before:bottom-6 before:left-[19px] before:top-6 before:w-0.5 before:rounded-full before:bg-gradient-to-b before:from-[var(--rose)] before:to-[var(--violet)] before:opacity-30">
      {steps.map((s, i) => (
        <StepCard key={s.id ?? i} s={s} n={start + i + 1} claims={claims} />
      ))}
    </ol>
  );
}

function SourceLink({ s }: { s: Source }) {
  const seen =
    s.seenAs === "fetched" ? "opened by agent" : s.seenAs === "search_result" ? "search snippet only" : s.seenAs === "not_seen" ? "not opened" : null;
  return (
    <span className="block">
      <a {...ext(s.url)} className="font-medium">
        {s.title || s.url}
      </a>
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
  const [ca, cb] = appColors(guide.name || "app");
  const blockers = arr(guide.blockers);
  const hasHandoff = Boolean(guide.handoff && (arr(guide.handoff.agentCan).length > 0 || arr(guide.handoff.youMust).length > 0));

  const jump = [
    ["time", "Timeline", milestones.length > 0],
    ["blockers", "Blockers", blockers.length > 0],
    ["steps", "Steps", steps.length > 0],
    ["handoff", "Agent vs you", hasHandoff],
    ["catches", "Catches", arr(guide.catches).length > 0],
    ["reference", "OAuth reference", Boolean(guide.oauth)],
    ["evidence", "Evidence", arr(guide.claims).length > 0],
  ].filter(([, , show]) => show) as [string, string, boolean][];

  return (
    // overflow-wrap:anywhere: long URLs and scope strings in the text wrap instead of widening the page on phones.
    <article className="space-y-14 [overflow-wrap:anywhere]">
      {/* Header */}
      <header className="glass-strong sheen relative overflow-hidden rounded-[32px] p-6 sm:p-9">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-[0.22]"
          style={{ background: `radial-gradient(60% 80% at 0% 0%, ${ca}, transparent 70%), radial-gradient(50% 70% at 100% 0%, ${cb}, transparent 70%)` }}
        />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center">
          <AppIcon name={guide.name || "?"} size={76} />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[var(--muted)]">
              {guide.category && <span className="rounded-full bg-[var(--chip)] px-2.5 py-1">{guide.category}</span>}
              {guide.difficulty && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--chip)] px-2.5 py-1">
                  <span className="inline-flex gap-0.5">
                    {[1, 2, 3, 4, 5].map((i) => (
                      <span key={i} className={`h-1.5 w-1.5 rounded-full ${i <= (guide.difficulty ?? 0) ? "bg-[var(--accent)]" : "bg-[var(--line)]"}`} />
                    ))}
                  </span>
                  {DIFFICULTY[guide.difficulty]}
                </span>
              )}
              {guide.website && (
                <a {...ext(guide.website)} className="inline-flex items-center gap-0.5 rounded-full bg-[var(--chip)] px-2.5 py-1 text-[var(--muted-strong)] no-underline hover:text-[var(--fg)]">
                  {guide.website.replace(/^https?:\/\//, "").replace(/\/$/, "")}
                  <ArrowUpRight className="h-3 w-3" aria-hidden />
                </a>
              )}
            </div>
            <h1 className="mt-2 text-3xl font-extrabold tracking-[-0.03em] sm:text-5xl">{guide.name || "…"}</h1>
          </div>
        </div>

        {guide.verdict?.headline && (
          <div className="relative mt-7">
            <p className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-white btn-grad">
              <Sparkles className="h-3 w-3" aria-hidden /> Verdict
            </p>
            <p className="mt-3 text-xl font-extrabold leading-snug tracking-tight sm:text-2xl">{guide.verdict.headline}</p>
            {guide.verdict.summary && <p className="mt-3 max-w-3xl text-[15px] leading-relaxed text-[var(--muted-strong)]">{guide.verdict.summary}</p>}
          </div>
        )}

        {c && (c.toolkitSlug || c.note) && (
          <div className="relative mt-6 flex flex-col gap-2 rounded-3xl bg-[var(--chip)] p-4 sm:flex-row sm:items-start sm:gap-4">
            <span
              className={`inline-flex shrink-0 items-center gap-1.5 self-start rounded-full px-3 py-1.5 text-xs font-bold ring-1 ring-inset ${
                c.managedOAuth ? "bg-emerald-500/15 text-emerald-700 ring-emerald-500/30 dark:text-emerald-300" : "bg-[var(--card)] text-[var(--muted-strong)] ring-[var(--line)]"
              }`}
            >
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden />
              Composio {c.toolkitSlug ?? "—"} ·{" "}
              {c.managedOAuth === true ? "managed OAuth" : c.managedOAuth === false ? "bring your own app" : "not in catalog"}
            </span>
            {c.note && <p className="text-sm leading-relaxed">{c.note}</p>}
          </div>
        )}
      </header>

      {!draft && jump.length > 2 && (
        <nav aria-label="On this page" className="sticky top-[5.25rem] z-20">
          <div className="glass-strong scroll-quiet mx-auto flex w-fit max-w-full gap-1 overflow-x-auto rounded-full p-1">
            {jump.map(([id, label]) => (
              <a
                key={id}
                href={`#${id}`}
                className="whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold text-[var(--muted-strong)] no-underline transition hover:bg-[var(--chip)] hover:text-[var(--fg)]"
              >
                {label}
              </a>
            ))}
          </div>
        </nav>
      )}

      {milestones.length > 0 && (
        <Section id="time" icon={Clock} title="How long it takes" hint="Gradient = your hands-on time · stripes = waiting on the provider (log scale)">
          <div className="grid gap-4 md:grid-cols-2">
            {milestones.map((m, i) => (
              <MilestoneCard key={m.id ?? i} m={m} index={i} />
            ))}
          </div>
        </Section>
      )}

      {blockers.length > 0 && (
        <Section id="blockers" icon={Lock} title="What can block or delay approval">
          <ul className="grid gap-3 md:grid-cols-2">
            {blockers.map((b, i) => {
              const hard = b.severity === "hard";
              return (
                <li key={i} className="glass sheen flex items-start gap-4 rounded-3xl p-5 text-sm">
                  <span
                    className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl text-white shadow-lg ${
                      hard ? "bg-gradient-to-br from-rose-500 to-red-600 shadow-rose-500/30" : "bg-gradient-to-br from-amber-400 to-orange-500 shadow-amber-500/30"
                    }`}
                  >
                    {hard ? <Lock className="h-5 w-5" aria-hidden /> : <Hourglass className="h-5 w-5" aria-hidden />}
                  </span>
                  <div className="min-w-0">
                    <p className={`text-[11px] font-bold uppercase tracking-[0.12em] ${hard ? "text-rose-600 dark:text-rose-400" : "text-amber-600 dark:text-amber-400"}`}>
                      {hard ? "Hard gate" : "Delay risk"}
                    </p>
                    <p className="mt-0.5 font-bold">{b.title}</p>
                    <p className="mt-1 leading-relaxed text-[var(--muted-strong)]">{b.detail}</p>
                    <ClaimChips ids={b.claimIds} claims={claims} />
                  </div>
                </li>
              );
            })}
          </ul>
        </Section>
      )}

      {arr(guide.prerequisites).length > 0 && (
        <Section id="before" icon={ClipboardList} title="Have these ready first">
          <ul className="grid gap-3 sm:grid-cols-2">
            {arr(guide.prerequisites).map((p, i) => (
              <li key={i} className="glass sheen rounded-3xl p-5 text-sm">
                <div className="flex items-start justify-between gap-2">
                  <p className="flex items-start gap-2 font-bold">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" aria-hidden />
                    {p.item}
                  </p>
                  {p.owner && <OwnerBadge owner={p.owner} />}
                </div>
                <p className="mt-1.5 pl-6 leading-relaxed text-[var(--muted-strong)]">{p.detail}</p>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {steps.length > 0 && (
        <Section id="steps" icon={ListChecks} title="Steps" hint="Each step says who does it, and why">
          {testSteps.length > 0 && (
            <>
              <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-[var(--muted-strong)]">
                <FlaskConical className="h-4 w-4" aria-hidden /> To your first test connection
              </h3>
              <div className="mb-8">
                <StepList steps={testSteps} start={0} claims={claims} />
              </div>
            </>
          )}
          {prodSteps.length > 0 && (
            <>
              <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-[var(--muted-strong)]">
                <Rocket className="h-4 w-4" aria-hidden /> To production (any user can connect)
              </h3>
              <StepList steps={prodSteps} start={testSteps.length} claims={claims} />
            </>
          )}
        </Section>
      )}

      {hasHandoff && guide.handoff && (
        <Section id="handoff" icon={Bot} title="What an agent can do for you, and where you take over">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="glass sheen overflow-hidden rounded-[28px]">
              <div className="flex items-center gap-3 bg-gradient-to-r from-emerald-500/15 to-transparent px-5 py-4">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-400 to-teal-600 text-white shadow-lg shadow-emerald-500/30">
                  <Bot className="h-5 w-5" aria-hidden />
                </span>
                <p className="font-extrabold">An agent can do</p>
              </div>
              <ul className="space-y-2.5 p-5 pt-3 text-sm">
                {arr(guide.handoff.agentCan).map((x, i) => (
                  <li key={i} className="flex gap-2.5 leading-relaxed">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" aria-hidden />
                    {x}
                  </li>
                ))}
              </ul>
            </div>
            <div className="glass sheen overflow-hidden rounded-[28px]">
              <div className="flex items-center gap-3 bg-gradient-to-r from-amber-500/15 to-transparent px-5 py-4">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-orange-600 text-white shadow-lg shadow-amber-500/30">
                  <User className="h-5 w-5" aria-hidden />
                </span>
                <p className="font-extrabold">You must</p>
              </div>
              <ul className="space-y-2.5 p-5 pt-3 text-sm">
                {arr(guide.handoff.youMust).map((x, i) => (
                  <li key={i} className="flex gap-2.5 leading-relaxed">
                    <ArrowUpRight className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" aria-hidden />
                    {x}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </Section>
      )}

      {arr(guide.catches).length > 0 && (
        <Section id="catches" icon={TriangleAlert} title="Catches">
          <ul className="grid gap-3 md:grid-cols-2">
            {arr(guide.catches).map((x, i) => (
              <li key={i} className="glass sheen rounded-3xl p-5 text-sm">
                <p className="flex items-start gap-2 font-bold">
                  <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" aria-hidden />
                  {x.title}
                </p>
                <p className="mt-1.5 pl-6 leading-relaxed text-[var(--muted-strong)]">{x.detail}</p>
                <span className="pl-6">
                  <ClaimChips ids={x.claimIds} claims={claims} />
                </span>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {(guide.oauth || arr(guide.scopes).length > 0) && (
        <Section id="reference" icon={Code2} title="OAuth reference">
          {guide.oauth && (
            <dl className="glass sheen divide-y divide-[var(--line)] overflow-hidden rounded-[28px] text-sm">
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
                <div key={k} className="grid gap-1 px-5 py-3.5 sm:grid-cols-[11rem_1fr]">
                  <dt className="font-semibold text-[var(--muted)]">{k}</dt>
                  <dd className="min-w-0 break-words font-mono text-[12.5px]">{v || "Unknown"}</dd>
                </div>
              ))}
              {arr(guide.oauth.claimIds).length > 0 && (
                <div className="px-5 pb-4 pt-1">
                  <ClaimChips ids={guide.oauth.claimIds} claims={claims} />
                </div>
              )}
            </dl>
          )}
          {arr(guide.scopes).length > 0 && (
            <div className="glass sheen mt-4 overflow-x-auto rounded-[28px]">
              {/* Phones: each row stacks as a card. Wider: a normal table that wraps at word boundaries. */}
              <table className="w-full text-left text-sm max-sm:block sm:[overflow-wrap:break-word]">
                <thead className="text-[11px] uppercase tracking-wider text-[var(--muted)] max-sm:hidden">
                  <tr>
                    <th className="px-5 py-3.5 font-bold">Scope</th>
                    <th className="px-5 py-3.5 font-bold">Tier</th>
                    <th className="px-5 py-3.5 font-bold">Review?</th>
                    <th className="px-5 py-3.5 font-bold">Note</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--line)] max-sm:block">
                  {arr(guide.scopes).map((s, i) => (
                    <tr key={i} className="align-top max-sm:flex max-sm:flex-wrap max-sm:items-center max-sm:gap-2 max-sm:px-4 max-sm:py-4">
                      <td className="break-all px-5 py-3 font-mono text-[12.5px] max-sm:basis-full max-sm:p-0">{s.scope}</td>
                      <td className="px-5 py-3 max-sm:p-0 max-sm:text-xs max-sm:font-semibold">{s.tier}</td>
                      <td className="px-5 py-3 max-sm:p-0">
                        {s.needsReview ? (
                          <Pill cls="bg-rose-500/12 text-rose-700 ring-rose-500/25 dark:text-rose-300">Yes</Pill>
                        ) : (
                          <Pill cls="bg-emerald-500/12 text-emerald-700 ring-emerald-500/25 dark:text-emerald-300">No</Pill>
                        )}
                      </td>
                      <td className="px-5 py-3 text-[var(--muted-strong)] max-sm:basis-full max-sm:p-0">{s.note}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Section>
      )}

      {(tests.length > 0 || guide.meta?.generatedBy === "library") && !draft && (
        <Section id="tests" icon={FlaskConical} title="What we tried hands-on">
          {tests.length ? (
            <ul className="space-y-3">
              {tests.map((t, i) => (
                <li key={i} className="glass sheen rounded-3xl p-5 text-sm">
                  <div className="flex flex-wrap items-center gap-2">
                    <Pill cls={EVIDENCE.tested.cls}>Tested {t.date}</Pill>
                    <span className="font-bold">{t.what}</span>
                    {t.minutes != null && <span className="text-[var(--muted)]">· {t.minutes} min</span>}
                  </div>
                  <p className="mt-1.5 text-[var(--muted-strong)]">{t.result}</p>
                  <p className="mt-1 text-xs text-[var(--muted)]">Account: {t.account}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="glass rounded-3xl px-5 py-4 text-sm text-[var(--muted)]">Not attempted for this app. The guidance rests on the sources below.</p>
          )}
        </Section>
      )}

      {arr(guide.claims).length > 0 && (
        <Section
          id="evidence"
          icon={FileSearch}
          title="Evidence"
          hint={Object.entries(counts)
            .map(([k, v]) => `${v} ${EVIDENCE[k as keyof typeof EVIDENCE]?.label.toLowerCase() ?? k}`)
            .join(" · ")}
        >
          <div className="glass sheen overflow-x-auto rounded-[28px]">
            {/* Phones: each claim stacks as a card. Wider: a normal table that wraps at word boundaries. */}
            <table className="w-full text-left text-sm max-sm:block sm:[overflow-wrap:break-word]">
              <thead className="text-[11px] uppercase tracking-wider text-[var(--muted)] max-sm:hidden">
                <tr>
                  <th className="w-14 px-5 py-3.5 font-bold">#</th>
                  <th className="px-5 py-3.5 font-bold">Claim</th>
                  <th className="px-5 py-3.5 font-bold">Status</th>
                  <th className="px-5 py-3.5 font-bold">Sources</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--line)] max-sm:block">
                {arr(guide.claims).map((cl) => {
                  const e = EVIDENCE[cl.status] ?? EVIDENCE.uncertain;
                  return (
                    <tr
                      key={cl.id}
                      id={`claim-${cl.id}`}
                      className="scroll-mt-40 align-top transition target:bg-[var(--chip)] max-sm:flex max-sm:flex-wrap max-sm:items-center max-sm:gap-x-2 max-sm:gap-y-2 max-sm:px-4 max-sm:py-4"
                    >
                      <td className="px-5 py-3 font-mono text-xs text-[var(--muted)] max-sm:order-1 max-sm:p-0">{cl.id}</td>
                      <td className="px-5 py-3 leading-relaxed max-sm:order-3 max-sm:basis-full max-sm:p-0">
                        {cl.text}
                        {cl.note && <p className="mt-1 text-xs text-[var(--muted)]">{cl.note}</p>}
                      </td>
                      <td className="px-5 py-3 max-sm:order-2 max-sm:p-0">
                        <Pill cls={e.cls} title={e.help}>
                          {e.label}
                        </Pill>
                      </td>
                      <td className="px-5 py-3 max-sm:order-4 max-sm:basis-full max-sm:p-0 sm:min-w-52">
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
          <div className="mt-3 grid gap-2 text-xs text-[var(--muted)] sm:grid-cols-2 lg:grid-cols-4">
            {Object.values(EVIDENCE).map((e) => (
              <p key={e.label} className="flex items-start gap-2">
                <Pill cls={e.cls}>{e.label}</Pill>
                <span>{e.help}</span>
              </p>
            ))}
          </div>
        </Section>
      )}

      {arr(guide.openQuestions).length > 0 && (
        <Section id="open" icon={CircleHelp} title="Still uncertain">
          <ul className="glass sheen space-y-2.5 rounded-[28px] p-5 text-sm">
            {arr(guide.openQuestions).map((q, i) => (
              <li key={i} className="flex gap-2.5 leading-relaxed">
                <CircleHelp className="mt-0.5 h-4 w-4 shrink-0 text-[var(--muted)]" aria-hidden />
                {q}
              </li>
            ))}
          </ul>
        </Section>
      )}
    </article>
  );
}
