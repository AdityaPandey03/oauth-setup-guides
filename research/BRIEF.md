# Research brief: OAuth app setup guide (library apps)

Used to brief the research agents that drafted the five library guides. The same rubric is in the live
agent's system prompt (`src/lib/agent/prompt.ts`), so library and live guides are held to one standard.

## Reader

A developer building an AI agent who wants their users to connect `<APP>`. They have never set up an
OAuth app with this provider. They want to know: where to start, what to do next, how long it takes
(hands-on work and any approval wait, separately), what can block approval, and which steps an agent
could do for them versus where they personally must act.

## What to find (official sources first)

1. Where the OAuth app is created (developer portal URL) and whether a special account is needed
   (developer account, partner account, paid tier, business verification).
2. The exact registration steps, with real field names: app type, redirect/callback URL rules,
   scopes, client ID/secret, consent screen or branding.
3. The two milestones:
   - **first_test**: the earliest point the developer can connect their own test account. Limits
     that apply (test-user caps, token expiry, "unverified app" warnings, dev stores).
   - **production**: any user can connect. What review, verification, listing or security
     assessment is required, what it costs, and how long it takes. Separate the provider's stated
     time from community-reported time.
4. Scopes an agent product typically needs, and which trigger review (sensitive or restricted tiers).
5. OAuth details: authorize URL, token URL, PKCE, refresh-token behaviour, redirect URI rules.
6. Catches that bite people: rate limits for unreviewed apps, token expiry in test mode, install caps,
   recent policy changes (2025–2026) and their dates.
7. Composio status: whether the toolkit is in Composio's managed-OAuth catalog
   (`data/composio-toolkits.json`, source https://docs.composio.dev/toolkits/managed-auth) and
   what that means for this developer.

## Owner rules for each step

- `agent`: an agent with browser or API access to the developer's own signed-in account could do it
  end to end (filling forms in a developer console, creating the app from a manifest, setting
  redirect URLs, running a test OAuth flow).
- `agent_drafts`: the agent can prepare it but a human must review and submit (privacy policy text,
  scope justifications, the review submission, a demo-video script).
- `you`: needs the developer's identity, legal acceptance, money, ownership proof or physical action
  (creating accounts, accepting terms, paying, DNS or domain verification, business documents,
  recording a video, a security assessment with a third-party lab).
- `provider`: time spent waiting for the provider.

## Evidence rules

- Every factual claim goes in `claims[]` with the `sources[]` it rests on. Steps, blockers, catches and
  OAuth details point to claims by `claimIds`.
- Use only URLs you actually opened. Never invent a URL, a field name, a price or a duration.
- Status: `documented` when an official page states it; `uncertain` when it rests on community
  reports, inference, or sources disagree (say which in `note`). Do not use `verified` or `tested`:
  those are set later by a separate check and by hands-on setup.
- Durations: give ranges. If the provider states none, say so in the claim and mark it `uncertain`.
- Anything you could not settle goes in `openQuestions`, stated plainly.
