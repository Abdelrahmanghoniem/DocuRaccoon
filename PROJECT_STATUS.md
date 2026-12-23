# Project status

Updated 2026-12-23.

| # | Milestone | State |
|---|---|---|
| 1 | Foundation, Clerk, data isolation, CI | Built. Neon works; a completed sign-in is not yet tested |
| 2 | Rule engine and evals | Built |
| 3 | GitHub App and jobs | Built. Tested against a fake GitHub, not the real one |
| 4 | AI judge and citation checks | Next |
| 5 | Case file and reports | |
| 6 | Demo, brand, hardening, deployment | |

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
- Changelogs, plans, tests, examples and tool folders such as `.agents` are not treated as documentation.

## Open questions

- **AI provider for the public site** (before milestone 4). Free Gemini may not serve users in the EEA, UK or
  Switzerland. Groq's free tier is the leading candidate: about 100 requests and 200K tokens a day per model.

## Not verified yet

- Completing a Clerk sign-in and the signed-in `/cases` page. The sign-in page loads with real keys.
- Anything against the real GitHub: connecting, token refresh, listing and downloading. It needs a registered app.
- Vercel limits for a run. The two real repositories tried (99 and 312 files) took under 2 seconds without the download.
- Engine accuracy beyond 3 fixture repositories and 3 real ones. The rules were tuned on these, so their perfect score
  is a regression check, not an accuracy estimate.

## Known issues

- `npm audit` reports 4 high findings (`effect`, `mysql2`), all pulled in by the Prisma CLI. It is a build tool that
  never handles requests. Recheck on each Prisma upgrade.
- ESLint 9 is past its support window; stay until `eslint-config-next` is confirmed to work with ESLint 10.
- No `script-src` CSP yet (milestone 6).

- Secret masking recognises common token formats and assignments. An unusual secret on a cited line could be stored.
- User data is not deleted when a Clerk account is deleted (before launch).
- API routes are read from Next.js and Express-style code only. A router mounted under a prefix makes missing routes
  inconclusive.

## Next

Milestone 4: an AI judge for prose claims in public repositories, with every citation checked against the snapshot.
Choose the provider first.
