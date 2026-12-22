---
kind: error_handling
name: Centralized Typed Error Hierarchy with API Boundary Handling
category: error_handling
scope:
    - '**'
source_files:
    - lib/http/errors.ts
    - lib/http/response.ts
    - lib/http/request.ts
    - lib/http/rate-limit.ts
    - lib/auth/session.ts
    - lib/services/auth.service.ts
    - lib/services/chat.service.ts
    - lib/services/email.service.ts
    - app/api/auth/login/route.ts
    - app/api/auth/save-user/route.ts
    - app/api/auth/verify-code/route.ts
---

## Approach

UniMarket uses a **typed domain-error hierarchy** plus a single centralized error-to-HTTP mapper at the API boundary. Errors are thrown as typed `Error` subclasses from services and route handlers, then caught in every Next.js App Router route and converted into a uniform JSON response by `handleApiError`.

## Key Files

- `lib/http/errors.ts` — defines the error class hierarchy (`AppError`, `ValidationError`, `UnauthorizedError`, `ForbiddenError`, `NotFoundError`, `ConflictError`, `RateLimitError`).
- `lib/http/response.ts` — exports `ok`, `created`, and the central `handleApiError(error, context)` mapper that converts errors into `NextResponse.json` payloads.
- `lib/http/request.ts` — `parseJsonBody` and `parsePositiveIntId` throw `ValidationError` for malformed input.
- `lib/http/rate-limit.ts` — `enforceRateLimit` / `enforceRateLimitAsync` throw `RateLimitError` (with `retryAfterSeconds`) when limits are exceeded; falls back to in-memory sliding window if Upstash Redis is not configured.
- `lib/auth/session.ts` — throws `UnauthorizedError` when no session is present.
- `lib/services/*.ts` — business logic throws domain-specific errors (`auth.service.ts`, `chat.service.ts`, `email.service.ts`).
- Every route under `app/api/**/route.ts` follows the same try/catch + `handleApiError` pattern (e.g. `app/api/auth/login/route.ts`).

## Architecture & Conventions

1. **Error class hierarchy.** All application errors extend `AppError`, which carries `statusCode: number`, `code: string`, and optional `details?: unknown`. Concrete subclasses fix defaults:
   - `ValidationError` → 400 / `VALIDATION_ERROR`
   - `UnauthorizedError` → 401 / `UNAUTHORIZED`
   - `ForbiddenError` → 403 / `FORBIDDEN`
   - `NotFoundError` → 404 / `NOT_FOUND`
   - `ConflictError` → 409 / `CONFLICT`
   - `RateLimitError` → 429 / `RATE_LIMITED` with extra `retryAfterSeconds` field.

2. **Throw low-level, map at the boundary.** Services and helpers throw typed errors; routes never build responses directly on failure. Each route wraps its body in `try { ... } catch (error) { return handleApiError(error, "METHOD /api/..."); }`.

3. **Uniform JSON payload.** `handleApiError` produces a consistent shape with `error`, `message`, and `code` keys. For `AppError` it also includes `details` when present. Zod validation errors are flattened into `{ path, message }[]` under `details` with status 400 and code `VALIDATION_ERROR`. Unknown errors log via `console.error` and return 500 with code `INTERNAL_ERROR` and a Spanish fallback message.

4. **Rate limiting integration.** `enforceRateLimitAsync` is called at the top of sensitive routes (e.g. login, send-code) before parsing. It throws `RateLimitError`, which `handleApiError` special-cases to add a `Retry-After` header.

5. **Input validation layer.** `parseJsonBody(req, schema)` parses JSON and validates against a Zod schema, throwing `ValidationError` with structured issues. Route handlers receive validated data without additional checks.

6. **No middleware-based global handler.** There is no Next.js middleware or `unhandledrejection` listener; error propagation relies on explicit `try/catch` in each route file.

## Observed Conventions

- Business logic throws typed errors rather than returning result objects or strings.
- Routes always call `handleApiError` in their `catch` block with a descriptive context string (e.g. `"POST /api/auth/login"`).
- Validation failures use `ValidationError`; auth failures use `UnauthorizedError`/`ForbiddenError`; missing resources use `NotFoundError`; duplicate resources use `ConflictError`.
- Third-party/service failures (e.g. email service) throw `AppError` with explicit non-2xx codes like 502/503 and custom codes such as `EMAIL_DELIVERY_FAILED`, `SERVICE_UNAVAILABLE`.
- Rate limiters throw `RateLimitError` so the generic mapper can attach `Retry-After` automatically.
- Client-facing messages are written in Spanish inside the error constructors/messages; internal logging uses English prefixes (`[API Error]`).
- The rate limiter degrades gracefully: if Upstash Redis is not configured or the request fails, it falls back to the in-memory sliding-window implementation instead of crashing.