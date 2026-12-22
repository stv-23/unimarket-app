# Password Reset System

<cite>
**Referenced Files in This Document**
- [app/api/auth/forgot-password/route.ts](file://app/api/auth/forgot-password/route.ts)
- [app/api/auth/reset-password/route.ts](file://app/api/auth/reset-password/route.ts)
- [lib/services/auth.service.ts](file://lib/services/auth.service.ts)
- [lib/services/email.service.ts](file://lib/services/email.service.ts)
- [lib/auth/password.ts](file://lib/auth/password.ts)
- [prisma/schema.prisma](file://prisma/schema.prisma)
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
This document explains the password reset system with a focus on time-limited token generation and secure email delivery. It covers:
- requestPasswordReset(): generates cryptographically secure tokens, hashes them for storage, and sends reset emails with expiration handling.
- resetPasswordWithToken(): validates tokens, updates passwords securely, and cleans up used tokens.
- Token lifecycle management, email template integration, and transaction-based data consistency.
- Security measures including 1-hour token expiration, hash-based token storage, and silent failure to prevent user enumeration.
- Common scenarios such as expired tokens, invalid requests, and email delivery failures.

## Project Structure
The password reset flow is implemented across API routes, service logic, email utilities, and database schema:
- API routes handle HTTP input validation, rate limiting, and orchestrate service calls.
- Service functions implement core business logic: token generation, hashing, DB transactions, and email dispatch.
- Email service integrates with Resend to send HTML/text templates safely.
- Prisma schema defines the PasswordResetToken model for storing hashed tokens and expiry.

```mermaid
graph TB
Client["Client App"] --> RouteForgot["POST /api/auth/forgot-password"]
RouteForgot --> ServiceAuth["auth.service.requestPasswordReset()"]
ServiceAuth --> DB["Prisma (PostgreSQL)"]
ServiceAuth --> EmailSvc["email.service.sendPasswordResetEmail()"]
EmailSvc --> Resend["Resend API"]
Client --> RouteReset["POST /api/auth/reset-password"]
RouteReset --> ServiceAuth2["auth.service.resetPasswordWithToken()"]
ServiceAuth2 --> DB
```

**Diagram sources**
- [app/api/auth/forgot-password/route.ts:7-25](file://app/api/auth/forgot-password/route.ts#L7-L25)
- [app/api/auth/reset-password/route.ts:7-22](file://app/api/auth/reset-password/route.ts#L7-L22)
- [lib/services/auth.service.ts:72-122](file://lib/services/auth.service.ts#L72-L122)
- [lib/services/email.service.ts:48-75](file://lib/services/email.service.ts#L48-L75)
- [prisma/schema.prisma:87-93](file://prisma/schema.prisma#L87-L93)

**Section sources**
- [app/api/auth/forgot-password/route.ts:1-26](file://app/api/auth/forgot-password/route.ts#L1-L26)
- [app/api/auth/reset-password/route.ts:1-23](file://app/api/auth/reset-password/route.ts#L1-L23)
- [lib/services/auth.service.ts:1-187](file://lib/services/auth.service.ts#L1-L187)
- [lib/services/email.service.ts:1-116](file://lib/services/email.service.ts#L1-L116)
- [prisma/schema.prisma:1-108](file://prisma/schema.prisma#L1-L108)

## Core Components
- API Routes
  - POST /api/auth/forgot-password: Validates input, enforces rate limits, and calls requestPasswordReset().
  - POST /api/auth/reset-password: Validates input, enforces rate limits, and calls resetPasswordWithToken().
- Service Layer
  - requestPasswordReset(email, origin): Generates secure token, stores hashed token with expiry, deletes previous tokens, builds reset URL, and sends email.
  - resetPasswordWithToken(rawToken, newPassword): Hashes token, validates existence and expiry, updates password, and deletes used tokens atomically.
- Email Service
  - sendPasswordResetEmail(email, resetUrl): Sends HTML and text emails via Resend with safe escaping and error mapping.
- Data Model
  - PasswordResetToken: Stores email, hashed token, expires timestamp, and createdAt.

Key security behaviors:
- Tokens are generated using crypto.randomBytes(32) and stored as SHA-256 hashes.
- Expiration is set to 1 hour from request time.
- Silent success when the email does not exist prevents user enumeration.
- All critical DB operations use $transaction for consistency.

**Section sources**
- [app/api/auth/forgot-password/route.ts:7-25](file://app/api/auth/forgot-password/route.ts#L7-L25)
- [app/api/auth/reset-password/route.ts:7-22](file://app/api/auth/reset-password/route.ts#L7-L22)
- [lib/services/auth.service.ts:12-14](file://lib/services/auth.service.ts#L12-L14)
- [lib/services/auth.service.ts:72-122](file://lib/services/auth.service.ts#L72-L122)
- [lib/services/email.service.ts:48-75](file://lib/services/email.service.ts#L48-L75)
- [prisma/schema.prisma:87-93](file://prisma/schema.prisma#L87-L93)

## Architecture Overview
The password reset architecture separates concerns into clear layers:
- HTTP layer: Input parsing, validation, and rate limiting.
- Service layer: Business rules, token lifecycle, and DB transactions.
- Email layer: Template rendering, HTML escaping, and provider integration.
- Storage layer: Prisma models for User and PasswordResetToken.

```mermaid
sequenceDiagram
participant C as "Client"
participant R1 as "Route forgot-password"
participant S as "auth.service"
participant D as "Database"
participant E as "email.service"
participant P as "Resend Provider"
C->>R1 : POST { email }
R1->>R1 : parseJsonBody + validate
R1->>S : requestPasswordReset(email, origin)
S->>D : find user by email
alt user exists
S->>S : generate rawToken, compute tokenHash, set expires (+1h)
S->>D : delete old tokens, create new token (transaction)
S->>E : sendPasswordResetEmail(email, resetUrl)
E->>P : send email (HTML + text)
P-->>E : result
E-->>S : ok or throw
S-->>R1 : done
else user not found
S-->>R1 : silent success
end
R1-->>C : 200 OK
```

**Diagram sources**
- [app/api/auth/forgot-password/route.ts:7-25](file://app/api/auth/forgot-password/route.ts#L7-L25)
- [lib/services/auth.service.ts:72-98](file://lib/services/auth.service.ts#L72-L98)
- [lib/services/email.service.ts:48-75](file://lib/services/email.service.ts#L48-L75)

## Detailed Component Analysis

### requestPasswordReset()
Purpose:
- Accepts an email and optional request origin.
- Silently succeeds if the email is not registered to avoid user enumeration.
- Generates a cryptographically secure random token.
- Hashes the token before storage.
- Sets a 1-hour expiration.
- Deletes any existing tokens for the email and creates a new one within a transaction.
- Builds a reset URL using the provided origin or configured app URL.
- Sends a password reset email containing the link.

Security highlights:
- Uses crypto.randomBytes(32) for high-entropy tokens.
- Stores only SHA-256 hash of the token.
- Transaction ensures atomicity of deleting old tokens and creating the new one.
- Silent success for unknown emails prevents information leakage.

Data flow:
- Input validation occurs at the route layer.
- Service performs DB lookup, token generation, hashing, and transactional persistence.
- Email service renders and sends the message.

```mermaid
flowchart TD
Start(["requestPasswordReset(email, origin)"]) --> Lookup["Lookup user by email"]
Lookup --> Exists{"User exists?"}
Exists -- "No" --> SilentOK["Return silently (no enumeration)"]
Exists -- "Yes" --> GenToken["Generate rawToken (crypto.randomBytes)"]
GenToken --> HashToken["Compute tokenHash (SHA-256)"]
HashToken --> SetExpiry["Set expires = now + 1 hour"]
SetExpiry --> TxDelete["Transaction: delete old tokens for email"]
TxDelete --> TxCreate["Transaction: create new token record"]
TxCreate --> BuildURL["Build reset URL with base origin"]
BuildURL --> SendEmail["Send password reset email"]
SendEmail --> End(["Done"])
```

**Diagram sources**
- [lib/services/auth.service.ts:72-98](file://lib/services/auth.service.ts#L72-L98)
- [lib/services/email.service.ts:48-75](file://lib/services/email.service.ts#L48-L75)

**Section sources**
- [lib/services/auth.service.ts:72-98](file://lib/services/auth.service.ts#L72-L98)
- [lib/services/email.service.ts:48-75](file://lib/services/email.service.ts#L48-L75)

### resetPasswordWithToken()
Purpose:
- Accepts the raw token and new password.
- Hashes the token and looks up the matching reset record.
- Rejects invalid or expired tokens.
- Updates the user’s password and deletes all tokens for that email within a transaction.

Security highlights:
- Token verification uses stored hash; never compares raw tokens.
- Expiration check prevents reuse after 1 hour.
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
- [lib/services/auth.service.ts:100-122](file://lib/services/auth.service.ts#L100-L122)

**Section sources**
- [lib/services/auth.service.ts:100-122](file://lib/services/auth.service.ts#L100-L122)

### API Routes
- POST /api/auth/forgot-password
  - Parses JSON body and validates against schema.
  - Enforces rate limit per namespace.
  - Calls requestPasswordReset() and returns a generic success message.
- POST /api/auth/reset-password
  - Parses JSON body and validates against schema.
  - Enforces rate limit per namespace.
  - Calls resetPasswordWithToken() and returns a generic success message.

Rate limiting:
- Both endpoints enforce a maximum number of requests within a time window to mitigate abuse.

Input validation:
- Schema validation ensures required fields and formats are correct before processing.

**Section sources**
- [app/api/auth/forgot-password/route.ts:7-25](file://app/api/auth/forgot-password/route.ts#L7-L25)
- [app/api/auth/reset-password/route.ts:7-22](file://app/api/auth/reset-password/route.ts#L7-L22)

### Email Templates and Delivery
- sendPasswordResetEmail()
  - Escapes user-provided values to prevent XSS in HTML.
  - Sends both plain text and HTML versions.
  - Uses Resend client initialized from environment configuration.
  - On provider error, throws a mapped application error indicating delivery failure.

Template content:
- Includes a prominent call-to-action button linking to the reset URL.
- Clearly states the 1-hour expiration policy.

Configuration:
- Resend API key and sender address are read from environment variables.
- Missing API key results in a service unavailable error.

**Section sources**
- [lib/services/email.service.ts:48-75](file://lib/services/email.service.ts#L48-L75)
- [lib/config/env.ts:35-40](file://lib/config/env.ts#L35-L40)

### Data Model and Transactions
- PasswordResetToken model
  - Fields include email, unique token hash, expires timestamp, and createdAt.
- Transactions
  - requestPasswordReset() uses a transaction to delete prior tokens and insert the new one.
  - resetPasswordWithToken() uses a transaction to update the password and delete tokens.

Consistency:
- Transactions ensure no partial state changes occur during token issuance or password updates.

**Section sources**
- [prisma/schema.prisma:87-93](file://prisma/schema.prisma#L87-L93)
- [lib/services/auth.service.ts:83-92](file://lib/services/auth.service.ts#L83-L92)
- [lib/services/auth.service.ts:113-121](file://lib/services/auth.service.ts#L113-L121)

## Dependency Analysis
High-level dependencies:
- API routes depend on:
  - Request parsing and validation helpers.
  - Rate limiting middleware.
  - Response helpers.
  - auth.service functions.
- auth.service depends on:
  - Prisma client for DB access.
  - Password hashing utilities.
  - Environment configuration.
  - email.service for sending messages.
- email.service depends on:
  - Resend SDK.
  - Environment configuration.
  - Error mapping utilities.

```mermaid
graph LR
RouteForgot["forgot-password route"] --> AuthSvc["auth.service"]
RouteReset["reset-password route"] --> AuthSvc
AuthSvc --> Prisma["Prisma DB"]
AuthSvc --> EmailSvc["email.service"]
EmailSvc --> Resend["Resend SDK"]
AuthSvc --> Env["env config"]
EmailSvc --> Env
```

**Diagram sources**
- [app/api/auth/forgot-password/route.ts:1-25](file://app/api/auth/forgot-password/route.ts#L1-L25)
- [app/api/auth/reset-password/route.ts:1-22](file://app/api/auth/reset-password/route.ts#L1-L22)
- [lib/services/auth.service.ts:1-10](file://lib/services/auth.service.ts#L1-L10)
- [lib/services/email.service.ts:1-19](file://lib/services/email.service.ts#L1-L19)
- [lib/config/env.ts:17-40](file://lib/config/env.ts#L17-L40)

**Section sources**
- [app/api/auth/forgot-password/route.ts:1-25](file://app/api/auth/forgot-password/route.ts#L1-L25)
- [app/api/auth/reset-password/route.ts:1-22](file://app/api/auth/reset-password/route.ts#L1-L22)
- [lib/services/auth.service.ts:1-10](file://lib/services/auth.service.ts#L1-L10)
- [lib/services/email.service.ts:1-19](file://lib/services/email.service.ts#L1-L19)
- [lib/config/env.ts:17-40](file://lib/config/env.ts#L17-L40)

## Performance Considerations
- Token generation:
  - crypto.randomBytes(32) is efficient and provides strong entropy.
- Hashing:
  - SHA-256 for token hashing is fast and suitable for short-lived tokens.
  - bcrypt for password hashing has a configurable cost factor; ensure appropriate rounds for production workloads.
- Database:
  - Using transactions reduces round-trips and ensures consistency.
  - Indexes on email and token columns improve lookup performance.
- Email delivery:
  - Asynchronous provider calls can be slow; consider retry policies and timeouts at the provider level.
  - Avoid heavy template rendering; keep HTML minimal and precompiled where possible.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common scenarios and resolutions:
- Expired token
  - Symptom: Validation error indicating the link is invalid or expired.
  - Cause: The token was created more than 1 hour ago.
  - Resolution: Prompt the user to request a new password reset link.
- Invalid request
  - Symptom: Validation errors due to missing or malformed fields.
  - Cause: Input did not pass schema validation.
  - Resolution: Ensure the request includes valid email/token/password fields as expected by the schema.
- Email delivery failure
  - Symptom: Application error indicating email delivery failed.
  - Cause: Resend provider returned an error or API key is missing.
  - Resolution: Verify RESEND_API_KEY and RESEND_FROM_EMAIL environment variables; check provider status and logs.
- Silent success for unknown email
  - Behavior: No error is returned even if the email does not exist.
  - Purpose: Prevents user enumeration.
  - Resolution: Treat all successful responses uniformly; do not expose whether an account exists.

Operational checks:
- Confirm rate limiting is active on both endpoints to reduce abuse.
- Monitor Resend error logs for delivery issues.
- Validate that appUrl or request origin is correctly configured to build valid reset URLs.

**Section sources**
- [lib/services/auth.service.ts:72-122](file://lib/services/auth.service.ts#L72-L122)
- [lib/services/email.service.ts:48-75](file://lib/services/email.service.ts#L48-L75)
- [lib/config/env.ts:35-40](file://lib/config/env.ts#L35-L40)

## Conclusion
The password reset system implements robust security practices:
- Cryptographically secure token generation and hash-based storage.
- One-hour token expiration enforced at validation time.
- Silent success for unknown emails to prevent enumeration.
- Transactional integrity for token issuance and password updates.
- Secure email delivery with HTML escaping and provider error mapping.

For best results:
- Keep environment variables properly configured.
- Monitor rate limits and email delivery metrics.
- Review token lifecycle and ensure clients prompt users to request new links when expired.

[No sources needed since this section summarizes without analyzing specific files]