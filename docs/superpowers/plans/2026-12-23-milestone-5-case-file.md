# Milestone 5: case file and reports

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task by task.

**Goal:** Read, filter, dismiss and export what a case found, on a phone as well as on a desktop.

**Architecture:** A report is a view of an investigation, so nothing new is stored. The filter and page live in the URL and
the server renders them. Only dismissing needs a new API route.

**Spec:** `docs/superpowers/specs/2026-12-23-docuraccoon-design.md`

## Global constraints

- Every read and write goes through `withOwner` and filters by owner. Someone else's case or finding answers 404.
- "Verified by rule" and "Likely, AI judgment" are always visible, and in words, not only in colour.
- No jokes in findings, severity, evidence or reports.
- Not reviewed is never shown as consistent.

## Decisions

- **Dismissing hides a finding, it does not delete it.** It can be restored. It covers the same claim with the
  same explanation (for the AI: the same cited code) in every case of the repository, later ones included. A changed problem comes back.
- **The report is one Markdown file**, made on request. It fits a GitHub issue or a pull request. The case page also
  prints cleanly, one view at a time.
- **Text from a repository or the AI is escaped in Markdown**, so a report cannot carry hidden links, images or HTML.
- No comparison between cases and no share links in this milestone.

## Tasks

- [x] **1. Case data.** `getInvestigation(ownerId, id)` returns details and counts, `listClaims(ownerId, id, view, page)`
  one page of 25. Views: contradicted, inconclusive, consistent, not-reviewed, dismissed. *Tests: each view, page limits,
  another user gets 404.*
- [x] **2. Dismissal.** `setDismissed(ownerId, findingId, isDismissed)`, `POST` and `DELETE`
  `/api/findings/[id]/dismissal`. Carried over in `saveResults`. *Tests: hide, restore, carry over, not after a change,
  not after a restore, another user gets 404 and changes nothing.*
- [x] **3. Report.** `toMarkdown(report)` in `src/server/investigations/report.ts`, `GET
  /api/investigations/[id]/report`. *Tests: content, escaping, a fence inside an excerpt, unfinished case, another user.*
- [x] **4. Case file screen.** Docs beside code, filters, pages, dismiss, export, investigate again, print styles. Case
  list with the number of contradictions.
- [x] **5. Journey.** Opening a case, results, dismissal, report and a second run: as integration tests, then in a browser
  at 1280 and 375 pixels.
