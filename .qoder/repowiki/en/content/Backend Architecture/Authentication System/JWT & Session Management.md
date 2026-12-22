# JWT & Session Management

<cite>
**Referenced Files in This Document**
- [jwt.ts](file://lib/auth/jwt.ts)
- [session.ts](file://lib/auth/session.ts)
- [edge-jwt.ts](file://lib/auth/edge-jwt.ts)
- [env.ts](file://lib/config/env.ts)
- [auth.service.ts](file://lib/services/auth.service.ts)
- [types.ts](file://lib/types.ts)
- [login.route.ts](file://app/api/auth/login/route.ts)
- [logout.route.ts](file://app/api/auth/logout/route.ts)
- [SECURITY.md](file://docs/SECURITY.md)
- [API.md](file://docs/API.md)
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
This document explains how UniMarket issues, stores, validates, and secures JWT session tokens. It focuses on the signSessionToken() function that creates signed HS256 JWTs with user context and expiration, HTTP-only cookie storage, token refresh considerations, and validation flows across Node.js and Edge runtimes. It also covers security measures (CSRF, XSS prevention, secure cookies), common issues (token theft, hijacking, clock skew), and configuration options for token lifetime and signing keys.

## Project Structure
JWT and session handling are implemented in a small set of focused modules:
- Token signing and verification: lib/auth/jwt.ts
- Cookie helpers and session extraction: lib/auth/session.ts
- Edge-compatible verifier for middleware: lib/auth/edge-jwt.ts
- Environment configuration (secrets, TTL): lib/config/env.ts
- Authentication service that signs tokens after login/register: lib/services/auth.service.ts
- API routes that issue or clear session cookies: app/api/auth/login/route.ts, app/api/auth/logout/route.ts
- Shared types for JWT payload: lib/types.ts
- Security policy and API reference: docs/SECURITY.md, docs/API.md

```mermaid
graph TB
subgraph "Auth Core"
jwt["lib/auth/jwt.ts"]
session["lib/auth/session.ts"]
edge["lib/auth/edge-jwt.ts"]
env["lib/config/env.ts"]
types["lib/types.ts"]
end
subgraph "Services"
authSvc["lib/services/auth.service.ts"]
end
subgraph "API Routes"
loginRoute["app/api/auth/login/route.ts"]
logoutRoute["app/api/auth/logout/route.ts"]
end
jwt --> env
jwt --> types
session --> jwt
session --> env
edge --> env
authSvc --> jwt
loginRoute --> session
logoutRoute --> session
```

**Diagram sources**
- [jwt.ts:1-46](file://lib/auth/jwt.ts#L1-L46)
- [session.ts:1-59](file://lib/auth/session.ts#L1-L59)
- [edge-jwt.ts:1-65](file://lib/auth/edge-jwt.ts#L1-L65)
- [env.ts:1-85](file://lib/config/env.ts#L1-L85)
- [auth.service.ts:1-187](file://lib/services/auth.service.ts#L1-L187)
- [login.route.ts:1-26](file://app/api/auth/login/route.ts#L1-L26)
- [logout.route.ts:1-9](file://app/api/auth/logout/route.ts#L1-L9)

**Section sources**
- [jwt.ts:1-46](file://lib/auth/jwt.ts#L1-L46)
- [session.ts:1-59](file://lib/auth/session.ts#L1-L59)
- [edge-jwt.ts:1-65](file://lib/auth/edge-jwt.ts#L1-L65)
- [env.ts:1-85](file://lib/config/env.ts#L1-L85)
- [auth.service.ts:1-187](file://lib/services/auth.service.ts#L1-L187)
- [login.route.ts:1-26](file://app/api/auth/login/route.ts#L1-L26)
- [logout.route.ts:1-9](file://app/api/auth/logout/route.ts#L1-L9)

## Core Components
- signSessionToken(): Creates an HS256-signed JWT containing minimal user identity (sub and email) with an expiration derived from environment configuration.
- verifySessionToken(): Validates the signature, enforces algorithm HS256, checks required claims, and returns a typed SessionIdentity.
- getSession()/requireAuth(): Extracts the HttpOnly cookie, verifies it, and either returns the session or throws an unauthorized error.
- buildSessionCookie()/buildClearedSessionCookie(): Serialize secure cookie headers for issuing or clearing the session.
- verifyEdgeJwt(): Edge runtime verifier using Web Crypto API to validate HS256 tokens without Node crypto.

Key behaviors:
- Algorithm is explicitly restricted to HS256 to prevent algorithm confusion attacks.
- Expiration is controlled by JWT_EXPIRES_IN; defaults to 3600 seconds if invalid.
- Cookies are HttpOnly, SameSite=Lax, Secure in production, path="/".

**Section sources**
- [jwt.ts:15-45](file://lib/auth/jwt.ts#L15-L45)
- [session.ts:11-58](file://lib/auth/session.ts#L11-L58)
- [edge-jwt.ts:16-64](file://lib/auth/edge-jwt.ts#L16-L64)
- [env.ts:24-31](file://lib/config/env.ts#L24-L31)

## Architecture Overview
The authentication flow issues a short-lived HS256 JWT stored in an HttpOnly cookie. Server-side routes read and verify this cookie to establish sessions. Middleware uses an Edge-compatible verifier to protect routes before they reach handlers.

```mermaid
sequenceDiagram
participant Client as "Client"
participant Login as "POST /api/auth/login"
participant AuthSvc as "authenticateUser()"
participant Jwt as "signSessionToken()"
participant Resp as "Set-Cookie"
Client->>Login : "email, password"
Login->>AuthSvc : "validate + authenticate"
AuthSvc-->>Login : "{ user, token }"
Login->>Jwt : "signSessionToken({ userId, email })"
Jwt-->>Login : "HS256 JWT"
Login->>Resp : "Set-Cookie : unimarket_token (HttpOnly, SameSite=Lax, Secure in prod)"
Resp-->>Client : "Cookie set"
```

**Diagram sources**
- [login.route.ts:8-25](file://app/api/auth/login/route.ts#L8-L25)
- [auth.service.ts:50-70](file://lib/services/auth.service.ts#L50-L70)
- [jwt.ts:15-24](file://lib/auth/jwt.ts#L15-L24)
- [session.ts:36-44](file://lib/auth/session.ts#L36-L44)

## Detailed Component Analysis

### JWT Signing and Verification (Node.js)
- signSessionToken(identity):
  - Payload: { sub: String(userId), email }.
  - Algorithm: HS256.
  - Expiration: env.jwtExpiresInSeconds.
- verifySessionToken(token):
  - Enforces algorithms: ["HS256"].
  - Validates presence of sub and email.
  - Ensures sub is a safe positive integer.

```mermaid
flowchart TD
Start(["verifySessionToken(token)"]) --> Verify["jwt.verify(token, secret, {algorithms:['HS256']})"]
Verify --> Claims{"Has 'sub' and 'email'?"}
Claims --> |No| ThrowA["Throw 'Invalid session payload'"]
Claims --> |Yes| ParseSub["Parse sub to number"]
ParseSub --> SafeInt{"Safe positive integer?"}
SafeInt --> |No| ThrowB["Throw 'Invalid user subject in token'"]
SafeInt --> |Yes| Return["Return { userId, email }"]
```

**Diagram sources**
- [jwt.ts:30-45](file://lib/auth/jwt.ts#L30-L45)

**Section sources**
- [jwt.ts:1-46](file://lib/auth/jwt.ts#L1-L46)
- [types.ts:1-9](file://lib/types.ts#L1-L9)

### Session Storage and Validation (Cookies)
- getSession(): Reads the unimarket_token cookie and calls verifySessionToken(). Returns null on any failure.
- requireAuth(): Throws UnauthorizedError when no valid session exists.
- buildSessionCookie(token): Sets HttpOnly, Secure (production), SameSite=Lax, path="/", maxAge=jwtExpiresInSeconds.
- buildClearedSessionCookie(): Clears the cookie immediately via expires/maxAge.

```mermaid
flowchart TD
A(["getSession()"]) --> B["Read cookie 'unimarket_token'"]
B --> C{"Token present?"}
C --> |No| D["Return null"]
C --> |Yes| E["verifySessionToken(token)"]
E --> F{"Valid?"}
F --> |No| D
F --> |Yes| G["Return SessionIdentity"]
```

**Diagram sources**
- [session.ts:11-31](file://lib/auth/session.ts#L11-L31)
- [jwt.ts:30-45](file://lib/auth/jwt.ts#L30-L45)

**Section sources**
- [session.ts:1-59](file://lib/auth/session.ts#L1-L59)

### Edge Runtime Verification (Middleware)
- verifyEdgeJwt(token, secret):
  - Parses header and enforces alg === "HS256".
  - Uses Web Crypto HMAC-SHA256 to verify signature.
  - Checks exp against current time.
  - Returns minimal claims or null on any failure.

```mermaid
flowchart TD
S(["verifyEdgeJwt(token, secret)"]) --> Split["Split into header.payload.signature"]
Split --> Header["Decode header, check alg='HS256'"]
Header --> Key["Import HMAC key (SHA-256)"]
Key --> Sign["Verify signature over header.payload"]
Sign --> Exp{"exp present and not expired?"}
Exp --> |No| Null["Return null"]
Exp --> |Yes| Claims["Extract sub/email"]
Claims --> Out["Return { sub, email? }"]
```

**Diagram sources**
- [edge-jwt.ts:16-64](file://lib/auth/edge-jwt.ts#L16-L64)

**Section sources**
- [edge-jwt.ts:1-65](file://lib/auth/edge-jwt.ts#L1-L65)

### Authentication Service Integration
- registerUser(): After creating the user, signs a session token and returns both user and token.
- authenticateUser(): Verifies credentials, then signs a session token and returns safe user data plus token.

```mermaid
sequenceDiagram
participant Route as "POST /api/auth/save-user"
participant Svc as "registerUser()"
participant DB as "Prisma"
participant Jwt as "signSessionToken()"
participant Resp as "Set-Cookie"
Route->>Svc : "name, email, password, university"
Svc->>DB : "create user"
DB-->>Svc : "user record"
Svc->>Jwt : "signSessionToken({ userId, email })"
Jwt-->>Svc : "token"
Svc-->>Route : "{ user, token }"
Route->>Resp : "Set-Cookie : unimarket_token"
```

**Diagram sources**
- [auth.service.ts:23-48](file://lib/services/auth.service.ts#L23-L48)
- [jwt.ts:15-24](file://lib/auth/jwt.ts#L15-L24)
- [session.ts:36-44](file://lib/auth/session.ts#L36-L44)

**Section sources**
- [auth.service.ts:23-70](file://lib/services/auth.service.ts#L23-L70)

### Logout Flow
- POST /api/auth/logout clears the session cookie immediately.

```mermaid
sequenceDiagram
participant Client as "Client"
participant Logout as "POST /api/auth/logout"
participant Cookie as "buildClearedSessionCookie()"
Client->>Logout : "request"
Logout->>Cookie : "clear unimarket_token"
Cookie-->>Client : "Set-Cookie cleared"
```

**Diagram sources**
- [logout.route.ts:4-8](file://app/api/auth/logout/route.ts#L4-L8)
- [session.ts:49-58](file://lib/auth/session.ts#L49-L58)

**Section sources**
- [logout.route.ts:1-9](file://app/api/auth/logout/route.ts#L1-L9)
- [session.ts:49-58](file://lib/auth/session.ts#L49-L58)

### JWT Payload Structure and Signature Verification
- Payload fields:
  - sub: string (user id)
  - email: string
  - exp: number (seconds since epoch, set by expiresIn)
- Signature:
  - HS256 using env.jwtSecret.
- Verification:
  - Node: jwt.verify with algorithms=["HS256"].
  - Edge: Web Crypto HMAC-SHA256 with explicit alg check and exp validation.

[No sources needed since this section summarizes previously analyzed code]

### Token Expiration Handling
- Expiration is configured via JWT_EXPIRES_IN (default 3600).
- verifyEdgeJwt rejects tokens where Date.now() >= exp * 1000.
- verifySessionToken relies on jsonwebtoken’s built-in expiration checks.

**Section sources**
- [env.ts:27-31](file://lib/config/env.ts#L27-L31)
- [edge-jwt.ts:46-51](file://lib/auth/edge-jwt.ts#L46-L51)
- [jwt.ts:30-45](file://lib/auth/jwt.ts#L30-L45)

### Token Refresh Mechanisms
- Current implementation does not include a dedicated refresh endpoint.
- Recommended approach:
  - Use short-lived access tokens (as implemented) and re-authenticate on expiry.
  - Optionally introduce a refresh token stored securely server-side or in a separate long-lived HttpOnly cookie with rotation and revocation support.
  - Implement a refresh endpoint that issues a new access token upon validating the refresh token.

[No sources needed since this section provides general guidance]

### Security Measures
- Cookies:
  - HttpOnly, SameSite=Lax, Secure in production, path="/".
- Algorithm:
  - Explicitly HS256 on both signing and verification sides.
- Secrets:
  - Fail-closed: missing JWT_SECRET causes startup/runtime errors.
- XSS prevention:
  - No localStorage usage for tokens; strict input validation elsewhere in the app.
- CSRF:
  - SameSite=Lax mitigates cross-site requests; ensure state-changing endpoints are protected by session validation.

**Section sources**
- [session.ts:36-58](file://lib/auth/session.ts#L36-L58)
- [jwt.ts:15-45](file://lib/auth/jwt.ts#L15-L45)
- [env.ts:24-31](file://lib/config/env.ts#L24-L31)
- [SECURITY.md:7-14](file://docs/SECURITY.md#L7-L14)

### Configuration Options
- JWT_SECRET: Required signing secret.
- JWT_EXPIRES_IN: Token lifetime in seconds (default 3600).
- NODE_ENV: Controls Secure cookie behavior.
- NEXT_PUBLIC_APP_URL / APP_URL: Application base URL used elsewhere in the app.

**Section sources**
- [env.ts:17-34](file://lib/config/env.ts#L17-L34)

## Dependency Analysis
- jwt.ts depends on:
  - jsonwebtoken library
  - env.jwtSecret and env.jwtExpiresInSeconds
  - types.JWTPayload
- session.ts depends on:
  - next/headers cookies
  - cookie serialize
  - env.isProduction
  - jwt.verifySessionToken
- edge-jwt.ts depends on:
  - Web Crypto API
  - env.jwtSecret
- auth.service.ts depends on:
  - prisma
  - hashPassword/verifyPassword
  - signSessionToken
- API routes depend on:
  - session cookie builders and requireAuth

```mermaid
graph LR
env["env.ts"] --> jwt["jwt.ts"]
types["types.ts"] --> jwt
jwt --> session["session.ts"]
session --> login["login.route.ts"]
session --> logout["logout.route.ts"]
jwt --> authSvc["auth.service.ts"]
env --> edge["edge-jwt.ts"]
```

**Diagram sources**
- [env.ts:1-85](file://lib/config/env.ts#L1-L85)
- [jwt.ts:1-46](file://lib/auth/jwt.ts#L1-L46)
- [session.ts:1-59](file://lib/auth/session.ts#L1-L59)
- [auth.service.ts:1-187](file://lib/services/auth.service.ts#L1-L187)
- [login.route.ts:1-26](file://app/api/auth/login/route.ts#L1-L26)
- [logout.route.ts:1-9](file://app/api/auth/logout/route.ts#L1-L9)
- [edge-jwt.ts:1-65](file://lib/auth/edge-jwt.ts#L1-L65)

**Section sources**
- [jwt.ts:1-46](file://lib/auth/jwt.ts#L1-L46)
- [session.ts:1-59](file://lib/auth/session.ts#L1-L59)
- [edge-jwt.ts:1-65](file://lib/auth/edge-jwt.ts#L1-L65)
- [auth.service.ts:1-187](file://lib/services/auth.service.ts#L1-L187)
- [env.ts:1-85](file://lib/config/env.ts#L1-L85)

## Performance Considerations
- HS256 HMAC verification is fast and CPU-light compared to asymmetric algorithms.
- Short-lived tokens reduce the window for misuse and minimize server-side state.
- Avoid storing large payloads in JWTs; keep only minimal identity claims.
- Prefer server-side lookups for sensitive data rather than embedding it in tokens.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- Invalid or tampered token:
  - Cause: Wrong secret, malformed token, or altered signature.
  - Resolution: Ensure JWT_SECRET matches between signing and verification; confirm HS256 algorithm enforcement.
- Expired token:
  - Cause: Time elapsed beyond JWT_EXPIRES_IN or clock skew.
  - Resolution: Adjust JWT_EXPIRES_IN; synchronize server clocks; consider refresh mechanism.
- Missing cookie:
  - Cause: Browser blocked cookie due to SameSite/Secure settings or incorrect domain/path.
  - Resolution: Verify SameSite=Lax, Secure in production, path="/"; ensure HTTPS in production.
- Edge middleware rejection:
  - Cause: Non-HS256 algorithm or missing/expired claims.
  - Resolution: Confirm header.alg === "HS256" and exp present and valid.

Security best practices:
- Never expose tokens in localStorage or JavaScript variables.
- Always enforce HS256 on both ends.
- Use fail-closed secrets so misconfiguration fails securely.

**Section sources**
- [jwt.ts:30-45](file://lib/auth/jwt.ts#L30-L45)
- [edge-jwt.ts:16-64](file://lib/auth/edge-jwt.ts#L16-L64)
- [session.ts:36-58](file://lib/auth/session.ts#L36-L58)
- [env.ts:24-31](file://lib/config/env.ts#L24-L31)
- [SECURITY.md:7-14](file://docs/SECURITY.md#L7-L14)

## Conclusion
UniMarket’s JWT and session management centers on short-lived HS256 tokens stored in secure HttpOnly cookies. The design restricts algorithms, validates claims rigorously, and supports both Node.js and Edge environments. With proper configuration of JWT_SECRET and JWT_EXPIRES_IN, and adherence to secure cookie attributes, the system mitigates common threats such as XSS-based token theft, algorithm confusion, and session hijacking. For enhanced resilience, consider adding a refresh token flow with rotation and revocation.