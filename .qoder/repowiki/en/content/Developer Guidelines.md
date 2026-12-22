# Developer Guidelines

<cite>
**Referenced Files in This Document**
- [README.md](file://README.md)
- [package.json](file://package.json)
- [tsconfig.json](file://tsconfig.json)
- [eslint.config.mjs](file://eslint.config.mjs)
- [.github/workflows/ci.yml](file://.github/workflows/ci.yml)
- [.github/dependabot.yml](file://.github/dependabot.yml)
- [next.config.ts](file://next.config.ts)
- [vitest.config.ts](file://vitest.config.ts)
- [lib/prisma.ts](file://lib/prisma.ts)
- [proxy.ts](file://proxy.ts)
- [docs/API.md](file://docs/API.md)
- [docs/ARCHITECTURE.md](file://docs/ARCHITECTURE.md)
- [docs/SECURITY.md](file://docs/SECURITY.md)
</cite>

## Table of Contents
1. Introduction
2. Project Structure
3. Core Components
4. Architecture Overview
5. Detailed Component Analysis
6. Dependency Analysis
7. Performance Considerations
8. Troubleshooting Guide
9. Conclusion
10. Appendices

## Introduction
This document provides comprehensive developer guidelines for contributing to the Unimarket project. It covers code standards, development workflow, TypeScript configuration, ESLint rules, Git and pull request process, code review standards, environment setup, coding conventions, documentation practices, testing guidance, and a contribution checklist with common pitfalls. The goal is to help contributors write safe, maintainable, and high-quality code that aligns with the platform’s architecture and security posture.

## Project Structure
Unimarket follows a layered architecture with clear separation of concerns:
- App Router pages and thin HTTP controllers under app/
- Reusable UI components and providers under components/
- Domain services and infrastructure under lib/
- Database schema and migrations under prisma/
- Documentation under docs/
- Tests under tests/

```mermaid
graph TB
subgraph "Browser / PWA"
B["Client"]
end
subgraph "Next.js Runtime"
P["proxy.ts<br/>Route protection"]
A["app/api/**/route.ts<br/>Thin controllers"]
V["app/**/page.tsx<br/>React views"]
end
subgraph "Domain Services"
S1["lib/services/*"]
H["lib/http/*"]
AU["lib/auth/*"]
C["lib/config/*"]
PR["lib/prisma.ts"]
end
B --> P
B --> V
P --> V
V --> A
A --> H
A --> AU
A --> S1
S1 --> PR
```

**Diagram sources**
- [proxy.ts:1-63](file://proxy.ts#L1-L63)
- [docs/ARCHITECTURE.md:23-51](file://docs/ARCHITECTURE.md#L23-L51)

**Section sources**
- [README.md:18-48](file://README.md#L18-L48)
- [docs/ARCHITECTURE.md:1-21](file://docs/ARCHITECTURE.md#L1-L21)

## Core Components
Key building blocks that shape development standards:
- Route protection and session verification via Next.js middleware proxy
- Thin API route handlers delegating to domain services
- Centralized Prisma client singleton
- Security headers and image remote patterns configured in Next config
- Type-safe environment access and validation schemas (Zod) used across services
- CI pipeline enforcing typecheck, lint, tests, build, and audit

Practical implications for contributors:
- Keep API routes small: parse input, enforce auth/rate limits, call services, serialize responses.
- Put business logic in lib/services/*.ts; avoid SQL/Prisma calls directly inside route handlers.
- Use Zod schemas from lib/validation/* for all inputs.
- Rely on lib/http utilities for errors, responses, and rate limiting.
- Access DB only through lib/prisma.ts singleton.

**Section sources**
- [proxy.ts:1-63](file://proxy.ts#L1-L63)
- [lib/prisma.ts:1-18](file://lib/prisma.ts#L1-L18)
- [next.config.ts:1-64](file://next.config.ts#L1-L64)
- [docs/ARCHITECTURE.md:55-68](file://docs/ARCHITECTURE.md#L55-L68)

## Architecture Overview
The system enforces strict layering and defense-in-depth:
- Browser/PWA requests are intercepted by proxy.ts for protected routes before rendering.
- API routes validate and delegate to services; services coordinate external integrations and database operations.
- Security headers and CSP are applied globally via next.config.ts.
- CI validates types, lints, runs tests, builds, and audits dependencies.

```mermaid
sequenceDiagram
participant Client as "Browser"
participant Proxy as "proxy.ts"
participant Page as "app/**/page.tsx"
participant API as "app/api/**/route.ts"
participant Service as "lib/services/*.ts"
participant DB as "lib/prisma.ts"
Client->>Proxy : Request to protected route
Proxy->>Proxy : Verify JWT via edge-jwt
alt Authenticated
Proxy-->>Page : Render page
Page->>API : Call API endpoint
API->>Service : Invoke service method
Service->>DB : Query/Update data
DB-->>Service : Result
Service-->>API : Business result
API-->>Client : JSON response
else Not authenticated
Proxy-->>Client : Redirect to login
end
```

**Diagram sources**
- [proxy.ts:1-63](file://proxy.ts#L1-L63)
- [docs/ARCHITECTURE.md:72-81](file://docs/ARCHITECTURE.md#L72-L81)

## Detailed Component Analysis

### TypeScript Configuration and Compilation
- Strict mode enabled for safer typing.
- Target ES2017 with modern module resolution.
- JSX set to react-jsx for React 19.
- Path alias @ maps to repository root for consistent imports.
- Incremental compilation enabled; noEmit true for type-only checks.

Contributor guidance:
- Always use @/* imports for internal modules.
- Run npx tsc --noEmit locally to catch type issues early.
- Keep libraries and types aligned with package.json versions.

**Section sources**
- [tsconfig.json:1-35](file://tsconfig.json#L1-L35)
- [package.json:1-49](file://package.json#L1-L49)

### ESLint Rules and Code Formatting
- ESLint uses Next.js core web vitals and TypeScript configs.
- Global ignores include .next, out, build, and generated files.
- Linting is executed in CI and via npm run lint.

Contributor guidance:
- Run npm run lint before committing.
- Do not disable rules without justification; prefer fixing violations.
- Formatting tooling is not defined here; ensure editor settings match team preferences.

**Section sources**
- [eslint.config.mjs:1-19](file://eslint.config.mjs#L1-L19)
- [package.json:1-49](file://package.json#L1-L49)

### Git Workflow, Branching, and Pull Requests
- CI triggers on push and pull_request to master/main.
- Dependabot schedules weekly updates for npm and GitHub Actions.

Recommended workflow:
- Create feature branches from main (e.g., feat/<short-description>).
- Keep commits focused and descriptive.
- Open pull requests against main; ensure CI passes.
- Squash and rebase when requested by reviewers.

Quality gates enforced by CI:
- Install dependencies, generate Prisma client, typecheck, lint, unit/service tests, production build, and dependency audit.

**Section sources**
- [.github/workflows/ci.yml:1-50](file://.github/workflows/ci.yml#L1-L50)
- [.github/dependabot.yml:1-14](file://.github/dependabot.yml#L1-L14)

### Development Environment Setup
- Node.js 22 is used in CI; install matching version locally.
- Install dependencies, configure .env from env.example, generate Prisma client, and apply migrations.
- Start dev server and verify typecheck, lint, and build.

IDE recommendations:
- VS Code with TypeScript, ESLint, Tailwind CSS IntelliSense, and Prettier extensions.
- Configure workspace to respect tsconfig paths (@/*).
- Enable inline error reporting and format-on-save aligned with ESLint.

Debugging tips:
- Use browser DevTools for client-side debugging.
- For API routes, inspect logs and ensure secrets are present in .env.
- Use Prisma query logging in development via lib/prisma.ts configuration.

**Section sources**
- [README.md:63-96](file://README.md#L63-L96)
- [.github/workflows/ci.yml:21-31](file://.github/workflows/ci.yml#L21-L31)
- [lib/prisma.ts:1-18](file://lib/prisma.ts#L1-L18)

### Coding Conventions

#### React Components
- Favor functional components with hooks.
- Keep UI atoms in components/ui/*; domain components in feature folders.
- Avoid dangerouslySetInnerHTML; render text safely.
- Use providers for shared state (e.g., AuthProvider).

#### API Routes
- Keep route handlers thin: parse, validate, authorize, call service, serialize.
- Use Zod schemas from lib/validation/* for all inputs.
- Return standardized JSON responses using lib/http utilities.
- Enforce rate limiting and authentication where required.

#### Service Modules
- Encapsulate business logic in lib/services/*.ts.
- Use transactions for multi-step writes.
- Coordinate external integrations (Cloudinary, Resend, Web Push) within services.

#### Database Queries
- Access DB exclusively via lib/prisma.ts singleton.
- Prefer explicit selects and filters; avoid exposing sensitive fields.
- Follow referential integrity and delete ordering documented in architecture.

**Section sources**
- [docs/ARCHITECTURE.md:9-21](file://docs/ARCHITECTURE.md#L9-L21)
- [docs/SECURITY.md:28-34](file://docs/SECURITY.md#L28-L34)
- [docs/SECURITY.md:37-42](file://docs/SECURITY.md#L37-L42)
- [docs/ARCHITECTURE.md:79-81](file://docs/ARCHITECTURE.md#L79-L81)

### Writing Documentation
- Update docs/API.md when adding or changing endpoints.
- Reflect architectural changes in docs/ARCHITECTURE.md.
- Include threat model impacts in docs/SECURITY.md when modifying security-sensitive flows.

**Section sources**
- [docs/API.md:1-11](file://docs/API.md#L1-L11)
- [docs/ARCHITECTURE.md:1-7](file://docs/ARCHITECTURE.md#L1-L7)
- [docs/SECURITY.md:1-5](file://docs/SECURITY.md#L1-L5)

### Testing Guidelines
- Place tests under tests/*.test.ts.
- Vitest is configured for node environment with path alias @ resolved.
- Run npm test to execute suite; use npm run test:watch during development.

Best practices:
- Test service functions and validation schemas.
- Mock external dependencies (email, push, media).
- Cover error paths and boundary conditions.

**Section sources**
- [vitest.config.ts:1-15](file://vitest.config.ts#L1-L15)
- [package.json:1-49](file://package.json#L1-L49)

### Contribution Checklist
- [ ] Feature branch created from main with a descriptive name.
- [ ] Changes follow layering: thin routes, services for logic, schemas for validation.
- [ ] TypeScript compiles with npx tsc --noEmit.
- [ ] ESLint passes with npm run lint.
- [ ] Unit/service tests added or updated and pass with npm test.
- [ ] Production build succeeds with npm run build.
- [ ] API documentation updated if endpoints changed.
- [ ] Security considerations reviewed (auth, authorization, input validation, file upload).
- [ ] No secrets committed; .env excluded from repo.
- [ ] Commit messages are clear and concise; PR includes rationale and screenshots if UI changes.

### Common Pitfalls to Avoid
- Placing business logic or Prisma queries directly in API routes.
- Using localStorage for tokens; rely on HttpOnly cookies and edge verification.
- Disabling or bypassing Zod validation.
- Exposing sensitive fields (passwords, emails) in public endpoints.
- Ignoring rate limiting on sensitive endpoints.
- Uploading files without MIME and magic bytes validation.
- Skipping migration steps or generating client after schema changes.
- Failing to update API or architecture documentation.

**Section sources**
- [docs/SECURITY.md:7-15](file://docs/SECURITY.md#L7-L15)
- [docs/SECURITY.md:18-25](file://docs/SECURITY.md#L18-L25)
- [docs/SECURITY.md:28-42](file://docs/SECURITY.md#L28-L42)
- [docs/ARCHITECTURE.md:72-81](file://docs/ARCHITECTURE.md#L72-L81)

## Dependency Analysis
High-level dependency relationships:
- proxy.ts depends on edge JWT verification and sets redirect behavior.
- API routes depend on lib/http, lib/auth, and lib/services.
- Services depend on lib/prisma and external integrations.
- next.config.ts applies global security headers and image remote patterns.
- CI orchestrates typecheck, lint, tests, build, and audit.

```mermaid
graph LR
Proxy["proxy.ts"] --> EdgeJWT["lib/auth/edge-jwt.ts"]
API["app/api/**/route.ts"] --> HTTP["lib/http/*"]
API --> Auth["lib/auth/*"]
API --> Services["lib/services/*"]
Services --> Prisma["lib/prisma.ts"]
NextCfg["next.config.ts"] --> Headers["Security Headers"]
CI[".github/workflows/ci.yml"] --> Build["npm run build"]
CI --> Lint["npm run lint"]
CI --> Type["npx tsc --noEmit"]
CI --> Test["npm test"]
```

**Diagram sources**
- [proxy.ts:1-63](file://proxy.ts#L1-L63)
- [next.config.ts:1-64](file://next.config.ts#L1-L64)
- [.github/workflows/ci.yml:1-50](file://.github/workflows/ci.yml#L1-L50)

**Section sources**
- [docs/ARCHITECTURE.md:23-51](file://docs/ARCHITECTURE.md#L23-L51)
- [.github/workflows/ci.yml:1-50](file://.github/workflows/ci.yml#L1-L50)

## Performance Considerations
- Use the Prisma singleton to prevent connection pool exhaustion in development.
- Keep API routes thin to minimize overhead; offload work to services.
- Apply rate limiting on sensitive endpoints to protect resources.
- Leverage incremental compilation and type-only checks for faster feedback loops.
- Optimize images via Cloudinary and restrict remote patterns in next.config.ts.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- Missing secrets cause fail-closed authentication; ensure JWT_SECRET and other variables are set in .env.
- Prisma client generation required before running migrations or tests.
- Lint failures indicate rule violations; fix them rather than disabling rules.
- Build failures often stem from type errors; run npx tsc --noEmit to locate issues.
- Rate-limited responses indicate abuse or misconfiguration; verify limits and retry-after headers.

**Section sources**
- [docs/SECURITY.md:9-11](file://docs/SECURITY.md#L9-L11)
- [lib/prisma.ts:1-18](file://lib/prisma.ts#L1-L18)
- [.github/workflows/ci.yml:33-46](file://.github/workflows/ci.yml#L33-L46)

## Conclusion
By adhering to these guidelines—strict TypeScript, disciplined ESLint usage, layered architecture, robust security practices, and rigorous CI gates—contributors can extend Unimarket safely and efficiently. Focus on thin controllers, cohesive services, validated inputs, and comprehensive tests to maintain quality and reliability.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### API Endpoints Reference
- Authentication, profile, marketplace, chat, orders, reports, and notifications endpoints are documented in docs/API.md.
- Standard error envelope includes error, message, and code fields.

**Section sources**
- [docs/API.md:1-11](file://docs/API.md#L1-L11)
- [docs/API.md:15-87](file://docs/API.md#L15-L87)