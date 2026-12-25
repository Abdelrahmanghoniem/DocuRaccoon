# Project status

Updated 2026-12-25.

| # | Milestone | State |
|---|---|---|
| 1 | Foundation, Clerk, data isolation, CI | Built. Neon and a real login work |
| 2 | Rule engine and evals | Built |
| 3 | GitHub App and jobs | Built. Tested against a fake GitHub, not the real one |
| 4 | AI judge and citation checks | Built. Measured on the real Groq service with 20 statements: 5 of 8 false ones found, no false alarms |
| 5 | Case file and reports | Built. The old design was checked from start to end with sign-in, GitHub and AI faked. See below for the new one |
| 6 | Demo, redesign, hardening, deployment | Built and checked on a production build. Not deployed: that needs the owner's accounts |

## Decisions

- No paid AI. Private repositories use rules only and are never sent to an AI provider.
- Ownership is per user. RLS is the second layer and has no bypass.
- Prisma 7.10.1 and TypeScript 6.0 are pinned; the reasons are in the design doc.
- Tests run Postgres through `pg_ctl` directly. The `embedded-postgres` wrapper hangs on shutdown on Windows, so only
  its binaries are used.
- `ensureUser` avoids Prisma `upsert`, which failed when several first requests arrived together.

- The engine prefers silence to a wrong accusation. Rules answer `VERIFIED` or `INCONCLUSIVE`, never "likely".
- GitHub is read with the user's own token only. No installation tokens, so no private key and no way to read a
  repository its user cannot.
- The file list comes from the Git tree and the contents from the archive, because archives can leave files out.
- One investigation is one job step. Runs take seconds, so splitting them was not worth the extra state.
- The user's answer is kept on the claim, beside the outcome, and never changes it. "False alarm" replaced dismissing.
- An answer about a contradiction applies to the problem (same claim and explanation, or cited code for the AI) in every
  case of a repository. An answer about any other result stays in its case.
- Reports are Markdown only. Repository and AI text appears only as code, so it cannot add links, mentions or HTML.
- The AI is Groq's `openai/gpt-oss-120b`, behind a small interface. Free Gemini may not serve users in the EEA, UK or
  Switzerland; Groq's terms allow apps with end users and forbid training on inputs (checked 2026-12-23).
- The AI quotes code and never gives line numbers. Not finding something is never a contradiction for it.
- One case considers 24 statements and reviews at most 12 new ones, because the free plan allows 8,000 tokens a minute.
- Changelogs, plans, tests, examples and tool folders such as `.agents` are not treated as documentation.

- The site shows only what the server knows. The rules' results are stored first, then each batch of AI answers as it
  comes, so there is no percentage while a run is going.
- The demo is the engine's committed output, not a live run, so it needs no database and cannot be abused.
- There is no mascot. The 3D raccoon was removed on 2026-12-25, at the owner's request, together with three.js.
- Results speak to HR first, then testers, then developers: plain words on top, code and reasoning further down.
- Login, sign-up and account pages are our own, on Clerk's hooks. No password: a code by email, GitHub or Google.
- Accuracy is one overall score, at the owner's request (2026-12-25). It counts "can't tell" as not right, and the share of
  real warnings and of found mistakes stand beside it at the same size. The numbers live in `src/accuracy/results.ts`.
- Pages are rendered per request, because the security policy needs a new nonce each time.
- Account deletion comes through Clerk's signed webhook. A session token can outlive its account by about a minute, so a
  page left open could create an empty user row again. It would hold only Clerk's id.

## Not verified yet

- A real delivery from Clerk's webhook. Tests sign deliveries themselves, with the same algorithm.

- **The AI on real projects.** It was only measured on 20 statements that we wrote, which also helped to fix a bug.
- Creating a new account and deleting one on our own pages. Login, logout and the signed-in pages work with a real account.
- The parts from UI libraries on signed-in pages: progress, loading, score, copy button and account menu. They were only
  looked at with sample data.
- Anything against the real GitHub: connecting, token refresh, listing and downloading. It needs a registered app.
- Vercel limits for a run. The two real repositories tried (99 and 312 files) took under 2 seconds without the download.

## Known issues

- `npm audit` reports 4 high findings (`effect`, `mysql2`), all pulled in by the Prisma CLI. It is a build tool that
  never handles requests. Recheck on each Prisma upgrade.
- ESLint 9 is past its support window; stay until `eslint-config-next` is confirmed to work with ESLint 10.

- Secret masking recognises common token formats and assignments. An unusual secret on a cited line could be stored.
- The free AI quota is shared by the whole site: about 90 requests a day, 20 per user.
- About 4 in 10 different reports from unseen repositories are false alarms, mostly paths of other projects and in plans. See `docs/accuracy.md`.
- API routes are read from Next.js and Express-style code only. A router mounted under a prefix makes missing routes
  inconclusive.

## Next

1. Check that `.env.local` points to a Neon development branch, then run `npm run db:migrate`.
2. Register the GitHub App, sign in, and try one real repository.
3. Measure the AI judge on statements from real projects, not only on our own.
4. Deploy with the steps in the README.
