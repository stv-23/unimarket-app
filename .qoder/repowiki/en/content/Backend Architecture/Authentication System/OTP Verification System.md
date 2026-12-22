# OTP Verification System

<cite>
**Referenced Files in This Document**
- [send-code/route.ts](file://app/api/auth/send-code/route.ts)
- [verify-code/route.ts](file://app/api/auth/verify-code/route.ts)
- [verification.ts](file://lib/auth/verification.ts)
- [email.service.ts](file://lib/services/email.service.ts)
- [rate-limit.ts](file://lib/http/rate-limit.ts)
- [auth.schema.ts](file://lib/validation/auth.schema.ts)
- [errors.ts](file://lib/http/errors.ts)
- [SECURITY.md](file://docs/SECURITY.md)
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
This document explains the One-Time Password (OTP) verification system used for email verification and account recovery flows. It covers how codes are generated, securely stored, delivered via email, validated with timing-safe comparisons, and protected against brute force and abuse through rate limiting. The documentation includes practical examples of algorithms, security considerations, and common failure scenarios.

## Project Structure
The OTP flow is implemented across API routes, a shared verification module, an email service, input validation schemas, and a rate limiter:

- API Routes
  - POST /api/auth/send-code: Generates and sends OTP code, sets a challenge cookie
  - POST /api/auth/verify-code: Validates OTP code against the challenge cookie
- Shared Logic
  - lib/auth/verification.ts: OTP generation, HMAC hashing, JWT-based cookies, constant-time verification
  - lib/services/email.service.ts: Email delivery using Resend
  - lib/validation/auth.schema.ts: Zod schemas for inputs
  - lib/http/rate-limit.ts: Sliding-window rate limiting (in-memory or Redis-backed)
  - lib/http/errors.ts: Typed error classes including RateLimitError

```mermaid
graph TB
Client["Client App"] --> SendCode["POST /api/auth/send-code"]
Client --> VerifyCode["POST /api/auth/verify-code"]
subgraph "API Layer"
SendCode
VerifyCode
end
subgraph "Auth Core"
Verification["lib/auth/verification.ts"]
end
subgraph "Services"
Email["lib/services/email.service.ts"]
end
subgraph "Security & Validation"
RateLimit["lib/http/rate-limit.ts"]
Schema["lib/validation/auth.schema.ts"]
Errors["lib/http/errors.ts"]
end
SendCode --> RateLimit
SendCode --> Schema
SendCode --> Verification
SendCode --> Email
VerifyCode --> RateLimit
VerifyCode --> Schema
VerifyCode --> Verification
Verification --> Errors
Email --> Errors
```

**Diagram sources**
- [send-code/route.ts:1-30](file://app/api/auth/send-code/route.ts#L1-L30)
- [verify-code/route.ts:1-38](file://app/api/auth/verify-code/route.ts#L1-L38)
- [verification.ts:1-144](file://lib/auth/verification.ts#L1-L144)
- [email.service.ts:1-50](file://lib/services/email.service.ts#L1-L50)
- [rate-limit.ts:1-127](file://lib/http/rate-limit.ts#L1-L127)
- [auth.schema.ts:1-65](file://lib/validation/auth.schema.ts#L1-L65)
- [errors.ts:1-56](file://lib/http/errors.ts#L1-L56)

**Section sources**
- [send-code/route.ts:1-30](file://app/api/auth/send-code/route.ts#L1-L30)
- [verify-code/route.ts:1-38](file://app/api/auth/verify-code/route.ts#L1-L38)
- [verification.ts:1-144](file://lib/auth/verification.ts#L1-L144)
- [email.service.ts:1-50](file://lib/services/email.service.ts#L1-L50)
- [rate-limit.ts:1-127](file://lib/http/rate-limit.ts#L1-L127)
- [auth.schema.ts:1-65](file://lib/validation/auth.schema.ts#L1-L65)
- [errors.ts:1-56](file://lib/http/errors.ts#L1-L56)

## Core Components
- OTP Generation and Storage
  - generateOtpCode(): Produces a cryptographically secure 6-digit code using crypto.randomInt(100000, 1000000).
  - hashOtp(email, code): Computes HMAC-SHA256 over normalized email + code using a secret key.
  - createEmailChallengeCookie(email, code): Signs a JWT containing purpose, email, and codeHash; serialized as HttpOnly, SameSite=Lax, Secure in production, with a 10-minute TTL.
  - verifyEmailChallengeToken(token, email, code): Verifies JWT signature, checks purpose and email, recomputes HMAC, and compares hashes using crypto.timingSafeEqual to prevent timing attacks.
  - createEmailVerifiedCookie(email): After successful verification, issues a separate signed cookie indicating verified status with a 30-minute TTL.
- Delivery
  - sendVerificationCodeEmail(email, code): Sends an HTML/text email via Resend with a 10-minute expiration notice.
- Input Validation
  - sendVerificationCodeSchema: Validates email format and normalization.
  - verifyCodeSchema: Validates email and enforces exactly 6 digits for the code.
- Rate Limiting
  - enforceRateLimit(req, options): Sliding-window limiter per IP and namespace; throws RateLimitError when exceeded.
  - enforceRateLimitAsync(req, options): Optional Redis-backed distributed limiter with graceful fallback to in-memory.

**Section sources**
- [verification.ts:23-144](file://lib/auth/verification.ts#L23-L144)
- [email.service.ts:21-46](file://lib/services/email.service.ts#L21-L46)
- [auth.schema.ts:49-59](file://lib/validation/auth.schema.ts#L49-L59)
- [rate-limit.ts:44-127](file://lib/http/rate-limit.ts#L44-L127)

## Architecture Overview
The OTP flow uses server-side generation and storage of a hashed code, with only a signed, short-lived cookie carrying the hash. The client never sees the raw OTP.

```mermaid
sequenceDiagram
participant C as "Client"
participant SC as "POST /api/auth/send-code"
participant RL as "Rate Limiter"
participant V as "verification.ts"
participant E as "email.service.ts"
C->>SC : { email }
SC->>RL : enforceRateLimit("auth : send-code")
RL-->>SC : ok or RateLimitError
SC->>V : generateOtpCode()
V-->>SC : code
SC->>E : sendVerificationCodeEmail(email, code)
E-->>SC : success or error
SC->>V : createEmailChallengeCookie(email, code)
V-->>SC : Set-Cookie (challenge)
SC-->>C : 200 OK + Set-Cookie(challenge)
Note over C,E : Raw OTP is never exposed to client JS
```

**Diagram sources**
- [send-code/route.ts:8-29](file://app/api/auth/send-code/route.ts#L8-L29)
- [verification.ts:23-60](file://lib/auth/verification.ts#L23-L60)
- [email.service.ts:21-46](file://lib/services/email.service.ts#L21-L46)
- [rate-limit.ts:44-76](file://lib/http/rate-limit.ts#L44-L76)

```mermaid
sequenceDiagram
participant C as "Client"
participant VC as "POST /api/auth/verify-code"
participant RL as "Rate Limiter"
participant V as "verification.ts"
C->>VC : { email, code }
VC->>RL : enforceRateLimit("auth : verify-code")
RL-->>VC : ok or RateLimitError
VC->>VC : read challenge cookie
VC->>V : verifyEmailChallengeToken(token, email, code)
V-->>VC : true/false
alt valid
VC->>VC : clear challenge cookie
VC->>VC : set verified cookie
VC-->>C : 200 OK + Set-Cookie(clear, verified)
else invalid/expired
VC-->>C : 400 ValidationError
end
```

**Diagram sources**
- [verify-code/route.ts:14-37](file://app/api/auth/verify-code/route.ts#L14-L37)
- [verification.ts:62-91](file://lib/auth/verification.ts#L62-L91)
- [rate-limit.ts:44-76](file://lib/http/rate-limit.ts#L44-L76)

## Detailed Component Analysis

### sendCode() Flow
- Enforces rate limit per IP and namespace "auth:send-code" (5 requests per 15 minutes).
- Parses and validates email via schema.
- Generates a 6-digit OTP using crypto.randomInt(100000, 1000000).
- Sends email via Resend with a 10-minute expiration notice.
- Returns success and sets an HttpOnly, SameSite=Lax, Secure-in-production challenge cookie containing a signed JWT with the HMAC hash of the OTP.

```mermaid
flowchart TD
Start(["POST /api/auth/send-code"]) --> RL["Enforce rate limit<br/>namespace=auth:send-code"]
RL --> Valid{"Within limit?"}
Valid --> |No| Err429["Return 429 RATE_LIMITED"]
Valid --> |Yes| Parse["Parse & validate email"]
Parse --> Gen["Generate 6-digit OTP"]
Gen --> Send["Send verification email"]
Send --> Cookie["Create challenge cookie (JWT + HMAC hash)"]
Cookie --> Ok["Return 200 + Set-Cookie(challenge)"]
```

**Diagram sources**
- [send-code/route.ts:8-29](file://app/api/auth/send-code/route.ts#L8-L29)
- [verification.ts:23-60](file://lib/auth/verification.ts#L23-L60)
- [email.service.ts:21-46](file://lib/services/email.service.ts#L21-L46)
- [rate-limit.ts:44-76](file://lib/http/rate-limit.ts#L44-L76)

**Section sources**
- [send-code/route.ts:8-29](file://app/api/auth/send-code/route.ts#L8-L29)
- [verification.ts:23-60](file://lib/auth/verification.ts#L23-L60)
- [email.service.ts:21-46](file://lib/services/email.service.ts#L21-L46)
- [auth.schema.ts:49-51](file://lib/validation/auth.schema.ts#L49-L51)
- [rate-limit.ts:44-76](file://lib/http/rate-limit.ts#L44-L76)

### verifyCode() Flow
- Enforces rate limit per IP and namespace "auth:verify-code" (10 requests per 15 minutes).
- Reads the challenge cookie from the request.
- Validates the submitted email and 6-digit code against the signed challenge token using constant-time comparison.
- On success: clears the challenge cookie and sets a verified cookie.
- On failure: returns a validation error indicating invalid or expired code.

```mermaid
flowchart TD
Start(["POST /api/auth/verify-code"]) --> RL["Enforce rate limit<br/>namespace=auth:verify-code"]
RL --> Valid{"Within limit?"}
Valid --> |No| Err429["Return 429 RATE_LIMITED"]
Valid --> |Yes| Read["Read challenge cookie"]
Read --> Check{"Has token?"}
Check --> |No| Err400["Return 400 ValidationError"]
Check --> |Yes| Verify["verifyEmailChallengeToken(email, code)"]
Verify --> Result{"Valid?"}
Result --> |No| Err400
Result --> |Yes| Clear["Clear challenge cookie"]
Clear --> SetVerified["Set verified cookie"]
SetVerified --> Ok["Return 200 OK"]
```

**Diagram sources**
- [verify-code/route.ts:14-37](file://app/api/auth/verify-code/route.ts#L14-L37)
- [verification.ts:62-91](file://lib/auth/verification.ts#L62-L91)
- [rate-limit.ts:44-76](file://lib/http/rate-limit.ts#L44-L76)

**Section sources**
- [verify-code/route.ts:14-37](file://app/api/auth/verify-code/route.ts#L14-L37)
- [verification.ts:62-91](file://lib/auth/verification.ts#L62-L91)
- [auth.schema.ts:53-59](file://lib/validation/auth.schema.ts#L53-L59)
- [rate-limit.ts:44-76](file://lib/http/rate-limit.ts#L44-L76)

### OTP Generation Algorithm and Security
- Code entropy: Uses crypto.randomInt(100000, 1000000), producing uniform distribution across 6-digit codes.
- Secure storage: Only the HMAC-SHA256 digest of email+code is stored in a signed JWT inside an HttpOnly cookie. The raw code is never persisted or exposed to client JavaScript.
- Timing attack prevention: Comparison uses crypto.timingSafeEqual on precomputed buffers to avoid timing side channels.
- Expiration: Challenge cookie has a 10-minute TTL; verified cookie has a 30-minute TTL.

```mermaid
classDiagram
class Verification {
+generateOtpCode() string
-hashOtp(email, code) string
+createEmailChallengeCookie(email, code) string
+verifyEmailChallengeToken(token, email, code) boolean
+createEmailVerifiedCookie(email) string
+clearCookieHeader(name) string
}
```

**Diagram sources**
- [verification.ts:23-144](file://lib/auth/verification.ts#L23-L144)

**Section sources**
- [verification.ts:23-144](file://lib/auth/verification.ts#L23-L144)

### Rate Limiting Implementation
- In-memory sliding window: Tracks timestamps per namespace and IP; cleans up old entries and enforces thresholds.
- Distributed mode: When Upstash Redis is configured, uses atomic pipeline operations (INCR, PEXPIRE NX, PTTL) for cross-instance consistency; falls back to in-memory if Redis fails.
- Error handling: Throws RateLimitError with retry-after seconds for clients to back off.

```mermaid
flowchart TD
A["Request arrives"] --> B["Build rate key (namespace:ip[:subject])"]
B --> C["Filter timestamps within window"]
C --> D{"Count >= maxRequests?"}
D --> |Yes| E["Throw RateLimitError(retryAfterSeconds)"]
D --> |No| F["Push current timestamp"]
F --> G["Cleanup buckets if size > 5000"]
G --> H["Allow request"]
```

**Diagram sources**
- [rate-limit.ts:44-76](file://lib/http/rate-limit.ts#L44-L76)

**Section sources**
- [rate-limit.ts:1-127](file://lib/http/rate-limit.ts#L1-L127)
- [errors.ts:48-55](file://lib/http/errors.ts#L48-L55)

### Email Delivery
- Uses Resend to send both text and HTML emails.
- Escapes user-provided values to prevent XSS in rendered content.
- Includes a 10-minute expiration notice in the message body.
- Throws a typed error on delivery failures.

**Section sources**
- [email.service.ts:1-50](file://lib/services/email.service.ts#L1-L50)

## Dependency Analysis
- API routes depend on:
  - Input validation schemas
  - Rate limiter
  - Verification utilities (generation, hashing, cookies)
  - Email service
- Verification utilities depend on:
  - Node crypto (randomInt, HMAC, timingSafeEqual)
  - jsonwebtoken (HS256 signing/verification)
  - cookie serialization
- Rate limiter depends on:
  - Environment configuration for optional Redis
  - Typed errors for consistent HTTP responses

```mermaid
graph LR
SendRoute["send-code route"] --> Schema["auth.schema"]
SendRoute --> RL["rate-limit"]
SendRoute --> Verif["verification"]
SendRoute --> Email["email.service"]
VerifyRoute["verify-code route"] --> Schema
VerifyRoute --> RL
VerifyRoute --> Verif
Verif --> Crypto["crypto"]
Verif --> JWT["jsonwebtoken"]
Verif --> Cookie["cookie serialize"]
RL --> Env["env config"]
RL --> Errors["errors"]
```

**Diagram sources**
- [send-code/route.ts:1-30](file://app/api/auth/send-code/route.ts#L1-L30)
- [verify-code/route.ts:1-38](file://app/api/auth/verify-code/route.ts#L1-L38)
- [verification.ts:1-144](file://lib/auth/verification.ts#L1-L144)
- [email.service.ts:1-50](file://lib/services/email.service.ts#L1-L50)
- [rate-limit.ts:1-127](file://lib/http/rate-limit.ts#L1-L127)
- [auth.schema.ts:1-65](file://lib/validation/auth.schema.ts#L1-L65)
- [errors.ts:1-56](file://lib/http/errors.ts#L1-L56)

**Section sources**
- [send-code/route.ts:1-30](file://app/api/auth/send-code/route.ts#L1-L30)
- [verify-code/route.ts:1-38](file://app/api/auth/verify-code/route.ts#L1-L38)
- [verification.ts:1-144](file://lib/auth/verification.ts#L1-L144)
- [email.service.ts:1-50](file://lib/services/email.service.ts#L1-L50)
- [rate-limit.ts:1-127](file://lib/http/rate-limit.ts#L1-L127)
- [auth.schema.ts:1-65](file://lib/validation/auth.schema.ts#L1-L65)
- [errors.ts:1-56](file://lib/http/errors.ts#L1-L56)

## Performance Considerations
- OTP generation is O(1) and uses fast cryptographic primitives.
- HMAC computation and timing-safe comparison are O(n) in code length (6 digits), negligible overhead.
- Rate limiting performs array filtering per request; cleanup prevents unbounded growth.
- Optional Redis-backed limiter adds network latency but enables horizontal scaling; gracefully falls back to in-memory on failure.
- Email sending is asynchronous I/O; ensure non-blocking behavior and proper error propagation.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:

- Too many requests (429 RATE_LIMITED)
  - Cause: Exceeded rate limits for send or verify endpoints.
  - Action: Respect retry-after seconds; reduce request frequency; consider distributed rate limiter for multi-instance deployments.
  - Section sources
    - [rate-limit.ts:44-76](file://lib/http/rate-limit.ts#L44-L76)
    - [errors.ts:48-55](file://lib/http/errors.ts#L48-L55)

- Invalid or expired code (400 ValidationError)
  - Cause: Missing/invalid challenge cookie, wrong email/code, or token expired.
  - Action: Re-send OTP; ensure cookies are present and not stale; check TTLs (10 min challenge, 30 min verified).
  - Section sources
    - [verify-code/route.ts:14-37](file://app/api/auth/verify-code/route.ts#L14-L37)
    - [verification.ts:62-91](file://lib/auth/verification.ts#L62-L91)

- Email delivery failed (502 EMAIL_DELIVERY_FAILED)
  - Cause: Resend API error or misconfiguration.
  - Action: Validate environment variables; check Resend logs; handle retries on client side.
  - Section sources
    - [email.service.ts:21-46](file://lib/services/email.service.ts#L21-L46)

- Cookie-related issues
  - Cause: Cookies not sent due to SameSite/Lax policy or missing Secure flag in non-HTTPS contexts.
  - Action: Ensure HTTPS in production; verify browser cookie settings; confirm path and domain alignment.
  - Section sources
    - [verification.ts:41-60](file://lib/auth/verification.ts#L41-L60)
    - [verification.ts:96-114](file://lib/auth/verification.ts#L96-L114)

**Section sources**
- [rate-limit.ts:44-76](file://lib/http/rate-limit.ts#L44-L76)
- [errors.ts:48-55](file://lib/http/errors.ts#L48-L55)
- [verify-code/route.ts:14-37](file://app/api/auth/verify-code/route.ts#L14-L37)
- [verification.ts:62-91](file://lib/auth/verification.ts#L62-L91)
- [email.service.ts:21-46](file://lib/services/email.service.ts#L21-L46)

## Conclusion
The OTP verification system employs strong cryptographic practices: high-entropy code generation, HMAC-based hashing, signed and short-lived cookies, and constant-time comparison to mitigate timing attacks. Rate limiting protects against brute force and abuse, while structured validation and typed errors provide clear, consistent API behavior. For production scale, enable the distributed rate limiter and ensure secure cookie attributes and HTTPS.

[No sources needed since this section summarizes without analyzing specific files]