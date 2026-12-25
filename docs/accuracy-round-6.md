# Every report of round 6

Measured 2026-12-25. Claude, the AI assistant that helped to build this project, compared each report with the code and gave the verdict. The causes of these false alarms were fixed
afterwards, so this round says how good the rules were before that. The current numbers are in [accuracy.md](accuracy.md).

| Repository | Commit | Statements | Match | Can't tell | Mismatch | Real |
|---|---|---|---|---|---|---|
| 11ty/buildawesome | bf16251 | 144 | 143 | 1 | 0 | 0 |
| aandrew-me/ytDownloader | 4932526 | 16 | 15 | 1 | 0 | 0 |
| AdityaKodez/winkfold | 58990ae | 35 | 33 | 2 | 0 | 0 |
| ahmmikun/XLICON-V2-MD | f49fa72 | 3 | 3 | 0 | 0 | 0 |
| chen9965/shift | 0bcef7b | 123 | 96 | 3 | 24 | 0 |
| clipy-recorder/clipy-mcp | f647912 | 6 | 6 | 0 | 0 | 0 |
| compiler-explorer/compiler-explorer | 0731969 | 163 | 139 | 22 | 2 | 1 |
| diced/zipline | 3b9b905 | 14 | 14 | 0 | 0 | 0 |
| dingminhua/dsh-connect-workbuddy | c7b6810 | 614 | 501 | 101 | 12 | 1 |
| dlsandy/Transub | 46ac1c4 | 35 | 28 | 6 | 1 | 1 |
| fosrl/pangolin | 54a1d49 | 164 | 152 | 10 | 2 | 2 |
| getsentry/toolkit | 2127dec | 652 | 609 | 32 | 11 | 10 |
| gitbobobo/StreamMusic | 62ab605 | 22 | 18 | 4 | 0 | 0 |
| ineo6/hosts | ee91ab8 | 0 | 0 | 0 | 0 | 0 |
| inikulin/parse5 | 93ebde5 | 0 | 0 | 0 | 0 | 0 |
| j-a-n/lovelace-wallpanel | d1fb49b | 19 | 19 | 0 | 0 | 0 |
| jianshuo/ccglass | 0c4dbcc | 23 | 22 | 1 | 0 | 0 |
| l0o0/tara | 93ece33 | 5 | 1 | 0 | 4 | 4 |
| M87shaonv/workdaddy-M87 | 03ac172 | 14 | 13 | 1 | 0 | 0 |
| mjmlio/mjml | b1483fa | 4 | 1 | 3 | 0 | 0 |
| nasa/openmct | 1deac46 | 100 | 86 | 3 | 11 | 10 |
| night/betterttv | 1a8abcc | 3 | 3 | 0 | 0 | 0 |
| OhMyGuus/I-Still-Dont-Care-About-Cookies | d472818 | 3 | 3 | 0 | 0 | 0 |
| openclaw/acpx | 8abf89b | 293 | 282 | 10 | 1 | 0 |
| p697/clawket | 5d76cca | 1,041 | 896 | 102 | 43 | 0 |
| parallax/jsPDF | 20d3299 | 8 | 8 | 0 | 0 | 0 |
| qq01-hub/openmusic | b09387a | 120 | 110 | 10 | 0 | 0 |
| refined-github/refined-github | 317a7a6 | 1 | 1 | 0 | 0 | 0 |
| youzan/vant | 6deb2e9 | 11 | 9 | 1 | 1 | 0 |
| zwc456baby/iptv_alive | 54d3da2 | 0 | 0 | 0 | 0 | 0 |
| **All** | | **3,636** | **3,211** | **313** | **112** | **29** |

## chen9965/shift: 0 of 24 real

| Line | Names | Verdict | Why |
|---|---|---|---|
| `experiments/parallel-eval/README.md:21` | `src/semver.mjs` | False alarm | names a file or command of another project |
| `experiments/parallel-eval/README.md:22` | `src/csv.mjs` | False alarm | names a file or command of another project |
| `experiments/parallel-eval/README.md:23` | `src/env.mjs` | False alarm | names a file or command of another project |
| `experiments/parallel-eval/README.md:24` | `src/token.mjs` | False alarm | names a file or command of another project |
| `experiments/parallel-eval/README.md:24` | `src/cache.mjs` | False alarm | names a file or command of another project |
| `experiments/parallel-eval/README.md:25` | `src/backoff.mjs` | False alarm | names a file or command of another project |
| `experiments/parallel-eval/README.md:25` | `src/headers.mjs` | False alarm | names a file or command of another project |
| `experiments/parallel-eval/README.md:26` | `src/redact.mjs` | False alarm | names a file or command of another project |
| `experiments/parallel-eval/README.md:26` | `src/ring.mjs` | False alarm | names a file or command of another project |
| `experiments/parallel-eval/README.md:28` | `src/cursor.mjs` | False alarm | names a file or command of another project |
| `experiments/parallel-eval/README.md:28` | `src/dedup.mjs` | False alarm | names a file or command of another project |
| `experiments/parallel-eval/README.md:28` | `src/stream.mjs` | False alarm | names a file or command of another project |
| `experiments/parallel-eval/README.md:29` | `src/normalize.mjs` | False alarm | names a file or command of another project |
| `experiments/parallel-eval/README.md:29` | `src/rules.mjs` | False alarm | names a file or command of another project |
| `experiments/parallel-eval/README.md:29` | `src/guard.mjs` | False alarm | names a file or command of another project |
| `experiments/parallel-eval/README.md:30` | `src/aggregate.mjs` | False alarm | names a file or command of another project |
| `experiments/parallel-eval/README.md:30` | `src/format.mjs` | False alarm | names a file or command of another project |
| `experiments/parallel-eval/README.md:31` | `src/dag.mjs` | False alarm | names a file or command of another project |
| `experiments/parallel-eval/README.md:31` | `src/queue.mjs` | False alarm | names a file or command of another project |
| `experiments/parallel-eval/README.md:31` | `src/scheduler.mjs` | False alarm | names a file or command of another project |
| `experiments/parallel-eval/README.md:32` | `src/diff-parser.mjs` | False alarm | names a file or command of another project |
| `experiments/parallel-eval/README.md:32` | `src/overlap.mjs` | False alarm | names a file or command of another project |
| `experiments/parallel-eval/README.md:32` | `src/planner.mjs` | False alarm | names a file or command of another project |
| `experiments/swebench-pro/README.md:33` | `tests/test.sh` | False alarm | names a file or command of another project |

## compiler-explorer/compiler-explorer: 1 of 2 real

| Line | Names | Verdict | Why |
|---|---|---|---|
| `AGENTS.md:82` | `docs/profile_execution.md` | False alarm | names a file or command of another project |
| `cypress/README.md:29` | `cypress:open` | Real | no package has this command |

## dingminhua/dsh-connect-workbuddy: 1 of 12 real

| Line | Names | Verdict | Why |
|---|---|---|---|
| `README.en.md:810` | `src/codebuddy_proxy/dsml_parser.py` | False alarm | names a file or command of another project |
| `RELEASING.md:302` | `22.14.0` | False alarm | the version is needed for one npm command only |
| `THIRD_PARTY_NOTICES.md:28` | `src/codebuddy_proxy/dsml_parser.py` | False alarm | names a file or command of another project |
| `docs/DESIGN.md:167` | `docs/DEVICE-IDENTITY-AUDIT.md` | Real | the file is gone or moved |
| `docs/DSML-RECOVERY-PLAN.md:5` | `src/codebuddy_proxy/dsml_parser.py` | False alarm | names a file or command of another project |
| `docs/E-PHASE-EVIDENCE.md:196` | `docs/E-PHASE-FROZEN-PLAN.md` | False alarm | the text says that the file is not included |
| `docs/E-PHASE-EVIDENCE.md:197` | `docs/PROBE-OFFLINE-TESTS.md` | False alarm | the text says that the file is not included |
| `docs/PLUGIN-DETAIL-GUIDE.md:34` | `docs/DETAIL.zh.md` | False alarm | a suggested name for a new file |
| `docs/PLUGIN-DETAIL-GUIDE.md:34` | `docs/DETAIL.md` | False alarm | a suggested name for a new file |
| `docs/README/18-致谢.md:15` | `src/codebuddy_proxy/dsml_parser.py` | False alarm | names a file or command of another project |
| `docs/UPSTREAM-0.7.0-REVIEW.md:78` | `src/update.ts` | False alarm | names a file or command of another project |
| `docs/WB400-FIX-PLUGIN-RESEARCH.md:52` | `src/patch.mjs` | False alarm | names a file or command of another project |

## dlsandy/Transub: 1 of 1 real

| Line | Names | Verdict | Why |
|---|---|---|---|
| `tools/asr-bad-pool/README.md:14` | `asr:bad-pool-summary` | Real | no package has this command |

## fosrl/pangolin: 2 of 2 real

| Line | Names | Verdict | Why |
|---|---|---|---|
| `server/db/README.md:36` | `server/db/pg/schema.ts` | Real | the file is gone or moved |
| `server/db/README.md:36` | `server/db/sqlite/schema.ts` | Real | the file is gone or moved |

## getsentry/toolkit: 10 of 11 real

| Line | Names | Verdict | Why |
|---|---|---|---|
| `docs/contributing/api-patterns.md:401` | `packages/mcp-core/src/api-utils.ts` | Real | the file is gone or moved |
| `docs/mcp/harnesses.md:177` | `packages/coding-agent/docs/mcp.md` | False alarm | names a file or command of another project |
| `docs/operations/monitoring.md:398` | `packages/mcp-core/src/logging.ts` | Real | the file is gone or moved |
| `docs/operations/monitoring.md:400` | `packages/mcp-core/src/tracing.ts` | Real | the file is gone or moved |
| `docs/operations/security.md:207` | `packages/mcp-cloudflare/src/server/oauth/authorize.ts` | Real | the file is gone or moved |
| `docs/operations/security.md:207` | `packages/mcp-cloudflare/src/server/oauth/callback.ts` | Real | the file is gone or moved |
| `docs/operations/security.md:480` | `packages/mcp-cloudflare/src/server/utils/cookies.ts` | Real | the file is gone or moved |
| `docs/operations/security.md:481` | `packages/mcp-cloudflare/src/server/bindings.ts` | Real | the file is gone or moved |
| `docs/testing/remote.md:820` | `packages/mcp-cloudflare/README.md` | Real | the file is gone or moved |
| `packages/cli/AGENTS.md:1669` | `.lore.md` | Real | the file is gone or moved |
| `packages/mcp-test-client/README.md:17` | `22.13` | Real | the repository requires 22.15 |

## l0o0/tara: 4 of 4 real

| Line | Names | Verdict | Why |
|---|---|---|---|
| `README.md:29` | `./doc/1.png` | Real | the link leads nowhere |
| `README.md:37` | `./doc/2.png` | Real | the link leads nowhere |
| `README_zh-CN.md:28` | `./doc/1.png` | Real | the link leads nowhere |
| `README_zh-CN.md:36` | `./doc/2.png` | Real | the link leads nowhere |

## nasa/openmct: 10 of 11 real

| Line | Names | Verdict | Why |
|---|---|---|---|
| `README.md:124` | `test:e2e:visual` | Real | no package has this command |
| `README.md:130` | `test:perf` | Real | no package has this command |
| `TESTING.md:69` | `cov:e2e:ci:publish` | Real | no package has this command |
| `TESTING.md:70` | `cov:e2e:full:publish` | Real | no package has this command |
| `docs/src/process/testing/plan.md:103` | `procedures.md` | Real | the file is gone or moved |
| `e2e/README.md:77` | `test:e2e:visual` | Real | no package has this command |
| `e2e/README.md:635` | `.github/workflows/ci.yml` | Real | the file is gone or moved |
| `e2e/README.md:636` | `.github/workflows/e2e-couchdb.yml` | Real | the file is gone or moved |
| `e2e/README.md:637` | `.github/workflows/e2e-pr.yml` | Real | the file is gone or moved |
| `e2e/README.md:643` | `.github/workflows/yamcs-quickstart-e2e.yml` | False alarm | names a file or command of another project |
| `src/plugins/staticRootPlugin/README.md:8` | `../../../platform/import-export/README.md` | Real | the file is gone or moved |

## openclaw/acpx: 0 of 1 real

| Line | Names | Verdict | Why |
|---|---|---|---|
| `docs/permissions.md:176` | `alias/../file.txt` | False alarm | an example path |

## p697/clawket: 0 of 43 real

| Line | Names | Verdict | Why |
|---|---|---|---|
| `README.md:49` | `20.3` | False alarm | the package the text is about declares this version |
| `README.zh-CN.md:49` | `20.3` | False alarm | the package the text is about declares this version |
| `apps/bridge-cli/docs/rules/backends.md:9` | `../../docs/3.0/21-windows-local-model-recovery.md` | False alarm | the file exists, the path starts at the package folder |
| `apps/bridge-cli/docs/rules/backends.md:47` | `../../docs/3.1/claude-code.md` | False alarm | the file exists, the path starts at the package folder |
| `apps/bridge-cli/docs/rules/distribution.md:11` | `../../docs/3.0/20-connection-diagnostics.md` | False alarm | the file exists, the path starts at the package folder |
| `apps/desktop/docs/rules/access.md:12` | `../../docs/4.0/web-service.md` | False alarm | the file exists, the path starts at the package folder |
| `apps/mobile/assets/brands/SOURCES.md:6` | `apps/desktop/public/apple-touch-icon.png` | False alarm | names a file or command of another project |
| `apps/mobile/docs/rules/backends.md:81` | `../../docs/3.0/20-connection-diagnostics.md` | False alarm | the file exists, the path starts at the package folder |
| `apps/mobile/docs/rules/backends.md:85` | `../../docs/3.1/deepseek-harness.md` | False alarm | the file exists, the path starts at the package folder |
| `apps/mobile/docs/rules/chat-runtime.md:7` | `../../docs/3.1/openclaw-thinking-default.md` | False alarm | the file exists, the path starts at the package folder |
| `apps/mobile/docs/rules/chat-runtime.md:99` | `../../docs/3.1/codex.md` | False alarm | the file exists, the path starts at the package folder |
| `apps/mobile/docs/rules/chats-and-search.md:21` | `../../docs/3.1/session-previews.md` | False alarm | the file exists, the path starts at the package folder |
| `apps/mobile/docs/rules/connections.md:71` | `../../docs/3.0/20-connection-diagnostics.md` | False alarm | the file exists, the path starts at the package folder |
| `apps/mobile/docs/rules/navigation.md:10` | `../../docs/3.0/23-ipad.md` | False alarm | the file exists, the path starts at the package folder |
| `apps/mobile/docs/rules/navigation.md:10` | `../../docs/3.0/26-iphone-duo.md` | False alarm | the file exists, the path starts at the package folder |
| `apps/mobile/docs/rules/navigation.md:26` | `../../docs/3.0/07-analytics.md` | False alarm | the file exists, the path starts at the package folder |
| `apps/mobile/docs/rules/navigation.md:27` | `../../docs/3.1/qr-scan-frame-2026-10-01.md` | False alarm | the file exists, the path starts at the package folder |
| `apps/mobile/docs/rules/visual-system.md:23` | `../../docs/3.0/04-app-screens.md` | False alarm | the file exists, the path starts at the package folder |
| `docs/3.0/01-architecture.md:7` | `apps/mobile/src/services/gateway.ts` | False alarm | a plan or a record of the past |
| `docs/3.0/01-architecture.md:8` | `apps/mobile/src/screens/ChatScreen/hooks/useChatController.ts` | False alarm | a plan or a record of the past |
| `docs/3.0/01-architecture.md:9` | `packages/bridge-runtime/src/hermes.ts` | False alarm | a plan or a record of the past |
| `docs/3.0/02-protocol-and-services.md:85` | `apps/hermes-relay-worker/src/relay/auth.ts` | False alarm | a plan or a record of the past |
| `docs/3.0/08-milestones.md:34` | `apps/mobile/src/services/gateway-backends.ts` | False alarm | a plan or a record of the past |
| `docs/3.0/08-milestones.md:79` | `packages/bridge-runtime/src/hermes.ts` | False alarm | a plan or a record of the past |
| `docs/3.0/10-migration-map.md:63` | `packages/bridge-runtime/src/hermes.ts` | False alarm | a plan or a record of the past |
| `docs/3.0/10-migration-map.md:64` | `packages/bridge-runtime/src/runtime.ts` | False alarm | a plan or a record of the past |
| `docs/3.0/10-migration-map.md:65` | `packages/relay-shared/src/hermes-protocol.ts` | False alarm | a plan or a record of the past |
| `docs/3.0/10-migration-map.md:73` | `apps/mobile/docs/live.md` | False alarm | a plan or a record of the past |
| `docs/3.0/10-migration-map.md:75` | `apps/mobile/tasks/gateway-settings.md` | False alarm | a plan or a record of the past |
| `docs/3.0/10-migration-map.md:78` | `docs/relay/HERMES-RELAY-DESIGN.md` | False alarm | a plan or a record of the past |
| `docs/3.0/12-design-language-review.md:41` | `apps/desktop/public/apple-touch-icon.png` | False alarm | names a file or command of another project |
| `docs/4.0/unified-architecture.md:19` | `packages/ui/src/source/link.ts` | False alarm | a plan or a record of the past |
| `docs/4.0/unified-architecture.md:19` | `packages/ui/src/source/shell.ts` | False alarm | a plan or a record of the past |
| `docs/4.0/unified-architecture.md:24` | `packages/inbox/src/markdown/syntax.ts` | False alarm | a plan or a record of the past |
| `docs/4.0/unified-architecture.md:613` | `packages/engine/package.json` | False alarm | a plan or a record of the past |
| `docs/self-hosting.md:146` | `apps/mobile/ios/.xcode.env` | False alarm | the file is created by the build |
| `packages/agent-protocol/docs/rules/negotiated-capabilities.md:48` | `../../docs/3.1/codex-profile.md` | False alarm | the file exists, the path starts at the package folder |
| `packages/apple/docs/rules/sessions-and-history.md:12` | `../../docs/native-ios/RUNTIME.md` | False alarm | the file exists, the path starts at the package folder |
| `packages/bridge-runtime/docs/rules/codex.md:9` | `../../docs/3.1/codex.md` | False alarm | the file exists, the path starts at the package folder |
| `packages/bridge-runtime/docs/rules/codex.md:51` | `../../docs/3.1/codex-desktop-continuation-20261005.md` | False alarm | the file exists, the path starts at the package folder |
| `packages/bridge-runtime/docs/rules/openclaw.md:23` | `../../docs/3.1/openclaw-attachments.md` | False alarm | the file exists, the path starts at the package folder |
| `packages/bridge-runtime/docs/rules/service.md:27` | `../../docs/3.1/connection-domains.md` | False alarm | the file exists, the path starts at the package folder |
| `packages/bridge-runtime/docs/rules/sessions.md:19` | `../../docs/3.1/session-previews.md` | False alarm | the file exists, the path starts at the package folder |

## youzan/vant: 0 of 1 real

| Line | Names | Verdict | Why |
|---|---|---|---|
| `packages/vant/src/button/README.md:137` | `(/` | False alarm | the address of a page on the website |
