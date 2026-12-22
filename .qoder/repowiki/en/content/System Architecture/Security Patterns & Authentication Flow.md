# Security Patterns & Authentication Flow

<cite>
**Referenced Files in This Document**
- [proxy.ts](file://proxy.ts)
- [SECURITY.md](file://docs/SECURITY.md)
- [schema.prisma](file://prisma/schema.prisma)
- [login/route.ts](file://app/api/auth/login/route.ts)
- [logout/route.ts](file://app/api/auth/logout/route.ts)
- [delete-account/route.ts](file://app/api/auth/delete-account/route.ts)
- [send-code/route.ts](file://app/api/auth/send-code/route.ts)
- [verify-code/route.ts](file://app/api/auth/verify-code/route.ts)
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
This document explains UniMarket’s security model with a focus on authentication, authorization, input validation, rate limiting, and secure data deletion. It covers:
- JWT-based authentication using HS256, HttpOnly cookies, SameSite=Lax, and Secure in production
- Multi-layered protection via route proxying and server-side session checks
- Password hashing with bcryptjs at 12 rounds
- HMAC-signed verification codes for email OTP flows
- Sliding window rate limiting with Retry-After headers and IP/user throttling
- Secure account deletion transaction preserving referential integrity
- XSS prevention, CSRF considerations, and input sanitization patterns

## Project Structure
UniMarket is a Next.js application with API routes under app/api and shared utilities in lib. Security-critical pieces include:
- Route-level middleware/proxy for protected pages
- API endpoints for auth, OTP, and account operations
- Prisma schema defining relational data and cascade behavior
- Documentation summarizing security controls

```mermaid
graph TB
subgraph "Edge Proxy"
P["proxy.ts"]
end
subgraph "API Routes"
L["app/api/auth/login/route.ts"]
LG["app/api/auth/logout/route.ts"]
D["app/api/auth/delete-account/route.ts"]
S["app/api/auth/send-code/route.ts"]
V["app/api/auth/verify-code/route.ts"]
end
subgraph "Data Layer"
DB["PostgreSQL (Prisma)"]
end
P --> L
P --> S
P --> V
P --> D
P --> LG
L --> DB
S --> DB
V --> DB
D --> DB
```

**Diagram sources**
- [proxy.ts:1-63](file://proxy.ts#L1-L63)
- [login/route.ts:1-26](file://app/api/auth/login/route.ts#L1-L26)
- [logout/route.ts:1-9](file://app/api/auth/logout/route.ts#L1-L9)
- [delete-account/route.ts:1-30](file://app/api/auth/delete-account/route.ts#L1-L30)
- [send-code/route.ts:1-30](file://app/api/auth/send-code/route.ts#L1-L30)
- [verify-code/route.ts:1-38](file://app/api/auth/verify-code/route.ts#L1-L38)

**Section sources**
- [proxy.ts:1-63](file://proxy.ts#L1-L63)
- [SECURITY.md:1-63](file://docs/SECURITY.md#L1-L63)

## Core Components
- JWT session cookie: HS256 signed, HttpOnly, SameSite=Lax, Secure in production; never stored in localStorage to mitigate XSS theft
- Route protection: Edge proxy enforces authentication for sensitive pages before rendering
- Server-side authorization: requireAuth() validates sessions on API endpoints
- Password hashing: bcryptjs with 12 rounds
- Email OTP: server-generated code, HMAC-SHA256 signature stored in HttpOnly cookie, constant-time verification
- Rate limiting: sliding window per namespace with Retry-After headers; applied to login, registration, password reset, OTP send/verify, uploads, product creation, messaging, and AI support
- Input validation: strict Zod schemas for JSON bodies, query params, and route IDs
- XSS prevention: no dangerouslySetInnerHTML; product descriptions and messages rendered as safe text
- File upload security: MIME allowlist, size limits, magic bytes inspection
- CSP and HSTS: configured via Next config headers

**Section sources**
- [SECURITY.md:1-63](file://docs/SECURITY.md#L1-L63)

## Architecture Overview
The authentication and authorization flow spans edge routing, API handlers, and the database layer. The proxy intercepts requests to protected pages, verifies the JWT cookie, and redirects unauthenticated users. API endpoints validate inputs, enforce rate limits, check sessions, and perform business logic with secure primitives.

```mermaid
sequenceDiagram
participant Client as "Browser"
participant Proxy as "Edge Proxy<br/>proxy.ts"
participant Login as "Login API<br/>login/route.ts"
participant Session as "Session Cookie"
participant DB as "Database"
Client->>Proxy : GET /home
Proxy->>Session : Read "unimarket_token"
alt Token valid
Proxy-->>Client : Serve page
else No token or invalid
Proxy-->>Client : Redirect to /auth/login?redirect=/home
end
Client->>Login : POST /api/auth/login {email,password}
Login->>DB : Authenticate user
DB-->>Login : User + JWT
Login-->>Client : 200 OK + Set-Cookie(HttpOnly,SameSite=Lax,Secure)
```

**Diagram sources**
- [proxy.ts:1-63](file://proxy.ts#L1-L63)
- [login/route.ts:1-26](file://app/api/auth/login/route.ts#L1-L26)

## Detailed Component Analysis

### JWT-Based Authentication Flow
- Signing algorithm: HS256 explicitly enforced during both signing and verification to prevent algorithm confusion attacks
- Cookie flags: HttpOnly prevents JS access; SameSite=Lax mitigates CSRF; Secure enabled in production
- Fail-closed secrets: Missing JWT_SECRET causes authentication to fail safely
- Session lifecycle: Login sets a signed JWT cookie; logout clears it

```mermaid
flowchart TD
Start(["POST /api/auth/login"]) --> Validate["Validate payload with schema"]
Validate --> RateLimit["Apply sliding window rate limit"]
RateLimit --> Auth["Authenticate credentials"]
Auth --> SignJWT["Sign JWT with HS256"]
SignJWT --> SetCookie["Set-Cookie: HttpOnly, SameSite=Lax, Secure(prod)"]
SetCookie --> Done(["Return success response"])
```

**Diagram sources**
- [login/route.ts:1-26](file://app/api/auth/login/route.ts#L1-L26)

**Section sources**
- [SECURITY.md:1-63](file://docs/SECURITY.md#L1-L63)
- [login/route.ts:1-26](file://app/api/auth/login/route.ts#L1-L26)
- [logout/route.ts:1-9](file://app/api/auth/logout/route.ts#L1-L9)

### Route Protection with proxy.ts
- Protected prefixes: /home, /market/create, /profile, /chat, /ai-support
- Behavior:
  - Unauthenticated request to protected route → redirect to /auth/login with safe relative redirect parameter
  - Authenticated request to auth pages → redirect to /market
  - Public routes pass through

```mermaid
flowchart TD
Req(["Incoming Request"]) --> CheckProtected{"Is path protected?"}
CheckProtected --> |No| Next["NextResponse.next()"]
CheckProtected --> |Yes| ReadToken["Read 'unimarket_token' cookie"]
ReadToken --> Verify["Verify JWT (HS256)"]
Verify --> Valid{"Valid session?"}
Valid --> |Yes| Next
Valid --> |No| Redirect["Redirect to /auth/login?redirect=<safe-relative-path>"]
```

**Diagram sources**
- [proxy.ts:1-63](file://proxy.ts#L1-L63)

**Section sources**
- [proxy.ts:1-63](file://proxy.ts#L1-L63)

### Authorization and Ownership Checks
- Server-side membership and ownership are validated in API handlers:
  - Chat endpoints verify that the authenticated user belongs to the conversation
  - Product PATCH/DELETE ensure sellerId matches the session userId
  - Support endpoint requires an authenticated session

These checks prevent IDOR and unauthorized actions beyond mere authentication.

**Section sources**
- [SECURITY.md:1-63](file://docs/SECURITY.md#L1-L63)

### Email OTP Verification with HMAC-Signed Cookies
- Code generation: server-side random 6-digit code
- Storage: HMAC-SHA256 digest stored in an HttpOnly cookie; original code sent via email
- Verification: constant-time comparison ensures timing attack resistance
- Flow:
  - Send code: create challenge cookie and send email
  - Verify code: validate cookie against provided code, then clear challenge and set verified cookie

```mermaid
sequenceDiagram
participant Client as "Browser"
participant Send as "send-code/route.ts"
participant Verify as "verify-code/route.ts"
participant Cookie as "HttpOnly Challenge Cookie"
Client->>Send : POST {email}
Send-->>Client : Set-Cookie(HMAC(email,code)) + Email(code)
Client->>Verify : POST {email, code}
Verify->>Cookie : Read challenge
Verify->>Verify : Constant-time verify HMAC
alt Valid
Verify-->>Client : Clear challenge + Set verified cookie
else Invalid
Verify-->>Client : Error
end
```

**Diagram sources**
- [send-code/route.ts:1-30](file://app/api/auth/send-code/route.ts#L1-L30)
- [verify-code/route.ts:1-38](file://app/api/auth/verify-code/route.ts#L1-L38)

**Section sources**
- [SECURITY.md:1-63](file://docs/SECURITY.md#L1-L63)
- [send-code/route.ts:1-30](file://app/api/auth/send-code/route.ts#L1-L30)
- [verify-code/route.ts:1-38](file://app/api/auth/verify-code/route.ts#L1-L38)

### Sliding Window Rate Limiting
- Implementation: sliding window limiter applied across sensitive endpoints (login, register, password reset/change, OTP send/verify, image upload, product creation, messaging, AI support)
- Headers: includes Retry-After when throttled
- Throttling dimensions: IP-based and user-based namespaces where applicable

```mermaid
flowchart TD
Entry(["Request"]) --> Namespace["Resolve namespace (e.g., auth:login)"]
Namespace --> Count["Count requests in window"]
Count --> Allowed{"Within limit?"}
Allowed --> |Yes| Proceed["Continue handler"]
Allowed --> |No| Throttle["Respond 429 with Retry-After header"]
```

**Diagram sources**
- [SECURITY.md:1-63](file://docs/SECURITY.md#L1-L63)

**Section sources**
- [SECURITY.md:1-63](file://docs/SECURITY.md#L1-L63)

### Secure Account Deletion Transaction
- Requires authenticated session and re-authentication via password confirmation
- Deletes related resources while maintaining referential integrity:
  - Push subscriptions (cascade defined in schema)
  - Messages and conversations
  - Order items and orders
  - Products
  - Recovery tokens
- Clears session cookie upon successful deletion

```mermaid
flowchart TD
Start(["POST /api/auth/delete-account"]) --> RequireAuth["requireAuth()"]
RequireAuth --> Validate["Validate password with schema"]
Validate --> RateLimit["Apply rate limit"]
RateLimit --> DeleteTx["Delete account transaction:<br/>subscriptions, messages, conversations,<br/>order items, orders, products, recovery tokens"]
DeleteTx --> ClearSession["Clear session cookie"]
ClearSession --> Done(["Success response"])
```

**Diagram sources**
- [delete-account/route.ts:1-30](file://app/api/auth/delete-account/route.ts#L1-L30)
- [schema.prisma:1-108](file://prisma/schema.prisma#L1-L108)

**Section sources**
- [delete-account/route.ts:1-30](file://app/api/auth/delete-account/route.ts#L1-L30)
- [schema.prisma:1-108](file://prisma/schema.prisma#L1-L108)

### XSS Prevention, CSRF Protection, and Input Sanitization
- XSS prevention:
  - No use of dangerouslySetInnerHTML; content rendered as plain text
  - Strict URL allowlist for profile pictures
- CSRF protection:
  - SameSite=Lax cookies reduce cross-site request risk
  - Enforce HTTPS and HSTS via Next config headers
- Input sanitization:
  - Zod schemas validate all JSON payloads, query parameters, and route IDs
  - Uploads restricted by MIME type, size, and magic bytes inspection

**Section sources**
- [SECURITY.md:1-63](file://docs/SECURITY.md#L1-L63)

## Dependency Analysis
Key dependencies and relationships:
- proxy.ts depends on edge JWT verification and cookie reading
- API routes depend on:
  - Validation schemas
  - Rate limiter
  - Session helpers (requireAuth, build/clear cookies)
  - Services for authentication, email, and account deletion
- Database schema defines relations and cascade deletes for push subscriptions

```mermaid
graph LR
Proxy["proxy.ts"] --> EdgeJWT["verifyEdgeJwt"]
Login["login/route.ts"] --> Schema["loginSchema"]
Login --> Limiter["rate-limit"]
Login --> Session["session helpers"]
Send["send-code/route.ts"] --> Limiter
Verify["verify-code/route.ts"] --> Limiter
Delete["delete-account/route.ts"] --> Limiter
Delete --> Session
Delete --> Service["auth.service"]
Service --> DB["PostgreSQL"]
```

**Diagram sources**
- [proxy.ts:1-63](file://proxy.ts#L1-L63)
- [login/route.ts:1-26](file://app/api/auth/login/route.ts#L1-L26)
- [send-code/route.ts:1-30](file://app/api/auth/send-code/route.ts#L1-L30)
- [verify-code/route.ts:1-38](file://app/api/auth/verify-code/route.ts#L1-L38)
- [delete-account/route.ts:1-30](file://app/api/auth/delete-account/route.ts#L1-L30)

**Section sources**
- [proxy.ts:1-63](file://proxy.ts#L1-L63)
- [login/route.ts:1-26](file://app/api/auth/login/route.ts#L1-L26)
- [send-code/route.ts:1-30](file://app/api/auth/send-code/route.ts#L1-L30)
- [verify-code/route.ts:1-38](file://app/api/auth/verify-code/route.ts#L1-L38)
- [delete-account/route.ts:1-30](file://app/api/auth/delete-account/route.ts#L1-L30)

## Performance Considerations
- Use edge JWT verification for fast, low-latency session checks on protected routes
- Apply rate limiting at the earliest stage to protect downstream services
- Prefer streaming or pagination for large datasets (e.g., chat streams)
- Keep cookie payloads minimal to reduce overhead
- Ensure database indexes exist for frequent queries (e.g., userId indexes)

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- Authentication fails unexpectedly:
  - Ensure JWT_SECRET is defined; missing secret causes fail-closed behavior
  - Confirm HS256 is used consistently for sign and verify
- Sessions not persisting:
  - Verify cookies are set with HttpOnly, SameSite=Lax, and Secure in production
  - Check CORS and proxy settings if behind a reverse proxy
- Rate limiting errors:
  - Inspect Retry-After header and adjust client retry backoff
  - Review namespace configuration for correct IP/user scoping
- OTP verification failures:
  - Ensure HMAC challenge cookie exists and is not expired
  - Confirm constant-time verification is used
- Account deletion not removing related records:
  - Confirm cascade rules and transactional delete order in service layer

**Section sources**
- [SECURITY.md:1-63](file://docs/SECURITY.md#L1-L63)

## Conclusion
UniMarket employs a defense-in-depth strategy combining secure session management, explicit algorithm enforcement, robust password hashing, HMAC-signed OTPs, strict input validation, comprehensive rate limiting, and careful deletion transactions. Together with XSS prevention and hardened HTTP headers, these measures provide strong protection for user accounts and data.

[No sources needed since this section summarizes without analyzing specific files]