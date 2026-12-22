---
kind: configuration_system
name: Centralized Environment Variable Access with Fail-Closed Validation
category: configuration_system
scope:
    - '**'
source_files:
    - lib/config/env.ts
    - env.example
    - next.config.ts
---

## What system/approach is used

The application uses a **plain `process.env`-based configuration layer** wrapped in a single typed accessor module. There is no runtime config file parser (no YAML/TOML/JSON loader), no feature-flag library, and no secrets manager integration beyond environment variables. Configuration is declared as an object of getters on `lib/config/env.ts`, which exposes both required and optional values with explicit fallbacks.

## Key files and packages

- `lib/config/env.ts` — the single source of truth for all runtime configuration. It defines two internal helpers (`requireEnv`, `optionalEnv`) and exports a single `env` object whose getters read from `process.env`.
- `env.example` — the canonical list of every supported environment variable, with comments describing purpose and defaults; serves as the `.env` template for developers.
- `next.config.ts` — Next.js build/runtime configuration (security headers, image remote patterns); not loaded via the env layer but is part of the app's static configuration surface.
- `prisma/schema.prisma` + `prisma/migrations/*` — database schema and migrations; the connection string itself comes from `DATABASE_URL` consumed by Prisma directly (not through `env.ts`).
- `proxy.ts` — development proxy configuration.

## Architecture and conventions

### Two-tier access pattern

All configuration goes through exactly two helper functions defined at the top of `lib/config/env.ts`:

- `requireEnv(name)` — reads `process.env[name]`; if it is undefined or empty after trimming, throws `Error('Missing required environment variable: ${name}')`. This is the fail-closed path for secrets.
- `optionalEnv(name, fallback?)` — returns `process.env[name]?.trim() || fallback`.

Every exported getter on `env` composes these helpers. For example, `jwtSecret` uses `requireEnv('JWT_SECRET')`, while `resendApiKey` uses `optionalEnv('RESEND_API_KEY')`.

### Grouped multi-value configs

Some services are represented as nested objects that bundle related keys plus an `isConfigured` boolean computed from their presence:

- `cloudinary` → `{ cloudName, apiKey, apiSecret, isConfigured }`
- `vapid` → `{ subject, publicKey, privateKey, isConfigured }`
- `upstashRedis` → `{ url, token, isConfigured }`

Callers check `isConfigured` before using the service rather than relying on thrown errors.

### Boolean flags parsed explicitly

Boolean-like settings are normalized to `boolean` inside the getter so consumers never compare strings:

- `nodeEnv` / `isProduction` — derived from `NODE_ENV` (default `'development'`).
- `jwtExpiresInSeconds` — parsed via `Number(raw)`, validated with `Number.isFinite(parsed) && parsed > 0`, else falls back to `3600`.
- `requireEmailVerification` — compares against the literal string `'true'`.

### Fallback chains

Several getters implement explicit fallback chains across multiple env names:

- `appUrl` tries `NEXT_PUBLIC_APP_URL`, then `APP_URL`, then `'http://localhost:3000'`.
- `geminiApiKey` tries `GEMINI_API_KEY`, then `GOOGLE_GENERATIVE_AI_API_KEY`.

### Client vs server separation

Variables intended for the browser are prefixed `NEXT_PUBLIC_` (e.g. `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_REQUIRE_EMAIL_VERIFICATION`), following Next.js convention. Server-only secrets (`JWT_SECRET`, `RESEND_API_KEY`, `CLOUDINARY_API_SECRET`, `VAPID_PRIVATE_KEY`, API keys) are only exposed through `env.ts` getters used in server routes/services.

### No runtime config files

There is no code that reads `.env.local`, `.env.production`, YAML, TOML, or JSON config files at runtime. The only file-level configuration is `env.example` (a documentation/template file, not loaded by the app) and `next.config.ts` (Next.js-native). Process environment variables are the sole runtime input channel.

## Conventions and constraints

- **Required secrets must use `requireEnv`**: any secret that, if missing, would break authentication or external calls is accessed through `requireEnv`, which throws at import/first-access time. This is enforced by the implementation of `requireEnv` in `lib/config/env.ts`.
- **Optional integrations must use `optionalEnv` and check `isConfigured`**: Cloudinary, VAPID, and Upstash Redis follow this pattern; callers are expected to guard usage based on the `isConfigured` flag.
- **All env access goes through `lib/config/env.ts`**: there is no direct `process.env.*` usage elsewhere for application configuration (verified by the centralized design comment "Centralized environment variable access with fail-closed validation for security-critical secrets" at the top of the file).
- **Defaults are documented in `env.example`**: every supported variable is listed with a comment and a representative value; this file is the authoritative reference for what can be configured.
- **Type safety via `as const`**: the exported `env` object is marked `as const`, giving TypeScript inferred types for every key.
- **No feature-flag framework**: feature toggles (e.g. email verification requirement) are implemented as plain boolean env-derived getters, not via a dedicated feature-flag system.
- **No secrets rotation or vault integration**: secrets are raw strings from `process.env`; there is no provider abstraction around them.