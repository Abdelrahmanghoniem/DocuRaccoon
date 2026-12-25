# One place to work: simplifying the site

Status: approved by the owner on 2026-12-24 and built. Changes parts of [One night, one case](2026-12-24-one-night-one-case.md), whose
look, colors and words stay.

## Why

The site says and does several things twice. A finding can be answered in two places, and the home page explains results
before anyone has seen one. The goal is fewer screens and sections, without losing anything a user can do with a case.

**Success:** a visitor understands the product from one example they tried themselves, and a user goes from the first
finding to a copied fix list without leaving the case page.

## Approaches

| Approach | Trade-off |
|---|---|
| **Merge the review into the case page (chosen)** | One place to learn and maintain. The case page gains three small parts |
| Keep the review and make the case page read-only | A calmer list, but every answer needs a second screen |
| Keep both and only polish them | Least work, and the duplication stays |

The owner chose the first on 2026-12-24.

## Case page

Applies to real cases and to the sample case.

- **Evidence:** below the title stands why it matters, and below the two excerpts how to fix it. Both use the existing
  sentences for each type of claim. They appear for contradictions, and the fix also for a result the user called wrong.
- **Fix list:** everything answered "needs fixing" or "the docs are wrong", below the findings, with its fix, a link to
  the line and "Copy as checklist". It is there only when it has something in it. It covers the whole case, not only the
  page of the list that is showing.
- **After an answer** the next finding without one opens, as today. When the last one on a page of the list is answered
  and others are still open, a button leads to them.
- **When all are answered** the list says so and names the numbers to fix and of false alarms.
- **Skipping** needs no button: choosing another finding does it.
- **The old addresses** `/cases/[id]/review` and `/demo/review` lead to the case page, so saved links still work.
- **Tabs** with a count of zero are left out, except the one that is open.
- **Search and filters** appear when the open tab has more findings than fit on one page of the list (12), or when a filter is on.
- **Phone:** opening a finding brings its row to the top, so the evidence is on the screen.
- **Paper note:** its text must be as sharp as the code beside it. The tilt blurred it, so the note is straight now.

## Home page

The first screen keeps its title, sentence, button and raccoon. The example beside them becomes something to try.

- Six lines of the sample README, as buttons: lines 3, 7, 13, 14, 27 and 28. Four are contradicted and two hold.
- Choosing one shows the code's answer, with its result and who verified it. Line 7 (Node 18) is chosen at first.
- Everything comes from the stored output of the rule engine. For a line that holds, the panel says that a rule found a
  match, because its code lines are not stored.
- A line with two claims shows its contradiction.
- The raccoon reacts to the result of the chosen line.
- Below the button: "You choose which repositories it may read. It never writes to them."
- On a phone the chosen answer opens under its line.
- The three step cards and the six definitions are removed. The definitions stay on the case page.

## Everything else

- **Page not found:** the main button leads to the start page, with a link to the sample case.
- **Arrow keys:** walking through the list changes the evidence at once. Clicking and answering keep their motion.
- **Leftovers:** components, styles, queries and texts that nothing uses any more are deleted. The README and the earlier
  design are updated where they mention the review page.

## What stays

- The 3D raccoon and his "Hide" button. He never stands still for long, so there must be a way to stop him.
- The page, tab and row transitions, the stamp, and the colors of the hours.
- **The accuracy score on the Cases page.** The audit suggested removing it as a repeat. That was wrong: it counts all
  cases, and nothing else does.

## Not part of this

New colors or fonts, changes to the rules or the database, paid AI, and deployment.

## Checks

- Unit tests: which README lines the home page offers and what each one says, and when tabs and filters appear.
- Integration test: the fix list covers a whole case and only the owner's.
- In the browser, desktop and 375px: home, the sample case from the first answer to the copied list, the old review
  address, page not found, keyboard only, and reduced motion.
- Signed-in pages need a test database and a session. If they cannot be opened, the result says so.
