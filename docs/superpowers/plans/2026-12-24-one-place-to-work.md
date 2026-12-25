# One place to work: implementation plan

> Built in one session by the author of the plan (superpowers:executing-plans).

**Goal:** answer, fix and copy on the case page, and let visitors question the sample README on the home page.

**Architecture:** decisions about tabs, filters, the fix list and the home lines are plain functions in `src/case` and
`src/demo`, so they are tested without a browser. `CaseExplorer` keeps the answers and shows the new `FixList`.

**Tech stack:** Next.js 16, React 19, Prisma 7, Vitest, plain CSS. No new dependencies.

**Spec:** [2026-12-24-one-place-to-work-design.md](../specs/2026-12-24-one-place-to-work-design.md)

## Global constraints

- Existing colors, fonts, words, transitions, raccoon and "Hide" button stay. So does the score on the Cases page.
- No change to rules or database schema. Every text about a result comes from stored data or existing sentences.
- 44px targets on phones, no sideways scrolling at 375px, works by keyboard and with reduced motion.

## Review focus

1. A case with several pages: the last answer on a page must lead to the open findings on another page.
2. Taking an answer back removes it from the fix list at once.
3. A consistent result the user called wrong is in the fix list, although it is not a contradiction.
4. An address that opens an empty tab still shows that tab.
5. All contradictions called false alarms: the page still says that everything was checked.

## Task 1: decisions

**Files:** `src/case/filter.ts`, `src/case/fix-list.ts`, `src/demo/home-lines.ts`, `tests/unit/case/case.test.ts`

- [x] Tests first, then:
  - `PAGE_SIZE = 12`, `tabsOf(totals: Totals, view: View): View[]`, `needsFilters(totals: Totals, view: View, filter: Filter): boolean`
  - `toFixIn(stored: CaseClaim[], changed: Record<string, CaseClaim>): CaseClaim[]`: the newest answer wins
  - `HOME_LINES: { line: number; claim: CaseClaim }[]` for README lines 3, 7, 13, 14, 27, 28, a contradiction before a match

## Task 2: whole-case queries

**Files:** `src/server/investigations/case-file.ts`, `tests/integration/case-file.test.ts`

- [x] `listToReview` becomes `listToFix(ownerId, id): Promise<CaseClaim[]>`, at most `FIX_LIMIT = 200`
- [x] `firstOpen(ownerId, id): Promise<{ id: string; page: number } | undefined>`, the page counted in the contradicted view
- [x] Tests: owner only, a wrong "consistent" is included, page 2 is found when page 1 is answered

## Task 3: case page

**Files:** `CaseExplorer.tsx`, `EvidenceView.tsx`, new `case/FixList.tsx`, both case pages, `next.config.ts`, `globals.css`

- [x] Why it matters, how to fix it, fix list, button to the open findings, summary when all are answered
- [x] Redirect `/cases/:id/review` and `/demo/review`; delete `ReviewFlow` and both review pages
- [x] Phone: the opened row goes to the top. Arrow keys: no motion. Paper note: find the blur, then fix it

## Task 4: home and page not found

**Files:** `src/app/page.tsx`, new `components/home/QuestionReadme.tsx`, `src/app/not-found.tsx`, `globals.css`

- [x] Lines on a paper note, the answer under the chosen line, the raccoon reacting
- [x] Remove the step cards, the definitions and `home-example.ts`

## Task 5: clean up and verify

- [x] Delete unused styles and images; update the README and the earlier spec
- [x] Unit and integration tests, types, lint and build; then the browser checks of the spec
