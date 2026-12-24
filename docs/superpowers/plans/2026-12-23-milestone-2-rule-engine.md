# Milestone 2: Rule Engine Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** `investigate(snapshot)` finds planted contradictions with exact evidence and stays silent on clean docs.

**Architecture:** Pure functions in `src/engine/`: markdown to claims, code to facts, one check per claim kind. No I/O.

**Tech Stack:** TypeScript compiler API, mdast, semver, Vitest.

**Spec:** docs/superpowers/specs/2026-12-23-docuraccoon-design.md

## Global Constraints

- `src/engine/` imports nothing from Clerk, Prisma, Next, GitHub or an AI SDK.
- Precision first: when the code cannot settle a claim, answer `INCONCLUSIVE`.
- Excerpts are cut from the file by line number, so evidence always exists in the source.
- Absence evidence records what was searched and skipped. Skipped code makes an absence `INCONCLUSIVE`.

## Review Focus

- Variables read by a dependency or the platform (`CLERK_SECRET_KEY`), not by the repository: no alarm.
- Scripts and files the docs tell readers to create in their own project: no alarm.
- Docs describing another service's API: no alarm.
- Unparseable `package.json` or source: `INCONCLUSIVE`, no crash.
- Windows line endings: line numbers stay correct.

## Tasks

1. **Evals.** `evals/cases/<name>/repo/` plus `expected.json`; `evals/evals.test.ts` prints precision and recall and
   requires precision 1 and recall 1 on this set.
2. **Claims.** `extractClaims(file, snapshot): Claim[]` for `SCRIPT`, `ENV_VAR`, `FILE_PATH`, `API_ROUTE`, `VERSION`.
3. **Facts.** `collectFacts(snapshot): Facts`: scripts, dependencies, engines, environment reads, routes.
4. **Checks.** `checkClaim(claim, facts, snapshot): CheckResult`.
5. **Real repositories.** `npm run investigate -- <dir>`; read every finding and turn each false alarm into a test.
