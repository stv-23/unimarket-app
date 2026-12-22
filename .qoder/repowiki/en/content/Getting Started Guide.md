# Getting Started Guide

<cite>
**Referenced Files in This Document**
- [package.json](file://package.json)
- [env.example](file://env.example)
- [README.md](file://README.md)
- [prisma/schema.prisma](file://prisma/schema.prisma)
- [prisma/seed.ts](file://prisma/seed.ts)
- [lib/config/env.ts](file://lib/config/env.ts)
- [lib/prisma.ts](file://lib/prisma.ts)
- [next.config.ts](file://next.config.ts)
- [tsconfig.json](file://tsconfig.json)
- [prisma.config.ts](file://prisma.config.ts)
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

## Introduction
This guide helps you set up the UniMarket development environment from scratch. You will clone the repository, install dependencies, configure environment variables, prepare the database with Prisma using SQLite, and run the app in development mode. You will also verify TypeScript compilation, linting, and production build quality. The instructions are beginner-friendly but include enough technical detail for experienced developers to understand configuration requirements and project structure.

## Project Structure
UniMarket is a Next.js 16 application using React 19, TypeScript, Tailwind CSS v4, and Prisma with SQLite. Key directories:
- app/: App Router pages and thin HTTP route handlers
- components/: Reusable UI components and providers
- lib/: Business logic, services, validation, config, and utilities
- prisma/: Database schema, migrations, seed script, and configuration
- docs/: Technical documentation (API, architecture, security)

```mermaid
graph TB
A["Next.js App<br/>app/"] --> B["Route Handlers<br/>app/api/*"]
A --> C["Pages & Layouts<br/>app/auth, market, chat, profile"]
D["Business Logic<br/>lib/services, lib/validation"] --> B
E["Config & Env Access<br/>lib/config/env.ts"] --> B
F["Prisma Client<br/>lib/prisma.ts"] --> D
G["Database Schema<br/>prisma/schema.prisma"] --> F
H["Seed Script<br/>prisma/seed.ts"] --> G
I["Prisma Config<br/>prisma.config.ts"] --> G
```

**Diagram sources**
- [next.config.ts:1-64](file://next.config.ts#L1-L64)
- [lib/config/env.ts:1-130](file://lib/config/env.ts#L1-L130)
- [lib/prisma.ts:1-26](file://lib/prisma.ts#L1-L26)
- [prisma/schema.prisma:1-108](file://prisma/schema.prisma#L1-L108)
- [prisma/seed.ts:1-27](file://prisma/seed.ts#L1-L27)
- [prisma.config.ts:1-14](file://prisma.config.ts#L1-L14)

**Section sources**
- [README.md:18-48](file://README.md#L18-L48)

## Core Components
- Environment configuration: Centralized access to required and optional environment variables with fail-closed behavior for secrets.
- Database client: Singleton Prisma client with SQLite adapter and safe logging levels per environment.
- Build and scripts: npm scripts for development, building, linting, and testing; TypeScript strict mode enabled with automatic Prisma generation via postinstall.

Key responsibilities:
- env.ts exposes typed getters for JWT, email, Cloudinary, VAPID, AI keys, rate limiting, and more.
- prisma.ts creates a global singleton with SQLite adapter to avoid connection pool exhaustion during development.
- package.json defines dev/build/start/lint/test scripts with automatic prisma generate on postinstall.

**Section sources**
- [lib/config/env.ts:1-130](file://lib/config/env.ts#L1-L130)
- [lib/prisma.ts:1-26](file://lib/prisma.ts#L1-L26)
- [package.json:1-62](file://package.json#L1-L62)

## Architecture Overview
The setup flow connects your local machine to the app's runtime and SQLite database:

```mermaid
sequenceDiagram
participant Dev as "Developer"
participant NPM as "npm scripts"
participant ENV as ".env / env.ts"
participant PRISMA as "Prisma CLI + Client"
participant SQLITE as "SQLite Database"
participant NEXT as "Next.js Dev Server"
Dev->>NPM : npm install (auto-generates Prisma)
Dev->>ENV : Copy env.example to .env and fill values
Dev->>PRISMA : npx prisma migrate deploy
PRISMA->>SQLITE : Apply migrations to SQLite
SQLITE-->>PRISMA : Schema ready
Dev->>PRISMA : npx tsx prisma/seed.ts (optional)
PRISMA->>SQLITE : Seed categories
Dev->>NEXT : npm run dev
NEXT-->>Dev : App running at http : //localhost : 3000
```

**Diagram sources**
- [package.json:6-17](file://package.json#L6-L17)
- [env.example:1-51](file://env.example#L1-L51)
- [lib/config/env.ts:1-130](file://lib/config/env.ts#L1-L130)
- [lib/prisma.ts:1-26](file://lib/prisma.ts#L1-L26)
- [prisma/seed.ts:1-27](file://prisma/seed.ts#L1-L27)

## Detailed Component Analysis

### Step-by-step Installation and Setup

1. Clone the repository
   - Use your preferred Git client or command line to clone the repo into your workspace.

2. Install dependencies
   - Run: npm install
   - This installs all runtime and dev dependencies defined in package.json.
   - **Updated**: The postinstall script automatically runs `prisma generate` after installation.

3. Configure environment variables
   - Copy env.example to .env and fill in real values.
   - Required fields include DATABASE_URL (pointing to SQLite) and JWT_SECRET. Optional fields include Cloudinary, SMTP, VAPID, AI keys, and Upstash Redis.
   - The app validates required variables at runtime via lib/config/env.ts.
   - **Updated**: DATABASE_URL now uses SQLite path `file:./prisma/dev.db` instead of PostgreSQL.

4. Prepare the database
   - Generate Prisma client types: npx prisma generate (automatically run by postinstall)
   - Apply migrations to your SQLite database: npx prisma migrate deploy
   - Optionally seed initial data: npx tsx prisma/seed.ts

5. Start the development server
   - Run: npm run dev
   - Open http://localhost:3000 in your browser.

6. Verify quality and production readiness
   - TypeScript check: npx tsc --noEmit
   - Linting: npm run lint
   - Production build: npm run build

Notes:
- The app uses Next.js App Router and reads environment variables through lib/config/env.ts.
- The Prisma client is exported from lib/prisma.ts and configured to use SQLite adapter with safe logging levels.
- **Updated**: SQLite database file is created at `prisma/dev.db` relative to the project root.

**Section sources**
- [package.json:6-17](file://package.json#L6-L17)
- [env.example:1-51](file://env.example#L1-L51)
- [lib/config/env.ts:1-130](file://lib/config/env.ts#L1-L130)
- [lib/prisma.ts:1-26](file://lib/prisma.ts#L1-L26)
- [prisma/seed.ts:1-27](file://prisma/seed.ts#L1-L27)
- [README.md:63-96](file://README.md#L63-L96)

### Database Setup with Prisma

- Schema definition: prisma/schema.prisma defines models such as User, Product, Category, Order, Message, PushSubscription, etc., and connects to SQLite via the better-sqlite3 adapter.
- Client generation: npx prisma generate produces TypeScript types for the schema (automatically run by postinstall).
- Migration deployment: npx prisma migrate deploy applies pending migrations to your SQLite database.
- Seed script: prisma/seed.ts inserts default categories using PrismaClient.
- **Updated**: Database provider changed from PostgreSQL to SQLite with local file storage.

```mermaid
flowchart TD
Start(["Start"]) --> Gen["npx prisma generate<br/>(auto via postinstall)"]
Gen --> Migrate["npx prisma migrate deploy"]
Migrate --> Seed{"Seed data?"}
Seed --> |Yes| RunSeed["npx tsx prisma/seed.ts"]
Seed --> |No| Ready["SQLite database ready"]
RunSeed --> Ready
```

**Diagram sources**
- [prisma/schema.prisma:1-108](file://prisma/schema.prisma#L1-L108)
- [prisma/seed.ts:1-27](file://prisma/seed.ts#L1-L27)

**Section sources**
- [prisma/schema.prisma:1-108](file://prisma/schema.prisma#L1-L108)
- [prisma/seed.ts:1-27](file://prisma/seed.ts#L1-L27)

### Development Workflow and Verification

- Development server: npm run dev starts the Next.js dev server.
- TypeScript compilation: npx tsc --noEmit enforces strict type checking without emitting files.
- Linting: npm run lint runs ESLint configured for Next.js.
- Production build: npm run build compiles assets and generates optimized output.
- **Updated**: Testing uses Vitest 5.1.2 instead of previous test runner.

TypeScript configuration:
- Strict mode enabled, ES2017 target, bundler module resolution, path aliases (@/*), and Next.js plugin included.
- **Updated**: Node.js types updated to version 22.20.8.

Security headers and image domains are configured in next.config.ts.

**Section sources**
- [package.json:6-17](file://package.json#L6-L17)
- [tsconfig.json:1-35](file://tsconfig.json#L1-L35)
- [next.config.ts:1-64](file://next.config.ts#L1-L64)

## Dependency Analysis

```mermaid
graph LR
PKG["package.json"] --> DEPS["Dependencies"]
DEPS --> NEXT["next ^16.0.7"]
DEPS --> REACT["react/react-dom ^19.2.1"]
DEPS --> TS["typescript ^5"]
DEPS --> PRISMA["@prisma/client ^7.10.1", "@prisma/adapter-better-sqlite3 ^7.10.1"]
DEPS --> AUTH["jsonwebtoken ^9.0.2", "bcryptjs ^3.0.3"]
DEPS --> STORAGE["cloudinary ^2.8.0"]
DEPS --> EMAIL["resend ^6.4.2", "nodemailer ^10.6.10"]
DEPS --> PUSH["web-push ^3.6.7"]
DEPS --> AI["@ai-sdk/google ^4.0.148", "@ai-sdk/openai ^4.0.143", "@ai-sdk/react ^4.0.214", "ai ^7.1.18"]
DEPS --> VALID["zod ^4.1.12"]
DEPS --> UTILS["dotenv ^17.2.3", "cookie ^1.0.2", "sonner ^2.0.7"]
DEPS --> TEST["vitest ^5.1.2"]
DEPS --> TYPES["@types/node ^22.20.8"]
```

**Diagram sources**
- [package.json:22-60](file://package.json#L22-L60)

**Section sources**
- [package.json:1-62](file://package.json#L1-L62)

## Performance Considerations
- Use npx prisma generate once after schema changes to keep types in sync (automatically handled by postinstall).
- Keep NODE_ENV correct so Prisma logs only errors in production.
- Avoid unnecessary re-renders by leveraging Next.js caching and React best practices.
- For high traffic, consider enabling distributed rate limiting via Upstash Redis when configured.
- **Updated**: SQLite provides faster local development setup compared to external database connections.

## Troubleshooting Guide

Common issues and resolutions:
- Missing required environment variables
  - Symptom: Runtime error indicating missing required environment variable.
  - Resolution: Ensure .env contains DATABASE_URL (pointing to SQLite) and JWT_SECRET. Others like Cloudinary, SMTP, VAPID, and AI keys are optional but may be required for specific features.
  - Reference: lib/config/env.ts validates required variables and throws on missing secrets.

- Database connection failures
  - Symptom: Prisma cannot connect to SQLite database.
  - Resolution: Verify DATABASE_URL points to a reachable SQLite file path and that migrations have been applied with npx prisma migrate deploy. Check that the prisma directory exists and has write permissions.

- Prisma client not generated
  - Symptom: TypeScript errors about missing Prisma types.
  - Resolution: Run npx prisma generate to regenerate the client (should auto-run via postinstall).

- Seed script fails
  - Symptom: Error while seeding categories.
  - Resolution: Ensure migrations are deployed and DATABASE_URL is valid. Then run npx tsx prisma/seed.ts again.

- TypeScript compilation errors
  - Symptom: Type errors during npx tsc --noEmit.
  - Resolution: Fix reported type issues; ensure strict mode settings in tsconfig.json are respected.

- Linting errors
  - Symptom: ESLint reports violations.
  - Resolution: Address reported issues or adjust rules if necessary.

- Build fails in production
  - Symptom: npm run build fails.
  - Resolution: Resolve TypeScript and linting errors first, then rebuild.

- SQLite database file issues
  - Symptom: Cannot create or access SQLite database file.
  - Resolution: Ensure the prisma directory exists and has proper permissions. Check that DATABASE_URL is set to `file:./prisma/dev.db`.

**Section sources**
- [lib/config/env.ts:1-130](file://lib/config/env.ts#L1-L130)
- [lib/prisma.ts:1-26](file://lib/prisma.ts#L1-L26)
- [prisma/seed.ts:1-27](file://prisma/seed.ts#L1-L27)
- [tsconfig.json:1-35](file://tsconfig.json#L1-L35)

## Conclusion
You now have a complete setup workflow for UniMarket: clone, install, configure environment variables, generate and apply Prisma migrations with SQLite, optionally seed data, start the dev server, and verify code quality with TypeScript, linting, and production builds. With these steps, you can confidently develop new features across authentication, marketplace listings, messaging, and AI support. The simplified SQLite setup makes local development faster and more accessible while maintaining full functionality.