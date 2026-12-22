# Password Reset System

<cite>
**Referenced Files in This Document**
- [app/api/auth/forgot-password/route.ts](file://app/api/auth/forgot-password/route.ts)
- [app/api/auth/reset-password/route.ts](file://app/api/auth/reset-password/route.ts)
- [lib/services/auth.service.ts](file://lib/services/auth.service.ts)
- [lib/services/email.service.ts](file://lib/services/email.service.ts)
- [lib/config/env.ts](file://lib/config/env.ts)
- [prisma/schema.prisma](file://prisma/schema.prisma)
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
This document explains the password reset system with a focus on time-limited token generation and secure email delivery. It covers:
- `requestPasswordReset()`: generates cryptographically secure tokens, hashes them for storage, builds reset URLs, and sends reset emails with expiration handling.
- `resetPasswordWithToken()`: validates tokens, updates passwords securely, and cleans up used tokens.
- Token lifecycle management, email template integration, and transaction-based data consistency.
- Security measures including one-hour token expiration, hash-based token storage, silent failure to prevent user enumeration, and development-mode URL fallback when no email provider is configured.
- Common scenarios such as expired tokens, invalid requests, email delivery failures, and dual-provider fallback between SMTP and Resend.

## Project Structure
The password reset flow is implemented across API routes, service logic, email utilities, environment configuration, and database schema:
- API routes handle HTTP input validation, rate limiting, and orchestrate service calls.
- Service functions implement core business logic: token generation, hashing, DB transactions, base URL resolution, and email dispatch.
- Email service integrates with SMTP and Resend, automatically selecting the first available provider and falling back to development logging when neither is configured.
- Environment configuration provides placeholder detection, production checks, and structured SMTP/Resend settings.
- Prisma schema defines the `PasswordResetToken` model for storing hashed tokens and expiry.

```mermaid
graph TB
Client["Client App"] --> RouteForgot["POST /api/auth/forgot-password"]
RouteForgot --> ServiceAuth["auth.service.requestPasswordReset()"]
ServiceAuth --> Env["env config"]
ServiceAuth --> DB["Prisma (PostgreSQL)"]
ServiceAuth --> EmailSvc["email.service.sendPasswordResetEmail()"]
EmailSvc --> Smtp["SMTP Transporter"]
EmailSvc --> Resend["Resend API"]
Client --> RouteReset["POST /api/auth/reset-password"]
RouteReset --> ServiceAuth2["auth.service.resetPasswordWithToken()"]
ServiceAuth2 --> DB
```

**Diagram sources**
- [app/api/auth/forgot-password/route.ts:7-30](file://app/api/auth/forgot-password/route.ts#L7-L30)
- [app/api/auth/reset-password/route.ts:7-22](file://app/api/auth/reset-password/route.ts#L7-L22)
- [lib/services/auth.service.ts:130-180](file://lib/services/auth.service.ts#L130-L180)
- [lib/services/email.service.ts:47-113](file://lib/services/email.service.ts#L47-L113)
- [lib/config/env.ts:51-84](file://lib/config/env.ts#L51-L84)
- [prisma/schema.prisma:87-93](file://prisma/schema.prisma#L87-L93)

**Section sources**
- [app/api/auth/forgot-password/route.ts:1-31](file://app/api/auth/forgot-password/route.ts#L1-L31)
- [app/api/auth/reset-password/route.ts:1-23](file://app/api/auth/reset-password/route.ts#L1-L23)
- [lib/services/auth.service.ts:1-269](file://lib/services/auth.service.ts#L1-L269)
- [lib/services/email.service.ts:1-193](file://lib/services/email.service.ts#L1-L193)
- [lib/config/env.ts:1-130](file://lib/config/env.ts#L1-L130)
- [prisma/schema.prisma:1-108](file://prisma/schema.prisma#L1-L108)

## Core Components
- API Routes
  - `POST /api/auth/forgot-password`: Validates input, enforces rate limits, passes request origin/host/protocol hints, and calls `requestPasswordReset()`. Returns an optional `devResetUrl` when no real email provider delivered the message in non-production.
  - `POST /api/auth/reset-password`: Validates input, enforces rate limits, and calls `resetPasswordWithToken()`.
- Service Layer
  - `requestPasswordReset(emailInput, hints)`: Generates secure token, stores hashed token with expiry, deletes previous tokens, builds reset URL using resolved base URL, attempts email delivery, and returns development-only reset URL when applicable.
  - `resetPasswordWithToken(rawToken, newPassword)`: Hashes token, validates existence and expiry, updates password, and deletes used tokens atomically.
- Email Service
  - `sendPasswordResetEmail(email, resetUrl)`: Escapes user-provided values, selects SMTP if configured, falls back to Resend if configured, logs development fallback, and throws mapped application errors on provider failures.
  - `isEmailDeliveryConfigured()`: Reports whether SMTP or Resend credentials are present and not placeholders.
- Data Model
  - `PasswordResetToken`: Stores email, hashed token, expires timestamp, and createdAt.

Key security behaviors:
- Tokens are generated using `crypto.randomBytes(32)` and stored as SHA-256 hashes.
- Expiration is set to one hour from request time.
- Silent success when the email does not exist prevents user enumeration.
- All critical DB operations use `$transaction` for consistency.
- Development mode can return the reset URL directly when no email provider is configured.

**Section sources**
- [app/api/auth/forgot-password/route.ts:7-30](file://app/api/auth/forgot-password/route.ts#L7-L30)
- [app/api/auth/reset-password/route.ts:7-22](file://app/api/auth/reset-password/route.ts#L7-L22)
- [lib/services/auth.service.ts:12-14](file://lib/services/auth.service.ts#L12-L14)
- [lib/services/auth.service.ts:130-180](file://lib/services/auth.service.ts#L130-L180)
- [lib/services/auth.service.ts:182-204](file://lib/services/auth.service.ts#L182-L204)
- [lib/services/email.service.ts:47-113](file://lib/services/email.service.ts#L47-L113)
- [lib/services/email.service.ts:135-157](file://lib/services/email.service.ts#L135-L157)
- [lib/config/env.ts:51-84](file://lib/config/env.ts#L51-L84)
- [prisma/schema.prisma:87-93](file://prisma/schema.prisma#L87-L93)

## Architecture Overview
The password reset architecture separates concerns into clear layers:
- HTTP layer: Input parsing, validation, rate limiting, and response shaping.
- Service layer: Business rules, token lifecycle, base URL resolution, and DB transactions.
- Email layer: Template rendering, HTML escaping, dual-provider selection, and error mapping.
- Storage layer: Prisma models for `User` and `PasswordResetToken`.

```mermaid
sequenceDiagram
participant C as "Client"
participant R1 as "Route forgot-password"
participant S as "auth.service"
participant E as "email.service"
participant P1 as "SMTP"
participant P2 as "Resend"
C->>R1 : POST { email }
R1->>R1 : parseJsonBody + validate + rate limit
R1->>S : requestPasswordReset(email, hints)
S->>S : resolveAppBaseUrl(hints)
S->>S : generate rawToken, compute tokenHash, set expires (+1h)
S->>S : transaction delete old tokens + create new token
alt email provider configured
S->>E : sendPasswordResetEmail(email, resetUrl)
E->>P1 : try SMTP
alt SMTP fails
E->>P2 : try Resend
alt Resend fails
E-->>S : throw mapped error
else Resend ok
E-->>S : ok
end
else SMTP ok
E-->>S : ok
end
else no provider configured
S-->>R1 : devResetUrl in non-production
end
S-->>R1 : done
R1-->>C : 200 OK + optional devResetUrl
```

**Diagram sources**
- [app/api/auth/forgot-password/route.ts:7-30](file://app/api/auth/forgot-password/route.ts#L7-L30)
- [lib/services/auth.service.ts:51-67](file://lib/services/auth.service.ts#L51-L67)
- [lib/services/auth.service.ts:130-180](file://lib/services/auth.service.ts#L130-L180)
- [lib/services/email.service.ts:47-113](file://lib/services/email.service.ts#L47-L113)

## Detailed Component Analysis

### requestPasswordReset()
Purpose:
- Accepts an email and optional request hints including origin, host, and protocol.
- Silently succeeds if the email is not registered to avoid user enumeration.
- Generates a cryptographically secure random token.
- Hashes the token before storage.
- Sets a one-hour expiration.
- Deletes any existing tokens for the email and creates a new one within a transaction.
- Builds a reset URL using the resolved base URL.
- Attempts email delivery through the configured provider.
- In non-production, returns `devResetUrl` when no real email provider delivered the message.

Security highlights:
- Uses `crypto.randomBytes(32)` for high-entropy tokens.
- Stores only SHA-256 hash of the token.
- Transaction ensures atomicity of deleting old tokens and creating the new one.
- Silent success for unknown emails prevents information leakage.
- Base URL resolution prefers production app URL and avoids leaking attacker-controlled headers.

Data flow:
- Input validation occurs at the route layer.
- Service performs DB lookup, token generation, hashing, transactional persistence, and email dispatch.
- Email service renders and sends the message via SMTP or Resend.

```mermaid
flowchart TD
Start(["requestPasswordReset(emailInput, hints)"]) --> Lookup["Lookup user by email"]
Lookup --> Exists{"User exists?"}
Exists -- "No" --> SilentOK["Return silently (no enumeration)"]
Exists -- "Yes" --> GenToken["Generate rawToken (crypto.randomBytes)"]
GenToken --> HashToken["Compute tokenHash (SHA-256)"]
HashToken --> SetExpiry["Set expires = now + 1 hour"]
SetExpiry --> TxDelete["Transaction: delete old tokens for email"]
TxDelete --> TxCreate["Transaction: create new token record"]
TxCreate --> BuildURL["Build reset URL with resolved base URL"]
BuildURL --> CheckProvider{"Email provider configured?"}
CheckProvider -- "Yes" --> SendEmail["Send password reset email"]
SendEmail --> Delivered{"Delivered?"}
Delivered -- "Yes" --> Done(["Done"])
Delivered -- "No" --> LogFallback["Log delivery failure"]
LogFallback --> DevMode{"Non-production?"}
DevMode -- "Yes" --> ReturnDevUrl["Return devResetUrl"]
DevMode -- "No" --> Done
CheckProvider -- "No" --> LogFallback
```

**Diagram sources**
- [lib/services/auth.service.ts:130-180](file://lib/services/auth.service.ts#L130-L180)
- [lib/services/email.service.ts:47-113](file://lib/services/email.service.ts#L47-L113)

**Section sources**
- [lib/services/auth.service.ts:51-67](file://lib/services/auth.service.ts#L51-L67)
- [lib/services/auth.service.ts:130-180](file://lib/services/auth.service.ts#L130-L180)
- [lib/services/email.service.ts:47-113](file://lib/services/email.service.ts#L47-L113)
- [lib/services/email.service.ts:135-157](file://lib/services/email.service.ts#L135-L157)

### resetPasswordWithToken()
Purpose:
- Accepts the raw token and new password.
- Hashes the token and looks up the matching reset record.
- Rejects invalid or expired tokens.
- Updates the user’s password and deletes all tokens for that email within a transaction.

Security highlights:
- Token verification uses stored hash; never compares raw tokens.
- Expiration check prevents reuse after one hour.
- Transaction guarantees both password update and token cleanup succeed together.

Error behavior:
- Throws a validation error for invalid/expired tokens.
- Errors propagate to the route layer and are handled uniformly.

```mermaid
flowchart TD
Start(["resetPasswordWithToken(rawToken, newPassword)"]) --> Hash["Hash rawToken"]
Hash --> Find["Find reset record by token hash"]
Find --> Valid{"Record exists and not expired?"}
Valid -- "No" --> ThrowErr["Throw ValidationError"]
Valid -- "Yes" --> HashPwd["Hash new password"]
HashPwd --> TxUpdate["Transaction: update user password"]
TxUpdate --> TxCleanup["Transaction: delete tokens for email"]
TxCleanup --> End(["Done"])
```

**Diagram sources**
- [lib/services/auth.service.ts:182-204](file://lib/services/auth.service.ts#L182-L204)

**Section sources**
- [lib/services/auth.service.ts:182-204](file://lib/services/auth.service.ts#L182-L204)

### API Routes
- `POST /api/auth/forgot-password`
  - Parses JSON body and validates against schema.
  - Enforces rate limit per namespace.
  - Calls `requestPasswordReset()` with request-origin hints.
  - Returns a generic success message and includes `devResetUrl` only when non-production and no real email provider delivered the message.
- `POST /api/auth/reset-password`
  - Parses JSON body and validates against schema.
  - Enforces rate limit per namespace.
  - Calls `resetPasswordWithToken()` and returns a generic success message.

Rate limiting:
- Both endpoints enforce a maximum number of requests within a time window to mitigate abuse.

Input validation:
- Schema validation ensures required fields and formats are correct before processing.

**Section sources**
- [app/api/auth/forgot-password/route.ts:7-30](file://app/api/auth/forgot-password/route.ts#L7-L30)
- [app/api/auth/reset-password/route.ts:7-22](file://app/api/auth/reset-password/route.ts#L7-L22)

### Email Templates and Delivery
- `sendPasswordResetEmail()`
  - Escapes user-provided values to prevent XSS in HTML.
  - Sends both plain text and HTML versions.
  - Selects SMTP transporter if configured; otherwise tries Resend.
  - On provider error, throws a mapped application error indicating delivery failure.
  - In non-production without a provider, logs message contents for testing.

Dual-provider behavior:
- SMTP is preferred when fully configured.
- Resend is used when SMTP is unavailable but `RESEND_API_KEY` is present.
- If neither provider is configured, non-development environments log the message and allow the caller to surface the reset URL.

Template content:
- Includes a prominent call-to-action button linking to the reset URL.
- Clearly states the one-hour expiration policy.

Configuration:
- SMTP settings include host, port, secure flag, user, pass, and sender address.
- Resend settings include API key and sender address.
- Placeholder detection ignores sample values from `env.example`.

**Section sources**
- [lib/services/email.service.ts:24-41](file://lib/services/email.service.ts#L24-L41)
- [lib/services/email.service.ts:47-113](file://lib/services/email.service.ts#L47-L113)
- [lib/services/email.service.ts:135-157](file://lib/services/email.service.ts#L135-L157)
- [lib/config/env.ts:51-84](file://lib/config/env.ts#L51-L84)

### Data Model and Transactions
- `PasswordResetToken` model
  - Fields include email, unique token hash, expires timestamp, and createdAt.
- Transactions
  - `requestPasswordReset()` uses a transaction to delete prior tokens and insert the new one.
  - `resetPasswordWithToken()` uses a transaction to update the password and delete tokens.

Consistency:
- Transactions ensure no partial state changes occur during token issuance or password updates.

**Section sources**
- [prisma/schema.prisma:87-93](file://prisma/schema.prisma#L87-L93)
- [lib/services/auth.service.ts:144-153](file://lib/services/auth.service.ts#L144-L153)
- [lib/services/auth.service.ts:195-203](file://lib/services/auth.service.ts#L195-L203)

### Environment Validation and Placeholder Detection
Environment configuration now includes comprehensive validation and placeholder detection:
- `looksLikePlaceholder()` detects sample values such as `placeholder`, `changeme`, and Spanish placeholders like `tu_correo` or `tu_contrasena`.
- `resendApiKey` returns an empty string when the value looks like a placeholder.
- `smtp.isConfigured` requires host, user, pass, and from, and rejects placeholder values.
- `isEmailDeliveryConfigured()` reports true when either SMTP or Resend is configured.

Impact on password reset:
- `requestPasswordReset()` relies on `isEmailDeliveryConfigured()` to decide whether to attempt email delivery.
- Non-production responses may include `devResetUrl` when no provider delivered the message.
- Production logs delivery failures without exposing account existence.

**Section sources**
- [lib/config/env.ts:17-31](file://lib/config/env.ts#L17-L31)
- [lib/config/env.ts:51-84](file://lib/config/env.ts#L51-L84)
- [lib/services/email.service.ts:47-49](file://lib/services/email.service.ts#L47-L49)
- [lib/services/auth.service.ts:158-179](file://lib/services/auth.service.ts#L158-L179)

## Dependency Analysis
High-level dependencies:
- API routes depend on:
  - Request parsing and validation helpers.
  - Rate limiting middleware.
  - Response helpers.
  - `auth.service` functions.
- `auth.service` depends on:
  - Prisma client for DB access.
  - Password hashing utilities.
  - Environment configuration.
  - `email.service` for sending messages.
- `email.service` depends on:
  - Nodemailer for SMTP transport.
  - Resend SDK for cloud email delivery.
  - Environment configuration.
  - Error mapping utilities.

```mermaid
graph LR
RouteForgot["forgot-password route"] --> AuthSvc["auth.service"]
RouteReset["reset-password route"] --> AuthSvc
AuthSvc --> Prisma["Prisma DB"]
AuthSvc --> EmailSvc["email.service"]
EmailSvc --> Smtp["Nodemailer SMTP"]
EmailSvc --> Resend["Resend SDK"]
AuthSvc --> Env["env config"]
EmailSvc --> Env
```

**Diagram sources**
- [app/api/auth/forgot-password/route.ts:1-30](file://app/api/auth/forgot-password/route.ts#L1-L30)
- [app/api/auth/reset-password/route.ts:1-22](file://app/api/auth/reset-password/route.ts#L1-L22)
- [lib/services/auth.service.ts:1-10](file://lib/services/auth.service.ts#L1-L10)
- [lib/services/email.service.ts:1-5](file://lib/services/email.service.ts#L1-L5)
- [lib/config/env.ts:33-84](file://lib/config/env.ts#L33-L84)

**Section sources**
- [app/api/auth/forgot-password/route.ts:1-30](file://app/api/auth/forgot-password/route.ts#L1-L30)
- [app/api/auth/reset-password/route.ts:1-22](file://app/api/auth/reset-password/route.ts#L1-L22)
- [lib/services/auth.service.ts:1-10](file://lib/services/auth.service.ts#L1-L10)
- [lib/services/email.service.ts:1-5](file://lib/services/email.service.ts#L1-L5)
- [lib/config/env.ts:33-84](file://lib/config/env.ts#L33-L84)

## Performance Considerations
- Token generation:
  - `crypto.randomBytes(32)` is efficient and provides strong entropy.
- Hashing:
  - SHA-256 for token hashing is fast and suitable for short-lived tokens.
  - bcrypt for password hashing has a configurable cost factor; ensure appropriate rounds for production workloads.
- Database:
  - Using transactions reduces round-trips and ensures consistency.
  - Indexes on email and token columns improve lookup performance.
- Email delivery:
  - SMTP transporter is cached to avoid recreating connections.
  - Asynchronous provider calls can be slow; consider retry policies and timeouts at the provider level.
  - Avoid heavy template rendering; keep HTML minimal and precompiled where possible.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common scenarios and resolutions:
- Expired token
  - Symptom: Validation error indicating the link is invalid or expired.
  - Cause: The token was created more than one hour ago.
  - Resolution: Prompt the user to request a new password reset link.
- Invalid request
  - Symptom: Validation errors due to missing or malformed fields.
  - Cause: Input did not pass schema validation.
  - Resolution: Ensure the request includes valid email/token/password fields as expected by the schema.
- Email delivery failure
  - Symptom: Application error indicating email delivery failed.
  - Cause: SMTP or Resend provider returned an error, or credentials are missing or placeholder-like.
  - Resolution: Verify SMTP and Resend environment variables; check provider status and logs.
- No email provider configured
  - Symptom: No email sent; non-production response may include `devResetUrl`.
  - Cause: Neither SMTP nor Resend is configured, or both providers failed.
  - Resolution: Configure SMTP or Resend, or use `devResetUrl` in development to test the reset flow.
- Silent success for unknown email
  - Behavior: No error is returned even if the email does not exist.
  - Purpose: Prevents user enumeration.
  - Resolution: Treat all successful responses uniformly; do not expose whether an account exists.

Operational checks:
- Confirm rate limiting is active on both endpoints to reduce abuse.
- Monitor SMTP and Resend error logs for delivery issues.
- Validate that `appUrl` or request origin is correctly configured to build valid reset URLs.
- Ensure environment variables are not placeholder values from `env.example`.

**Section sources**
- [lib/services/auth.service.ts:130-180](file://lib/services/auth.service.ts#L130-L180)
- [lib/services/auth.service.ts:182-204](file://lib/services/auth.service.ts#L182-L204)
- [lib/services/email.service.ts:47-113](file://lib/services/email.service.ts#L47-L113)
- [lib/config/env.ts:17-31](file://lib/config/env.ts#L17-L31)
- [lib/config/env.ts:51-84](file://lib/config/env.ts#L51-L84)

## Conclusion
The password reset system implements robust security practices:
- Cryptographically secure token generation and hash-based storage.
- One-hour token expiration enforced at validation time.
- Silent success for unknown emails to prevent enumeration.
- Transactional integrity for token issuance and password updates.
- Secure email delivery with HTML escaping and provider error mapping.
- Dual-provider support for SMTP and Resend with automatic fallback.
- Development-mode support that exposes reset URLs when no email provider is configured.
- Comprehensive environment variable validation and placeholder detection.

For best results:
- Keep environment variables properly configured and free of placeholder values.
- Monitor rate limits and email delivery metrics.
- Review token lifecycle and ensure clients prompt users to request new links when expired.
- Use `devResetUrl` in development to verify reset flows without a live email provider.

[No sources needed since this section summarizes without analyzing specific files]