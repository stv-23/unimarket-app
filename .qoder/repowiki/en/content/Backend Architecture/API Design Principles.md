# API Design Principles

<cite>
**Referenced Files in This Document**
- [API.md](file://docs/API.md)
- [errors.ts](file://lib/http/errors.ts)
- [response.ts](file://lib/http/response.ts)
- [request.ts](file://lib/http/request.ts)
- [session.ts](file://lib/auth/session.ts)
- [jwt.ts](file://lib/auth/jwt.ts)
- [login route.ts](file://app/api/auth/login/route.ts)
- [products route.ts](file://app/api/products/route.ts)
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
This document defines the Unimarket API design principles with a focus on RESTful conventions and standardized response patterns. It explains the thin controller pattern where Next.js API routes handle request parsing, validation, authorization, rate limiting, and response formatting while delegating business logic to service layers. It also documents typed error handling, consistent HTTP status codes, request/response utilities, authentication middleware, session management, CORS configuration, rate limiting, security headers, and guidelines for maintaining consistency across all endpoints.

## Project Structure
The API is organized by feature under app/api, with shared HTTP utilities and auth helpers in lib. Each route is a thin controller that:
- Applies rate limiting
- Parses and validates input (Zod schemas)
- Enforces authentication/authorization
- Delegates to services
- Formats responses using standardized helpers

```mermaid
graph TB
subgraph "API Routes"
A["auth/login"] --> S1["services.auth.service"]
B["products"] --> S2["services.product.service"]
B --> S3["services.media.service"]
end
subgraph "HTTP Utilities"
RQ["request.ts<br/>parseJsonBody / parsePositiveIntId"]
RP["response.ts<br/>ok / created / handleApiError"]
ER["errors.ts<br/>AppError + typed errors"]
end
subgraph "Auth"
SESS["session.ts<br/>getSession / requireAuth / cookies"]
JWT["jwt.ts<br/>signSessionToken / verifySessionToken"]
end
A --> RQ
A --> RP
A --> ER
A --> SESS
SESS --> JWT
B --> RQ
B --> RP
B --> ER
B --> SESS
```

**Diagram sources**
- [login route.ts:1-26](file://app/api/auth/login/route.ts#L1-L26)
- [products route.ts:1-71](file://app/api/products/route.ts#L1-L71)
- [request.ts:1-39](file://lib/http/request.ts#L1-L39)
- [response.ts:1-68](file://lib/http/response.ts#L1-L68)
- [errors.ts:1-56](file://lib/http/errors.ts#L1-L56)
- [session.ts:1-59](file://lib/auth/session.ts#L1-L59)
- [jwt.ts:1-46](file://lib/auth/jwt.ts#L1-L46)

**Section sources**
- [API.md:1-87](file://docs/API.md#L1-L87)
- [login route.ts:1-26](file://app/api/auth/login/route.ts#L1-L26)
- [products route.ts:1-71](file://app/api/products/route.ts#L1-L71)

## Core Components
- Typed errors: AppError and domain-specific subclasses map to HTTP status codes and stable error codes.
- Response utilities: ok and created return JSON with consistent structure; handleApiError normalizes errors into a standard envelope.
- Request utilities: parseJsonBody enforces Zod schemas and throws ValidationError; parsePositiveIntId validates numeric IDs.
- Auth middleware: getSession reads the HttpOnly cookie; requireAuth enforces authentication and throws UnauthorizedError.
- Session tokens: HS256 JWTs signed with env.jwtSecret, short-lived, stored in an HttpOnly cookie.

Key responsibilities:
- Controllers: parse, validate, authorize, call services, format responses.
- Services: implement business logic and data access.
- HTTP layer: centralize error mapping and response shaping.

**Section sources**
- [errors.ts:1-56](file://lib/http/errors.ts#L1-L56)
- [response.ts:1-68](file://lib/http/response.ts#L1-L68)
- [request.ts:1-39](file://lib/http/request.ts#L1-L39)
- [session.ts:1-59](file://lib/auth/session.ts#L1-L59)
- [jwt.ts:1-46](file://lib/auth/jwt.ts#L1-L46)

## Architecture Overview
The API follows a thin controller pattern:
- Route handlers perform I/O orchestration only.
- Validation uses Zod schemas defined per feature.
- Authorization is enforced via requireAuth or ownership checks before calling services.
- Business logic lives in service modules.
- Errors are thrown as typed AppError subclasses and converted to standardized JSON envelopes.

```mermaid
sequenceDiagram
participant Client as "Client"
participant Route as "Route Handler"
participant Rate as "Rate Limiter"
participant Parse as "Request Parser"
participant Auth as "Auth Middleware"
participant Service as "Service Layer"
participant Resp as "Response Utils"
Client->>Route : HTTP Request
Route->>Rate : enforceRateLimit(...)
alt Rate limited
Rate-->>Route : throw RateLimitError
Route->>Resp : handleApiError(error)
Resp-->>Client : 429 + Retry-After
else Allowed
Route->>Parse : parseJsonBody(req, schema)
Parse-->>Route : validated data
Route->>Auth : requireAuth()
Auth-->>Route : SessionIdentity
Route->>Service : business operation(data)
Service-->>Route : result
Route->>Resp : ok(result) / created(result)
Resp-->>Client : 200/201 JSON
end
```

**Diagram sources**
- [login route.ts:1-26](file://app/api/auth/login/route.ts#L1-L26)
- [products route.ts:1-71](file://app/api/products/route.ts#L1-L71)
- [request.ts:1-39](file://lib/http/request.ts#L1-L39)
- [response.ts:1-68](file://lib/http/response.ts#L1-L68)
- [errors.ts:1-56](file://lib/http/errors.ts#L1-L56)
- [session.ts:1-59](file://lib/auth/session.ts#L1-L59)

## Detailed Component Analysis

### Thin Controller Pattern
- Controllers parse and validate inputs, enforce rate limits and authentication, then delegate to services.
- They return responses using ok or created and wrap any thrown errors with handleApiError.

Example flows:
- Authentication login: rate limit -> parse body -> authenticate user -> set session cookie -> respond.
- Product creation: rate limit -> requireAuth -> parse form fields -> upload image -> create product -> respond with 201.

```mermaid
flowchart TD
Start(["Controller Entry"]) --> RL["Enforce Rate Limit"]
RL --> |Allowed| PARSE["Parse & Validate Input"]
RL --> |Denied| ERR429["Return 429 with Retry-After"]
PARSE --> AUTH["requireAuth()"]
AUTH --> |Missing| ERR401["Return 401 Unauthorized"]
AUTH --> |Present| SVC["Call Service Layer"]
SVC --> RESP["Format Response (ok/created)"]
RESP --> End(["Exit"])
ERR429 --> End
ERR401 --> End
```

**Diagram sources**
- [login route.ts:1-26](file://app/api/auth/login/route.ts#L1-L26)
- [products route.ts:1-71](file://app/api/products/route.ts#L1-L71)

**Section sources**
- [login route.ts:1-26](file://app/api/auth/login/route.ts#L1-L26)
- [products route.ts:1-71](file://app/api/products/route.ts#L1-L71)

### Error Handling Strategy
- Use typed errors: NotFoundError, UnauthorizedError, ForbiddenError, ConflictError, ValidationError, RateLimitError.
- All errors extend AppError and include statusCode and code.
- handleApiError converts these into a standardized JSON envelope with error, message, code, and optional details.
- Zod validation errors are mapped to VALIDATION_ERROR with details array.

Standardized error envelope includes:
- error: descriptive message
- message: descriptive message
- code: one of VALIDATION_ERROR | UNAUTHORIZED | FORBIDDEN | NOT_FOUND | CONFLICT | RATE_LIMITED | INTERNAL_ERROR
- details: optional array for validation issues

Status codes:
- 400 VALIDATION_ERROR
- 401 UNAUTHORIZED
- 403 FORBIDDEN
- 404 NOT_FOUND
- 409 CONFLICT
- 429 RATE_LIMITED (with Retry-After header)
- 500 INTERNAL_ERROR

```mermaid
classDiagram
class AppError {
+number statusCode
+string code
+unknown details
}
class ValidationError
class UnauthorizedError
class ForbiddenError
class NotFoundError
class ConflictError
class RateLimitError {
+number retryAfterSeconds
}
AppError <|-- ValidationError
AppError <|-- UnauthorizedError
AppError <|-- ForbiddenError
AppError <|-- NotFoundError
AppError <|-- ConflictError
AppError <|-- RateLimitError
```

**Diagram sources**
- [errors.ts:1-56](file://lib/http/errors.ts#L1-L56)

**Section sources**
- [errors.ts:1-56](file://lib/http/errors.ts#L1-L56)
- [response.ts:1-68](file://lib/http/response.ts#L1-L68)

### Request and Response Formatting
- parseJsonBody reads JSON from the request and validates against a Zod schema, throwing ValidationError on failure.
- parsePositiveIntId ensures positive integer IDs.
- ok returns 200 JSON; created returns 201 JSON.
- handleApiError maps errors to standardized responses and adds Retry-After for rate limiting.

Validation example paths:
- Login body validation via Zod schema.
- Product query parameters and form fields validated via Zod schemas.

**Section sources**
- [request.ts:1-39](file://lib/http/request.ts#L1-L39)
- [response.ts:1-68](file://lib/http/response.ts#L1-L68)
- [products route.ts:1-71](file://app/api/products/route.ts#L1-L71)
- [login route.ts:1-26](file://app/api/auth/login/route.ts#L1-L26)

### Authentication Middleware and Session Management
- getSession reads the HttpOnly cookie unimarket_token and verifies the JWT payload.
- requireAuth throws UnauthorizedError if no valid session exists.
- buildSessionCookie creates a secure, HttpOnly, SameSite=Lax cookie with maxAge equal to token expiry.
- buildClearedSessionCookie clears the cookie immediately for logout.
- signSessionToken and verifySessionToken use HS256 with env.jwtSecret and env.jwtExpiresInSeconds.

```mermaid
sequenceDiagram
participant Client as "Client"
participant Route as "Route Handler"
participant Session as "session.ts"
participant JWT as "jwt.ts"
Client->>Route : POST /api/auth/login
Route->>Session : requireAuth() (for protected routes)
Session->>JWT : verifySessionToken(cookie)
JWT-->>Session : SessionIdentity
Session-->>Route : SessionIdentity
Route->>Route : call service, format response
```

**Diagram sources**
- [session.ts:1-59](file://lib/auth/session.ts#L1-L59)
- [jwt.ts:1-46](file://lib/auth/jwt.ts#L1-L46)
- [login route.ts:1-26](file://app/api/auth/login/route.ts#L1-L26)

**Section sources**
- [session.ts:1-59](file://lib/auth/session.ts#L1-L59)
- [jwt.ts:1-46](file://lib/auth/jwt.ts#L1-L46)

### CORS Configuration, Security Headers, and Rate Limiting
- CORS: Configure allowed origins, methods, and headers at the platform level (e.g., Next.js/Vercel). Ensure credentials mode matches when sending cookies.
- Security headers: Set HSTS, X-Frame-Options, Content-Security-Policy, Referrer-Policy, Permissions-Policy, and cache-control appropriately.
- Rate limiting: Apply per-route limits using enforceRateLimit/enforceRateLimitAsync with namespaces and windows. For 429, include Retry-After.

Guidelines:
- Use async limiter for serverless-friendly flows.
- Keep windows and thresholds aligned with endpoint sensitivity (e.g., stricter for auth).
- Return Retry-After on 429 to guide clients.

[No sources needed since this section provides general guidance]

### Practical Examples of API Route Structure
- Authentication login:
  - Enforce rate limit
  - Parse and validate JSON body with Zod
  - Authenticate user and build session cookie
  - Respond with ok and Set-Cookie
- Products listing and creation:
  - Validate query params/form fields with Zod
  - Require authentication for mutations
  - Upload media and persist via services
  - Return created(201) for new resources

These examples demonstrate consistent patterns:
- Early validation and rate limiting
- Centralized error handling
- Clear separation between controllers and services

**Section sources**
- [login route.ts:1-26](file://app/api/auth/login/route.ts#L1-L26)
- [products route.ts:1-71](file://app/api/products/route.ts#L1-L71)

## Dependency Analysis
Controllers depend on:
- Request parsing and validation utilities
- Response formatting and error normalization
- Auth middleware and JWT verification
- Rate limiting utilities
- Service modules for business logic

```mermaid
graph LR
Route["Route Handlers"] --> Req["request.ts"]
Route --> Resp["response.ts"]
Route --> Err["errors.ts"]
Route --> Auth["session.ts"]
Auth --> Jwt["jwt.ts"]
Route --> Svc["Services"]
```

**Diagram sources**
- [login route.ts:1-26](file://app/api/auth/login/route.ts#L1-L26)
- [products route.ts:1-71](file://app/api/products/route.ts#L1-L71)
- [request.ts:1-39](file://lib/http/request.ts#L1-L39)
- [response.ts:1-68](file://lib/http/response.ts#L1-L68)
- [errors.ts:1-56](file://lib/http/errors.ts#L1-L56)
- [session.ts:1-59](file://lib/auth/session.ts#L1-L59)
- [jwt.ts:1-46](file://lib/auth/jwt.ts#L1-L46)

**Section sources**
- [login route.ts:1-26](file://app/api/auth/login/route.ts#L1-L26)
- [products route.ts:1-71](file://app/api/products/route.ts#L1-L71)

## Performance Considerations
- Prefer async rate limiting where possible to avoid blocking serverless invocations.
- Validate early to fail fast and reduce downstream work.
- Use pagination and sorting parameters to limit payload sizes.
- Avoid heavy operations in controllers; delegate to services and cache where appropriate.
- Stream responses for long-running operations (e.g., AI chat support) to improve perceived latency.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- Validation failures: Check Zod schemas and ensure required fields are present. The response includes details with path and message for each issue.
- Unauthorized access: Verify the presence and validity of the unimarket_token cookie and that requireAuth is called for protected routes.
- Rate limiting: Inspect Retry-After header and adjust client backoff strategy.
- Internal errors: Review server logs; handleApiError returns a generic 500 envelope to avoid leaking internals.

**Section sources**
- [response.ts:1-68](file://lib/http/response.ts#L1-L68)
- [errors.ts:1-56](file://lib/http/errors.ts#L1-L56)

## Conclusion
Unimarket’s API adheres to clear RESTful conventions and a consistent error model. Thin controllers keep request handling focused on parsing, validation, authorization, and response formatting, while services encapsulate business logic. Standardized utilities and typed errors ensure predictable behavior across endpoints. By following these principles—consistent validation, centralized error handling, secure sessions, and robust rate limiting—you can maintain a reliable, scalable, and developer-friendly API surface.