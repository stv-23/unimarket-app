---
kind: dependency_management
name: npm + Lockfile + Dependabot for Dependency Management
category: dependency_management
scope:
    - '**'
source_files:
    - package.json
    - package-lock.json
    - .github/dependabot.yml
---

## System / Approach

The repository uses **npm** as the single package manager for all JavaScript/TypeScript dependencies. There is no `yarn.lock`, `pnpm-lock.yaml`, or `bun.lock` present — only `package.json` and `package-lock.json` at the repository root, which together form a standard npm v2 lockfile-based dependency graph.

There is no vendoring of third-party packages (no `vendor/`, `node_modules` committed, or private registry overrides in `.npmrc`). All runtime and dev dependencies are resolved from the public npm registry via the lockfile.

## Key Files

- `package.json` — declares the project (`name: "unimarket"`, `private: true`) with two dependency groups:
  - `dependencies`: runtime libraries including Next.js (`next ^16.0.7`), React 19 (`react`, `react-dom`), Prisma client (`@prisma/client ^6.19.0`), AI SDKs (`@ai-sdk/google`, `@ai-sdk/openai`, `@ai-sdk/react`, `ai`), authentication/crypto (`bcryptjs`, `jsonwebtoken`), storage (`cloudinary`), email (`resend`), push notifications (`web-push`), validation (`zod`), cookies (`cookie`), and env loading (`dotenv`).
  - `devDependencies`: tooling including `eslint ^9` with `eslint-config-next`, `tailwindcss ^4` with `@tailwindcss/postcss`, `typescript ^5`, `vitest ^3.2.7`, `prisma ^6.19.0` (CLI), and type packages (`@types/*`).
  - Scripts expose `dev`, `build`, `start`, `lint`, `test`, `test:watch` — all wrapping Next.js, ESLint, and Vitest respectively.
- `package-lock.json` — the deterministic lockfile that pins exact transitive versions; it is committed to the repo (not ignored).
- `.github/dependabot.yml` — GitHub Dependabot configuration scanning both `npm` and `github-actions` ecosystems on a weekly schedule, limited to 5 open PRs per ecosystem.

## Architecture & Conventions

- **Single manifest**: All dependencies are declared in one root `package.json`; there are no workspaces, monorepo sub-packages, or nested manifests.
- **Version ranges over exact pins**: Every entry in `package.json` uses caret ranges (e.g. `^16.0.7`, `^6.19.0`, `^19`, `^4`, `^5`, `^3.2.7`). Exact versions are not specified in the manifest — they are materialized only in `package-lock.json`. This means `npm install` may resolve newer compatible versions unless the lockfile is consumed.
- **Dev vs runtime split**: Testing, linting, styling, and type-generation tooling live exclusively under `devDependencies`, keeping production bundles free of build-time packages.
- **No private registry / auth**: No `.npmrc`, `NPM_TOKEN`, or `GOPRIVATE`-style configuration exists; the project relies on the default public npm registry.
- **Automated updates**: Dependabot is configured to open weekly update PRs for both `npm` packages and GitHub Actions workflows, with an explicit cap of 5 open pull requests per ecosystem to avoid notification noise.

## Conventions & Constraints

- Dependencies are managed through npm with a committed `package-lock.json`; any change to `package.json` should be followed by regenerating the lockfile so CI and other developers get deterministic installs.
- Version bumps are expressed as caret ranges in `package.json`; exact pinning is delegated to the lockfile rather than the manifest.
- Only the root-level `package.json` is scanned by Dependabot (both `npm` and `github-actions` ecosystems point at `directory: "/"`), so adding new packages must happen at the top level — there is no workspace-aware scanning.
- The `private: true` field prevents accidental publishing of this package to the npm registry.