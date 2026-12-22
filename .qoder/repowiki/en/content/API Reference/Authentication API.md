# Authentication API

<cite>
**Referenced Files in This Document**
- [route.ts](file://app/api/auth/login/route.ts)
- [route.ts](file://app/api/auth/logout/route.ts)
- [route.ts](file://app/api/auth/me/route.ts)
- [route.ts](file://app/api/auth/save-user/route.ts)
- [route.ts](file://app/api/auth/forgot-password/route.ts)
- [route.ts](file://app/api/auth/reset-password/route.ts)
- [route.ts](file://app/api/auth/send-code/route.ts)
- [route.ts](file://app/api/auth/verify-code/route.ts)
- [route.ts](file://app/api/auth/delete-account/route.ts)
- [auth.schema.ts](file://lib/validation/auth.schema.ts)
- [session.ts](file://lib/auth/session.ts)
- [verification.ts](file://lib/auth/verification.ts)
- [auth.service.ts](file://lib/services/auth.service.ts)
- [response.ts](file://lib/http/response.ts)
- [request.ts](file://lib/http/request.ts)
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
This document provides detailed API documentation for the authentication endpoints of the application. It covers HTTP methods, URL patterns, request and response schemas, JWT-based session handling via HttpOnly cookies, email verification with OTP codes, password reset flows, account deletion, and session management. It also includes validation rules, error codes (401, 403, 422), security considerations, and client-side integration patterns.

## Project Structure
Authentication is implemented as Next.js App Router API routes under app/api/auth. Each route handles a specific operation: login, logout, profile retrieval, registration, email OTP send/verify, forgot password, reset password, and account deletion. Shared logic resides in lib/auth, lib/validation, and lib/services.

```mermaid
graph TB
subgraph "API Routes"
A["POST /api/auth/save-user"]
B["POST /api/auth/login"]
C["GET /api/auth/me"]
D["POST /api/auth/logout"]
E["POST /api/auth/forgot-password"]
F["POST /api/auth/reset-password"]
G["POST /api/auth/send-code"]
H["POST /api/auth/verify-code"]
I["POST /api/auth/delete-account"]
end
subgraph "Shared Libraries"
S1["lib/validation/auth.schema.ts"]
S2["lib/auth/session.ts"]
S3["lib/auth/verification.ts"]
S4["lib/services/auth.service.ts"]
S5["lib/http/request.ts"]
S6["lib/http/response.ts"]
end
A --> S1
A --> S2
A --> S3
A --> S4
A --> S5
A --> S6
B --> S1
B --> S2
B --> S4
B --> S5
B --> S6
C --> S2
C --> S4
C --> S6
D --> S2
D --> S6
E --> S1
E --> S4
E --> S5
E --> S6
F --> S1
F --> S4
F --> S5
F --> S6
G --> S1
G --> S3
G --> S5
G --> S6
H --> S1
H --> S3
H --> S5
H --> S6
I --> S1
I --> S2
I --> S4
I --> S5
I --> S6
```

**Diagram sources**
- [route.ts](file://app/api/auth/save-user/route.ts)
- [route.ts](file://app/api/auth/login/route.ts)
- [route.ts](file://app/api/auth/me/route.ts)
- [route.ts](file://app/api/auth/logout/route.ts)
- [route.ts](file://app/api/auth/forgot-password/route.ts)
- [route.ts](file://app/api/auth/reset-password/route.ts)
- [route.ts](file://app/api/auth/send-code/route.ts)
- [route.ts](file://app/api/auth/verify-code/route.ts)
- [route.ts](file://app/api/auth/delete-account/route.ts)
- [auth.schema.ts](file://lib/validation/auth.schema.ts)
- [session.ts](file://lib/auth/session.ts)
- [verification.ts](file://lib/auth/verification.ts)
- [auth.service.ts](file://lib/services/auth.service.ts)
- [request.ts](file://lib/http/request.ts)
- [response.ts](file://lib/http/response.ts)

**Section sources**
- [route.ts](file://app/api/auth/save-user/route.ts)
- [route.ts](file://app/api/auth/login/route.ts)
- [route.ts](file://app/api/auth/me/route.ts)
- [route.ts](file://app/api/auth/logout/route.ts)
- [route.ts](file://app/api/auth/forgot-password/route.ts)
- [route.ts](file://app/api/auth/reset-password/route.ts)
- [route.ts](file://app/api/auth/send-code/route.ts)
- [route.ts](file://app/api/auth/verify-code/route.ts)
- [route.ts](file://app/api/auth/delete-account/route.ts)
- [auth.schema.ts](file://lib/validation/auth.schema.ts)
- [session.ts](file://lib/auth/session.ts)
- [verification.ts](file://lib/auth/verification.ts)
- [auth.service.ts](file://lib/services/auth.service.ts)
- [request.ts](file://lib/http/request.ts)
- [response.ts](file://lib/http/response.ts)

## Core Components
- Request parsing and validation: JSON body parsing and Zod schema validation are centralized to ensure consistent input validation across all endpoints.
- Session management: JWT tokens are issued on successful login/registration and stored in an HttpOnly cookie. The server verifies the cookie on protected routes.
- Email verification: OTP codes are generated, emailed, and verified using signed challenge cookies; a separate verified proof cookie is set after success.
- Password reset: A tokenized flow that stores a hashed token and sends a reset link; subsequent requests validate the token and update the password.
- Account deletion: Requires re-authentication and password confirmation; deletes related data in a transaction and clears the session cookie.

**Section sources**
- [request.ts](file://lib/http/request.ts)
- [auth.schema.ts](file://lib/validation/auth.schema.ts)
- [session.ts](file://lib/auth/session.ts)
- [verification.ts](file://lib/auth/verification.ts)
- [auth.service.ts](file://lib/services/auth.service.ts)

## Architecture Overview
The authentication system uses a layered approach:
- API routes handle HTTP concerns, rate limiting, and orchestration.
- Validation layer enforces strict input schemas.
- Service layer performs business logic, database operations, and token generation.
- Auth utilities manage JWT signing/verification and secure cookie creation.
- Response helpers standardize success and error payloads.

```mermaid
sequenceDiagram
participant Client as "Client"
participant Route as "API Route"
participant Validator as "Zod Schema"
participant Service as "Auth Service"
participant Session as "Session/JWT"
participant Resp as "Response Helper"
Client->>Route : POST /api/auth/login {email,password}
Route->>Validator : parseJsonBody(loginSchema)
Validator-->>Route : validated payload
Route->>Service : authenticateUser(email,password)
Service-->>Route : {user,token}
Route->>Session : buildSessionCookie(token)
Session-->>Route : Set-Cookie header
Route->>Resp : ok({success,user},200,{Set-Cookie})
Resp-->>Client : 200 OK + JSON + Cookie
```

**Diagram sources**
- [route.ts](file://app/api/auth/login/route.ts)
- [auth.schema.ts](file://lib/validation/auth.schema.ts)
- [auth.service.ts](file://lib/services/auth.service.ts)
- [session.ts](file://lib/auth/session.ts)
- [response.ts](file://lib/http/response.ts)

## Detailed Component Analysis

### Register User (Email Verification Optional)
- Method: POST
- URL: /api/auth/save-user
- Rate limit: 5 requests per 15 minutes
- Request body:
  - name: string, min 2, max 80
  - email: string, lowercase, valid email, max 160
  - password: strong password (min 8, max 128, at least one letter and one digit)
  - university: optional string, max 120
  - termsAccepted: literal true
  - cookiePolicyAccepted: literal true
- Behavior:
  - Validates input via schema.
  - If email verification is required by environment, checks for a valid email verified cookie tied to the provided email.
  - Creates user, sets terms/cookie acceptance timestamps, and issues a session token.
  - Returns created user and sets an HttpOnly session cookie.
  - Clears the email verified cookie if it was used.
- Success response: 201 Created
  - { success: true, user }
- Errors:
  - 400 Validation errors (details included)
  - 409 Conflict if email already exists
  - 401 Unauthorized if email verification cookie is invalid or missing when required
  - 429 Too Many Requests (rate limited)
  - 500 Internal Server Error

```mermaid
flowchart TD
Start(["POST /api/auth/save-user"]) --> Parse["Parse & Validate Body"]
Parse --> CheckEnv{"Email verification required?"}
CheckEnv --> |Yes| VerifyCookie["Verify EMAIL_VERIFIED_COOKIE matches email"]
VerifyCookie --> |Invalid| Err401["Throw UnauthorizedError"]
VerifyCookie --> |Valid| Register["Create User + Issue Token"]
CheckEnv --> |No| Register
Register --> SetCookie["Set Session Cookie"]
SetCookie --> ClearVerified["Clear EMAIL_VERIFIED_COOKIE if used"]
ClearVerified --> Return201["Return 201 {success,user}"]
Err401 --> ReturnErr["Return 401"]
```

**Diagram sources**
- [route.ts](file://app/api/auth/save-user/route.ts)
- [auth.schema.ts](file://lib/validation/auth.schema.ts)
- [verification.ts](file://lib/auth/verification.ts)
- [session.ts](file://lib/auth/session.ts)
- [auth.service.ts](file://lib/services/auth.service.ts)

**Section sources**
- [route.ts](file://app/api/auth/save-user/route.ts)
- [auth.schema.ts](file://lib/validation/auth.schema.ts)
- [verification.ts](file://lib/auth/verification.ts)
- [session.ts](file://lib/auth/session.ts)
- [auth.service.ts](file://lib/services/auth.service.ts)

### Login
- Method: POST
- URL: /api/auth/login
- Rate limit: 10 requests per 15 minutes
- Request body:
  - email: string, lowercase, valid email
  - password: string, min 1, max 128
- Behavior:
  - Validates input.
  - Authenticates user and issues a session token.
  - Sets an HttpOnly session cookie.
- Success response: 200 OK
  - { success: true, user }
- Errors:
  - 401 Unauthorized for invalid credentials
  - 400 Validation errors
  - 429 Too Many Requests
  - 500 Internal Server Error

```mermaid
sequenceDiagram
participant Client as "Client"
participant Route as "POST /api/auth/login"
participant Validator as "loginSchema"
participant Service as "authenticateUser"
participant Session as "buildSessionCookie"
participant Resp as "ok"
Client->>Route : {email,password}
Route->>Validator : parseJsonBody
Validator-->>Route : validated
Route->>Service : authenticateUser(email,password)
Service-->>Route : {user,token}
Route->>Session : buildSessionCookie(token)
Session-->>Route : Set-Cookie
Route->>Resp : ok({success,user},200,{Set-Cookie})
Resp-->>Client : 200 OK + JSON + Cookie
```

**Diagram sources**
- [route.ts](file://app/api/auth/login/route.ts)
- [auth.schema.ts](file://lib/validation/auth.schema.ts)
- [auth.service.ts](file://lib/services/auth.service.ts)
- [session.ts](file://lib/auth/session.ts)
- [response.ts](file://lib/http/response.ts)

**Section sources**
- [route.ts](file://app/api/auth/login/route.ts)
- [auth.schema.ts](file://lib/validation/auth.schema.ts)
- [auth.service.ts](file://lib/services/auth.service.ts)
- [session.ts](file://lib/auth/session.ts)
- [response.ts](file://lib/http/response.ts)

### Get Current User
- Method: GET
- URL: /api/auth/me
- Authentication: Required (HttpOnly session cookie)
- Behavior:
  - Verifies session cookie and extracts user identity.
  - Retrieves public user fields.
- Success response: 200 OK
  - { user }
- Errors:
  - 401 Unauthorized if no valid session
  - 500 Internal Server Error

**Section sources**
- [route.ts](file://app/api/auth/me/route.ts)
- [session.ts](file://lib/auth/session.ts)
- [auth.service.ts](file://lib/services/auth.service.ts)
- [response.ts](file://lib/http/response.ts)

### Logout
- Method: POST
- URL: /api/auth/logout
- Behavior:
  - Clears the session cookie.
- Success response: 200 OK
  - { success: true }
- Notes:
  - No authentication required; intended to clear client-side session state.

**Section sources**
- [route.ts](file://app/api/auth/logout/route.ts)
- [session.ts](file://lib/auth/session.ts)
- [response.ts](file://lib/http/response.ts)

### Forgot Password
- Method: POST
- URL: /api/auth/forgot-password
- Rate limit: 5 requests per 15 minutes
- Request body:
  - email: string, lowercase, valid email
- Behavior:
  - Silently succeeds even if the email does not exist to prevent enumeration.
  - Generates a reset token, hashes it, stores it with expiry, and emails a reset link.
- Success response: 200 OK
  - { message: "If the email exists, you will receive a link to reset your password." }
- Errors:
  - 400 Validation errors
  - 429 Too Many Requests
  - 500 Internal Server Error

**Section sources**
- [route.ts](file://app/api/auth/forgot-password/route.ts)
- [auth.schema.ts](file://lib/validation/auth.schema.ts)
- [auth.service.ts](file://lib/services/auth.service.ts)
- [response.ts](file://lib/http/response.ts)

### Reset Password
- Method: POST
- URL: /api/auth/reset-password
- Rate limit: 5 requests per 15 minutes
- Request body:
  - token: string, min 16, max 256
  - password: strong password (same rules as register)
- Behavior:
  - Validates token hash and expiry.
  - Updates password and removes reset token records.
- Success response: 200 OK
  - { message: "Password updated successfully." }
- Errors:
  - 400 Validation errors
  - 429 Too Many Requests
  - 500 Internal Server Error

**Section sources**
- [route.ts](file://app/api/auth/reset-password/route.ts)
- [auth.schema.ts](file://lib/validation/auth.schema.ts)
- [auth.service.ts](file://lib/services/auth.service.ts)
- [response.ts](file://lib/http/response.ts)

### Send OTP Code (Email Verification)
- Method: POST
- URL: /api/auth/send-code
- Rate limit: 5 requests per 15 minutes
- Request body:
  - email: string, lowercase, valid email
- Behavior:
  - Generates a 6-digit OTP code.
  - Sends an email with the code.
  - Sets a signed, HttpOnly challenge cookie containing the HMAC hash of the OTP.
- Success response: 200 OK
  - { success: true, message: "Code sent to your email." }
  - Sets EMAIL_CHALLENGE_COOKIE
- Errors:
  - 400 Validation errors
  - 429 Too Many Requests
  - 500 Internal Server Error

**Section sources**
- [route.ts](file://app/api/auth/send-code/route.ts)
- [auth.schema.ts](file://lib/validation/auth.schema.ts)
- [verification.ts](file://lib/auth/verification.ts)
- [response.ts](file://lib/http/response.ts)

### Verify OTP Code (Email Verification)
- Method: POST
- URL: /api/auth/verify-code
- Rate limit: 10 requests per 15 minutes
- Request body:
  - email: string, lowercase, valid email
  - code: string, exactly 6 digits
- Behavior:
  - Reads the EMAIL_CHALLENGE_COOKIE and validates the submitted code against the stored hash.
  - On success, clears the challenge cookie and sets an EMAIL_VERIFIED_COOKIE.
- Success response: 200 OK
  - { ok: true, message: "Email verified successfully." }
  - Sets/clears cookies accordingly
- Errors:
  - 400 Validation errors
  - 429 Too Many Requests
  - 500 Internal Server Error

```mermaid
flowchart TD
Start(["POST /api/auth/verify-code"]) --> Parse["Parse & Validate {email,code}"]
Parse --> ReadCookie["Read EMAIL_CHALLENGE_COOKIE"]
ReadCookie --> ValidToken{"Challenge token valid?"}
ValidToken --> |No| Err400["ValidationError: Invalid/expired code"]
ValidToken --> |Yes| Compare["Compare submitted code hash with stored hash"]
Compare --> Match{"Match?"}
Match --> |No| Err400
Match --> |Yes| SetCookies["Clear challenge cookie<br/>Set verified cookie"]
SetCookies --> Return200["Return 200 {ok:true,message}"]
```

**Diagram sources**
- [route.ts](file://app/api/auth/verify-code/route.ts)
- [auth.schema.ts](file://lib/validation/auth.schema.ts)
- [verification.ts](file://lib/auth/verification.ts)
- [response.ts](file://lib/http/response.ts)

**Section sources**
- [route.ts](file://app/api/auth/verify-code/route.ts)
- [auth.schema.ts](file://lib/validation/auth.schema.ts)
- [verification.ts](file://lib/auth/verification.ts)
- [response.ts](file://lib/http/response.ts)

### Delete Account
- Method: POST
- URL: /api/auth/delete-account
- Rate limit: 5 requests per 15 minutes
- Authentication: Required (HttpOnly session cookie)
- Request body:
  - password: string, min 1
- Behavior:
  - Verifies session and password.
  - Deletes related data (subscriptions, conversations/messages, products/orders) in a transaction.
  - Clears the session cookie.
- Success response: 200 OK
  - { success: true, message: "Account deleted successfully." }
  - Clears session cookie
- Errors:
  - 401 Unauthorized for invalid session or password
  - 404 Not Found if user not found
  - 400 Validation errors
  - 429 Too Many Requests
  - 500 Internal Server Error

**Section sources**
- [route.ts](file://app/api/auth/delete-account/route.ts)
- [auth.schema.ts](file://lib/validation/auth.schema.ts)
- [session.ts](file://lib/auth/session.ts)
- [auth.service.ts](file://lib/services/auth.service.ts)
- [response.ts](file://lib/http/response.ts)

## Dependency Analysis
- Input validation depends on Zod schemas defined in lib/validation/auth.schema.ts.
- Session handling depends on lib/auth/session.ts for cookie creation and verification.
- Email verification depends on lib/auth/verification.ts for OTP generation, hashing, and signed cookies.
- Business logic depends on lib/services/auth.service.ts for DB operations and token management.
- HTTP helpers depend on lib/http/request.ts and lib/http/response.ts for parsing and standardized responses.

```mermaid
graph LR
V["Validation Schemas"] --> R1["save-user"]
V --> R2["login"]
V --> R3["forgot-password"]
V --> R4["reset-password"]
V --> R5["send-code"]
V --> R6["verify-code"]
V --> R7["delete-account"]
S["Session/JWT"] --> R2
S --> R3
S --> R7
E["Verification (OTP)"] --> R5
E --> R6
E --> R1
SVC["Auth Service"] --> R1
SVC --> R2
SVC --> R3
SVC --> R4
SVC --> R7
RESP["Response Helpers"] --> R1
RESP --> R2
RESP --> R3
RESP --> R4
RESP --> R5
RESP --> R6
RESP --> R7
```

**Diagram sources**
- [auth.schema.ts](file://lib/validation/auth.schema.ts)
- [session.ts](file://lib/auth/session.ts)
- [verification.ts](file://lib/auth/verification.ts)
- [auth.service.ts](file://lib/services/auth.service.ts)
- [response.ts](file://lib/http/response.ts)
- [route.ts](file://app/api/auth/save-user/route.ts)
- [route.ts](file://app/api/auth/login/route.ts)
- [route.ts](file://app/api/auth/forgot-password/route.ts)
- [route.ts](file://app/api/auth/reset-password/route.ts)
- [route.ts](file://app/api/auth/send-code/route.ts)
- [route.ts](file://app/api/auth/verify-code/route.ts)
- [route.ts](file://app/api/auth/delete-account/route.ts)

**Section sources**
- [auth.schema.ts](file://lib/validation/auth.schema.ts)
- [session.ts](file://lib/auth/session.ts)
- [verification.ts](file://lib/auth/verification.ts)
- [auth.service.ts](file://lib/services/auth.service.ts)
- [response.ts](file://lib/http/response.ts)
- [route.ts](file://app/api/auth/save-user/route.ts)
- [route.ts](file://app/api/auth/login/route.ts)
- [route.ts](file://app/api/auth/forgot-password/route.ts)
- [route.ts](file://app/api/auth/reset-password/route.ts)
- [route.ts](file://app/api/auth/send-code/route.ts)
- [route.ts](file://app/api/auth/verify-code/route.ts)
- [route.ts](file://app/api/auth/delete-account/route.ts)

## Performance Considerations
- Rate limiting is applied per endpoint namespace to mitigate abuse. Clients should respect Retry-After headers on 429 responses.
- Database operations for account deletion run within transactions to ensure consistency and reduce partial writes.
- Image cleanup for account deletion is best-effort and non-blocking to avoid blocking the main transaction.
- Avoid storing sensitive data (passwords, OTP codes) in cookies; only signed tokens/hashes are used.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- 401 Unauthorized:
  - Missing or invalid session cookie on protected endpoints like /api/auth/me and /api/auth/delete-account.
  - Ensure cookies are sent with requests (sameSite=lax, path=/).
- 403 Forbidden:
  - Typically indicates insufficient permissions; verify that the authenticated user has the necessary roles/permissions for the requested action.
- 422 Unprocessable Entity:
  - Indicates validation failures from Zod schemas. Inspect the details array in the response for field-level messages.
- 429 Too Many Requests:
  - Respect Retry-After header and back off appropriately.
- Email verification issues:
  - Ensure EMAIL_CHALLENGE_COOKIE is present and not expired before verifying the code.
  - Confirm EMAIL_VERIFIED_COOKIE is set after successful verification.

**Section sources**
- [response.ts](file://lib/http/response.ts)
- [request.ts](file://lib/http/request.ts)
- [verification.ts](file://lib/auth/verification.ts)
- [session.ts](file://lib/auth/session.ts)

## Conclusion
The authentication API provides a robust, secure foundation for user management with strong input validation, rate limiting, and JWT-based sessions stored in HttpOnly cookies. Email verification uses OTP codes with signed challenge cookies, while password reset leverages hashed tokens with time-bound validity. Protected endpoints enforce session verification, and account deletion ensures comprehensive cleanup. Clients should implement proper cookie handling, token expiration awareness, and error handling according to the documented status codes and response formats.

[No sources needed since this section summarizes without analyzing specific files]