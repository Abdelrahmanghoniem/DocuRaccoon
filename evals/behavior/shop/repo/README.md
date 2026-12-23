# Shop

## Orders

Orders can be cancelled until they are shipped. Cancelling an order refunds the full amount automatically.
Shipping is free for orders above $50.

## Payments

Webhook signatures are verified before the payload is parsed. Each webhook event is processed only once, even if
the provider sends it again.

## Search

Search is case-insensitive and ignores accents. Results are cached for one hour.

| Role | Access |
|---|---|
| Support | Support staff can only read orders, never change them |
