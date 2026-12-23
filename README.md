# DocuRaccoon

> Your docs are acting suspicious.

DocuRaccoon finds contradictions between a repository's documentation and its code, and shows the exact lines behind
each one. Deterministic rules come first; AI is an optional extra that runs only on free tiers.

**Status:** in development. Sign-in, the rule engine, the GitHub connection and background investigations are built.
So are the AI judge for prose in public
repositories, and the case file with its reports. The public demo and deployment are next.
See [PROJECT_STATUS.md](PROJECT_STATUS.md) and the [design](docs/superpowers/specs/2026-12-23-docuraccoon-design.md).

## Setup

Requires Node 22.13 or newer, and free [Neon](https://neon.tech) and [Clerk](https://clerk.com) projects.

```bash
npm install
cp .env.example .env.local   # fill in DIRECT_DATABASE_URL and the two Clerk keys
npm run db:migrate           # tables, Row Level Security, restricted role
npm run db:app-role          # writes DATABASE_URL for the restricted role
npm run dev
```

### Connect GitHub

[Register a GitHub App](https://github.com/settings/apps/new) with these settings:

| Setting | Value |
|---|---|
| Homepage URL | `http://localhost:3000` |
| Callback URL | `http://localhost:3000/api/github/callback` |
| Expire user authorization tokens | On (new apps may not show it) |
| Request user authorization (OAuth) during installation | Off |
| Setup URL | `http://localhost:3000/repositories`, with "Redirect on update" on |
| Webhook: Active | Off |
| Repository permissions | Contents: Read-only (Metadata is added automatically). Nothing else |
| Where can this GitHub App be installed? | "Only on this account" to try it, "Any account" for a public site |

Generate a client secret, then fill in `APP_URL`, `GITHUB_APP_SLUG`, `GITHUB_APP_CLIENT_ID` and
`GITHUB_APP_CLIENT_SECRET`. No private key is needed. Create `TOKEN_ENCRYPTION_KEY` with:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

### Add the AI judge (optional)

Rules work without it. To check prose in public repositories, create a free key at
[console.groq.com/keys](https://console.groq.com/keys) and set `GROQ_API_KEY`. Stay on the free plan and add no payment
method, so it can never cost anything. Turn on Zero Data Retention under Data Controls, so Groq keeps no excerpts.

## Checks

`npm run lint`, `npm run typecheck`, `npm test`. Tests need no account or keys: they start a temporary local Postgres,
so data isolation is tested against the real database engine.

### Try the rule engine

`npm run investigate -- <folder>` compares the docs and code in a local folder. Add `--all` to see inconclusive claims.
`npm run test:evals` scores the engine on the fixture repositories in `evals/cases`.
`npm run evals:ai` scores the real AI model on the labelled repositories in `evals/behavior`. It needs `GROQ_API_KEY`,
uses part of the free daily quota and can take several minutes.

## How private data stays private

1. `requireUser()` reads the owner from the verified Clerk session, never from the request.
2. Every private query runs in `withOwner()` and filters by owner. Someone else's resource answers 404.
3. Postgres Row Level Security blocks other owners' rows even if a query forgets its filter. The app's database role
   cannot bypass it.
4. GitHub access is read-only and limited to the repositories the user picks. Tokens are stored encrypted.
5. Source files are read in memory and dropped after each run. Only the documentation lines it checks and the code
   lines it cites are stored, with likely secrets masked. Files such as `.env` and private keys are never read.
6. Only code excerpts and sentences from public repositories are sent to the AI, with likely secrets masked. A repository
   is private or public according to what GitHub says during the same run.

## Reading a case

A case shows what the docs say beside what the code says, with links to the exact lines of the commit. Each finding says
whether a rule proved it or the AI judged it. Dismiss a finding you disagree with: it stays dismissed in later cases of
that repository until the claim or the problem changes. (The AI may cite other code for the same claim. That counts as a
new finding.) "Download report" gives one Markdown file, ready for an issue.

## How investigations run

Opening a case stores a job. The request that opened it starts the work after answering, and the case page keeps asking
the server to continue, so a run whose server stopped is picked up again after five and a half minutes. A daily sweep finishes
cases nobody is watching. A job gets three attempts, then the case fails with a reason.

## How the AI judge works

1. Rules run first. The AI only sees sentences about behaviour that rules cannot settle, each with the two most related
   pieces of code, found by keyword search.
2. It must quote the code that decides the matter. The quote is looked up in the code it was shown, and the path and
   lines come from there. An answer without a real quote counts as inconclusive.
3. Each contradiction goes to a second request that defends the documentation. What survives is shown as "Likely", never
   as verified.
4. When the quota, the time or the service runs out, the case is "Partly reviewed" and says how much is left. Answers are
   cached per user, so the next run continues from there.
