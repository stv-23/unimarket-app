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
- [.vercelignore](file://.vercelignore)
- [vercel.json](file://vercel.json)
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
This document provides comprehensive deployment and DevOps guidance for the Unimarket platform. It covers production build configuration, environment management, CI/CD automation with GitHub Actions, database migration strategies using PostgreSQL for production-ready deployments, monitoring and maintenance practices, scaling and CDN considerations, and dependency management via Dependabot. The goal is to enable reliable, secure, and scalable deployments across development, staging, and production environments with a robust PostgreSQL database approach that provides enterprise-grade reliability and performance.

## Project Structure
The project uses a Next.js application with Prisma for data modeling and migrations configured for PostgreSQL. Configuration and security headers are centralized in the Next config, while environment variables are validated through a central module. CI/CD is automated using GitHub Actions with PostgreSQL service containers, and dependency updates are managed by Dependabot. The PostgreSQL approach provides production-ready database capabilities with connection pooling, transaction support, and scalability features.

```mermaid
graph TB
A["GitHub Repository"] --> B["GitHub Actions CI"]
B --> C["PostgreSQL Service Container"]
C --> D["Install Dependencies<br/>npm ci"]
D --> E["Generate Prisma Client"]
E --> F["Apply Database Migrations<br/>npx prisma migrate deploy"]
F --> G["TypeScript Typecheck"]
G --> H["ESLint Lint"]
H --> I["Unit Tests"]
I --> J["Production Build"]
J --> K["Dependency Audit"]
K --> L["Deploy Artifacts"]
M["Dependabot"] --> A
N["Environment Variables"] --> O["Next.js Runtime"]
O --> P["Prisma Client (PostgreSQL)"]
Q["Security Headers"] --> O
R["PostgreSQL Database"] --> P
S[".vercelignore"] --> T["Production Build Filter"]
U["vercel.json"] --> V["Build Command"]
```

**Diagram sources**
- [.github/workflows/ci.yml:1-67](file://.github/workflows/ci.yml#L1-L67)
- [package.json:5-17](file://package.json#L5-L17)
- [lib/config/env.ts:17-130](file://lib/config/env.ts#L17-L130)
- [next.config.ts:60-83](file://next.config.ts#L60-L83)
- [prisma/schema.prisma:6-8](file://prisma/schema.prisma#L6-L8)
- [.vercelignore:1-16](file://.vercelignore#L1-L16)
- [vercel.json:1-4](file://vercel.json#L1-L4)

**Section sources**
- [package.json:1-64](file://package.json#L1-L64)
- [.github/workflows/ci.yml:1-67](file://.github/workflows/ci.yml#L1-L67)
- [.github/dependabot.yml:1-13](file://.github/dependabot.yml#L1-L13)
- [prisma/schema.prisma:1-108](file://prisma/schema.prisma#L1-L108)

## Core Components
- Next.js build and runtime configuration including security headers, image remote patterns, and server external packages for PostgreSQL modules.
- Centralized environment variable access with fail-closed validation for secrets and PostgreSQL connection strings.
- Prisma client singleton with PostgreSQL database connection optimized for development vs production logging and connection pooling.
- Enhanced GitHub Actions workflow with PostgreSQL service container, environment variables for database URL and JWT secret, plus automatic database migration deployment.
- Dependabot configuration for npm and GitHub Actions updates.
- PostgreSQL database configuration for production-ready deployments with connection pooling and transaction support.
- Vercel-specific ignore file and build configuration for production deployments.

Key responsibilities:
- Security headers and CSP are enforced at the Next.js layer.
- Environment variables are validated at startup to prevent misconfiguration.
- Database client is optimized for development vs production logging behavior with PostgreSQL.
- CI pipeline ensures code quality, builds successfully, and applies database migrations before deployment.
- PostgreSQL database provides enterprise-grade reliability with connection pooling and scalability.
- Native PostgreSQL packages are properly configured as server external packages for optimal performance.

**Section sources**
- [next.config.ts:1-83](file://next.config.ts#L1-L83)
- [lib/config/env.ts:1-130](file://lib/config/env.ts#L1-L130)
- [lib/prisma.ts:1-30](file://lib/prisma.ts#L1-L30)
- [.github/workflows/ci.yml:1-67](file://.github/workflows/ci.yml#L1-L67)
- [.github/dependabot.yml:1-13](file://.github/dependabot.yml#L1-L13)
- [prisma/schema.prisma:6-8](file://prisma/schema.prisma#L6-L8)
- [.vercelignore:1-16](file://.vercelignore#L1-L16)
- [vercel.json:1-4](file://vercel.json#L1-L4)

## Architecture Overview
The deployment architecture integrates CI/CD, environment management, and runtime security with a production-ready PostgreSQL database approach.

```mermaid
sequenceDiagram
participant Dev as "Developer"
participant GH as "GitHub"
participant CI as "GitHub Actions"
participant PG as "PostgreSQL Service"
participant Build as "Build Pipeline"
participant Env as "Environment Config"
participant App as "Next.js App"
Dev->>GH : Push to master/main or open PR
GH->>CI : Trigger workflow
CI->>PG : Start PostgreSQL 16 container
CI->>Build : Install deps, generate Prisma client
CI->>PG : Apply database migrations
Build->>Env : Load env vars (fail-closed)
Build->>App : Run typecheck, lint, tests, build
Build-->>CI : Success/Failure
CI-->>GH : Status checks
Note over Env,PG : Production requires JWT_SECRET,<br/>DATABASE_URL, DATABASE_URL_POOLED, service keys
```

**Diagram sources**
- [.github/workflows/ci.yml:1-67](file://.github/workflows/ci.yml#L1-L67)
- [lib/config/env.ts:17-130](file://lib/config/env.ts#L17-L130)
- [lib/prisma.ts:1-30](file://lib/prisma.ts#L1-L30)
- [prisma/schema.prisma:6-8](file://prisma/schema.prisma#L6-L8)

## Detailed Component Analysis

### Next.js Build Configuration and Security Headers
- Security headers are applied globally via Next.js headers configuration, including HSTS, X-Frame-Options, X-Content-Type-Options, Referrer-Policy, Permissions-Policy, Cross-Origin-Opener-Policy, and a restrictive Content-Security-Policy.
- Image optimization allows remote images from Cloudinary.
- Server external packages are configured for pg and @prisma/adapter-pg to optimize native module loading in serverless environments.
- These settings ensure baseline security posture and optimal performance for all routes.

```mermaid
flowchart TD
Start(["Request"]) --> ApplyHeaders["Apply Security Headers"]
ApplyHeaders --> ExternalPkgs["Load External Packages<br/>(pg, @prisma/adapter-pg)"]
ExternalPkgs --> CSP{"CSP Rules Match?"}
CSP --> |Yes| Serve["Serve Response"]
CSP --> |No| Block["Block Resource"]
Serve --> End(["Response"])
Block --> End
```

**Diagram sources**
- [next.config.ts:25-58](file://next.config.ts#L25-L58)
- [next.config.ts:60-83](file://next.config.ts#L60-L83)

**Section sources**
- [next.config.ts:1-83](file://next.config.ts#L1-L83)
- [docs/SECURITY.md:53-63](file://docs/SECURITY.md#L53-L63)

### Environment Variable Management
- Centralized environment access enforces required secrets and provides safe defaults for optional values.
- Critical secrets like JWT_SECRET are required; missing values cause startup failures to prevent insecure operation.
- Optional services (Cloudinary, VAPID, Resend, OpenAI/Gemini, Upstash Redis) are conditionally configured based on presence of credentials.
- PostgreSQL database URLs are configured with both direct connection (DATABASE_URL) and pooled connection (DATABASE_URL_POOLED) for optimal performance.

```mermaid
flowchart TD
Init(["App Startup"]) --> Validate["Validate Required Env Vars"]
Validate --> Missing{"Missing Secret?"}
Missing --> |Yes| Fail["Throw Error (Fail-Closed)"]
Missing --> |No| Configure["Configure Services (Optional)"]
Configure --> DBConfig["Setup PostgreSQL Connection"]
DBConfig --> Ready(["Runtime Ready"])
```

**Diagram sources**
- [lib/config/env.ts:5-15](file://lib/config/env.ts#L5-L15)
- [lib/config/env.ts:17-130](file://lib/config/env.ts#L17-L130)

**Section sources**
- [lib/config/env.ts:1-130](file://lib/config/env.ts#L1-L130)
- [env.example:1-52](file://env.example#L1-L52)

### Prisma Client and PostgreSQL Database Strategy
- The Prisma client is instantiated as a singleton in non-production to avoid connection pool exhaustion.
- Query logging is restricted to development, ensuring sensitive payloads are not leaked in production.
- PostgreSQL database provider is configured for production-ready deployments with full ACID compliance.
- Uses @prisma/adapter-pg for optimized PostgreSQL connections with connection pooling support.
- Supports both direct connection (DATABASE_URL) and pooled connection (DATABASE_URL_POOLED) for different deployment scenarios.

```mermaid
classDiagram
class PrismaClient {
+log(level)
}
class PrismaSingleton {
-globalForPrisma
+prisma
}
class PostgreSQLConfig {
+provider = "postgresql"
+url = "DATABASE_URL"
+pooledUrl = "DATABASE_URL_POOLED"
}
class PgAdapter {
+@prisma/adapter-pg
+connectionPooling
+transactionSupport
}
PrismaSingleton --> PrismaClient : "instantiates once per process"
PostgreSQLConfig --> PrismaClient : "configures PostgreSQL provider"
PgAdapter --> PrismaClient : "provides optimized adapter"
```

**Diagram sources**
- [lib/prisma.ts:1-30](file://lib/prisma.ts#L1-L30)
- [prisma/schema.prisma:6-8](file://prisma/schema.prisma#L6-L8)

**Section sources**
- [lib/prisma.ts:1-30](file://lib/prisma.ts#L1-L30)
- [prisma/schema.prisma:1-108](file://prisma/schema.prisma#L1-L108)

### Enhanced CI/CD Pipeline with GitHub Actions and PostgreSQL
- The workflow triggers on push to master/main and on pull requests.
- Includes PostgreSQL 16 service container with health checks and proper configuration.
- Steps include checkout, Node setup, dependency install, Prisma client generation, **database migration deployment**, TypeScript typecheck, ESLint, unit tests, production build, and dependency audit.
- Environment variables for DATABASE_URL and JWT_SECRET are provided directly in the workflow configuration.
- Database migrations are automatically applied during CI to ensure schema compatibility.

```mermaid
sequenceDiagram
participant Repo as "Repository"
participant Actions as "GitHub Actions"
participant PG as "PostgreSQL Service"
participant Node as "Node Environment"
participant Prisma as "Prisma CLI"
participant Test as "Test Runner"
participant Build as "Next Build"
participant Audit as "npm audit"
Repo->>Actions : Push / PR
Actions->>PG : Start PostgreSQL 16 container
Actions->>Node : Setup Node 22, cache npm
Actions->>Node : npm ci
Actions->>Prisma : npx prisma generate
Actions->>PG : npx prisma migrate deploy
Actions->>Node : tsc --noEmit
Actions->>Node : npm run lint
Actions->>Test : npm test
Actions->>Build : npm run build (with env)
Actions->>Audit : npm audit --audit-level=high
Actions-->>Repo : Status check result
```

**Diagram sources**
- [.github/workflows/ci.yml:1-67](file://.github/workflows/ci.yml#L1-L67)
- [package.json:5-17](file://package.json#L5-L17)

**Section sources**
- [.github/workflows/ci.yml:1-67](file://.github/workflows/ci.yml#L1-L67)
- [package.json:1-64](file://package.json#L1-L64)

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
- [.github/dependabot.yml:1-13](file://.github/dependabot.yml#L1-L13)

**Section sources**
- [.github/dependabot.yml:1-13](file://.github/dependabot.yml#L1-L13)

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
- Use Prisma migrations to evolve schema safely with PostgreSQL.
- Development: create and apply migrations locally using PostgreSQL database.
- Staging/Production: deploy migrations after code changes to ensure compatibility.
- **Enhanced**: CI pipeline automatically applies migrations using `npx prisma migrate deploy` to ensure schema consistency.
- PostgreSQL provides transaction support and rollback capabilities for safe migrations.
- Rollback procedures are documented for reverting both Git and database changes when necessary.

```mermaid
flowchart TD
Dev["Develop Changes"] --> CreateMigration["Create Prisma Migration"]
CreateMigration --> ApplyDev["Apply in PostgreSQL Dev DB"]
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
- [prisma/schema.prisma:6-8](file://prisma/schema.prisma#L6-L8)

**Section sources**
- [DEPLOYMENT_INSTRUCTIONS.md:26-60](file://DEPLOYMENT_INSTRUCTIONS.md#L26-L60)
- [DEPLOYMENT_INSTRUCTIONS.md:123-146](file://DEPLOYMENT_INSTRUCTIONS.md#L123-L146)
- [prisma/schema.prisma:1-108](file://prisma/schema.prisma#L1-L108)

### Vercel Production Deployment Configuration
- `vercel.json` file configures the build command to include database migrations and seeding before Next.js build.
- `.vercelignore` file excludes development artifacts, temporary files, and legacy SQLite files from production builds.
- Excludes `.vercel-tmp`, `.qoder`, `.vscode`, `.github`, `tests`, `docs`, documentation files, test configs, legacy SQLite database files (*.db, *.db-journal, *.db-wal, *.db-shm), and audit logs.
- Ensures clean production deployments without sensitive or unnecessary files.

**Section sources**
- [vercel.json:1-4](file://vercel.json#L1-L4)
- [.vercelignore:1-16](file://.vercelignore#L1-L16)

## Dependency Analysis
The following diagram shows key runtime and build-time dependencies that impact deployment.

```mermaid
graph TB
Pkg["package.json"] --> Next["Next.js"]
Pkg --> Prisma["@prisma/client"]
Pkg --> Adapter["@prisma/adapter-pg"]
Pkg --> Auth["jsonwebtoken"]
Pkg --> Crypto["bcryptjs"]
Pkg --> Media["cloudinary"]
Pkg --> Mail["resend"]
Pkg --> Push["web-push"]
Pkg --> AI["@ai-sdk/*", "ai"]
Pkg --> PG["pg"]
CI[".github/workflows/ci.yml"] --> Pkg
Dep[".github/dependabot.yml"] --> Pkg
PostgreSQL["PostgreSQL Provider"] --> Prisma
Native["pg"] --> Adapter
ServerExt["serverExternalPackages"] --> Native
```

**Diagram sources**
- [package.json:22-62](file://package.json#L22-L62)
- [.github/workflows/ci.yml:1-67](file://.github/workflows/ci.yml#L1-L67)
- [.github/dependabot.yml:1-13](file://.github/dependabot.yml#L1-L13)
- [prisma/schema.prisma:6-8](file://prisma/schema.prisma#L6-L8)
- [next.config.ts:63](file://next.config.ts#L63)

**Section sources**
- [package.json:1-64](file://package.json#L1-L64)
- [.github/workflows/ci.yml:1-67](file://.github/workflows/ci.yml#L1-L67)
- [.github/dependabot.yml:1-13](file://.github/dependabot.yml#L1-L13)
- [prisma/schema.prisma:1-108](file://prisma/schema.prisma#L1-L108)

## Performance Considerations
- Enable HSTS and restrict permissions via security headers to reduce attack surface and improve browser caching behavior.
- Restrict CSP to 'self' and Cloudinary to minimize resource loading risks.
- Use Prisma query logging only in development to avoid overhead in production.
- Consider enabling distributed rate limiting with Upstash Redis for multi-instance deployments to protect endpoints under load.
- Optimize images by leveraging Next.js image optimization and Cloudinary remote patterns.
- PostgreSQL database operations provide connection pooling and transaction support for optimal performance.
- **Enhanced**: Native PostgreSQL packages are configured as server external packages for optimal serverless performance.
- **Enhanced**: Connection pooling via DATABASE_URL_POOLED reduces connection overhead in high-traffic scenarios.

## Troubleshooting Guide
Common deployment issues and resolutions:
- Missing environment variables: The centralized env module throws errors for required secrets; ensure all required variables are set in your deployment target.
- PostgreSQL database connectivity: Verify DATABASE_URL points to correct connection string; confirm Prisma client generation succeeds in CI.
- **Enhanced**: Database migration failures: Ensure `npx prisma migrate deploy` runs successfully in CI; verify DATABASE_URL is accessible and PostgreSQL service is running.
- Build failures: Ensure typecheck, lint, and tests pass; review CI logs for specific failures.
- CSP blocking resources: Adjust CSP rules if third-party assets are blocked; verify allowed hosts for images and scripts.
- Rate limiting rejections: If using Upstash Redis, validate URL and token; fallback to in-memory limiter on transient failures.
- **New**: PostgreSQL connection issues: Verify DATABASE_URL and DATABASE_URL_POOLED are properly configured; check connection pooling settings.
- **New**: Native module loading issues: Verify pg and @prisma/adapter-pg are listed in serverExternalPackages.
- **New**: Vercel deployment issues: Check vercel.json build command and .vercelignore excludes appropriate files.

Operational checks:
- Confirm security headers are present in responses.
- Validate that Prisma client is generated and types are correct.
- Review audit results from npm audit in CI.
- **Enhanced**: Confirm PostgreSQL database is accessible and migrations have been applied successfully.
- **Enhanced**: Verify connection pooling is working correctly with DATABASE_URL_POOLED.

**Section sources**
- [lib/config/env.ts:5-15](file://lib/config/env.ts#L5-L15)
- [lib/prisma.ts:1-30](file://lib/prisma.ts#L1-L30)
- [next.config.ts:25-83](file://next.config.ts#L25-L83)
- [.github/workflows/ci.yml:34-67](file://.github/workflows/ci.yml#L34-L67)
- [lib/http/rate-limit.ts:78-126](file://lib/http/rate-limit.ts#L78-L126)
- [prisma/schema.prisma:6-8](file://prisma/schema.prisma#L6-L8)
- [vercel.json:1-4](file://vercel.json#L1-L4)
- [.vercelignore:1-16](file://.vercelignore#L1-L16)

## Conclusion
Unimarket's deployment strategy centers on strict environment validation, robust CI/CD automation with PostgreSQL service containers, strong security headers, and a production-ready PostgreSQL database approach. With Prisma migrations and Dependabot, teams can evolve the schema safely and keep dependencies current. The enhanced CI/CD pipeline includes automatic database migration deployment, PostgreSQL service containers, and proper environment variable configuration. The PostgreSQL database provides enterprise-grade reliability, connection pooling, and scalability features. For production, configure all required secrets, enable distributed rate limiting where appropriate, and monitor builds and audits in CI to maintain reliability and security.

## Appendices

### Environment Configuration Targets
- Development: Local .env with PostgreSQL DATABASE_URL pointing to local instance, JWT_SECRET, and optional service keys.
- Staging: Separate environment with staging-specific URLs and keys; run migrate deploy before release.
- Production: Enforce all required secrets, HSTS, CSP, consider Upstash Redis for distributed rate limiting, and ensure PostgreSQL database has proper connection pooling configuration.

**Section sources**
- [env.example:1-52](file://env.example#L1-L52)
- [lib/config/env.ts:17-130](file://lib/config/env.ts#L17-L130)

### Monitoring and Maintenance Strategies
- Error tracking: Centralize error logs in services and API handlers; use structured logging for actionable insights.
- Performance monitoring: Track build times, CI duration, and runtime metrics; leverage Next.js performance features.
- Log aggregation: Aggregate server logs and Prisma logs in development; restrict production logs to errors.
- Database maintenance: Regular PostgreSQL database backups and integrity checks.
- **Enhanced**: CI monitoring: Track migration deployment success rates and environment variable validation failures.
- **Enhanced**: Connection pooling monitoring: Monitor DATABASE_URL_POOLED usage and connection efficiency.

### Scaling, Load Balancing, and CDN
- Scale horizontally behind a load balancer; ensure stateless sessions and distributed rate limiting via Upstash Redis.
- Use a CDN for static assets; configure Next.js image optimization and allowlist Cloudinary domains.
- Keep security headers consistent across edge and origin servers.
- PostgreSQL database supports horizontal scaling with read replicas and connection pooling.
- **Enhanced**: Configure server external packages for optimal serverless performance across multiple instances.
- **Enhanced**: Leverage DATABASE_URL_POOLED for connection pooling in high-traffic scenarios.

### PostgreSQL Database Management
- Database connection: PostgreSQL connection strings specified in DATABASE_URL and DATABASE_URL_POOLED
- Backup strategy: Use PostgreSQL backup tools (pg_dump, pg_basebackup) for data protection
- Migration handling: Use `npx prisma migrate deploy` for production deployments
- Connection pooling: Configure DATABASE_URL_POOLED for optimal connection management
- Transaction support: Full ACID compliance with rollback capabilities
- **Enhanced**: CI integration: Automatic migration deployment ensures schema consistency across environments
- **Enhanced**: Service containers: PostgreSQL 16 service containers in CI for testing

### Vercel Deployment Configuration
- Build configuration: `vercel.json` specifies build command with migrations and seeding
- Ignore file configuration: `.vercelignore` excludes development artifacts and legacy files
- Excluded files: `.vercel-tmp`, `.qoder`, `.vscode`, `.github`, `tests`, `docs`, documentation files, legacy SQLite files, audit logs
- Environment variables: Configure DATABASE_URL, DATABASE_URL_POOLED, and JWT_SECRET in Vercel dashboard
- Build optimization: Native PostgreSQL packages configured as server external packages
- **Section sources**
- [vercel.json:1-4](file://vercel.json#L1-L4)
- [.vercelignore:1-16](file://.vercelignore#L1-L16)
- [.github/workflows/ci.yml:16-33](file://.github/workflows/ci.yml#L16-L33)
- [next.config.ts:63](file://next.config.ts#L63)