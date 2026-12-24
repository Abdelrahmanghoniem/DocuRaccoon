# Project status

Updated 2026-12-24.

| # | Milestone | State |
|---|---|---|
| 1 | Foundation, Clerk, data isolation, CI | Built. Neon works; a completed sign-in is not yet tested |
| 2 | Rule engine and evals | Built |
| 3 | GitHub App and jobs | Built. Tested against a fake GitHub, not the real one |
| 4 | AI judge and citation checks | Built. Tested against a fake AI service, not the real one |
| 5 | Case file and reports | Built. Full journey checked on desktop and mobile with sign-in, GitHub and AI faked |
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

- The redesign shows only what the server knows. Results are stored twice in a run, first the rules' and then the AI's, so
  there is no percentage and no result per check while a case runs.
- The demo is the engine's committed output, not a live run, so it needs no database and cannot be abused.
- The 3D raccoon only shows states the server reported. Its moods are tested like any other claim we make.
- Pages are rendered per request, because the security policy needs a new nonce each time.
- Account deletion comes through Clerk's signed webhook. A session token can outlive its account by about a minute, so a
  page left open could create an empty user row again. It would hold only Clerk's id.

## Not verified yet

- A real delivery from Clerk's webhook. Tests sign deliveries themselves, with the same algorithm.

- **The quality of the AI's judgments.** No real request has been made. `npm run evals:ai` measures it and needs a key.
- Completing a Clerk sign-in and the signed-in `/cases` page. The sign-in page loads with real keys.
- Anything against the real GitHub: connecting, token refresh, listing and downloading. It needs a registered app.
- Vercel limits for a run. The two real repositories tried (99 and 312 files) took under 2 seconds without the download.
- Engine accuracy on repositories it was not tuned on, since the fixes of 2026-12-24. Before them, only 2 of 11 reported
  contradictions in 6 unseen repositories were real. See `docs/accuracy.md`.

## Known issues

- `npm audit` reports 4 high findings (`effect`, `mysql2`), all pulled in by the Prisma CLI. It is a build tool that
  never handles requests. Recheck on each Prisma upgrade.
- ESLint 9 is past its support window; stay until `eslint-config-next` is confirmed to work with ESLint 10.

- Secret masking recognises common token formats and assignments. An unusual secret on a cited line could be stored.
- The free AI quota is shared by the whole site: about 90 requests a day, 20 per user.
- API routes are read from Next.js and Express-style code only. A router mounted under a prefix makes missing routes
  inconclusive.

## Next

1. Check that `.env.local` points to a Neon development branch, then run `npm run db:migrate`.
2. Register the GitHub App, sign in, and try one real repository.
3. Run `npm run evals:ai` with a real Groq key and tune the prompts if needed.
4. Deploy with the steps in the README.
