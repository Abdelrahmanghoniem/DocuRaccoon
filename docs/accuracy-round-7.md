# Every report of round 7

Measured 2026-12-25 with the current rules. Claude, the AI assistant that helped to build this project, compared each report with the code and gave the verdict.
A report counts as real when someone who follows the line today would fail. In doubt it counts as a false alarm. That rule was
written down before the projects were opened. How the numbers are used is in [accuracy.md](accuracy.md).

| Repository | Commit | Statements | Match | Can't tell | Mismatch | Real |
|---|---|---|---|---|---|---|
| agentconnect-md/agentconnect | 961e10a | 2,729 | 2,505 | 218 | 6 | 1 |
| apify/apify-mcp-server | a59172f | 79 | 76 | 1 | 2 | 1 |
| Automattic/node-canvas | 6a78c3b | 5 | 5 | 0 | 0 | 0 |
| badrisnarayanan/antigravity-claude-proxy | 07b2ac3 | 93 | 93 | 0 | 0 | 0 |
| botiverse/oar | c0c9e0a | 1,481 | 1,330 | 147 | 4 | 0 |
| brunnojob/cifuse | 8590075 | 39 | 39 | 0 | 0 | 0 |
| cfu288/mere-medical | 2158153 | 76 | 54 | 22 | 0 | 0 |
| jeppevinkel/jellyfin-tizen-builds | 68ca033 | 1 | 1 | 0 | 0 | 0 |
| JoeanAmier/XHS-Downloader | 798efad | 13 | 12 | 1 | 0 | 0 |
| kitze/react-electron-example | ae23c14 | 1 | 1 | 0 | 0 | 0 |
| LarryE135/dsh-flash-presets | a944077 | 196 | 192 | 3 | 1 | 0 |
| lusipad/unofficial-codex-app-offline | c2ca823 | 77 | 66 | 11 | 0 | 0 |
| mruniquehacker/Knightbot-MD | 7052b60 | 0 | 0 | 0 | 0 | 0 |
| MyOwnDataCenter/Server | 60e18d0 | 50 | 49 | 1 | 0 | 0 |
| pcottle/learnGitBranching | 5ed95f3 | 23 | 22 | 1 | 0 | 0 |
| piroor/treestyletab | 9515c63 | 44 | 22 | 18 | 4 | 4 |
| punkpeye/fastmcp | f819550 | 39 | 37 | 1 | 1 | 0 |
| qishibo/AnotherRedisDesktopManager | 2a6e393 | 18 | 17 | 1 | 0 | 0 |
| RayLabsHQ/gitea-mirror | dfd4cdb | 638 | 617 | 21 | 0 | 0 |
| Sherlockouo/music | 827ce58 | 23 | 22 | 0 | 1 | 1 |
| Starcounter-Jack/JSON-Patch | f32509b | 14 | 14 | 0 | 0 | 0 |
| suenot/profitmaker | ac0061f | 487 | 449 | 36 | 2 | 1 |
| tommy0103/obelisk | a47619f | 120 | 114 | 4 | 2 | 0 |
| vbenjs/vue-vben-admin | 38ae3f7 | 110 | 105 | 5 | 0 | 0 |
| vercel-labs/json-render | 6907fa9 | 44 | 41 | 3 | 0 | 0 |
| vercel-labs/ui | 5f74f36 | 85 | 85 | 0 | 0 | 0 |
| vercel-labs/zerolang | 9ae952c | 168 | 167 | 1 | 0 | 0 |
| xichan96/dinotty | a5d03b6 | 866 | 617 | 167 | 82 | 81 |
| xuliang2024/lowb | 516c09e | 63 | 46 | 17 | 0 | 0 |
| zhaoolee/garss | 916d6d0 | 78 | 73 | 5 | 0 | 0 |
| **All** | | **7,660** | **6,871** | **684** | **105** | **89** |

## agentconnect-md/agentconnect: 1 of 6 real

| Line | Names | Verdict | Why |
|---|---|---|---|
| `docs/designs/auto-session-mode.md:796` | `link` | False alarm | an example of a message |
| `docs/designs/send-message-routing-rework.md:707` | `packages/daemon/src/state-store.ts` | Real | the file is gone or moved |
| `docs/designs/skill-over-mcp.md:266` | `sync:skill-mirror` | False alarm | a plan or a record of the past |
| `docs/designs/webchat-voice-input.md:719` | `packages/web/src/lib/webchat-voice.ts` | False alarm | a plan or a record of the past |
| `docs/designs/webchat-voice-input.md:720` | `packages/web/src/lib/use-voice-input.ts` | False alarm | a plan or a record of the past |
| `docs/designs/webchat-voice-input.md:724` | `packages/web/src/components/console/VoiceInputButton.tsx` | False alarm | a plan or a record of the past |

## apify/apify-mcp-server: 1 of 2 real

| Line | Names | Verdict | Why |
|---|---|---|---|
| `CONTRIBUTING.md:334` | `src/utils/apify_client.ts` | Real | the file is gone or moved |
| `DEVELOPMENT.md:87` | `16` | False alarm | the version is about another tool |

## botiverse/oar: 0 of 4 real

| Line | Names | Verdict | Why |
|---|---|---|---|
| `docs/runtimes/kimi.md:1050` | `apps/kimi-code/src/cli/login-flow.ts` | False alarm | names a file or command of another project |
| `docs/runtimes/kimi.md:1051` | `packages/acp-server/src/server.ts` | False alarm | names a file or command of another project |
| `docs/runtimes/minimax-code.md:267` | `packages/tui/src/cli/program.ts` | False alarm | names a file or command of another project |
| `docs/runtimes/qwen.md:13` | `packages/cli/src/nonInteractive/session.ts` | False alarm | names a file or command of another project |

## LarryE135/dsh-flash-presets: 0 of 1 real

| Line | Names | Verdict | Why |
|---|---|---|---|
| `marketplace/README.md:24` | `validate` | False alarm | names a file or command of another project |

## piroor/treestyletab: 4 of 4 real

| Line | Names | Verdict | Why |
|---|---|---|---|
| `history.en.md:148` | `github.com/piroor/treestyletab/pull/3946` | Real | the link leads nowhere |
| `history.en.md:219` | `github.com/piroor/treestyletab/pull/3879` | Real | the link leads nowhere |
| `history.ja.md:148` | `github.com/piroor/treestyletab/pull/3946` | Real | the link leads nowhere |
| `history.ja.md:219` | `github.com/piroor/treestyletab/pull/3879` | Real | the link leads nowhere |

## punkpeye/fastmcp: 0 of 1 real

| Line | Names | Verdict | Why |
|---|---|---|---|
| `docs/oauth-proxy-guide.md:1354` | `dev` | False alarm | probably the reader's own server |

## Sherlockouo/music: 1 of 1 real

| Line | Names | Verdict | Why |
|---|---|---|---|
| `CLAUDE.md:18` | `16.0.0` | Real | the project requires 22.12 |

## suenot/profitmaker: 1 of 2 real

| Line | Names | Verdict | Why |
|---|---|---|---|
| `docs/port-solid/parity.md:89` | `e2e/web-differences.json` | Real | the file is gone or moved |
| `docs/port-solid/stack.md:81` | `e2e/run.py` | False alarm | a file on another branch |

## tommy0103/obelisk: 0 of 2 real

| Line | Names | Verdict | Why |
|---|---|---|---|
| `packaging/dsh-plugin-README.md:56` | `LICENSE` | False alarm | the document is published in another place, with this file beside it |
| `packaging/skill-README.md:42` | `LICENSE` | False alarm | the document is published in another place, with this file beside it |

## xichan96/dinotty: 81 of 82 real

| Line | Names | Verdict | Why |
|---|---|---|---|
| `docs/README.de.md:143` | `getting-started/comparison.en.md` | Real | the link leads nowhere |
| `docs/README.de.md:254` | `getting-started/deployment.en.md` | Real | the link leads nowhere |
| `docs/README.de.md:255` | `getting-started/releasing.en.md` | Real | the link leads nowhere |
| `docs/README.de.md:256` | `features/file-editor.en.md` | Real | the link leads nowhere |
| `docs/README.de.md:257` | `features/notifications.en.md` | Real | the link leads nowhere |
| `docs/README.de.md:258` | `plugins/plugins.en.md` | Real | the link leads nowhere |
| `docs/README.de.md:259` | `plugins/plugin-development.md` | Real | the link leads nowhere |
| `docs/README.de.md:260` | `api/clipboard-api.md` | Real | the link leads nowhere |
| `docs/README.de.md:261` | `api/mcp-server.md` | Real | the link leads nowhere |
| `docs/README.de.md:262` | `internals/token-system.md` | Real | the link leads nowhere |
| `docs/README.de.md:263` | `internals/event-bus.md` | Real | the link leads nowhere |
| `docs/README.de.md:264` | `internals/audit-webhook.md` | Real | the link leads nowhere |
| `docs/README.de.md:265` | `getting-started/contributing.en.md` | Real | the link leads nowhere |
| `docs/README.es.md:143` | `getting-started/comparison.en.md` | Real | the link leads nowhere |
| `docs/README.es.md:254` | `getting-started/deployment.en.md` | Real | the link leads nowhere |
| `docs/README.es.md:255` | `getting-started/releasing.en.md` | Real | the link leads nowhere |
| `docs/README.es.md:256` | `features/file-editor.en.md` | Real | the link leads nowhere |
| `docs/README.es.md:257` | `features/notifications.en.md` | Real | the link leads nowhere |
| `docs/README.es.md:258` | `plugins/plugins.en.md` | Real | the link leads nowhere |
| `docs/README.es.md:259` | `plugins/plugin-development.md` | Real | the link leads nowhere |
| `docs/README.es.md:260` | `api/clipboard-api.md` | Real | the link leads nowhere |
| `docs/README.es.md:261` | `api/mcp-server.md` | Real | the link leads nowhere |
| `docs/README.es.md:262` | `internals/token-system.md` | Real | the link leads nowhere |
| `docs/README.es.md:263` | `internals/event-bus.md` | Real | the link leads nowhere |
| `docs/README.es.md:264` | `internals/audit-webhook.md` | Real | the link leads nowhere |
| `docs/README.es.md:265` | `getting-started/contributing.en.md` | Real | the link leads nowhere |
| `docs/README.fr.md:143` | `getting-started/comparison.en.md` | Real | the link leads nowhere |
| `docs/README.fr.md:254` | `getting-started/deployment.en.md` | Real | the link leads nowhere |
| `docs/README.fr.md:255` | `getting-started/releasing.en.md` | Real | the link leads nowhere |
| `docs/README.fr.md:256` | `features/file-editor.en.md` | Real | the link leads nowhere |
| `docs/README.fr.md:257` | `features/notifications.en.md` | Real | the link leads nowhere |
| `docs/README.fr.md:258` | `plugins/plugins.en.md` | Real | the link leads nowhere |
| `docs/README.fr.md:259` | `plugins/plugin-development.md` | Real | the link leads nowhere |
| `docs/README.fr.md:260` | `api/clipboard-api.md` | Real | the link leads nowhere |
| `docs/README.fr.md:261` | `api/mcp-server.md` | Real | the link leads nowhere |
| `docs/README.fr.md:262` | `internals/token-system.md` | Real | the link leads nowhere |
| `docs/README.fr.md:263` | `internals/event-bus.md` | Real | the link leads nowhere |
| `docs/README.fr.md:264` | `internals/audit-webhook.md` | Real | the link leads nowhere |
| `docs/README.fr.md:265` | `getting-started/contributing.en.md` | Real | the link leads nowhere |
| `docs/README.ko.md:143` | `getting-started/comparison.en.md` | Real | the link leads nowhere |
| `docs/README.ko.md:254` | `getting-started/deployment.en.md` | Real | the link leads nowhere |
| `docs/README.ko.md:255` | `getting-started/releasing.en.md` | Real | the link leads nowhere |
| `docs/README.ko.md:256` | `features/file-editor.en.md` | Real | the link leads nowhere |
| `docs/README.ko.md:257` | `features/notifications.en.md` | Real | the link leads nowhere |
| `docs/README.ko.md:258` | `plugins/plugins.en.md` | Real | the link leads nowhere |
| `docs/README.ko.md:259` | `plugins/plugin-development.md` | Real | the link leads nowhere |
| `docs/README.ko.md:260` | `api/clipboard-api.md` | Real | the link leads nowhere |
| `docs/README.ko.md:261` | `api/mcp-server.md` | Real | the link leads nowhere |
| `docs/README.ko.md:262` | `internals/token-system.md` | Real | the link leads nowhere |
| `docs/README.ko.md:263` | `internals/event-bus.md` | Real | the link leads nowhere |
| `docs/README.ko.md:264` | `internals/audit-webhook.md` | Real | the link leads nowhere |
| `docs/README.ko.md:265` | `getting-started/contributing.en.md` | Real | the link leads nowhere |
| `docs/README.pt.md:143` | `getting-started/comparison.en.md` | Real | the link leads nowhere |
| `docs/README.pt.md:254` | `getting-started/deployment.en.md` | Real | the link leads nowhere |
| `docs/README.pt.md:255` | `getting-started/releasing.en.md` | Real | the link leads nowhere |
| `docs/README.pt.md:256` | `features/file-editor.en.md` | Real | the link leads nowhere |
| `docs/README.pt.md:257` | `features/notifications.en.md` | Real | the link leads nowhere |
| `docs/README.pt.md:258` | `plugins/plugins.en.md` | Real | the link leads nowhere |
| `docs/README.pt.md:259` | `plugins/plugin-development.md` | Real | the link leads nowhere |
| `docs/README.pt.md:260` | `api/clipboard-api.md` | Real | the link leads nowhere |
| `docs/README.pt.md:261` | `api/mcp-server.md` | Real | the link leads nowhere |
| `docs/README.pt.md:262` | `internals/token-system.md` | Real | the link leads nowhere |
| `docs/README.pt.md:263` | `internals/event-bus.md` | Real | the link leads nowhere |
| `docs/README.pt.md:264` | `internals/audit-webhook.md` | Real | the link leads nowhere |
| `docs/README.pt.md:265` | `getting-started/contributing.en.md` | Real | the link leads nowhere |
| `docs/README.ru.md:143` | `getting-started/comparison.en.md` | Real | the link leads nowhere |
| `docs/README.ru.md:254` | `getting-started/deployment.en.md` | Real | the link leads nowhere |
| `docs/README.ru.md:255` | `getting-started/releasing.en.md` | Real | the link leads nowhere |
| `docs/README.ru.md:256` | `features/file-editor.en.md` | Real | the link leads nowhere |
| `docs/README.ru.md:257` | `features/notifications.en.md` | Real | the link leads nowhere |
| `docs/README.ru.md:258` | `plugins/plugins.en.md` | Real | the link leads nowhere |
| `docs/README.ru.md:259` | `plugins/plugin-development.md` | Real | the link leads nowhere |
| `docs/README.ru.md:260` | `api/clipboard-api.md` | Real | the link leads nowhere |
| `docs/README.ru.md:261` | `api/mcp-server.md` | Real | the link leads nowhere |
| `docs/README.ru.md:262` | `internals/token-system.md` | Real | the link leads nowhere |
| `docs/README.ru.md:263` | `internals/event-bus.md` | Real | the link leads nowhere |
| `docs/README.ru.md:264` | `internals/audit-webhook.md` | Real | the link leads nowhere |
| `docs/README.ru.md:265` | `getting-started/contributing.en.md` | Real | the link leads nowhere |
| `docs/en/api/open-api.md:3` | `../openapi.yaml` | Real | the link leads nowhere |
| `docs/zh/api/open-api.md:3` | `../openapi.yaml` | Real | the link leads nowhere |
| `plugin-api/PLUGIN_ASSETS_DESIGN.md:40` | `src/settings/types.rs` | Real | the file existed and has moved |
| `plugin-api/PLUGIN_ASSETS_DESIGN.md:53` | `frontend/src/composables/usePluginLoader.ts` | False alarm | a plan that has been carried out since |

## The 150 matches that were checked

Drawn at random from all 6,871. Right means that the file, command, setting, address or version the line names was found in the
code at the place shown. The rest of the sentence was not judged. In doubt it counts as wrong.

| Repository | Line | Names | Found at | Verdict |
|---|---|---|---|---|
| RayLabsHQ/gitea-mirror | `www/src/pages/docs/api.mdx:439` | `GET /api/snapshots` | `src/pages/api/snapshots/index.ts` | Right |
| RayLabsHQ/gitea-mirror | `www/src/pages/docs/api.mdx:236` | `GET /api/placement/summary` | `src/pages/api/placement/summary.ts` | Right |
| RayLabsHQ/gitea-mirror | `www/src/pages/pt-br/use-cases/automate-mirrors-with-the-api.mdx:66` | `POST /api/job/sync-repo` | `src/pages/api/job/sync-repo.ts` | Right |
| RayLabsHQ/gitea-mirror | `release-notes/v3.91.0.md:12` | `GET /api/activities` | `src/pages/api/activities/index.ts` | Right |
| RayLabsHQ/gitea-mirror | `www/src/pages/ru/use-cases/automate-mirrors-with-the-api.mdx:85` | `GET /api/health` | `src/pages/api/health.ts` | Right |
| RayLabsHQ/gitea-mirror | `release-notes/v3.81.0.md:4` | `POST /api/storage/refresh` | `src/pages/api/storage/refresh.ts` | Right |
| RayLabsHQ/gitea-mirror | `www/src/pages/docs/api.mdx:433` | `GET /api/server-log` | `src/pages/api/server-log.ts` | Right |
| agentconnect-md/agentconnect | `docs/designs/decisions.md:1947` | `GET /agents/:id/decisions` | `packages/control-plane/src/http/routes/agents.ts:2484` | Right |
| agentconnect-md/agentconnect | `packages/daemon/builtin-skills/agentconnect-platform/references/admin-operations.md:145` | `GET /agents` | `packages/control-plane/src/http/routes/agents.ts:1942` | Right |
| agentconnect-md/agentconnect | `docs/designs/github-app-git-credentials.md:338` | `PUT /agents/:id/github-app` | `packages/control-plane/src/http/routes/github.ts:580` | Right |
| agentconnect-md/agentconnect | `docs/designs/webchat-side-panels.md:132` | `GET /agents/:id/workspace/files` | `packages/control-plane/src/http/routes/agents.ts:3918` | Right |
| agentconnect-md/agentconnect | `packages/daemon/builtin-skills/agentconnect-platform/references/admin-operations.md:155` | `GET /integrations` | `packages/control-plane/src/http/routes/integrations.ts:219` | Right |
| agentconnect-md/agentconnect | `docs/designs/organization-sso.md:381` | `POST /admin/orgs/:orgId/sso/connection/stop-enforcing` | `packages/control-plane/src/http/routes/org-sso.ts:692` | Right |
| agentconnect-md/agentconnect | `docs/designs/mcp-tool-permissions.md:312` | `POST /api/v1/mcp-providers/:id/tools/refresh` | `packages/control-plane/src/http/routes/mcp-tool-catalog.ts:60` | Right |
| agentconnect-md/agentconnect | `docs/designs/webchat-side-panels.md:489` | `POST /sessions/:id/pull-request/merge` | `packages/control-plane/src/http/routes/sessions.ts:2176` | Right |
| agentconnect-md/agentconnect | `docs/designs/mobile-multi-agent.md:453` | `GET /orgs/:org/sessions/:id` | `packages/control-plane/src/http/routes/sessions.ts:1346` | Right |
| agentconnect-md/agentconnect | `docs/designs/email-link-sign-in.md:44` | `POST /sign-in/email-link` | `packages/control-plane/src/http/routes/email-sign-in.ts:40` | Right |
| agentconnect-md/agentconnect | `docs/designs/mattermost-integration.md:109` | `PUT /api/v1/orgs/:orgId/bots/:id/mattermost/credentials` | `packages/control-plane/src/platforms/mattermost/routes.ts:25` | Right |
| agentconnect-md/agentconnect | `docs/designs/mobile-devices-qr-login.md:322` | `PATCH /api/v1/me/devices/:id` | `packages/control-plane/src/http/routes/me-devices.ts:127` | Right |
| suenot/profitmaker | `docs/api-v2.md:68` | `GET /api/v2/account/transfer-wallets` | `packages/server/src/routes/v2.ts:126` | Right |
| RayLabsHQ/gitea-mirror | `www/src/pages/pt-br/use-cases/control-release-asset-storage.mdx:88` | `MIRROR_RELEASES` | `.env.example:143` | Right |
| RayLabsHQ/gitea-mirror | `www/src/pages/ru/use-cases/backup-codeberg-forgejo-repositories.mdx:69` | `SOURCE_PROVIDER` | `src/components/config/GitHubConfigForm.tsx:38` | Right |
| RayLabsHQ/gitea-mirror | `www/src/pages/use-cases/backup-codeberg-forgejo-repositories.mdx:69` | `SOURCE_URL` | `.github/workflows/e2e-tests.yml:262` | Right |
| RayLabsHQ/gitea-mirror | `www/src/pages/use-cases/control-release-asset-storage.mdx:95` | `RELEASE_EXCLUDE_TAGS` | `.env.example:147` | Right |
| RayLabsHQ/gitea-mirror | `www/src/pages/docs/force-push-protection.mdx:201` | `PRE_SYNC_BACKUP_GIT_USERNAME` | `src/lib/repo-backup.ts:40` | Right |
| RayLabsHQ/gitea-mirror | `www/src/pages/de/use-cases/backup-codeberg-forgejo-repositories.mdx:71` | `GITHUB_USERNAME` | `.env.example:81` | Right |
| agentconnect-md/agentconnect | `docs/designs/gitlab-com-integration.md:2510` | `GIT_SSL_CAINFO` | `packages/daemon/src/config/tls-trust-env.ts:9` | Right |
| agentconnect-md/agentconnect | `packages/setup/README.md:137` | `AGENTCONNECT_PUBLIC_CP_URL` | `.env.example:222` | Right |
| botiverse/oar | `docs/runtimes/muse.md:38` | `META_API_KEY` | `packages/oar/src/runtimes/muse/index.ts:32` | Right |
| botiverse/oar | `docs/runtimes/fx.md:46` | `FX_PROVIDER` | `packages/oar/src/community/fx/options.ts:7 (only mentioned in a text)` | Wrong |
| botiverse/oar | `docs/runtimes/qwen.md:266` | `OAR_CHILD_STDERR` | `.github/scripts/run-ci-shard.mjs:83` | Right |
| botiverse/oar | `docs/design/capabilities.md:170` | `OAR_PI_AGENT_DIR` | `experiments/effort-channels.ts:306` | Right |
| botiverse/oar | `docs/runtimes/kimi.md:1113` | `OAR_TEST` | `.github/scripts/run-ci-shard.mjs:76` | Right |
| suenot/profitmaker | `docs/security.md:283` | `USER_SECRETS_KEY` | `docker-compose.prod.yml:9` | Right |
| vbenjs/vue-vben-admin | `docs/src/en/guide/in-depth/loading.md:16` | `VITE_INJECT_APP_LOADING` | `apps/web-antd/.env.development:16` | Right |
| xichan96/dinotty | `docs/zh/guide/inline-images.md:38` | `TERM_PROGRAM` | `src/platform/terminal_env.rs:21` | Right |
| xichan96/dinotty | `docs/README.es.md:229` | `RUST_LOG` | `bench/resource_benchmark.py:58` | Right |
| LarryE135/dsh-flash-presets | `docs/技术文档-精简预设实现.md:137` | `技术文档-省token四机制.md` | `docs/技术文档-省token四机制.md` | Right |
| RayLabsHQ/gitea-mirror | `CLAUDE.md:122` | `src/lib/utils/concurrency.ts` | `src/lib/utils/concurrency.ts` | Right |
| Sherlockouo/music | `CLAUDE.md:140` | `packages/shared/IpcChannels.ts` | `packages/shared/IpcChannels.ts` | Right |
| agentconnect-md/agentconnect | `docs/README.md:48` | `designs/mobile-push.md` | `docs/designs/mobile-push.md` | Right |
| agentconnect-md/agentconnect | `docs/designs/system-detailed-design.md:24` | `k8s-daemon-pool.md` | `docs/designs/k8s-daemon-pool.md` | Right |
| agentconnect-md/agentconnect | `README.md:277` | `packages/ee-control-plane` | `packages/ee-control-plane` | Right |
| agentconnect-md/agentconnect | `docs/designs/mattermost-integration.md:582` | `test/mattermost-login.route.test.ts` | `packages/setup/test/mattermost-login.route.test.ts` | Right |
| agentconnect-md/agentconnect | `docs/designs/google-meeting-service.md:3958` | `architecture.md` | `docs/designs/architecture.md` | Right |
| agentconnect-md/agentconnect | `docs/designs/mobile-push.md:95` | `packages/web/src/lib/approval-notifier.ts` | `packages/web/src/lib/approval-notifier.ts` | Right |
| agentconnect-md/agentconnect | `docs/product-conventions.md:143` | `designs/mobile-devices-qr-login.md` | `docs/designs/mobile-devices-qr-login.md` | Right |
| agentconnect-md/agentconnect | `docs/designs/feishu-integration.md:135` | `src/frames/cron.ts` | `packages/protocol/src/frames/cron.ts` | Right |
| agentconnect-md/agentconnect | `CLAUDE.md:96` | `platforms/contract.ts` | `packages/daemon/src/platforms/contract.ts` | Right |
| agentconnect-md/agentconnect | `docs/designs/k8s-daemon-pool.md:607` | `packages/daemon/src/k8s/orphan-reconciler.ts` | `packages/daemon/src/k8s/orphan-reconciler.ts` | Right |
| agentconnect-md/agentconnect | `docs/designs/control-plane-implementation.md:73` | `orchestrator/outbound.ts` | `packages/control-plane/src/orchestrator/outbound.ts` | Right |
| agentconnect-md/agentconnect | `docs/designs/send-message-routing-rework.md:709` | `packages/daemon/src/router/routing-table.ts` | `packages/daemon/src/router/routing-table.ts` | Right |
| agentconnect-md/agentconnect | `docs/designs/assistant-mode.md:2024` | `gitlab-com-integration.md` | `docs/designs/gitlab-com-integration.md` | Right |
| agentconnect-md/agentconnect | `docs/designs/skill-over-mcp.md:207` | `packages/daemon/scripts/assert-self-contained.mjs` | `packages/daemon/scripts/assert-self-contained.mjs` | Right |
| agentconnect-md/agentconnect | `docs/designs/github-app-git-credentials.md:1780` | `persistence/ports.ts` | `packages/control-plane/src/persistence/ports.ts` | Right |
| agentconnect-md/agentconnect | `docs/designs/loop-breaker-design.md:521` | `assistant-mode.md` | `docs/designs/assistant-mode.md` | Right |
| agentconnect-md/agentconnect | `docs/README.md:151` | `designs/agent-reachability-graph.md` | `docs/designs/agent-reachability-graph.md` | Right |
| agentconnect-md/agentconnect | `docs/designs/github-app-git-credentials.md:2088` | `workspace/workspace-manager.ts` | `packages/daemon/src/workspace/workspace-manager.ts` | Right |
| agentconnect-md/agentconnect | `docs/designs/session-executors.md:1356` | `microsandbox/launch.ts` | `packages/daemon/src/microsandbox/launch.ts` | Right |
| agentconnect-md/agentconnect | `docs/designs/daemon-detailed-design.md:182` | `runtimes/k8s-runtimes.ts` | `packages/daemon/src/runtimes/k8s-runtimes.ts` | Right |
| agentconnect-md/agentconnect | `docs/designs/session-access-cold-visit.md:4` | `session-visibility.md` | `docs/designs/session-visibility.md` | Right |
| agentconnect-md/agentconnect | `docs/designs/daemon-cp-ws-protocol.md:104` | `daemon-api-key-auth.md` | `docs/designs/daemon-api-key-auth.md` | Right |
| agentconnect-md/agentconnect | `docs/designs/collaboration-arena.md:7` | `agent-capability-benchmark-harness.md` | `docs/designs/agent-capability-benchmark-harness.md` | Right |
| agentconnect-md/agentconnect | `docs/designs/linear-integration.md:1248` | `frames/integration.ts` | `packages/protocol/src/frames/integration.ts` | Right |
| agentconnect-md/agentconnect | `docs/designs/integration-plugin-architecture.md:532` | `google-chat-integration.md` | `docs/designs/google-chat-integration.md` | Right |
| agentconnect-md/agentconnect | `docs/product-conventions.md:1448` | `designs/assistant-mode.md` | `docs/designs/assistant-mode.md` | Right |
| agentconnect-md/agentconnect | `docs/designs/webchat-generated-images.md:87` | `source-cache-file-transfer.md` | `docs/designs/source-cache-file-transfer.md` | Right |
| agentconnect-md/agentconnect | `docs/designs/agent-multi-repo-authorization.md:47` | `github-app-git-credentials.md` | `docs/designs/github-app-git-credentials.md` | Right |
| agentconnect-md/agentconnect | `docs/designs/shared-skills.md:976` | `http/routes/agents.ts` | `packages/control-plane/src/http/routes/agents.ts` | Right |
| agentconnect-md/agentconnect | `docs/designs/k8s-daemon-pool.md:1824` | `packages/daemon/src/cp/duty-registry.ts` | `packages/daemon/src/cp/duty-registry.ts` | Right |
| agentconnect-md/agentconnect | `docs/designs/assistant-mode.md:2329` | `codehost/provider.ts` | `packages/control-plane/src/codehost/provider.ts` | Right |
| agentconnect-md/agentconnect | `docs/designs/webchat-cross-integration-continuation.md:250` | `channel-session-mode.md` | `docs/designs/channel-session-mode.md` | Right |
| agentconnect-md/agentconnect | `docs/designs/ahp-adoption.md:350` | `session-concept.md` | `docs/designs/session-concept.md` | Right |
| agentconnect-md/agentconnect | `docs/designs/daemon-api-key-auth.md:477` | `session-visibility.md` | `docs/designs/session-visibility.md` | Right |
| agentconnect-md/agentconnect | `docs/capability-matrices.md:109` | `../packages/daemon/src/mcp/resolve-servers.ts` | `packages/daemon/src/mcp/resolve-servers.ts` | Right |
| agentconnect-md/agentconnect | `docs/designs/mattermost-integration.md:113` | `src/components/console/markdown-text.tsx` | `packages/web/src/components/console/markdown-text.tsx` | Right |
| agentconnect-md/agentconnect | `docs/README.md:113` | `designs/channel-session-mode.md` | `docs/designs/channel-session-mode.md` | Right |
| agentconnect-md/agentconnect | `docs/designs/voice-meeting-participation.md:293` | `packages/message/src/telegram-message.ts` | `packages/message/src/telegram-message.ts` | Right |
| agentconnect-md/agentconnect | `docs/designs/mobile-pr-panel.md:377` | `http/routes/webchat-token.ts` | `packages/control-plane/src/http/routes/webchat-token.ts` | Right |
| agentconnect-md/agentconnect | `docs/designs/secret-store-seams.md:82` | `secrets/rewrap-cli.ts` | `packages/control-plane/src/secrets/rewrap-cli.ts` | Right |
| agentconnect-md/agentconnect | `docs/README.md:105` | `designs/org-session-policy.md` | `docs/designs/org-session-policy.md` | Right |
| agentconnect-md/agentconnect | `docs/designs/webchat-voice-input.md:681` | `packages/daemon/src/daemon.ts` | `packages/daemon/src/daemon.ts` | Right |
| agentconnect-md/agentconnect | `docs/capability-matrices.md:31` | `../packages/daemon/src/platforms/mattermost/connection.ts` | `packages/daemon/src/platforms/mattermost/connection.ts` | Right |
| agentconnect-md/agentconnect | `docs/designs/meeting-notetaker.md:33` | `notes.md` | `docs/designs/notes.md` | Right |
| agentconnect-md/agentconnect | `docs/designs/feishu-integration.md:333` | `src/agents/agent-schema.ts` | `packages/daemon/src/agents/agent-schema.ts` | Right |
| agentconnect-md/agentconnect | `docs/designs/ahp-adoption.md:536` | `../../packages/daemon/src/ahp/connection.ts` | `packages/daemon/src/ahp/connection.ts` | Right |
| agentconnect-md/agentconnect | `docs/designs/webchat-multi-agents.md:223` | `packages/relay/src/collaboration-router.ts` | `packages/relay/src/collaboration-router.ts` | Right |
| agentconnect-md/agentconnect | `docs/designs/source-cache.md:1230` | `http/routes/skill-sources.ts` | `packages/control-plane/src/http/routes/skill-sources.ts` | Right |
| agentconnect-md/agentconnect | `docs/designs/webchat-mcp-apps.md:51` | `platforms/elicit-card.ts` | `packages/daemon/src/platforms/elicit-card.ts` | Right |
| agentconnect-md/agentconnect | `docs/designs/collaboration-arena.md:7` | `collaboration-arena-baseline.md` | `docs/designs/collaboration-arena-baseline.md` | Right |
| agentconnect-md/agentconnect | `docs/capability-matrices.md:97` | `../packages/daemon/src/acp/acp-host.ts` | `packages/daemon/src/acp/acp-host.ts` | Right |
| agentconnect-md/agentconnect | `docs/designs/google-meeting-service.md:19` | `key-server.md` | `docs/designs/key-server.md` | Right |
| botiverse/oar | `docs/runtimes/pi.md:943` | `../../tests/pi/pi-live-configure.test.ts` | `tests/pi/pi-live-configure.test.ts` | Right |
| botiverse/oar | `docs/development.md:286` | `../.github/fixtures/runtime-install/README.md` | `.github/fixtures/runtime-install/README.md` | Right |
| botiverse/oar | `docs/runtimes/README.md:30` | `dsh.md` | `docs/runtimes/dsh.md` | Right |
| botiverse/oar | `docs/runtimes/claude.md:1229` | `../../sea-trial/vendor/claude-mcp-config.vendor.test.ts` | `sea-trial/vendor/claude-mcp-config.vendor.test.ts` | Right |
| botiverse/oar | `docs/runtimes/cursor.md:16` | `README.md` | `docs/runtimes/README.md` | Right |
| botiverse/oar | `docs/runtimes/claude.md:1049` | `../../tests/claude/claude-approvals.test.ts` | `tests/claude/claude-approvals.test.ts` | Right |
| botiverse/oar | `docs/runtimes/dsh.md:645` | `../../sea-trial/harness/dsh-aimock.ts` | `sea-trial/harness/dsh-aimock.ts` | Right |
| botiverse/oar | `docs/runtimes/morph.md:59` | `../../packages/oar/src/community/morph/console.ts` | `packages/oar/src/community/morph/console.ts` | Right |
| botiverse/oar | `docs/runtimes/claude.md:254` | `../../tests/claude/claude-open-hooks.test.ts` | `tests/claude/claude-open-hooks.test.ts` | Right |
| botiverse/oar | `docs/runtimes/cursor.md:1309` | `../../experiments/orientation/README.md` | `experiments/orientation/README.md` | Right |
| botiverse/oar | `docs/runtimes/cursor.md:1028` | `../spec/login.md` | `docs/spec/login.md` | Right |
| botiverse/oar | `docs/runtimes/codex.md:736` | `../spec/goals.md` | `docs/spec/goals.md` | Right |
| botiverse/oar | `docs/runtimes/agents-api.md:252` | `../design/decisions.md` | `docs/design/decisions.md` | Right |
| botiverse/oar | `docs/runtimes/codex.md:737` | `../../experiments/codex-goal-boundaries-2026-10-29.md` | `experiments/codex-goal-boundaries-2026-10-29.md` | Right |
| botiverse/oar | `README.md:315` | `docs/spec/config-form.md` | `docs/spec/config-form.md` | Right |
| botiverse/oar | `docs/runtimes/opencode.md:730` | `../../experiments/opencode-provider-auth/native-checks.ts` | `experiments/opencode-provider-auth/native-checks.ts` | Right |
| botiverse/oar | `docs/design/chat-ui.md:153` | `roadmap.md` | `docs/design/roadmap.md` | Right |
| botiverse/oar | `docs/runtimes/claude.md:530` | `../../tests/fixtures/claude-synthetic-failures.json` | `tests/fixtures/claude-synthetic-failures.json` | Right |
| botiverse/oar | `docs/runtimes/factory.md:455` | `../../sea-trial/vendor/factory.vendor.test.ts` | `sea-trial/vendor/factory.vendor.test.ts` | Right |
| botiverse/oar | `docs/runtimes/kimi.md:334` | `resume-cwd.md` | `docs/runtimes/resume-cwd.md` | Right |
| brunnojob/cifuse | `README.pt-BR.md:5` | `CONTRIBUTING.md` | `CONTRIBUTING.md` | Right |
| lusipad/unofficial-codex-app-offline | `docs/architecture/desktop-patch-boundary-design.md:33` | `web-gateway/gateway/src/ipc/codex/capabilityContractData.cjs` | `web-gateway/gateway/src/ipc/codex/capabilityContractData.cjs` | Right |
| pcottle/learnGitBranching | `CLAUDE.md:70` | `src/js/util/commandLine.js` | `src/js/util/commandLine.js` | Right |
| suenot/profitmaker | `docs/mcp.md:57` | `key-sources.md` | `docs/key-sources.md` | Right |
| suenot/profitmaker | `docs/port-solid/parity.md:49` | `account/reads.ts` | `packages/web/src/account/reads.ts` | Right |
| suenot/profitmaker | `docs/architecture.md:222` | `state-management.md` | `docs/state-management.md` | Right |
| suenot/profitmaker | `docs/port-solid/parity.md:237` | `portfolio/holdings.test.ts` | `packages/web/src/portfolio/holdings.test.ts` | Right |
| tommy0103/obelisk | `CONTRIBUTING.md:83` | `docs/adr/0005-app-electron-vite-ts-esm.md` | `docs/adr/0005-app-electron-vite-ts-esm.md` | Right |
| tommy0103/obelisk | `skill-doc/references/api-reference.md:9` | `references/pitfalls.md` | `packages/dsh-plugin/skill/references/pitfalls.md` | Right |
| vbenjs/vue-vben-admin | `docs/src/guide/essentials/stores.md:219` | `adapter/vxe-table.ts` | `apps/web-antd/src/adapter/vxe-table.ts` | Right |
| vercel-labs/zerolang | `docs/content/docs/verifier/third-decoder.mdx:21` | `src/verify/cross-check.ts` | `src/verify/cross-check.ts` | Right |
| xichan96/dinotty | `docs/zh/installation.md:190` | `guide/multi-device-sync` | `docs/zh/guide/multi-device-sync.md` | Right |
| xichan96/dinotty | `docs/zh/internals/type-generation-design.md:72` | `src/settings/tests/migrations.rs` | `src/settings/tests/migrations.rs` | Right |
| xichan96/dinotty | `docs/zh/internals/typed-pane-layout-design.md:39` | `src/session/snapshot.rs` | `src/session/snapshot.rs` | Right |
| xichan96/dinotty | `docs/mockups/agent-workflow-center-design.md:4` | `docs/mockups/agent-workflow-center.html` | `docs/mockups/agent-workflow-center.html` | Right |
| xichan96/dinotty | `docs/en/index.md:32` | `guide/web-preview` | `docs/en/guide/web-preview.md` | Right |
| xichan96/dinotty | `docs/en/index.md:31` | `guide/command-favorites` | `docs/en/guide/command-favorites.md` | Right |
| xichan96/dinotty | `docs/zh/internals/typed-pane-layout-design.md:720` | `src/tabs/handlers/panes.rs` | `src/tabs/handlers/panes.rs` | Right |
| xichan96/dinotty | `README.md:159` | `docs/en/getting-started/comparison.md` | `docs/en/getting-started/comparison.md` | Right |
| xichan96/dinotty | `docs/zh/internals/session-registry.md:60` | `session/registry.rs` | `src/session/registry.rs` | Right |
| xichan96/dinotty | `docs/en/internals/session-registry.md:60` | `session/registry.rs` | `src/session/registry.rs` | Right |
| xichan96/dinotty | `docs/zh/api/index.md:11` | `./mission-control-api.md` | `docs/zh/api/mission-control-api.md` | Right |
| xichan96/dinotty | `docs/en/guide/tabs-and-panes.md:69` | `../plugins/plugins` | `docs/en/plugins/plugins.md` | Right |
| xichan96/dinotty | `docs/zh/internals/rest-json-inventory.md:101` | `src/health.rs` | `src/health.rs` | Right |
| xichan96/dinotty | `docs/zh/api/index.md:16` | `./clipboard-api.md` | `docs/zh/api/clipboard-api.md` | Right |
| xichan96/dinotty | `README.md:292` | `docs/en/api/clipboard-api.md` | `docs/en/api/clipboard-api.md` | Right |
| xichan96/dinotty | `docs/zh/getting-started/deployment.md:152` | `../installation` | `docs/zh/installation.md` | Right |
| xichan96/dinotty | `docs/zh/guide/workspace.md:80` | `ssh-sftp` | `docs/zh/guide/ssh-sftp.md` | Right |
| xichan96/dinotty | `docs/en/guide/ssh-sftp.md:93` | `tabs-and-panes` | `docs/en/guide/tabs-and-panes.md` | Right |
| xuliang2024/lowb | `assets/README.md:12` | `../DATA_LICENSE.md` | `DATA_LICENSE.md` | Right |
| xuliang2024/lowb | `public-docs/cli-and-agent.md:3` | `../public/cli/lowb.mjs` | `public/cli/lowb.mjs` | Right |
| RayLabsHQ/gitea-mirror | `CLAUDE.md:35` | `test:e2e` | `package.json` | Right |
| RayLabsHQ/gitea-mirror | `www/CLAUDE.md:36` | `site:screens` | `package.json` | Right |
| apify/apify-mcp-server | `AGENTS.md:33` | `lint` | `package.json` | Right |
| suenot/profitmaker | `docs/getting-started.md:119` | `lint` | `package.json` | Right |
| vercel-labs/json-render | `apps/web/README.md:8` | `dev` | `apps/web/package.json` | Right |
| xichan96/dinotty | `docs/zh/internals/testing.md:36` | `test:coverage` | `frontend/package.json` | Right |
| botiverse/oar | `docs/runtimes/install.md:3` | `24.18.1` | `package.json (requires 24 or newer)` | Right |
