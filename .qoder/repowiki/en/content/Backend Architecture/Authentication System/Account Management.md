# Account Management

<cite>
**Referenced Files in This Document**
- [route.ts](file://app/api/auth/delete-account/route.ts)
- [auth.service.ts](file://lib/services/auth.service.ts)
- [media.service.ts](file://lib/services/media.service.ts)
- [schema.prisma](file://prisma/schema.prisma)
- [auth.schema.ts](file://lib/validation/auth.schema.ts)
- [errors.ts](file://lib/http/errors.ts)
- [response.ts](file://lib/http/response.ts)
- [request.ts](file://lib/http/request.ts)
- [password.ts](file://lib/auth/password.ts)
- [ARCHITECTURE.md](file://docs/ARCHITECTURE.md)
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
This document explains the secure account deletion workflow for UniMarket, focusing on the deleteUserAccount() method that performs cascading deletion of all user-related data within a single database transaction and best-effort cleanup of external media assets. It covers security measures (password verification, input validation, rate limiting), transaction rollback behavior, foreign key constraint management, orphaned data prevention, and handling of partial failures and large datasets.

## Project Structure
The account deletion flow is implemented as a Next.js API route that validates input, enforces authentication and rate limits, and delegates to a service function that executes an atomic database transaction followed by best-effort cleanup of Cloudinary images.

```mermaid
graph TB
Client["Client App"] --> Route["POST /api/auth/delete-account<br/>route.ts"]
Route --> Auth["requireAuth()<br/>session validation"]
Route --> Validate["parseJsonBody + deleteAccountSchema<br/>auth.schema.ts"]
Route --> Service["deleteUserAccount(userId, password)<br/>auth.service.ts"]
Service --> DB["Prisma Transaction<br/>schema.prisma"]
Service --> Media["deleteCloudinaryImageByUrl()<br/>media.service.ts"]
Route --> Response["ok() / handleApiError()<br/>response.ts"]
```

**Diagram sources**
- [route.ts:8-29](file://app/api/auth/delete-account/route.ts#L8-L29)
- [auth.service.ts:127-186](file://lib/services/auth.service.ts#L127-L186)
- [media.service.ts:176-186](file://lib/services/media.service.ts#L176-L186)
- [auth.schema.ts:45-47](file://lib/validation/auth.schema.ts#L45-L47)
- [response.ts:10-67](file://lib/http/response.ts#L10-L67)

**Section sources**
- [route.ts:1-30](file://app/api/auth/delete-account/route.ts#L1-L30)
- [auth.service.ts:1-187](file://lib/services/auth.service.ts#L1-L187)
- [media.service.ts:1-186](file://lib/services/media.service.ts#L1-L186)
- [auth.schema.ts:1-65](file://lib/validation/auth.schema.ts#L1-L65)
- [response.ts:1-67](file://lib/http/response.ts#L1-L67)

## Core Components
- API Route: POST /api/auth/delete-account
  - Enforces rate limiting, requires authenticated session, parses and validates JSON body with a Zod schema, calls deleteUserAccount(), returns success response with cleared session cookie, and centralizes error handling.
- Service: deleteUserAccount(userId, password)
  - Verifies user existence and password, runs a single Prisma transaction that deletes dependent records in referential integrity order, then performs best-effort cleanup of Cloudinary images after commit.
- Media Cleanup: deleteCloudinaryImageByUrl(url)
  - Extracts public ID from Cloudinary URL and destroys asset; never throws so it does not affect DB lifecycle.
- Validation and Errors:
  - Input validated via deleteAccountSchema.
  - Typed errors (UnauthorizedError, NotFoundError, ValidationError) mapped to HTTP responses.

Key responsibilities:
- Security: password verification before deletion, rate limiting, strict input validation.
- Data Integrity: single transaction with safe deletion order to satisfy foreign keys.
- External Dependencies: best-effort Cloudinary cleanup post-commit.

**Section sources**
- [route.ts:8-29](file://app/api/auth/delete-account/route.ts#L8-L29)
- [auth.service.ts:127-186](file://lib/services/auth.service.ts#L127-L186)
- [media.service.ts:176-186](file://lib/services/media.service.ts#L176-L186)
- [auth.schema.ts:45-47](file://lib/validation/auth.schema.ts#L45-L47)
- [errors.ts:1-55](file://lib/http/errors.ts#L1-L55)
- [response.ts:18-67](file://lib/http/response.ts#L18-L67)

## Architecture Overview
The deletion process ensures atomicity at the database layer and resilience against external service failures.

```mermaid
sequenceDiagram
participant C as "Client"
participant R as "API Route<br/>route.ts"
participant S as "Service<br/>auth.service.ts"
participant D as "Database<br/>Prisma"
participant M as "Media Service<br/>media.service.ts"
C->>R : POST /api/auth/delete-account { password }
R->>R : enforceRateLimit()
R->>R : requireAuth()
R->>R : parseJsonBody(deleteAccountSchema)
R->>S : deleteUserAccount(userId, password)
S->>D : findUnique(user)
S->>S : verifyPassword(password, user.password)
S->>D : $transaction([delete pushSubscriptions,<br/>delete messages & conversations,<br/>delete orderItems & orders,<br/>delete products,<br/>delete passwordResetTokens,<br/>delete user])
Note over S,D : All-or-nothing; any failure rolls back
S-->>R : void (committed or rolled back)
R->>R : ok({ success : true }, Set-Cookie cleared)
S->>M : Promise.allSettled(deleteCloudinaryImageByUrl(...))
Note over S,M : Best-effort; failures do not affect DB result
```

**Diagram sources**
- [route.ts:8-29](file://app/api/auth/delete-account/route.ts#L8-L29)
- [auth.service.ts:127-186](file://lib/services/auth.service.ts#L127-L186)
- [media.service.ts:176-186](file://lib/services/media.service.ts#L176-L186)
- [auth.schema.ts:45-47](file://lib/validation/auth.schema.ts#L45-L47)

## Detailed Component Analysis

### API Route: POST /api/auth/delete-account
- Rate Limiting: Applies a sliding window limit specific to this endpoint.
- Authentication: Requires a valid session via requireAuth().
- Input Validation: Parses JSON body using deleteAccountSchema which requires a password field.
- Delegation: Calls deleteUserAccount(session.userId, password).
- Response: Returns success with a cleared session cookie; otherwise handles typed errors uniformly.

Security considerations:
- Password required to confirm destructive action.
- Rate limiting mitigates brute-force attempts.
- Centralized error mapping prevents leaking internals.

Operational notes:
- Session cookie is cleared on success to terminate the session immediately.
- All exceptions are caught and converted to standardized JSON responses.

**Section sources**
- [route.ts:8-29](file://app/api/auth/delete-account/route.ts#L8-L29)
- [auth.schema.ts:45-47](file://lib/validation/auth.schema.ts#L45-L47)
- [response.ts:18-67](file://lib/http/response.ts#L18-L67)
- [request.ts:7-24](file://lib/http/request.ts#L7-L24)

### Service: deleteUserAccount(userId, password)
Behavior:
- Validates user existence and verifies password using bcrypt compare.
- Executes a single Prisma transaction that deletes dependent records in referential-integrity-safe order:
  - Push subscriptions
  - Conversations involving the user and their messages
  - Messages sent by the user
  - Order items linked to the user’s products
  - Orders where the user is the buyer and their order items
  - Products published by the user
  - Password reset tokens associated with the user’s email
  - Finally, the user record itself
- After successful commit, initiates best-effort cleanup of Cloudinary images (profile picture and product images) using Promise.allSettled.

Transaction semantics:
- Any failure inside the transaction causes a full rollback, ensuring no partial deletions occur.
- The deletion order respects foreign key constraints defined in the schema.

External dependencies:
- Cloudinary image deletion is decoupled from the transaction and marked best-effort; failures are logged but do not affect the database outcome.

Security:
- Password verification occurs before any destructive operation.
- No sensitive data is returned to the client.

Complexity:
- O(k) reads to collect IDs and URLs, followed by bulk deletes; overall linear in the number of related rows.

```mermaid
flowchart TD
Start(["Start deleteUserAccount"]) --> FindUser["Find user by id"]
FindUser --> UserFound{"User found?"}
UserFound --> |No| ThrowNotFound["Throw NotFoundError"]
UserFound --> |Yes| VerifyPwd["verifyPassword(input, stored)"]
VerifyPwd --> PwdValid{"Password valid?"}
PwdValid --> |No| ThrowUnauthorized["Throw UnauthorizedError"]
PwdValid --> |Yes| BeginTx["Begin prisma.$transaction"]
BeginTx --> DelPush["Delete pushSubscriptions"]
DelPush --> DelConvMsg["Delete conversations (user-involved) and messages"]
DelConvMsg --> DelSenderMsg["Delete messages by senderId"]
DelSenderMsg --> LoadProducts["Load user products (ids + imageUrl)"]
LoadProducts --> DelOrderItemsByProduct["Delete orderItems by productId"]
DelOrderItemsByProduct --> LoadOrders["Load user orders (ids)"]
LoadOrders --> DelOrderItemsByOrder["Delete orderItems by orderId"]
DelOrderItemsByOrder --> DelOrders["Delete orders"]
DelOrders --> DelProducts["Delete products"]
DelProducts --> DelResetTokens["Delete passwordResetTokens by email"]
DelResetTokens --> DelUser["Delete user"]
DelUser --> Commit{"Commit success?"}
Commit --> |No| Rollback["Rollback transaction"]
Commit --> |Yes| Cleanup["Best-effort delete Cloudinary images"]
Cleanup --> End(["End"])
Rollback --> End
```

**Diagram sources**
- [auth.service.ts:127-186](file://lib/services/auth.service.ts#L127-L186)

**Section sources**
- [auth.service.ts:127-186](file://lib/services/auth.service.ts#L127-L186)
- [password.ts:1-17](file://lib/auth/password.ts#L1-L17)

### Database Schema and Foreign Key Constraints
The schema defines relationships that guide the safe deletion order:
- User has many Product, Order (as buyer), Conversation (many-to-many), Message (sender), and PushSubscription.
- Product references Category and has many OrderItem.
- Order has many OrderItem.
- Message references Conversation and User (sender).
- PushSubscription onDelete: Cascade on User.

Implications for deletion:
- Delete child records first (push subscriptions, messages, order items, orders, products) before deleting the parent user.
- Conversations are deleted only if they include the user; messages must be removed before conversations due to FK constraints.
- Password reset tokens are scoped by email and should be cleaned up.

```mermaid
erDiagram
USER ||--o{ PRODUCT : "seller"
USER ||--o{ ORDER : "buyer"
USER ||--o{ MESSAGE : "sender"
USER ||--o{ PUSH_SUBSCRIPTION : "owns"
USER }o--o{ CONVERSATION : "participants"
PRODUCT ||--o{ ORDER_ITEM : "sold_in"
ORDER ||--o{ ORDER_ITEM : "contains"
CONVERSATION ||--o{ MESSAGE : "has"
```

**Diagram sources**
- [schema.prisma:10-105](file://prisma/schema.prisma#L10-L105)

**Section sources**
- [schema.prisma:10-105](file://prisma/schema.prisma#L10-L105)

### Media Cleanup: deleteCloudinaryImageByUrl(url)
- Extracts the Cloudinary public ID from a secure URL.
- If configured, destroys the image resource; catches and logs errors without throwing.
- Used after the database transaction commits to avoid blocking or failing the primary operation.

Best-effort design:
- Non-critical to data integrity; used to prevent orphaned storage objects.
- Failures are tolerated and logged.

**Section sources**
- [media.service.ts:151-186](file://lib/services/media.service.ts#L151-L186)

### Validation and Error Handling
- Input validation uses deleteAccountSchema requiring a password string.
- Typed errors:
  - NotFoundError when user does not exist.
  - UnauthorizedError when password is incorrect.
  - ValidationError for malformed request bodies.
- Response handler maps these to consistent JSON payloads and status codes.

Security implications:
- Prevents accidental or unauthorized deletions.
- Avoids information leakage by returning generic messages for certain cases.

**Section sources**
- [auth.schema.ts:45-47](file://lib/validation/auth.schema.ts#L45-L47)
- [errors.ts:1-55](file://lib/http/errors.ts#L1-L55)
- [response.ts:18-67](file://lib/http/response.ts#L18-L67)
- [request.ts:7-24](file://lib/http/request.ts#L7-L24)

## Dependency Analysis
High-level dependencies for the deletion flow:
- Route depends on:
  - Rate limiter
  - Session auth
  - Request parser and Zod schema
  - Service deleteUserAccount
  - Response helpers
- Service depends on:
  - Prisma client and schema
  - Password verification utility
  - Media service for best-effort cleanup
- Media service depends on:
  - Environment configuration for Cloudinary
  - Cloudinary SDK

```mermaid
graph LR
Route["route.ts"] --> Parser["request.ts"]
Route --> Schema["auth.schema.ts"]
Route --> Session["requireAuth()"]
Route --> Service["auth.service.ts"]
Route --> Resp["response.ts"]
Service --> Prisma["schema.prisma"]
Service --> Pwd["password.ts"]
Service --> Media["media.service.ts"]
Media --> Env["env config"]
```

**Diagram sources**
- [route.ts:1-30](file://app/api/auth/delete-account/route.ts#L1-L30)
- [auth.service.ts:1-187](file://lib/services/auth.service.ts#L1-L187)
- [media.service.ts:1-186](file://lib/services/media.service.ts#L1-L186)

**Section sources**
- [route.ts:1-30](file://app/api/auth/delete-account/route.ts#L1-L30)
- [auth.service.ts:1-187](file://lib/services/auth.service.ts#L1-L187)
- [media.service.ts:1-186](file://lib/services/media.service.ts#L1-L186)

## Performance Considerations
- Bulk operations: Uses deleteMany with IN clauses to minimize round-trips.
- Transaction scope: Keeps all writes within a single transaction to reduce overhead and ensure atomicity.
- Image cleanup: Asynchronous and non-blocking; uses Promise.allSettled to avoid impacting response time.
- Large datasets:
  - For very large numbers of products/messages/orders, consider batching strategies or background jobs for media cleanup.
  - Monitor query performance and indexes (e.g., userId indexes on push subscriptions and messages).

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common scenarios and resolutions:
- Wrong password:
  - Behavior: Throws UnauthorizedError; client receives 401.
  - Action: Prompt user to re-enter password or recover account.
- User not found:
  - Behavior: Throws NotFoundError; client receives 404.
  - Action: Verify session and userId; ensure user still exists.
- Partial failures during deletion:
  - Behavior: Transaction rolls back entirely; no partial deletions persist.
  - Action: Retry the request; investigate logs for underlying cause.
- Cloudinary cleanup failures:
  - Behavior: Logged warnings; does not affect DB outcome.
  - Action: Check Cloudinary credentials and network connectivity; reconcile orphaned assets later.
- Rate limiting:
  - Behavior: 429 with Retry-After header.
  - Action: Respect retry delay; implement exponential backoff on client.

Security reminders:
- Always require password confirmation for destructive actions.
- Ensure audit logging is enabled externally if required by policy.
- Confirm irreversible removal warning is shown to users before calling the endpoint.

**Section sources**
- [auth.service.ts:127-186](file://lib/services/auth.service.ts#L127-L186)
- [errors.ts:1-55](file://lib/http/errors.ts#L1-L55)
- [response.ts:18-67](file://lib/http/response.ts#L18-L67)
- [SECURITY.md:1-63](file://docs/SECURITY.md#L1-L63)

## Conclusion
The account deletion workflow combines strong security controls, atomic database transactions, and resilient external cleanup to ensure safe and complete removal of user data. By verifying passwords, validating inputs, enforcing rate limits, and ordering deletions to respect foreign key constraints, the system prevents partial states and orphaned records. Best-effort Cloudinary cleanup avoids blocking the critical path while maintaining storage hygiene. For large datasets and external dependencies, asynchronous cleanup and robust error handling provide operational stability.

[No sources needed since this section summarizes without analyzing specific files]