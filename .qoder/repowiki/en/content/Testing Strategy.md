# Testing Strategy

<cite>
**Referenced Files in This Document**
- [package.json](file://package.json)
- [vitest.config.ts](file://vitest.config.ts)
- [tests/auth.test.ts](file://tests/auth.test.ts)
- [tests/http.test.ts](file://tests/http.test.ts)
- [tests/services.test.ts](file://tests/services.test.ts)
- [tests/validation.test.ts](file://tests/validation.test.ts)
- [lib/auth/jwt.ts](file://lib/auth/jwt.ts)
- [lib/auth/edge-jwt.ts](file://lib/auth/edge-jwt.ts)
- [lib/auth/password.ts](file://lib/auth/password.ts)
- [lib/auth/verification.ts](file://lib/auth/verification.ts)
- [lib/http/request.ts](file://lib/http/request.ts)
- [lib/http/rate-limit.ts](file://lib/http/rate-limit.ts)
- [lib/http/errors.ts](file://lib/http/errors.ts)
- [lib/services/media.service.ts](file://lib/services/media.service.ts)
- [lib/prisma.ts](file://lib/prisma.ts)
- [lib/services/order.service.ts](file://lib/services/order.service.ts)
- [lib/services/product.service.ts](file://lib/services/product.service.ts)
- [lib/services/chat.service.ts](file://lib/services/chat.service.ts)
- [lib/services/support.service.ts](file://lib/services/support.service.ts)
- [lib/validation/auth.schema.ts](file://lib/validation/auth.schema.ts)
- [lib/validation/product.schema.ts](file://lib/validation/product.schema.ts)
- [lib/validation/user.schema.ts](file://lib/validation/user.schema.ts)
- [lib/validation/order.schema.ts](file://lib/validation/order.schema.ts)
- [lib/validation/chat.schema.ts](file://lib/validation/chat.schema.ts)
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
This document explains the testing strategy for the Unimarket test suite, covering unit tests, integration-style service tests, and validation tests. It focuses on how the Vitest framework is used to organize tests, mock dependencies, and validate behavior across authentication, HTTP helpers, services, and Zod schemas. It also provides guidance for writing effective tests and maintaining coverage.

## Project Structure
The test suite lives under a dedicated tests directory with one file per concern:
- Authentication primitives and crypto utilities
- HTTP layer helpers and error types
- Domain services (orders, products, chat, support)
- Validation schemas for auth, product, user, order, and chat

Vitest configuration sets a Node environment, includes all test files under tests, and configures an alias for the project root.

```mermaid
graph TB
subgraph "Tests"
TAuth["tests/auth.test.ts"]
THttp["tests/http.test.ts"]
TServices["tests/services.test.ts"]
TVal["tests/validation.test.ts"]
end
subgraph "Libraries"
LJwt["lib/auth/jwt.ts"]
LEdge["lib/auth/edge-jwt.ts"]
LPass["lib/auth/password.ts"]
LVerif["lib/auth/verification.ts"]
LReq["lib/http/request.ts"]
RL["lib/http/rate-limit.ts"]
Err["lib/http/errors.ts"]
Media["lib/services/media.service.ts"]
Prisma["lib/prisma.ts"]
OrderSvc["lib/services/order.service.ts"]
ProdSvc["lib/services/product.service.ts"]
ChatSvc["lib/services/chat.service.ts"]
SupportSvc["lib/services/support.service.ts"]
VAuth["lib/validation/auth.schema.ts"]
VProd["lib/validation/product.schema.ts"]
VUser["lib/validation/user.schema.ts"]
VOrder["lib/validation/order.schema.ts"]
VChat["lib/validation/chat.schema.ts"]
end
TAuth --> LJwt
TAuth --> LEdge
TAuth --> LPass
TAuth --> LVerif
THttp --> LReq
THttp --> RL
THttp --> Err
THttp --> Media
TServices --> Prisma
TServices --> OrderSvc
TServices --> ProdSvc
TServices --> ChatSvc
TServices --> SupportSvc
TVal --> VAuth
TVal --> VProd
TVal --> VUser
TVal --> VOrder
TVal --> VChat
```

**Diagram sources**
- [vitest.config.ts:1-15](file://vitest.config.ts#L1-L15)
- [tests/auth.test.ts:1-71](file://tests/auth.test.ts#L1-L71)
- [tests/http.test.ts:1-46](file://tests/http.test.ts#L1-L46)
- [tests/services.test.ts:1-273](file://tests/services.test.ts#L1-L273)
- [tests/validation.test.ts:1-75](file://tests/validation.test.ts#L1-L75)

**Section sources**
- [vitest.config.ts:1-15](file://vitest.config.ts#L1-L15)
- [package.json:1-49](file://package.json#L1-L49)

## Core Components
- Test runner and scripts:
  - The test script runs Vitest in CI mode; watch mode is available for local development.
- Test organization:
  - Each concern has its own test file under tests/, grouped by domain.
- Mocking strategy:
  - Service tests use vi.mock to stub Prisma and external services like push notifications and media deletion.
  - Auth and HTTP tests import real implementations from lib/* to verify correctness without network or DB.

Key behaviors validated:
- JWT signing/verification across Node and Edge environments
- Password hashing and verification
- OTP generation and HMAC challenge cookies
- Strict ID parsing and rate limiting
- Cloudinary URL extraction
- Authorization checks in services (ownership, anti-IDOR)
- Business logic integrity (self-purchase prevention, optimistic concurrency)
- Notification side effects (chat messages and push events)
- Zod schema constraints and edge cases

**Section sources**
- [package.json:1-49](file://package.json#L1-L49)
- [tests/auth.test.ts:1-71](file://tests/auth.test.ts#L1-L71)
- [tests/http.test.ts:1-46](file://tests/http.test.ts#L1-L46)
- [tests/services.test.ts:1-273](file://tests/services.test.ts#L1-L273)
- [tests/validation.test.ts:1-75](file://tests/validation.test.ts#L1-L75)

## Architecture Overview
The test suite validates multiple layers of the application:
- Authentication layer: token lifecycle, password hashing, email verification tokens
- HTTP layer: request parsing, rate limiting, error types, media URL handling
- Services layer: business rules, authorization, database interactions via mocked Prisma, and side effects
- Validation layer: Zod schemas enforcing input constraints

```mermaid
sequenceDiagram
participant Test as "Test File"
participant Lib as "lib/* Modules"
participant Prisma as "Prisma Client (mocked)"
participant External as "Push/Media (mocked)"
Test->>Lib : Call function under test
alt Auth/HTTP
Lib-->>Test : Return result or throw typed error
else Services
Lib->>Prisma : Query/update via prisma.*
Prisma-->>Lib : Mocked results
Lib->>External : Notify users / delete media
External-->>Lib : Acknowledge
Lib-->>Test : Domain result
end
```

**Diagram sources**
- [tests/services.test.ts:1-273](file://tests/services.test.ts#L1-L273)
- [lib/prisma.ts](file://lib/prisma.ts)
- [lib/services/order.service.ts](file://lib/services/order.service.ts)
- [lib/services/product.service.ts](file://lib/services/product.service.ts)
- [lib/services/chat.service.ts](file://lib/services/chat.service.ts)
- [lib/services/support.service.ts](file://lib/services/support.service.ts)

## Detailed Component Analysis

### Authentication Testing
Focus areas:
- JWT signing and verification compatibility between Node and Edge WebCrypto
- Tamper detection and secret mismatch handling
- Password hashing and verification using bcrypt
- OTP generation and signed challenge/verified cookies

Approach:
- Set environment variables for secrets and expiry before running tests
- Use helper to extract cookie values for verification functions
- Assert both success paths and failure modes (tampered tokens, wrong secrets)

```mermaid
flowchart TD
Start(["Start"]) --> Sign["Sign session token"]
Sign --> VerifyNode["Verify with Node implementation"]
VerifyNode --> VerifyEdge["Verify with Edge WebCrypto"]
VerifyEdge --> CheckTamper{"Token tampered?"}
CheckTamper --> |Yes| Reject["Reject or return null"]
CheckTamper --> |No| Accept["Accept payload"]
Accept --> End(["End"])
Reject --> End
```

**Diagram sources**
- [tests/auth.test.ts:1-71](file://tests/auth.test.ts#L1-L71)
- [lib/auth/jwt.ts](file://lib/auth/jwt.ts)
- [lib/auth/edge-jwt.ts](file://lib/auth/edge-jwt.ts)
- [lib/auth/password.ts](file://lib/auth/password.ts)
- [lib/auth/verification.ts](file://lib/auth/verification.ts)

**Section sources**
- [tests/auth.test.ts:1-71](file://tests/auth.test.ts#L1-L71)
- [lib/auth/jwt.ts](file://lib/auth/jwt.ts)
- [lib/auth/edge-jwt.ts](file://lib/auth/edge-jwt.ts)
- [lib/auth/password.ts](file://lib/auth/password.ts)
- [lib/auth/verification.ts](file://lib/auth/verification.ts)

### HTTP Layer Testing
Focus areas:
- Strict positive integer ID parsing
- Sliding-window rate limiting per namespace and IP
- Error type usage and propagation
- Safe extraction of Cloudinary public IDs from URLs

Approach:
- Construct minimal Request objects with headers to simulate forwarded client IPs
- Validate that valid inputs parse correctly and invalid inputs throw specific errors
- Confirm rate limit counters enforce limits within a time window
- Ensure only expected Cloudinary URLs are accepted

```mermaid
flowchart TD
A["Input value"] --> B["parsePositiveIntId()"]
B --> C{"Valid positive int?"}
C --> |Yes| D["Return number"]
C --> |No| E["Throw ValidationError"]
D --> F["enforceRateLimit(req, opts)"]
F --> G{"Within limit?"}
G --> |Yes| H["Proceed"]
G --> |No| I["Throw RateLimitError"]
H --> J["extractCloudinaryPublicId(url)"]
J --> K{"Matches pattern?"}
K --> |Yes| L["Return public id"]
K --> |No| M["Return null"]
```

**Diagram sources**
- [tests/http.test.ts:1-46](file://tests/http.test.ts#L1-L46)
- [lib/http/request.ts](file://lib/http/request.ts)
- [lib/http/rate-limit.ts](file://lib/http/rate-limit.ts)
- [lib/http/errors.ts](file://lib/http/errors.ts)
- [lib/services/media.service.ts](file://lib/services/media.service.ts)

**Section sources**
- [tests/http.test.ts:1-46](file://tests/http.test.ts#L1-L46)
- [lib/http/request.ts](file://lib/http/request.ts)
- [lib/http/rate-limit.ts](file://lib/http/rate-limit.ts)
- [lib/http/errors.ts](file://lib/http/errors.ts)
- [lib/services/media.service.ts](file://lib/services/media.service.ts)

### Service Layer Testing
Focus areas:
- Authorization enforcement (owner-only updates/deletes, anti-IDOR)
- Business rule validation (self-purchase prevention, already sold, optimistic concurrency)
- Side effects (creating chat messages, updating conversations, sending push notifications)
- Deterministic fallback answers for local AI support

Approach:
- Hoist and configure a full Prisma mock with spies for each model method
- Mock push notification and media services to avoid external calls
- Use beforeEach to clear mocks between tests
- Assert thrown errors for unauthorized actions and correct data mutations for happy paths

```mermaid
sequenceDiagram
participant Test as "Service Tests"
participant OrderSvc as "order.service.ts"
participant ProductSvc as "product.service.ts"
participant ChatSvc as "chat.service.ts"
participant Push as "push.service.ts (mock)"
participant Prisma as "prisma (mock)"
Test->>OrderSvc : createPurchaseOrder(buyerId, productId)
OrderSvc->>ProductSvc : find product
ProductSvc->>Prisma : product.findUnique()
Prisma-->>ProductSvc : product record
OrderSvc->>Prisma : product.updateMany() (optimistic lock)
Prisma-->>OrderSvc : { count }
OrderSvc->>Prisma : order.create()
Prisma-->>OrderSvc : created order
OrderSvc->>ChatSvc : create message + update conversation
ChatSvc->>Prisma : message.create(), conversation.update()
OrderSvc->>Push : notifyUserPushEvent(sellerId, payload)
Push-->>OrderSvc : ack
OrderSvc-->>Test : order result
```

**Diagram sources**
- [tests/services.test.ts:1-273](file://tests/services.test.ts#L1-L273)
- [lib/services/order.service.ts](file://lib/services/order.service.ts)
- [lib/services/product.service.ts](file://lib/services/product.service.ts)
- [lib/services/chat.service.ts](file://lib/services/chat.service.ts)
- [lib/prisma.ts](file://lib/prisma.ts)

**Section sources**
- [tests/services.test.ts:1-273](file://tests/services.test.ts#L1-L273)
- [lib/services/order.service.ts](file://lib/services/order.service.ts)
- [lib/services/product.service.ts](file://lib/services/product.service.ts)
- [lib/services/chat.service.ts](file://lib/services/chat.service.ts)
- [lib/services/support.service.ts](file://lib/services/support.service.ts)
- [lib/prisma.ts](file://lib/prisma.ts)

### Validation Testing (Zod Schemas)
Focus areas:
- Strong password policy and legal acceptance fields
- Negative price rejection and empty patch validation
- Restricting profilePicture to Cloudinary HTTPS URLs
- Validating orders, reports, and chat messages including whitespace-only content

Approach:
- Import schemas directly and run safeParse with various payloads
- Assert success/failure and normalized outputs (e.g., lowercased email)
- Cover edge cases such as negative numbers, empty objects, and unsafe URLs

```mermaid
flowchart TD
A["Input object"] --> B["Schema.safeParse()"]
B --> C{"Valid?"}
C --> |Yes| D["Return parsed data"]
C --> |No| E["Return error details"]
D --> F["Assertions on shape and normalization"]
E --> F
```

**Diagram sources**
- [tests/validation.test.ts:1-75](file://tests/validation.test.ts#L1-L75)
- [lib/validation/auth.schema.ts](file://lib/validation/auth.schema.ts)
- [lib/validation/product.schema.ts](file://lib/validation/product.schema.ts)
- [lib/validation/user.schema.ts](file://lib/validation/user.schema.ts)
- [lib/validation/order.schema.ts](file://lib/validation/order.schema.ts)
- [lib/validation/chat.schema.ts](file://lib/validation/chat.schema.ts)

**Section sources**
- [tests/validation.test.ts:1-75](file://tests/validation.test.ts#L1-L75)
- [lib/validation/auth.schema.ts](file://lib/validation/auth.schema.ts)
- [lib/validation/product.schema.ts](file://lib/validation/product.schema.ts)
- [lib/validation/user.schema.ts](file://lib/validation/user.schema.ts)
- [lib/validation/order.schema.ts](file://lib/validation/order.schema.ts)
- [lib/validation/chat.schema.ts](file://lib/validation/chat.schema.ts)

## Dependency Analysis
The tests depend on core libraries and services. The following diagram shows the primary relationships exercised by the test suite.

```mermaid
graph LR
AuthTest["auth.test.ts"] --> Jwt["lib/auth/jwt.ts"]
AuthTest --> EdgeJwt["lib/auth/edge-jwt.ts"]
AuthTest --> Pass["lib/auth/password.ts"]
AuthTest --> Verif["lib/auth/verification.ts"]
HttpTest["http.test.ts"] --> Req["lib/http/request.ts"]
HttpTest --> RL["lib/http/rate-limit.ts"]
HttpTest --> Err["lib/http/errors.ts"]
HttpTest --> Media["lib/services/media.service.ts"]
SvcTest["services.test.ts"] --> Prisma["lib/prisma.ts"]
SvcTest --> OrderSvc["lib/services/order.service.ts"]
SvcTest --> ProdSvc["lib/services/product.service.ts"]
SvcTest --> ChatSvc["lib/services/chat.service.ts"]
SvcTest --> SupportSvc["lib/services/support.service.ts"]
ValTest["validation.test.ts"] --> VAuth["lib/validation/auth.schema.ts"]
ValTest --> VProd["lib/validation/product.schema.ts"]
ValTest --> VUser["lib/validation/user.schema.ts"]
ValTest --> VOrder["lib/validation/order.schema.ts"]
ValTest --> VChat["lib/validation/chat.schema.ts"]
```

**Diagram sources**
- [tests/auth.test.ts:1-71](file://tests/auth.test.ts#L1-L71)
- [tests/http.test.ts:1-46](file://tests/http.test.ts#L1-L46)
- [tests/services.test.ts:1-273](file://tests/services.test.ts#L1-L273)
- [tests/validation.test.ts:1-75](file://tests/validation.test.ts#L1-L75)

**Section sources**
- [tests/auth.test.ts:1-71](file://tests/auth.test.ts#L1-L71)
- [tests/http.test.ts:1-46](file://tests/http.test.ts#L1-L46)
- [tests/services.test.ts:1-273](file://tests/services.test.ts#L1-L273)
- [tests/validation.test.ts:1-75](file://tests/validation.test.ts#L1-L75)

## Performance Considerations
- Keep tests fast and deterministic:
  - Avoid real network calls; mock external services (push, media).
  - Use small, focused datasets in Prisma mocks.
- Isolate state:
  - Clear mocks in beforeEach to prevent cross-test leakage.
- Prefer synchronous assertions where possible to reduce overhead.
- For rate limiting tests, keep windows short and requests minimal to ensure quick execution.
- In CI, run tests headlessly with a single process to minimize startup costs.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- Environment variables not set:
  - Ensure JWT_SECRET and JWT_EXPIRES_IN are defined before running auth tests.
- Unexpected test failures due to shared mocks:
  - Always call vi.clearAllMocks() in beforeEach for service tests.
- Rate limit flakiness:
  - Use unique namespaces per test run to avoid collisions.
- Schema validation surprises:
  - Review schema constraints and normalize inputs (e.g., email casing) in tests.

**Section sources**
- [tests/auth.test.ts:1-71](file://tests/auth.test.ts#L1-L71)
- [tests/services.test.ts:1-273](file://tests/services.test.ts#L1-L273)
- [tests/validation.test.ts:1-75](file://tests/validation.test.ts#L1-L75)

## Conclusion
The Unimarket test suite uses Vitest to validate critical paths across authentication, HTTP helpers, services, and validation schemas. By combining real implementations for cryptographic and parsing logic with robust mocking for databases and external services, the suite ensures correctness, security, and reliability while remaining fast and maintainable. Follow the patterns shown here to write effective tests and sustain high coverage across the codebase.

[No sources needed since this section summarizes without analyzing specific files]