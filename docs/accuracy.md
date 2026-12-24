# How accurate is DocuRaccoon?

Measured 2026-12-24. This is about the rules only. The AI judge has never been measured on the real service: that needs a
Groq key and `npm run evals:ai`.

## Are the reported contradictions real?

The rules ran on six public repositories they had never seen. Every reported contradiction was checked by hand.

| Repository | Commit | Claims | Reported | Real |
|---|---|---|---|---|
| hagopj13/node-express-boilerplate | 179ae84 | 19 | 0 | 0 |
| vercel/commerce | f7521d5 | 1 | 0 | 0 |
| shadcn-ui/taxonomy | 298a885 | 1 | 1 | 0 |
| sahat/hackathon-starter | 23512af | 120 | 1 | 0 |
| umami-software/umami | 71b7be5 | 10 | 0 | 0 |
| louislam/uptime-kuma | 90ad84f | 72 | 9 | 2 |

**2 of 11 were real.** Both are the same mistake in two files: the docs ask for Node.js 20.4, `package.json` for 26.2.

The nine false alarms had four causes, now fixed and each covered by a unit test:

- names that stand for any file, such as `PROVIDER_NAME.js`
- links in a pull request template
- a prerelease (`13.3.2-canary.13`) not counted as its release (13)
- a variable that the docs themselves call unused

After the fixes the same repositories give 2 reports, both real. **That is not an accuracy of 100%**: the rules have now
seen these repositories, and two findings are too few for a rate. An honest number needs new ones.

## Are contradictions missed?

`npm run accuracy` makes each true statement in the docs false, one at a time, and looks at the answer. In the six
repositories, after the fixes:

| Claim | Planted | Caught | Left open as inconclusive | Taken for true |
|---|---|---|---|---|
| Script | 30 | 30 | 0 | 0 |
| File path | 85 | 84 | 1 | 0 |
| Environment variable | 72 | 49 | 23 | 0 |
| Version | 4 | 4 | 0 | 0 |
| API route | 6 | 0 | 6 | 0 |

Of 197, 167 were caught (85%), 30 left open and none taken for true. Rules answer "inconclusive" when they cannot be sure,
for example when routes are mounted in a way they do not follow. So for API routes in Express apps, do not expect much.

One weak spot is known: docs may leave out a shared prefix, so an address counts as found when its end matches a real
route. `/admin/reset/zq` would be accepted if `/reset/:token` exists.

This measures simple mistakes in statements the rules can read. It says nothing about statements they never pick up.

## Are the "consistent" results right?

30 of them, picked at random, were checked against the code. All 30 were right.

## Repeat it

```
npm run accuracy -- ../some-repo ../another-repo
```

It prints every contradiction for you to judge. The same planting runs on our own fixtures in CI, where no lie may be
taken for true.
