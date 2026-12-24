# Milestone 4: AI judge

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task by task.

**Goal:** Judge prose claims in public repositories with a free AI model, and show a contradiction only when its citations
are real and it survives an attempt to disprove it.

**Architecture:** The engine stays pure: it picks prose claims, finds related code, builds the requests and checks the
answers. `src/server/ai` holds the provider, the limits and the cache. A run is still one job step; AI work happens
between reading the snapshot and saving.

**Provider:** Groq, `openai/gpt-oss-120b` (checked 2026-12-23). Its terms allow use inside an app with end users and
forbid training on inputs. Strict JSON schema output is available. Free limits, shared by the whole app: 10 requests and
8,000 tokens a minute, 100 requests and 200,000 tokens a day.

**Spec:** `docs/superpowers/specs/2026-12-23-docuraccoon-design.md`

## Global constraints

- Private repositories never reach the AI. Decided on the server from the visibility GitHub reports in the same run.
- AI findings are `LIKELY` at most.
- No AI problem fails a run. Claims without an answer are `NOT_REVIEWED` and the run is `PARTIAL`.
- Secrets are masked before text leaves the server. No database transaction is open during an AI call.

## Decisions

- **The model cites a snippet id and a quote, never a line number.** Code finds the quote in that snippet and takes the
  line from there. A quote that is not found, or is too short to mean anything, does not count.
- **Not finding something is never a contradiction** for the AI: it sees a few snippets, not the repository.
- **A contradiction needs two answers:** the judgment, then a second request that argues for the documentation. If the
  second request cannot be made, the claim is not reviewed.
- **At most 24 prose claims per case and 12 new ones per run**, 4 per request. Answers are cached, so running the same
  repository again reviews the next ones.
- Limits are reserved before each call and corrected afterwards. App: 90 requests and 180,000 tokens a day. User: 20
  requests and 60,000 tokens.
- When Groq asks to wait, the run waits only if it fits in the time left for AI work.
- No `AiCall` table: daily usage and the model name on the investigation cover what we need.

## Tasks

- [x] **1. Locate text.** `locate(lines, text)` in `src/engine/locate.ts` returns the line range of a quote, ignoring
  whitespace. *Tests: several lines, missing, too short.*
- [x] **2. Prose claims.** `extractStatements(file)` in `src/engine/claims/statements.ts`. *Tests: statements kept;
  instructions, questions, plans and headings dropped; lines correct.*
- [x] **3. Related code.** `src/engine/retrieval.ts`: BM25 over windows of code lines. *Test: for labelled repositories in
  `evals/behavior`, the right file is among the snippets of every planted claim.*
- [x] **4. Judgment.** `src/engine/judgment.ts`: request, answer schema, citation check, disproof. *Tests: invented quote,
  quote from another claim's snippet, unknown ids, missing answers, instructions inside a README.*
- [x] **5. Storage.** `AiDailyUsage` (counts only, outside RLS), `AiVerdictCache` (RLS), `Investigation.aiModel`.
  *Tests: limits under concurrent requests; cache isolation between users.*
- [x] **6. Provider and review.** `src/server/ai/{provider,groq,usage,cache,review}.ts`. *Tests: private repository makes
  no request; no key, quota, 429, 5xx, malformed answer and timeout all give `PARTIAL`; cached run makes no request;
  secrets are masked in the request body.*
- [x] **7. Screens.** Verdict labels, not-reviewed notice, what is sent to the AI.
- [x] **8. Live eval.** `npm run evals:ai` scores the real model on `evals/behavior`. Needs a key, so it is not in CI.
