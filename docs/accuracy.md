# How accurate is DocuRaccoon?

Measured 2026-12-25. The site shows these numbers at `/accuracy`. They live in `src/accuracy/results.ts`.

| | |
|---|---|
| **Overall: answers that are right** | **90%** (about 6,914 of 7,660) |
| Warnings that are real mistakes | 21 of 36 (58%) |
| Planted mistakes that are found | 3,962 of 6,775 (58%) |

The overall score alone would flatter: most docs are right most of the time, so a tool that always said "match" would score
about as high. That is why the other two numbers always stand beside it.

These numbers are about the automatic rules. The AI is measured apart, below.

## How it was measured

30 repositories were drawn at random from GitHub: public, TypeScript or JavaScript, 300 to 60,000 stars, under 150 MB, 5 from
each of 6 groups by language and stars. Each group held the 300 or so most recently updated ones, so quiet projects are missing. No version of the rules had seen them. The list, the way of
judging and the rules were fixed before the repositories were opened, and the rules were not changed afterwards.

Claude, the AI assistant that helped to build this project, gave the verdicts. Every mismatch is listed with its verdict in
[accuracy-round-7.md](accuracy-round-7.md), so anyone can check them.

| Answer | Count | Right |
|---|---|---|
| Match | 6,871 | 149 of 150 checked, so about 6,825 |
| Mismatch | 105 | 89 |
| Can't tell | 684 | counted as not right |
| **All** | **7,660** | **about 6,914 (90%)** |

What to know about these numbers:

- A match is right when the file, command, setting, address or version the line names is in the code. The rest of the sentence is
  not judged. That is all a match on the site means too.
- The matches are a random sample. With 1 of 150 wrong, up to about 4% of all matches could be wrong. The overall score would
  then be 87%.
- Whole documents are skipped and are not in these numbers: change logs, plans, research and work logs, credits, instructions for
  AI tools, experiments and folders of one old version.
- 81 of the 89 real mismatches are in one repository, xichan96/dinotty. 78 of them are the same 13 broken links in six
  translations. So the warnings are also counted with each different mistake once per repository: 36 different ones, 21 of them
  real. That is the number on the site. We chose this way of counting after seeing the repeats, because it gives the lower
  number. Without dinotty, 8 of 23 reports were real.
- Two large repositories, agentconnect and oar, gave more than half of all answers.
- It counts statements the rules can read. It says nothing about sentences they never pick up.

What caused the 16 false alarms: files and commands of other projects (6), plans (5), files that exist where the document is
published (2), and three single cases.

## Are mistakes found?

Each match in the same docs was made false, one at a time.

| Statement | Planted | Found | Can't tell | Missed |
|---|---|---|---|---|
| File | 4,839 | 3,690 | 1,149 | 0 |
| Command | 349 | 218 | 131 | 0 |
| Version | 47 | 34 | 13 | 0 |
| Setting | 895 | 19 | 876 | 0 |
| Address (API) | 645 | 1 | 644 | 0 |
| **All** | **6,775** | **3,962** | **2,813** | **0** |

For settings and addresses the rules nearly always say "can't tell", because names can be put together while the program runs.

## How good is the AI?

`npm run evals:ai` asks the real model about 20 statements on two small projects that we wrote. 8 of them are false.

| | Found | Not found | False alarms |
|---|---|---|---|
| Before a fix | 3 of 8 | 5 | 0 |
| After it | 5 of 8 | 3 | 0 |

The fix: the model sometimes cited the path of an excerpt instead of its number, and those answers were thrown away. The
same statements were used to find that bug, and there are few of them, so this is a first impression, not a rate. It has not
been measured on real projects.

## All rounds

After each round the causes of the false alarms were fixed, so the next round used new repositories. Reports are counted one
by one here, repeated ones too.

| Round | New repositories | Reported | Real |
|---|---|---|---|
| 1 | 6 | 11 | 2 |
| 2 | 10 | 23 | 12 |
| 3 | 7 | 36 | 14 |
| 4 | 8 | 20 | 4 |
| [5](accuracy-round-5.md) | 8 | 96 | 45 |
| [6](accuracy-round-6.md) | 30 | 112 | 29 |
| [7 (latest)](accuracy-round-7.md) | 30 | 105 | 89 |

Round 6 was the first with repositories drawn at random. Only 29 of its 112 reports were real, so the rules were changed once
more and round 7 was run on another random draw. Its result was going to be published whatever it was.

### The repositories of rounds 1 to 4

Round 1 was measured on 2026-12-24: hagopj13/node-express-boilerplate, vercel/commerce, shadcn-ui/taxonomy,
sahat/hackathon-starter, umami-software/umami and louislam/uptime-kuma.

Round 2: node-express-realworld-example-app 30b68e1, next-saas-stripe-starter c6df229, express-typescript-boilerplate
1772701, Next-js-Boilerplate bdb82ed, react-starter-kit 7a37f43, dub d491d09, outline d2e7092, insomnia d19d4d2, documenso
1af8027, formbricks 3ac4d85. After the fixes the same repositories gave 13 reports, 11 of them real. One real mismatch, in
formbricks, was no longer found.

Round 3: create-t3-app 4709861, papermark ed19717, langfuse 55f7e10, bulletproof-react 9506629, linkwarden 550d0f4,
hoppscotch f690151, excalidraw c2afe49.

Round 4: vercel/ai-chatbot a8989b5, sadmann7/skateshop 4665c4c, typehero 7b6fbc8, wasp-lang/open-saas 1d0ecd8, dokploy
6ca6604, postiz-app 326cae9, rybbit 17844aa, actual ed218c9.

## Repeat it

```
npm run accuracy -- ../some-repo ../another-repo
```

It prints every mismatch for you to judge. The same planting runs on our own fixtures in CI, where no lie may be taken for
true.
