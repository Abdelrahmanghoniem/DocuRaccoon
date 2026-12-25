# DocuRaccoon

> Do your instructions match your software?

DocuRaccoon finds mismatches between a repository's documentation and its code, and shows the exact lines behind
each one. Deterministic rules come first; AI is an optional extra that runs only on free tiers.

![A line from a guide beside the code that contradicts it](src/app/opengraph-image.png)

**Status:** all six milestones are built. It is not deployed yet. Open `/demo` for a finished example without an account.
See [PROJECT_STATUS.md](PROJECT_STATUS.md), the [design](docs/superpowers/specs/2026-12-23-docuraccoon-design.md)
and the [current look and wording](docs/superpowers/specs/2026-12-25-plain-and-fast-design.md). Parts of the interface
come from open libraries, credited in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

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

### Delete data with the account

When someone deletes their account, Clerk tells this app and everything stored about them is deleted. In the Clerk
dashboard, add a webhook endpoint for `https://<your site>/api/webhooks/clerk` with only the `user.deleted` event, and
set its signing secret as `CLERK_WEBHOOK_SIGNING_SECRET`. Without the secret, every delivery is refused.

## Deploy to Vercel

The Hobby plan is enough. `vercel.json` already sets up the daily sweep.

1. In Neon, use a production branch of its own. With its owner connection as `DIRECT_DATABASE_URL`, run
   `npm run db:migrate` and `npm run db:app-role`. The second writes `DATABASE_URL` for the restricted role to
   `.env.local`. Copy it to Vercel, then put your development values back.
2. In Clerk, create a production instance. It needs a domain you own; until then the development keys work on a
   `vercel.app` address, with Clerk's limits for development.
3. Set these variables in Vercel: `DATABASE_URL`, `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`, the four
   `NEXT_PUBLIC_CLERK_SIGN_*` addresses from `.env.example`, `CLERK_WEBHOOK_SIGNING_SECRET`, `APP_URL`, the three
   `GITHUB_APP_*` values, a new `TOKEN_ENCRYPTION_KEY`, `CRON_SECRET` and, if you want AI, `GROQ_API_KEY`. Leave
   `DIRECT_DATABASE_URL` out: the site must not hold the owner's password.
4. Add the site's address to the GitHub App: `/api/github/callback` as a callback URL and `/repositories` as setup URL.
5. Deploy, then add the Clerk webhook above.

## Checks

`npm run lint`, `npm run typecheck`, `npm test`. Tests need no account or keys: they start a temporary local Postgres,
so data isolation is tested against the real database engine.

### Change the demo

`/demo` shows the engine's own result for `evals/cases/next-service`. After changing the engine or that sample, run
`npm run demo:build`. A test fails when the page and the engine disagree. If the sample's files change, also point
`DEMO_SOURCE` in `src/demo/case.ts` at a pushed commit that has them.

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

7. Every page has a strict Content Security Policy: only scripts with that response's one-time code run.
8. Deleting the account at Clerk deletes the user's data here, including the stored GitHub tokens. It also asks GitHub to
   withdraw the authorization, but GitHub ignores that if the token has already expired (after 8 hours). The user can
   always remove the app in GitHub's settings.

## Signing in

The log in, sign up and account pages are our own, built on Clerk's hooks. People get a code by email or continue with
GitHub or Google. There is no password, so turn off "Require password" in the Clerk dashboard.

## Reading the results

Every statement is a **Mismatch**, a **Match** or **Can’t tell**, and says who stands behind that: **Checked by a rule**,
**AI opinion** or **Not settled**. Each result starts in plain words. The code comes after that, for those who need it. Select a finding to see what the docs say beside what the code says, and answer the
question below it to move on to the next. "Technical details" has the reasoning. Both
sides link to the exact lines of the commit. "Download report" gives one Markdown file, ready for an issue.

Each mismatch says in plain words why it matters and how to fix it, with one question: is this a real mistake? What
you confirm is added to the fix list below the findings, which you can copy into an issue. A false alarm leaves the counts and stays away in later cases
of that repository until the claim or the problem changes. (The AI may cite other code for the same claim. That counts as
a new finding.) You can also say "the docs are right" or "the docs are wrong" about any other result. Your answer stands
beside the result and never changes it. The My checks page counts how often you agreed. Try it without an account at
`/demo`.

## How accurate it is

The site shows one overall score at `/accuracy`, beside how many warnings are real and how many mistakes are found. [docs/accuracy.md](docs/accuracy.md) has the details. `npm run accuracy -- ../some-repo` tests the rules on any folder: it lists what
is reported, for you to judge, and plants false statements in the docs to count how many are caught.

## How investigations run

Opening a case stores a job. The request that opened it starts the work after answering, and the case page keeps asking
the server to continue, so a run whose server stopped is picked up again after five and a half minutes. A daily sweep finishes
cases nobody is watching. A job gets three attempts, then the case fails with a reason.

What the rules found is stored within seconds and can be read and answered right away. What the AI finds joins it batch by
batch, because the free plan makes the AI wait between requests. If the AI step fails for good, the
results of the rules stay.

## How the AI judge works

1. Rules run first. The AI only sees sentences about behaviour that rules cannot settle, each with the two most related
   pieces of code, found by keyword search.
2. It must quote the code that decides the matter. The quote is looked up in the code it was shown, and the path and
   lines come from there. An answer without a real quote counts as inconclusive.
3. Each contradiction goes to a second request that defends the documentation. What survives is shown as "AI opinion",
   never as verified.
4. When the quota, the time or the service runs out, the case is "Partly checked" and says how much is left. Answers are
   cached per user, so the next run continues from there.
