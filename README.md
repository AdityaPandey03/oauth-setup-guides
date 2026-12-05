# OAuth Setup Guides

Tells a developer what it takes to get an OAuth app approved with a provider before they start: where to begin, how much hands-on work it is, how long approval takes, what can block it, and which steps an agent can do for them.

Built for Composio's APM (Integrations) take-home.

- **Live demo:** https://oauth-setup-guides-bay.vercel.app
- **Library:** five checked guides (Gmail, Slack, HubSpot, Shopify, X), chosen to span the range from "self-serve in minutes" to "weeks of security review" and "paid API tier".
- **Live generation:** type any app name or URL. An agent researches it while you watch the searches, the pages it opens and the guide filling in. The result gets a share link, and the link can replay the run.
- **Directory:** all 687 OAuth toolkits in Composio's catalog, marked by whether Composio already supplies the OAuth app (139) or the developer must bring their own (548).

## Run it

Needs Node 20+.

```bash
npm install
npm run dev
```

Open http://localhost:3200. With no settings, the library and directory work. Live runs then ask for an Anthropic API key, which is used for one run and never stored.

To run live guides without an API key, through Claude Code on a Claude plan:

```bash
npm run dev:local
```

This needs the `claude` CLI installed and signed in (`claude auth login`). Each run spawns `claude -p` in an empty temp folder with only web search and web fetch allowed, no user settings, hooks or MCP servers, and a JSON schema for the output. Use it only on your own machine: a personal plan must not serve a public site, so this mode is switched off on Vercel.

Other commands:

| Command | What it does |
| --- | --- |
| `npm run build` | Production build |
| `npm run typecheck` | TypeScript check |
| `npm run validate` | Checks every library guide against the schema and its claim/source references |
| `npm run sync:composio` | Refreshes the Composio catalog from docs.composio.dev |
| `node scripts/keep-run.mjs <id> <slug>` | Keeps a local live run as a recorded run that ships with the site |

Settings (all optional) are listed in [.env.example](.env.example).

## Deploy (free)

Vercel's Hobby plan is enough. In the project, create a Blob store (Storage → Blob) so share links persist; that sets `BLOB_READ_WRITE_TOKEN`. Don't set `ANTHROPIC_API_KEY` unless you want the server to pay for every visitor's run. Without it, visitors use their own key or watch the recorded runs.

## Key decisions

1. **Two milestones, not one timeline.** Most providers let you connect your own account within an hour, then make strangers wait days or weeks. Every guide gives both: *first test* (what you can build today, and its limits) and *production* (any user can connect). Each has hands-on work and approval wait as separate numbers, because they're planned differently.
2. **The verdict comes first.** The developer's real question is "can I build today, when can I launch, and what could stop me". The page opens with that answer, then the time bars, then the blockers. The step list comes after.
3. **Who does each step.** Every step has one of four owners: the agent can do it, the agent drafts and you submit, only you can do it, or you wait on the provider. The line is drawn at legal and identity acts (accepting terms, paying, proving ownership), not at technical difficulty.
4. **Composio first.** Each guide starts with "do you need to do this at all?" If Composio already supplies a managed OAuth app, the developer can connect users today.
5. **Evidence levels.** Every claim cites its sources and carries one of four levels: tested, verified, documented or uncertain. Approval times are the weakest evidence: most providers publish none, so those numbers come from forum reports and are marked uncertain.
6. **Grounding is enforced in code, not trusted from the model.** After a live run, the server checks every citation against the pages the agent actually opened in that run. A claim that rests only on a page it never saw becomes uncertain. The model may not mark anything verified or tested, and Composio's managed status comes from the catalog, not from the model.
7. **One schema for the library and for live runs.** Both render through the same page, so a live guide is directly comparable with a checked one.
8. **Who pays for the model.** There are three modes: a server key (the server pays), local Claude Code (the author's plan, no per-call charge), and a visitor's own key on the public site. Recorded real runs cover anyone without a key.

## What was tested, supported and uncertain

- **Research.** One agent per library app drafted each guide from official docs, following [research/BRIEF.md](research/BRIEF.md). The live agent uses the same rubric.
- **Independent re-check.** Separate agents re-opened the cited pages for 66 sampled claims: every claim behind a blocker, plus every claim marked uncertain, up to 14 per guide. 58 were supported. The other 8 were partly supported, and each was corrected or kept uncertain with a note rather than rounded up. Verdicts are in [research/verification/](research/verification/).
- **Library totals:** 240 claims. 7 tested, 60 verified, 160 documented, 13 uncertain.
- **Hands-on setup (Slack, 2026-12-05):** in a free workspace, an agent driving the browser created an app from a manifest and tested redirect URL rules and the distribution checklist. The developer clicked Allow to install it. Results: app plus first install in about 5 minutes. `http://localhost` (even plain `http://`) redirect URLs save and pass the authorize step, but block public distribution until they are HTTPS. An unregistered redirect fails with "redirect_uri did not match any configured URIs". The checklist has four items, including "Remove hard-coded information". This settled the guide's one open docs conflict, and 7 Slack claims are now marked Tested. It also found two things the docs didn't cover: Slack's new "With a coding agent" option in Create New App, and new Agents and MCP Servers sections. No other provider was tried hands-on, and no app was taken through a provider review, which needs a real product and takes weeks.
- **Live runs:** three real runs are recorded and ship with the site: [DocuSign](data/runs/docusign.json), [Xero](data/runs/xero.json) and [Calendly](data/runs/calendly.json). They ran through Claude Code on Claude Opus 4.7, the default of the installed CLI. Each took 2–3.5 minutes, with 2–4 searches and 5–6 pages opened, and produced 12–14 claims. At API prices each would have cost $0.45–$0.71; on a Claude plan there is no per-call charge. Their claims are only "documented" or "uncertain": nothing in a live guide is re-checked by a second agent.
- **API engine:** the code path for a server or visitor key is written, but it hasn't completed a run, because no paid key was used. A request with an invalid key returns a clear error. The server log shows only the error type, never the key.

## Limits

- Approval times are mostly community reports. Providers rarely publish them.
- A live guide is only as good as what the agent finds in a few minutes. It is labelled as agent-written and not reviewed, and it is never added to the library automatically.
- Live runs on the API are rate-limited per IP. The limit is in memory, so it applies per server instance.
- Guides go stale when providers change policy. Each guide records when it was checked.

## Getting from 5 apps to 100

Run the same agent as a batch over a priority list, starting with the most-requested toolkits that lack Composio-managed OAuth. Each guide then goes through a review queue: a verifier re-checks the blocker and uncertain claims, and a person signs off before it is listed. A scheduled re-run can diff each guide against its last version and flag policy changes for review.

## Layout

```
src/app/                 pages: library, guide, live generation, replays, method
src/app/api/generate/    streaming endpoint (server-sent events)
src/lib/agent/           research agent: prompt, two engines, grounding
src/lib/guide-schema.ts  the guide format and its JSON Schema
data/guides/             the five library guides
data/runs/               recorded live runs
data/composio-toolkits.json  Composio's catalog
research/                research brief and verification results
scripts/                 catalog sync, validation, verification, keep-run
```

## How it was built

With Claude Code throughout. Research agents drafted the library guides in parallel. Separate verifier agents re-checked samples against the cited pages. The app, the live agent and the grounding checks were written in Claude Code sessions.
