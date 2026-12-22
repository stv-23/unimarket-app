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
- [page.tsx (offline)](file://app/offline/page.tsx)
- [route.ts (subscribe)](file://app/api/notifications/subscribe/route.ts)
- [route.ts (unsubscribe)](file://app/api/notifications/unsubscribe/route.ts)
- [route.ts (vapid-public-key)](file://app/api/notifications/vapid-public-key/route.ts)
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
This document explains the Progressive Web App and mobile capabilities implemented in Unimarket, including:
- Enhanced service worker configuration with precaching, runtime caching strategies, offline fallbacks, and push notification handling
- Expanded web app manifest metadata, icons, display modes, theme colors, and app shortcuts
- Installation prompt implementation with user experience considerations and permission handling
- Push notification system including browser notification setup, permission management, subscription lifecycle, and background processing
- Dedicated offline page for degraded network conditions
- Cross-browser compatibility considerations and fallback mechanisms for unsupported features
- Debugging tools and troubleshooting guides for PWA-related issues
- Performance optimization techniques for mobile devices including lazy loading and resource optimization

## Project Structure
The PWA-related code is organized across Next.js app routes, React components, a service worker, and server APIs:
- Manifest generation at the app level with expanded metadata and shortcuts
- Service Worker registration from a client component with development and production variants
- UI prompts for installation and notifications
- Client-side hook to manage permissions and subscriptions
- Server endpoints to handle VAPID key retrieval and subscription CRUD
- Database schema storing push subscriptions
- Dedicated offline page served by the service worker when network requests fail

```mermaid
graph TB
subgraph "Client"
A["App Manifest<br/>app/manifest.ts"]
B["Service Worker Register<br/>components/ServiceWorkerRegister.tsx"]
C["Install Prompt<br/>components/InstallPrompt.tsx"]
D["Notification Prompt<br/>components/NotificationPrompt.tsx"]
E["useNotifications Hook<br/>lib/useNotifications.ts"]
F["Offline Page<br/>app/offline/page.tsx"]
end
subgraph "Service Worker"
G["SW Lifecycle + Caching + Push<br/>public/sw.js"]
end
subgraph "Server API"
H["VAPID Public Key<br/>app/api/notifications/vapid-public-key/route.ts"]
I["Subscribe<br/>app/api/notifications/subscribe/route.ts"]
J["Unsubscribe<br/>app/api/notifications/unsubscribe/route.ts"]
end
subgraph "Database"
K["PushSubscription Model<br/>prisma/schema.prisma"]
end
A --> |Browser reads| Browser["Browser"]
B --> |Registers SW| G
D --> E
E --> H
E --> I
E --> J
G --> |Precache + Runtime Cache| F
I --> K
J --> K
```

**Diagram sources**
- [manifest.ts:1-64](file://app/manifest.ts#L1-L64)
- [ServiceWorkerRegister.tsx:1-44](file://components/ServiceWorkerRegister.tsx#L1-L44)
- [InstallPrompt.tsx:1-84](file://components/InstallPrompt.tsx#L1-L84)
- [NotificationPrompt.tsx:1-89](file://components/NotificationPrompt.tsx#L1-L89)
- [useNotifications.ts:1-158](file://lib/useNotifications.ts#L1-L158)
- [page.tsx (offline):1-50](file://app/offline/page.tsx#L1-L50)
- [sw.js:1-172](file://public/sw.js#L1-L172)
- [route.ts (vapid-public-key):1-12](file://app/api/notifications/vapid-public-key/route.ts#L1-L12)
- [route.ts (subscribe):1-23](file://app/api/notifications/subscribe/route.ts#L1-L23)
- [route.ts (unsubscribe):1-18](file://app/api/notifications/unsubscribe/route.ts#L1-L18)
- [schema.prisma:95-105](file://prisma/schema.prisma#L95-L105)

**Section sources**
- [manifest.ts:1-64](file://app/manifest.ts#L1-L64)
- [ServiceWorkerRegister.tsx:1-44](file://components/ServiceWorkerRegister.tsx#L1-L44)
- [InstallPrompt.tsx:1-84](file://components/InstallPrompt.tsx#L1-L84)
- [NotificationPrompt.tsx:1-89](file://components/NotificationPrompt.tsx#L1-L89)
- [useNotifications.ts:1-158](file://lib/useNotifications.ts#L1-L158)
- [page.tsx (offline):1-50](file://app/offline/page.tsx#L1-L50)
- [sw.js:1-172](file://public/sw.js#L1-L172)
- [route.ts (subscribe):1-23](file://app/api/notifications/subscribe/route.ts#L1-L23)
- [route.ts (unsubscribe):1-18](file://app/api/notifications/unsubscribe/route.ts#L1-L18)
- [route.ts (vapid-public-key):1-12](file://app/api/notifications/vapid-public-key/route.ts#L1-L12)
- [schema.prisma:95-105](file://prisma/schema.prisma#L95-L105)

## Core Components
- Web App Manifest: Defines app identity, launch behavior, theming, icons, and shortcuts for installability and standalone experience.
- Service Worker: Handles install/activate lifecycle, precaches app shell, implements runtime caching strategies, displays push notifications, and provides offline fallback.
- Service Worker Registration: Registers the SW on the client side with development and production URL variants and error logging.
- Install Prompt: Captures the beforeinstallprompt event, shows a custom button, and handles userChoice outcomes with improved UX.
- Notification Prompt: UI banner that requests notification permission and persists dismissal state with hydration support.
- useNotifications Hook: Manages support detection, permission requests, subscription creation, and unsubscription flow.
- Offline Page: Dedicated page shown when network requests fail during navigation.
- Server Endpoints: Provide VAPID public key, subscribe/unsubscribe operations backed by Prisma.

**Section sources**
- [manifest.ts:1-64](file://app/manifest.ts#L1-L64)
- [sw.js:1-172](file://public/sw.js#L1-L172)
- [ServiceWorkerRegister.tsx:1-44](file://components/ServiceWorkerRegister.tsx#L1-L44)
- [InstallPrompt.tsx:1-84](file://components/InstallPrompt.tsx#L1-L84)
- [NotificationPrompt.tsx:1-89](file://components/NotificationPrompt.tsx#L1-L89)
- [useNotifications.ts:1-158](file://lib/useNotifications.ts#L1-L158)
- [page.tsx (offline):1-50](file://app/offline/page.tsx#L1-L50)
- [route.ts (subscribe):1-23](file://app/api/notifications/subscribe/route.ts#L1-L23)
- [route.ts (unsubscribe):1-18](file://app/api/notifications/unsubscribe/route.ts#L1-L18)
- [route.ts (vapid-public-key):1-12](file://app/api/notifications/vapid-public-key/route.ts#L1-L12)

## Architecture Overview
The PWA architecture integrates browser APIs, an enhanced service worker with caching strategies, and server endpoints to deliver offline-ready behavior and push notifications.

```mermaid
sequenceDiagram
participant User as "User"
participant UI as "NotificationPrompt.tsx"
participant Hook as "useNotifications.ts"
participant SW as "sw.js"
participant API as "API Routes"
participant DB as "Prisma DB"
participant Offline as "Offline Page"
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
Note over SW : Network request fails
SW->>SW : networkFirstPage()
SW->>Offline : Serve offline page
SW->>User : Offline content displayed
```

**Diagram sources**
- [NotificationPrompt.tsx:1-89](file://components/NotificationPrompt.tsx#L1-L89)
- [useNotifications.ts:1-158](file://lib/useNotifications.ts#L1-L158)
- [sw.js:1-172](file://public/sw.js#L1-L172)
- [page.tsx (offline):1-50](file://app/offline/page.tsx#L1-L50)
- [route.ts (vapid-public-key):1-12](file://app/api/notifications/vapid-public-key/route.ts#L1-L12)
- [route.ts (subscribe):1-23](file://app/api/notifications/subscribe/route.ts#L1-L23)
- [schema.prisma:95-105](file://prisma/schema.prisma#L95-L105)

## Detailed Component Analysis

### Web App Manifest
- Purpose: Declares app identity, launch behavior, theming, icons, and shortcuts for installability and standalone experience.
- Key fields:
  - name, short_name, description: Branding and store-like listings
  - start_url, scope: Entry point and navigation scope
  - display, display_override: Standalone mode with minimal-ui fallback
  - orientation: Portrait-primary for mobile-first design
  - background_color, theme_color: Splash and UI theming
  - lang, dir: Localization settings
  - categories: App categorization for stores
  - icons: 192x192, 512x512 PNG assets with maskable support
  - shortcuts: Quick access to market exploration, product creation, and chat

```mermaid
flowchart TD
Start(["Manifest Load"]) --> Read["Read manifest fields"]
Read --> DisplayMode{"display == 'standalone'?"}
DisplayMode --> |Yes| Launch["Launch as app-like window"]
DisplayMode --> |No| Browser["Open in browser tab"]
Launch --> Icons["Use provided icons for splash/taskbar"]
Icons --> Shortcuts["Show app shortcuts"]
Shortcuts --> End(["Ready"])
Browser --> Icons
```

**Section sources**
- [manifest.ts:1-64](file://app/manifest.ts#L1-L64)

### Service Worker Configuration
- Lifecycle:
  - install: Precaches app shell and offline page individually to prevent single failures from aborting installation
  - activate: Claims clients and cleans up old caches
  - message: Handles SKIP_WAITING messages for immediate updates
- Caching Strategies:
  - networkFirstPage: Prioritizes network for pages with cache fallback to offline page
  - cacheFirst: Optimized for static assets with versioned cache names
  - Development mode disables runtime caching to prevent stale HMR bundles
- Push Notifications:
  - Parses JSON payload, constructs options (body, icon, badge, data, vibrate, tag), and shows notification
  - Enhanced click handling focuses existing windows or navigates to target URLs
- Version Management:
  - Uses versioned cache names for proper cache invalidation
  - Maintains keep set for essential caches

```mermaid
flowchart TD
SStart(["Fetch Request"]) --> CheckDev{"Development Mode?"}
CheckDev --> |Yes| Direct["Direct Network Request"]
CheckDev --> |No| Type{"Request Type"}
Type --> |Navigation| NetworkFirst["networkFirstPage()"]
Type --> |Static Asset| CacheFirst["cacheFirst()"]
NetworkFirst --> TryNetwork["Try Network First"]
TryNetwork --> Success{"Network Success?"}
Success --> |Yes| CacheResponse["Cache Response"]
Success --> |No| CacheFallback["Try Cached Page"]
CacheFallback --> OfflineFallback["Serve Offline Page"]
CacheFirst --> CheckCache["Check Cache"]
CheckCache --> Found{"Cache Found?"}
Found --> |Yes| ReturnCached["Return Cached"]
Found --> |No| FetchAsset["Fetch Asset"]
```

**Diagram sources**
- [sw.js:1-172](file://public/sw.js#L1-L172)

**Section sources**
- [sw.js:1-172](file://public/sw.js#L1-L172)

### Service Worker Registration
- Registers the SW at runtime with development and production URL variants
- Development mode uses `/sw.js?dev=1` to disable runtime caching
- Production mode registers `/sw.js` and triggers update checks
- Ensures SW is available for push subscriptions and background tasks
- Includes proper cleanup and error handling

```mermaid
sequenceDiagram
participant App as "ServiceWorkerRegister.tsx"
participant Nav as "navigator.serviceWorker"
participant SW as "sw.js"
App->>Nav : register(swUrl, { scope : "/" })
Nav-->>App : Registration object or Error
App->>App : Log result
alt Production
App->>SW : registration.update()
end
```

**Diagram sources**
- [ServiceWorkerRegister.tsx:1-44](file://components/ServiceWorkerRegister.tsx#L1-L44)
- [sw.js:1-172](file://public/sw.js#L1-L172)

**Section sources**
- [ServiceWorkerRegister.tsx:1-44](file://components/ServiceWorkerRegister.tsx#L1-L44)

### Installation Prompt
- Listens for beforeinstallprompt, prevents default, stores the event, and shows a floating install button
- Detects standalone mode to avoid showing prompt when already installed
- Handles userChoice outcomes and updates UI accordingly
- Improved UX with smooth animations and safe area support for mobile devices
- Properly cleans up event listeners on component unmount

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
UI->>UI : Clean up event listeners
```

**Diagram sources**
- [InstallPrompt.tsx:1-84](file://components/InstallPrompt.tsx#L1-L84)

**Section sources**
- [InstallPrompt.tsx:1-84](file://components/InstallPrompt.tsx#L1-L84)

### Notification Prompt and Subscription Lifecycle
- UI banner checks support, current permission, and persisted dismissal state
- On enable, requests permission and subscribes via the hook
- Dismissal is stored in localStorage to avoid repeated prompts
- Uses useSyncExternalStore for proper hydration handling
- Shows loading states during permission requests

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
- [useNotifications.ts:1-158](file://lib/useNotifications.ts#L1-L158)

**Section sources**
- [NotificationPrompt.tsx:1-89](file://components/NotificationPrompt.tsx#L1-L89)
- [useNotifications.ts:1-158](file://lib/useNotifications.ts#L1-L158)

### Offline Page
- Dedicated page shown when network requests fail during navigation
- Provides user-friendly messaging and retry functionality
- Styled consistently with the app's design system
- Served directly from the service worker's shell cache

```mermaid
flowchart TD
OStart(["Network Request Failed"]) --> CheckShell["Check Shell Cache"]
CheckShell --> HasOffline{"Offline Page Available?"}
HasOffline --> |Yes| ServeOffline["Serve Offline Page"]
HasOffline --> |No| ThrowError["Throw Network Error"]
ServeOffline --> UserAction["User clicks Retry"]
UserAction --> NavigateHome["Navigate to Home"]
```

**Diagram sources**
- [page.tsx (offline):1-50](file://app/offline/page.tsx#L1-L50)
- [sw.js:1-172](file://public/sw.js#L1-L172)

**Section sources**
- [page.tsx (offline):1-50](file://app/offline/page.tsx#L1-L50)
- [sw.js:1-172](file://public/sw.js#L1-L172)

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
- [useNotifications.ts:1-158](file://lib/useNotifications.ts#L1-L158)
- [route.ts (vapid-public-key):1-12](file://app/api/notifications/vapid-public-key/route.ts#L1-L12)
- [route.ts (subscribe):1-23](file://app/api/notifications/subscribe/route.ts#L1-L23)
- [route.ts (unsubscribe):1-18](file://app/api/notifications/unsubscribe/route.ts#L1-L18)
- [schema.prisma:95-105](file://prisma/schema.prisma#L95-L105)

**Section sources**
- [useNotifications.ts:1-158](file://lib/useNotifications.ts#L1-L158)
- [route.ts (subscribe):1-23](file://app/api/notifications/subscribe/route.ts#L1-L23)
- [route.ts (unsubscribe):1-18](file://app/api/notifications/unsubscribe/route.ts#L1-L18)
- [route.ts (vapid-public-key):1-12](file://app/api/notifications/vapid-public-key/route.ts#L1-L12)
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
- Service Worker dependencies:
  - Cache API for storage strategies
  - Push API for background notifications
  - Clients API for window management

```mermaid
graph LR
UI["NotificationPrompt.tsx"] --> Hook["useNotifications.ts"]
Hook --> SW["sw.js"]
Hook --> API_VAPID["GET /api/notifications/vapid-public-key"]
Hook --> API_SUB["POST /api/notifications/subscribe"]
Hook --> API_UNSUB["DELETE /api/notifications/unsubscribe"]
API_SUB --> DB["Prisma PushSubscription"]
API_UNSUB --> DB
SW --> CACHE["Cache API"]
SW --> PUSH["Push API"]
SW --> CLIENTS["Clients API"]
```

**Diagram sources**
- [NotificationPrompt.tsx:1-89](file://components/NotificationPrompt.tsx#L1-L89)
- [useNotifications.ts:1-158](file://lib/useNotifications.ts#L1-L158)
- [sw.js:1-172](file://public/sw.js#L1-L172)
- [route.ts (vapid-public-key):1-12](file://app/api/notifications/vapid-public-key/route.ts#L1-L12)
- [route.ts (subscribe):1-23](file://app/api/notifications/subscribe/route.ts#L1-L23)
- [route.ts (unsubscribe):1-18](file://app/api/notifications/unsubscribe/route.ts#L1-L18)
- [schema.prisma:95-105](file://prisma/schema.prisma#L95-L105)

**Section sources**
- [useNotifications.ts:1-158](file://lib/useNotifications.ts#L1-L158)
- [route.ts (subscribe):1-23](file://app/api/notifications/subscribe/route.ts#L1-L23)
- [route.ts (unsubscribe):1-18](file://app/api/notifications/unsubscribe/route.ts#L1-L18)
- [route.ts (vapid-public-key):1-12](file://app/api/notifications/vapid-public-key/route.ts#L1-L12)
- [schema.prisma:95-105](file://prisma/schema.prisma#L95-L105)

## Performance Considerations
- Lazy loading:
  - Defer heavy logic until user interaction (e.g., only request permission when the user taps “Enable”)
  - Use dynamic imports for non-critical modules
- Resource optimization:
  - Ensure icons are optimized PNGs and served with proper caching headers
  - Keep SW minimal; avoid unnecessary network calls during install/activate
  - Use versioned cache names for proper cache invalidation
- Network efficiency:
  - Implement network-first strategy for pages with cache fallback
  - Use cache-first strategy for static assets
  - Cache static assets and API responses where appropriate
  - Use efficient payloads for push notifications (minimize body size)
- Rendering performance:
  - Avoid re-renders in prompts by memoizing state and minimizing effect dependencies
  - Use useSyncExternalStore for proper hydration handling
- Mobile-specific:
  - Prefer lightweight animations and avoid blocking the main thread
  - Test on low-end devices and reduce layout thrashing
  - Support safe area insets for modern mobile devices
- Development experience:
  - Disable runtime caching in development to prevent stale HMR bundles
  - Use separate SW URLs for development and production environments

## Troubleshooting Guide
Common issues and resolutions:
- Service Worker not registering:
  - Verify HTTPS context and correct path
  - Check console errors from registration
  - Ensure SW file is reachable and valid
  - Check for proper scope configuration
- Push notifications not appearing:
  - Confirm permission is granted
  - Validate VAPID public key retrieval
  - Ensure subscription is saved and present in the database
  - Check SW push handler and notification options
  - Verify service worker is properly registered and active
- Installation prompt not shown:
  - Ensure manifest is valid and accessible
  - Verify icons exist and meet size requirements
  - Confirm beforeinstallprompt is not prevented elsewhere
  - Check if app is already installed (standalone mode)
- Offline functionality issues:
  - Verify offline page is included in precache list
  - Check network-first strategy implementation
  - Ensure shell cache contains required resources
  - Validate offline page styling and functionality
- Cross-browser differences:
  - Some browsers require explicit user gestures to show notifications
  - Safari may have different behaviors for background sync and push
  - Check for proper feature detection and fallbacks
- Debugging tips:
  - Open DevTools > Application > Service Workers to inspect registration and lifecycle
  - Use Network panel to verify API calls for VAPID key and subscription endpoints
  - Check LocalStorage for notification prompt dismissal flag
  - Monitor cache storage for proper caching strategies
  - Use console logs in service worker for debugging network requests

**Section sources**
- [ServiceWorkerRegister.tsx:1-44](file://components/ServiceWorkerRegister.tsx#L1-L44)
- [sw.js:1-172](file://public/sw.js#L1-L172)
- [useNotifications.ts:1-158](file://lib/useNotifications.ts#L1-L158)
- [NotificationPrompt.tsx:1-89](file://components/NotificationPrompt.tsx#L1-L89)
- [manifest.ts:1-64](file://app/manifest.ts#L1-L64)
- [page.tsx (offline):1-50](file://app/offline/page.tsx#L1-L50)

## Conclusion
Unimarket’s PWA implementation provides a comprehensive foundation for mobile-first experiences with enhanced capabilities:
- A well-defined manifest ensures consistent branding, installability, and quick access through shortcuts
- An enhanced service worker handles push notifications, implements robust caching strategies, and provides offline fallbacks
- Clear UI prompts guide users through installation and notification permissions with improved user experience
- Robust client-server flows manage subscriptions securely and persistently
- Dedicated offline page ensures graceful degradation when network connectivity is unavailable
- With careful attention to cross-browser behavior, performance optimization, and development experience, the platform delivers reliable mobile functionality