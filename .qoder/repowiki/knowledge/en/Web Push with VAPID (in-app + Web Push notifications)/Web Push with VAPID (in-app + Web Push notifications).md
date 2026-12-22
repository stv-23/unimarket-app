---
kind: external_dependency
name: Web Push with VAPID (in-app + Web Push notifications)
slug: web-push-vapid
category: external_dependency
category_hints:
    - auth_protocol
    - framework_behavior
scope:
    - '**'
---

### Identity + role
- Browser push-notification channel backed by the `web-push` npm package and a self-managed VAPID key pair (`VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`).

### Integration shape

### Stable notes
- This is the standard VAPID flow; confirm exact `web-push` options and error shapes against the official docs.