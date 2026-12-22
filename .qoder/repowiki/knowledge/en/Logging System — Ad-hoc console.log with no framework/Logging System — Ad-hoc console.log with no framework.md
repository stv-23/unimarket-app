---
kind: logging_system
name: Logging System — Ad-hoc console.log with no framework
category: logging_system
scope:
    - '**'
source_files:
    - lib/http/response.ts
    - lib/services/email.service.ts
    - lib/services/push.service.ts
    - lib/services/media.service.ts
    - lib/services/order.service.ts
    - lib/services/support.service.ts
    - lib/services/chat.service.ts
    - lib/useNotifications.ts
    - prisma/seed.ts
    - package.json
---

## What system/approach is used

The UniMarket repository does **not** use a logging framework. There is no `winston`, `pino`, `bunyan`, `morgan`, `signale`, `loglevel`, or any other logger dependency in `package.json` (only Next.js, Prisma, Zod, Resend, web-push, bcryptjs, cloudinary, jsonwebtoken, dotenv, ai-sdk, react, sonner). No file in the repository imports a logger module.

All log output goes through the built-in Node/JS `console` API (`console.log`, `console.warn`, `console.error`).

## Key files and packages

- `lib/http/response.ts` — central error handler for API routes; logs unhandled errors via `console.error`.
- `lib/services/email.service.ts` — email dispatch service; logs failures and moderation reports via `console.error` / `console.warn`.
- `lib/services/chat.service.ts`, `lib/services/media.service.ts`, `lib/services/order.service.ts`, `lib/services/push.service.ts`, `lib/services/support.service.ts` — service layer calls that emit `console.error` / `console.warn` on failure paths.
- `lib/useNotifications.ts` — client-side push notification hook using `console.log` / `console.error`.
- `prisma/seed.ts` — seed script using `console.log` / `console.error`.

## Architecture and conventions

There is no centralized logger module, no log-level configuration, and no routing of logs to sinks (files, stdout, external collectors). Logging is scattered at call sites:

1. **Error logging**: `lib/http/response.ts:57` is the only place where an unexpected server error is logged, via `console.error(\`[API Error]${context ? \` (${context})\` : ""}:\`, error)`. This is invoked from `handleApiError`, which is the single entry point for converting thrown errors into JSON responses in API routes.
2. **Service-layer warnings/errors**: Each service catches its own third-party failures and emits `console.error("...", err)` or `console.warn("...", payload)`. Examples include `email.service.ts` (verification/reset/report emails), `push.service.ts` (web-push dispatch), `media.service.ts` (Cloudinary deletion), `order.service.ts` (chat notice posting), and `support.service.ts` (support ticket handling).
3. **Structured-ish fields**: A few `console.warn` calls pass a plain object as the second argument (e.g., `console.warn("[Moderation Report]", { productId, reporterUserId, reason })`), producing key/value pairs in the console output — but this is ad hoc, not enforced by a schema.
4. **No log levels beyond the three `console` methods**: The codebase uses `console.log` for informational traces (e.g., successful subscription/unsubscription in `useNotifications.ts`, seeding messages in `prisma/seed.ts`), `console.warn` for recoverable/service degradation cases, and `console.error` for failures.
5. **No environment-based level filtering**: Because there is no logger abstraction, log verbosity cannot be toggled per environment; every `console.*` call runs in both dev and production builds.
6. **No structured log format**: Output is string interpolation plus optional objects; there is no timestamp, request ID, correlation ID, or uniform field set across calls.

## Conventions and constraints

Observed patterns (descriptive):

- Errors that escape API route handlers are funneled through `handleApiError` in `lib/http/response.ts`, which is the sole location where `console.error` is used for server-side API errors.
- Service functions catch downstream failures (Resend, Cloudinary, web-push) and log them with a human-readable prefix string before either throwing an `AppError` or returning silently.
- Moderation-related events are logged with a `[Moderation Report]` prefix and an object payload.
- Client-side push notification flows in `lib/useNotifications.ts` log success/failure with `console.log` / `console.error` strings.

Enforced rules (none found):

- There is no lint rule, ESLint config, or TypeScript constraint that requires a specific logging API. The `eslint.config.mjs` ships with `eslint-config-next` defaults and does not ban or enforce `console.*` usage.
- There is no `log/` or `logging/` directory, no logger initialization file, and no package dependency declaring a logging library.
- Consequently, there is no documented or enforced convention for log levels, structured fields, or sink routing.

In short: logging in this repo is entirely ad-hoc `console.*` calls scattered across services and hooks, with `lib/http/response.ts` being the only centralized error-logging site.