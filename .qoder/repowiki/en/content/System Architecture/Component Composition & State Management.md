# Component Composition & State Management

<cite>
**Referenced Files in This Document**
- [AuthProvider.tsx](file://components/providers/AuthProvider.tsx)
- [Navbar.tsx](file://components/Navbar.tsx)
- [UserSidebar.tsx](file://components/UserSidebar.tsx)
- [HomePage.tsx](file://app/home/page.tsx)
- [ProfilePage.tsx](file://app/profile/page.tsx)
- [ChatPage.tsx](file://app/chat/page.tsx)
- [ProductCard.tsx](file://components/ProductCard.tsx)
- [TermsAndConditions.tsx](file://components/TermsAndConditions.tsx)
- [CookiePolicy.tsx](file://components/CookiePolicy.tsx)
- [InstallPrompt.tsx](file://components/InstallPrompt.tsx)
- [NotificationPrompt.tsx](file://components/NotificationPrompt.tsx)
- [layout.tsx](file://app/layout.tsx)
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
This document explains how Unimarket composes its UI and manages state using React Context, focusing on AuthProvider as the single source of truth for authenticated user state and unread message counters. It also documents the modular composition pattern that separates primitives, navigation/layout components, domain components, and compliance/PWA components. Practical examples show how to avoid prop drilling, reuse components across pages, and synchronize state efficiently.

## Project Structure
Unimarket organizes code into clear layers:
- Providers under components/providers hold global state such as authentication and favorites.
- Navigation and layout components live at the top level and consume shared context.
- Domain components encapsulate business logic for marketplace features.
- Compliance and PWA components provide legal dialogs and progressive web app prompts.
- Pages under app/* compose these components and coordinate data fetching.

```mermaid
graph TB
subgraph "Providers"
AP["AuthProvider"]
FP["FavoritesProvider"]
end
subgraph "Layout & Navigation"
NL["Navbar"]
US["UserSidebar"]
end
subgraph "Domain Components"
PC["ProductCard"]
end
subgraph "Compliance & PWA"
TAC["TermsAndConditions"]
CP["CookiePolicy"]
IP["InstallPrompt"]
NP["NotificationPrompt"]
end
subgraph "Pages"
HP["HomePage"]
PP["ProfilePage"]
CPg["ChatPage"]
end
AP --> NL
AP --> US
AP --> HP
AP --> PP
AP --> CPg
NL --> US
NL --> PC
US --> TAC
US --> CP
CPg --> NP
FP --> PC
```

**Diagram sources**
- [layout.tsx:23-42](file://app/layout.tsx#L23-L42)
- [AuthProvider.tsx:26-102](file://components/providers/AuthProvider.tsx#L26-L102)
- [Navbar.tsx:11-127](file://components/Navbar.tsx#L11-L127)
- [UserSidebar.tsx:21-138](file://components/UserSidebar.tsx#L21-L138)
- [ProductCard.tsx:12-97](file://components/ProductCard.tsx#L12-L97)
- [TermsAndConditions.tsx:5-199](file://components/TermsAndConditions.tsx#L5-L199)
- [CookiePolicy.tsx:5-222](file://components/CookiePolicy.tsx#L5-L222)
- [InstallPrompt.tsx:10-71](file://components/InstallPrompt.tsx#L10-L71)
- [NotificationPrompt.tsx:13-89](file://components/NotificationPrompt.tsx#L13-L89)
- [HomePage.tsx:16-161](file://app/home/page.tsx#L16-L161)
- [ProfilePage.tsx:17-461](file://app/profile/page.tsx#L17-L461)
- [ChatPage.tsx:15-415](file://app/chat/page.tsx#L15-L415)

**Section sources**
- [layout.tsx:23-42](file://app/layout.tsx#L23-L42)

## Core Components
- AuthProvider provides a centralized context with user, loading, unreadCount, refreshUser, refreshUnreadCount, setUser, and logout. It fetches the current user and unread count, sets up periodic polling for unread messages, and clears local storage on logout.
- Navbar consumes user and unreadCount from context to render navigation links, profile avatar, and unread badges without prop drilling.
- UserSidebar renders user info, menu items, legal links, and logout action, all sourced from context.
- HomePage, ProfilePage, and ChatPage read user and unreadCount directly from context, avoiding duplication of auth checks and unread requests.
- ProductCard is a reusable domain component that displays product details and integrates with FavoritesProvider.
- TermsAndConditions and CookiePolicy are self-contained compliance modals.
- InstallPrompt and NotificationPrompt implement PWA behaviors and push notification prompts.

Key patterns:
- React Context as the single source of truth for authentication and unread counters.
- Direct consumption via useAuth avoids prop drilling.
- Periodic polling and event-driven updates keep unread counts synchronized.
- Modular composition separates concerns by layer.

**Section sources**
- [AuthProvider.tsx:14-112](file://components/providers/AuthProvider.tsx#L14-L112)
- [Navbar.tsx:11-127](file://components/Navbar.tsx#L11-L127)
- [UserSidebar.tsx:21-138](file://components/UserSidebar.tsx#L21-L138)
- [HomePage.tsx:16-161](file://app/home/page.tsx#L16-L161)
- [ProfilePage.tsx:17-461](file://app/profile/page.tsx#L17-L461)
- [ChatPage.tsx:15-415](file://app/chat/page.tsx#L15-L415)
- [ProductCard.tsx:12-97](file://components/ProductCard.tsx#L12-L97)
- [TermsAndConditions.tsx:5-199](file://components/TermsAndConditions.tsx#L5-L199)
- [CookiePolicy.tsx:5-222](file://components/CookiePolicy.tsx#L5-L222)
- [InstallPrompt.tsx:10-71](file://components/InstallPrompt.tsx#L10-L71)
- [NotificationPrompt.tsx:13-89](file://components/NotificationPrompt.tsx#L13-L89)

## Architecture Overview
The root layout wraps the application with providers. AuthProvider sits outside Navbar so every page can access user and unreadCount through context. Navbar and UserSidebar render navigation and user controls. Domain components like ProductCard are reused across pages. Compliance and PWA components are independent and can be embedded where needed.

```mermaid
sequenceDiagram
participant Root as "RootLayout"
participant Provider as "AuthProvider"
participant Nav as "Navbar"
participant Sidebar as "UserSidebar"
participant Page as "HomePage / ProfilePage / ChatPage"
Root->>Provider : Wrap children with AuthProvider
Provider-->>Nav : Provide {user, loading, unreadCount, refreshUser, refreshUnreadCount, setUser, logout}
Provider-->>Sidebar : Provide same context
Provider-->>Page : Provide same context
Nav->>Provider : Read user and unreadCount
Sidebar->>Provider : Read user and unreadCount
Page->>Provider : Read user and unreadCount
Note over Provider : Polls /api/auth/me and /api/chat/unread<br/>Clears localStorage on logout
```

**Diagram sources**
- [layout.tsx:23-42](file://app/layout.tsx#L23-L42)
- [AuthProvider.tsx:26-102](file://components/providers/AuthProvider.tsx#L26-L102)
- [Navbar.tsx:11-127](file://components/Navbar.tsx#L11-L127)
- [UserSidebar.tsx:21-138](file://components/UserSidebar.tsx#L21-L138)
- [HomePage.tsx:16-161](file://app/home/page.tsx#L16-L161)
- [ProfilePage.tsx:17-461](file://app/profile/page.tsx#L17-L461)
- [ChatPage.tsx:15-415](file://app/chat/page.tsx#L15-L415)

## Detailed Component Analysis

### AuthProvider: Single Source of Truth
AuthProvider centralizes:
- Authentication state (user, loading).
- Unread message counter (unreadCount).
- Refresh functions (refreshUser, refreshUnreadCount).
- Logout flow (server call, localStorage cleanup, route redirect, router refresh).

It uses useEffect to:
- Fetch the current user on mount and pathname changes.
- Fetch unread count when user exists and set an interval to poll every 8 seconds.
- Reset unread count to zero when no user is present.

```mermaid
flowchart TD
Start(["Mount"]) --> CheckUser["Fetch /api/auth/me"]
CheckUser --> SetUser{"Response OK?"}
SetUser --> |Yes| UpdateUser["Set user state"]
SetUser --> |No| ClearUser["Set user null"]
UpdateUser --> PollUnread["Fetch /api/chat/unread"]
ClearUser --> SkipPoll["Skip unread polling"]
PollUnread --> Interval["Set interval every 8s"]
Interval --> Cleanup["On unmount or user change, clear interval"]
Logout["Call logout()"] --> ServerLogout["POST /api/auth/logout"]
ServerLogout --> LocalCleanup["Remove localStorage 'user'"]
LocalCleanup --> Redirect["Push /auth/login and refresh"]
```

**Diagram sources**
- [AuthProvider.tsx:33-86](file://components/providers/AuthProvider.tsx#L33-L86)

Practical usage examples:
- Navbar reads user and unreadCount to conditionally render links and badges.
- UserSidebar reads user and unreadCount to display profile info and badge.
- HomePage reads user and unreadCount to guard routes and show metrics.
- ProfilePage reads user and uses setUser to clear session after account deletion.
- ChatPage calls refreshUnreadCount after marking messages as read.

Avoiding prop drilling:
- Instead of passing user and unreadCount down through multiple layers, components call useAuth directly.
- This reduces coupling and keeps components focused on their responsibilities.

Reusability patterns:
- ProductCard is a pure domain component that receives product data and integrates with FavoritesProvider.
- TermsAndConditions and CookiePolicy are self-contained modals used inside UserSidebar.
- InstallPrompt and NotificationPrompt are standalone PWA components that can be mounted anywhere.

**Section sources**
- [AuthProvider.tsx:14-112](file://components/providers/AuthProvider.tsx#L14-L112)
- [Navbar.tsx:11-127](file://components/Navbar.tsx#L11-L127)
- [UserSidebar.tsx:21-138](file://components/UserSidebar.tsx#L21-L138)
- [HomePage.tsx:16-161](file://app/home/page.tsx#L16-L161)
- [ProfilePage.tsx:17-461](file://app/profile/page.tsx#L17-L461)
- [ChatPage.tsx:15-415](file://app/chat/page.tsx#L15-L415)
- [ProductCard.tsx:12-97](file://components/ProductCard.tsx#L12-L97)
- [TermsAndConditions.tsx:5-199](file://components/TermsAndConditions.tsx#L5-L199)
- [CookiePolicy.tsx:5-222](file://components/CookiePolicy.tsx#L5-L222)
- [InstallPrompt.tsx:10-71](file://components/InstallPrompt.tsx#L10-L71)
- [NotificationPrompt.tsx:13-89](file://components/NotificationPrompt.tsx#L13-L89)

### Navbar: Navigation Without Prop Drilling
Navbar consumes user and unreadCount from context to:
- Render active link styles based on pathname.
- Show unread badge on Messages link.
- Display profile avatar and name for logged-in users.
- Provide login/register links for guests.

It also mounts UserSidebar and toggles it open/closed.

```mermaid
sequenceDiagram
participant Router as "Next Router"
participant Nav as "Navbar"
participant Auth as "AuthProvider"
participant Sidebar as "UserSidebar"
Router->>Nav : Navigate between routes
Nav->>Auth : Read user and unreadCount
Nav->>Nav : Compute isActive(href)
Nav->>Sidebar : Toggle isOpen state
Sidebar->>Auth : Read user and unreadCount
Sidebar->>Auth : Call logout()
```

**Diagram sources**
- [Navbar.tsx:11-127](file://components/Navbar.tsx#L11-L127)
- [UserSidebar.tsx:21-138](file://components/UserSidebar.tsx#L21-L138)
- [AuthProvider.tsx:77-86](file://components/providers/AuthProvider.tsx#L77-L86)

**Section sources**
- [Navbar.tsx:11-127](file://components/Navbar.tsx#L11-L127)
- [UserSidebar.tsx:21-138](file://components/UserSidebar.tsx#L21-L138)

### UserSidebar: Menu, Legal Links, and Logout
UserSidebar:
- Renders user profile summary using Avatar and context user.
- Lists menu items including Messages with unread badge.
- Embeds TermsAndConditions and CookiePolicy.
- Calls logout from context to perform server-side logout and client-side cleanup.

**Section sources**
- [UserSidebar.tsx:21-138](file://components/UserSidebar.tsx#L21-L138)
- [TermsAndConditions.tsx:5-199](file://components/TermsAndConditions.tsx#L5-L199)
- [CookiePolicy.tsx:5-222](file://components/CookiePolicy.tsx#L5-L222)

### HomePage: Dashboard Metrics and Quick Actions
HomePage:
- Guards route by redirecting to login if not authenticated.
- Reads user and unreadCount from context.
- Fetches seller products to compute active and sold counts.
- Displays quick navigation cards including Messages with unread hint.

**Section sources**
- [HomePage.tsx:16-161](file://app/home/page.tsx#L16-L161)

### ProfilePage: Account Data, Orders, and Deletion Flow
ProfilePage:
- Uses setUser from context to clear session after successful account deletion.
- Loads active/sold products and orders in parallel.
- Provides cancel reservation flows and confirmation modal.
- Reuses ProductCard for product listings.

**Section sources**
- [ProfilePage.tsx:17-461](file://app/profile/page.tsx#L17-L461)
- [ProductCard.tsx:12-97](file://components/ProductCard.tsx#L12-L97)

### ChatPage: Real-Time Messaging and Unread Synchronization
ChatPage:
- Reads currentUser and refreshUnreadCount from context.
- Fetches conversations and messages, marks messages as read, and updates unread count.
- Subscribes to Server-Sent Events for real-time updates.
- Includes NotificationPrompt for push notifications.

```mermaid
sequenceDiagram
participant Chat as "ChatContent"
participant Auth as "AuthProvider"
participant API as "Chat API"
participant SSE as "Server-Sent Events"
Chat->>API : GET /api/chat
API-->>Chat : Conversations
Chat->>API : GET /api/chat/{id}
API-->>Chat : Messages
Chat->>API : PATCH /api/chat/{id}/read
Chat->>Auth : refreshUnreadCount()
Auth->>API : GET /api/chat/unread
API-->>Auth : unreadCount
SSE-->>Chat : Incoming Message
Chat->>API : GET /api/chat (poll fallback)
```

**Diagram sources**
- [ChatPage.tsx:45-126](file://app/chat/page.tsx#L45-L126)
- [AuthProvider.tsx:51-61](file://components/providers/AuthProvider.tsx#L51-L61)

**Section sources**
- [ChatPage.tsx:15-415](file://app/chat/page.tsx#L15-L415)

### ProductCard: Reusable Domain Component
ProductCard:
- Displays product image, title, price, category, and seller info.
- Integrates with FavoritesProvider to toggle favorite status.
- Avoids knowledge of authentication; relies on props and provider context.

**Section sources**
- [ProductCard.tsx:12-97](file://components/ProductCard.tsx#L12-L97)

### Compliance and PWA Components
- TermsAndConditions and CookiePolicy are self-contained modals with local open/close state. They are embedded in UserSidebar for easy access.
- InstallPrompt listens for beforeinstallprompt and shows a floating install button.
- NotificationPrompt uses useNotifications hook and persists dismissal in localStorage.

**Section sources**
- [TermsAndConditions.tsx:5-199](file://components/TermsAndConditions.tsx#L5-L199)
- [CookiePolicy.tsx:5-222](file://components/CookiePolicy.tsx#L5-L222)
- [InstallPrompt.tsx:10-71](file://components/InstallPrompt.tsx#L10-L71)
- [NotificationPrompt.tsx:13-89](file://components/NotificationPrompt.tsx#L13-L89)

## Dependency Analysis
The dependency graph shows how components depend on providers and each other:
- AuthProvider is consumed by Navbar, UserSidebar, HomePage, ProfilePage, and ChatPage.
- Navbar depends on UserSidebar and ui primitives.
- UserSidebar depends on TermsAndConditions and CookiePolicy.
- ChatPage depends on NotificationPrompt and ui primitives.
- ProductCard depends on FavoritesProvider and ui primitives.

```mermaid
graph LR
AP["AuthProvider"] --> NAV["Navbar"]
AP --> US["UserSidebar"]
AP --> HP["HomePage"]
AP --> PP["ProfilePage"]
AP --> CPg["ChatPage"]
NAV --> US
NAV --> UI["ui Primitives"]
US --> TAC["TermsAndConditions"]
US --> CP["CookiePolicy"]
CPg --> NP["NotificationPrompt"]
CPg --> UI
PC["ProductCard"] --> FP["FavoritesProvider"]
PC --> UI
```

**Diagram sources**
- [AuthProvider.tsx:26-102](file://components/providers/AuthProvider.tsx#L26-L102)
- [Navbar.tsx:11-127](file://components/Navbar.tsx#L11-L127)
- [UserSidebar.tsx:21-138](file://components/UserSidebar.tsx#L21-L138)
- [HomePage.tsx:16-161](file://app/home/page.tsx#L16-L161)
- [ProfilePage.tsx:17-461](file://app/profile/page.tsx#L17-L461)
- [ChatPage.tsx:15-415](file://app/chat/page.tsx#L15-L415)
- [ProductCard.tsx:12-97](file://components/ProductCard.tsx#L12-L97)
- [TermsAndConditions.tsx:5-199](file://components/TermsAndConditions.tsx#L5-L199)
- [CookiePolicy.tsx:5-222](file://components/CookiePolicy.tsx#L5-L222)
- [InstallPrompt.tsx:10-71](file://components/InstallPrompt.tsx#L10-L71)
- [NotificationPrompt.tsx:13-89](file://components/NotificationPrompt.tsx#L13-L89)

**Section sources**
- [layout.tsx:23-42](file://app/layout.tsx#L23-L42)

## Performance Considerations
- Centralized polling: AuthProvider polls unread count every 8 seconds only when a user is present, preventing unnecessary network traffic.
- Event-driven updates: ChatPage uses Server-Sent Events for real-time messages and falls back to polling every 15 seconds for multi-instance deployments.
- Conditional rendering: Navbar and UserSidebar render minimal markup when user is null, reducing DOM work.
- Parallel data loading: ProfilePage loads products and orders concurrently using Promise.all to reduce total load time.
- LocalStorage cleanup: Logout removes stale user data to prevent inconsistent state across sessions.
- Hydration safety: NotificationPrompt uses useSyncExternalStore to safely handle hydration differences between server and client.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- Unread badge not updating: Ensure refreshUnreadCount is called after marking messages as read in ChatPage and that AuthProvider’s interval is running.
- Stale user after logout: Verify logout clears localStorage and redirects to login; check that router.refresh is invoked.
- Hydration mismatch in NotificationPrompt: Confirm useSyncExternalStore returns consistent values during SSR and CSR.
- Duplicate requests: Avoid calling refreshUser or refreshUnreadCount manually in multiple places; rely on AuthProvider’s lifecycle.

**Section sources**
- [AuthProvider.tsx:51-86](file://components/providers/AuthProvider.tsx#L51-L86)
- [ChatPage.tsx:89-126](file://app/chat/page.tsx#L89-L126)
- [NotificationPrompt.tsx:13-89](file://components/NotificationPrompt.tsx#L13-L89)

## Conclusion
Unimarket’s architecture leverages React Context to centralize authentication and unread counters, eliminating duplicate requests and prop drilling. The modular composition pattern cleanly separates primitives, navigation/layout, domain, and compliance/PWA components. AuthProvider orchestrates data fetching, polling, and logout, while pages and components consume context directly. This design improves maintainability, performance, and user experience across the application.

[No sources needed since this section summarizes without analyzing specific files]