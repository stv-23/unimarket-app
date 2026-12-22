---
kind: external_dependency
name: Neon PostgreSQL (DATABASE_URL)
slug: neon-postgresql
category: external_dependency
category_hints:
    - vendor_identity
scope:
    - '**'
---

### Identity + role
- Relational datastore for UniMarket: users, products, orders, conversations/messages, password-reset tokens, and push subscriptions.

### Integration shape
- All reads/writes go through Prisma Client (`lib/prisma.ts`); no raw SQL except migrations under `prisma/migrations/`.
- Push subscription cleanup on delete uses `onDelete: Cascade` from `User` → `PushSubscription`.

### Stable notes
- Neon is referenced by name only; verify exact host/port/connection-string format against current Neon docs before changing `DATABASE_URL`.