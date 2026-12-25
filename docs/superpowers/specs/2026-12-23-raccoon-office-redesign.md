# Raccoon office: redesign and milestone 6

> The look described here was replaced by [One night, one case](2026-12-24-one-night-one-case.md).

The owner asked for the whole site to be redesigned around a 3D detective raccoon that walks through it, and delegated
the decisions. This records them.

## Intent

A visitor should smile within three seconds and understand the product within ten. A signed-in user should feel
accompanied, never slowed down. Funny raccoon, serious investigations.

- **Goals:** a memorable home page, a companion that reacts to real results, clearer case files, a demo without sign-in.
- **Not goals:** a game, sound, a raccoon that covers or delays findings.
- **Failure looks like:** the raccoon implies a result the engine did not reach, or the site is unusable without WebGL.

## Approaches

| Approach | Trade-off |
|---|---|
| **3D office on the home page, small companion in the app (chosen)** | Two scenes to build, but the work pages stay fast and calm |
| Full 3D world on every page | Most spectacular, worst to read and to use on a phone |
| Illustrated 2D raccoon | Lightest, but the owner asked for 3D |

## The look

The office at night. Walls are bottle green, like a banker's lamp; furniture is walnut; everything the user reads is
paper on that wall. Red string connects what the docs say to what the code says. Brass, from the hat band, marks the
main action. Headings use a chunky paperback face (Caprasimo); text stays IBM Plex.

- Cases are manila folders. Findings are sheets of paper. How sure we are is a rubber stamp, always in words.
- Dark walls and light paper hold contrast of at least 4.5:1 for text.

## The raccoon

- Slim, on four legs, fedora, no coat, cartoon. Generated from an approved-style picture, moved by our own code.
- **Home:** scrolling walks the raccoon through the office: door, desk with the docs, code monitor, evidence board, exit.
  Scrolling fast makes it run. Scrolling up turns it around.
- **App:** it lives in a strip at the bottom of the window. Pages keep room for it, so it never covers content.
- **Moods are facts.** Each one maps to a state the server reported:

| Mood | Shown when |
|---|---|
| search | The case is queued or running |
| found | At least one contradiction that is not dismissed |
| nothing | The case finished and nothing contradicts |
| unsure | Nothing contradicts, but claims were inconclusive or not reviewed; or the case failed |
| asleep | There are no cases yet |
| idle | Everything else |

- It never shows progress we do not have: the server reports a status, not a percentage.
- A button hides it, and the choice is remembered. It is `aria-hidden`; everything it says is also on the page.
- Reduced motion, no WebGL or a failed download shows a still picture. Printing hides it.
- three.js loads only in the browser and after the page. Rendering stops when the tab or the raccoon is not visible.

## The demo case

The rule engine runs on `evals/cases/next-service` and the output is committed as data, with links to the same files in
our public repository. A test fails when the data no longer matches the engine. No AI verdicts, because none has been
produced yet. Actions that need an account are not shown.

## Hardening

- A strict script policy with a nonce per request, using Clerk's built-in support.
- A signed Clerk webhook deletes everything we hold about a user when their account is deleted. It refuses to work
  without its secret.

## Left out

Deployment itself: it needs the owner's secrets, the database migration and the GitHub App.
