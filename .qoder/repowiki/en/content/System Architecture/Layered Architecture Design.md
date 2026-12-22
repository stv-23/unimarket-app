# Layered Architecture Design

<cite>
**Referenced Files in This Document**
- [ARCHITECTURE.md](file://docs/ARCHITECTURE.md)
- [proxy.ts](file://proxy.ts)
- [app/api/auth/login/route.ts](file://app/api/auth/login/route.ts)
- [app/api/products/route.ts](file://app/api/products/route.ts)
- [lib/prisma.ts](file://lib/prisma.ts)
- [lib/services/auth.service.ts](file://lib/services/auth.service.ts)
- [lib/services/product.service.ts](file://lib/services/product.service.ts)
- [lib/validation/auth.schema.ts](file://lib/validation/auth.schema.ts)
- [lib/validation/product.schema.ts](file://lib/validation/product.schema.ts)
- [lib/http/errors.ts](file://lib/http/errors.ts)
- [lib/http/response.ts](file://lib/http/response.ts)
- [lib/http/rate-limit.ts](file://lib/http/rate-limit.ts)
- [lib/auth/session.ts](file://lib/auth/session.ts)
- [lib/config/env.ts](file://lib/config/env.ts)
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
This document explains the layered architecture design of UniMarket with a strict separation of responsibilities:
- HTTP controllers handle only transport concerns: rate limiting, session extraction, input validation, and response serialization. They do not contain business logic or SQL queries.
- Domain services encapsulate all business rules, atomic Prisma transactions, authorization checks, and external service coordination.
- Validation schemas centralize format, length, and range rules using Zod.
- Infrastructure modules provide reusable primitives such as error handling, secure cookies, rate limiting, and fail-closed configuration.

The design promotes high cohesion, low coupling, maintainability, and scalability by isolating protocol details from domain logic and by centralizing cross-cutting concerns.

## Project Structure
UniMarket follows a Next.js App Router layout where API routes are thin controllers that delegate to domain services. The data layer is a single Prisma client singleton. Shared infrastructure lives under lib/http, lib/auth, lib/validation, and lib/config.

```mermaid
graph TB
Client["Browser / PWA"] --> Proxy["Edge Proxy<br/>proxy.ts"]
Proxy --> Pages["Next.js Pages"]
Proxy --> API["API Routes<br/>app/api/**/route.ts"]
subgraph "Transport Layer"
A1["Rate Limiting<br/>lib/http/rate-limit.ts"]
A2["Session Helpers<br/>lib/auth/session.ts"]
A3["Response Helpers<br/>lib/http/response.ts"]
A4["Typed Errors<br/>lib/http/errors.ts"]
end
subgraph "Domain Services"
S1["Auth Service<br/>lib/services/auth.service.ts"]
S2["Product Service<br/>lib/services/product.service.ts"]
end
subgraph "Validation"
V1["Auth Schemas<br/>lib/validation/auth.schema.ts"]
V2["Product Schemas<br/>lib/validation/product.schema.ts"]
end
subgraph "Infrastructure"
D1["Prisma Singleton<br/>lib/prisma.ts"]
C1["Environment Config<br/>lib/config/env.ts"]
end
API --> A1
API --> A2
API --> A3
API --> A4
API --> V1
API --> V2
API --> S1
API --> S2
S1 --> D1
S2 --> D1
S1 --> C1
S2 --> C1
```

**Diagram sources**
- [proxy.ts:1-63](file://proxy.ts#L1-L63)
- [app/api/auth/login/route.ts:1-26](file://app/api/auth/login/route.ts#L1-L26)
- [app/api/products/route.ts:1-71](file://app/api/products/route.ts#L1-L71)
- [lib/http/rate-limit.ts:1-127](file://lib/http/rate-limit.ts#L1-L127)
- [lib/auth/session.ts:1-59](file://lib/auth/session.ts#L1-L59)
- [lib/http/response.ts:1-68](file://lib/http/response.ts#L1-L68)
- [lib/http/errors.ts:1-56](file://lib/http/errors.ts#L1-L56)
- [lib/services/auth.service.ts:1-187](file://lib/services/auth.service.ts#L1-L187)
- [lib/services/product.service.ts:1-180](file://lib/services/product.service.ts#L1-L180)
- [lib/validation/auth.schema.ts:1-65](file://lib/validation/auth.schema.ts#L1-L65)
- [lib/validation/product.schema.ts:1-59](file://lib/validation/product.schema.ts#L1-L59)
- [lib/prisma.ts:1-18](file://lib/prisma.ts#L1-L18)
- [lib/config/env.ts:1-85](file://lib/config/env.ts#L1-L85)

**Section sources**
- [ARCHITECTURE.md:1-81](file://docs/ARCHITECTURE.md#L1-L81)

## Core Components
- Thin API Controllers
  - Handle rate limiting, session extraction, request parsing, schema validation, service invocation, and response serialization.
  - Examples: login route and product listing/creation routes demonstrate this pattern.
- Domain Services
  - Encapsulate business rules, authorization checks, atomic transactions, and external integrations (media, email, push).
  - Examples: authentication flows and product lifecycle operations.
- Validation Schemas
  - Centralized Zod schemas for inputs and query parameters.
  - Examples: auth and product schemas.
- Infrastructure Modules
  - Typed errors, standardized responses, sliding-window rate limiter (in-memory or Upstash Redis), secure session cookie helpers, and fail-closed environment configuration.

**Section sources**
- [app/api/auth/login/route.ts:1-26](file://app/api/auth/login/route.ts#L1-L26)
- [app/api/products/route.ts:1-71](file://app/api/products/route.ts#L1-L71)
- [lib/services/auth.service.ts:1-187](file://lib/services/auth.service.ts#L1-L187)
- [lib/services/product.service.ts:1-180](file://lib/services/product.service.ts#L1-L180)
- [lib/validation/auth.schema.ts:1-65](file://lib/validation/auth.schema.ts#L1-L65)
- [lib/validation/product.schema.ts:1-59](file://lib/validation/product.schema.ts#L1-L59)
- [lib/http/errors.ts:1-56](file://lib/http/errors.ts#L1-L56)
- [lib/http/response.ts:1-68](file://lib/http/response.ts#L1-L68)
- [lib/http/rate-limit.ts:1-127](file://lib/http/rate-limit.ts#L1-L127)
- [lib/auth/session.ts:1-59](file://lib/auth/session.ts#L1-L59)
- [lib/config/env.ts:1-85](file://lib/config/env.ts#L1-L85)

## Architecture Overview
The system enforces a clear boundary between transport and domain layers. Requests enter through Next.js API routes, which perform transport tasks and then delegate to services. Services coordinate database access via a single Prisma instance and external providers. Configuration is centralized and fail-closed.

```mermaid
sequenceDiagram
participant Browser as "Client"
participant Route as "API Route<br/>app/api/**/route.ts"
participant Rate as "Rate Limiter<br/>lib/http/rate-limit.ts"
participant Session as "Session<br/>lib/auth/session.ts"
participant Schema as "Zod Schema<br/>lib/validation/*.schema.ts"
participant Service as "Domain Service<br/>lib/services/*.ts"
participant DB as "Prisma Client<br/>lib/prisma.ts"
participant Resp as "Response Helper<br/>lib/http/response.ts"
Browser->>Route : HTTP Request
Route->>Rate : enforceRateLimitAsync(...)
alt Authenticated Endpoint
Route->>Session : requireAuth()
Session-->>Route : SessionIdentity
end
Route->>Schema : parseJsonBody(req, schema)
Schema-->>Route : Validated Input
Route->>Service : invoke business operation(input)
Service->>DB : prisma.$transaction / queries
DB-->>Service : Result
Service-->>Route : Domain Result
Route->>Resp : ok()/created()/handleApiError(error)
Resp-->>Browser : JSON Response
```

**Diagram sources**
- [app/api/auth/login/route.ts:1-26](file://app/api/auth/login/route.ts#L1-L26)
- [app/api/products/route.ts:1-71](file://app/api/products/route.ts#L1-L71)
- [lib/http/rate-limit.ts:1-127](file://lib/http/rate-limit.ts#L1-L127)
- [lib/auth/session.ts:1-59](file://lib/auth/session.ts#L1-L59)
- [lib/validation/auth.schema.ts:1-65](file://lib/validation/auth.schema.ts#L1-L65)
- [lib/validation/product.schema.ts:1-59](file://lib/validation/product.schema.ts#L1-L59)
- [lib/services/auth.service.ts:1-187](file://lib/services/auth.service.ts#L1-L187)
- [lib/services/product.service.ts:1-180](file://lib/services/product.service.ts#L1-L180)
- [lib/prisma.ts:1-18](file://lib/prisma.ts#L1-L18)
- [lib/http/response.ts:1-68](file://lib/http/response.ts#L1-L68)

## Detailed Component Analysis

### Authentication Flow: Login Controller to Auth Service
The login controller performs rate limiting, parses and validates input, calls the auth service, and returns a JSON response with a secure session cookie.

```mermaid
sequenceDiagram
participant Client as "Client"
participant LoginRoute as "POST /api/auth/login"
participant RL as "enforceRateLimitAsync"
participant Parse as "parseJsonBody + loginSchema"
participant AuthSvc as "authenticateUser"
participant JWT as "signSessionToken"
participant Cookie as "buildSessionCookie"
participant Resp as "ok()"
Client->>LoginRoute : POST {email,password}
LoginRoute->>RL : namespace="auth : login", window=15m
RL-->>LoginRoute : OK or RateLimitError
LoginRoute->>Parse : validate payload
Parse-->>LoginRoute : validated input
LoginRoute->>AuthSvc : authenticateUser(email,password)
AuthSvc->>JWT : sign token
JWT-->>AuthSvc : token
AuthSvc-->>LoginRoute : {user,token}
LoginRoute->>Cookie : buildSessionCookie(token)
Cookie-->>LoginRoute : Set-Cookie value
LoginRoute->>Resp : ok({success : true,user}, 200, headers)
Resp-->>Client : 200 JSON + Set-Cookie
```

**Diagram sources**
- [app/api/auth/login/route.ts:1-26](file://app/api/auth/login/route.ts#L1-L26)
- [lib/http/rate-limit.ts:1-127](file://lib/http/rate-limit.ts#L1-L127)
- [lib/validation/auth.schema.ts:1-65](file://lib/validation/auth.schema.ts#L1-L65)
- [lib/services/auth.service.ts:1-187](file://lib/services/auth.service.ts#L1-L187)
- [lib/auth/session.ts:1-59](file://lib/auth/session.ts#L1-L59)
- [lib/http/response.ts:1-68](file://lib/http/response.ts#L1-L68)

**Section sources**
- [app/api/auth/login/route.ts:1-26](file://app/api/auth/login/route.ts#L1-L26)
- [lib/services/auth.service.ts:1-187](file://lib/services/auth.service.ts#L1-L187)
- [lib/validation/auth.schema.ts:1-65](file://lib/validation/auth.schema.ts#L1-L65)
- [lib/http/rate-limit.ts:1-127](file://lib/http/rate-limit.ts#L1-L127)
- [lib/auth/session.ts:1-59](file://lib/auth/session.ts#L1-L59)
- [lib/http/response.ts:1-68](file://lib/http/response.ts#L1-L68)

### Product Listing and Creation Flow
The products route demonstrates both public listing and authenticated creation. It validates query parameters and form data, delegates to services, and serializes results.

```mermaid
flowchart TD
Start(["Request"]) --> Method{"HTTP Method"}
Method --> |GET| GetFlow["Extract searchParams"]
GetFlow --> ValidateQuery["Validate with productQuerySchema"]
ValidateQuery --> QueryOK{"Valid?"}
QueryOK --> |No| Err["Throw ValidationError"]
QueryOK --> |Yes| List["listProducts(params)"]
List --> OkGet["Return ok(result)"]
Method --> |POST| PostFlow["Enforce rate limit"]
PostFlow --> RequireAuth["requireAuth()"]
RequireAuth --> ParseForm["Parse formData"]
ParseForm --> ValidateCreate["Validate with createProductSchema"]
ValidateCreate --> CreateOK{"Valid?"}
CreateOK --> |No| Err
CreateOK --> |Yes| Upload["uploadProductImage(file)"]
Upload --> Create["createProduct({...})"]
Create --> Created["Return created(product)"]
Err --> HandleErr["handleApiError(error)"]
OkGet --> End(["Response"])
Created --> End
HandleErr --> End
```

**Diagram sources**
- [app/api/products/route.ts:1-71](file://app/api/products/route.ts#L1-L71)
- [lib/validation/product.schema.ts:1-59](file://lib/validation/product.schema.ts#L1-L59)
- [lib/services/product.service.ts:1-180](file://lib/services/product.service.ts#L1-L180)
- [lib/http/response.ts:1-68](file://lib/http/response.ts#L1-L68)
- [lib/http/rate-limit.ts:1-127](file://lib/http/rate-limit.ts#L1-L127)
- [lib/auth/session.ts:1-59](file://lib/auth/session.ts#L1-L59)

**Section sources**
- [app/api/products/route.ts:1-71](file://app/api/products/route.ts#L1-L71)
- [lib/services/product.service.ts:1-180](file://lib/services/product.service.ts#L1-L180)
- [lib/validation/product.schema.ts:1-59](file://lib/validation/product.schema.ts#L1-L59)
- [lib/http/response.ts:1-68](file://lib/http/response.ts#L1-L68)
- [lib/http/rate-limit.ts:1-127](file://lib/http/rate-limit.ts#L1-L127)
- [lib/auth/session.ts:1-59](file://lib/auth/session.ts#L1-L59)

### Atomic Account Deletion in Auth Service
Account deletion uses a single transaction to remove dependent records in referential integrity order, followed by best-effort cleanup of external media assets.

```mermaid
flowchart TD
Entry(["deleteUserAccount(userId,password)"]) --> FindUser["Find user by id"]
FindUser --> UserFound{"Found?"}
UserFound --> |No| NotFound["Throw NotFoundError"]
UserFound --> |Yes| VerifyPwd["verifyPassword(password)"]
VerifyPwd --> PwdOK{"Valid?"}
PwdOK --> |No| Unauth["Throw UnauthorizedError"]
PwdOK --> |Yes| TxStart["prisma.$transaction(tx => ...)"]
TxStart --> DelSubs["Delete push subscriptions"]
DelSubs --> DelConvMsgs["Delete conversations & messages"]
DelConvMsgs --> DelUserMsgs["Delete sender messages"]
DelUserMsgs --> FetchProducts["Fetch user products + images"]
FetchProducts --> DelOrderItems["Delete order items for products"]
DelOrderItems --> FetchOrders["Fetch buyer orders"]
FetchOrders --> DelOrders["Delete order items & orders"]
DelOrders --> DelProducts["Delete products"]
DelProducts --> DelResetTokens["Delete password reset tokens"]
DelResetTokens --> DelUser["Delete user"]
TxStart --> Cleanup["Best-effort delete Cloudinary images"]
Cleanup --> Exit(["Done"])
NotFound --> Exit
Unauth --> Exit
```

**Diagram sources**
- [lib/services/auth.service.ts:124-187](file://lib/services/auth.service.ts#L124-L187)

**Section sources**
- [lib/services/auth.service.ts:124-187](file://lib/services/auth.service.ts#L124-L187)

### Edge Proxy and Session Enforcement
The edge proxy protects selected pages by verifying the JWT early and redirecting unauthenticated users. Server-side endpoints re-validate sessions via requireAuth for defense in depth.

```mermaid
flowchart TD
Req(["Incoming Request"]) --> Match["Match protected prefixes"]
Match --> Protected{"Protected page?"}
Protected --> |No| Next["NextResponse.next()"]
Protected --> |Yes| ReadCookie["Read 'unimarket_token'"]
ReadCookie --> Verify["verifyEdgeJwt(token, secret)"]
Verify --> HasSession{"Session valid?"}
HasSession --> |No| Redirect["Redirect to /auth/login?redirect=..."]
HasSession --> |Yes| Next
```

**Diagram sources**
- [proxy.ts:1-63](file://proxy.ts#L1-L63)

**Section sources**
- [proxy.ts:1-63](file://proxy.ts#L1-L63)
- [lib/auth/session.ts:1-59](file://lib/auth/session.ts#L1-L59)

## Dependency Analysis
The following diagram shows how API routes depend on shared infrastructure, validation schemas, and domain services, which in turn depend on the Prisma singleton and environment configuration.

```mermaid
graph LR
R1["app/api/auth/login/route.ts"] --> RL["lib/http/rate-limit.ts"]
R1 --> SCH["lib/validation/auth.schema.ts"]
R1 --> SRV["lib/services/auth.service.ts"]
R1 --> RESP["lib/http/response.ts"]
R2["app/api/products/route.ts"] --> RL
R2 --> PSCH["lib/validation/product.schema.ts"]
R2 --> PSRV["lib/services/product.service.ts"]
R2 --> RESP
SRV --> PRISMA["lib/prisma.ts"]
PSRV --> PRISMA
SRV --> ENV["lib/config/env.ts"]
PSRV --> ENV
```

**Diagram sources**
- [app/api/auth/login/route.ts:1-26](file://app/api/auth/login/route.ts#L1-L26)
- [app/api/products/route.ts:1-71](file://app/api/products/route.ts#L1-L71)
- [lib/http/rate-limit.ts:1-127](file://lib/http/rate-limit.ts#L1-L127)
- [lib/validation/auth.schema.ts:1-65](file://lib/validation/auth.schema.ts#L1-L65)
- [lib/validation/product.schema.ts:1-59](file://lib/validation/product.schema.ts#L1-L59)
- [lib/services/auth.service.ts:1-187](file://lib/services/auth.service.ts#L1-L187)
- [lib/services/product.service.ts:1-180](file://lib/services/product.service.ts#L1-L180)
- [lib/prisma.ts:1-18](file://lib/prisma.ts#L1-L18)
- [lib/config/env.ts:1-85](file://lib/config/env.ts#L1-L85)

**Section sources**
- [app/api/auth/login/route.ts:1-26](file://app/api/auth/login/route.ts#L1-L26)
- [app/api/products/route.ts:1-71](file://app/api/products/route.ts#L1-L71)
- [lib/http/rate-limit.ts:1-127](file://lib/http/rate-limit.ts#L1-L127)
- [lib/validation/auth.schema.ts:1-65](file://lib/validation/auth.schema.ts#L1-L65)
- [lib/validation/product.schema.ts:1-59](file://lib/validation/product.schema.ts#L1-L59)
- [lib/services/auth.service.ts:1-187](file://lib/services/auth.service.ts#L1-L187)
- [lib/services/product.service.ts:1-180](file://lib/services/product.service.ts#L1-L180)
- [lib/prisma.ts:1-18](file://lib/prisma.ts#L1-L18)
- [lib/config/env.ts:1-85](file://lib/config/env.ts#L1-L85)

## Performance Considerations
- Prisma Singleton: A global Prisma client prevents connection pool exhaustion during development and reduces cold-start overhead. Logging is restricted to non-production environments to avoid leaking sensitive payloads.
- Sliding Window Rate Limiting: In-memory buckets provide fast local enforcement with automatic eviction. When Upstash Redis is configured, distributed counting is used; otherwise, it falls back gracefully to the in-memory implementation.
- Parallel Queries: Product listing uses parallel count and findMany to minimize latency.
- Best-Effort External Cleanup: Media deletions after critical transactions use settled promises to avoid blocking responses.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
- Validation Errors: Zod errors are normalized into a consistent JSON structure with code, message, and details. Check the first issue path and message for quick fixes.
- Authorization Failures: requireAuth throws an unauthorized error when no valid session is present. Ensure the HttpOnly cookie is set and the JWT secret is configured.
- Rate Limiting: Exceeding limits returns a 429 with Retry-After. If Redis is misconfigured, the limiter falls back to in-memory mode.
- Internal Errors: Unknown exceptions are logged and mapped to a generic internal server error without leaking internals.

**Section sources**
- [lib/http/response.ts:1-68](file://lib/http/response.ts#L1-L68)
- [lib/http/errors.ts:1-56](file://lib/http/errors.ts#L1-L56)
- [lib/http/rate-limit.ts:1-127](file://lib/http/rate-limit.ts#L1-L127)
- [lib/auth/session.ts:1-59](file://lib/auth/session.ts#L1-L59)

## Conclusion
UniMarket’s layered architecture achieves high cohesion and low coupling by confining transport concerns to thin API controllers and moving all business logic into domain services. Validation schemas centralize input rules, while infrastructure modules standardize errors, responses, rate limiting, and configuration. Atomic transactions and fail-closed settings improve reliability and security. This structure supports maintainability and scalability across evolving features and deployment topologies.

[No sources needed since this section summarizes without analyzing specific files]