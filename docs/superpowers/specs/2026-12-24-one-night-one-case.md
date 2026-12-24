# One night, one case: the redesign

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

Results are stored once, at the end of a run. So the investigation page shows the state of the run and the checks it
covers, and no percentage, no result per check and no cancel button. Adding those needs changes to how runs work.

Confidence is a sentence, not a number, because no number is stored. Code lines are not stored for consistent claims,
and the page says so.

## Findings

- The numbers at the top are the main filter. Search and filters live in the address and run in the database, so they
  cover every page of a long case.
- From 64rem the evidence stands beside the list. Below that it opens under its row.
- Opening a finding changes the address without a request, so it can be linked to.

## The raccoon

It stands on the ledge below a page's heading and never covers content. Its moods are still facts the server reported.
Phones, reduced motion and browsers without WebGL get still pictures, which saves the 3D engine and the model.
The scrolling office on the old home page is gone: it hid the explanation behind a scroll.
