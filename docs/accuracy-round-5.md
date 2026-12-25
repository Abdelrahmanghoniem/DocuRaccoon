# Every report of round 5

Measured 2026-12-25. The current numbers are in [accuracy.md](accuracy.md). bolt.new had no reports. Claude, the AI assistant that
helped to build this project, compared each report with the code and gave the verdict. A line that appears more than once
had several reports.

| Repository | Commit | Statements | Reported | Real |
|---|---|---|---|---|
| calcom/cal.diy | ae027bb | 323 | 26 | 26 |
| CapSoftware/Cap | 689cb3b | 425 | 27 | 5 |
| jitsi/jitsi-meet | 73e5027 | 58 | 2 | 0 |
| lissy93/dashy | cfd93ad | 168 | 8 | 8 |
| openstatusHQ/openstatus | 705729f | 230 | 2 | 0 |
| stackblitz/bolt.new | eda10b1 | 13 | 0 | 0 |
| tldraw/tldraw | 4ef85f2 | 219 | 19 | 3 |
| triggerdotdev/trigger.dev | 33ff850 | 892 | 12 | 3 |

## Cap: 5 of 27 real

| Line | Verdict | Why |
|---|---|---|
| `apps/cli/skill/cap-demo/SKILL.md:38` | False alarm | the skill has its own requirement |
| `apps/desktop-gpui/README.md:255` | False alarm | the README says these paths belong to an old release |
| `apps/desktop-gpui/README.md:340` | False alarm | the README says these paths belong to an old release |
| `apps/desktop-gpui/README.md:644` | False alarm | the README says these paths belong to an old release |
| `apps/desktop-gpui/README.md:812` | False alarm | the README says these paths belong to an old release |
| `apps/desktop-gpui/README.md:1294` | False alarm | the README says these paths belong to an old release |
| `apps/web/content/docs/api/get-started.mdx:37` | False alarm | the reader's own project |
| `apps/web/content/docs/api/nextjs.mdx:15` | False alarm | the reader's own project |
| `capcodec/CAP_BASELINES.md:65` | False alarm | work log or notes that name files as they were then |
| `capcodec/CAP_BASELINES.md:1022` | False alarm | work log or notes that name files as they were then |
| `capcodec/CAP_BASELINES.md:1367` | False alarm | work log or notes that name files as they were then |
| `capcodec/CAP_BASELINES.md:1475` | False alarm | work log or notes that name files as they were then |
| `capcodec/CAP_BASELINES.md:1487` | False alarm | work log or notes that name files as they were then |
| `capcodec/CAP_BASELINES.md:1577` | False alarm | work log or notes that name files as they were then |
| `capcodec/CAP_BASELINES.md:1610` | False alarm | work log or notes that name files as they were then |
| `capcodec/CAP_BASELINES.md:1611` | False alarm | work log or notes that name files as they were then |
| `capcodec/CAP_BASELINES.md:1632` | False alarm | work log or notes that name files as they were then |
| `crates/editor/PLAYBACK-BENCHMARKS.md:191` | Real | the file is gone or moved |
| `crates/editor/PLAYBACK-FINDINGS.md:137` | Real | the file is gone or moved |
| `crates/editor/PLAYBACK-FINDINGS.md:139` | Real | the file is gone or moved |
| `crates/editor/PLAYBACK-FINDINGS.md:323` | False alarm | work log or notes that name files as they were then |
| `crates/editor/PLAYBACK-FINDINGS.md:596` | False alarm | work log or notes that name files as they were then |
| `crates/editor/PLAYBACK-FINDINGS.md:596` | False alarm | work log or notes that name files as they were then |
| `crates/editor/PLAYBACK-FINDINGS.md:597` | False alarm | work log or notes that name files as they were then |
| `crates/editor/PLAYBACK-FINDINGS.md:626` | False alarm | work log or notes that name files as they were then |
| `crates/export/EXPORT-FINDINGS.md:158` | Real | the file is gone or moved |
| `crates/export/EXPORT-FINDINGS.md:159` | Real | the file is gone or moved |

## cal.diy: 26 of 26 real

| Line | Verdict | Why |
|---|---|---|
| `AGENTS.md:130` | Real | the file is gone |
| `PERMISSIONS.md:11` | Real | the file is gone |
| `PERMISSIONS.md:12` | Real | the file is gone |
| `PERMISSIONS.md:13` | Real | the file is gone |
| `PERMISSIONS.md:14` | Real | the file is gone |
| `PERMISSIONS.md:15` | Real | the file is gone |
| `PERMISSIONS.md:21` | Real | the file is gone |
| `PERMISSIONS.md:22` | Real | the file is gone |
| `PERMISSIONS.md:37` | Real | the file is gone |
| `PERMISSIONS.md:38` | Real | the file is gone |
| `PERMISSIONS.md:39` | Real | the file is gone |
| `PERMISSIONS.md:54` | Real | the file is gone |
| `PERMISSIONS.md:57` | Real | the file is gone |
| `PERMISSIONS.md:175` | Real | the file is gone |
| `PERMISSIONS.md:175` | Real | the file is gone |
| `PERMISSIONS.md:176` | Real | the file is gone |
| `PERMISSIONS.md:177` | Real | the file is gone |
| `README.md:735` | Real | broken link |
| `agents/README.md:66` | Real | broken link |
| `agents/knowledge-base.md:91` | Real | the file is gone |
| `agents/rules/reference-file-locations.md:29` | Real | the file is gone |
| `apps/api/v2/src/platform/README.md:12` | Real | broken link |
| `packages/app-store/CONTRIBUTING.md:25` | Real | broken link |
| `packages/features/data-table/GUIDE.md:1121` | Real | the file is gone |
| `packages/features/data-table/GUIDE.md:1156` | Real | the file is gone |
| `packages/platform/atoms/STRIPE.md:120` | Real | the file is gone |

## dashy: 8 of 8 real

| Line | Verdict | Why |
|---|---|---|
| `docs/authentication/authelia-oidc.md:394` | Real | the file moved to services/utils; the link itself points to an old release |
| `docs/authentication/keycloak.md:385` | Real | the file moved to services/utils; the link itself points to an old release |
| `docs/authentication/pocketid.md:295` | Real | the file moved to services/utils; the link itself points to an old release |
| `docs/authentication/zitadel.md:372` | Real | the file moved to services/utils; the link itself points to an old release |
| `docs/configuring.md:21` | Real | broken link |
| `docs/quick-start.md:162` | Real | broken link |
| `docs/quick-start.md:165` | Real | broken link |
| `docs/theming.md:17` | Real | broken link |

## jitsi-meet: 0 of 2 real

| Line | Verdict | Why |
|---|---|---|
| `react-native-sdk/README.md:154` | False alarm | the reader's own project |
| `resources/prosody-plugins/CLAUDE.md:32` | False alarm | another repository |

## openstatus: 0 of 2 real

| Line | Verdict | Why |
|---|---|---|
| `apps/web/src/content/pages/docs/guides/how-deploy-status-page-cf-pages.mdx:84` | False alarm | another repository |
| `apps/web/src/content/pages/docs/guides/how-deploy-status-page-cf-pages.mdx:87` | False alarm | another repository |

## tldraw: 3 of 19 real

| Line | Verdict | Why |
|---|---|---|
| `README.md:84` | Real | package.json asks for a newer Node.js |
| `apps/dotcom/workspaces-feature.md:476` | Real | the file is gone |
| `apps/vscode/DOCS.md:329` | Real | package.json asks for a newer Node.js |
| `skills/dotcom-release-marketing/SKILL.md:124` | False alarm | an example |
| `skills/pr-walkthrough/SKILL.md:130` | False alarm | made when the skill runs |
| `skills/shared/blog-guide.md:139` | False alarm | an example |
| `skills/skill-creator/SKILL.md:78` | False alarm | an example |
| `skills/skill-creator/SKILL.md:87` | False alarm | an example |
| `skills/skill-creator/SKILL.md:87` | False alarm | an example |
| `skills/skill-creator/SKILL.md:87` | False alarm | an example |
| `skills/skill-creator/SKILL.md:87` | False alarm | an example |
| `skills/skill-creator/SKILL.md:98` | False alarm | an example |
| `skills/skill-creator/SKILL.md:98` | False alarm | an example |
| `skills/skill-creator/SKILL.md:98` | False alarm | an example |
| `skills/skill-creator/SKILL.md:242` | False alarm | an example |
| `skills/skill-creator/SKILL.md:252` | False alarm | an example |
| `skills/tldraw-migrate/README.md:52` | False alarm | the scripts have their own requirement |
| `skills/tldraw-migrate/SKILL.md:28` | False alarm | made when the skill runs |
| `skills/tldraw-migrate/SKILL.md:30` | False alarm | made when the skill runs |

## trigger.dev: 3 of 12 real

| Line | Verdict | Why |
|---|---|---|
| `CHANGESETS.md:57` | Real | no such command |
| `CONTRIBUTING.md:153` | False alarm | another repository |
| `apps/webapp/README.md:8` | Real | no such command |
| `docs/github-integration.mdx:39` | False alarm | the reader's own project |
| `docs/guides/example-projects/api-change-notifier.mdx:66` | False alarm | another repository |
| `docs/guides/example-projects/discord-support-desk.mdx:49` | False alarm | another repository |
| `docs/guides/example-projects/discord-support-desk.mdx:88` | False alarm | another repository |
| `docs/guides/example-projects/shopify-supplier-negotiator.mdx:68` | False alarm | another repository |
| `docs/guides/example-projects/turborepo-monorepo-prisma.mdx:103` | False alarm | another repository |
| `docs/manual-setup.mdx:471` | False alarm | the reader's own project |
| `docs/manual-setup.mdx:485` | False alarm | the reader's own project |
| `internal-packages/run-engine/AGENTS.md:28` | Real | the file moved to src/engine |
