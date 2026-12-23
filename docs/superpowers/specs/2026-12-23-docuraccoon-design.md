# DocuRaccoon design

Approved 2026-12-23. "Your docs are acting suspicious."

## Intent

A portfolio project that finds contradictions between a repository's documentation and its code, and shows the
evidence for each one. Recruiters should remember the raccoon; senior engineers should respect the engineering.

**Goals:** traceable evidence, few false alarms, private data per user, zero running cost.
**Non-goals (v1):** organizations and roles, languages other than JavaScript/TypeScript, share links for real
reports, writing to GitHub, vector search, multiple agents.
**Failure would be:** a fabricated citation, an AI guess shown as fact, or one user seeing another's data.

## Constraints

- **No paid AI, ever.** Everything runs on free tiers.
- Vercel Hobby: functions stop at 300 s, cron runs at most once a day.
- Prisma CLI and client pinned to 7.10.x (npm `latest` mismatches them). TypeScript 6.0.x (`typescript-eslint` needs
  < 6.1, and the engine needs the compiler API that 7.0 dropped). Node 22.13 or newer.

## Zero-cost AI

The rule engine is the product; AI is an optional extra that can run out without breaking anything.

| Situation | Behaviour |
|---|---|
| Public repository | Rules, then AI for prose claims on the Gemini free tier |
| Private repository | Rules only. Its content is never sent to an AI provider, because Gemini's free tier may use submitted content to improve Google's products. Enforced on the server, using visibility re-read from GitHub at the start of each run |
| Quota used up, provider down, or no key | The run completes as `PARTIAL`; unjudged claims are listed as "not reviewed", never as consistent |

Making the quota last:

- Rules settle everything they can first. Only claims with relevant code reach the AI.
- Several claims share one request.
- Verdicts are cached per owner by hash of claim, snippets, prompt version and model. Unchanged content costs nothing.
- A per-user daily limit and an app-wide daily limit are checked before each call.
- The public demo uses stored results and makes no AI calls. CI uses recorded responses.

**Open: which provider goes live.** Google's terms allow only Paid Services when an app is offered to users in the EEA,
UK or Switzerland (checked 2026-12-23), so a public deployment cannot use free Gemini for everyone. Recommendation: use
Groq's free tier in production and keep Gemini for local evals. Decide before milestone 4, after checking Groq's terms.

Groq was planned as the second provider. It does not retain inference data by default and offers zero data retention, so it
could later allow AI on private repositories. That needs its terms re-checked and is not part of v1.

## Approaches considered

| Approach | Trade-off |
|---|---|
| Send the repository to an LLM | Quick to build; expensive in quota and hard to trust |
| Rules only | Trustworthy; misses contradictions in prose |
| **Rules first, AI for the rest (chosen)** | Most reliable and cheapest per finding; more engineering |

## Architecture

One Next.js app (modular monolith). `src/engine/` is pure TypeScript and imports nothing from Clerk, Prisma, GitHub or
an AI SDK.

```
src/app/            pages and thin route handlers
src/components/     UI primitives and case-file components
src/engine/         claims, facts, checks, retrieval, verdicts
src/server/auth     Clerk session -> internal user (the only server import of Clerk)
src/server/db       Prisma client, owner-scoped transactions
src/server/github, ai, jobs, investigations
evals/              labelled fixture repositories and scorer
```

## Ownership

- Data belongs to a user. Every private table has `ownerId`; composite foreign keys `(parentId, ownerId)` stop a child
  from having a different owner than its parent.
- All access goes through `withOwner(ownerId, fn)`, and queries also filter by owner. `ownerId` comes only from the
  verified session. Another user's resource answers 404.
- Row Level Security is the second layer. The app connects as `docuraccoon_app` (no ownership, no `BYPASSRLS`).
  `withOwner` sets `app.user_id` for the transaction only, so a pooled connection carries nothing over.
- There is no RLS bypass. `User` and `Job` sit outside RLS and hold only identifiers and state.
- No transaction stays open during a GitHub or AI call.

Tables: `User`, `Repository`, `Investigation`, `Claim`, `Finding`, `Evidence` (milestone 1); `GitHubConnection`, `Job`
(milestone 3); `AiCall`, `AiDailyUsage`, `AiVerdictCache` (milestone 4). A report is a view of an investigation. Only
evidence excerpts are stored, never full source.

## Engine

```
docs -> claims -+
                +-> find relevant code -> rule check -> verdict
code -> facts --+                      -> AI judge -> citation check -> one attempt to disprove -> verdict
```

| Verdict | Meaning |
|---|---|
| `VERIFIED` | A deterministic rule proved it |
| `LIKELY` | AI judgment with real citations that survived the attempt to disprove it |
| `INCONCLUSIVE` | Weak evidence, skipped files or dynamic code |

- A matching quote proves the citation is real, not that the contradiction is. AI findings are never `VERIFIED`.
- The model cites snippet ids; code resolves paths and lines. Invalid citations are discarded.
- Absence is its own evidence type and records what was searched and skipped. If relevant files were skipped, the
  result is `INCONCLUSIVE`.
- Rules cover npm scripts, environment variables, file paths, API routes and versions.
- Evals measure precision and recall on planted contradictions and clean docs. Precision comes first.

## GitHub

- GitHub App, Contents and Metadata, read-only. (An OAuth App's `repo` scope includes write access.)
- Reads use the user's own GitHub App token, which covers only what both the user and the app can reach. Tokens are
  encrypted (AES-256-GCM) and refresh is serialized. A redirect's `installation_id` is never trusted.
- Each run is pinned to a commit SHA. The Git tree supplies the file list and one size-capped archive the contents,
  because archives leave out some files.

## Jobs

A Postgres queue with leases (`FOR UPDATE SKIP LOCKED`). A run takes seconds and
saves in one transaction, so resuming an interrupted run repeats it on the same commit. Runs start with `after()` and
advance through a POST while the page is open. Daily cron only recovers abandoned jobs. Jobs hold ids only. The database
allows one active investigation per repository, so a double click opens one case.

## UX

A detective's case file: charcoal-navy surfaces, one amber accent, monospace evidence. The signature screen puts the
doc quote beside the code evidence. Dark only in v1. Jokes belong in empty, loading and 404 states, never in findings,
severity or evidence. Related to DeadSprint in voice, distinct in look.

## Security

| Risk | Defence |
|---|---|
| Cross-user access | Owner filters, RLS, two-user tests on every resource |
| Prompt injection | Model has no tools; schema-checked output; validated citations |
| Malicious archives | Size and count caps, path checks, code never executed |
| Secrets in code | Sensitive files skipped, likely secrets redacted before storage or AI |
| Quota abuse | Per-user and app-wide daily limits |

## Milestones

1. Foundation, Clerk, ownership and RLS, CI. *Done when user B cannot read or change user A's data.*
2. Rule engine and evals. *Planted contradictions found, clean fixtures stay clean.*
3. GitHub App and jobs. *A real repository completes and an interrupted run resumes.*
4. Gemini judge. *Fake citations rejected, injection tests pass, exhausted quota gives a PARTIAL run.*
5. Case file and reports. *Full journey passes end to end, mobile included.*
6. Demo, brand polish, hardening, deployment. *Production checks pass.*
