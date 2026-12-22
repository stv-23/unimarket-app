# Backend Architecture

<cite>
**Referenced Files in This Document**
- [prisma.ts](file://lib/prisma.ts)
- [route.ts (auth/login)](file://app/api/auth/login/route.ts)
- [route.ts (products)](file://app/api/products/route.ts)
- [session.ts](file://lib/auth/session.ts)
- [response.ts](file://lib/http/response.ts)
- [errors.ts](file://lib/http/errors.ts)
- [auth.service.ts](file://lib/services/auth.service.ts)
- [product.service.ts](file://lib/services/product.service.ts)
- [auth.schema.ts](file://lib/validation/auth.schema.ts)
- [product.schema.ts](file://lib/validation/product.schema.ts)
- [jwt.ts](file://lib/auth/jwt.ts)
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
This document explains the Unimarket backend architecture with a focus on the layered service layer design and API route handlers. It details RESTful conventions using thin controllers that handle request parsing, validation, authorization, and response formatting. The service layer encapsulates business logic, while typed errors and standardized HTTP responses ensure consistent error handling. Authentication uses JWT tokens with session cookies, and database access is implemented via Prisma ORM with connection management. Security considerations include input sanitization, SQL injection prevention through parameterized queries, and CORS configuration guidance.

## Project Structure
The backend follows a Next.js App Router structure:
- API routes live under app/api and act as thin controllers.
- Business logic resides in lib/services.
- Validation schemas are defined in lib/validation.
- Authentication utilities and session management are in lib/auth.
- Database access uses Prisma via lib/prisma.

```mermaid
graph TB
subgraph "API Routes"
A["app/api/auth/login/route.ts"]
B["app/api/products/route.ts"]
end
subgraph "Auth Layer"
C["lib/auth/session.ts"]
D["lib/auth/jwt.ts"]
end
subgraph "HTTP Utilities"
E["lib/http/response.ts"]
F["lib/http/errors.ts"]
end
subgraph "Service Layer"
G["lib/services/auth.service.ts"]
H["lib/services/product.service.ts"]
end
subgraph "Validation"
I["lib/validation/auth.schema.ts"]
J["lib/validation/product.schema.ts"]
end
subgraph "Database"
K["lib/prisma.ts"]
end
A --> I
A --> G
A --> C
A --> E
B --> J
B --> H
B --> C
B --> E
G --> K
H --> K
C --> D
E --> F
```

**Diagram sources**
- [route.ts (auth/login):1-26](file://app/api/auth/login/route.ts#L1-L26)
- [route.ts (products):1-71](file://app/api/products/route.ts#L1-L71)
- [session.ts:1-59](file://lib/auth/session.ts#L1-L59)
- [jwt.ts:1-46](file://lib/auth/jwt.ts#L1-L46)
- [response.ts:1-68](file://lib/http/response.ts#L1-L68)
- [errors.ts:1-56](file://lib/http/errors.ts#L1-L56)
- [auth.service.ts:1-187](file://lib/services/auth.service.ts#L1-L187)
- [product.service.ts:1-180](file://lib/services/product.service.ts#L1-L180)
- [auth.schema.ts:1-65](file://lib/validation/auth.schema.ts#L1-L65)
- [product.schema.ts:1-59](file://lib/validation/product.schema.ts#L1-L59)
- [prisma.ts:1-18](file://lib/prisma.ts#L1-L18)

**Section sources**
- [route.ts (auth/login):1-26](file://app/api/auth/login/route.ts#L1-L26)
- [route.ts (products):1-71](file://app/api/products/route.ts#L1-L71)
- [session.ts:1-59](file://lib/auth/session.ts#L1-L59)
- [response.ts:1-68](file://lib/http/response.ts#L1-L68)
- [errors.ts:1-56](file://lib/http/errors.ts#L1-L56)
- [auth.service.ts:1-187](file://lib/services/auth.service.ts#L1-L187)
- [product.service.ts:1-180](file://lib/services/product.service.ts#L1-L180)
- [auth.schema.ts:1-65](file://lib/validation/auth.schema.ts#L1-L65)
- [product.schema.ts:1-59](file://lib/validation/product.schema.ts#L1-L59)
- [jwt.ts:1-46](file://lib/auth/jwt.ts#L1-L46)
- [prisma.ts:1-18](file://lib/prisma.ts#L1-L18)

## Core Components
- Thin API Controllers: Each route handler parses requests, validates inputs, enforces rate limits, checks authentication, calls services, and returns standardized JSON responses.
- Service Layer: Business logic is encapsulated in modules like auth.service.ts and product.service.ts, which interact with Prisma and external services.
- Validation Schemas: Zod schemas define strict input contracts for both JSON bodies and form data.
- Error Handling: Typed errors map to HTTP status codes; a centralized handler formats responses consistently.
- Authentication: Session-based JWT stored in HttpOnly cookies; middleware reads and verifies tokens.
- Database Access: Prisma client singleton manages connections and logging.

**Section sources**
- [route.ts (auth/login):1-26](file://app/api/auth/login/route.ts#L1-L26)
- [route.ts (products):1-71](file://app/api/products/route.ts#L1-L71)
- [auth.service.ts:1-187](file://lib/services/auth.service.ts#L1-L187)
- [product.service.ts:1-180](file://lib/services/product.service.ts#L1-L180)
- [auth.schema.ts:1-65](file://lib/validation/auth.schema.ts#L1-L65)
- [product.schema.ts:1-59](file://lib/validation/product.schema.ts#L1-L59)
- [response.ts:1-68](file://lib/http/response.ts#L1-L68)
- [errors.ts:1-56](file://lib/http/errors.ts#L1-L56)
- [session.ts:1-59](file://lib/auth/session.ts#L1-L59)
- [jwt.ts:1-46](file://lib/auth/jwt.ts#L1-L46)
- [prisma.ts:1-18](file://lib/prisma.ts#L1-L18)

## Architecture Overview
The system follows a layered architecture:
- API Routes: Thin controllers orchestrate request lifecycle.
- Auth Middleware: Validates sessions and enforces authorization.
- Services: Encapsulate domain logic and coordinate data operations.
- Validation: Enforce schema constraints before reaching services.
- Errors: Centralized typed errors and response formatter.
- Database: Prisma ORM with a global singleton for efficient connection reuse.

```mermaid
sequenceDiagram
participant Client as "Client"
participant Route as "API Route Handler"
participant Validate as "Zod Schema"
participant Auth as "Session/JWT"
participant Service as "Service Module"
participant DB as "Prisma Client"
participant Resp as "Response Formatter"
Client->>Route : HTTP Request
Route->>Validate : Parse and validate input
alt Validated
Route->>Auth : requireAuth() or getSession()
Auth-->>Route : SessionIdentity or null
Route->>Service : Invoke business method
Service->>DB : Query/Update via Prisma
DB-->>Service : Data
Service-->>Route : Domain result
Route->>Resp : ok()/created()/handleApiError()
Resp-->>Client : Standardized JSON Response
else Invalid
Route->>Resp : handleApiError(validation error)
Resp-->>Client : 400 Validation Error
end
```

**Diagram sources**
- [route.ts (auth/login):1-26](file://app/api/auth/login/route.ts#L1-L26)
- [route.ts (products):1-71](file://app/api/products/route.ts#L1-L71)
- [session.ts:1-59](file://lib/auth/session.ts#L1-L59)
- [jwt.ts:1-46](file://lib/auth/jwt.ts#L1-L46)
- [auth.service.ts:1-187](file://lib/services/auth.service.ts#L1-L187)
- [product.service.ts:1-180](file://lib/services/product.service.ts#L1-L180)
- [auth.schema.ts:1-65](file://lib/validation/auth.schema.ts#L1-L65)
- [product.schema.ts:1-59](file://lib/validation/product.schema.ts#L1-L59)
- [response.ts:1-68](file://lib/http/response.ts#L1-L68)
- [errors.ts:1-56](file://lib/http/errors.ts#L1-L56)
- [prisma.ts:1-18](file://lib/prisma.ts#L1-L18)

## Detailed Component Analysis

### Authentication Flow (Login)
- Controller responsibilities:
  - Enforce rate limiting.
  - Parse JSON body with Zod schema.
  - Call authenticateUser service.
  - Build session cookie and return success response.
- Service responsibilities:
  - Normalize email, verify credentials, sign JWT token.
  - Return safe user object without sensitive fields.
- Session/JWT:
  - Sign HS256 token with expiration.
  - Verify token and extract identity.
  - Set HttpOnly, secure, sameSite cookie.

```mermaid
sequenceDiagram
participant Client as "Client"
participant LoginRoute as "POST /api/auth/login"
participant RateLimit as "Rate Limiter"
participant Schema as "loginSchema"
participant AuthService as "authenticateUser"
participant JWT as "signSessionToken"
participant Cookie as "buildSessionCookie"
participant Resp as "ok()"
Client->>LoginRoute : {email, password}
LoginRoute->>RateLimit : enforceRateLimitAsync()
LoginRoute->>Schema : parseJsonBody(req, loginSchema)
Schema-->>LoginRoute : validated input
LoginRoute->>AuthService : authenticateUser(email, password)
AuthService-->>LoginRoute : {user, token}
LoginRoute->>JWT : signSessionToken(identity)
JWT-->>LoginRoute : token
LoginRoute->>Cookie : buildSessionCookie(token)
Cookie-->>LoginRoute : Set-Cookie header
LoginRoute->>Resp : ok({success : true,user}, 200, headers)
Resp-->>Client : 200 OK + Set-Cookie
```

**Diagram sources**
- [route.ts (auth/login):1-26](file://app/api/auth/login/route.ts#L1-L26)
- [auth.schema.ts:1-65](file://lib/validation/auth.schema.ts#L1-L65)
- [auth.service.ts:1-187](file://lib/services/auth.service.ts#L1-L187)
- [jwt.ts:1-46](file://lib/auth/jwt.ts#L1-L46)
- [session.ts:1-59](file://lib/auth/session.ts#L1-L59)
- [response.ts:1-68](file://lib/http/response.ts#L1-L68)

**Section sources**
- [route.ts (auth/login):1-26](file://app/api/auth/login/route.ts#L1-L26)
- [auth.schema.ts:1-65](file://lib/validation/auth.schema.ts#L1-L65)
- [auth.service.ts:1-187](file://lib/services/auth.service.ts#L1-L187)
- [jwt.ts:1-46](file://lib/auth/jwt.ts#L1-L46)
- [session.ts:1-59](file://lib/auth/session.ts#L1-L59)
- [response.ts:1-68](file://lib/http/response.ts#L1-L68)

### Products API (List and Create)
- GET /api/products:
  - Parse query parameters into a validated object using productQuerySchema.
  - Delegate listing to listProducts service.
  - Return paginated results with metadata.
- POST /api/products:
  - Enforce rate limit.
  - Require authenticated session.
  - Parse form data and validate with createProductSchema.
  - Upload image via media service.
  - Create product via service and return created response.

```mermaid
flowchart TD
Start(["GET /api/products"]) --> Parse["Parse searchParams"]
Parse --> Validate["Validate with productQuerySchema"]
Validate --> |Valid| List["listProducts(params)"]
Validate --> |Invalid| Err["handleApiError(ValidationError)"]
List --> Ok["ok(result)"]
Ok --> End(["Return 200"])
Err --> End
StartCreate(["POST /api/products"]) --> RL["enforceRateLimit()"]
RL --> Auth["requireAuth()"]
Auth --> Form["req.formData()"]
Form --> ValidateCreate["validate with createProductSchema"]
ValidateCreate --> |Valid| Upload["uploadProductImage(file)"]
Upload --> Create["createProduct({...})"]
Create --> Created["created(product)"]
Created --> EndCreate(["Return 201"])
ValidateCreate --> |Invalid| ErrCreate["handleApiError(ValidationError)"]
ErrCreate --> EndCreate
```

**Diagram sources**
- [route.ts (products):1-71](file://app/api/products/route.ts#L1-L71)
- [product.schema.ts:1-59](file://lib/validation/product.schema.ts#L1-L59)
- [product.service.ts:1-180](file://lib/services/product.service.ts#L1-L180)
- [response.ts:1-68](file://lib/http/response.ts#L1-L68)
- [errors.ts:1-56](file://lib/http/errors.ts#L1-L56)

**Section sources**
- [route.ts (products):1-71](file://app/api/products/route.ts#L1-L71)
- [product.schema.ts:1-59](file://lib/validation/product.schema.ts#L1-L59)
- [product.service.ts:1-180](file://lib/services/product.service.ts#L1-L180)
- [response.ts:1-68](file://lib/http/response.ts#L1-L68)
- [errors.ts:1-56](file://lib/http/errors.ts#L1-L56)

### Service Layer Abstraction Pattern
- Auth Service:
  - registerUser: normalizes input, hashes password, creates user, signs token.
  - authenticateUser: verifies credentials, signs token, returns safe user.
  - Password reset flow: generates secure token, stores hash, sends email, resets securely.
  - Delete account: cascades deletions within a transaction and cleans up media assets.
- Product Service:
  - listProducts: builds dynamic where clauses, supports filtering, sorting, pagination.
  - getProductById: includes relations and throws NotFoundError if missing.
  - createProduct: validates category existence, connects relations.
  - updateProduct: enforces ownership, validates optional fields, updates selectively.
  - deleteProduct: enforces ownership, deletes related items, removes media asset.

```mermaid
classDiagram
class AuthService {
+registerUser(input) Promise~{user,token}~
+authenticateUser(email,password) Promise~{user,token}~
+requestPasswordReset(email,requestOrigin) Promise~void~
+resetPasswordWithToken(rawToken,newPassword) Promise~void~
+deleteUserAccount(userId,password) Promise~void~
}
class ProductService {
+listProducts(params) Promise~{products,metadata}~
+getProductById(productId) Promise~Product~
+createProduct(input) Promise~Product~
+updateProduct(productId,actorUserId,input) Promise~Product~
+deleteProduct(productId,actorUserId) Promise~void~
}
class PrismaClient {
+user
+product
+category
+order
+message
+conversation
+pushSubscription
+passwordResetToken
}
AuthService --> PrismaClient : "uses"
ProductService --> PrismaClient : "uses"
```

**Diagram sources**
- [auth.service.ts:1-187](file://lib/services/auth.service.ts#L1-L187)
- [product.service.ts:1-180](file://lib/services/product.service.ts#L1-L180)
- [prisma.ts:1-18](file://lib/prisma.ts#L1-L18)

**Section sources**
- [auth.service.ts:1-187](file://lib/services/auth.service.ts#L1-L187)
- [product.service.ts:1-180](file://lib/services/product.service.ts#L1-L180)
- [prisma.ts:1-18](file://lib/prisma.ts#L1-L18)

### Error Handling Strategy
- Typed Errors:
  - AppError base class with statusCode, code, and optional details.
  - Specialized errors: ValidationError, UnauthorizedError, ForbiddenError, NotFoundError, ConflictError, RateLimitError.
- Centralized Response Formatting:
  - ok() and created() helpers for success responses.
  - handleApiError() maps typed errors to standardized JSON payloads.
  - ZodError mapping provides structured validation issues.

```mermaid
flowchart TD
Throw(["Throw typed error"]) --> Map["handleApiError(error)"]
Map --> CheckRL{"RateLimitError?"}
CheckRL --> |Yes| RLResp["429 with Retry-After"]
CheckRL --> |No| CheckApp{"AppError?"}
CheckApp --> |Yes| AppResp["4xx with code/message/details"]
CheckApp --> |No| CheckZod{"ZodError?"}
CheckZod --> |Yes| ZodResp["400 with details array"]
CheckZod --> |No| Internal["500 INTERNAL_ERROR"]
```

**Diagram sources**
- [errors.ts:1-56](file://lib/http/errors.ts#L1-L56)
- [response.ts:1-68](file://lib/http/response.ts#L1-L68)

**Section sources**
- [errors.ts:1-56](file://lib/http/errors.ts#L1-L56)
- [response.ts:1-68](file://lib/http/response.ts#L1-L68)

### Authentication Middleware Implementation
- Session Management:
  - getSession(): reads HttpOnly cookie, verifies token, returns identity or null.
  - requireAuth(): throws UnauthorizedError when no valid session.
  - buildSessionCookie(): sets secure, httpOnly, sameSite cookie with expiry.
  - buildClearedSessionCookie(): clears session cookie for logout.
- JWT Token:
  - signSessionToken(): signs HS256 token with short-lived expiry.
  - verifySessionToken(): validates algorithm, payload shape, and numeric userId.

```mermaid
sequenceDiagram
participant Client as "Client"
participant Session as "getSession()"
participant Cookies as "Next Headers"
participant JWT as "verifySessionToken()"
participant Env as "env.jwtSecret"
Client->>Session : Read cookie
Session->>Cookies : get("unimarket_token")
alt Token present
Session->>JWT : verifySessionToken(token)
JWT->>Env : use secret
JWT-->>Session : SessionIdentity
Session-->>Client : Identity
else No token or invalid
Session-->>Client : null
end
```

**Diagram sources**
- [session.ts:1-59](file://lib/auth/session.ts#L1-L59)
- [jwt.ts:1-46](file://lib/auth/jwt.ts#L1-L46)

**Section sources**
- [session.ts:1-59](file://lib/auth/session.ts#L1-L59)
- [jwt.ts:1-46](file://lib/auth/jwt.ts#L1-L46)

### Database Access Patterns with Prisma
- Connection Management:
  - Global singleton prevents connection pool exhaustion in development.
  - Logging restricted to non-production environments to avoid leaking sensitive payloads.
- Query Patterns:
  - Use select/include to minimize data transfer.
  - Parameterized queries prevent SQL injection.
  - Transactions ensure atomicity for multi-step operations.

```mermaid
flowchart TD
Init(["Initialize PrismaClient"]) --> Singleton["Global singleton in dev"]
Singleton --> LogCfg["Log warn/error only"]
LogCfg --> Use["Use prisma in services"]
Use --> Queries["findUnique/findMany/update/create"]
Queries --> Relations["include/select for relations"]
Queries --> Txn["$transaction for atomicity"]
```

**Diagram sources**
- [prisma.ts:1-18](file://lib/prisma.ts#L1-L18)
- [auth.service.ts:1-187](file://lib/services/auth.service.ts#L1-L187)
- [product.service.ts:1-180](file://lib/services/product.service.ts#L1-L180)

**Section sources**
- [prisma.ts:1-18](file://lib/prisma.ts#L1-L18)
- [auth.service.ts:1-187](file://lib/services/auth.service.ts#L1-L187)
- [product.service.ts:1-180](file://lib/services/product.service.ts#L1-L180)

### Practical Examples of API Route Structure
- Request Parsing and Validation:
  - JSON body parsed with parseJsonBody and validated against loginSchema.
  - Form data parsed and validated against createProductSchema.
  - Query parameters coerced and validated with productQuerySchema.
- Service Method Invocation:
  - authenticateUser called from login route.
  - listProducts and createProduct invoked from products route.
- Response Formatting:
  - ok() for successful GETs.
  - created() for successful POSTs.
  - handleApiError() for consistent error responses.

**Section sources**
- [route.ts (auth/login):1-26](file://app/api/auth/login/route.ts#L1-L26)
- [route.ts (products):1-71](file://app/api/products/route.ts#L1-L71)
- [auth.schema.ts:1-65](file://lib/validation/auth.schema.ts#L1-L65)
- [product.schema.ts:1-59](file://lib/validation/product.schema.ts#L1-L59)
- [auth.service.ts:1-187](file://lib/services/auth.service.ts#L1-L187)
- [product.service.ts:1-180](file://lib/services/product.service.ts#L1-L180)
- [response.ts:1-68](file://lib/http/response.ts#L1-L68)

### Security Considerations
- Input Sanitization:
  - Trim and normalize strings (e.g., email).
  - Strict type coercion and range checks via Zod.
- SQL Injection Prevention:
  - All queries use Prisma parameterized methods; no raw SQL concatenation.
- CORS Configuration:
  - Configure Next.js server-side CORS settings to restrict origins and methods.
  - Ensure cookies are set with appropriate SameSite and Secure flags in production.
- Session Security:
  - HttpOnly, Secure, SameSite=Lax cookies.
  - Short-lived HS256 JWT tokens with explicit algorithm allowlist.

[No sources needed since this section provides general guidance]

## Dependency Analysis
The following diagram shows key dependencies between components:

```mermaid
graph LR
LoginRoute["app/api/auth/login/route.ts"] --> LoginSchema["lib/validation/auth.schema.ts"]
LoginRoute --> AuthService["lib/services/auth.service.ts"]
LoginRoute --> Session["lib/auth/session.ts"]
LoginRoute --> Response["lib/http/response.ts"]
ProductsRoute["app/api/products/route.ts"] --> ProductSchema["lib/validation/product.schema.ts"]
ProductsRoute --> ProductService["lib/services/product.service.ts"]
ProductsRoute --> Session
ProductsRoute --> Response
AuthService --> Prisma["lib/prisma.ts"]
ProductService --> Prisma
Session --> JWT["lib/auth/jwt.ts"]
Response --> Errors["lib/http/errors.ts"]
```

**Diagram sources**
- [route.ts (auth/login):1-26](file://app/api/auth/login/route.ts#L1-L26)
- [route.ts (products):1-71](file://app/api/products/route.ts#L1-L71)
- [auth.schema.ts:1-65](file://lib/validation/auth.schema.ts#L1-L65)
- [product.schema.ts:1-59](file://lib/validation/product.schema.ts#L1-L59)
- [auth.service.ts:1-187](file://lib/services/auth.service.ts#L1-L187)
- [product.service.ts:1-180](file://lib/services/product.service.ts#L1-L180)
- [session.ts:1-59](file://lib/auth/session.ts#L1-L59)
- [jwt.ts:1-46](file://lib/auth/jwt.ts#L1-L46)
- [response.ts:1-68](file://lib/http/response.ts#L1-L68)
- [errors.ts:1-56](file://lib/http/errors.ts#L1-L56)
- [prisma.ts:1-18](file://lib/prisma.ts#L1-L18)

**Section sources**
- [route.ts (auth/login):1-26](file://app/api/auth/login/route.ts#L1-L26)
- [route.ts (products):1-71](file://app/api/products/route.ts#L1-L71)
- [auth.schema.ts:1-65](file://lib/validation/auth.schema.ts#L1-L65)
- [product.schema.ts:1-59](file://lib/validation/product.schema.ts#L1-L59)
- [auth.service.ts:1-187](file://lib/services/auth.service.ts#L1-L187)
- [product.service.ts:1-180](file://lib/services/product.service.ts#L1-L180)
- [session.ts:1-59](file://lib/auth/session.ts#L1-L59)
- [jwt.ts:1-46](file://lib/auth/jwt.ts#L1-L46)
- [response.ts:1-68](file://lib/http/response.ts#L1-L68)
- [errors.ts:1-56](file://lib/http/errors.ts#L1-L56)
- [prisma.ts:1-18](file://lib/prisma.ts#L1-L18)

## Performance Considerations
- Prisma Singleton: Reuse a single Prisma instance to avoid connection pool exhaustion in development.
- Selective Includes: Use select/include to reduce payload size and improve query performance.
- Pagination and Sorting: Implement skip/take and orderBy to optimize large datasets.
- Rate Limiting: Protect endpoints from abuse and reduce load spikes.
- Logging Control: Restrict query logs in production to avoid overhead and information leakage.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
- Validation Errors:
  - Check Zod schema definitions and ensure input matches expected types.
  - Inspect handleApiError output for structured details.
- Authentication Issues:
  - Verify cookie presence and token validity.
  - Confirm HS256 algorithm and secret configuration.
- Not Found or Forbidden:
  - Ensure resource IDs exist and actor has permission.
- Rate Limiting:
  - Review retry-after headers and adjust thresholds if necessary.

**Section sources**
- [response.ts:1-68](file://lib/http/response.ts#L1-L68)
- [errors.ts:1-56](file://lib/http/errors.ts#L1-L56)
- [session.ts:1-59](file://lib/auth/session.ts#L1-L59)
- [jwt.ts:1-46](file://lib/auth/jwt.ts#L1-L46)

## Conclusion
Unimarket’s backend employs a clean separation of concerns: thin API controllers handle request lifecycle, service modules encapsulate business logic, and Prisma provides robust database access. Consistent error handling and standardized responses simplify client integration. Authentication relies on secure JWT sessions with HttpOnly cookies. Input validation via Zod and parameterized queries enhance security. With careful attention to CORS, rate limiting, and logging, the system remains scalable and maintainable.