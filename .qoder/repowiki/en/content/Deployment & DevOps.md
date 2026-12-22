# Deployment & DevOps

<cite>
**Referenced Files in This Document**
- [next.config.ts](file://next.config.ts)
- [package.json](file://package.json)
- [.github/workflows/ci.yml](file://.github/workflows/ci.yml)
- [.github/dependabot.yml](file://.github/dependabot.yml)
- [env.example](file://env.example)
- [lib/config/env.ts](file://lib/config/env.ts)
- [lib/prisma.ts](file://lib/prisma.ts)
- [prisma/schema.prisma](file://prisma/schema.prisma)
- [DEPLOYMENT_INSTRUCTIONS.md](file://DEPLOYMENT_INSTRUCTIONS.md)
- [lib/http/rate-limit.ts](file://lib/http/rate-limit.ts)
- [docs/SECURITY.md](file://docs/SECURITY.md)
</cite>

## Table of Contents
1. [Introduction](#introduction)
2. [Project Structure](#project-structure)
3. [Core Components](#core-components)
4. [Architecture Overview](#architecture-overview)
5. [Detailed Component Analysis](#detailed-component-analysis)
6. [Dependency Analysis](#dependency-analysis)
7. [Performance Considerations](#performance-considerations)
8. [Troubleshooting Guide](#troubleshooting-guide)
9. [Conclusion](#conclusion)
10. [Appendices](#appendices)

## Introduction
This document provides comprehensive deployment and DevOps guidance for the Unimarket platform. It covers production build configuration, environment management, CI/CD automation with GitHub Actions, database migration strategies using SQLite for simplified deployments, monitoring and maintenance practices, scaling and CDN considerations, and dependency management via Dependabot. The goal is to enable reliable, secure, and scalable deployments across development, staging, and production environments with a streamlined SQLite-only database approach that eliminates complex server setup requirements.

## Project Structure
The project uses a Next.js application with Prisma for data modeling and migrations configured for SQLite. Configuration and security headers are centralized in the Next config, while environment variables are validated through a central module. CI/CD is automated using GitHub Actions, and dependency updates are managed by Dependabot. The SQLite-only approach simplifies deployment by eliminating the need for separate database server installation and complex migration history management.

```mermaid
graph TB
A["GitHub Repository"] --> B["GitHub Actions CI"]
B --> C["Install Dependencies<br/>npm ci"]
C --> D["Generate Prisma Client"]
D --> E["TypeScript Typecheck"]
E --> F["ESLint Lint"]
F --> G["Unit Tests"]
G --> H["Production Build"]
H --> I["Dependency Audit"]
I --> J["Deploy Artifacts"]
K["Dependabot"] --> A
L["Environment Variables"] --> M["Next.js Runtime"]
M --> N["Prisma Client (SQLite)"]
O["Security Headers"] --> M
P["SQLite Database File"] --> N
```

**Diagram sources**
- [.github/workflows/ci.yml:1-50](file://.github/workflows/ci.yml#L1-L50)
- [package.json:5-12](file://package.json#L5-L12)
- [lib/config/env.ts:17-84](file://lib/config/env.ts#L17-L84)
- [next.config.ts:44-61](file://next.config.ts#L44-L61)
- [prisma/schema.prisma:5-8](file://prisma/schema.prisma#L5-L8)

**Section sources**
- [package.json:1-49](file://package.json#L1-L49)
- [.github/workflows/ci.yml:1-50](file://.github/workflows/ci.yml#L1-L50)
- [.github/dependabot.yml:1-14](file://.github/dependabot.yml#L1-L14)
- [prisma/schema.prisma:1-108](file://prisma/schema.prisma#L1-L108)

## Core Components
- Next.js build and runtime configuration including security headers and image remote patterns.
- Centralized environment variable access with fail-closed validation for secrets.
- Prisma client singleton with SQLite database connection optimized for development vs production logging.
- GitHub Actions workflow for typechecking, linting, testing, building, and auditing.
- Dependabot configuration for npm and GitHub Actions updates.
- SQLite database configuration for simplified deployment without external database servers.

Key responsibilities:
- Security headers and CSP are enforced at the Next.js layer.
- Environment variables are validated at startup to prevent misconfiguration.
- Database client is optimized for development vs production logging behavior with SQLite.
- CI pipeline ensures code quality and buildability before deployment.
- SQLite database file management eliminates complex server setup requirements.

**Section sources**
- [next.config.ts:1-64](file://next.config.ts#L1-L64)
- [lib/config/env.ts:1-130](file://lib/config/env.ts#L1-L130)
- [lib/prisma.ts:1-18](file://lib/prisma.ts#L1-L18)
- [.github/workflows/ci.yml:1-50](file://.github/workflows/ci.yml#L1-L50)
- [.github/dependabot.yml:1-14](file://.github/dependabot.yml#L1-L14)
- [prisma/schema.prisma:5-8](file://prisma/schema.prisma#L5-L8)

## Architecture Overview
The deployment architecture integrates CI/CD, environment management, and runtime security with a simplified SQLite database approach.

```mermaid
sequenceDiagram
participant Dev as "Developer"
participant GH as "GitHub"
participant CI as "GitHub Actions"
participant Build as "Build Pipeline"
participant Env as "Environment Config"
participant App as "Next.js App"
participant DB as "SQLite Database"
Dev->>GH : Push to master/main or open PR
GH->>CI : Trigger workflow
CI->>Build : Install deps, generate Prisma client
Build->>Env : Load env vars (fail-closed)
Build->>App : Run typecheck, lint, tests, build
Build-->>CI : Success/Failure
CI-->>GH : Status checks
Note over Env,DB : Production requires JWT_SECRET,<br/>service keys, and SQLite DATABASE_URL
```

**Diagram sources**
- [.github/workflows/ci.yml:1-50](file://.github/workflows/ci.yml#L1-L50)
- [lib/config/env.ts:17-84](file://lib/config/env.ts#L17-L84)
- [lib/prisma.ts:1-18](file://lib/prisma.ts#L1-L18)
- [prisma/schema.prisma:5-8](file://prisma/schema.prisma#L5-L8)

## Detailed Component Analysis

### Next.js Build Configuration and Security Headers
- Security headers are applied globally via Next.js headers configuration, including HSTS, X-Frame-Options, X-Content-Type-Options, Referrer-Policy, Permissions-Policy, and a restrictive Content-Security-Policy.
- Image optimization allows remote images from Cloudinary.
- These settings ensure baseline security posture for all routes.

```mermaid
flowchart TD
Start(["Request"]) --> ApplyHeaders["Apply Security Headers"]
ApplyHeaders --> CSP{"CSP Rules Match?"}
CSP --> |Yes| Serve["Serve Response"]
CSP --> |No| Block["Block Resource"]
Serve --> End(["Response"])
Block --> End
```

**Diagram sources**
- [next.config.ts:3-42](file://next.config.ts#L3-L42)
- [next.config.ts:44-61](file://next.config.ts#L44-L61)

**Section sources**
- [next.config.ts:1-64](file://next.config.ts#L1-L64)
- [docs/SECURITY.md:53-63](file://docs/SECURITY.md#L53-L63)

### Environment Variable Management
- Centralized environment access enforces required secrets and provides safe defaults for optional values.
- Critical secrets like JWT_SECRET are required; missing values cause startup failures to prevent insecure operation.
- Optional services (Cloudinary, VAPID, Resend, OpenAI/Gemini, Upstash Redis) are conditionally configured based on presence of credentials.
- SQLite database URL is configured as a relative path for simplified deployment.

```mermaid
flowchart TD
Init(["App Startup"]) --> Validate["Validate Required Env Vars"]
Validate --> Missing{"Missing Secret?"}
Missing --> |Yes| Fail["Throw Error (Fail-Closed)"]
Missing --> |No| Configure["Configure Services (Optional)"]
Configure --> Ready(["Runtime Ready"])
```

**Diagram sources**
- [lib/config/env.ts:5-15](file://lib/config/env.ts#L5-L15)
- [lib/config/env.ts:17-130](file://lib/config/env.ts#L17-L130)

**Section sources**
- [lib/config/env.ts:1-130](file://lib/config/env.ts#L1-L130)
- [env.example:1-51](file://env.example#L1-L51)

### Prisma Client and SQLite Database Strategy
- The Prisma client is instantiated as a singleton in non-production to avoid connection pool exhaustion.
- Query logging is restricted to development, ensuring sensitive payloads are not leaked in production.
- SQLite database provider is configured for simplified deployment without external database servers.
- Database file path is relative to the prisma directory for easy management.

```mermaid
classDiagram
class PrismaClient {
+log(level)
}
class PrismaSingleton {
-globalForPrisma
+prisma
}
class SQLiteConfig {
+provider = "sqlite"
+url = "file : ./dev.db"
}
PrismaSingleton --> PrismaClient : "instantiates once per process"
SQLiteConfig --> PrismaClient : "configures SQLite provider"
```

**Diagram sources**
- [lib/prisma.ts:1-18](file://lib/prisma.ts#L1-L18)
- [prisma/schema.prisma:5-8](file://prisma/schema.prisma#L5-L8)

**Section sources**
- [lib/prisma.ts:1-18](file://lib/prisma.ts#L1-L18)
- [prisma/schema.prisma:1-108](file://prisma/schema.prisma#L1-L108)

### CI/CD Pipeline with GitHub Actions
- The workflow triggers on push to master/main and on pull requests.
- Steps include checkout, Node setup, dependency install, Prisma client generation, TypeScript typecheck, ESLint, unit tests, production build, and dependency audit.
- Secrets and placeholders are provided for build-time environment variables.

```mermaid
sequenceDiagram
participant Repo as "Repository"
participant Actions as "GitHub Actions"
participant Node as "Node Environment"
participant Prisma as "Prisma CLI"
participant Test as "Test Runner"
participant Build as "Next Build"
participant Audit as "npm audit"
Repo->>Actions : Push / PR
Actions->>Node : Setup Node 22, cache npm
Actions->>Node : npm ci
Actions->>Prisma : npx prisma generate
Actions->>Node : tsc --noEmit
Actions->>Node : npm run lint
Actions->>Test : npm test
Actions->>Build : npm run build (with env)
Actions->>Audit : npm audit --audit-level=high
Actions-->>Repo : Status check result
```

**Diagram sources**
- [.github/workflows/ci.yml:1-50](file://.github/workflows/ci.yml#L1-L50)
- [package.json:5-12](file://package.json#L5-L12)

**Section sources**
- [.github/workflows/ci.yml:1-50](file://.github/workflows/ci.yml#L1-L50)
- [package.json:1-49](file://package.json#L1-L49)

### Dependency Management with Dependabot
- Dependabot monitors npm packages and GitHub Actions weekly, opening up to five PRs at a time.
- This ensures timely updates for dependencies and actions without overwhelming maintainers.

```mermaid
flowchart TD
Schedule["Weekly Schedule"] --> Scan["Scan npm & GitHub Actions"]
Scan --> CreatePR["Create Update PRs (limit 5)"]
CreatePR --> Review["Review & Merge"]
Review --> Update["Update Lockfile & Workflow"]
```

**Diagram sources**
- [.github/dependabot.yml:1-14](file://.github/dependabot.yml#L1-L14)

**Section sources**
- [.github/dependabot.yml:1-14](file://.github/dependabot.yml#L1-L14)

### Rate Limiting and Distributed Backing
- In-memory sliding-window rate limiting is used by default.
- When Upstash Redis REST is configured, distributed rate limiting is used with graceful fallback to in-memory limiter on transient failures.

```mermaid
flowchart TD
Request(["Incoming Request"]) --> CheckRedis{"Upstash Redis Configured?"}
CheckRedis --> |Yes| UseRedis["Use Upstash Redis Pipeline"]
CheckRedis --> |No| UseMemory["Use In-Memory Sliding Window"]
UseRedis --> Success{"Within Limit?"}
Success --> |Yes| Allow["Allow Request"]
Success --> |No| Reject["Reject with Retry-After"]
UseMemory --> Allow
```

**Diagram sources**
- [lib/http/rate-limit.ts:78-126](file://lib/http/rate-limit.ts#L78-L126)

**Section sources**
- [lib/http/rate-limit.ts:1-42](file://lib/http/rate-limit.ts#L1-L42)
- [lib/http/rate-limit.ts:78-126](file://lib/http/rate-limit.ts#L78-L126)

### Database Migration Strategies for Zero-Downtime
- Use Prisma migrations to evolve schema safely with SQLite.
- Development: create and apply migrations locally using SQLite database file.
- Staging/Production: deploy migrations after code changes to ensure compatibility.
- SQLite eliminates the need for complex migration history management and separate database server installation.
- Rollback procedures are documented for reverting both Git and database changes when necessary.

```mermaid
flowchart TD
Dev["Develop Changes"] --> CreateMigration["Create Prisma Migration"]
CreateMigration --> ApplyDev["Apply in SQLite Dev DB"]
ApplyDev --> Verify["Verify Schema & Types"]
Verify --> Stage["Push to Git"]
Stage --> DeployStage["Deploy to Staging"]
DeployStage --> ApplyMigrations["Run migrate deploy"]
ApplyMigrations --> Prod["Deploy to Production"]
Prod --> Monitor["Monitor Logs & Metrics"]
```

**Diagram sources**
- [DEPLOYMENT_INSTRUCTIONS.md:26-60](file://DEPLOYMENT_INSTRUCTIONS.md#L26-L60)
- [DEPLOYMENT_INSTRUCTIONS.md:123-146](file://DEPLOYMENT_INSTRUCTIONS.md#L123-L146)
- [prisma/schema.prisma:5-8](file://prisma/schema.prisma#L5-L8)

**Section sources**
- [DEPLOYMENT_INSTRUCTIONS.md:26-60](file://DEPLOYMENT_INSTRUCTIONS.md#L26-L60)
- [DEPLOYMENT_INSTRUCTIONS.md:123-146](file://DEPLOYMENT_INSTRUCTIONS.md#L123-L146)
- [prisma/schema.prisma:1-108](file://prisma/schema.prisma#L1-L108)

## Dependency Analysis
The following diagram shows key runtime and build-time dependencies that impact deployment.

```mermaid
graph TB
Pkg["package.json"] --> Next["Next.js"]
Pkg --> Prisma["@prisma/client"]
Pkg --> Auth["jsonwebtoken"]
Pkg --> Crypto["bcryptjs"]
Pkg --> Media["cloudinary"]
Pkg --> Mail["resend"]
Pkg --> Push["web-push"]
Pkg --> AI["@ai-sdk/*", "ai"]
CI[".github/workflows/ci.yml"] --> Pkg
Dep[".github/dependabot.yml"] --> Pkg
SQLite["SQLite Provider"] --> Prisma
```

**Diagram sources**
- [package.json:13-47](file://package.json#L13-L47)
- [.github/workflows/ci.yml:1-50](file://.github/workflows/ci.yml#L1-L50)
- [.github/dependabot.yml:1-14](file://.github/dependabot.yml#L1-L14)
- [prisma/schema.prisma:5-8](file://prisma/schema.prisma#L5-L8)

**Section sources**
- [package.json:1-49](file://package.json#L1-L49)
- [.github/workflows/ci.yml:1-50](file://.github/workflows/ci.yml#L1-L50)
- [.github/dependabot.yml:1-14](file://.github/dependabot.yml#L1-L14)
- [prisma/schema.prisma:1-108](file://prisma/schema.prisma#L1-L108)

## Performance Considerations
- Enable HSTS and restrict permissions via security headers to reduce attack surface and improve browser caching behavior.
- Restrict CSP to 'self' and Cloudinary to minimize resource loading risks.
- Use Prisma query logging only in development to avoid overhead in production.
- Consider enabling distributed rate limiting with Upstash Redis for multi-instance deployments to protect endpoints under load.
- Optimize images by leveraging Next.js image optimization and Cloudinary remote patterns.
- SQLite database operations are optimized for single-file storage with no network overhead.

## Troubleshooting Guide
Common deployment issues and resolutions:
- Missing environment variables: The centralized env module throws errors for required secrets; ensure all required variables are set in your deployment target.
- SQLite database connectivity: Verify DATABASE_URL points to correct file path; confirm Prisma client generation succeeds in CI.
- Build failures: Ensure typecheck, lint, and tests pass; review CI logs for specific failures.
- CSP blocking resources: Adjust CSP rules if third-party assets are blocked; verify allowed hosts for images and scripts.
- Rate limiting rejections: If using Upstash Redis, validate URL and token; fallback to in-memory limiter on transient failures.
- Database file permissions: Ensure write permissions for SQLite database file in deployment directory.

Operational checks:
- Confirm security headers are present in responses.
- Validate that Prisma client is generated and types are correct.
- Review audit results from npm audit in CI.
- Verify SQLite database file exists and is accessible.

**Section sources**
- [lib/config/env.ts:5-15](file://lib/config/env.ts#L5-L15)
- [lib/prisma.ts:1-18](file://lib/prisma.ts#L1-L18)
- [next.config.ts:3-42](file://next.config.ts#L3-L42)
- [.github/workflows/ci.yml:33-49](file://.github/workflows/ci.yml#L33-L49)
- [lib/http/rate-limit.ts:78-126](file://lib/http/rate-limit.ts#L78-L126)
- [prisma/schema.prisma:5-8](file://prisma/schema.prisma#L5-L8)

## Conclusion
Unimarket's deployment strategy centers on strict environment validation, robust CI/CD automation, strong security headers, and a simplified SQLite-only database approach. With Prisma migrations and Dependabot, teams can evolve the schema safely and keep dependencies current. The SQLite database eliminates complex server setup requirements while maintaining full functionality. For production, configure all required secrets, enable distributed rate limiting where appropriate, and monitor builds and audits in CI to maintain reliability and security.

## Appendices

### Environment Configuration Targets
- Development: Local .env with SQLite DATABASE_URL pointing to local file, JWT_SECRET, and optional service keys.
- Staging: Separate environment with staging-specific URLs and keys; run migrate deploy before release.
- Production: Enforce all required secrets, HSTS, CSP, consider Upstash Redis for distributed rate limiting, and ensure SQLite database file has proper permissions.

**Section sources**
- [env.example:1-51](file://env.example#L1-L51)
- [lib/config/env.ts:17-130](file://lib/config/env.ts#L17-L130)

### Monitoring and Maintenance Strategies
- Error tracking: Centralize error logs in services and API handlers; use structured logging for actionable insights.
- Performance monitoring: Track build times, CI duration, and runtime metrics; leverage Next.js performance features.
- Log aggregation: Aggregate server logs and Prisma logs in development; restrict production logs to errors.
- Database maintenance: Regular SQLite database backups and file integrity checks.

### Scaling, Load Balancing, and CDN
- Scale horizontally behind a load balancer; ensure stateless sessions and distributed rate limiting via Upstash Redis.
- Use a CDN for static assets; configure Next.js image optimization and allowlist Cloudinary domains.
- Keep security headers consistent across edge and origin servers.
- SQLite database file should be shared or replicated across instances for horizontal scaling.

### SQLite Database Management
- Database file location: Relative path specified in DATABASE_URL (e.g., `file:./dev.db`)
- Backup strategy: Copy the SQLite database file for backup purposes
- Migration handling: Use `npx prisma migrate deploy` for production deployments
- File permissions: Ensure read/write permissions for the deployment user
- No external server required: Eliminates database server installation and configuration complexity