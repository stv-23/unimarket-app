# Data Flow & Request Processing

<cite>
**Referenced Files in This Document**
- [proxy.ts](file://proxy.ts)
- [app/api/auth/login/route.ts](file://app/api/auth/login/route.ts)
- [app/api/products/route.ts](file://app/api/products/route.ts)
- [app/api/chat/[id]/stream/route.ts](file://app/api/chat/[id]/stream/route.ts)
- [lib/http/errors.ts](file://lib/http/errors.ts)
- [lib/http/response.ts](file://lib/http/response.ts)
- [lib/http/request.ts](file://lib/http/request.ts)
- [lib/validation/product.schema.ts](file://lib/validation/product.schema.ts)
- [lib/services/chat.service.ts](file://lib/services/chat.service.ts)
- [lib/services/chat-events.ts](file://lib/services/chat-events.ts)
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
This document explains the end-to-end data flow and request processing patterns in Unimarket, from the browser through Next.js App Router pages and API routes, through authentication middleware, thin controllers, validation, business services, and database operations. It also documents the standardized error hierarchy, response serialization helpers, request parsing with Zod, and real-time communication using Server-Sent Events (SSE) for chat.

## Project Structure
Unimarket follows a layered architecture:
- Next.js App Router hosts UI pages and thin API route handlers under app/api.
- A Next.js Edge Proxy enforces session-based access control for protected routes.
- lib/http centralizes typed errors, request parsing, rate limiting, and response formatting.
- lib/validation holds Zod schemas per domain.
- lib/services encapsulates business logic and database interactions via Prisma.
- Real-time messaging uses an in-process event bus and SSE streaming endpoints.

```mermaid
graph TB
Browser["Browser"] --> NextJS["Next.js App Router"]
NextJS --> Proxy["Edge Proxy<br/>Session Check"]
NextJS --> APIRoutes["API Route Handlers"]
APIRoutes --> RateLimit["Rate Limiting"]
APIRoutes --> Auth["Auth Middleware"]
APIRoutes --> Parser["parseJsonBody / parsePositiveIntId"]
APIRoutes --> Validation["Zod Schemas"]
APIRoutes --> Services["Business Services"]
Services --> DB["Prisma / PostgreSQL"]
Services --> ChatEvents["Chat Event Bus"]
ChatEvents --> SSE["SSE Stream"]
```

[No sources needed since this diagram shows conceptual workflow, not actual code structure]

## Core Components
- Authentication proxy: Validates JWT cookies and redirects unauthenticated users or away from auth pages when already authenticated.
- Thin API controllers: Minimal HTTP handlers that enforce rate limits, authenticate, parse/validate input, call services, and return standardized responses.
- Validation layer: Zod schemas define strict contracts for inputs; parseJsonBody converts raw JSON into validated types and throws ValidationError on failure.
- Business services: Encapsulate domain logic, perform Prisma queries, enforce authorization rules, and emit events for real-time features.
- Error handling: A unified hierarchy of typed errors mapped to HTTP status codes, centralized in handleApiError for consistent client-facing responses.
- Response serialization: ok() and created() provide uniform success payloads; handleApiError normalizes all error shapes.

**Section sources**
- [proxy.ts:17-50](file://proxy.ts#L17-L50)
- [app/api/auth/login/route.ts:8-25](file://app/api/auth/login/route.ts#L8-L25)
- [app/api/products/route.ts:9-70](file://app/api/products/route.ts#L9-L70)
- [lib/http/request.ts:7-24](file://lib/http/request.ts#L7-L24)
- [lib/http/errors.ts:4-55](file://lib/http/errors.ts#L4-L55)
- [lib/http/response.ts:10-67](file://lib/http/response.ts#L10-L67)

## Architecture Overview
The request lifecycle is consistent across endpoints:
1. Browser sends request to Next.js App Router.
2. For protected UI routes, the Edge Proxy checks the session cookie and JWT validity.
3. API routes apply rate limiting, authenticate the user, parse and validate the body/query, then delegate to services.
4. Services interact with Prisma and may emit events for real-time features.
5. Responses are serialized with ok() or created(); errors are normalized by handleApiError.

```mermaid
sequenceDiagram
participant Client as "Client"
participant Next as "Next.js App Router"
participant Proxy as "Edge Proxy"
participant Route as "API Route Handler"
participant Limiter as "Rate Limiter"
participant Auth as "Auth Middleware"
participant Parse as "parseJsonBody"
participant Service as "Business Service"
participant DB as "Prisma / DB"
participant SSE as "SSE Stream"
Client->>Next : HTTP Request
Next->>Proxy : Matched Protected Route?
alt Protected
Proxy-->>Next : Redirect if no session
else Public
Next-->>Route : Continue
end
Route->>Limiter : Enforce rate limit
Route->>Auth : requireAuth()
Route->>Parse : parseJsonBody(req, schema)
Parse-->>Route : Validated payload
Route->>Service : Call service method
Service->>DB : Query / Mutation
DB-->>Service : Result
Service-->>Route : Domain result
Route-->>Client : ok()/created() or handleApiError()
Note over SSE : For chat, Route returns SSE stream
```

**Diagram sources**
- [proxy.ts:17-50](file://proxy.ts#L17-L50)
- [app/api/auth/login/route.ts:8-25](file://app/api/auth/login/route.ts#L8-L25)
- [app/api/products/route.ts:9-70](file://app/api/products/route.ts#L9-L70)
- [lib/http/request.ts:7-24](file://lib/http/request.ts#L7-L24)
- [lib/http/response.ts:10-67](file://lib/http/response.ts#L10-L67)
- [app/api/chat/[id]/stream/route.ts:9-72](file://app/api/chat/[id]/stream/route.ts#L9-L72)

## Detailed Component Analysis

### Authentication Proxy (Edge)
- Purpose: Guard protected UI routes and redirect between auth and market areas based on session state.
- Behavior:
  - Matches protected prefixes and auth page prefixes.
  - Reads session cookie and verifies JWT.
  - Redirects unauthenticated users to login with a redirect target.
  - Redirects authenticated users away from auth pages.

```mermaid
flowchart TD
Start(["Incoming Request"]) --> CheckProtected{"Is path protected?"}
CheckProtected --> |No| Allow["NextResponse.next()"]
CheckProtected --> |Yes| ReadToken["Read session cookie"]
ReadToken --> VerifyJWT["verifyEdgeJwt(token, secret)"]
VerifyJWT --> HasSession{"Has valid session?"}
HasSession --> |No| RedirectLogin["Redirect to /auth/login?redirect=..."]
HasSession --> |Yes| Allow
CheckProtected --> |Auth Page| AuthPageCheck{"Has session?"}
AuthPageCheck --> |Yes| RedirectMarket["Redirect to /market"]
AuthPageCheck --> |No| Allow
```

**Diagram sources**
- [proxy.ts:17-50](file://proxy.ts#L17-L50)

**Section sources**
- [proxy.ts:17-50](file://proxy.ts#L17-L50)

### API Route: Auth Login
- Flow:
  - Enforce rate limit for login attempts.
  - Parse and validate JSON body with Zod.
  - Authenticate user and build session cookie.
  - Return standardized success response with Set-Cookie header.
  - Catch block delegates to handleApiError for consistent error shape.

```mermaid
sequenceDiagram
participant Client as "Client"
participant Route as "POST /api/auth/login"
participant Limiter as "enforceRateLimitAsync"
participant Parse as "parseJsonBody(loginSchema)"
participant Service as "authenticateUser"
participant Resp as "ok()"
Client->>Route : {email, password}
Route->>Limiter : Enforce rate limit
Route->>Parse : Validate JSON body
Parse-->>Route : Validated credentials
Route->>Service : authenticateUser(email, password)
Service-->>Route : {user, token}
Route->>Resp : ok({success : true,user}, 200, Set-Cookie)
Resp-->>Client : 200 JSON + Cookie
Route-->>Client : handleApiError(error) on exception
```

**Diagram sources**
- [app/api/auth/login/route.ts:8-25](file://app/api/auth/login/route.ts#L8-L25)
- [lib/http/request.ts:7-24](file://lib/http/request.ts#L7-L24)
- [lib/http/response.ts:10-67](file://lib/http/response.ts#L10-L67)

**Section sources**
- [app/api/auth/login/route.ts:8-25](file://app/api/auth/login/route.ts#L8-L25)

### API Route: Products (GET/POST)
- GET:
  - Parses query parameters and validates with productQuerySchema.
  - Calls listProducts and returns ok(result).
- POST:
  - Enforces rate limit.
  - Requires authentication.
  - Parses multipart form data and validates with createProductSchema.
  - Uploads image, creates product, and returns created(product).

```mermaid
sequenceDiagram
participant Client as "Client"
participant Route as "Products Route"
participant Schema as "productQuerySchema / createProductSchema"
participant Media as "uploadProductImage"
participant Service as "createProduct / listProducts"
participant Resp as "ok()/created()"
Client->>Route : GET /api/products?query
Route->>Schema : safeParse(query)
Schema-->>Route : Validated query
Route->>Service : listProducts(query)
Service-->>Route : products
Route->>Resp : ok(products)
Client->>Route : POST /api/products (form)
Route->>Schema : safeParse(formData)
Schema-->>Route : Validated fields
Route->>Media : uploadProductImage(file)
Media-->>Route : imageUrl
Route->>Service : createProduct({ ...fields, imageUrl, sellerId })
Service-->>Route : product
Route->>Resp : created(product)
```

**Diagram sources**
- [app/api/products/route.ts:9-70](file://app/api/products/route.ts#L9-L70)
- [lib/validation/product.schema.ts:3-58](file://lib/validation/product.schema.ts#L3-L58)

**Section sources**
- [app/api/products/route.ts:9-70](file://app/api/products/route.ts#L9-L70)
- [lib/validation/product.schema.ts:3-58](file://lib/validation/product.schema.ts#L3-L58)

### Real-Time Chat: SSE Stream
- Flow:
  - Require authentication and verify conversation access.
  - Create a ReadableStream that emits initial connected event.
  - Subscribe to conversation events and enqueue message events.
  - Send periodic heartbeats to keep connection alive.
  - Clean up listeners and heartbeat on abort/cancel.
  - Return text/event-stream response.

```mermaid
sequenceDiagram
participant Client as "Client"
participant Route as "GET /api/chat/[id]/stream"
participant Auth as "requireAuth"
participant Access as "verifyConversationAccess"
participant Bus as "subscribeToConversation"
participant Encoder as "TextEncoder"
participant SSE as "ReadableStream"
Client->>Route : Connect SSE
Route->>Auth : requireAuth()
Auth-->>Route : session
Route->>Access : verifyConversationAccess(conversationId, userId)
Access-->>Route : OK
Route->>SSE : new ReadableStream
SSE->>Bus : subscribeToConversation(id, listener)
Bus-->>SSE : listener(message)
SSE->>Encoder : encode("event : message\ndata : ...")
SSE-->>Client : text/event-stream frames
Note over SSE : Heartbeat every 25s; cleanup on abort/cancel
```

**Diagram sources**
- [app/api/chat/[id]/stream/route.ts:9-72](file://app/api/chat/[id]/stream/route.ts#L9-L72)
- [lib/services/chat-events.ts:27-62](file://lib/services/chat-events.ts#L27-L62)

**Section sources**
- [app/api/chat/[id]/stream/route.ts:9-72](file://app/api/chat/[id]/stream/route.ts#L9-L72)
- [lib/services/chat-events.ts:27-62](file://lib/services/chat-events.ts#L27-L62)

### Business Services: Chat
- Responsibilities:
  - List user conversations with latest message preview.
  - Get or create a conversation between two users.
  - Assert conversation participation and throw NotFoundError/ForbiddenError accordingly.
  - Fetch messages with sender details.
  - Send message within a transaction, update conversation timestamp, emit event, and fire-and-forget push notification.
  - Mark unread messages as read and count unread messages.

```mermaid
flowchart TD
Start(["sendMessageToConversation"]) --> Assert["assertConversationParticipant"]
Assert --> Txn["prisma.$transaction([create message, update conversation])"]
Txn --> Recipients["Compute recipient IDs"]
Recipients --> Emit["emitConversationMessage(conversationId, message)"]
Emit --> Push["notifyUsersOfNewMessage(recipients, ...)"]
Push --> End(["Return message"])
```

**Diagram sources**
- [lib/services/chat.service.ts:110-148](file://lib/services/chat.service.ts#L110-L148)

**Section sources**
- [lib/services/chat.service.ts:13-175](file://lib/services/chat.service.ts#L13-L175)

### Error Handling Hierarchy and Response Serialization
- Typed errors:
  - ValidationError (400), UnauthorizedError (401), ForbiddenError (403), NotFoundError (404), ConflictError (409), RateLimitError (429).
  - All extend AppError with statusCode, code, and optional details.
- Response helpers:
  - ok(data, status?, headers?) returns JSON with provided status and headers.
  - created(data) returns JSON with 201.
  - handleApiError(error, context?):
    - RateLimitError -> 429 with Retry-After header.
    - AppError -> 4xx/5xx with error/message/code and optional details.
    - ZodError -> 400 with structured issues.
    - Unknown -> 500 INTERNAL_ERROR.

```mermaid
classDiagram
class AppError {
+number statusCode
+string code
+unknown details
}
class ValidationError {
}
class UnauthorizedError {
}
class ForbiddenError {
}
class NotFoundError {
}
class ConflictError {
}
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
- [lib/http/errors.ts:4-55](file://lib/http/errors.ts#L4-L55)

**Section sources**
- [lib/http/errors.ts:4-55](file://lib/http/errors.ts#L4-L55)
- [lib/http/response.ts:10-67](file://lib/http/response.ts#L10-L67)

### Request Parsing and Validation
- parseJsonBody(req, schema):
  - Safely reads JSON body; throws ValidationError on invalid JSON.
  - Uses schema.safeParse; on failure, throws ValidationError with first issue message and structured details.
- parsePositiveIntId(rawId, label):
  - Validates positive integer IDs used in route parameters.

```mermaid
flowchart TD
Start(["parseJsonBody"]) --> ReadJSON["req.json()"]
ReadJSON --> ParseOK{"Valid JSON?"}
ParseOK --> |No| ThrowVE["throw ValidationError('Invalid JSON')"]
ParseOK --> |Yes| SafeParse["schema.safeParse(raw)"]
SafeParse --> Valid{"Validation passed?"}
Valid --> |No| ThrowVE2["throw ValidationError(firstIssue, details)"]
Valid --> |Yes| ReturnData["return parsed.data"]
```

**Diagram sources**
- [lib/http/request.ts:7-24](file://lib/http/request.ts#L7-L24)

**Section sources**
- [lib/http/request.ts:7-24](file://lib/http/request.ts#L7-L24)

## Dependency Analysis
- API routes depend on:
  - Rate limiting utilities.
  - Authentication middleware.
  - Request parsing and Zod schemas.
  - Business services for domain logic and persistence.
  - Response helpers for consistent output.
- Services depend on:
  - Prisma client for database operations.
  - Chat event bus for real-time broadcasting.
  - Optional external integrations (e.g., push notifications).

```mermaid
graph LR
Routes["API Routes"] --> Limiter["Rate Limiting"]
Routes --> Auth["Auth Middleware"]
Routes --> Parser["parseJsonBody"]
Routes --> Schemas["Zod Schemas"]
Routes --> Services["Business Services"]
Services --> Prisma["Prisma / DB"]
Services --> ChatEvents["Chat Event Bus"]
```

**Diagram sources**
- [app/api/auth/login/route.ts:8-25](file://app/api/auth/login/route.ts#L8-L25)
- [app/api/products/route.ts:9-70](file://app/api/products/route.ts#L9-L70)
- [lib/services/chat.service.ts:1-176](file://lib/services/chat.service.ts#L1-L176)
- [lib/services/chat-events.ts:1-63](file://lib/services/chat-events.ts#L1-L63)

**Section sources**
- [app/api/auth/login/route.ts:8-25](file://app/api/auth/login/route.ts#L8-L25)
- [app/api/products/route.ts:9-70](file://app/api/products/route.ts#L9-L70)
- [lib/services/chat.service.ts:1-176](file://lib/services/chat.service.ts#L1-L176)
- [lib/services/chat-events.ts:1-63](file://lib/services/chat-events.ts#L1-L63)

## Performance Considerations
- Use parseJsonBody to avoid manual try/catch around req.json() and unify validation errors.
- Prefer Zod schemas at the boundary to fail fast and reduce downstream work.
- Keep API routes thin; move logic to services for reusability and testability.
- For SSE streams, ensure proper cleanup on abort/cancel to free resources.
- Apply rate limiting on sensitive endpoints (e.g., auth, create) to protect against abuse.
- Batch or minimize Prisma queries where possible; use transactions for multi-step writes.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
- Validation failures:
  - Ensure Zod schemas match expected input shapes.
  - Inspect details array returned by handleApiError for field-level issues.
- Authentication issues:
  - Confirm session cookie name and JWT secret configuration.
  - Verify Edge Proxy matches and redirects correctly.
- Rate limiting:
  - Check namespace and windowMs settings; handle 429 responses and Retry-After header.
- SSE connectivity:
  - Verify server returns text/event-stream headers.
  - Ensure unsubscribe and heartbeat cleanup occur on client disconnect.
- Database errors:
  - Wrap mutations in transactions; inspect Prisma errors and map to appropriate AppError subclasses.

**Section sources**
- [lib/http/response.ts:18-67](file://lib/http/response.ts#L18-L67)
- [lib/http/request.ts:7-24](file://lib/http/request.ts#L7-L24)
- [app/api/chat/[id]/stream/route.ts:9-72](file://app/api/chat/[id]/stream/route.ts#L9-L72)

## Conclusion
Unimarket’s request pipeline emphasizes consistency and safety:
- The Edge Proxy secures UI routes via JWT verification.
- Thin API routes orchestrate rate limiting, authentication, parsing, validation, and service calls.
- A unified error hierarchy and response helpers standardize client-facing behavior.
- Real-time chat leverages an in-process event bus and SSE streaming for live updates.
Adhering to these patterns ensures predictable behavior, clear error reporting, and scalable architecture.