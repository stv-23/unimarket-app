# PWA & Mobile Features

<cite>
**Referenced Files in This Document**
- [manifest.ts](file://app/manifest.ts)
- [sw.js](file://public/sw.js)
- [ServiceWorkerRegister.tsx](file://components/ServiceWorkerRegister.tsx)
- [InstallPrompt.tsx](file://components/InstallPrompt.tsx)
- [NotificationPrompt.tsx](file://components/NotificationPrompt.tsx)
- [useNotifications.ts](file://lib/useNotifications.ts)
- [pushNotifications.ts](file://lib/pushNotifications.ts)
- [route.ts (subscribe)](file://app/api/notiﬁcations/subscribe/route.ts)
- [route.ts (unsubscribe)](file://app/api/notiﬁcations/unsubscribe/route.ts)
- [route.ts (vapid-public-key)](file://app/api/notiﬁcations/vapid-public-key/route.ts)
- [schema.prisma](file://prisma/schema.prisma)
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
This document explains the Progressive Web App (PWA) and mobile capabilities implemented in Unimarket, including:
- Service Worker configuration for push notifications and basic lifecycle handling
- Web app manifest metadata, icons, display mode, and theme colors
- Installation prompt UX and user choice handling
- Push notification system: permission management, subscription lifecycle, and background processing
- Cross-browser compatibility considerations and fallbacks
- Debugging tools and troubleshooting guidance
- Performance optimization techniques for mobile devices

## Project Structure
The PWA-related code is organized across Next.js app routes, React components, a service worker, and server APIs:
- Manifest generation at the app level
- Service Worker registration from a client component
- UI prompts for installation and notifications
- Client-side hook to manage permissions and subscriptions
- Server endpoints to handle VAPID key retrieval and subscription CRUD
- Database schema storing push subscriptions

```mermaid
graph TB
subgraph "Client"
A["App Manifest<br/>app/manifest.ts"]
B["Service Worker Register<br/>components/ServiceWorkerRegister.tsx"]
C["Install Prompt<br/>components/InstallPrompt.tsx"]
D["Notification Prompt<br/>components/NotificationPrompt.tsx"]
E["useNotifications Hook<br/>lib/useNotifications.ts"]
end
subgraph "Service Worker"
F["SW Lifecycle + Push<br/>public/sw.js"]
end
subgraph "Server API"
G["VAPID Public Key<br/>app/api/notifications/vapid-public-key/route.ts"]
H["Subscribe<br/>app/api/notifications/subscribe/route.ts"]
I["Unsubscribe<br/>app/api/notifications/unsubscribe/route.ts"]
end
subgraph "Database"
J["PushSubscription Model<br/>prisma/schema.prisma"]
end
A --> |Browser reads| Browser["Browser"]
B --> |Registers SW| F
D --> E
E --> G
E --> H
E --> I
F --> |Shows notifications| Browser
H --> J
I --> J
```

**Diagram sources**
- [manifest.ts:1-26](file://app/manifest.ts#L1-L26)
- [ServiceWorkerRegister.tsx:1-21](file://components/ServiceWorkerRegister.tsx#L1-L21)
- [InstallPrompt.tsx:1-71](file://components/InstallPrompt.tsx#L1-L71)
- [NotificationPrompt.tsx:1-89](file://components/NotificationPrompt.tsx#L1-L89)
- [useNotifications.ts:1-155](file://lib/useNotifications.ts#L1-L155)
- [sw.js:1-60](file://public/sw.js#L1-L60)
- [route.ts (vapid-public-key):1-12](file://app/api/notiﬁcations/vapid-public-key/route.ts#L1-L12)
- [route.ts (subscribe):1-23](file://app/api/notiﬁcations/subscribe/route.ts#L1-L23)
- [route.ts (unsubscribe):1-18](file://app/api/notiﬁcations/unsubscribe/route.ts#L1-L18)
- [schema.prisma:95-105](file://prisma/schema.prisma#L95-L105)

**Section sources**
- [manifest.ts:1-26](file://app/manifest.ts#L1-L26)
- [ServiceWorkerRegister.tsx:1-21](file://components/ServiceWorkerRegister.tsx#L1-L21)
- [InstallPrompt.tsx:1-71](file://components/InstallPrompt.tsx#L1-L71)
- [NotificationPrompt.tsx:1-89](file://components/NotificationPrompt.tsx#L1-L89)
- [useNotifications.ts:1-155](file://lib/useNotifications.ts#L1-L155)
- [sw.js:1-60](file://public/sw.js#L1-L60)
- [route.ts (subscribe):1-23](file://app/api/notiﬁcations/subscribe/route.ts#L1-L23)
- [route.ts (unsubscribe):1-18](file://app/api/notiﬁcations/unsubscribe/route.ts#L1-L18)
- [route.ts (vapid-public-key):1-12](file://app/api/notiﬁcations/vapid-public-key/route.ts#L1-L12)
- [schema.prisma:95-105](file://prisma/schema.prisma#L95-L105)

## Core Components
- Web App Manifest: Defines app name, short name, description, start URL, display mode, theme colors, and icon assets.
- Service Worker: Handles install/activate lifecycle and displays push notifications; includes click handling to focus or navigate to a target URL.
- Service Worker Registration: Registers the SW on the client side with error logging.
- Install Prompt: Captures the beforeinstallprompt event, shows a custom button, and handles userChoice outcomes.
- Notification Prompt: UI banner that requests notification permission and persists dismissal state.
- useNotifications Hook: Manages support detection, permission requests, subscription creation, and unsubscription flow.
- Server Endpoints: Provide VAPID public key, subscribe/unsubscribe operations backed by Prisma.

**Section sources**
- [manifest.ts:1-26](file://app/manifest.ts#L1-L26)
- [sw.js:1-60](file://public/sw.js#L1-L60)
- [ServiceWorkerRegister.tsx:1-21](file://components/ServiceWorkerRegister.tsx#L1-L21)
- [InstallPrompt.tsx:1-71](file://components/InstallPrompt.tsx#L1-L71)
- [NotificationPrompt.tsx:1-89](file://components/NotificationPrompt.tsx#L1-L89)
- [useNotifications.ts:1-155](file://lib/useNotifications.ts#L1-L155)
- [route.ts (subscribe):1-23](file://app/api/notiﬁcations/subscribe/route.ts#L1-L23)
- [route.ts (unsubscribe):1-18](file://app/api/notiﬁcations/unsubscribe/route.ts#L1-L18)
- [route.ts (vapid-public-key):1-12](file://app/api/notiﬁcations/vapid-public-key/route.ts#L1-L12)

## Architecture Overview
The PWA architecture integrates browser APIs, a service worker, and server endpoints to deliver offline-ready behavior and push notifications.

```mermaid
sequenceDiagram
participant User as "User"
participant UI as "NotificationPrompt.tsx"
participant Hook as "useNotifications.ts"
participant SW as "sw.js"
participant API as "API Routes"
participant DB as "Prisma DB"
User->>UI : Click "Enable Notifications"
UI->>Hook : requestPermission()
Hook->>Hook : Notification.requestPermission()
alt Permission granted
Hook->>Hook : subscribe()
Hook->>API : GET /api/notifications/vapid-public-key
API-->>Hook : { publicKey }
Hook->>SW : register('/sw.js')
Hook->>SW : pushManager.subscribe({ applicationServerKey })
Hook->>API : POST /api/notifications/subscribe
API->>DB : Save PushSubscription
DB-->>API : OK
API-->>Hook : OK
Hook-->>UI : isSubscribed = true
else Permission denied
Hook-->>UI : No subscription
end
Note over SW : Background push arrives
SW->>SW : showNotification(...)
SW->>User : Notification displayed
```

**Diagram sources**
- [NotificationPrompt.tsx:1-89](file://components/NotificationPrompt.tsx#L1-L89)
- [useNotifications.ts:1-155](file://lib/useNotifications.ts#L1-L155)
- [sw.js:1-60](file://public/sw.js#L1-L60)
- [route.ts (vapid-public-key):1-12](file://app/api/notiﬁcations/vapid-public-key/route.ts#L1-L12)
- [route.ts (subscribe):1-23](file://app/api/notiﬁcations/subscribe/route.ts#L1-L23)
- [schema.prisma:95-105](file://prisma/schema.prisma#L95-L105)

## Detailed Component Analysis

### Web App Manifest
- Purpose: Declares app identity, launch behavior, theming, and icons for installability and standalone experience.
- Key fields:
  - name, short_name, description: Branding and store-like listings
  - start_url: Entry point when launched from home screen
  - display: Standalone mode for app-like experience
  - background_color, theme_color: Splash and UI theming
  - icons: 192x192 and 512x512 PNG assets for various densities

```mermaid
flowchart TD
Start(["Manifest Load"]) --> Read["Read manifest fields"]
Read --> DisplayMode{"display == 'standalone'?"}
DisplayMode --> |Yes| Launch["Launch as app-like window"]
DisplayMode --> |No| Browser["Open in browser tab"]
Launch --> Icons["Use provided icons for splash/taskbar"]
Browser --> Icons
Icons --> End(["Ready"])
```

[No sources needed since this diagram shows conceptual workflow, not actual code structure]

**Section sources**
- [manifest.ts:1-26](file://app/manifest.ts#L1-L26)

### Service Worker Configuration
- Lifecycle:
  - install: Skips waiting to activate immediately
  - activate: Claims clients to take control
- Push:
  - Parses JSON payload, constructs options (body, icon, badge, data, vibrate, tag), and shows a notification
- Notification click:
  - Closes notification, then focuses an existing window/tab with matching URL or navigates/falls back to openWindow

```mermaid
flowchart TD
SStart(["Push Event"]) --> Parse["Parse JSON payload"]
Parse --> Valid{"Valid JSON?"}
Valid --> |No| Exit["Return without showing"]
Valid --> |Yes| Build["Build notification options"]
Build --> Show["showNotification(...)"]
Show --> Click{"User clicks?"}
Click --> |Yes| Focus["Focus existing client or navigate/openWindow"]
Click --> |No| Idle["Idle"]
```

**Diagram sources**
- [sw.js:1-60](file://public/sw.js#L1-L60)

**Section sources**
- [sw.js:1-60](file://public/sw.js#L1-L60)

### Service Worker Registration
- Registers the SW at runtime if supported, logs success or failure.
- Ensures SW is available for push subscriptions and background tasks.

```mermaid
sequenceDiagram
participant App as "ServiceWorkerRegister.tsx"
participant Nav as "navigator.serviceWorker"
participant SW as "sw.js"
App->>Nav : register("/sw.js")
Nav-->>App : Registration object or Error
App->>App : Log result
```

**Diagram sources**
- [ServiceWorkerRegister.tsx:1-21](file://components/ServiceWorkerRegister.tsx#L1-L21)
- [sw.js:1-60](file://public/sw.js#L1-L60)

**Section sources**
- [ServiceWorkerRegister.tsx:1-21](file://components/ServiceWorkerRegister.tsx#L1-L21)

### Installation Prompt
- Listens for beforeinstallprompt, prevents default, stores the event, and shows a floating install button.
- On click, calls prompt(), awaits userChoice, and updates UI accordingly.

```mermaid
sequenceDiagram
participant Browser as "Browser"
participant UI as "InstallPrompt.tsx"
participant PWAs as "BeforeInstallPromptEvent"
Browser->>UI : beforeinstallprompt
UI->>PWAs : preventDefault()
UI->>UI : Store event, show button
UI->>PWAs : prompt()
PWAs-->>UI : userChoice { outcome }
UI->>UI : Update state based on outcome
```

**Diagram sources**
- [InstallPrompt.tsx:1-71](file://components/InstallPrompt.tsx#L1-L71)

**Section sources**
- [InstallPrompt.tsx:1-71](file://components/InstallPrompt.tsx#L1-L71)

### Notification Prompt and Subscription Lifecycle
- UI banner checks support, current permission, and persisted dismissal state.
- On enable, requests permission and subscribes via the hook.
- Dismissal is stored in localStorage to avoid repeated prompts.

```mermaid
flowchart TD
NStart(["Render NotificationPrompt"]) --> Check["Check isSupported, permission, isSubscribed, dismissed"]
Check --> Show{"Show banner?"}
Show --> |Yes| Actions["Enable | Dismiss"]
Actions --> Enable["requestPermission() -> subscribe()"]
Enable --> Persist["Persist dismissal"]
Actions --> Dismiss["Persist dismissal"]
Show --> |No| Hide["Hide banner"]
```

**Diagram sources**
- [NotificationPrompt.tsx:1-89](file://components/NotificationPrompt.tsx#L1-L89)
- [useNotifications.ts:1-155](file://lib/useNotifications.ts#L1-L155)

**Section sources**
- [NotificationPrompt.tsx:1-89](file://components/NotificationPrompt.tsx#L1-L89)
- [useNotifications.ts:1-155](file://lib/useNotifications.ts#L1-L155)

### Push Notification System (Client Hook and Server APIs)
- useNotifications:
  - Detects feature support
  - Requests permission
  - Subscribes using VAPID public key fetched from server
  - Saves subscription via API
  - Unsubscribes and removes server record
- Server APIs:
  - GET /api/notifications/vapid-public-key: Returns VAPID public key
  - POST /api/notifications/subscribe: Validates and saves subscription
  - DELETE /api/notifications/unsubscribe: Removes subscription by endpoint

```mermaid
sequenceDiagram
participant Hook as "useNotifications.ts"
participant API as "API Routes"
participant DB as "Prisma DB"
Hook->>API : GET /api/notifications/vapid-public-key
API-->>Hook : { publicKey }
Hook->>Hook : pushManager.subscribe({ applicationServerKey })
Hook->>API : POST /api/notifications/subscribe
API->>DB : Create/Update PushSubscription
DB-->>API : OK
API-->>Hook : OK
Hook->>API : DELETE /api/notifications/unsubscribe
API->>DB : Remove PushSubscription
DB-->>API : OK
API-->>Hook : OK
```

**Diagram sources**
- [useNotifications.ts:1-155](file://lib/useNotifications.ts#L1-L155)
- [route.ts (vapid-public-key):1-12](file://app/api/notiﬁcations/vapid-public-key/route.ts#L1-L12)
- [route.ts (subscribe):1-23](file://app/api/notiﬁcations/subscribe/route.ts#L1-L23)
- [route.ts (unsubscribe):1-18](file://app/api/notiﬁcations/unsubscribe/route.ts#L1-L18)
- [schema.prisma:95-105](file://prisma/schema.prisma#L95-L105)

**Section sources**
- [useNotifications.ts:1-155](file://lib/useNotifications.ts#L1-L155)
- [route.ts (subscribe):1-23](file://app/api/notiﬁcations/subscribe/route.ts#L1-L23)
- [route.ts (unsubscribe):1-18](file://app/api/notiﬁcations/unsubscribe/route.ts#L1-L18)
- [route.ts (vapid-public-key):1-12](file://app/api/notiﬁcations/vapid-public-key/route.ts#L1-L12)
- [schema.prisma:95-105](file://prisma/schema.prisma#L95-L105)

### Data Model for Push Subscriptions
- PushSubscription model stores per-user subscription details required to send push messages.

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
- [schema.prisma:10-26](file://prisma/schema.prisma#L10-L26)
- [schema.prisma:95-105](file://prisma/schema.prisma#L95-L105)

**Section sources**
- [schema.prisma:10-26](file://prisma/schema.prisma#L10-L26)
- [schema.prisma:95-105](file://prisma/schema.prisma#L95-L105)

## Dependency Analysis
- Client dependencies:
  - React hooks and browser APIs (Notification, PushManager, ServiceWorker)
  - useNotifications orchestrates SW registration, VAPID fetch, and subscription lifecycle
- Server dependencies:
  - API routes depend on authentication, request parsing, validation schemas, and push service utilities
- Data persistence:
  - Prisma models persist push subscriptions linked to users

```mermaid
graph LR
UI["NotificationPrompt.tsx"] --> Hook["useNotifications.ts"]
Hook --> SW["sw.js"]
Hook --> API_VAPID["GET /api/notifications/vapid-public-key"]
Hook --> API_SUB["POST /api/notifications/subscribe"]
Hook --> API_UNSUB["DELETE /api/notifications/unsubscribe"]
API_SUB --> DB["Prisma PushSubscription"]
API_UNSUB --> DB
```

**Diagram sources**
- [NotificationPrompt.tsx:1-89](file://components/NotificationPrompt.tsx#L1-L89)
- [useNotifications.ts:1-155](file://lib/useNotifications.ts#L1-L155)
- [sw.js:1-60](file://public/sw.js#L1-L60)
- [route.ts (vapid-public-key):1-12](file://app/api/notiﬁcations/vapid-public-key/route.ts#L1-L12)
- [route.ts (subscribe):1-23](file://app/api/notiﬁcations/subscribe/route.ts#L1-L23)
- [route.ts (unsubscribe):1-18](file://app/api/notiﬁcations/unsubscribe/route.ts#L1-L18)
- [schema.prisma:95-105](file://prisma/schema.prisma#L95-L105)

**Section sources**
- [useNotifications.ts:1-155](file://lib/useNotifications.ts#L1-L155)
- [route.ts (subscribe):1-23](file://app/api/notiﬁcations/subscribe/route.ts#L1-L23)
- [route.ts (unsubscribe):1-18](file://app/api/notiﬁcations/unsubscribe/route.ts#L1-L18)
- [route.ts (vapid-public-key):1-12](file://app/api/notiﬁcations/vapid-public-key/route.ts#L1-L12)
- [schema.prisma:95-105](file://prisma/schema.prisma#L95-L105)

## Performance Considerations
- Lazy loading:
  - Defer heavy logic until user interaction (e.g., only request permission when the user taps “Enable”)
  - Use dynamic imports for non-critical modules
- Resource optimization:
  - Ensure icons are optimized PNGs and served with proper caching headers
  - Keep SW minimal; avoid unnecessary network calls during install/activate
- Network efficiency:
  - Cache static assets and API responses where appropriate
  - Use efficient payloads for push notifications (minimize body size)
- Rendering performance:
  - Avoid re-renders in prompts by memoizing state and minimizing effect dependencies
- Mobile-specific:
  - Prefer lightweight animations and avoid blocking the main thread
  - Test on low-end devices and reduce layout thrashing

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- Service Worker not registering:
  - Verify HTTPS context and correct path
  - Check console errors from registration
  - Ensure SW file is reachable and valid
- Push notifications not appearing:
  - Confirm permission is granted
  - Validate VAPID public key retrieval
  - Ensure subscription is saved and present in the database
  - Check SW push handler and notification options
- Installation prompt not shown:
  - Ensure manifest is valid and accessible
  - Verify icons exist and meet size requirements
  - Confirm beforeinstallprompt is not prevented elsewhere
- Cross-browser differences:
  - Some browsers require explicit user gestures to show notifications
  - Safari may have different behaviors for background sync and push
- Debugging tips:
  - Open DevTools > Application > Service Workers to inspect registration and lifecycle
  - Use Network panel to verify API calls for VAPID key and subscription endpoints
  - Check LocalStorage for notification prompt dismissal flag

**Section sources**
- [ServiceWorkerRegister.tsx:1-21](file://components/ServiceWorkerRegister.tsx#L1-L21)
- [sw.js:1-60](file://public/sw.js#L1-L60)
- [useNotifications.ts:1-155](file://lib/useNotifications.ts#L1-L155)
- [NotificationPrompt.tsx:1-89](file://components/NotificationPrompt.tsx#L1-L89)
- [manifest.ts:1-26](file://app/manifest.ts#L1-L26)

## Conclusion
Unimarket’s PWA implementation provides a solid foundation for mobile-first experiences:
- A well-defined manifest ensures consistent branding and installability
- A focused service worker handles push notifications and click actions
- Clear UI prompts guide users through installation and notification permissions
- Robust client-server flows manage subscriptions securely and persistently
- With careful attention to cross-browser behavior and performance, the platform delivers reliable mobile functionality

[No sources needed since this section summarizes without analyzing specific files]