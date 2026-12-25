# Plain and fast

Approved 2026-12-25. Replaces the look of `2026-12-24-one-night-one-case.md`.

## Why

A visitor should understand in a few seconds what DocuRaccoon does, whether or not they write code. Before this change the
home page did not say it, results waited for the slowest part, signing in used Clerk's stock forms, and nobody could see
how accurate the results are.

## Goals

- What is ready is shown at once. Rule results first, then each batch of AI results as it finishes.
- Every result reads from easy to technical: what it means, how to check it, then the code.
- Our own log in, sign up and account pages, reachable from every page.
- Accuracy is public, with sample sizes, dates and the weak spots.
- It costs nothing to run: free tiers and free licences only.

Not goals: changing what the rules find, a dark theme, a mascot.

## The look

- No raccoon anywhere but in the name. The mark is a "not equal" sign, which is what the product looks for.
- Light pages, very dark blue-green (first deep green, see `2026-12-25-liquid-background-design.md`) for the frame and for actions. **Coral means "these two disagree" and nothing else.**
- The guide is white paper and the software is a dark screen, so the two sides cannot be mixed up.
- One type family (Schibsted Grotesk), with IBM Plex Mono for code.
- Motion answers the user or shows that something arrived or is at work. Two exceptions: the border of the home page's
  example, and the liquid shapes behind the dark parts of the home, log in and sign up pages. Nothing appears only on scroll.

## Approaches

1. **Our own CSS for the pages, and single parts from UI libraries where they do a job (chosen).** The parts are in
   `src/vendor`, listed in [THIRD_PARTY_NOTICES.md](../../../THIRD_PARTY_NOTICES.md). Some are written with Tailwind, so
   its classes are made for those folders only. The chart loads on the accuracy page only.
2. Move everything to Tailwind and one component library. Two style systems during the move, and a look that others have too.
3. Only change colors. Cheap, but it leaves the empty home page and the technical wording.

## Rules that must hold

- An accusation by the AI is stored only after its defence. A retry never stores a statement twice or loses an answer.
- Access and "not found" are decided before a page starts streaming, so the status code is right.
- After logging in, visitors only ever go to an address on this site.
- Accuracy is one overall score (the owner's decision, replacing the earlier rule against it). It never stands alone: how many
  warnings are real and how many mistakes are found stand beside it. It claims nothing about what was not measured.
- An AI opinion never looks like proof. A statement nobody checked never looks like a match.
- The engine's own sentences do not change, because saved answers are matched by them.
- Account deletion keeps working from our own page, including Clerk's check that it is really the user.
