# Push Notification Service

<cite>
**Referenced Files in This Document**
- [useNotifications.ts](file://lib/useNotifications.ts)
- [NotificationPrompt.tsx](file://components/NotificationPrompt.tsx)
- [ServiceWorkerRegister.tsx](file://components/ServiceWorkerRegister.tsx)
- [sw.js](file://public/sw.js)
- [subscribe route](file://app/api/notifications/subscribe/route.ts)
- [unsubscribe route](file://app/api/notifications/unsubscribe/route.ts)
- [vapid-public-key route](file://app/api/notifications/vapid-public-key/route.ts)
- [notification.schema.ts](file://lib/validation/notification.schema.ts)
- [env.ts](file://lib/config/env.ts)
- [schema.prisma](file://prisma/schema.prisma)
- [push.service.ts](file://lib/services/push.service.ts)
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
This document explains the Unimarket push notification service, focusing on Web Push API integration and browser notifications. It covers subscription management (VAPID configuration, client registration, and storage), notification delivery (payload formatting, priority handling, and retry behavior), permission handling, service worker integration for background processing, cross-browser compatibility, limits, battery optimization, and troubleshooting guidance.

**Updated** Documentation now reflects the current implementation status where the PushSubscription database model remains active but requires review for potential re-implementation or removal from feature lists.

## Project Structure
The push notification feature spans client hooks, UI prompts, Next.js API routes, a server-side service layer, validation schemas, environment configuration, and database schema.

```mermaid
graph TB
subgraph "Client"
NP["NotificationPrompt.tsx"]
UN["useNotifications.ts"]
SWR["ServiceWorkerRegister.tsx"]
end
subgraph "Public Assets"
SW["public/sw.js"]
end
subgraph "API Routes"
R_SUB["api/notifications/subscribe"]
R_UNSUB["api/notifications/unsubscribe"]
R_VAPID["api/notifications/vapid-public-key"]
end
subgraph "Server Services"
PS["lib/services/push.service.ts"]
VS["lib/validation/notification.schema.ts"]
EV["lib/config/env.ts"]
end
subgraph "Database"
PR["Prisma schema + migration"]
end
NP --> UN
UN --> R_VAPID
UN --> R_SUB
UN --> R_UNSUB
SWR --> SW
R_SUB --> PS
R_UNSUB --> PS
R_VAPID --> PS
PS --> EV
PS --> PR
SW --> |"Push events"| PS
```

**Diagram sources**
- [NotificationPrompt.tsx:1-89](file://components/NotificationPrompt.tsx#L1-L89)
- [useNotifications.ts:1-158](file://lib/useNotifications.ts#L1-L158)
- [ServiceWorkerRegister.tsx:1-43](file://components/ServiceWorkerRegister.tsx#L1-L43)
- [sw.js:1-172](file://public/sw.js#L1-L172)
- [subscribe route:1-22](file://app/api/notifications/subscribe/route.ts#L1-L22)
- [unsubscribe route:1-18](file://app/api/notifications/unsubscribe/route.ts#L1-L18)
- [vapid-public-key route:1-12](file://app/api/notifications/vapid-public-key/route.ts#L1-L12)
- [push.service.ts:1-177](file://lib/services/push.service.ts#L1-L177)
- [notification.schema.ts:1-20](file://lib/validation/notification.schema.ts#L1-L20)
- [env.ts:97-107](file://lib/config/env.ts#L97-L107)
- [schema.prisma:95-105](file://prisma/schema.prisma#L95-L105)

**Section sources**
- [NotificationPrompt.tsx:1-89](file://components/NotificationPrompt.tsx#L1-L89)
- [useNotifications.ts:1-158](file://lib/useNotifications.ts#L1-L158)
- [ServiceWorkerRegister.tsx:1-43](file://components/ServiceWorkerRegister.tsx#L1-L43)
- [sw.js:1-172](file://public/sw.js#L1-L172)
- [subscribe route:1-22](file://app/api/notifications/subscribe/route.ts#L1-L22)
- [unsubscribe route:1-18](file://app/api/notifications/unsubscribe/route.ts#L1-L18)
- [vapid-public-key route:1-12](file://app/api/notifications/vapid-public-key/route.ts#L1-L12)
- [push.service.ts:1-177](file://lib/services/push.service.ts#L1-L177)
- [notification.schema.ts:1-20](file://lib/validation/notification.schema.ts#L1-L20)
- [env.ts:97-107](file://lib/config/env.ts#L97-L107)
- [schema.prisma:95-105](file://prisma/schema.prisma#L95-L105)

## Core Components
- Client hook for permissions, subscription state, and lifecycle: useNotifications
- UI prompt to request permission and subscribe: NotificationPrompt
- Service worker for background push handling and click routing: public/sw.js
- Server-side push service with VAPID, DB persistence, and sending utilities: lib/services/push.service.ts
- Validation schemas for subscription payloads: lib/validation/notification.schema.ts
- Environment configuration for VAPID keys: lib/config/env.ts
- Database model and migration for subscriptions: prisma/schema.prisma

Key responsibilities:
- Permission handling and subscription CRUD via API routes
- VAPID key provisioning from server to client
- Secure storage of endpoint and keys in the database
- Sending notifications with payload shaping and cleanup of invalid endpoints

**Section sources**
- [useNotifications.ts:1-158](file://lib/useNotifications.ts#L1-L158)
- [NotificationPrompt.tsx:1-89](file://components/NotificationPrompt.tsx#L1-L89)
- [sw.js:1-172](file://public/sw.js#L1-L172)
- [push.service.ts:1-177](file://lib/services/push.service.ts#L1-L177)
- [notification.schema.ts:1-20](file://lib/validation/notification.schema.ts#L1-L20)
- [env.ts:97-107](file://lib/config/env.ts#L97-L107)
- [schema.prisma:95-105](file://prisma/schema.prisma#L95-L105)

## Architecture Overview
The flow integrates browser APIs, a service worker, Next.js API routes, and a server-side service that persists subscriptions and sends push messages using web-push.

```mermaid
sequenceDiagram
participant Browser as "Browser"
participant Hook as "useNotifications.ts"
participant Prompt as "NotificationPrompt.tsx"
participant SW as "public/sw.js"
participant API as "Next.js API Routes"
participant Svc as "push.service.ts"
participant Env as "env.ts"
participant DB as "SQLite (Prisma)"
Prompt->>Hook : requestPermission()
Hook->>Browser : Notification.requestPermission()
alt granted
Hook->>SW : register /sw.js
Hook->>API : GET /api/notifications/vapid-public-key
API->>Svc : getPublicVapidKey()
Svc->>Env : read VAPID config
Env-->>Svc : publicKey
Svc-->>API : { publicKey }
API-->>Hook : { publicKey }
Hook->>Browser : pushManager.subscribe({ applicationServerKey })
Hook->>API : POST /api/notifications/subscribe
API->>Svc : subscribeUserToPush(userId, subscription)
Svc->>DB : upsert PushSubscription
DB-->>Svc : ok
Svc-->>API : { status }
API-->>Hook : ok
else denied/default
Hook-->>Prompt : no subscription
end
Note over Browser,SW : Later, when a push arrives
Browser->>SW : push event
SW->>SW : showNotification(options)
```

**Diagram sources**
- [useNotifications.ts:43-117](file://lib/useNotifications.ts#L43-L117)
- [NotificationPrompt.tsx:27-38](file://components/NotificationPrompt.tsx#L27-L38)
- [sw.js:123-144](file://public/sw.js#L123-L144)
- [vapid-public-key route:4-11](file://app/api/notifications/vapid-public-key/route.ts#L4-L11)
- [subscribe route:7-22](file://app/api/notifications/subscribe/route.ts#L7-L22)
- [push.service.ts:39-77](file://lib/services/push.service.ts#L39-L77)
- [env.ts:97-107](file://lib/config/env.ts#L97-L107)

## Detailed Component Analysis

### Client Subscription Hook (useNotifications)
- Detects support for Notifications, Service Worker, and PushManager
- Requests user permission and subscribes if granted
- Registers the service worker if not already registered
- Fetches VAPID public key from server and calls pushManager.subscribe
- Stores subscription by calling the subscribe API; unsubscribes via DELETE
- Exposes permission, isSupported, isSubscribed, isLoading, and actions

```mermaid
flowchart TD
Start(["Init"]) --> CheckSupport["Check 'Notification'/'serviceWorker'/'PushManager'"]
CheckSupport --> |Supported| GetPerm["Read Notification.permission"]
CheckSupport --> |Not supported| End(["Exit"])
GetPerm --> HasPerm{"permission === 'granted'?"}
HasPerm --> |No| ShowPrompt["Show NotificationPrompt"]
HasPerm --> |Yes| RegisterSW["Register /sw.js if needed"]
RegisterSW --> GetVapid["GET /api/notifications/vapid-public-key"]
GetVapid --> SubscribePM["pushManager.subscribe({ applicationServerKey })"]
SubscribePM --> SaveSub["POST /api/notifications/subscribe"]
SaveSub --> Done(["isSubscribed = true"])
ShowPrompt --> End
```

**Diagram sources**
- [useNotifications.ts:11-20](file://lib/useNotifications.ts#L11-L20)
- [useNotifications.ts:43-117](file://lib/useNotifications.ts#L43-L117)
- [vapid-public-key route:4-11](file://app/api/notifications/vapid-public-key/route.ts#L4-L11)
- [subscribe route:7-22](file://app/api/notifications/subscribe/route.ts#L7-L22)

**Section sources**
- [useNotifications.ts:1-158](file://lib/useNotifications.ts#L1-L158)

### UI Prompt (NotificationPrompt)
- Renders only when supported, not subscribed, and permission is default
- Persists dismissal in localStorage to avoid repeated prompts
- Calls requestPermission and updates UI state accordingly

**Section sources**
- [NotificationPrompt.tsx:1-89](file://components/NotificationPrompt.tsx#L1-L89)

### Service Worker (public/sw.js)
- Installs and activates quickly with PWA caching capabilities
- Handles push events: parses JSON payload, builds options, shows notification
- Handles notificationclick: closes notification, focuses or navigates to URL from data
- Implements network-first and cache-first strategies for optimal performance

```mermaid
flowchart TD
PStart(["Push Event"]) --> Parse["Parse JSON payload"]
Parse --> BuildOpts["Build options (title/body/icon/badge/data/tag)"]
BuildOpts --> Show["showNotification(title, options)"]
Show --> Click{"notificationclick?"}
Click --> |Yes| Close["Close notification"]
Close --> Route["Focus window or openWindow(url)"]
Click --> |No| End(["Done"])
```

**Diagram sources**
- [sw.js:123-144](file://public/sw.js#L123-L144)
- [sw.js:146-171](file://public/sw.js#L146-L171)

**Section sources**
- [sw.js:1-172](file://public/sw.js#L1-L172)

### Server Push Service (push.service.ts)
- VAPID configuration: lazy initialization via ensureVapidConfigured using env.vapid
- Public key provider: getPublicVapidKey returns configured public key or throws if missing
- Subscription CRUD:
  - subscribeUserToPush: upserts by endpoint uniqueness
  - unsubscribeUserFromPush: deletes matching records
- Delivery:
  - sendPushNotification: uses web-push, returns false on 404/410 to signal pruning
  - notifyUsersOfNewMessage: truncates body, sets icon/badge, includes conversationId and url
  - notifyUserPushEvent: generic sender for arbitrary payloads
- Concurrency: Promise.allSettled for fan-out to multiple subscriptions

```mermaid
classDiagram
class PushService {
+getPublicVapidKey() string
+subscribeUserToPush(userId, subscription)
+unsubscribeUserFromPush(userId, endpoint)
+sendPushNotification(subscription, payload) bool
+notifyUsersOfNewMessage(userIds, senderName, content, conversationId)
+notifyUserPushEvent(userId, payload)
}
class Env {
+vapid.subject
+vapid.publicKey
+vapid.privateKey
+vapid.isConfigured
}
class Prisma {
+pushSubscription.findUnique()
+pushSubscription.create()
+pushSubscription.update()
+pushSubscription.deleteMany()
+pushSubscription.findMany()
}
PushService --> Env : "reads VAPID"
PushService --> Prisma : "persists subscriptions"
```

**Diagram sources**
- [push.service.ts:1-177](file://lib/services/push.service.ts#L1-L177)
- [env.ts:97-107](file://lib/config/env.ts#L97-L107)
- [schema.prisma:95-105](file://prisma/schema.prisma#L95-L105)

**Section sources**
- [push.service.ts:1-177](file://lib/services/push.service.ts#L1-L177)
- [env.ts:97-107](file://lib/config/env.ts#L97-L107)
- [schema.prisma:95-105](file://prisma/schema.prisma#L95-L105)

### API Routes
- GET /api/notifications/vapid-public-key: returns public key from service
- POST /api/notifications/subscribe: validates payload, authenticates, persists subscription
- DELETE /api/notifications/unsubscribe: validates endpoint, authenticates, removes subscription

```mermaid
sequenceDiagram
participant C as "Client"
participant A as "API Routes"
participant S as "push.service.ts"
participant V as "validation.schema.ts"
participant D as "Prisma"
C->>A : GET /api/notifications/vapid-public-key
A->>S : getPublicVapidKey()
S-->>A : publicKey
A-->>C : { publicKey }
C->>A : POST /api/notifications/subscribe
A->>V : parseJsonBody(pushSubscribeSchema)
A->>S : subscribeUserToPush(userId, subscription)
S->>D : upsert PushSubscription
D-->>S : ok
S-->>A : { status }
A-->>C : ok
C->>A : DELETE /api/notifications/unsubscribe
A->>V : parseJsonBody(pushUnsubscribeSchema)
A->>S : unsubscribeUserFromPush(userId, endpoint)
S->>D : deleteMany
D-->>S : ok
A-->>C : ok
```

**Diagram sources**
- [vapid-public-key route:4-11](file://app/api/notifications/vapid-public-key/route.ts#L4-L11)
- [subscribe route:7-22](file://app/api/notifications/subscribe/route.ts#L7-L22)
- [unsubscribe route:7-17](file://app/api/notifications/unsubscribe/route.ts#L7-L17)
- [notification.schema.ts:3-20](file://lib/validation/notification.schema.ts#L3-L20)
- [push.service.ts:39-83](file://lib/services/push.service.ts#L39-L83)

**Section sources**
- [vapid-public-key route:1-12](file://app/api/notifications/vapid-public-key/route.ts#L1-L12)
- [subscribe route:1-22](file://app/api/notifications/subscribe/route.ts#L1-L22)
- [unsubscribe route:1-18](file://app/api/notifications/unsubscribe/route.ts#L1-L18)
- [notification.schema.ts:1-20](file://lib/validation/notification.schema.ts#L1-L20)

### Data Model and Storage
- PushSubscription table stores userId, endpoint, p256dh, auth, createdAt
- Unique index on endpoint prevents duplicates
- Index on userId supports fan-out queries
- Foreign key cascade ensures cleanup when users are deleted

**Section sources**
- [schema.prisma:95-105](file://prisma/schema.prisma#L95-L105)

## Dependency Analysis
- Client depends on:
  - Browser APIs: Notification, ServiceWorker, PushManager
  - Service worker at /sw.js
  - API routes for VAPID key, subscribe, unsubscribe
- API routes depend on:
  - Authentication middleware
  - Validation schemas
  - push.service.ts
- push.service.ts depends on:
  - web-push library
  - env.vapid configuration
  - Prisma client for PushSubscription

```mermaid
graph LR
UN["useNotifications.ts"] --> R1["/api/notifications/vapid-public-key"]
UN --> R2["/api/notifications/subscribe"]
UN --> R3["/api/notifications/unsubscribe"]
R1 --> PS["push.service.ts"]
R2 --> PS
R3 --> PS
PS --> ENV["env.ts (VAPID)"]
PS --> DB["Prisma (PushSubscription)"]
SW["public/sw.js"] --> |"push events"| PS
```

**Diagram sources**
- [useNotifications.ts:74-117](file://lib/useNotifications.ts#L74-L117)
- [vapid-public-key route:4-11](file://app/api/notifications/vapid-public-key/route.ts#L4-L11)
- [subscribe route:7-22](file://app/api/notifications/subscribe/route.ts#L7-L22)
- [unsubscribe route:7-17](file://app/api/notifications/unsubscribe/route.ts#L7-L17)
- [push.service.ts:1-177](file://lib/services/push.service.ts#L1-L177)
- [env.ts:97-107](file://lib/config/env.ts#L97-L107)
- [sw.js:123-144](file://public/sw.js#L123-L144)

**Section sources**
- [useNotifications.ts:1-158](file://lib/useNotifications.ts#L1-L158)
- [push.service.ts:1-177](file://lib/services/push.service.ts#L1-L177)
- [env.ts:97-107](file://lib/config/env.ts#L97-L107)

## Performance Considerations
- Fan-out delivery uses Promise.allSettled to avoid blocking on slow endpoints
- Body truncation reduces payload size for chat notifications
- Invalid endpoints are pruned automatically on 404/410 responses
- Service worker skipWaiting and clients.claim reduce activation overhead
- Avoid heavy work in push handlers; keep payload small and deterministic
- PWA caching strategies optimize resource loading and offline functionality

## Troubleshooting Guide
Common issues and resolutions:
- Missing VAPID configuration:
  - Symptom: Public key endpoint fails or notifications do not send
  - Action: Ensure VAPID_PUBLIC_KEY and VAPID_PRIVATE_KEY are set; verify env.vapid.isConfigured
- Permission denied or default:
  - Symptom: No subscription created
  - Action: Call requestPermission first; ensure prompt is shown only when permission is default
- Endpoint validation errors:
  - Symptom: POST subscribe fails
  - Action: Validate endpoint starts with https and keys meet minimum lengths per schema
- Service worker not active:
  - Symptom: Push events not received
  - Action: Confirm /sw.js is registered and activated; check browser DevTools Application > Service Workers
- Stale subscriptions:
  - Symptom: Repeated 404/410 errors
  - Action: Rely on automatic pruning; optionally run periodic cleanup jobs
- Cross-browser differences:
  - Symptom: Inconsistent behavior across browsers
  - Action: Use userVisibleOnly: true, provide fallback icons, and test on Chrome, Firefox, Safari, Edge

**Section sources**
- [env.ts:97-107](file://lib/config/env.ts#L97-L107)
- [notification.schema.ts:3-20](file://lib/validation/notification.schema.ts#L3-L20)
- [useNotifications.ts:43-117](file://lib/useNotifications.ts#L43-L117)
- [sw.js:1-172](file://public/sw.js#L1-L172)
- [push.service.ts:89-110](file://lib/services/push.service.ts#L89-L110)

## Conclusion
Unimarket's push notification system integrates browser APIs, a lightweight service worker, secure VAPID-based authentication, and robust server-side delivery with database-backed subscription management. The design emphasizes safety (fail-closed VAPID checks), correctness (input validation), and maintainability (clear separation between client, API, and service layers). With proper configuration and monitoring, it delivers reliable, cross-browser notifications while respecting user consent and platform constraints.

**Updated** The current implementation maintains the PushSubscription database model and all related functionality. However, as noted in the update requirements, this feature may require re-implementation or removal from feature lists if the PushSubscription model is dropped from the schema in future iterations. Teams should monitor the database schema changes and plan accordingly for potential architectural shifts.