# Authentication System

<cite>
**Referenced Files in This Document**
- [route.ts](file://app\api\auth\login\route.ts)
- [route.ts](file://app\api\auth\save-user\route.ts)
- [route.ts](file://app\api\auth\forgot-password\route.ts)
- [route.ts](file://app\api\auth\reset-password\route.ts)
- [route.ts](file://app\api\auth\delete-account\route.ts)
- [route.ts](file://app\api\auth\send-code\route.ts)
- [route.ts](file://app\api\auth\verify-code\route.ts)
- [jwt.ts](file://lib\auth\jwt.ts)
- [session.ts](file://lib\auth\session.ts)
- [password.ts](file://lib\auth\password.ts)
- [verification.ts](file://lib\auth\verification.ts)
- [auth.service.ts](file://lib\services\auth.service.ts)
- [email.service.ts](file://lib\services\email.service.ts)
- [media.service.ts](file://lib\services\media.service.ts)
- [auth.schema.ts](file://lib\validation\auth.schema.ts)
- [form.ts](file://lib\validation\form.ts)
- [password.ts](file://lib\validation\password.ts)
- [PasswordField.tsx](file://components\ui\PasswordField.tsx)
- [FieldError.tsx](file://components\ui\FieldError.tsx)
- [MissingRequirements.tsx](file://components\ui\MissingRequirements.tsx)
- [page.tsx](file://app\auth\login\page.tsx)
- [page.tsx](file://app\auth\register\page.tsx)
- [schema.prisma](file://prisma\schema.prisma)
- [env.ts](file://lib\config\env.ts)
</cite>

## Table of Contents
1. Introduction
2. Project Structure
3. Core Components
4. Architecture Overview
5. Detailed Component Analysis
6. Dependency Analysis
7. Performance Considerations
8. Troubleshooting Guide
9. Conclusion

## Introduction
This document explains the UniMarket authentication system with a focus on JWT-based session management and user lifecycle operations. It covers registration with email validation, password hashing with bcrypt, login with JWT token generation, secure cookie handling, password reset with time-limited tokens, email verification via OTP, and account deletion with cascading data cleanup and Cloudinary image removal. Security measures such as password strength validation, rate limiting, CSRF mitigation through SameSite cookies, and XSS prevention are also documented. Common issues like token expiration, session hijacking prevention, and brute force protection are addressed.

The client-side authentication flows now use centralized form validation and reusable UI components to provide consistent, accessible, real-time feedback for login and registration forms.

## Project Structure
The authentication system is implemented as Next.js API routes under app/api/auth, backed by reusable libraries for JWT, sessions, passwords, verification, services (auth, email, media), validation schemas, Prisma schema, and environment configuration. Client pages integrate shared validation utilities and UI components for consistent input handling and error presentation.

```mermaid
graph TB
subgraph "API Routes"
A["/api/auth/login"]
B["/api/auth/save-user"]
C["/api/auth/forgot-password"]
D["/api/auth/reset-password"]
E["/api/auth/delete-account"]
F["/api/auth/send-code"]
G["/api/auth/verify-code"]
end
subgraph "Auth Libraries"
H["JWT (sign/verify)"]
I["Session (cookie helpers)"]
J["Password (bcrypt)"]
K["Verification (OTP + cookies)"]
end
subgraph "Services"
L["Auth Service (register, login, reset, delete)"]
M["Email Service (Resend)"]
N["Media Service (Cloudinary)"]
end
subgraph "Data & Config"
O["Prisma Schema"]
P["Environment Config"]
end
subgraph "Client Validation & UI"
Q["Form Validators (email, name, university)"]
R["Password Rules & Evaluation"]
S["PasswordField"]
T["FieldError"]
U["MissingRequirements"]
V["Login Page"]
W["Register Page"]
end
A --> L
B --> L
C --> L
D --> L
E --> L
F --> M
G --> K
L --> H
L --> J
L --> O
L --> N
A --> I
B --> I
E --> I
F --> K
G --> K
H --> P
I --> P
K --> P
V --> Q
V --> R
V --> S
V --> T
V --> U
W --> Q
W --> R
W --> S
W --> T
W --> U
```

**Diagram sources**
- [route.ts:1-26](file://app\api\auth\login\route.ts#L1-L26)
- [route.ts:1-51](file://app\api\auth\save-user\route.ts#L1-L51)
- [route.ts:1-26](file://app\api\auth\forgot-password\route.ts#L1-L26)
- [route.ts:1-23](file://app\api\auth\reset-password\route.ts#L1-L23)
- [route.ts:1-30](file://app\api\auth\delete-account\route.ts#L1-L30)
- [route.ts:1-30](file://app\api\auth\send-code\route.ts#L1-L30)
- [route.ts:1-38](file://app\api\auth\verify-code\route.ts#L1-L38)
- [jwt.ts:1-46](file://lib\auth\jwt.ts#L1-L46)
- [session.ts:1-59](file://lib\auth\session.ts#L1-L59)
- [password.ts:1-18](file://lib\auth\password.ts#L1-L18)
- [verification.ts:1-145](file://lib\auth\verification.ts#L1-L145)
- [auth.service.ts:1-187](file://lib\services\auth.service.ts#L1-L187)
- [email.service.ts:1-116](file://lib\services\email.service.ts#L1-L116)
- [media.service.ts:1-187](file://lib\services\media.service.ts#L1-L187)
- [form.ts:1-33](file://lib\validation\form.ts#L1-L33)
- [password.ts:1-87](file://lib\validation\password.ts#L1-L87)
- [PasswordField.tsx:1-114](file://components\ui\PasswordField.tsx#L1-L114)
- [FieldError.tsx:1-15](file://components\ui\FieldError.tsx#L1-L15)
- [MissingRequirements.tsx:1-27](file://components\ui\MissingRequirements.tsx#L1-L27)
- [page.tsx:1-189](file://app\auth\login\page.tsx#L1-L189)
- [page.tsx:1-428](file://app\auth\register\page.tsx#L1-L428)
- [schema.prisma:1-108](file://prisma\schema.prisma#L1-L108)
- [env.ts:1-85](file://lib\config\env.ts#L1-L85)

**Section sources**
- [route.ts:1-26](file://app\api\auth\login\route.ts#L1-L26)
- [route.ts:1-51](file://app\api\auth\save-user\route.ts#L1-L51)
- [route.ts:1-26](file://app\api\auth\forgot-password\route.ts#L1-L26)
- [route.ts:1-23](file://app\api\auth\reset-password\route.ts#L1-L23)
- [route.ts:1-30](file://app\api\auth\delete-account\route.ts#L1-L30)
- [route.ts:1-30](file://app\api\auth\send-code\route.ts#L1-L30)
- [route.ts:1-38](file://app\api\auth\verify-code\route.ts#L1-L38)
- [jwt.ts:1-46](file://lib\auth\jwt.ts#L1-L46)
- [session.ts:1-59](file://lib\auth\session.ts#L1-L59)
- [password.ts:1-18](file://lib\auth\password.ts#L1-L18)
- [verification.ts:1-145](file://lib\auth\verification.ts#L1-L145)
- [auth.service.ts:1-187](file://lib\services\auth.service.ts#L1-L187)
- [email.service.ts:1-116](file://lib\services\email.service.ts#L1-L116)
- [media.service.ts:1-187](file://lib\services\media.service.ts#L1-L187)
- [form.ts:1-33](file://lib\validation\form.ts#L1-L33)
- [password.ts:1-87](file://lib\validation\password.ts#L1-L87)
- [PasswordField.tsx:1-114](file://components\ui\PasswordField.tsx#L1-L114)
- [FieldError.tsx:1-15](file://components\ui\FieldError.tsx#L1-L15)
- [MissingRequirements.tsx:1-27](file://components\ui\MissingRequirements.tsx#L1-L27)
- [page.tsx:1-189](file://app\auth\login\page.tsx#L1-L189)
- [page.tsx:1-428](file://app\auth\register\page.tsx#L1-L428)
- [schema.prisma:1-108](file://prisma\schema.prisma#L1-L108)
- [env.ts:1-85](file://lib\config\env.ts#L1-L85)

## Core Components
- JWT utilities: HS256 signing and verification for short-lived session tokens.
- Session helpers: HttpOnly, Secure (in production), SameSite=Lax cookies; requireAuth guard.
- Password utilities: bcrypt hashing and constant-time comparison.
- Verification utilities: OTP generation, HMAC-based challenge cookie, verified proof cookie, and safe clearing.
- Auth service: register, authenticate, password reset flow, and account deletion with cascading cleanup.
- Email service: Resend integration for verification codes and password reset links with HTML escaping.
- Media service: Cloudinary upload, signature validation, and best-effort asset deletion.
- Validation schemas: Zod schemas for login, register, forgot/reset password, delete account, and OTP flows.
- Environment config: Centralized access to secrets and feature flags (e.g., email verification requirement).
- Client-side form validators: email, name, and university field validation with consistent styling and accessibility attributes.
- Password rule engine: configurable rules, evaluation, failure reporting, and human-readable messages.
- Reusable UI components:
  - PasswordField: interactive password input with visibility toggle, optional live rule checklist, and integrated FieldError.
  - FieldError: accessible alert element for per-field errors.
  - MissingRequirements: aggregated list of missing validations with aria-live updates.

**Section sources**
- [jwt.ts:1-46](file://lib\auth\jwt.ts#L1-L46)
- [session.ts:1-59](file://lib\auth\session.ts#L1-L59)
- [password.ts:1-18](file://lib\auth\password.ts#L1-L18)
- [verification.ts:1-145](file://lib\auth\verification.ts#L1-L145)
- [auth.service.ts:1-187](file://lib\services\auth.service.ts#L1-L187)
- [email.service.ts:1-116](file://lib\services\email.service.ts#L1-L116)
- [media.service.ts:1-187](file://lib\services\media.service.ts#L1-L187)
- [auth.schema.ts:1-65](file://lib\validation\auth.schema.ts#L1-L65)
- [env.ts:1-85](file://lib\config\env.ts#L1-L85)
- [form.ts:1-33](file://lib\validation\form.ts#L1-L33)
- [password.ts:1-87](file://lib\validation\password.ts#L1-L87)
- [PasswordField.tsx:1-114](file://components\ui\PasswordField.tsx#L1-L114)
- [FieldError.tsx:1-15](file://components\ui\FieldError.tsx#L1-L15)
- [MissingRequirements.tsx:1-27](file://components\ui\MissingRequirements.tsx#L1-L27)

## Architecture Overview
The authentication architecture uses Next.js API routes as entry points that validate input, enforce rate limits, call the auth service, and manage cookies. The auth service coordinates database operations, password hashing, JWT issuance, email delivery, and resource cleanup. On the client, login and registration pages share a centralized validation layer and reusable UI components to deliver consistent, accessible, real-time feedback before submitting requests.

```mermaid
sequenceDiagram
participant Client as "Client"
participant LoginRoute as "POST /api/auth/login"
participant RateLimit as "Rate Limiter"
participant AuthService as "Auth Service"
participant DB as "Database"
participant JWT as "JWT Utils"
participant Session as "Session Cookie"
Client->>LoginRoute : "email, password"
LoginRoute->>RateLimit : "enforceRateLimitAsync(auth : login)"
LoginRoute->>AuthService : "authenticateUser(email, password)"
AuthService->>DB : "find user by email"
DB-->>AuthService : "user record"
AuthService->>AuthService : "verifyPassword()"
AuthService->>JWT : "signSessionToken({userId, email})"
JWT-->>AuthService : "token"
AuthService-->>LoginRoute : "{user, token}"
LoginRoute->>Session : "buildSessionCookie(token)"
LoginRoute-->>Client : "200 OK + Set-Cookie"
```

**Diagram sources**
- [route.ts:1-26](file://app\api\auth\login\route.ts#L1-L26)
- [auth.service.ts:50-70](file://lib\services\auth.service.ts#L50-L70)
- [jwt.ts:15-45](file://lib\auth\jwt.ts#L15-L45)
- [session.ts:36-44](file://lib\auth\session.ts#L36-L44)

## Detailed Component Analysis

### Registration Flow (save-user)
Registration validates input, enforces optional email verification, hashes the password, creates the user, signs a session token, and sets secure cookies. The client page integrates centralized validation and UI components for immediate feedback and accessibility.

```mermaid
sequenceDiagram
participant Client as "Client"
participant SaveRoute as "POST /api/auth/save-user"
participant RateLimit as "Rate Limiter"
participant Verify as "Verification Cookies"
participant AuthService as "Auth Service"
participant DB as "Database"
participant JWT as "JWT Utils"
participant Session as "Session Cookie"
Client->>SaveRoute : "name, email, password, university, termsAccepted, cookiePolicyAccepted"
SaveRoute->>RateLimit : "enforceRateLimitAsync(auth : register)"
SaveRoute->>Verify : "read EMAIL_VERIFIED_COOKIE if required"
alt Email verification required
Verify-->>SaveRoute : "valid verified token?"
SaveRoute->>SaveRoute : "throw ValidationError if invalid"
end
SaveRoute->>AuthService : "registerUser(input)"
AuthService->>DB : "check duplicate email"
AuthService->>AuthService : "hashPassword()"
AuthService->>DB : "create user"
AuthService->>JWT : "signSessionToken({userId, email})"
JWT-->>AuthService : "token"
AuthService-->>SaveRoute : "{user, token}"
SaveRoute->>Session : "buildSessionCookie(token)"
SaveRoute-->>Client : "201 Created + Set-Cookie(s)"
```

**Diagram sources**
- [route.ts:1-51](file://app\api\auth\save-user\route.ts#L1-L51)
- [verification.ts:96-145](file://lib\auth\verification.ts#L96-L145)
- [auth.service.ts:23-48](file://lib\services\auth.service.ts#L23-L48)
- [jwt.ts:15-24](file://lib\auth\jwt.ts#L15-L24)
- [session.ts:36-44](file://lib\auth\session.ts#L36-L44)

**Section sources**
- [route.ts:1-51](file://app\api\auth\save-user\route.ts#L1-L51)
- [auth.service.ts:23-48](file://lib\services\auth.service.ts#L23-L48)
- [verification.ts:96-145](file://lib\auth\verification.ts#L96-L145)
- [auth.schema.ts:15-34](file://lib\validation\auth.schema.ts#L15-L34)

### Login Flow
Login enforces rate limiting, validates credentials, generates a JWT, and returns an HttpOnly session cookie. The login page uses centralized email and password validation, a reusable PasswordField component, and MissingRequirements to guide users before submission.

```mermaid
sequenceDiagram
participant Client as "Client"
participant LoginRoute as "POST /api/auth/login"
participant RateLimit as "Rate Limiter"
participant AuthService as "Auth Service"
participant DB as "Database"
participant JWT as "JWT Utils"
participant Session as "Session Cookie"
Client->>LoginRoute : "email, password"
LoginRoute->>RateLimit : "enforceRateLimitAsync(auth : login)"
LoginRoute->>AuthService : "authenticateUser(email, password)"
AuthService->>DB : "find user by email"
AuthService->>AuthService : "verifyPassword()"
AuthService->>JWT : "signSessionToken({userId, email})"
JWT-->>AuthService : "token"
AuthService-->>LoginRoute : "{user, token}"
LoginRoute->>Session : "buildSessionCookie(token)"
LoginRoute-->>Client : "200 OK + Set-Cookie"
```

**Diagram sources**
- [route.ts:1-26](file://app\api\auth\login\route.ts#L1-L26)
- [auth.service.ts:50-70](file://lib\services\auth.service.ts#L50-L70)
- [jwt.ts:15-45](file://lib\auth\jwt.ts#L15-L45)
- [session.ts:36-44](file://lib\auth\session.ts#L36-L44)

**Section sources**
- [route.ts:1-26](file://app\api\auth\login\route.ts#L1-L26)
- [auth.service.ts:50-70](file://lib\services\auth.service.ts#L50-L70)
- [password.ts:8-17](file://lib\auth\password.ts#L8-L17)
- [jwt.ts:15-45](file://lib\auth\jwt.ts#L15-L45)
- [session.ts:36-44](file://lib\auth\session.ts#L36-L44)
- [page.tsx:1-189](file://app\auth\login\page.tsx#L1-L189)

### Password Reset Flow
Forgot-password silently succeeds to prevent enumeration, stores a hashed one-time token with expiry, and sends a reset link. Reset-password validates the token hash and updates the password atomically.

```mermaid
flowchart TD
Start(["Start"]) --> Forgot["POST /api/auth/forgot-password"]
Forgot --> Validate["Validate email schema"]
Validate --> RateCheck{"Rate limit ok?"}
RateCheck --> |No| Err["Return error"]
RateCheck --> |Yes| FindUser["Find user by email"]
FindUser --> Exists{"User exists?"}
Exists --> |No| SilentOK["Silently succeed"]
Exists --> |Yes| GenToken["Generate random token<br/>Hash token SHA-256<br/>Set expires (1h)"]
GenToken --> Store["Delete old tokens<br/>Create new token row"]
Store --> Send["Send reset email with link"]
Send --> Done(["Done"])
subgraph "Reset Password"
RStart(["Start"]) --> RPost["POST /api/auth/reset-password"]
RPost --> RValidate["Validate token + password schema"]
RValidate --> RRate{"Rate limit ok?"}
RRate --> |No| RErr["Return error"]
RRate --> |Yes| RHash["Hash provided token"]
RHash --> RFind["Find token by hash"]
RFind --> RValid{"Token valid and not expired?"}
RValid --> |No| RErr["ValidationError"]
RValid --> |Yes| RUpdate["Hash new password<br/>Update user<br/>Delete all tokens for email"]
RUpdate --> RDone(["Done"])
end
```

**Diagram sources**
- [route.ts:1-26](file://app\api\auth\forgot-password\route.ts#L1-L26)
- [route.ts:1-23](file://app\api\auth\reset-password\route.ts#L1-L23)
- [auth.service.ts:72-122](file://lib\services\auth.service.ts#L72-L122)
- [email.service.ts:48-75](file://lib\services\email.service.ts#L48-L75)

**Section sources**
- [route.ts:1-26](file://app\api\auth\forgot-password\route.ts#L1-L26)
- [route.ts:1-23](file://app\api\auth\reset-password\route.ts#L1-L23)
- [auth.service.ts:72-122](file://lib\services\auth.service.ts#L72-L122)
- [email.service.ts:48-75](file://lib\services\email.service.ts#L48-L75)
- [auth.schema.ts:36-43](file://lib\validation\auth.schema.ts#L36-L43)

### Email Verification Flow (OTP)
The send-code route generates a 6-digit OTP, emails it, and sets a signed challenge cookie containing the HMAC hash of the code. The verify-code route validates the submitted code against the cookie using constant-time comparison and sets a verified proof cookie.

```mermaid
sequenceDiagram
participant Client as "Client"
participant SendCode as "POST /api/auth/send-code"
participant VerifyCode as "POST /api/auth/verify-code"
participant Email as "Email Service"
participant Verif as "Verification Utils"
participant Cookie as "Cookies"
Client->>SendCode : "email"
SendCode->>Verif : "generateOtpCode()"
SendCode->>Email : "sendVerificationCodeEmail(email, code)"
SendCode->>Cookie : "Set EMAIL_CHALLENGE_COOKIE (signed HMAC)"
SendCode-->>Client : "200 OK"
Client->>VerifyCode : "email, code"
VerifyCode->>Cookie : "Read EMAIL_CHALLENGE_COOKIE"
VerifyCode->>Verif : "verifyEmailChallengeToken(cookie, email, code)"
alt Valid
VerifyCode->>Cookie : "Clear challenge cookie"
VerifyCode->>Cookie : "Set EMAIL_VERIFIED_COOKIE"
VerifyCode-->>Client : "200 OK"
else Invalid
VerifyCode-->>Client : "400 ValidationError"
end
```

**Diagram sources**
- [route.ts:1-30](file://app\api\auth\send-code\route.ts#L1-L30)
- [route.ts:1-38](file://app\api\auth\verify-code\route.ts#L1-L38)
- [verification.ts:23-91](file://lib\auth\verification.ts#L23-L91)
- [email.service.ts:21-46](file://lib\services\email.service.ts#L21-L46)

**Section sources**
- [route.ts:1-30](file://app\api\auth\send-code\route.ts#L1-L30)
- [route.ts:1-38](file://app\api\auth\verify-code\route.ts#L1-L38)
- [verification.ts:23-91](file://lib\auth\verification.ts#L23-L91)
- [email.service.ts:21-46](file://lib\services\email.service.ts#L21-L46)
- [auth.schema.ts:49-59](file://lib\validation\auth.schema.ts#L49-L59)

### Account Deletion Workflow
Account deletion requires re-authentication and password confirmation, then performs a transactional cascade cleanup across related entities and triggers best-effort Cloudinary image deletion.

```mermaid
flowchart TD
DStart(["Start"]) --> DReq["POST /api/auth/delete-account"]
DReq --> DRate["Enforce rate limit"]
DRate --> DAuth["requireAuth() -> getSession()"]
DAuth --> DParse["Parse deleteAccountSchema"]
DParse --> DService["deleteUserAccount(userId, password)"]
DService --> DTrans["Begin DB transaction"]
DTrans --> DSubs["Delete push subscriptions"]
DSubs --> DConv["Find conversations involving user"]
DConv --> DMsgs["Delete messages in those conversations"]
DMsgs --> DConvDel["Delete conversations"]
DConvDel --> DUserMsgs["Delete messages sent by user"]
DUserMsgs --> DProducts["Find products by sellerId"]
DProducts --> DOrderItems["Delete order items for productIds"]
DOrderItems --> DOrders["Find orders by buyerId"]
DOrders --> DOrderItems2["Delete order items for orderIds"]
DOrderItems2 --> DOrdersDel["Delete orders"]
DOrdersDel --> DProdDel["Delete products"]
DProdDel --> DResetDel["Delete password reset tokens"]
DResetDel --> DUserDel["Delete user"]
DUserDel --> DCommit["Commit transaction"]
DCommit --> DCloud["Best-effort delete Cloudinary images"]
DCloud --> DCleared["buildClearedSessionCookie()"]
DCleared --> DEnd(["Done"])
```

**Diagram sources**
- [route.ts:1-30](file://app\api\auth\delete-account\route.ts#L1-L30)
- [auth.service.ts:127-186](file://lib\services\auth.service.ts#L127-L186)
- [session.ts:49-58](file://lib\auth\session.ts#L49-L58)
- [media.service.ts:176-186](file://lib\services\media.service.ts#L176-L186)

**Section sources**
- [route.ts:1-30](file://app\api\auth\delete-account\route.ts#L1-L30)
- [auth.service.ts:127-186](file://lib\services\auth.service.ts#L127-L186)
- [session.ts:49-58](file://lib\auth\session.ts#L49-L58)
- [media.service.ts:176-186](file://lib\services\media.service.ts#L176-L186)

### JWT and Session Management
JWT tokens are HS256-signed with a short TTL. Sessions are managed via HttpOnly, Secure (production), SameSite=Lax cookies. requireAuth provides a guard for protected endpoints.

```mermaid
classDiagram
class JwtUtils {
+signSessionToken(identity) string
+verifySessionToken(token) SessionIdentity
}
class SessionHelpers {
+getSession() Promise~SessionIdentity|null~
+requireAuth() Promise~SessionIdentity~
+buildSessionCookie(token) string
+buildClearedSessionCookie() string
}
class SessionIdentity {
+number userId
+string email
}
JwtUtils --> SessionIdentity : "produces"
SessionHelpers --> JwtUtils : "verifies"
```

**Diagram sources**
- [jwt.ts:1-46](file://lib\auth\jwt.ts#L1-L46)
- [session.ts:1-59](file://lib\auth\session.ts#L1-L59)

**Section sources**
- [jwt.ts:1-46](file://lib\auth\jwt.ts#L1-L46)
- [session.ts:1-59](file://lib\auth\session.ts#L1-L59)

### Password Hashing and Strength
Passwords are hashed with bcrypt at a strong cost factor and compared using constant-time comparison. Registration and reset flows enforce a strong password policy via Zod. Client-side password rules are evaluated in real time and presented through PasswordField and MissingRequirements.

```mermaid
flowchart TD
PStart(["Input password"]) --> Validate["Zod strongPasswordSchema:<br/>min 8, max 128,<br/>letter + digit"]
Validate --> Hash["bcrypt.hash(password, rounds=12)"]
Hash --> Store["Store hash in DB"]
Store --> PEnd(["Done"])
PStart2(["Login/Reset verify"]) --> Compare["bcrypt.compare(plain, stored)"]
Compare --> Result{"Match?"}
Result --> |Yes| Allow["Allow action"]
Result --> |No| Deny["Deny action"]
```

**Diagram sources**
- [password.ts:1-18](file://lib\auth\password.ts#L1-L18)
- [auth.schema.ts:3-8](file://lib\validation\auth.schema.ts#L3-L8)

**Section sources**
- [password.ts:1-18](file://lib\auth\password.ts#L1-L18)
- [auth.schema.ts:3-8](file://lib\validation\auth.schema.ts#L3-L8)
- [password.ts:1-87](file://lib\validation\password.ts#L1-L87)
- [PasswordField.tsx:1-114](file://components\ui\PasswordField.tsx#L1-L114)

### Client-Side Form Validation and Accessible Feedback
Both login and registration pages implement centralized validation and reusable UI components to provide consistent, accessible, real-time feedback.

- Shared validators:
  - Email validation with format checks and length constraints.
  - Name validation with minimum length and maximum length.
  - University field validation with maximum length.
- Password rule engine:
  - Configurable rules for length, uppercase, lowercase, number, and special characters.
  - evaluatePassword returns a boolean map for each rule.
  - getFailedPasswordRules and getPasswordErrorMessage support detailed feedback.
- Reusable components:
  - PasswordField renders an input with visibility toggle, optional rule checklist, and integrated FieldError.
  - FieldError renders an accessible alert paragraph tied to the input via id and aria-describedby.
  - MissingRequirements aggregates validation failures into a single status region with aria-live updates.
- Login page behavior:
  - Real-time email and password validation.
  - Shows MissingRequirements when fields are incomplete.
  - Disables submit until all requirements are met.
- Register page behavior:
  - Validates name, email, university, password, terms, cookies, and OTP when applicable.
  - Integrates PasswordField with showRules to display live rule checklist.
  - Supports two-step flow when email verification is required.

```mermaid
flowchart TD
A["User types in field"] --> B["validate*Field(value)"]
B --> C{"Has error?"}
C --> |Yes| D["Show FieldError + update aria-invalid"]
C --> |No| E["Clear error state"]
A --> F["Build missing[] array"]
F --> G["Render MissingRequirements"]
G --> H{"All missing cleared?"}
H --> |Yes| I["Enable submit"]
H --> |No| J["Disable submit"]
```

**Diagram sources**
- [form.ts:1-33](file://lib\validation\form.ts#L1-L33)
- [password.ts:1-87](file://lib\validation\password.ts#L1-L87)
- [PasswordField.tsx:1-114](file://components\ui\PasswordField.tsx#L1-L114)
- [FieldError.tsx:1-15](file://components\ui\FieldError.tsx#L1-L15)
- [MissingRequirements.tsx:1-27](file://components\ui\MissingRequirements.tsx#L1-L27)
- [page.tsx:1-189](file://app\auth\login\page.tsx#L1-L189)
- [page.tsx:1-428](file://app\auth\register\page.tsx#L1-L428)

**Section sources**
- [form.ts:1-33](file://lib\validation\form.ts#L1-L33)
- [password.ts:1-87](file://lib\validation\password.ts#L1-L87)
- [PasswordField.tsx:1-114](file://components\ui\PasswordField.tsx#L1-L114)
- [FieldError.tsx:1-15](file://components\ui\FieldError.tsx#L1-L15)
- [MissingRequirements.tsx:1-27](file://components\ui\MissingRequirements.tsx#L1-L27)
- [page.tsx:1-189](file://app\auth\login\page.tsx#L1-L189)
- [page.tsx:1-428](file://app\auth\register\page.tsx#L1-L428)

### Data Models Relevant to Authentication
The Prisma schema defines users, password reset tokens, and related relations used during authentication and account deletion.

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
PASSWORD_RESET_TOKEN {
int id PK
string email
string token UK
datetime expires
datetime createdAt
}
PUSH_SUBSCRIPTION {
int id PK
int userId FK
string endpoint UK
string p256dh
string auth
datetime createdAt
}
USER ||--o{ PASSWORD_RESET_TOKEN : "has many"
USER ||--o{ PUSH_SUBSCRIPTION : "has many"
```

**Diagram sources**
- [schema.prisma:10-26](file://prisma\schema.prisma#L10-L26)
- [schema.prisma:87-93](file://prisma\schema.prisma#L87-L93)
- [schema.prisma:95-105](file://prisma\schema.prisma#L95-L105)

**Section sources**
- [schema.prisma:10-26](file://prisma\schema.prisma#L10-L26)
- [schema.prisma:87-93](file://prisma\schema.prisma#L87-L93)
- [schema.prisma:95-105](file://prisma\schema.prisma#L95-L105)

## Dependency Analysis
Authentication components depend on each other in a layered fashion: API routes depend on services; services depend on auth libraries and external integrations; libraries depend on environment configuration. Client pages depend on shared validation utilities and UI components for consistent user experience.

```mermaid
graph LR
Routes["API Routes"] --> Services["Auth Service"]
Services --> DB["Prisma DB"]
Services --> Email["Email Service"]
Services --> Media["Media Service"]
Services --> JWT["JWT Utils"]
Services --> Password["Password Utils"]
Routes --> Session["Session Helpers"]
Routes --> Verification["Verification Utils"]
JWT --> Env["Env Config"]
Session --> Env
Verification --> Env
Email --> Env
Media --> Env
Pages["Login & Register Pages"] --> FormValidators["Form Validators"]
Pages --> PasswordRules["Password Rules"]
Pages --> PasswordField["PasswordField"]
Pages --> FieldError["FieldError"]
Pages --> MissingRequirements["MissingRequirements"]
```

**Diagram sources**
- [route.ts:1-26](file://app\api\auth\login\route.ts#L1-L26)
- [auth.service.ts:1-187](file://lib\services\auth.service.ts#L1-L187)
- [email.service.ts:1-116](file://lib\services\email.service.ts#L1-L116)
- [media.service.ts:1-187](file://lib\services\media.service.ts#L1-L187)
- [jwt.ts:1-46](file://lib\auth\jwt.ts#L1-L46)
- [session.ts:1-59](file://lib\auth\session.ts#L1-L59)
- [verification.ts:1-145](file://lib\auth\verification.ts#L1-L145)
- [env.ts:1-85](file://lib\config\env.ts#L1-L85)
- [form.ts:1-33](file://lib\validation\form.ts#L1-L33)
- [password.ts:1-87](file://lib\validation\password.ts#L1-L87)
- [PasswordField.tsx:1-114](file://components\ui\PasswordField.tsx#L1-L114)
- [FieldError.tsx:1-15](file://components\ui\FieldError.tsx#L1-L15)
- [MissingRequirements.tsx:1-27](file://components\ui\MissingRequirements.tsx#L1-L27)
- [page.tsx:1-189](file://app\auth\login\page.tsx#L1-L189)
- [page.tsx:1-428](file://app\auth\register\page.tsx#L1-L428)

**Section sources**
- [auth.service.ts:1-187](file://lib\services\auth.service.ts#L1-L187)
- [env.ts:1-85](file://lib\config\env.ts#L1-L85)

## Performance Considerations
- Use short-lived JWTs to minimize exposure window and reduce risk of token theft.
- Enforce rate limiting on sensitive endpoints to mitigate brute force attempts.
- Prefer constant-time comparisons for password checks and OTP verification.
- Batch database operations within transactions to reduce round-trips and ensure consistency.
- Avoid heavy work outside transactions; perform best-effort external deletions asynchronously after commit.
- Keep client-side validation lightweight and synchronous to avoid blocking user interactions.
- Reuse shared validation functions and UI components to reduce duplication and improve maintainability.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
- Token expiration: If clients receive unauthorized errors, check jwtExpiresInSeconds and ensure clients refresh or re-login when tokens expire.
- Session hijacking prevention: Ensure cookies are HttpOnly, Secure in production, and SameSite=Lax; avoid exposing tokens to client-side scripts.
- Brute force protection: Confirm rate limiting is enabled on login, register, reset, and delete endpoints; adjust thresholds based on traffic patterns.
- Email verification failures: Verify EMAIL_CHALLENGE_COOKIE presence and validity; ensure OTP codes match and are within TTL; confirm email service configuration.
- Password reset link invalid/expired: Ensure token hash lookup matches and token has not expired; regenerate if necessary.
- Account deletion partial failure: Check transaction logs; ensure dependent records are cleaned up; verify Cloudinary credentials for image deletion.
- Login form validation issues: Ensure email and password validators return correct messages; verify FieldError is rendered with proper id and aria-describedby; confirm MissingRequirements reflects current missing fields.
- Registration password rules not showing: Ensure PasswordField receives showRules and that evaluatePassword is called; verify PASSWORD_RULES and getPasswordErrorMessage are used consistently.
- Accessibility concerns: Confirm inputs have aria-invalid and aria-describedby set conditionally; ensure FieldError uses role="alert"; ensure MissingRequirements uses role="status" and aria-live="polite".

**Section sources**
- [jwt.ts:15-45](file://lib\auth\jwt.ts#L15-L45)
- [session.ts:36-58](file://lib\auth\session.ts#L36-L58)
- [verification.ts:65-91](file://lib\auth\verification.ts#L65-L91)
- [auth.service.ts:72-122](file://lib\services\auth.service.ts#L72-L122)
- [auth.service.ts:127-186](file://lib\services\auth.service.ts#L127-L186)
- [form.ts:1-33](file://lib\validation\form.ts#L1-L33)
- [password.ts:1-87](file://lib\validation\password.ts#L1-L87)
- [PasswordField.tsx:1-114](file://components\ui\PasswordField.tsx#L1-L114)
- [FieldError.tsx:1-15](file://components\ui\FieldError.tsx#L1-L15)
- [MissingRequirements.tsx:1-27](file://components\ui\MissingRequirements.tsx#L1-L27)
- [page.tsx:1-189](file://app\auth\login\page.tsx#L1-L189)
- [page.tsx:1-428](file://app\auth\register\page.tsx#L1-L428)

## Conclusion
UniMarket’s authentication system combines robust JWT session management, secure cookie policies, strong password practices, and comprehensive lifecycle operations including registration, login, password reset, email verification, and account deletion. Security controls such as rate limiting, constant-time comparisons, and best-effort external resource cleanup provide resilience against common threats. Proper configuration of environment variables and adherence to validation schemas ensures consistent behavior across environments. Client-side login and registration flows now leverage centralized validation and reusable UI components to deliver consistent, accessible, real-time feedback, improving usability while maintaining security.

[No sources needed since this section summarizes without analyzing specific files]