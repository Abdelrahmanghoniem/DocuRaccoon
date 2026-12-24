# Milestone 3: GitHub App and Jobs Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** A signed-in user connects GitHub read-only, picks a repository, and gets a finished investigation, even if a
run is interrupted.

**Architecture:** `src/server/github` (OAuth, tokens, API client, archive reader), `src/server/jobs` (Postgres queue),
`src/server/investigations` (start, run, save). Route handlers stay thin. The engine learns one thing: paths behind symlinks and submodules cannot be checked.

**Tech Stack:** Next.js route handlers and `after()`, Prisma, `node:crypto`, `node:zlib`, `tar-stream`.

**Spec:** docs/superpowers/specs/2026-12-23-docuraccoon-design.md

## Global Constraints

- GitHub App user token only; Contents and Metadata read-only. No installation token, no private key.
- No database transaction is open during a GitHub call.
- `Job` holds ids and lease state only, and is the one table with an `ownerId` outside RLS.
- Source files are never written to disk or stored. Only evidence excerpts are.
- Every stored string is redacted for secrets and capped in length.
- A repository's visibility is re-read at the start of each run.

## Decisions

- **One step per run.** The commit is pinned when the case is opened. Download, analysis and save take seconds, and the
  save is one transaction, so resuming means running the pinned commit again.
- **A job row exists only while work is pending.** Saving results deletes it in the same transaction, and only if the
  worker still holds the lease. A worker that lost its lease changes nothing.
- **One active investigation per repository**, enforced by a partial unique index. It replaces idempotency keys: a double
  click returns the case that is already open.
- **The file list comes from the Git tree, contents from the archive.** `git archive` drops `export-ignore` files and
  submodules, so trusting it for the list would accuse docs of naming files that exist.
- **Attempts are counted when a job is claimed**, so a killed worker cannot retry forever. Too many attempts mark the
  investigation `FAILED`, which frees the repository for a new one.
- **Token refresh** uses a short lease on the connection row, because GitHub refresh tokens work once.
- **Local OAuth state** is an httpOnly cookie with state, PKCE verifier and user id, valid for 10 minutes.

## Review Focus

- Archive bombs, huge files, symlinks, missing or odd top folder: capped or skipped, never written to disk.
- Token revoked on GitHub, app uninstalled, repository deleted, renamed or empty: a clear message, no endless retry.
- Two tabs, or the page and the cron, running the same job: one result set.
- The callback opened without a matching cookie, or by another signed-in user: rejected.
- A secret in a cited line: redacted before it is stored.

## Tasks

1. **Tables.** `GitHubConnection` (RLS), `Job` (no RLS), coverage columns on `Investigation`, partial unique index.
2. **Secrets.** `encrypt(text, context)` / `decrypt(value, context)`, `redactSecrets(text)`.
3. **Connect.** `GET /api/github/connect`, `GET /api/github/callback`, `DELETE /api/github/connection`,
   `accessTokenFor(ownerId)`, `listRepositories`, `readRepository`, `headCommit`, `downloadArchive`.
4. **Archive.** `readArchive(stream, wanted): Promise<Map<path, content>>`. Contents only; the tree supplies the paths.
5. **Jobs.** `claimJob(filter)`, `runJob`, retries with backoff, at most 3 attempts, then `FAILED` with a safe message.
6. **Routes.** `POST /api/investigations`, `POST /api/investigations/[id]/advance`, `GET /api/cron/sweep` (bearer secret),
   `vercel.json` with one daily cron.
7. **Screens.** `/repositories`, `/cases/[id]` with progress and a plain findings list. The full case file is milestone 5.
