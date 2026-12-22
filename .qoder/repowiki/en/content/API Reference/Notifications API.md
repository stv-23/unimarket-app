# Notifications API

<cite>
**Referenced Files in This Document**
- [route.ts](file://app\api\notifications\subscribe\route.ts)
- [route.ts](file://app\api\notifications\unsubscribe\route.ts)
- [route.ts](file://app\api\notifications\vapid-public-key\route.ts)
- [push.service.ts](file://lib\services\push.service.ts)
- [notification.schema.ts](file://lib\validation\notification.schema.ts)
- [useNotifications.ts](file://lib\useNotifications.ts)
- [NotificationPrompt.tsx](file://components\NotificationPrompt.tsx)
- [sw.js](file://public\sw.js)
- [schema.prisma](file://prisma\schema.prisma)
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
This document provides detailed API documentation for the push notification endpoints that manage Web Push subscriptions, including subscribing users to notifications, unsubscribing from services, and retrieving VAPID public keys. It also covers browser notification setup, permission handling, background processing via a service worker, request/response formats, security considerations, and troubleshooting guidance across browsers and devices.

## Project Structure
The push notification feature is implemented with:
- Next.js App Router API routes for subscription management and key retrieval
- A validation layer using Zod schemas
- A service layer for database operations and sending push notifications
- Client-side hooks and components for permission handling and subscription lifecycle
- A service worker for background notification display and click handling
- Prisma schema for storing push subscriptions

```mermaid
graph TB
subgraph "Client"
UI["NotificationPrompt.tsx"]
Hook["useNotifications.ts"]
SW["sw.js"]
end
subgraph "API Routes"
Subscribe["/api/notifications/subscribe (POST)"]
Unsubscribe["/api/notifications/unsubscribe (DELETE)"]
PublicKey["/api/notifications/vapid-public-key (GET)"]
end
subgraph "Services"
PushService["push.service.ts"]
Validation["notification.schema.ts"]
end
subgraph "Data"
DB[("PostgreSQL")]
end
UI --> Hook
Hook --> PublicKey
Hook --> Subscribe
Hook --> Unsubscribe
Hook --> SW
Subscribe --> Validation
Subscribe --> PushService
Unsubscribe --> PushService
PublicKey --> PushService
PushService --> DB
```

**Diagram sources**
- [route.ts:7-22](file://app\api\notifications\subscribe\route.ts#L7-L22)
- [route.ts:7-17](file://app\api\notifications\unsubscribe\route.ts#L7-L17)
- [route.ts:4-11](file://app\api\notifications\vapid-public-key\route.ts#L4-L11)
- [push.service.ts:19-45](file://lib\services\push.service.ts#L19-L45)
- [notification.schema.ts:1-21](file://lib\validation\notification.schema.ts#L1-L21)
- [useNotifications.ts:67-114](file://lib\useNotifications.ts#L67-L114)
- [sw.js:11-32](file://public\sw.js#L11-L32)

**Section sources**
- [route.ts:7-22](file://app\api\notifications\subscribe\route.ts#L7-L22)
- [route.ts:7-17](file://app\api\notifications\unsubscribe\route.ts#L7-L17)
- [route.ts:4-11](file://app\api\notifications\vapid-public-key\route.ts#L4-L11)
- [push.service.ts:19-45](file://lib\services\push.service.ts#L19-L45)
- [notification.schema.ts:1-21](file://lib\validation\notification.schema.ts#L1-L21)
- [useNotifications.ts:67-114](file://lib\useNotifications.ts#L67-L114)
- [sw.js:11-32](file://public\sw.js#L11-L32)

## Core Components
- API Routes
  - POST /api/notifications/subscribe: Validates and stores a client push subscription for an authenticated user.
  - DELETE /api/notifications/unsubscribe: Removes a specific subscription endpoint for an authenticated user.
  - GET /api/notifications/vapid-public-key: Returns the configured VAPID public key used by clients to subscribe.
- Validation Schemas
  - Enforce HTTPS endpoints and minimum key lengths for p256dh and auth fields.
- Service Layer
  - getPublicVapidKey: Retrieves the VAPID public key or throws if not configured.
  - subscribeUserToPush: Upserts a subscription record per endpoint.
  - unsubscribeUserFromPush: Deletes matching subscription records.
  - sendPushNotification: Sends a push message and returns false when the subscription is expired/gone.
  - notifyUsersOfNewMessage and notifyUserPushEvent: Helpers to broadcast messages to multiple subscriptions.
- Client Integration
  - useNotifications hook: Handles permission requests, service worker registration, subscription creation, and server sync.
  - NotificationPrompt component: Presents a prompt to enable notifications and persists dismissal state.
- Background Processing
  - sw.js: Receives push events, displays notifications, and handles clicks to navigate within existing windows or open new ones.

**Section sources**
- [route.ts:7-22](file://app\api\notifications\subscribe\route.ts#L7-L22)
- [route.ts:7-17](file://app\api\notifications\unsubscribe\route.ts#L7-L17)
- [route.ts:4-11](file://app\api\notifications\vapid-public-key\route.ts#L4-L11)
- [notification.schema.ts:1-21](file://lib\validation\notification.schema.ts#L1-L21)
- [push.service.ts:19-178](file://lib\services\push.service.ts#L19-L178)
- [useNotifications.ts:67-114](file://lib\useNotifications.ts#L67-L114)
- [NotificationPrompt.tsx:13-42](file://components\NotificationPrompt.tsx#L13-L42)
- [sw.js:11-59](file://public\sw.js#L11-L59)

## Architecture Overview
The flow begins on the client with permission prompts and service worker registration. The client fetches the VAPID public key, creates a push subscription, and sends it to the backend. The backend validates the payload, upserts the subscription into the database, and responds with a success message. When sending notifications, the service layer uses web-push to deliver payloads; invalid subscriptions are pruned automatically.

```mermaid
sequenceDiagram
participant Browser as "Browser"
participant Client as "useNotifications.ts"
participant API as "API Routes"
participant Service as "push.service.ts"
participant DB as "PostgreSQL"
participant SW as "sw.js"
Browser->>Client : Request permission
Client->>Client : Check support & permission
Client->>API : GET /api/notifications/vapid-public-key
API-->>Client : { publicKey }
Client->>SW : Register service worker
Client->>SW : Create push subscription
Client->>API : POST /api/notifications/subscribe { subscription }
API->>Service : subscribeUserToPush(userId, subscription)
Service->>DB : Upsert PushSubscription
DB-->>Service : Success
Service-->>API : { status }
API-->>Client : { message }
Note over Service,DB : Later, when sending notifications
Service->>DB : Find subscriptions by userId
Service->>SW : web-push.sendNotification(subscription, payload)
SW-->>Browser : showNotification(title, options)
```

**Diagram sources**
- [useNotifications.ts:67-114](file://lib\useNotifications.ts#L67-L114)
- [route.ts:4-11](file://app\api\notifications\vapid-public-key\route.ts#L4-L11)
- [route.ts:7-22](file://app\api\notifications\subscribe\route.ts#L7-L22)
- [push.service.ts:47-77](file://lib\services\push.service.ts#L47-L77)
- [sw.js:11-32](file://public\sw.js#L11-L32)

## Detailed Component Analysis

### API: POST /api/notifications/subscribe
- Purpose: Store or update a push subscription for the authenticated user.
- Authentication: Requires an authenticated session.
- Request
  - Method: POST
  - Content-Type: application/json
  - Body:
    - subscription.endpoint: string (must be HTTPS URL)
    - subscription.keys.p256dh: string (min length enforced)
    - subscription.keys.auth: string (min length enforced)
- Response
  - Success: JSON object with a message indicating created or updated status.
  - Error: Standardized error response with HTTP status and error details.
- Validation: Endpoint must be HTTPS; keys must meet minimum lengths.
- Behavior: If an existing endpoint exists, update keys and userId; otherwise create a new record.

```mermaid
flowchart TD
Start(["POST /api/notifications/subscribe"]) --> Auth["Require authentication"]
Auth --> Parse["Parse and validate body"]
Parse --> Valid{"Valid?"}
Valid --> |No| Err["Return validation error"]
Valid --> |Yes| Upsert["Upsert PushSubscription"]
Upsert --> Ok["Return success message"]
```

**Diagram sources**
- [route.ts:7-22](file://app\api\notifications\subscribe\route.ts#L7-L22)
- [notification.schema.ts:3-16](file://lib\validation\notification.schema.ts#L3-L16)
- [push.service.ts:47-77](file://lib\services\push.service.ts#L47-L77)

**Section sources**
- [route.ts:7-22](file://app\api\notifications\subscribe\route.ts#L7-L22)
- [notification.schema.ts:3-16](file://lib\validation\notification.schema.ts#L3-L16)
- [push.service.ts:47-77](file://lib\services\push.service.ts#L47-L77)

### API: DELETE /api/notifications/unsubscribe
- Purpose: Remove a specific subscription endpoint for the authenticated user.
- Authentication: Requires an authenticated session.
- Request
  - Method: DELETE
  - Content-Type: application/json
  - Body:
    - endpoint: string (URL format)
- Response
  - Success: JSON object with a message indicating deletion.
  - Error: Standardized error response with HTTP status and error details.
- Behavior: Deletes all subscription records matching the user and endpoint.

```mermaid
flowchart TD
Start(["DELETE /api/notifications/unsubscribe"]) --> Auth["Require authentication"]
Auth --> Parse["Parse and validate body"]
Parse --> Valid{"Valid?"}
Valid --> |No| Err["Return validation error"]
Valid --> |Yes| Delete["Delete matching PushSubscription(s)"]
Delete --> Ok["Return success message"]
```

**Diagram sources**
- [route.ts:7-17](file://app\api\notifications\unsubscribe\route.ts#L7-L17)
- [notification.schema.ts:18-20](file://lib\validation\notification.schema.ts#L18-L20)
- [push.service.ts:79-83](file://lib\services\push.service.ts#L79-L83)

**Section sources**
- [route.ts:7-17](file://app\api\notifications\unsubscribe\route.ts#L7-L17)
- [notification.schema.ts:18-20](file://lib\validation\notification.schema.ts#L18-L20)
- [push.service.ts:79-83](file://lib\services\push.service.ts#L79-L83)

### API: GET /api/notifications/vapid-public-key
- Purpose: Provide the VAPID public key required by the browser’s PushManager.
- Authentication: Not required.
- Request
  - Method: GET
- Response
  - Success: JSON object containing publicKey.
  - Error: Standardized error response if VAPID is not configured.
- Behavior: Throws a service unavailable error when VAPID configuration is missing.

```mermaid
flowchart TD
Start(["GET /api/notifications/vapid-public-key"]) --> GetKey["Get VAPID public key"]
GetKey --> Configured{"Configured?"}
Configured --> |No| Err["Return 503 SERVICE_UNAVAILABLE"]
Configured --> |Yes| Ok["Return { publicKey }"]
```

**Diagram sources**
- [route.ts:4-11](file://app\api\notifications\vapid-public-key\route.ts#L4-L11)
- [push.service.ts:39-45](file://lib\services\push.service.ts#L39-L45)

**Section sources**
- [route.ts:4-11](file://app\api\notifications\vapid-public-key\route.ts#L4-L11)
- [push.service.ts:39-45](file://lib\services\push.service.ts#L39-L45)

### Client-Side Setup and Permission Handling
- useNotifications hook
  - Checks browser support for notifications and service workers.
  - Requests permission and subscribes if granted.
  - Registers the service worker at /sw.js.
  - Fetches the VAPID public key and creates a push subscription with userVisibleOnly set to true.
  - Sends the subscription to the backend and updates local state.
  - Provides methods to subscribe and unsubscribe, including removing the server record.
- NotificationPrompt component
  - Displays a prompt when permissions are default and not dismissed.
  - Persists dismissal in localStorage and prevents repeated prompts.

```mermaid
sequenceDiagram
participant UI as "NotificationPrompt.tsx"
participant Hook as "useNotifications.ts"
participant SW as "sw.js"
participant API as "API Routes"
UI->>Hook : requestPermission()
Hook->>Hook : Check support & permission
Hook->>API : GET /api/notifications/vapid-public-key
API-->>Hook : { publicKey }
Hook->>SW : Register service worker
Hook->>SW : Create push subscription
Hook->>API : POST /api/notifications/subscribe { subscription }
API-->>Hook : { message }
Hook-->>UI : Update isSubscribed state
```

**Diagram sources**
- [useNotifications.ts:43-114](file://lib\useNotifications.ts#L43-L114)
- [NotificationPrompt.tsx:27-42](file://components\NotificationPrompt.tsx#L27-L42)
- [route.ts:4-11](file://app\api\notifications\vapid-public-key\route.ts#L4-L11)
- [route.ts:7-22](file://app\api\notifications\subscribe\route.ts#L7-L22)

**Section sources**
- [useNotifications.ts:43-114](file://lib\useNotifications.ts#L43-L114)
- [NotificationPrompt.tsx:27-42](file://components\NotificationPrompt.tsx#L27-L42)

### Background Processing with Service Worker
- sw.js
  - Installs and activates quickly.
  - Listens for push events, parses JSON data, and shows a notification with optional icon, badge, vibration, and tag.
  - On notificationclick, closes the notification and focuses or navigates an existing window to the provided URL, or opens a new window if none exists.

```mermaid
flowchart TD
Push(["Push event received"]) --> Parse["Parse JSON data"]
Parse --> Options["Build notification options"]
Options --> Show["showNotification(title, options)"]
Click(["Notification clicked"]) --> Close["Close notification"]
Close --> Focus["Focus existing client or navigate"]
Focus --> OpenWindow{"Existing client found?"}
OpenWindow --> |Yes| Navigate["Navigate to url"]
OpenWindow --> |No| NewWindow["Open new window"]
```

**Diagram sources**
- [sw.js:11-59](file://public\sw.js#L11-L59)

**Section sources**
- [sw.js:11-59](file://public\sw.js#L11-L59)

### Data Model and Storage
- PushSubscription model
  - Fields include id, userId, endpoint (unique), p256dh, auth, createdAt.
  - Indexed by userId for efficient lookup during notification broadcasts.
  - Cascade delete on user removal.

```mermaid
erDiagram
USER {
int id PK
string email UK
string name
}
PUSH_SUBSCRIPTION {
int id PK
int userId FK
string endpoint UK
string p256dh
string auth
datetime createdAt
}
USER ||--o{ PUSH_SUBSCRIPTION : "has many"
```

**Diagram sources**
- [schema.prisma:95-105](file://prisma\schema.prisma#L95-L105)

**Section sources**
- [schema.prisma:95-105](file://prisma\schema.prisma#L95-L105)

## Dependency Analysis
- API routes depend on:
  - Authentication helpers
  - JSON parsing and validation
  - Service layer functions for push operations
- Service layer depends on:
  - Environment configuration for VAPID
  - Prisma client for database access
  - web-push library for delivery
- Client integration depends on:
  - Browser APIs (Notification, ServiceWorker, PushManager)
  - API endpoints for key retrieval and subscription management

```mermaid
graph LR
SubscribeRoute["subscribe route.ts"] --> Validation["notification.schema.ts"]
SubscribeRoute --> PushService["push.service.ts"]
UnsubscribeRoute["unsubscribe route.ts"] --> PushService
PublicKeyRoute["vapid-public-key route.ts"] --> PushService
UseNotifications["useNotifications.ts"] --> PublicKeyRoute
UseNotifications --> SubscribeRoute
UseNotifications --> UnsubscribeRoute
PushService --> DB[("PostgreSQL")]
PushService --> WebPush["web-push"]
```

**Diagram sources**
- [route.ts:7-22](file://app\api\notifications\subscribe\route.ts#L7-L22)
- [route.ts:7-17](file://app\api\notifications\unsubscribe\route.ts#L7-L17)
- [route.ts:4-11](file://app\api\notifications\vapid-public-key\route.ts#L4-L11)
- [notification.schema.ts:1-21](file://lib\validation\notification.schema.ts#L1-L21)
- [push.service.ts:1-178](file://lib\services\push.service.ts#L1-L178)
- [useNotifications.ts:67-114](file://lib\useNotifications.ts#L67-L114)

**Section sources**
- [route.ts:7-22](file://app\api\notifications\subscribe\route.ts#L7-L22)
- [route.ts:7-17](file://app\api\notifications\unsubscribe\route.ts#L7-L17)
- [route.ts:4-11](file://app\api\notifications\vapid-public-key\route.ts#L4-L11)
- [notification.schema.ts:1-21](file://lib\validation\notification.schema.ts#L1-L21)
- [push.service.ts:1-178](file://lib\services\push.service.ts#L1-L178)
- [useNotifications.ts:67-114](file://lib\useNotifications.ts#L67-L114)

## Performance Considerations
- Subscription upserts are keyed by endpoint, minimizing duplicate writes.
- Notification broadcasting uses Promise.allSettled to avoid blocking on individual failures.
- Expired or gone subscriptions (HTTP 404/410) are pruned automatically after failed deliveries.
- Truncating long message bodies reduces payload size and improves rendering performance.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- Permissions denied or default
  - Ensure the prompt appears only when permission is default and not dismissed.
  - Verify that requestPermission is called in response to a user gesture.
- Service worker registration fails
  - Confirm the service worker path (/sw.js) is accessible and served over HTTPS.
  - Check browser console for registration errors and ensure scope is correct.
- Subscription save fails
  - Validate that the endpoint is HTTPS and keys meet minimum lengths.
  - Inspect server logs for validation errors and database constraints.
- Notifications not showing
  - Verify push event handler in sw.js and that data.json is valid.
  - Ensure icon/badge paths exist and are reachable.
- Key rotation
  - Rotate VAPID keys by updating environment variables and redeploying.
  - Clients will fetch the new public key on next subscription attempt.
- CORS and security
  - Ensure API routes enforce authentication where required.
  - Validate all incoming payloads using the defined schemas.
  - Restrict origins if necessary via your hosting platform or reverse proxy.

**Section sources**
- [NotificationPrompt.tsx:27-42](file://components\NotificationPrompt.tsx#L27-L42)
- [useNotifications.ts:43-114](file://lib\useNotifications.ts#L43-L114)
- [notification.schema.ts:3-20](file://lib\validation\notification.schema.ts#L3-L20)
- [sw.js:11-59](file://public\sw.js#L11-L59)
- [push.service.ts:39-45](file://lib\services\push.service.ts#L39-L45)

## Conclusion
The Notifications API provides a secure and robust foundation for Web Push subscriptions. It enforces input validation, manages subscription lifecycles, and integrates seamlessly with browser APIs and service workers. By following the documented request/response formats and security practices, developers can implement reliable cross-browser notification experiences while maintaining performance and safety.

[No sources needed since this section summarizes without analyzing specific files]