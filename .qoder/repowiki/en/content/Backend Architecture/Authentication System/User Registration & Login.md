# User Registration & Login

<cite>
**Referenced Files in This Document**
- [app/api/auth/login/route.ts](file://app/api/auth/login/route.ts)
- [app/api/auth/save-user/route.ts](file://app/api/auth/save-user/route.ts)
- [lib/services/auth.service.ts](file://lib/services/auth.service.ts)
- [lib/validation/auth.schema.ts](file://lib/validation/auth.schema.ts)
- [lib/auth/password.ts](file://lib/auth/password.ts)
- [lib/auth/jwt.ts](file://lib/auth/jwt.ts)
- [lib/auth/session.ts](file://lib/auth/session.ts)
- [lib/http/errors.ts](file://lib/http/errors.ts)
- [prisma/schema.prisma](file://prisma/schema.prisma)
- [app/auth/register/page.tsx](file://app/auth/register/page.tsx)
- [docs/SECURITY.md](file://docs/SECURITY.md)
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
This document explains the user registration and login flows in the UniMarket authentication system. It covers input validation, email normalization, password hashing with bcrypt, duplicate email prevention, automatic terms acceptance, JWT session token generation, secure cookie handling, rate limiting, and security measures such as SQL injection prevention and XSS protection. Practical examples reference the registerUser() and authenticateUser() methods to show how inputs are validated, errors are handled, and responses are formatted.

## Project Structure
The authentication endpoints are Next.js API routes that delegate business logic to a service layer. Validation schemas define strict input rules. Passwords are hashed with bcrypt, sessions use HS256 JWT tokens stored in HttpOnly cookies, and Prisma provides parameterized queries to prevent SQL injection.

```mermaid
graph TB
Client["Browser Client"] --> LoginRoute["POST /api/auth/login<br/>route.ts"]
Client --> RegisterRoute["POST /api/auth/save-user<br/>route.ts"]
subgraph "API Layer"
LoginRoute
RegisterRoute
end
subgraph "Validation"
AuthSchema["auth.schema.ts"]
end
subgraph "Service Layer"
AuthService["auth.service.ts<br/>registerUser(), authenticateUser()"]
end
subgraph "Auth Utilities"
Bcrypt["password.ts<br/>hashPassword(), verifyPassword()"]
Jwt["jwt.ts<br/>signSessionToken()"]
Session["session.ts<br/>buildSessionCookie()"]
end
subgraph "Data Layer"
Prisma["Prisma Client"]
DB[("PostgreSQL")]
end
LoginRoute --> AuthSchema
LoginRoute --> AuthService
RegisterRoute --> AuthSchema
RegisterRoute --> AuthService
AuthService --> Bcrypt
AuthService --> Jwt
AuthService --> Prisma
Prisma --> DB
LoginRoute --> Session
RegisterRoute --> Session
```

**Diagram sources**
- [app/api/auth/login/route.ts:1-26](file://app/api/auth/login/route.ts#L1-L26)
- [app/api/auth/save-user/route.ts:1-51](file://app/api/auth/save-user/route.ts#L1-L51)
- [lib/validation/auth.schema.ts:1-65](file://lib/validation/auth.schema.ts#L1-L65)
- [lib/services/auth.service.ts:1-74](file://lib/services/auth.service.ts#L1-L74)
- [lib/auth/password.ts:1-18](file://lib/auth/password.ts#L1-L18)
- [lib/auth/jwt.ts:1-46](file://lib/auth/jwt.ts#L1-L46)
- [lib/auth/session.ts:1-59](file://lib/auth/session.ts#L1-L59)
- [prisma/schema.prisma:10-26](file://prisma/schema.prisma#L10-L26)

**Section sources**
- [app/api/auth/login/route.ts:1-26](file://app/api/auth/login/route.ts#L1-L26)
- [app/api/auth/save-user/route.ts:1-51](file://app/api/auth/save-user/route.ts#L1-L51)
- [lib/validation/auth.schema.ts:1-65](file://lib/validation/auth.schema.ts#L1-L65)
- [lib/services/auth.service.ts:1-74](file://lib/services/auth.service.ts#L1-L74)
- [lib/auth/password.ts:1-18](file://lib/auth/password.ts#L1-L18)
- [lib/auth/jwt.ts:1-46](file://lib/auth/jwt.ts#L1-L46)
- [lib/auth/session.ts:1-59](file://lib/auth/session.ts#L1-L59)
- [prisma/schema.prisma:10-26](file://prisma/schema.prisma#L10-L26)

## Core Components
- API Routes
  - POST /api/auth/login: Validates credentials, authenticates, returns a JSON response with an HttpOnly session cookie.
  - POST /api/auth/save-user: Validates registration payload, enforces optional email verification, registers user, sets session cookie.
- Service Layer
  - registerUser(): Normalizes email, prevents duplicates, hashes password, creates user record, signs JWT, returns safe user object and token.
  - authenticateUser(): Normalizes email, looks up user, verifies password, signs JWT, returns safe user object and token.
- Validation
  - Strong password policy (minimum length, letters, numbers).
  - Email normalization and format checks.
  - Terms and cookie policy acceptance enforced via schema.
- Security
  - bcrypt password hashing with salt rounds.
  - HS256 JWT with explicit algorithm and expiration.
  - HttpOnly, SameSite=Lax, Secure in production cookies.
  - Rate limiting on auth endpoints.
  - Parameterized Prisma queries to prevent SQL injection.
  - XSS mitigations via strict rendering and no dangerous HTML.

**Section sources**
- [app/api/auth/login/route.ts:1-26](file://app/api/auth/login/route.ts#L1-L26)
- [app/api/auth/save-user/route.ts:1-51](file://app/api/auth/save-user/route.ts#L1-L51)
- [lib/services/auth.service.ts:1-74](file://lib/services/auth.service.ts#L1-L74)
- [lib/validation/auth.schema.ts:1-65](file://lib/validation/auth.schema.ts#L1-L65)
- [lib/auth/password.ts:1-18](file://lib/auth/password.ts#L1-L18)
- [lib/auth/jwt.ts:1-46](file://lib/auth/jwt.ts#L1-L46)
- [lib/auth/session.ts:1-59](file://lib/auth/session.ts#L1-L59)
- [docs/SECURITY.md:1-63](file://docs/SECURITY.md#L1-L63)

## Architecture Overview
The registration and login flows follow a layered architecture:
- Client submits JSON payloads to API routes.
- API routes enforce rate limits and validate inputs using Zod schemas.
- Service functions perform domain logic: email normalization, duplicate checks, password hashing, database operations, and JWT signing.
- Responses include JSON data and secure Set-Cookie headers for session management.

```mermaid
sequenceDiagram
participant C as "Client"
participant R as "Login Route"
participant V as "Zod Schema"
participant S as "AuthService"
participant P as "Prisma"
participant J as "JWT"
participant K as "Session Cookie"
C->>R : POST /api/auth/login {email, password}
R->>V : parseJsonBody(req, loginSchema)
V-->>R : validated {email, password}
R->>S : authenticateUser(email, password)
S->>P : findUnique({where : {email}})
P-->>S : userRecord or null
alt user not found or invalid password
S-->>R : UnauthorizedError
R-->>C : 401 error response
else valid
S->>J : signSessionToken({userId, email})
J-->>S : token
S-->>R : {user, token}
R->>K : buildSessionCookie(token)
R-->>C : 200 OK + Set-Cookie
end
```

**Diagram sources**
- [app/api/auth/login/route.ts:1-26](file://app/api/auth/login/route.ts#L1-L26)
- [lib/validation/auth.schema.ts:10-13](file://lib/validation/auth.schema.ts#L10-L13)
- [lib/services/auth.service.ts:50-70](file://lib/services/auth.service.ts#L50-L70)
- [lib/auth/jwt.ts:15-24](file://lib/auth/jwt.ts#L15-L24)
- [lib/auth/session.ts:36-44](file://lib/auth/session.ts#L36-L44)

## Detailed Component Analysis

### Registration Flow
Registration validates the full payload, enforces terms acceptance, optionally requires email verification, normalizes email, prevents duplicates, hashes the password, records acceptance timestamps, and issues a session cookie.

Key behaviors:
- Input validation: name, email, password strength, university length, and literal true values for termsAccepted and cookiePolicyAccepted.
- Optional email verification: if enabled, a verified cookie must be present and valid before proceeding.
- Duplicate prevention: lookup by normalized email; throws conflict if exists.
- Password hashing: bcrypt with configured salt rounds.
- Database creation: inserts user with trimmed fields, normalized email, optional university, and acceptance timestamps.
- Session issuance: signs JWT and sets HttpOnly cookie.

```mermaid
flowchart TD
Start(["Register Request"]) --> Validate["Validate Payload<br/>name, email, password, university,<br/>termsAccepted=true, cookiePolicyAccepted=true"]
Validate --> CheckEmailVerify{"Email Verification Required?"}
CheckEmailVerify --> |Yes| VerifyCookie["Check EMAIL_VERIFIED_COOKIE<br/>and verify token"]
VerifyCookie --> ValidCookie{"Valid Verified Token?"}
ValidCookie --> |No| Error1["ValidationError: Must verify email"]
ValidCookie --> |Yes| Proceed
CheckEmailVerify --> |No| Proceed
Proceed --> Normalize["Normalize email<br/>lowercase + trim"]
Normalize --> CheckDuplicate{"Existing User?"}
CheckDuplicate --> |Yes| Conflict["ConflictError: Email already registered"]
CheckDuplicate --> |No| Hash["Hash Password (bcrypt)"]
Hash --> Create["Create User Record<br/>with acceptance timestamps"]
Create --> Sign["Sign JWT Session Token"]
Sign --> Cookie["Set HttpOnly Session Cookie"]
Cookie --> Success(["201 Created + user + cookie"])
Error1 --> End(["Error Response"])
Conflict --> End
```

**Diagram sources**
- [app/api/auth/save-user/route.ts:16-51](file://app/api/auth/save-user/route.ts#L16-L51)
- [lib/validation/auth.schema.ts:15-34](file://lib/validation/auth.schema.ts#L15-L34)
- [lib/services/auth.service.ts:23-48](file://lib/services/auth.service.ts#L23-L48)
- [lib/auth/password.ts:8-10](file://lib/auth/password.ts#L8-L10)
- [lib/auth/jwt.ts:15-24](file://lib/auth/jwt.ts#L15-L24)
- [lib/auth/session.ts:36-44](file://lib/auth/session.ts#L36-L44)

**Section sources**
- [app/api/auth/save-user/route.ts:16-51](file://app/api/auth/save-user/route.ts#L16-L51)
- [lib/validation/auth.schema.ts:15-34](file://lib/validation/auth.schema.ts#L15-L34)
- [lib/services/auth.service.ts:23-48](file://lib/services/auth.service.ts#L23-L48)
- [lib/auth/password.ts:8-10](file://lib/auth/password.ts#L8-L10)
- [lib/auth/jwt.ts:15-24](file://lib/auth/jwt.ts#L15-L24)
- [lib/auth/session.ts:36-44](file://lib/auth/session.ts#L36-L44)

### Login Flow
Login validates credentials, verifies the user’s password, signs a JWT, and returns a secure session cookie along with a sanitized user object.

Key behaviors:
- Input validation: email format and non-empty password.
- Credential verification: lookup by normalized email and bcrypt comparison.
- JWT signing: HS256 with short-lived expiration.
- Secure cookie: HttpOnly, SameSite=Lax, Secure in production.

```mermaid
sequenceDiagram
participant C as "Client"
participant L as "Login Route"
participant A as "AuthService"
participant D as "Database"
participant J as "JWT"
participant S as "Session Cookie"
C->>L : POST /api/auth/login {email, password}
L->>L : Enforce rate limit
L->>A : authenticateUser(email, password)
A->>D : findUnique({where : {email}})
D-->>A : userRecord
A->>A : verifyPassword(password, hash)
alt invalid
A-->>L : UnauthorizedError
L-->>C : 401 error
else valid
A->>J : signSessionToken({userId, email})
J-->>A : token
A-->>L : {user, token}
L->>S : buildSessionCookie(token)
L-->>C : 200 OK + Set-Cookie
end
```

**Diagram sources**
- [app/api/auth/login/route.ts:8-25](file://app/api/auth/login/route.ts#L8-L25)
- [lib/services/auth.service.ts:50-70](file://lib/services/auth.service.ts#L50-L70)
- [lib/auth/password.ts:15-17](file://lib/auth/password.ts#L15-L17)
- [lib/auth/jwt.ts:15-24](file://lib/auth/jwt.ts#L15-L24)
- [lib/auth/session.ts:36-44](file://lib/auth/session.ts#L36-L44)

**Section sources**
- [app/api/auth/login/route.ts:8-25](file://app/api/auth/login/route.ts#L8-L25)
- [lib/services/auth.service.ts:50-70](file://lib/services/auth.service.ts#L50-L70)
- [lib/auth/password.ts:15-17](file://lib/auth/password.ts#L15-L17)
- [lib/auth/jwt.ts:15-24](file://lib/auth/jwt.ts#L15-L24)
- [lib/auth/session.ts:36-44](file://lib/auth/session.ts#L36-L44)

### Practical Examples: registerUser() and authenticateUser()
- registerUser(input):
  - Normalizes email to lowercase and trims whitespace.
  - Checks for existing users by unique email; throws conflict if found.
  - Hashes password with bcrypt.
  - Creates user with trimmed name, normalized email, optional trimmed university, and acceptance timestamps.
  - Signs JWT with userId and email.
  - Returns sanitized user and token.

- authenticateUser(emailInput, password):
  - Normalizes email to lowercase and trims whitespace.
  - Looks up user by email; throws unauthorized if missing.
  - Verifies password against stored hash; throws unauthorized if mismatch.
  - Signs JWT with userId and email.
  - Returns sanitized user (without password) and token.

These methods centralize validation, security, and response formatting, ensuring consistent behavior across endpoints.

**Section sources**
- [lib/services/auth.service.ts:23-48](file://lib/services/auth.service.ts#L23-L48)
- [lib/services/auth.service.ts:50-70](file://lib/services/auth.service.ts#L50-L70)
- [lib/auth/password.ts:8-17](file://lib/auth/password.ts#L8-L17)
- [lib/auth/jwt.ts:15-24](file://lib/auth/jwt.ts#L15-L24)

### Data Model and Fields
The User model includes fields relevant to registration and login:
- email: unique string used for authentication and duplicate checks.
- name: required string stored after trimming.
- password: bcrypt hash stored securely.
- university: optional string stored after trimming or set to null.
- termsAcceptedAt and cookiePolicyAcceptedAt: timestamps automatically set during registration.

```mermaid
erDiagram
USER {
int id PK
string email UK
string name
string password
string bio
string university
datetime birthDate
string profilePicture
datetime termsAcceptedAt
datetime cookiePolicyAcceptedAt
}
```

**Diagram sources**
- [prisma/schema.prisma:10-26](file://prisma/schema.prisma#L10-L26)

**Section sources**
- [prisma/schema.prisma:10-26](file://prisma/schema.prisma#L10-L26)

### Security Measures
- Password hashing: bcrypt with 12 salt rounds for strong resistance to brute force attacks.
- JWT security: HS256 algorithm explicitly enforced; short-lived expiration; secret-based signing.
- Cookie security: HttpOnly, SameSite=Lax, Secure in production; path restricted to root.
- Input validation: Zod schemas enforce email format, password complexity, name length, university length, and literal acceptance flags.
- SQL injection prevention: Prisma uses parameterized queries; no raw SQL concatenation in auth paths.
- XSS protection: No dangerous HTML rendering; product descriptions and messages rendered as plain text.
- Rate limiting: Sliding window limits applied to login and registration endpoints.

**Section sources**
- [lib/auth/password.ts:1-18](file://lib/auth/password.ts#L1-L18)
- [lib/auth/jwt.ts:1-46](file://lib/auth/jwt.ts#L1-L46)
- [lib/auth/session.ts:36-44](file://lib/auth/session.ts#L36-L44)
- [lib/validation/auth.schema.ts:1-65](file://lib/validation/auth.schema.ts#L1-L65)
- [docs/SECURITY.md:1-63](file://docs/SECURITY.md#L1-L63)

## Dependency Analysis
The authentication flow depends on several modules:
- API routes depend on validation schemas, rate limiting, response helpers, session cookie builder, and service functions.
- Service functions depend on Prisma for data access, bcrypt for password hashing, and JWT for token signing.
- Errors are standardized through typed AppError subclasses for consistent HTTP status codes.

```mermaid
graph LR
LoginRoute["login/route.ts"] --> AuthSchema["auth.schema.ts"]
LoginRoute --> AuthService["auth.service.ts"]
LoginRoute --> Session["session.ts"]
RegisterRoute["save-user/route.ts"] --> AuthSchema
RegisterRoute --> AuthService
RegisterRoute --> Session
AuthService --> Bcrypt["password.ts"]
AuthService --> Jwt["jwt.ts"]
AuthService --> Prisma["prisma client"]
LoginRoute --> Errors["errors.ts"]
RegisterRoute --> Errors
```

**Diagram sources**
- [app/api/auth/login/route.ts:1-26](file://app/api/auth/login/route.ts#L1-L26)
- [app/api/auth/save-user/route.ts:1-51](file://app/api/auth/save-user/route.ts#L1-L51)
- [lib/validation/auth.schema.ts:1-65](file://lib/validation/auth.schema.ts#L1-L65)
- [lib/services/auth.service.ts:1-74](file://lib/services/auth.service.ts#L1-L74)
- [lib/auth/password.ts:1-18](file://lib/auth/password.ts#L1-L18)
- [lib/auth/jwt.ts:1-46](file://lib/auth/jwt.ts#L1-L46)
- [lib/auth/session.ts:1-59](file://lib/auth/session.ts#L1-L59)
- [lib/http/errors.ts:1-56](file://lib/http/errors.ts#L1-L56)

**Section sources**
- [app/api/auth/login/route.ts:1-26](file://app/api/auth/login/route.ts#L1-L26)
- [app/api/auth/save-user/route.ts:1-51](file://app/api/auth/save-user/route.ts#L1-L51)
- [lib/validation/auth.schema.ts:1-65](file://lib/validation/auth.schema.ts#L1-L65)
- [lib/services/auth.service.ts:1-74](file://lib/services/auth.service.ts#L1-L74)
- [lib/auth/password.ts:1-18](file://lib/auth/password.ts#L1-L18)
- [lib/auth/jwt.ts:1-46](file://lib/auth/jwt.ts#L1-L46)
- [lib/auth/session.ts:1-59](file://lib/auth/session.ts#L1-L59)
- [lib/http/errors.ts:1-56](file://lib/http/errors.ts#L1-L56)

## Performance Considerations
- bcrypt cost factor is set to 12, balancing security and latency; consider environment-specific tuning if needed.
- JWT expiration should remain short to reduce risk exposure; ensure clients refresh sessions appropriately.
- Database lookups use indexed unique constraints on email, minimizing query time.
- Rate limiting protects endpoints from abuse without impacting legitimate traffic significantly.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common scenarios and their handling:
- Existing user conflict:
  - Cause: Attempting to register with an email already in the database.
  - Behavior: Throws ConflictError (HTTP 409) with a descriptive message.
  - Resolution: Prompt the user to log in or recover their account.

- Invalid credentials:
  - Cause: Wrong email or password during login.
  - Behavior: Throws UnauthorizedError (HTTP 401) with a generic message.
  - Resolution: Ask the user to re-enter credentials or reset password.

- Network errors:
  - Cause: Client cannot reach the server or request fails.
  - Behavior: Frontend catches fetch errors and displays a connection error message.
  - Resolution: Retry later or check network connectivity.

- Email verification required:
  - Cause: Email verification is enabled but the verified cookie is missing or invalid.
  - Behavior: Throws ValidationError (HTTP 400) instructing the user to verify their email.
  - Resolution: Complete the email verification flow before registering.

- Validation failures:
  - Cause: Missing or malformed fields (e.g., weak password, invalid email).
  - Behavior: Throws ValidationError (HTTP 400) with field-specific messages.
  - Resolution: Update the form according to the error messages.

**Section sources**
- [lib/services/auth.service.ts:23-48](file://lib/services/auth.service.ts#L23-L48)
- [lib/services/auth.service.ts:50-70](file://lib/services/auth.service.ts#L50-L70)
- [lib/http/errors.ts:18-45](file://lib/http/errors.ts#L18-L45)
- [app/auth/register/page.tsx:37-109](file://app/auth/register/page.tsx#L37-L109)

## Conclusion
UniMarket’s registration and login flows combine strict input validation, secure password hashing, robust JWT session management, and protective measures against common threats. The service layer centralizes business logic, while API routes handle rate limiting, error mapping, and secure cookie setting. Following these patterns ensures reliable, secure, and maintainable authentication for the platform.

[No sources needed since this section summarizes without analyzing specific files]