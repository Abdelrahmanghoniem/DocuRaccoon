# One night, one case: the redesign

[One place to work](2026-12-24-one-place-to-work-design.md) later changed the home page and the case page. The look, the words and the
raccoon are still as described here.

Replaces the look of [the raccoon office](2026-12-23-raccoon-office-redesign.md). The owner set the direction and
delegated the decisions. This records them.

**Principle:** atmosphere belongs in the background. Information, evidence and usability come first.

## The hours

The site is always dark, and the hour follows the work. A page picks its hour with `<Masthead scene>`; `globals.css`
turns that into colors. Everything else looks the same at every hour.

| Hour | Pages |
|---|---|
| Dusk | Home, sign-in, cases, repositories |
| Night | A case that is running or failed, errors |
| Dawn | A case with results, the sample case |

Brass marks the one main action, the current page and a run in progress. Red, green and blue belong to results. Red
string joins two excerpts that contradict each other, and appears nowhere else.

## The words

| Result | Means | Stored as |
|---|---|---|
| Contradicted | The code disagrees | `CONTRADICTED` |
| Consistent | The evidence supports the docs | `CONSISTENT` |
| Inconclusive | Nothing settles it, or nobody looked yet | `INCONCLUSIVE`, `NOT_REVIEWED` |

Beside it stands who says so: **Rule verified**, **AI assessed** or **Not verified**. `src/case/classification.ts` is the
only place that translates. A result is never shown as stronger than it is stored.

## What the server cannot say

The results of the rules are stored within seconds, those of the AI at the end of a run. So the page shows three steps,
then the first results with a line saying that the AI is still reading. It shows no percentage, no result per check and no cancel button. Adding those needs changes to how runs work.

Confidence is a sentence, not a number, because no number is stored. Code lines are not stored for consistent claims,
and the page says so.

## Findings

- A row in the list is an icon, a title and how much it matters. Everything else is in the evidence, and the reasoning is
  folded away under "How do we know?". An AI's finding is marked in both places.
- The docs are a paper note, the code is a dark screen, and a red string joins them when they disagree.
- Answering a contradiction opens the next one without an answer.
- The numbers at the top are the main filter. Search and filters are behind one button, live in the address and run in the database, so they
  cover every page of a long case.
- From 64rem the evidence stands beside the list. Below that it opens under its row.
- Opening a finding changes the address without a request, so it can be linked to.

## Motion

Motion says what happened, and never delays reading.

- Pages, tabs and rows use the browser's view transitions through React. A browser without them swaps at once.
- The colors of the hour are registered properties, so dusk, night and dawn fade into each other. Results arriving turn
  night into dawn on the same page.
- An answer is stamped beside the docs for 0.6 seconds, then the next finding is laid out. Choosing another finding
  meanwhile wins.
- A refresh of a running case moves nothing unless rows come or go.
- A thin line below the top bar answers a click when the server takes longer than a moment. There is no `loading.tsx`,
  because it would send "200 OK" before a page can answer "not found".
- With reduced motion, everything ends where it would, without moving.

## The raccoon

It stands on the ledge below a page's heading and never covers content. Its moods are still facts the server reported.
Phones, reduced motion and browsers without WebGL get still pictures, which saves the 3D engine and the model.
The scrolling office on the old home page is gone: it hid the explanation behind a scroll.
