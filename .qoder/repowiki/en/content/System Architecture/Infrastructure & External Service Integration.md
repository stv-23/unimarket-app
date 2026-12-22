# Infrastructure & External Service Integration

<cite>
**Referenced Files in This Document**
- [env.ts](file://lib/config/env.ts)
- [env.example](file://env.example)
- [media.service.ts](file://lib/services/media.service.ts)
- [email.service.ts](file://lib/services/email.service.ts)
- [push.service.ts](file://lib/services/push.service.ts)
- [prisma.ts](file://lib/prisma.ts)
- [rate-limit.ts](file://lib/http/rate-limit.ts)
- [errors.ts](file://lib/http/errors.ts)
- [upload/profile-picture/route.ts](file://app/api/upload/profile-picture/route.ts)
- [send-code/route.ts](file://app/api/auth/send-code/route.ts)
- [subscribe/route.ts](file://app/api/notiﬁcations/subscribe/route.ts)
- [unsubscribe/route.ts](file://app/api/notiﬁcations/unsubscribe/route.ts)
- [vapid-public-key/route.ts](file://app/api/notiﬁcations/vapid-public-key/route.ts)
- [useNotifications.ts](file://lib/useNotifications.ts)
- [auth.service.ts](file://lib/services/auth.service.ts)
- [package.json](file://package.json)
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
This document explains how Unimarket integrates with external infrastructure and services: environment configuration, Cloudinary media uploads, Resend email delivery, Web Push notifications, and the Prisma client for PostgreSQL. It focuses on typed environment access with fail-closed behavior, MIME type and magic bytes validation, VAPID configuration, subscription management, health checks, fallbacks, scaling considerations, and monitoring strategies for third-party dependencies.

## Project Structure
The integration layer is organized around a central environment configuration module and service modules that encapsulate each external dependency. API routes orchestrate requests through these services while applying rate limiting and consistent error handling.

```mermaid
graph TB
subgraph "Configuration"
ENV["lib/config/env.ts"]
end
subgraph "Services"
MEDIA["lib/services/media.service.ts"]
EMAIL["lib/services/email.service.ts"]
PUSH["lib/services/push.service.ts"]
PRISMA["lib/prisma.ts"]
end
subgraph "API Routes"
UPLOAD["app/api/upload/profile-picture/route.ts"]
SENDCODE["app/api/auth/send-code/route.ts"]
SUBSCRIBE["app/api/notifications/subscribe/route.ts"]
UNSUBSCRIBE["app/api/notifications/unsubscribe/route.ts"]
VAPID["app/api/notifications/vapid-public-key/route.ts"]
end
ENV --> MEDIA
ENV --> EMAIL
ENV --> PUSH
PRISMA --> PUSH
UPLOAD --> MEDIA
SENDCODE --> EMAIL
SUBSCRIBE --> PUSH
UNSUBSCRIBE --> PUSH
VAPID --> PUSH
```

**Diagram sources**
- [env.ts:1-85](file://lib/config/env.ts#L1-L85)
- [media.service.ts:1-186](file://lib/services/media.service.ts#L1-L186)
- [email.service.ts:1-50](file://lib/services/email.service.ts#L1-L50)
- [push.service.ts:1-160](file://lib/services/push.service.ts#L1-L160)
- [prisma.ts:1-18](file://lib/prisma.ts#L1-L18)
- [upload/profile-picture/route.ts:1-25](file://app/api/upload/profile-picture/route.ts#L1-L25)
- [send-code/route.ts:1-29](file://app/api/auth/send-code/route.ts#L1-L29)
- [subscribe/route.ts:1-23](file://app/api/notiﬁcations/subscribe/route.ts#L1-L23)
- [unsubscribe/route.ts:1-18](file://app/api/notiﬁcations/unsubscribe/route.ts#L1-L18)
- [vapid-public-key/route.ts:1-11](file://app/api/notiﬁcations/vapid-public-key/route.ts#L1-L11)

**Section sources**
- [env.ts:1-85](file://lib/config/env.ts#L1-L85)
- [env.example:1-40](file://env.example#L1-L40)

## Core Components
- Typed environment access with explicit failure for critical secrets and safe optional values.
- Cloudinary integration with strict MIME and magic bytes validation.
- Resend email service for verification and password reset flows.
- Web Push integration with VAPID configuration and subscription lifecycle management.
- Singleton Prisma client with environment-aware logging and connection reuse.

**Section sources**
- [env.ts:1-85](file://lib/config/env.ts#L1-L85)
- [media.service.ts:1-186](file://lib/services/media.service.ts#L1-L186)
- [email.service.ts:1-50](file://lib/services/email.service.ts#L1-L50)
- [push.service.ts:1-160](file://lib/services/push.service.ts#L1-L160)
- [prisma.ts:1-18](file://lib/prisma.ts#L1-L18)

## Architecture Overview
Unimarket’s integration architecture follows a clear separation between configuration, services, and API routes. Services are stateless where possible, rely on typed environment variables, and return typed errors. API routes enforce authentication, input validation, and rate limiting before delegating to services.

```mermaid
sequenceDiagram
participant Client as "Client"
participant Route as "API Route"
participant Env as "Environment Config"
participant Service as "Service Layer"
participant DB as "PostgreSQL (Prisma)"
participant Ext as "External Service"
Client->>Route : HTTP Request
Route->>Env : Read typed config
Route->>Service : Call domain method
Service->>DB : Query/Update via Prisma
Service->>Ext : Call Cloudinary / Resend / Web Push
Ext-->>Service : Result or Error
Service-->>Route : Domain result or AppError
Route-->>Client : JSON Response
```

**Diagram sources**
- [env.ts:1-85](file://lib/config/env.ts#L1-L85)
- [media.service.ts:1-186](file://lib/services/media.service.ts#L1-L186)
- [email.service.ts:1-50](file://lib/services/email.service.ts#L1-L50)
- [push.service.ts:1-160](file://lib/services/push.service.ts#L1-L160)
- [prisma.ts:1-18](file://lib/prisma.ts#L1-L18)

## Detailed Component Analysis

### Environment Configuration and Fail-Closed Secrets
- Centralized accessors provide typed values and boolean flags indicating whether optional integrations are configured.
- Critical secrets such as JWT_SECRET are required at startup; missing values throw immediately to prevent unsafe operation.
- Optional integrations (Cloudinary, Resend, VAPID, Upstash Redis) expose an `isConfigured` flag consumed by services to short-circuit or degrade gracefully.

```mermaid
flowchart TD
Start(["Process start"]) --> CheckJWT["Check JWT_SECRET present"]
CheckJWT --> |Missing| Throw["Throw startup error"]
CheckJWT --> |Present| LoadOptional["Load optional configs<br/>Cloudinary, Resend, VAPID, Redis"]
LoadOptional --> Flags["Expose isConfigured flags"]
Flags --> End(["Ready"])
```

**Diagram sources**
- [env.ts:1-85](file://lib/config/env.ts#L1-L85)

**Section sources**
- [env.ts:1-85](file://lib/config/env.ts#L1-L85)
- [env.example:1-40](file://env.example#L1-L40)

### Cloudinary Media Uploads with MIME and Magic Bytes Validation
- The upload route enforces per-route rate limiting, requires authentication, reads form data, and delegates to the media service.
- The media service validates file presence, size, MIME type, and inspects magic bytes to reject spoofed files.
- On success, it returns a URL; deletion helpers safely attempt orphan cleanup without breaking database operations.

```mermaid
sequenceDiagram
participant Client as "Client"
participant Route as "POST /api/upload/profile-picture"
participant RL as "Rate Limiter"
participant Auth as "Auth"
participant Media as "media.service.ts"
participant Cloud as "Cloudinary"
Client->>Route : FormData(image)
Route->>RL : Enforce limit
Route->>Auth : Require session
Route->>Media : uploadProfilePicture(file)
Media->>Media : Validate MIME + size + magic bytes
Media->>Cloud : Upload image
Cloud-->>Media : {url}
Media-->>Route : url
Route-->>Client : {url}
```

**Diagram sources**
- [upload/profile-picture/route.ts:1-25](file://app/api/upload/profile-picture/route.ts#L1-L25)
- [media.service.ts:1-186](file://lib/services/media.service.ts#L1-L186)

**Section sources**
- [upload/profile-picture/route.ts:1-25](file://app/api/upload/profile-picture/route.ts#L1-L25)
- [media.service.ts:1-186](file://lib/services/media.service.ts#L1-L186)

### Resend Email Integration for Verification and Password Reset
- The email service constructs a Resend client only when configured; otherwise, it fails fast with a service-unavailable error.
- Verification code emails escape user-supplied content to prevent injection.
- Password reset flow generates a secure token, stores a hashed version, and sends a reset link built from the application base URL.

```mermaid
sequenceDiagram
participant Client as "Client"
participant SendCode as "POST /api/auth/send-code"
participant Email as "email.service.ts"
participant Resend as "Resend API"
Client->>SendCode : {email}
SendCode->>Email : sendVerificationCodeEmail(email, code)
Email->>Resend : Send email
Resend-->>Email : {error?}
Email-->>SendCode : void or throws
SendCode-->>Client : {success, cookie}
```

**Diagram sources**
- [send-code/route.ts:1-29](file://app/api/auth/send-code/route.ts#L1-L29)
- [email.service.ts:1-50](file://lib/services/email.service.ts#L1-L50)

**Section sources**
- [email.service.ts:1-50](file://lib/services/email.service.ts#L1-L50)
- [send-code/route.ts:1-29](file://app/api/auth/send-code/route.ts#L1-L29)
- [auth.service.ts:76-122](file://lib/services/auth.service.ts#L76-L122)

### Web Push API Integration with VAPID and Subscription Management
- The push service lazily configures VAPID once keys are available and exposes a public key endpoint for clients.
- Clients subscribe via the browser PushManager, retrieve the server public key, and persist their subscription.
- Notifications are sent using web-push; expired subscriptions are pruned automatically.

```mermaid
sequenceDiagram
participant Browser as "Browser"
participant VAPID as "GET /api/notifications/vapid-public-key"
participant Subscribe as "POST /api/notifications/subscribe"
participant PushSvc as "push.service.ts"
participant DB as "PostgreSQL"
participant WebPush as "web-push"
Browser->>VAPID : Get publicKey
VAPID-->>Browser : {publicKey}
Browser->>Subscribe : {subscription}
Subscribe->>PushSvc : subscribeUserToPush(userId, subscription)
PushSvc->>DB : Upsert pushSubscription
DB-->>PushSvc : ok
PushSvc-->>Subscribe : {status}
Subscribe-->>Browser : ok
Note over PushSvc,WebPush : notifyUsersOfNewMessage() uses sendPushNotification()<br/>and prunes invalid endpoints
```

**Diagram sources**
- [vapid-public-key/route.ts:1-11](file://app/api/notiﬁcations/vapid-public-key/route.ts#L1-L11)
- [subscribe/route.ts:1-23](file://app/api/notiﬁcations/subscribe/route.ts#L1-L23)
- [push.service.ts:1-160](file://lib/services/push.service.ts#L1-L160)

**Section sources**
- [push.service.ts:1-160](file://lib/services/push.service.ts#L1-L160)
- [subscribe/route.ts:1-23](file://app/api/notiﬁcations/subscribe/route.ts#L1-L23)
- [unsubscribe/route.ts:1-18](file://app/api/notiﬁcations/unsubscribe/route.ts#L1-L18)
- [useNotifications.ts:82-125](file://lib/useNotifications.ts#L82-L125)

### Singleton Prisma Client with Environment-Aware Logging and PostgreSQL Connection Management
- A single PrismaClient instance is reused across the process to avoid connection pool exhaustion during development.
- Query logging is restricted to non-production environments to avoid leaking sensitive payloads.
- Production deployments should ensure proper connection pooling and environment variables for PostgreSQL.

```mermaid
flowchart TD
Init(["Module load"]) --> Create["Create PrismaClient"]
Create --> Log["Set log levels by NODE_ENV"]
Log --> Dev{"NODE_ENV == development?"}
Dev --> |Yes| Cache["Attach to globalThis.prisma"]
Dev --> |No| Skip["Keep process-scoped singleton"]
Cache --> Ready(["Ready"])
Skip --> Ready
```

**Diagram sources**
- [prisma.ts:1-18](file://lib/prisma.ts#L1-L18)

**Section sources**
- [prisma.ts:1-18](file://lib/prisma.ts#L1-L18)

### Rate Limiting and Fallback Mechanisms
- In-memory sliding-window limiter protects sensitive routes and scales to distributed mode via Upstash Redis REST when configured.
- If Redis is unavailable or misconfigured, the system falls back to the in-memory limiter without failing the request.

```mermaid
flowchart TD
Start(["Request"]) --> CheckRedis["Upstash Redis configured?"]
CheckRedis --> |No| Mem["Use in-memory limiter"]
CheckRedis --> |Yes| TryRedis["Call Redis pipeline"]
TryRedis --> Ok{"HTTP OK?"}
Ok --> |No| Mem
Ok --> Parse["Parse results and TTL"]
Parse --> Limit{"Exceeded?"}
Limit --> |Yes| Reject["Throw RateLimitError"]
Limit --> |No| Allow["Allow request"]
Mem --> Allow
```

**Diagram sources**
- [rate-limit.ts:1-126](file://lib/http/rate-limit.ts#L1-L126)

**Section sources**
- [rate-limit.ts:1-126](file://lib/http/rate-limit.ts#L1-L126)

## Dependency Analysis
Third-party integrations depend on typed environment configuration and return typed errors for consistent handling.

```mermaid
graph LR
ENV["lib/config/env.ts"] --> MEDIA["lib/services/media.service.ts"]
ENV --> EMAIL["lib/services/email.service.ts"]
ENV --> PUSH["lib/services/push.service.ts"]
PRISMA["lib/prisma.ts"] --> PUSH
ERRORS["lib/http/errors.ts"] --> MEDIA
ERRORS --> EMAIL
ERRORS --> PUSH
```

**Diagram sources**
- [env.ts:1-85](file://lib/config/env.ts#L1-L85)
- [media.service.ts:1-186](file://lib/services/media.service.ts#L1-L186)
- [email.service.ts:1-50](file://lib/services/email.service.ts#L1-L50)
- [push.service.ts:1-160](file://lib/services/push.service.ts#L1-L160)
- [prisma.ts:1-18](file://lib/prisma.ts#L1-L18)
- [errors.ts:1-56](file://lib/http/errors.ts#L1-L56)

**Section sources**
- [env.ts:1-85](file://lib/config/env.ts#L1-L85)
- [errors.ts:1-56](file://lib/http/errors.ts#L1-L56)

## Performance Considerations
- Prisma singleton reduces connection overhead; ensure production connection pools are sized appropriately for your workload.
- Cloudinary uploads validate early to fail fast on invalid inputs, minimizing network calls.
- Push notification sending uses Promise.allSettled to avoid blocking on individual failures and prunes invalid endpoints.
- Rate limiting uses in-memory sliding windows by default and can scale to Redis-backed counters for multi-instance deployments.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
- Missing critical environment variables cause immediate startup failures; verify all required secrets are set.
- If Cloudinary is not configured, upload endpoints will fail with a service-unavailable error; confirm all three Cloudinary fields are present.
- If Resend is not configured, email endpoints will fail with a service-unavailable error; confirm the API key and sender address.
- If VAPID keys are missing, the public key endpoint and push sending will fail or skip; ensure both public and private keys are set.
- For push notifications, check for 404/410 responses from the push provider and prune stale subscriptions.
- For rate limiting, inspect retry-after headers and consider enabling Upstash Redis for distributed limits.

**Section sources**
- [env.ts:1-85](file://lib/config/env.ts#L1-L85)
- [media.service.ts:1-186](file://lib/services/media.service.ts#L1-L186)
- [email.service.ts:1-50](file://lib/services/email.service.ts#L1-L50)
- [push.service.ts:1-160](file://lib/services/push.service.ts#L1-L160)
- [rate-limit.ts:1-126](file://lib/http/rate-limit.ts#L1-L126)

## Conclusion
Unimarket’s infrastructure layer emphasizes fail-closed configuration, strict input validation, and graceful degradation for optional services. By centralizing environment access, validating media at multiple layers, and managing push subscriptions with automatic pruning, the system remains robust under varying conditions. For production, enable distributed rate limiting, monitor third-party service health, and tune connection pools for PostgreSQL and external APIs.

[No sources needed since this section summarizes without analyzing specific files]