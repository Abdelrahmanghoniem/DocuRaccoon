# DocuRaccoon

> Your docs are acting suspicious.

DocuRaccoon finds contradictions between a repository's documentation and its code, and shows the exact lines behind
each one. Deterministic rules come first; AI is an optional extra that runs only on free tiers.

**Status:** in development. Sign-in and private per-user storage are built. The investigation engine is next.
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

## Checks

`npm run lint`, `npm run typecheck`, `npm test`. Tests need no account or keys: they start a temporary local Postgres,
so data isolation is tested against the real database engine.

### Try the rule engine

`npm run investigate -- <folder>` compares the docs and code in a local folder. Add `--all` to see inconclusive claims.
`npm run test:evals` scores the engine on the fixture repositories in `evals/cases`.

## How private data stays private

1. `requireUser()` reads the owner from the verified Clerk session, never from the request.
2. Every private query runs in `withOwner()` and filters by owner. Someone else's resource answers 404.
3. Postgres Row Level Security blocks other owners' rows even if a query forgets its filter. The app's database role
   cannot bypass it.
