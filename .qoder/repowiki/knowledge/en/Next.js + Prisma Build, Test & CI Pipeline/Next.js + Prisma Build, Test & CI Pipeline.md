---
kind: build_system
name: Next.js + Prisma Build, Test & CI Pipeline
category: build_system
scope:
    - '**'
source_files:
    - package.json
    - next.config.ts
    - tsconfig.json
    - vitest.config.ts
    - eslint.config.mjs
    - postcss.config.mjs
    - prisma/schema.prisma
    - .github/workflows/ci.yml
    - DEPLOYMENT_INSTRUCTIONS.md
---

## What system/approach is used

The project is a single-package Next.js (App Router) application. There is no Makefile, Dockerfile, or shell build script — the entire build and release flow is driven by npm scripts in `package.json`, the Next.js compiler (`next build`), Prisma CLI for database migrations, and a GitHub Actions workflow for CI.

Key tools:
- **Runtime / bundler**: Next.js 16 (`next dev`, `next build`, `next start`) configured via `next.config.ts`.
- **Language**: TypeScript 5 with `tsconfig.json` (`target: ES2017`, `moduleResolution: bundler`, `jsx: react-jsx`, `strict: true`).
- **Linting**: ESLint 9 via `eslint-config-next/core-web-vitals` + `eslint-config-next/typescript` (`eslint.config.mjs`).
- **Styling pipeline**: PostCSS with `@tailwindcss/postcss` (`postcss.config.mjs`).
- **Database layer**: Prisma 6 (`prisma/schema.prisma`, `prisma/migrations/`) with PostgreSQL as the datasource.
- **Testing**: Vitest 3 (`vitest.config.ts`, tests under `tests/**/*.test.ts`).
- **CI**: GitHub Actions `.github/workflows/ci.yml` on push/PR to `master` and `main`.

## Key files and packages

- `package.json` — defines `dev`, `build`, `start`, `lint`, `test`, `test:watch` scripts; pins `next`, `typescript`, `prisma`, `vitest`, `eslint`, `tailwindcss`.
- `next.config.ts` — security headers (HSTS, X-Frame-Options, CSP, Permissions-Policy), `images.remotePatterns` for Cloudinary.
- `tsconfig.json` — strict TS config with `@/*` path alias pointing at repo root.
- `vitest.config.ts` — Node environment, test glob `tests/**/*.test.ts`, `@` alias resolution.
- `eslint.config.mjs` — extends Next Vitals + TypeScript configs, ignores `.next`, `out`, `build`, `next-env.d.ts`.
- `postcss.config.mjs` — Tailwind v4 via `@tailwindcss/postcss`.
- `prisma/schema.prisma` — PostgreSQL datasource, `prisma-client-js` generator, models for User/Product/Order/Conversation/Message/PushSubscription.
- `prisma/migrations/` — timestamped SQL migration files plus `migration_lock.toml`.
- `.github/workflows/ci.yml` — the only CI pipeline.
- `DEPLOYMENT_INSTRUCTIONS.md` — documents manual DB migration steps (`migrate dev`, `db push`, `migrate deploy`).

## Architecture and conventions

### Build stages

1. **Install** — `npm ci` (lockfile-driven, used in CI).
2. **Generate Prisma client** — `npx prisma generate` (run before typecheck so generated types exist).
3. **Typecheck** — `npx tsc --noEmit` (strict mode, no emit).
4. **Lint** — `npm run lint` → `eslint`.
5. **Test** — `npm test` → `vitest run` over `tests/**/*.test.ts`.
6. **Build** — `npm run build` → `next build` (production bundle).
7. **Audit** — `npm audit --audit-level=high`.

### Environment requirements

The production build requires at least `DATABASE_URL` and `JWT_SECRET` (the CI job sets both as env vars). The app reads `DATABASE_URL` from the environment via `env("DATABASE_URL")` in `schema.prisma`.

### Database lifecycle

- Development: `npx prisma migrate dev --name <name>` (creates migration file + applies it).
- Quick local sync: `npx prisma db push` (no migration file).
- Production apply: `npx prisma migrate deploy` (applies pending migrations against the live DB).
- Client regeneration: `npx prisma generate` (required after schema changes).

Migrations are versioned under `prisma/migrations/<timestamp>_<slug>/` with a `migration_lock.toml`.

### CI pipeline (`.github/workflows/ci.yml`)

- Trigger: push or pull_request on `master` and `main`.
- Runner: `ubuntu-latest`, Node 22 with npm cache.
- Job `verify` runs all seven steps above in order.
- Permissions: `contents: read` only.

### No containerization

There is no `Dockerfile`, `docker-compose.yml`, or `Makefile` in the repository. Deployment instructions reference running `npx prisma migrate deploy` manually and rely on an external host that can execute Node/Prisma commands.

## Conventions and constraints

- **Scripts are the entry points** — all tooling is invoked through `package.json` scripts (`dev`, `build`, `start`, `lint`, `test`, `test:watch`).
- **CI enforces the full chain** — `ci.yml` runs `tsc --noEmit`, `eslint`, `vitest run`, `next build`, and `npm audit --audit-level=high`; any failure fails the pipeline.
- **Prisma client must be generated before typecheck** — the workflow explicitly runs `npx prisma generate` before `npx tsc --noEmit`.
- **Strict TypeScript** — `tsconfig.json` sets `strict: true`, `noEmit: true`, `isolatedModules: true`, `moduleResolution: bundler`.
- **Path aliases** — `@/*` maps to the repo root in both `tsconfig.json` and `vitest.config.ts`.
- **Test discovery** — Vitest includes only `tests/**/*.test.ts`.
- **ESLint ignores** — `.next/**`, `out/**`, `build/**`, `next-env.d.ts` are globally ignored.
- **Security headers** — `next.config.ts` applies HSTS, X-Frame-Options DENY, X-Content-Type-Options nosniff, Referrer-Policy strict-origin-when-cross-origin, Permissions-Policy disabling camera/microphone/geolocation, and a permissive-but-restricted CSP.
- **Image remote allowlist** — only `https://res.cloudinary.com` is permitted for `next/image`.
- **Node version** — CI pins Node 22 via `actions/setup-node`.
- **Dependency lock** — CI uses `npm ci` (requires `package-lock.json`, which is present).
- **Production build env vars** — `DATABASE_URL` and `JWT_SECRET` must be set for `next build` to succeed.