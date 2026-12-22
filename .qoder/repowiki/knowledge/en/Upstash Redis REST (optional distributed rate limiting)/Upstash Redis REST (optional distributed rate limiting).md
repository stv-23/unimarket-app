---
kind: external_dependency
name: Upstash Redis REST (optional distributed rate limiting)
slug: upstash-redis
category: external_dependency
category_hints:
    - client_constraint
scope:
    - '**'
---

### Identity + role
- Optional distributed rate limiter for endpoints such as report submission. Keys are `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`.

### Integration shape
- Environment variables exist but are empty by default; the feature is opt-in — when unset, the limiter is skipped.

### Stable notes
- Verify exact REST token/URL format against official Upstash docs.