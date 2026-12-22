# System Architecture

<cite>
**Referenced Files in This Document**
- [README.md](file://README.md)
- [ARCHITECTURE.md](file://docs/ARCHITECTURE.md)
- [package.json](file://package.json)
- [next.config.ts](file://next.config.ts)
- [proxy.ts](file://proxy.ts)
- [prisma.ts](file://lib/prisma.ts)
- [schema.prisma](file://prisma/schema.prisma)
- [session.ts](file://lib/auth/session.ts)
- [edge-jwt.ts](file://lib/auth/edge-jwt.ts)
- [errors.ts](file://lib/http/errors.ts)
- [rate-limit.ts](file://lib/http/rate-limit.ts)
- [auth.service.ts](file://lib/services/auth.service.ts)
- [chat-events.ts](file://lib/services/chat-events.ts)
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
This document describes the Unimarket system architecture following layered design principles with clear separation between presentation, API, service, and data layers. It explains how Next.js App Router pages and thin API route handlers delegate business logic to cohesive services that interact with a Prisma-managed PostgreSQL database. Real-time communication uses Server-Sent Events (SSE), authentication relies on JWTs stored in HttpOnly cookies, and defensive security patterns are applied across middleware, validation, rate limiting, and HTTP headers. Infrastructure integrations include Cloudinary for media, Resend for email, and Web Push for notifications.

## Project Structure
Unimarket organizes code by feature and layer:
- Presentation: Next.js App Router pages under `app/` render UI and coordinate client-side state via providers.
- API: Thin route handlers under `app/api/**/route.ts` handle transport concerns (rate limiting, session extraction, input validation, service invocation, JSON serialization).
- Services: Business logic lives in `lib/services/*`, encapsulating domain rules, transactions, authorization checks, and external integrations.
- Data: Prisma schema and migrations define the PostgreSQL data model; a singleton client is exported from `lib/prisma.ts`.
- Cross-cutting: Shared utilities for configuration, errors, rate limiting, validation schemas, and auth primitives live under `lib/config`, `lib/http`, `lib/validation`, and `lib/auth`.

```mermaid
graph TB
subgraph "Presentation"
Pages["Next.js App Router Pages<br/>app/**/*.tsx"]
end
subgraph "API Layer"
Routes["Thin Route Handlers<br/>app/api/**/route.ts"]
end
subgraph "Service Layer"
Services["Business Logic Services<br/>lib/services/*.ts"]
end
subgraph "Data Layer"
PrismaClient["Prisma Client Singleton<br/>lib/prisma.ts"]
DB["PostgreSQL"]
end
Pages --> Routes
Routes --> Services
Services --> PrismaClient
PrismaClient --> DB
```

**Diagram sources**
- [next.config.ts:1-64](file://next.config.ts#L1-L64)
- [proxy.ts:1-63](file://proxy.ts#L1-L63)
- [prisma.ts:1-18](file://lib/prisma.ts#L1-L18)

**Section sources**
- [README.md:18-48](file://README.md#L18-L48)
- [ARCHITECTURE.md:23-51](file://docs/ARCHITECTURE.md#L23-L51)

## Core Components
- Authentication and sessions:
  - Edge-compatible JWT verification for route protection in `proxy.ts` using `lib/auth/edge-jwt.ts`.
  - Session cookie handling and `requireAuth()` helper in `lib/auth/session.ts`.
- Security and resilience:
  - Typed error hierarchy and status mapping in `lib/http/errors.ts`.
  - In-memory sliding-window rate limiter with optional Upstash Redis fallback in `lib/http/rate-limit.ts`.
  - Security headers and image remote patterns in `next.config.ts`.
- Data access:
  - Prisma singleton configured with environment-aware logging in `lib/prisma.ts`.
  - Relational schema covering users, products, categories, orders, conversations, messages, password reset tokens, and push subscriptions in `prisma/schema.prisma`.
- Business logic:
  - Auth service implementing registration, login, password reset flows, and atomic account deletion in `lib/services/auth.service.ts`.
  - Chat event bus for in-process pub/sub used by SSE-based messaging in `lib/services/chat-events.ts`.

**Section sources**
- [proxy.ts:1-63](file://proxy.ts#L1-L63)
- [edge-jwt.ts:1-65](file://lib/auth/edge-jwt.ts#L1-L65)
- [session.ts:1-59](file://lib/auth/session.ts#L1-L59)
- [errors.ts:1-56](file://lib/http/errors.ts#L1-L56)
- [rate-limit.ts:1-127](file://lib/http/rate-limit.ts#L1-L127)
- [next.config.ts:1-64](file://next.config.ts#L1-L64)
- [prisma.ts:1-18](file://lib/prisma.ts#L1-L18)
- [schema.prisma:1-108](file://prisma/schema.prisma#L1-L108)
- [auth.service.ts:1-187](file://lib/services/auth.service.ts#L1-L187)
- [chat-events.ts:1-63](file://lib/services/chat-events.ts#L1-L63)

## Architecture Overview
The system follows a layered architecture:
- Presentation: React pages render UI and call API routes.
- API: Route handlers perform rate limiting, extract sessions, validate inputs, invoke services, and serialize responses.
- Service: Domain services enforce business rules, manage transactions, and coordinate external services (Cloudinary, Resend, Web Push).
- Data: Prisma ORM abstracts PostgreSQL queries.

```mermaid
graph TB
Browser["Browser / PWA"]
Proxy["Route Guard<br/>proxy.ts"]
Pages["App Router Pages"]
API["API Route Handlers"]
RateLimit["Rate Limiter<br/>lib/http/rate-limit.ts"]
Auth["Session & JWT<br/>lib/auth/session.ts, lib/auth/edge-jwt.ts"]
Services["Domain Services<br/>lib/services/*.ts"]
Prisma["Prisma Client<br/>lib/prisma.ts"]
Postgres["PostgreSQL"]
Cloudinary["Cloudinary"]
Resend["Resend"]
WebPush["Web Push"]
Browser --> Proxy
Proxy --> Pages
Pages --> API
API --> RateLimit
API --> Auth
API --> Services
Services --> Prisma
Prisma --> Postgres
Services --> Cloudinary
Services --> Resend
Services --> WebPush
```

**Diagram sources**
- [proxy.ts:1-63](file://proxy.ts#L1-L63)
- [rate-limit.ts:1-127](file://lib/http/rate-limit.ts#L1-L127)
- [session.ts:1-59](file://lib/auth/session.ts#L1-L59)
- [edge-jwt.ts:1-65](file://lib/auth/edge-jwt.ts#L1-L65)
- [auth.service.ts:1-187](file://lib/services/auth.service.ts#L1-L187)
- [prisma.ts:1-18](file://lib/prisma.ts#L1-L18)

## Detailed Component Analysis

### Authentication and Session Flow
Authentication uses HS256 JWTs stored in HttpOnly cookies. The edge proxy validates tokens before rendering protected routes, while server-side endpoints re-validate sessions via `requireAuth()`. Registration and login sign tokens and set secure cookies. Password reset issues time-bound tokens and emails a reset link. Account deletion performs an atomic transaction removing dependent records and best-effort cleanup of Cloudinary assets.

```mermaid
sequenceDiagram
participant Client as "Client"
participant Proxy as "Route Guard<br/>proxy.ts"
participant API as "API Route Handler"
participant Auth as "Session/JWT<br/>session.ts, edge-jwt.ts"
participant Service as "Auth Service<br/>auth.service.ts"
participant DB as "PostgreSQL"
Client->>Proxy : Request protected page
Proxy->>Auth : verifyEdgeJwt(token)
Auth-->>Proxy : Session or null
Proxy-->>Client : Redirect if unauthenticated
Client->>API : POST /api/auth/login
API->>Service : authenticateUser(email, password)
Service->>DB : Find user by email
DB-->>Service : User record
Service->>Service : Verify password hash
Service->>Service : signSessionToken(...)
Service-->>API : { user, token }
API->>Auth : buildSessionCookie(token)
API-->>Client : Set-Cookie + JSON response
```

**Diagram sources**
- [proxy.ts:1-63](file://proxy.ts#L1-L63)
- [edge-jwt.ts:1-65](file://lib/auth/edge-jwt.ts#L1-L65)
- [session.ts:1-59](file://lib/auth/session.ts#L1-L59)
- [auth.service.ts:50-70](file://lib/services/auth.service.ts#L50-L70)

**Section sources**
- [proxy.ts:1-63](file://proxy.ts#L1-L63)
- [edge-jwt.ts:1-65](file://lib/auth/edge-jwt.ts#L1-L65)
- [session.ts:1-59](file://lib/auth/session.ts#L1-L59)
- [auth.service.ts:23-70](file://lib/services/auth.service.ts#L23-L70)
- [auth.service.ts:72-122](file://lib/services/auth.service.ts#L72-L122)
- [auth.service.ts:127-187](file://lib/services/auth.service.ts#L127-L187)

### Real-Time Messaging with Server-Sent Events
Chat uses an in-process event bus to broadcast new messages to subscribers. SSE endpoints stream events to clients, enabling real-time updates without long-lived connections per client.

```mermaid
flowchart TD
Start(["New Message"]) --> Persist["Persist message in DB"]
Persist --> Emit["Emit conversation event<br/>emitConversationMessage(conversationId, message)"]
Emit --> Subscribers{"Listeners registered?"}
Subscribers --> |Yes| Deliver["Deliver to all listeners"]
Subscribers --> |No| End(["Done"])
Deliver --> End
```

**Diagram sources**
- [chat-events.ts:1-63](file://lib/services/chat-events.ts#L1-L63)

**Section sources**
- [chat-events.ts:1-63](file://lib/services/chat-events.ts#L1-L63)

### Defensive Security Patterns
- Security headers: HSTS, X-Frame-Options, X-Content-Type-Options, Referrer-Policy, Permissions-Policy, and Content-Security-Policy are applied globally.
- Image allowlist: Remote images restricted to Cloudinary domains.
- Input validation: Zod schemas centralize validation rules used by API routes.
- Error typing: Domain-specific errors map consistently to HTTP status codes.
- Rate limiting: Sliding window limiter with optional Upstash Redis fallback and Retry-After semantics.

```mermaid
flowchart TD
Req(["Incoming Request"]) --> Headers["Apply Security Headers<br/>next.config.ts"]
Headers --> Limit["Enforce Rate Limit<br/>lib/http/rate-limit.ts"]
Limit --> Validate["Validate Input with Zod"]
Validate --> Errors{"Valid?"}
Errors --> |No| ErrResp["Return typed error<br/>lib/http/errors.ts"]
Errors --> |Yes| Proceed["Proceed to Service Layer"]
```

**Diagram sources**
- [next.config.ts:1-64](file://next.config.ts#L1-L64)
- [rate-limit.ts:1-127](file://lib/http/rate-limit.ts#L1-L127)
- [errors.ts:1-56](file://lib/http/errors.ts#L1-L56)

**Section sources**
- [next.config.ts:1-64](file://next.config.ts#L1-L64)
- [rate-limit.ts:1-127](file://lib/http/rate-limit.ts#L1-L127)
- [errors.ts:1-56](file://lib/http/errors.ts#L1-L56)

### Data Model and Transactions
The Prisma schema defines core entities and relationships. Atomic operations such as account deletion ensure referential integrity by deleting dependent records in a specific order within a single transaction.

```mermaid
erDiagram
USER ||--o{ PRODUCT : "owns"
USER ||--o{ ORDER : "buys"
USER ||--o{ CONVERSATION : "participates"
USER ||--o{ MESSAGE : "sends"
USER ||--o{ PUSH_SUBSCRIPTION : "has"
CATEGORY ||--o{ PRODUCT : "contains"
ORDER ||--o{ ORDER_ITEM : "contains"
PRODUCT ||--o{ ORDER_ITEM : "ordered_in"
CONVERSATION ||--o{ MESSAGE : "contains"
USER {
int id PK
string email UK
string name
string password
datetime termsAcceptedAt
datetime cookiePolicyAcceptedAt
}
PRODUCT {
int id PK
string title
float price
string imageUrl
boolean isSold
datetime createdAt
}
CATEGORY {
int id PK
string name UK
}
ORDER {
int id PK
float total
datetime createdAt
}
ORDER_ITEM {
int id PK
int quantity
float price
}
CONVERSATION {
int id PK
datetime createdAt
datetime updatedAt
}
MESSAGE {
int id PK
string content
boolean read
datetime createdAt
}
PASSWORD_RESET_TOKEN {
int id PK
string email
string token UK
datetime expires
}
PUSH_SUBSCRIPTION {
int id PK
string endpoint UK
string p256dh
string auth
}
```

**Diagram sources**
- [schema.prisma:1-108](file://prisma/schema.prisma#L1-L108)

**Section sources**
- [schema.prisma:1-108](file://prisma/schema.prisma#L1-L108)
- [auth.service.ts:127-187](file://lib/services/auth.service.ts#L127-L187)

## Dependency Analysis
Technology stack and third-party dependencies:
- Framework and runtime: Next.js 16, React 19, TypeScript 5.
- Database: PostgreSQL with Prisma ORM.
- Validation: Zod v4.
- Security: bcryptjs, jsonwebtoken, Web Crypto HS256 for edge verification.
- Integrations: Cloudinary (images), Resend (email), web-push (notifications), AI SDK with Google/OpenAI providers.

```mermaid
graph LR
Next["Next.js 16"]
React["React 19"]
TS["TypeScript 5"]
Prisma["Prisma 6"]
PG["PostgreSQL"]
Zod["Zod 4"]
Bcrypt["bcryptjs"]
JWT["jsonwebtoken"]
Cloudinary["Cloudinary"]
Resend["Resend"]
WebPush["web-push"]
AISDK["@ai-sdk/*"]
Next --> React
Next --> TS
Next --> Prisma
Prisma --> PG
Next --> Zod
Auth["Auth Module"] --> Bcrypt
Auth --> JWT
Services["Services"] --> Cloudinary
Services --> Resend
Services --> WebPush
Services --> AISDK
```

**Diagram sources**
- [package.json:1-49](file://package.json#L1-L49)

**Section sources**
- [package.json:1-49](file://package.json#L1-L49)
- [README.md:52-59](file://README.md#L52-L59)

## Performance Considerations
- Prisma client singleton prevents connection pool exhaustion in development and restricts query logs in production.
- Rate limiter uses an in-memory sliding window with automatic bucket cleanup and falls back to Upstash Redis when configured.
- SSE avoids persistent WebSocket connections per client, reducing server resource usage.
- Security headers and strict CSP reduce attack surface and mitigate unnecessary network calls.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- Authentication failures:
  - Ensure `JWT_SECRET` is present and matches the signing secret.
  - Verify `unimarket_token` cookie is present and not blocked by browser policies.
  - Confirm `verifyEdgeJwt` returns a valid session for protected routes.
- Rate limiting:
  - Check `Retry-After` header and adjust thresholds if legitimate traffic is throttled.
  - If using Upstash Redis, confirm URL and token are configured; otherwise, the in-memory limiter will be used.
- Validation errors:
  - Inspect typed error details returned by the API and align client payloads with Zod schemas.
- Database connectivity:
  - Validate `DATABASE_URL` and run Prisma migrations before starting the app.
- External services:
  - For Cloudinary, confirm allowed remote patterns and credentials.
  - For Resend, verify API key and sender domain.
  - For Web Push, ensure VAPID keys and subscription endpoints are correctly managed.

**Section sources**
- [proxy.ts:1-63](file://proxy.ts#L1-L63)
- [edge-jwt.ts:1-65](file://lib/auth/edge-jwt.ts#L1-L65)
- [rate-limit.ts:1-127](file://lib/http/rate-limit.ts#L1-L127)
- [errors.ts:1-56](file://lib/http/errors.ts#L1-L56)
- [prisma.ts:1-18](file://lib/prisma.ts#L1-L18)
- [next.config.ts:1-64](file://next.config.ts#L1-L64)

## Conclusion
Unimarket’s architecture emphasizes clear separation of concerns, defensive security, and scalable data access. Thin API controllers delegate to cohesive services that encapsulate business rules and orchestrate external integrations. Real-time features leverage SSE for efficient streaming, while JWTs in HttpOnly cookies provide secure session management. With Prisma and PostgreSQL at the data layer, the system maintains strong consistency through transactions and offers robust cross-cutting capabilities including rate limiting, typed errors, and security headers.

[No sources needed since this section summarizes without analyzing specific files]