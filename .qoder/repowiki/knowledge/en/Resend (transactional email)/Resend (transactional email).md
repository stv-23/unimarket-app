---
kind: external_dependency
name: Resend (transactional email)
slug: resend
category: external_dependency
category_hints:
    - vendor_identity
scope:
    - '**'
---

### Identity + role
- Transactional email provider for OTP codes and password-reset links. Credentials are `RESEND_API_KEY` and `RESEND_FROM_EMAIL` (`UniMarket <onboarding@resend.dev>`).

### Integration shape
- Used by `POST /api/auth/send-code` (6-digit OTP) and `POST /api/auth/forgot-password` (1-hour secure link). API reference documents these flows.

### Stable notes
- Verify exact message/template API against official Resend docs.