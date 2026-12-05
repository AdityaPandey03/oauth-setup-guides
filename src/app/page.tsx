import Link from "next/link";
import { ArrowUpRight, BadgeCheck, Bot, CalendarClock, CircleAlert, FileSearch, FlaskConical, Hourglass, Layers, Play, Rocket, ShieldCheck, Sparkles } from "lucide-react";
import GenerateForm from "@/components/GenerateForm";
import Directory from "@/components/Directory";
import AppIcon, { appColors } from "@/components/ui/AppIcon";
import { library } from "@/lib/library";
import { composioCatalog } from "@/lib/composio";
import { recordedRuns } from "@/lib/recorded";
import { DIFFICULTY, fmtRange, toMinutes } from "@/lib/format";
import type { Guide } from "@/lib/guide-schema";

const SLUG_FOR_TOOLKIT: Record<string, string> = { GMAIL: "gmail", SLACK: "slack", HUBSPOT: "hubspot", SHOPIFY: "shopify", TWITTER: "x" };
const ALIASES: Record<string, string[]> = {
  gmail: ["gmail", "google", "googleworkspace", "googlemail"],
  slack: ["slack"],
  hubspot: ["hubspot"],
  shopify: ["shopify", "myshopify"],
  x: ["x", "twitter", "xcom"],
};

const milestone = (g: Guide, id: "first_test" | "production") => g.milestones.find((m) => m.id === id);

function MiniBar({ g }: { g: Guide }) {
  const prod = milestone(g, "production");
  const test = milestone(g, "first_test");
  const work = Math.log10(1 + toMinutes(test?.activeWork) + toMinutes(prod?.activeWork));
  const wait = Math.log10(1 + toMinutes(prod?.wait));
  const total = Math.max(work + wait, 0.01);
  return (
    <div className="flex h-1.5 w-full overflow-hidden rounded-full bg-[var(--track)]" aria-hidden>
      <div className="bar-work h-full rounded-full" style={{ width: `${(work / total) * 100}%` }} />
      {wait > 0 && <div className="stripes h-full" style={{ width: `${(wait / total) * 100}%` }} />}
    </div>
  );
}

function Dots({ n }: { n: number }) {
  return (
    <span className="inline-flex items-center gap-1" title={`Difficulty ${n}/5 · ${DIFFICULTY[n]}`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <span key={i} className={`h-1.5 w-1.5 rounded-full ${i <= n ? "bg-white" : "bg-white/35"}`} />
      ))}
    </span>
  );
}

function SectionHead({ id, kicker, title, children }: { id: string; kicker: string; title: string; children?: React.ReactNode }) {
  return (
    <div id={id} className="mb-6 scroll-mt-28 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--accent)]">{kicker}</p>
        <h2 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">{title}</h2>
      </div>
      {children && <div className="max-w-md text-sm text-[var(--muted)]">{children}</div>}
    </div>
  );
}

/** Hero art: the Gmail guide as a floating glass card, with app tiles orbiting it. */
function HeroArt() {
  const g = library.find((x) => x.slug === "gmail") ?? library[0];
  const test = milestone(g, "first_test");
  const prod = milestone(g, "production");
  const tiles: { name: string; size: number; style: React.CSSProperties; delay: string; tilt: string }[] = [
    { name: "Slack", size: 76, style: { left: "2%", top: "6%" }, delay: "0s", tilt: "-8deg" },
    { name: "HubSpot", size: 60, style: { right: "4%", top: "0%" }, delay: "1.2s", tilt: "9deg" },
    { name: "Shopify", size: 66, style: { right: "-2%", bottom: "16%" }, delay: "2.1s", tilt: "-6deg" },
    { name: "X", size: 52, style: { left: "-2%", bottom: "20%" }, delay: "0.6s", tilt: "7deg" },
    { name: "DocuSign", size: 48, style: { left: "38%", top: "-4%" }, delay: "3s", tilt: "-4deg" },
    { name: "Calendly", size: 44, style: { left: "30%", bottom: "-2%" }, delay: "1.8s", tilt: "6deg" },
  ];
  return (
    <div className="relative mx-auto hidden h-[420px] w-full max-w-[460px] lg:block" aria-hidden>
      {tiles.map((t) => (
        <AppIcon key={t.name} name={t.name} size={t.size} className="float absolute" style={{ ...t.style, animationDelay: t.delay, ["--tilt" as string]: t.tilt }} />
      ))}
      <div className="glass-strong sheen float absolute left-1/2 top-1/2 w-[330px] -translate-x-1/2 -translate-y-1/2 rounded-[28px] p-5" style={{ animationDuration: "9s" }}>
        <div className="flex items-center gap-3">
          <AppIcon name="Gmail" size={44} />
          <div className="min-w-0">
            <p className="truncate font-bold">{g.name}</p>
            <p className="text-xs text-[var(--muted)]">
              {g.category} · {DIFFICULTY[g.difficulty]}
            </p>
          </div>
        </div>
        <p className="mt-4 line-clamp-3 text-[13px] font-semibold leading-snug">{g.verdict.headline}</p>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <div className="rounded-2xl bg-[var(--chip)] p-3">
            <p className="flex items-center gap-1 text-[11px] text-[var(--muted)]">
              <FlaskConical className="h-3 w-3" /> First test
            </p>
            <p className="mt-0.5 text-lg font-extrabold tabular-nums">{fmtRange(test?.activeWork)}</p>
          </div>
          <div className="rounded-2xl bg-[var(--chip)] p-3">
            <p className="flex items-center gap-1 text-[11px] text-[var(--muted)]">
              <Hourglass className="h-3 w-3" /> Approval wait
            </p>
            <p className="mt-0.5 text-lg font-extrabold tabular-nums">{prod?.wait ? fmtRange(prod.wait) : "None"}</p>
          </div>
        </div>
        <div className="mt-4">
          <MiniBar g={g} />
        </div>
        <p className="mt-3 flex items-center gap-1.5 text-[11px] text-[var(--muted)]">
          <BadgeCheck className="h-3.5 w-3.5 text-emerald-500" /> {g.claims.filter((c) => c.status === "verified").length} claims re-checked against the source
        </p>
      </div>
    </div>
  );
}

export default function Home() {
  const rows = composioCatalog.toolkits.map((t) => ({ ...t, guide: SLUG_FOR_TOOLKIT[t.slug] ?? null }));
  const claims = library.flatMap((g) => g.claims);
  const verified = claims.filter((c) => c.status === "verified" || c.status === "tested").length;

  const stats = [
    { icon: Layers, value: library.length, label: "checked guides" },
    { icon: FileSearch, value: claims.length, label: "claims, each with sources" },
    { icon: BadgeCheck, value: verified, label: "re-checked by a second agent" },
    { icon: ShieldCheck, value: composioCatalog.toolkits.length, label: "Composio toolkits mapped" },
  ];

  const questions = [
    { icon: FlaskConical, title: "Can I build today?", body: "How fast you can connect your own account, and what's limited until you're approved." },
    { icon: Rocket, title: "When can I launch?", body: "Hands-on work and the approval wait as separate numbers, so you can plan around the queue." },
    { icon: CircleAlert, title: "What could stop me?", body: "Hard gates and delay risks: security reviews, paid tiers, demo videos, domain checks." },
    { icon: Bot, title: "What can an agent do?", body: "Every step is marked: the agent does it, drafts it for you, or it needs you." },
  ];

  return (
    <div className="space-y-24">
      {/* Hero */}
      <section id="top" className="grid scroll-mt-28 items-center gap-10 pt-6 lg:grid-cols-[1.15fr_1fr] lg:pt-12">
        <div className="rise space-y-7">
          <span className="glass inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold text-[var(--muted-strong)]">
            <span className="relative flex h-2 w-2">
              <span className="ping-soft absolute inline-flex h-full w-full rounded-full bg-[var(--rose)]" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-[var(--rose)]" />
            </span>
            Live research agent · {composioCatalog.toolkits.length} OAuth apps mapped
          </span>
          <h1 className="text-[2.6rem] font-extrabold leading-[1.04] tracking-[-0.035em] sm:text-6xl">
            Know what it takes to get an OAuth app <span className="text-gradient">approved</span>, before you start.
          </h1>
          <p className="max-w-xl text-lg leading-relaxed text-[var(--muted-strong)]">
            For developers whose AI agent needs users to connect an app. Where to start, how much work it is, how long approval
            takes, what can block it, and which steps an agent can do for you.
          </p>
          <GenerateForm libraryIndex={library.map((g) => ({ slug: g.slug, name: g.name, aliases: ALIASES[g.slug] ?? [g.slug] }))} />
        </div>
        <HeroArt />
      </section>

      {/* Stats */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map(({ icon: Icon, value, label }, i) => (
          <div key={label} className="glass sheen rise rounded-3xl p-5" style={{ animationDelay: `${i * 80}ms` }}>
            <Icon className="h-5 w-5 text-[var(--accent)]" aria-hidden />
            <p className="mt-3 text-3xl font-extrabold tracking-tight tabular-nums sm:text-4xl">{value}</p>
            <p className="mt-1 text-sm text-[var(--muted)]">{label}</p>
          </div>
        ))}
      </section>

      {/* The four questions */}
      <section>
        <SectionHead id="why" kicker="What every guide answers" title="Four questions, before any code" />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {questions.map(({ icon: Icon, title, body }) => (
            <div key={title} className="glass sheen rounded-3xl p-5">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl" style={{ background: "var(--grad-soft)" }}>
                <Icon className="h-5 w-5 text-[var(--accent)]" aria-hidden />
              </span>
              <h3 className="mt-4 font-bold">{title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-[var(--muted)]">{body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Library */}
      <section>
        <SectionHead id="library" kicker="The library" title="Five checked guides, from easy to gated">
          Drafted by research agents from official docs, then separate agents re-checked a sample against the cited pages. Slack was also set up hands-on in a real workspace.
        </SectionHead>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {library.map((g, i) => {
            const test = milestone(g, "first_test");
            const prod = milestone(g, "production");
            const checked = g.claims.filter((c) => c.status === "tested" || c.status === "verified").length;
            const [a, b] = appColors(g.name);
            return (
              <Link
                key={g.slug}
                href={`/guides/${g.slug}`}
                className="glass sheen lift rise group flex flex-col overflow-hidden rounded-[28px] text-[var(--fg)] no-underline"
                style={{ animationDelay: `${i * 70}ms` }}
              >
                <div
                  className="relative flex h-40 items-center justify-center overflow-hidden"
                  style={{ background: `radial-gradient(120% 90% at 30% 10%, ${a}, transparent 60%), linear-gradient(135deg, ${a}, ${b})` }}
                >
                  <div className="absolute inset-0 opacity-30 mix-blend-overlay" style={{ backgroundImage: "radial-gradient(rgba(255,255,255,.9) 1px, transparent 1px)", backgroundSize: "14px 14px" }} />
                  <AppIcon name={g.name} size={78} frost className="transition duration-500 group-hover:scale-110 group-hover:-rotate-3" />
                  <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-white/85 px-2.5 py-1 text-[11px] font-bold text-zinc-900 shadow-sm backdrop-blur">
                    {g.composio.managedOAuth ? <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" /> : <CalendarClock className="h-3.5 w-3.5 text-zinc-500" />}
                    {g.composio.managedOAuth ? "Composio-managed" : "Bring your own"}
                  </span>
                  <span className="absolute right-3 top-3.5">
                    <Dots n={g.difficulty} />
                  </span>
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="text-lg font-extrabold tracking-tight">{g.name}</h3>
                    <span className="whitespace-nowrap text-xs text-[var(--muted)]">{g.category}</span>
                  </div>
                  <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-[var(--muted-strong)]">{g.verdict.headline}</p>
                  <div className="mt-auto pt-5">
                    <dl className="grid grid-cols-2 gap-2">
                      <div className="rounded-2xl bg-[var(--chip)] px-3 py-2.5">
                        <dt className="flex items-center gap-1 text-[11px] text-[var(--muted)]">
                          <FlaskConical className="h-3 w-3" /> First test
                        </dt>
                        <dd className="text-base font-extrabold tabular-nums">{test ? fmtRange(test.activeWork) : "—"}</dd>
                      </div>
                      <div className="rounded-2xl bg-[var(--chip)] px-3 py-2.5">
                        <dt className="flex items-center gap-1 text-[11px] text-[var(--muted)]">
                          <Hourglass className="h-3 w-3" /> Approval wait
                        </dt>
                        <dd className="text-base font-extrabold tabular-nums">{prod?.wait ? fmtRange(prod.wait) : "None"}</dd>
                      </div>
                    </dl>
                    <div className="mt-3">
                      <MiniBar g={g} />
                    </div>
                    <p className="mt-3 flex items-center justify-between text-[11px] text-[var(--muted)]">
                      <span>
                        {g.claims.length} claims · {checked} re-checked
                      </span>
                      <span className="inline-flex items-center gap-0.5 font-semibold text-[var(--fg)] opacity-0 transition group-hover:opacity-100">
                        Open <ArrowUpRight className="h-3.5 w-3.5" />
                      </span>
                    </p>
                  </div>
                </div>
              </Link>
            );
          })}
          <Link
            href="#top"
            className="glass lift flex min-h-64 flex-col items-center justify-center gap-3 rounded-[28px] border-dashed p-6 text-center text-[var(--fg)] no-underline"
          >
            <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl btn-grad">
              <Sparkles className="h-6 w-6" />
            </span>
            <p className="text-lg font-extrabold tracking-tight">Any other app</p>
            <p className="max-w-56 text-sm text-[var(--muted)]">Type it in the search box at the top. An agent researches it while you watch.</p>
          </Link>
        </div>
      </section>

      {/* Recorded runs */}
      {recordedRuns.length > 0 && (
        <section>
          <SectionHead id="runs" kicker="Watch the agent work" title="Recorded live runs, unedited">
            Real runs replayed at their real pace: every search, every page it opened, and the guide filling in.
          </SectionHead>
          <div className="grid gap-5 md:grid-cols-3">
            {recordedRuns.map((r) => {
              const u = r.guide.meta.usage;
              const [a, b] = appColors(r.guide.name);
              return (
                <Link key={r.slug} href={`/runs/${r.slug}`} className="glass sheen lift group overflow-hidden rounded-[28px] text-[var(--fg)] no-underline">
                  <div className="relative h-44 overflow-hidden bg-zinc-950 p-4">
                    <div className="absolute inset-0 opacity-70" style={{ background: `radial-gradient(80% 80% at 80% 0%, ${a}, transparent 60%), radial-gradient(70% 70% at 0% 100%, ${b}, transparent 60%)` }} />
                    {/* a sketch of the activity log */}
                    <div className="relative space-y-2 opacity-80">
                      {["Searched", "Read", "Read", "Read"].map((w, i) => (
                        <div key={i} className="flex items-center gap-2 text-[10px] text-white/80">
                          <span className="h-1.5 w-1.5 rounded-full bg-white/70" />
                          <span className="font-semibold">{w}</span>
                          <span className="h-1.5 rounded-full bg-white/25" style={{ width: `${40 + ((i * 23) % 45)}%` }} />
                        </div>
                      ))}
                    </div>
                    <span className="absolute bottom-4 left-4">
                      <AppIcon name={r.guide.name} size={46} />
                    </span>
                    <span className="absolute bottom-4 right-4 inline-flex h-14 w-14 items-center justify-center rounded-full border border-white/40 bg-white/20 text-white shadow-lg backdrop-blur-md transition duration-300 group-hover:scale-110">
                      <Play className="ml-0.5 h-6 w-6 fill-white" />
                    </span>
                  </div>
                  <div className="p-5">
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="text-lg font-extrabold tracking-tight">{r.guide.name}</h3>
                      {u && <span className="text-xs font-semibold tabular-nums text-[var(--muted)]">{Math.round(u.seconds / 60)} min run</span>}
                    </div>
                    {u && (
                      <p className="mt-1 text-xs text-[var(--muted)]">
                        {u.searches} searches · {u.fetches} pages · {r.guide.claims.length} claims
                      </p>
                    )}
                    <p className="mt-3 line-clamp-2 text-sm text-[var(--muted-strong)]">{r.guide.verdict.headline}</p>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* Directory */}
      <section>
        <SectionHead id="directory" kicker="Do you need to do this at all?" title={`All ${composioCatalog.toolkits.length} OAuth apps in Composio's catalog`}>
          For {composioCatalog.managed} of them Composio already supplies the OAuth app, so you can connect users today. For the
          other {composioCatalog.byo}, you bring your own.
        </SectionHead>
        <Directory rows={rows} source={composioCatalog.source} fetchedAt={composioCatalog.fetchedAt} />
      </section>
    </div>
  );
}
