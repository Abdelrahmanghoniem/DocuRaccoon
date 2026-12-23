# Orders

Built with Next.js 15 and React 19.

## Requirements

Node 18 or newer.

## Setup

```bash
npm install
npm run db:migrate
npm run dev
```

## Environment variables

| Variable | Purpose |
|---|---|
| `MAIL_FROM` | Sender of order emails |
| `QUEUE_LIMIT` | Maximum orders processed at once |
| `STORE_CURRENCY` | Three-letter currency code |

## API

- `GET /api/orders` lists orders.
- `DELETE /api/orders/:id` cancels an order.
- `POST /api/refunds` refunds an order.

Totals are computed in `src/lib/totals.ts`. Tax rules live in `src/lib/tax.ts`.
See the [deployment guide](docs/deploy.md) and the [API guide](docs/api.md).
