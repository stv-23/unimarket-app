# Security Implementation

<cite>
**Referenced Files in This Document**
- [jwt.ts](file://lib/auth/jwt.ts)
- [edge-jwt.ts](file://lib/auth/edge-jwt.ts)
- [session.ts](file://lib/auth/session.ts)
- [password.ts](file://lib/auth/password.ts)
- [verification.ts](file://lib/auth/verification.ts)
- [login route.ts](file://app/api/auth/login/route.ts)
- [proxy.ts](file://proxy.ts)
- [next.config.ts](file://next.config.ts)
- [request.ts](file://lib/http/request.ts)
- [response.ts](file://lib/http/response.ts)
- [rate-limit.ts](file://lib/http/rate-limit.ts)
- [SECURITY.md](file://docs/SECURITY.md)
- [auth.test.ts](file://tests/auth.test.ts)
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
This document provides comprehensive security documentation for the Unimarket platform, covering authentication, session management, password hashing, OTP verification, input validation, CSRF and rate limiting, file upload security, authorization patterns, HTTP security headers, threat modeling, and best practices for secure extension. It is designed to be accessible to both technical and non-technical readers while remaining precise and traceable to the codebase.

## Project Structure
Security-relevant components are distributed across authentication utilities, API routes, middleware/proxy, configuration, and shared HTTP helpers:
- Authentication primitives: JWT signing/verification, Edge-compatible verifier, session cookie handling, password hashing, OTP challenge/verification cookies.
- API endpoints: Login flow using validated payloads, rate limiting, and secure cookie issuance.
- Middleware/proxy: Route protection and redirect logic with safe redirect parameter handling.
- Configuration: Global security headers and CSP policy.
- Shared HTTP layer: Input parsing/validation, standardized error responses, and rate limiting (in-memory or Redis-backed).

```mermaid
graph TB
subgraph "Client"
Browser["Browser"]
end
subgraph "Next.js App"
Proxy["proxy.ts<br/>Route Protection"]
API_Login["API /api/auth/login<br/>route.ts"]
Config["next.config.ts<br/>Security Headers"]
end
subgraph "Auth Layer"
JWT["lib/auth/jwt.ts<br/>HS256 JWT"]
EdgeJWT["lib/auth/edge-jwt.ts<br/>Edge Verifier"]
Session["lib/auth/session.ts<br/>HttpOnly Cookies"]
Password["lib/auth/password.ts<br/>bcrypt 12 rounds"]
Verification["lib/auth/verification.ts<br/>OTP Challenge"]
end
subgraph "HTTP Utilities"
Request["lib/http/request.ts<br/>Zod Validation"]
Response["lib/http/response.ts<br/>Error Handling"]
RateLimit["lib/http/rate-limit.ts<br/>Sliding Window"]
end
Browser --> Proxy
Proxy --> API_Login
API_Login --> Request
API_Login --> RateLimit
API_Login --> Session
Session --> JWT
Proxy --> EdgeJWT
Config --> Browser
API_Login --> Response
```

**Diagram sources**
- [proxy.ts:1-63](file://proxy.ts#L1-L63)
- [login route.ts:1-25](file://app/api/auth/login/route.ts#L1-L25)
- [next.config.ts:1-64](file://next.config.ts#L1-L64)
- [jwt.ts:1-46](file://lib/auth/jwt.ts#L1-L46)
- [edge-jwt.ts:1-65](file://lib/auth/edge-jwt.ts#L1-L65)
- [session.ts:1-59](file://lib/auth/session.ts#L1-L59)
- [password.ts:1-18](file://lib/auth/password.ts#L1-L18)
- [verification.ts:1-145](file://lib/auth/verification.ts#L1-L145)
- [request.ts:1-38](file://lib/http/request.ts#L1-L38)
- [response.ts:1-67](file://lib/http/response.ts#L1-L67)
- [rate-limit.ts:1-126](file://lib/http/rate-limit.ts#L1-L126)

**Section sources**
- [proxy.ts:1-63](file://proxy.ts#L1-L63)
- [login route.ts:1-25](file://app/api/auth/login/route.ts#L1-L25)
- [next.config.ts:1-64](file://next.config.ts#L1-L64)
- [jwt.ts:1-46](file://lib/auth/jwt.ts#L1-L46)
- [edge-jwt.ts:1-65](file://lib/auth/edge-jwt.ts#L1-L65)
- [session.ts:1-59](file://lib/auth/session.ts#L1-L59)
- [password.ts:1-18](file://lib/auth/password.ts#L1-L18)
- [verification.ts:1-145](file://lib/auth/verification.ts#L1-L145)
- [request.ts:1-38](file://lib/http/request.ts#L1-L38)
- [response.ts:1-67](file://lib/http/response.ts#L1-L67)
- [rate-limit.ts:1-126](file://lib/http/rate-limit.ts#L1-L126)

## Core Components
- JWT session tokens: HS256 algorithm, short-lived expiry, strict payload validation, and safe subject checks.
- Edge-compatible JWT verification: Web Crypto API-based verifier used by Next.js middleware.
- Secure session cookies: HttpOnly, SameSite=Lax, Secure in production, path=/, maxAge aligned with token TTL.
- Password hashing: bcrypt with 12 salt rounds; constant-time comparison via library.
- OTP verification: Server-generated 6-digit codes, HMAC-SHA256 hash stored in signed, HttpOnly cookies; constant-time comparison on verify.
- Input validation: Zod schemas for JSON bodies and IDs; positive integer ID parser prevents injection and type confusion.
- Rate limiting: Sliding window per IP and namespace; optional Upstash Redis backend with graceful fallback.
- Security headers: HSTS, X-Frame-Options DENY, X-Content-Type-Options nosniff, Referrer-Policy, Permissions-Policy, restrictive CSP.
- Route protection: Middleware enforces authentication for protected pages and validates redirect parameters safely.

**Section sources**
- [jwt.ts:1-46](file://lib/auth/jwt.ts#L1-L46)
- [edge-jwt.ts:1-65](file://lib/auth/edge-jwt.ts#L1-L65)
- [session.ts:1-59](file://lib/auth/session.ts#L1-L59)
- [password.ts:1-18](file://lib/auth/password.ts#L1-L18)
- [verification.ts:1-145](file://lib/auth/verification.ts#L1-L145)
- [request.ts:1-38](file://lib/http/request.ts#L1-L38)
- [rate-limit.ts:1-126](file://lib/http/rate-limit.ts#L1-L126)
- [next.config.ts:1-64](file://next.config.ts#L1-L64)
- [proxy.ts:1-63](file://proxy.ts#L1-L63)

## Architecture Overview
The platform uses a layered security architecture:
- Client requests enter through Next.js middleware/proxy that enforces authentication and safe redirects.
- API routes validate inputs with Zod, apply rate limits, authenticate sessions, and return standardized responses.
- Auth primitives handle JWT lifecycle and secure cookie issuance; OTP flows use signed cookies and HMAC hashes.
- Global security headers are applied to all responses.

```mermaid
sequenceDiagram
participant Client as "Browser"
participant Proxy as "proxy.ts"
participant API as "/api/auth/login"
participant Req as "parseJsonBody()"
participant RL as "enforceRateLimitAsync()"
participant Sess as "buildSessionCookie()"
participant JWT as "verifySessionToken()"
Client->>Proxy : GET /home (protected)
Proxy->>Proxy : Check cookie + verifyEdgeJwt()
alt No valid session
Proxy-->>Client : Redirect to /auth/login?redirect=...
else Valid session
Proxy-->>Client : Continue
end
Client->>API : POST /api/auth/login {email,password}
API->>RL : enforceRateLimitAsync("auth : login")
API->>Req : parseJsonBody(loginSchema)
API->>Sess : buildSessionCookie(token)
API-->>Client : 200 OK + Set-Cookie(HttpOnly,SameSite=Lax,Secure)
Note over JWT : Token verified server-side on subsequent requests
```

**Diagram sources**
- [proxy.ts:1-63](file://proxy.ts#L1-L63)
- [login route.ts:1-25](file://app/api/auth/login/route.ts#L1-L25)
- [request.ts:1-38](file://lib/http/request.ts#L1-L38)
- [rate-limit.ts:1-126](file://lib/http/rate-limit.ts#L1-L126)
- [session.ts:1-59](file://lib/auth/session.ts#L1-L59)
- [jwt.ts:1-46](file://lib/auth/jwt.ts#L1-L46)

## Detailed Component Analysis

### JWT Authentication System
- Token generation: HS256-signed JWT with explicit algorithm restriction and short TTL from environment.
- Token verification: Strict algorithms list, payload shape checks, and safe integer user ID validation.
- Edge runtime support: Web Crypto API verifier validates header, signature, expiration, and required fields without Node dependencies.

```mermaid
classDiagram
class JwtModule {
+signSessionToken(identity) string
+verifySessionToken(token) SessionIdentity
}
class EdgeJwtModule {
+verifyEdgeJwt(token, secret) Promise~{sub,email}|null~
}
class SessionModule {
+getSession() Promise~SessionIdentity|null~
+requireAuth() Promise~SessionIdentity~
+buildSessionCookie(token) string
+buildClearedSessionCookie() string
}
JwtModule --> SessionModule : "used by"
EdgeJwtModule --> SessionModule : "used by proxy"
```

**Diagram sources**
- [jwt.ts:1-46](file://lib/auth/jwt.ts#L1-L46)
- [edge-jwt.ts:1-65](file://lib/auth/edge-jwt.ts#L1-L65)
- [session.ts:1-59](file://lib/auth/session.ts#L1-L59)

**Section sources**
- [jwt.ts:1-46](file://lib/auth/jwt.ts#L1-L46)
- [edge-jwt.ts:1-65](file://lib/auth/edge-jwt.ts#L1-L65)
- [session.ts:1-59](file://lib/auth/session.ts#L1-L59)

### Secure Cookie Handling
- HttpOnly flags prevent JavaScript access to session cookies.
- SameSite=Lax mitigates CSRF on cross-site navigation.
- Secure flag enabled in production to enforce HTTPS transport.
- Path set to root; maxAge matches JWT TTL for consistent lifetime.
- Clearing cookie sets expires to epoch and maxAge to 0.

**Section sources**
- [session.ts:1-59](file://lib/auth/session.ts#L1-L59)

### Password Security and OTP Verification
- Passwords hashed with bcrypt at 12 rounds; verification uses library’s constant-time compare.
- OTP generated server-side with cryptographically secure random; HMAC-SHA256 hash stored in signed, HttpOnly cookies.
- Verification normalizes email, checks purpose and fields, and compares hashes in constant time.
- Verified proof cookie issued after successful OTP check with separate TTL.

```mermaid
flowchart TD
Start(["Start OTP Flow"]) --> Generate["Generate 6-digit OTP"]
Generate --> Hash["Compute HMAC-SHA256(email:code)"]
Hash --> Sign["Sign JWT with purpose=email_challenge"]
Sign --> SetCookie["Set HttpOnly challenge cookie"]
SetCookie --> Verify{"User submits code"}
Verify --> |Invalid| Reject["Return false"]
Verify --> |Valid| Compare["Constant-time compare hashes"]
Compare --> IssueVerified["Issue email_verified cookie"]
IssueVerified --> End(["End"])
Reject --> End
```

**Diagram sources**
- [verification.ts:1-145](file://lib/auth/verification.ts#L1-L145)
- [password.ts:1-18](file://lib/auth/password.ts#L1-L18)

**Section sources**
- [verification.ts:1-145](file://lib/auth/verification.ts#L1-L145)
- [password.ts:1-18](file://lib/auth/password.ts#L1-L18)

### Input Validation and Injection/XSS Prevention
- JSON body parsing enforced via Zod schemas; invalid payloads raise structured validation errors.
- Route IDs parsed as strictly positive integers to prevent injection and type confusion.
- Product descriptions and messages rendered as plain text in React to avoid XSS vectors.
- Public endpoints do not expose sensitive seller data such as email or password hashes.
- Profile avatar URLs restricted to a trusted Cloudinary domain.

**Section sources**
- [request.ts:1-38](file://lib/http/request.ts#L1-L38)
- [response.ts:1-67](file://lib/http/response.ts#L1-L67)
- [SECURITY.md:28-34](file://docs/SECURITY.md#L28-L34)

### CSRF Protection
- CSRF mitigation achieved via:
  - SameSite=Lax on session cookies.
  - Restrictive Content-Security-Policy with form-action 'self'.
  - Protected routes requiring authenticated sessions before serving content.

**Section sources**
- [session.ts:1-59](file://lib/auth/session.ts#L1-L59)
- [next.config.ts:1-64](file://next.config.ts#L1-L64)
- [proxy.ts:1-63](file://proxy.ts#L1-L63)

### Rate Limiting and DDoS Mitigation
- Sliding-window limiter tracks timestamps per client IP and action namespace.
- Optional Upstash Redis backend enables distributed rate limiting with pipeline operations; falls back to in-memory store on failure.
- Returns Retry-After header on limit exceeded; standardized error response includes code and message.

```mermaid
flowchart TD
Enter(["Request enters"]) --> Identify["Identify client IP and namespace"]
Identify --> CheckRedis{"Redis configured?"}
CheckRedis --> |No| InMemory["In-memory sliding window"]
CheckRedis --> |Yes| Pipeline["Upstash pipeline INCR/PEXPIRE/PTTL"]
InMemory --> Count{"Exceeded?"}
Pipeline --> Count
Count --> |Yes| Throttle["Throw RateLimitError + Retry-After"]
Count --> |No| Allow["Allow request"]
Throttle --> Exit(["Exit"])
Allow --> Exit
```

**Diagram sources**
- [rate-limit.ts:1-126](file://lib/http/rate-limit.ts#L1-L126)
- [response.ts:1-67](file://lib/http/response.ts#L1-L67)

**Section sources**
- [rate-limit.ts:1-126](file://lib/http/rate-limit.ts#L1-L126)
- [response.ts:1-67](file://lib/http/response.ts#L1-L67)

### File Upload Security
- MIME whitelist restricts uploads to image types.
- Strict size limit enforced.
- Magic bytes inspection rejects disguised HTML/SVG/executables.
- Integration with Cloudinary for storage and CDN delivery.

[No sources needed since this section summarizes documented behavior]

### Authorization Patterns (IDOR Prevention and RBAC)
- Server-side membership and ownership checks ensure users can only access resources they belong to or own.
- Examples include chat conversation membership checks and product ownership verification.
- Support endpoints require authenticated sessions to prevent anonymous abuse.

[No sources needed since this section summarizes documented behavior]

### Security Headers Configuration
- HSTS with long max-age, includeSubDomains, and preload.
- X-Frame-Options DENY to prevent clickjacking.
- X-Content-Type-Options nosniff to prevent MIME sniffing.
- Referrer-Policy strict-origin-when-cross-origin.
- Permissions-Policy disabling camera, microphone, geolocation.
- CSP restricting default-src to self, allowing specific Cloudinary domains for images/connect, and disallowing frame ancestors.

**Section sources**
- [next.config.ts:1-64](file://next.config.ts#L1-L64)

### Threat Modeling Analysis
- Risks addressed:
  - Session theft via XSS mitigated by HttpOnly cookies and no localStorage usage.
  - Algorithm confusion prevented by explicit HS256 enforcement.
  - Open redirect mitigated by validating redirect parameters to internal relative paths.
  - Enumeration attacks mitigated by generic responses for account existence checks.
  - Brute force mitigated by rate limiting and strong password policies.
  - Malicious uploads blocked by MIME whitelisting, magic bytes inspection, and size limits.
  - Clickjacking mitigated by X-Frame-Options and CSP frame-ancestors.

[No sources needed since this section synthesizes documented protections]

### Best Practices for Extending the Platform Securely
- Always validate inputs with Zod before processing; never trust client-provided IDs or payloads.
- Enforce HS256-only JWTs and validate payload shapes and numeric subjects.
- Use HttpOnly, SameSite=Lax, and Secure cookies; align maxAge with token TTL.
- Apply rate limiting to all state-changing endpoints; prefer Redis-backed limiter in multi-instance deployments.
- Render user-generated content as plain text; avoid dangerouslySetInnerHTML.
- Restrict external resources via CSP and remotePatterns; allow only trusted origins.
- Implement server-side ownership/membership checks for every resource operation.
- Keep secrets out of defaults; fail closed when missing.

[No sources needed since this section provides general guidance]

## Dependency Analysis
Security-critical dependencies and their relationships:
- API login depends on Zod validation, rate limiting, session cookie building, and auth service.
- Proxy depends on Edge JWT verifier and environment secret.
- Session module depends on JWT verification and environment settings.
- Verification module depends on crypto, JWT signing, and environment secret.
- Rate limiter depends on environment Redis config and returns standardized errors.

```mermaid
graph LR
Login["/api/auth/login"] --> Validate["parseJsonBody(Zod)"]
Login --> RL["enforceRateLimitAsync"]
Login --> Sess["buildSessionCookie"]
Sess --> JWT["verifySessionToken"]
Proxy["proxy.ts"] --> Edge["verifyEdgeJwt"]
Verify["verification.ts"] --> JWT
RL --> Resp["handleApiError(RateLimitError)"]
```

**Diagram sources**
- [login route.ts:1-25](file://app/api/auth/login/route.ts#L1-L25)
- [request.ts:1-38](file://lib/http/request.ts#L1-L38)
- [rate-limit.ts:1-126](file://lib/http/rate-limit.ts#L1-L126)
- [session.ts:1-59](file://lib/auth/session.ts#L1-L59)
- [jwt.ts:1-46](file://lib/auth/jwt.ts#L1-L46)
- [edge-jwt.ts:1-65](file://lib/auth/edge-jwt.ts#L1-L65)
- [verification.ts:1-145](file://lib/auth/verification.ts#L1-L145)
- [response.ts:1-67](file://lib/http/response.ts#L1-L67)

**Section sources**
- [login route.ts:1-25](file://app/api/auth/login/route.ts#L1-L25)
- [request.ts:1-38](file://lib/http/request.ts#L1-L38)
- [rate-limit.ts:1-126](file://lib/http/rate-limit.ts#L1-L126)
- [session.ts:1-59](file://lib/auth/session.ts#L1-L59)
- [jwt.ts:1-46](file://lib/auth/jwt.ts#L1-L46)
- [edge-jwt.ts:1-65](file://lib/auth/edge-jwt.ts#L1-L65)
- [verification.ts:1-145](file://lib/auth/verification.ts#L1-L145)
- [response.ts:1-67](file://lib/http/response.ts#L1-L67)

## Performance Considerations
- JWT verification is lightweight; keep TTL short to reduce exposure window.
- Rate limiter buckets are cleaned periodically; consider Redis for high-throughput environments.
- Bcrypt cost factor balances security and latency; monitor CPU usage under load.
- CSP and headers add minimal overhead but significantly improve security posture.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
- Invalid or tampered JWTs:
  - Verify HS256 algorithm and secret; ensure payload contains required fields and valid user ID.
- Rate limiting errors:
  - Check Retry-After header and adjust thresholds; confirm Redis configuration if used.
- Validation failures:
  - Inspect Zod error details returned by standardized error handler; ensure schema matches expected input.
- Cookie issues:
  - Confirm HttpOnly, SameSite, Secure flags; ensure maxAge aligns with JWT TTL.
- OTP verification failures:
  - Ensure email normalization and constant-time comparison; verify challenge cookie presence and TTL.

**Section sources**
- [jwt.ts:1-46](file://lib/auth/jwt.ts#L1-L46)
- [edge-jwt.ts:1-65](file://lib/auth/edge-jwt.ts#L1-L65)
- [rate-limit.ts:1-126](file://lib/http/rate-limit.ts#L1-L126)
- [response.ts:1-67](file://lib/http/response.ts#L1-L67)
- [session.ts:1-59](file://lib/auth/session.ts#L1-L59)
- [verification.ts:1-145](file://lib/auth/verification.ts#L1-L145)

## Conclusion
Unimarket implements a robust, layered security model centered on strict JWT handling, secure cookies, strong password hashing, OTP verification, comprehensive input validation, rate limiting, and hardened HTTP headers. The design emphasizes fail-closed behavior, algorithm restrictions, and server-side authorization checks to mitigate common web threats. Following the outlined best practices will help extend the platform securely while maintaining its security posture.