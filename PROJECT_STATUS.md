# Project status

Updated 2026-12-23.

| # | Milestone | State |
|---|---|---|
| 1 | Foundation, Clerk, data isolation, CI | Built. Real sign-in and Neon not yet tested (need keys) |
| 2 | Rule engine and evals | Next |
| 3 | GitHub App and jobs | |
| 4 | Gemini judge and citation checks | |
| 5 | Case file and reports | |
| 6 | Demo, brand, hardening, deployment | |

## Decisions

- No paid AI. Private repositories use rules only and are never sent to an AI provider.
- Ownership is per user. RLS is the second layer and has no bypass.
- Prisma 7.10.1 and TypeScript 6.0 are pinned; the reasons are in the design doc.
- Tests run Postgres through `pg_ctl` directly. The `embedded-postgres` wrapper hangs on shutdown on Windows, so only
  its binaries are used.
- `ensureUser` avoids Prisma `upsert`, which failed when several first requests arrived together.

## Open questions

- **AI provider for the public site** (before milestone 4). Free Gemini may not serve users in the EEA, UK or
  Switzerland. Groq's free tier is the leading candidate: about 100 requests and 200K tokens a day per model.

## Not verified yet

- Real Clerk sign-in, the signed-in `/cases` page, Neon migrations and `db:app-role`.
- CI has never run. The test database has only been started on Windows.

## Known issues

- `npm audit` reports 4 high findings (`effect`, `mysql2`), all pulled in by the Prisma CLI. It is a build tool that
  never handles requests. Recheck on each Prisma upgrade.
- ESLint 9 is past its support window; stay until `eslint-config-next` is confirmed to work with ESLint 10.
- No `script-src` CSP yet (milestone 6).

## Next

Milestone 2: pure engine in `src/engine/`, with fixture repositories in `evals/`. It needs no keys.
