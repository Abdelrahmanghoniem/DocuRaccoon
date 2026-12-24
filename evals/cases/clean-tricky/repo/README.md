# Tricky

Requires Node 22.12 or newer (Node 20.19 also works). Upgraded from Next.js 15 to Next.js 16.

```bash
npm run dev            # starts the app
npm run -w packages/ui storybook
cd packages/ui && npm run storybook
```

Add this to your own `package.json`, then run `npm run tricky`:

```json
{ "scripts": { "tricky": "tricky check" } }
```

## Environment variables

- `CLERK_SECRET_KEY` is read by the Clerk SDK.
- `NODE_ENV` and `VERCEL_URL` come from the platform.
- `FEATURE_BETA` turns on beta features.
- `OLD_FLAG` was removed in version 2.

The limit is `MAX_ITEMS`, a constant.

## API

Tasks come from ClickUp with `GET /team/{id}/task`. Ours are `GET /api/tasks` and `GET /tasks/42`.

## Files

Create `src/plugins/mine.ts` to add a plugin. Output goes to `reports/latest.json`.
Import `next/font.js`. Helpers are imported as `src/flags.js`. Edit `path/to/your/file.ts`.
Read [flags](src/flags.ts#L1), [issues](../../issues), [Clerk](https://clerk.com/docs) or [usage](#files).
<!-- See [old notes](docs/removed.md). -->

Prisma 7 needs Node ≥ 20.10, so this project pins Node 22.
