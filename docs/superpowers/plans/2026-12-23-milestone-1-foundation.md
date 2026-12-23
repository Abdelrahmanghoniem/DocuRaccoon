# Milestone 1: Foundation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** A signed-in user has a private workspace, and no path lets another user read or change it.

**Architecture:** Next.js App Router over Prisma 7 and Postgres. `requireUser()` turns a Clerk session into an internal
user; `withOwner()` runs every private query in a transaction that RLS restricts to that user.

**Tech Stack:** Next.js 16, React 19, TypeScript 6.0, Prisma 7.10, Clerk, Zod 4, Vitest 5, embedded Postgres for tests.

**Spec:** docs/superpowers/specs/2026-12-23-docuraccoon-design.md

## Global Constraints

- Node >= 22.13; `prisma`, `@prisma/client`, `@prisma/adapter-pg` all 7.10.1; TypeScript < 6.1.
- `ownerId` comes only from `requireUser()`. Another user's resource answers 404.
- Only `src/server/auth/` and `src/proxy.ts` import `@clerk/nextjs/server`.
- Tests need no cloud account: they start a real local Postgres.

## Review Focus

- A query outside `withOwner` returns zero rows (rls.test).
- A pooled connection reused by another user carries nothing over (rls.test).
- A child row naming another user's parent is rejected (rls.test).
- Two simultaneous first requests create one `User` (users.test).
- A later table with `ownerId` but no RLS policy fails the build (rls.test schema guard).

### Task 1: Scaffold and tooling

**Files:** `package.json`, `tsconfig.json`, `next.config.ts`, `eslint.config.mjs`, `vitest.config.ts`, `.gitignore`,
`.nvmrc`, `.env.example`, `src/server/env.ts`, `src/server/errors.ts`, `tests/unit/env.test.ts`

**Produces:** `env(): Env`; `AppError(code, message)` with `status`; `errors.unauthenticated()`, `errors.notFound(what)`.

- [x] Test: `parseEnv({})` throws naming `DATABASE_URL`; a valid object parses.
- [x] Implement; `npm run lint`, `npm run typecheck` and `npm test` pass.

### Task 2: Schema and data isolation

**Files:** `prisma/schema.prisma`, `prisma/migrations/*_init`, `prisma/migrations/*_rls`, `prisma.config.ts`,
`src/server/db/client.ts`, `src/server/db/owner.ts`, `scripts/db-app-role.mjs`, `tests/global-setup.ts`,
`tests/integration/rls.test.ts`

**Produces:** `db(): PrismaClient`; `withOwner<T>(ownerId: string, fn: (tx: Tx) => Promise<T>): Promise<T>`.

- [x] Tests, for each of the five private tables: B reads 0 of A's rows; B's update and delete affect 0 rows; B cannot
  insert a row owned by A. Plus the Review Focus cases marked rls.test.
- [x] Policy: `"ownerId" = current_setting('app.user_id', true)` for USING and WITH CHECK, RLS enabled and forced.

### Task 3: Identity, services and API

**Files:** `src/proxy.ts`, `src/server/auth/session.ts`, `src/server/auth/users.ts`, `src/server/api/respond.ts`,
`src/server/repositories/service.ts`, `src/server/investigations/service.ts`,
`src/app/api/repositories/[id]/route.ts`, `src/app/api/health/route.ts`, `tests/integration/users.test.ts`,
`tests/integration/repositories-api.test.ts`

**Produces:** `requireUser(): Promise<{ id: string }>`; `ensureUser(clerkUserId: string)`;
`getRepository(ownerId, id)`, `deleteRepository(ownerId, id)`, `listInvestigations(ownerId)`.

- [x] API tests: signed out gives 401; owner GET gives 200; other user's GET and DELETE give 404 and the row survives;
  owner DELETE gives 204 and removes child rows.

### Task 4: Pages and CI

**Files:** `src/app/layout.tsx`, `globals.css`, `page.tsx`, `not-found.tsx`, `icon.svg`, `(app)/layout.tsx`,
`(app)/cases/page.tsx`, `sign-in`, `sign-up`, `.github/workflows/ci.yml`, `README.md`, `PROJECT_STATUS.md`

- [x] Signed-out visitors to `/cases` go to sign-in. The empty state explains the next step.
- [x] CI runs lint, typecheck, tests and build. `npm run build` passes locally.
