# Routing & Navigation

<cite>
**Referenced Files in This Document**
- [app/layout.tsx](file://app/layout.tsx)
- [app/page.tsx](file://app/page.tsx)
- [components/Navbar.tsx](file://components/Navbar.tsx)
- [components/UserSidebar.tsx](file://components/UserSidebar.tsx)
- [app/home/layout.tsx](file://app/home/layout.tsx)
- [app/home/page.tsx](file://app/home/page.tsx)
- [app/market/page.tsx](file://app/market/page.tsx)
- [app/market/[id]/page.tsx](file://app/market/[id]/page.tsx)
- [app/auth/login/page.tsx](file://app/auth/login/page.tsx)
- [app/profile/page.tsx](file://app/profile/page.tsx)
- [app/chat/page.tsx](file://app/chat/page.tsx)
- [components/providers/AuthProvider.tsx](file://components/providers/AuthProvider.tsx)
- [proxy.ts](file://proxy.ts)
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
This document explains the Unimarket routing and navigation system built with Next.js App Router. It covers file-based routing, layout composition, nested routes, dynamic segments, protected routes via middleware patterns, the Navbar integration with authentication state and responsive design, route parameters and query strings, programmatic navigation, SEO metadata, loading states, shared UI elements, error boundaries, and guidance for adding new routes while keeping consistent navigation patterns.

## Project Structure
Unimarket uses a feature-oriented folder structure under app/ that maps directly to URL paths:
- Root layout and global providers are defined at app/layout.tsx.
- Public pages live at app/page.tsx (landing), app/market/*, app/users/[id], etc.
- Protected areas include app/home/*, app/profile/*, app/chat, and app/ai-support.
- Authentication flows are under app/auth/*.
- The root Navbar is rendered in the root layout so it wraps all pages.

```mermaid
graph TB
A["Root Layout<br/>app/layout.tsx"] --> B["Navbar<br/>components/Navbar.tsx"]
A --> C["AuthProvider<br/>components/providers/AuthProvider.tsx"]
A --> D["Pages<br/>app/page.tsx"]
D --> E["Landing Page<br/>app/page.tsx"]
B --> F["User Sidebar<br/>components/UserSidebar.tsx"]
subgraph "Market"
M1["Market List<br/>app/market/page.tsx"]
M2["Product Detail<br/>app/market/[id]/page.tsx"]
end
subgraph "Protected"
H1["Home Dashboard<br/>app/home/page.tsx"]
P1["Profile<br/>app/profile/page.tsx"]
C1["Chat<br/>app/chat/page.tsx"]
end
subgraph "Auth"
L1["Login<br/>app/auth/login/page.tsx"]
end
A --> M1
A --> M2
A --> H1
A --> P1
A --> C1
A --> L1
```

**Diagram sources**
- [app/layout.tsx:1-43](file://app/layout.tsx#L1-L43)
- [components/Navbar.tsx:1-127](file://components/Navbar.tsx#L1-L127)
- [components/UserSidebar.tsx:1-138](file://components/UserSidebar.tsx#L1-L138)
- [app/page.tsx:1-116](file://app/page.tsx#L1-L116)
- [app/market/page.tsx:1-302](file://app/market/page.tsx#L1-L302)
- [app/market/[id]/page.tsx:1-71](file://app/market/[id]/page.tsx#L1-L71)
- [app/home/page.tsx:1-161](file://app/home/page.tsx#L1-L161)
- [app/profile/page.tsx:1-461](file://app/profile/page.tsx#L1-L461)
- [app/chat/page.tsx:1-415](file://app/chat/page.tsx#L1-L415)
- [app/auth/login/page.tsx:1-161](file://app/auth/login/page.tsx#L1-L161)

**Section sources**
- [app/layout.tsx:1-43](file://app/layout.tsx#L1-L43)
- [app/page.tsx:1-116](file://app/page.tsx#L1-L116)

## Core Components
- Root layout provides global metadata, theme, providers, and renders the Navbar and page content.
- Navbar integrates navigation links, active link highlighting, user authentication state, unread message badge, and responsive behavior.
- UserSidebar offers a slide-out menu with authenticated-only links and logout.
- AuthProvider centralizes user session state, unread count polling, and logout flow.

Key responsibilities:
- Metadata and viewport configuration at the root layout.
- Global providers wrapping application components.
- Consistent header across all routes.
- Client-side navigation using Next.js Link and router utilities.

**Section sources**
- [app/layout.tsx:1-43](file://app/layout.tsx#L1-L43)
- [components/Navbar.tsx:1-127](file://components/Navbar.tsx#L1-L127)
- [components/UserSidebar.tsx:1-138](file://components/UserSidebar.tsx#L1-L138)
- [components/providers/AuthProvider.tsx:1-112](file://components/providers/AuthProvider.tsx#L1-L112)

## Architecture Overview
The routing architecture combines:
- File-based routes from the app directory.
- Layouts for shared chrome and context.
- Middleware-like proxy for protecting routes and redirecting unauthenticated users.
- Client-side providers for auth state and UI interactions.

```mermaid
sequenceDiagram
participant Browser as "Browser"
participant Proxy as "Proxy Middleware<br/>proxy.ts"
participant Server as "Next.js App Router"
participant Layout as "Root Layout<br/>app/layout.tsx"
participant Page as "Page Component"
participant Auth as "AuthProvider<br/>components/providers/AuthProvider.tsx"
Browser->>Proxy : Request /home or /auth/login
Proxy->>Proxy : Check pathname against protected/auth prefixes
alt Protected and no session
Proxy-->>Browser : Redirect to /auth/login?redirect=<target>
else Auth page and already logged in
Proxy-->>Browser : Redirect to /market
else Allowed
Proxy->>Server : Continue
Server->>Layout : Render root layout
Layout->>Auth : Provide auth context
Layout->>Page : Render matched page
Page->>Auth : Read user/unreadCount
end
```

**Diagram sources**
- [proxy.ts:1-62](file://proxy.ts#L1-L62)
- [app/layout.tsx:1-43](file://app/layout.tsx#L1-L43)
- [components/providers/AuthProvider.tsx:1-112](file://components/providers/AuthProvider.tsx#L1-L112)

## Detailed Component Analysis

### File-Based Routing and Layouts
- Root layout defines global metadata, theme color, and providers. It renders Navbar and children.
- Home layout exists but currently returns children unchanged; it can be extended for home-specific chrome.
- Pages implement their own client logic and data fetching.

```mermaid
flowchart TD
Start(["Route Match"]) --> Layout["Root Layout<br/>app/layout.tsx"]
Layout --> Children{"Nested Layout?"}
Children --> |Yes| Nested["Home Layout<br/>app/home/layout.tsx"]
Children --> |No| Page["Page Component"]
Nested --> Page
Page --> End(["Rendered Output"])
```

**Diagram sources**
- [app/layout.tsx:1-43](file://app/layout.tsx#L1-L43)
- [app/home/layout.tsx:1-6](file://app/home/layout.tsx#L1-L6)

**Section sources**
- [app/layout.tsx:1-43](file://app/layout.tsx#L1-L43)
- [app/home/layout.tsx:1-6](file://app/home/layout.tsx#L1-L6)

### Dynamic Segments and Product Detail Route
- The product detail route uses a dynamic segment [id].
- generateMetadata builds SEO metadata per product, including title, description, and Open Graph fields.
- The server component validates the id, fetches product data, serializes dates, and passes them to a client component.

```mermaid
flowchart TD
A["Request /market/:id"] --> B["parseId(id)"]
B --> C{"Valid integer > 0?"}
C --> |No| D["notFound()"]
C --> |Yes| E["getProductById(id)"]
E --> F{"Fetch success?"}
F --> |No| D
F --> |Yes| G["generateMetadata(title, description, OG)"]
G --> H["Serialize dates"]
H --> I["Render ProductDetailClient(initialProduct)"]
```

**Diagram sources**
- [app/market/[id]/page.tsx:1-71](file://app/market/[id]/page.tsx#L1-L71)

**Section sources**
- [app/market/[id]/page.tsx:1-71](file://app/market/[id]/page.tsx#L1-L71)

### Market Listing: Query Strings and Filters
- The market list page composes query parameters for search, category, status, sort, pagination, and favorites filter.
- Debounced search reduces API calls; AbortController cancels stale requests.
- Loading skeletons and empty states improve UX.

```mermaid
flowchart TD
Start(["User changes filters/search"]) --> Build["Build URLSearchParams<br/>page, limit, sort, status, search, categoryId"]
Build --> Fetch["fetch('/api/products?...')"]
Fetch --> Update["Set products, totalPages, totalItems"]
Update --> Render["Render grid or empty state"]
Render --> End(["Done"])
```

**Diagram sources**
- [app/market/page.tsx:1-302](file://app/market/page.tsx#L1-L302)

**Section sources**
- [app/market/page.tsx:1-302](file://app/market/page.tsx#L1-L302)

### Protected Routes: Middleware Pattern
- A proxy function acts as middleware to protect specific route prefixes and handle redirects for auth pages.
- It checks the session cookie, verifies JWT, and either allows access or redirects to login with a safe redirect parameter.

```mermaid
flowchart TD
Req(["Incoming Request"]) --> Check["Check pathname vs PROTECTED_PREFIXES / AUTH_REDIRECT_PREFIXES"]
Check --> |Not relevant| Allow["NextResponse.next()"]
Check --> |Protected| Session["Read cookie token"]
Session --> Verify["verifyEdgeJwt(token)"]
Verify --> |No session| Redirect["Redirect to /auth/login?redirect=<target>"]
Verify --> |Session present| Allow
Check --> |Auth page| HasSession{"Has session?"}
HasSession --> |Yes| ToMarket["Redirect to /market"]
HasSession --> |No| Allow
```

**Diagram sources**
- [proxy.ts:1-62](file://proxy.ts#L1-L62)

**Section sources**
- [proxy.ts:1-62](file://proxy.ts#L1-L62)

### Navbar Integration and Responsive Design
- Navbar renders different navigation items based on authentication state.
- Active link detection uses usePathname to highlight current section.
- Unread message badge updates from AuthProvider.
- On mobile, a sidebar toggle opens UserSidebar for authenticated users.

```mermaid
classDiagram
class Navbar {
+user
+unreadCount
+isSidebarOpen
+isActive(href)
+navLinkClass(href)
}
class UserSidebar {
+isOpen
+onClose()
+menuItems
+handleLogout()
}
class AuthProvider {
+user
+loading
+unreadCount
+logout()
}
Navbar --> AuthProvider : "reads user/unreadCount"
Navbar --> UserSidebar : "opens/closes"
```

**Diagram sources**
- [components/Navbar.tsx:1-127](file://components/Navbar.tsx#L1-L127)
- [components/UserSidebar.tsx:1-138](file://components/UserSidebar.tsx#L1-L138)
- [components/providers/AuthProvider.tsx:1-112](file://components/providers/AuthProvider.tsx#L1-L112)

**Section sources**
- [components/Navbar.tsx:1-127](file://components/Navbar.tsx#L1-L127)
- [components/UserSidebar.tsx:1-138](file://components/UserSidebar.tsx#L1-L138)

### Programmatic Navigation and Query Parameters
- Login form reads redirect from searchParams, validates it, and navigates after successful login.
- Home dashboard redirects unauthenticated users to login with a redirect parameter.
- Profile page uses programmatic navigation to public user profile and edit profile.
- Chat page reads conversation id and productId from query string to preselect and show context.

Examples of usage:
- Reading query params: useSearchParams().
- Navigating: useRouter().push() or replace().
- Safe redirect validation before navigation.

**Section sources**
- [app/auth/login/page.tsx:1-161](file://app/auth/login/page.tsx#L1-L161)
- [app/home/page.tsx:1-161](file://app/home/page.tsx#L1-L161)
- [app/profile/page.tsx:1-461](file://app/profile/page.tsx#L1-L461)
- [app/chat/page.tsx:1-415](file://app/chat/page.tsx#L1-L415)

### SEO and Metadata Management
- Root layout sets default title template and description.
- Product detail page generates per-route metadata including Open Graph fields and images.
- Ensure each dynamic route exports generateMetadata to provide rich previews.

**Section sources**
- [app/layout.tsx:1-43](file://app/layout.tsx#L1-L43)
- [app/market/[id]/page.tsx:1-71](file://app/market/[id]/page.tsx#L1-L71)

### Loading States and Error Boundaries
- Market listing shows skeleton cards while loading and an empty state when no results match.
- Home dashboard shows skeleton placeholders until user data loads.
- Chat page wraps content in Suspense with fallback text.
- Product detail route calls notFound() for invalid or missing products.

Best practices:
- Use Suspense for async data dependencies.
- Show meaningful skeletons and empty states.
- Call notFound() for invalid dynamic segments to trigger Next.js 404 handling.

**Section sources**
- [app/market/page.tsx:1-302](file://app/market/page.tsx#L1-L302)
- [app/home/page.tsx:1-161](file://app/home/page.tsx#L1-L161)
- [app/chat/page.tsx:1-415](file://app/chat/page.tsx#L1-L415)
- [app/market/[id]/page.tsx:1-71](file://app/market/[id]/page.tsx#L1-L71)

### Relationship Between Layouts and Pages, Shared UI Elements
- Root layout wraps all pages with Navbar and providers.
- Home layout is available for future home-specific chrome.
- Shared UI includes Avatar, Icons, Badge, ConfirmModal used across pages.
- ProductCard is reused in market and profile sections.

Guidelines:
- Keep global chrome in layouts.
- Reuse shared components for consistency.
- Place page-specific logic in page components.

**Section sources**
- [app/layout.tsx:1-43](file://app/layout.tsx#L1-L43)
- [app/home/layout.tsx:1-6](file://app/home/layout.tsx#L1-L6)
- [app/profile/page.tsx:1-461](file://app/profile/page.tsx#L1-L461)

### Implementing New Routes and Maintaining Navigation Patterns
Steps to add a new route:
1. Create a folder under app/ matching the desired path.
2. Add a page.tsx for the route.
3. If the route needs protection, add its prefix to PROTECTED_PREFIXES in proxy.ts and update matcher accordingly.
4. If the route needs metadata, export generateMetadata in the page.
5. Add navigation links in Navbar and/or UserSidebar to keep navigation consistent.
6. Use Suspense and loading skeletons for better UX.
7. For dynamic segments, validate inputs and call notFound() when invalid.

Consistency tips:
- Use Link for declarative navigation and useRouter for programmatic navigation.
- Centralize auth state via AuthProvider.
- Follow existing naming conventions for components and styles.

**Section sources**
- [proxy.ts:1-62](file://proxy.ts#L1-L62)
- [components/Navbar.tsx:1-127](file://components/Navbar.tsx#L1-L127)
- [components/UserSidebar.tsx:1-138](file://components/UserSidebar.tsx#L1-L138)
- [components/providers/AuthProvider.tsx:1-112](file://components/providers/AuthProvider.tsx#L1-L112)

## Dependency Analysis
High-level relationships between routing and navigation components:

```mermaid
graph LR
Root["Root Layout<br/>app/layout.tsx"] --> Nav["Navbar<br/>components/Navbar.tsx"]
Root --> Auth["AuthProvider<br/>components/providers/AuthProvider.tsx"]
Nav --> Side["UserSidebar<br/>components/UserSidebar.tsx"]
Nav --> Pages["Pages<br/>app/*/page.tsx"]
Auth --> Pages
Proxy["Proxy Middleware<br/>proxy.ts"] --> Pages
```

**Diagram sources**
- [app/layout.tsx:1-43](file://app/layout.tsx#L1-L43)
- [components/Navbar.tsx:1-127](file://components/Navbar.tsx#L1-L127)
- [components/UserSidebar.tsx:1-138](file://components/UserSidebar.tsx#L1-L138)
- [components/providers/AuthProvider.tsx:1-112](file://components/providers/AuthProvider.tsx#L1-L112)
- [proxy.ts:1-62](file://proxy.ts#L1-L62)

**Section sources**
- [app/layout.tsx:1-43](file://app/layout.tsx#L1-L43)
- [components/Navbar.tsx:1-127](file://components/Navbar.tsx#L1-L127)
- [components/UserSidebar.tsx:1-138](file://components/UserSidebar.tsx#L1-L138)
- [components/providers/AuthProvider.tsx:1-112](file://components/providers/AuthProvider.tsx#L1-L112)
- [proxy.ts:1-62](file://proxy.ts#L1-L62)

## Performance Considerations
- Debounce search input to reduce API calls.
- Use AbortController to cancel in-flight requests when filters change.
- Prefer server-generated metadata for SEO to avoid client overhead.
- Use Suspense for streaming UI during data loading.
- Avoid unnecessary re-renders by memoizing callbacks where appropriate.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- Redirect loops on protected routes: ensure proxy matcher includes the new route prefix and that login redirects use a safe target.
- Missing metadata on dynamic routes: export generateMetadata and validate parameters before fetching data.
- Stale search results: debounce input and abort previous requests.
- Unread badge not updating: verify refreshUnreadCount is called after marking messages as read.

**Section sources**
- [proxy.ts:1-62](file://proxy.ts#L1-L62)
- [app/market/[id]/page.tsx:1-71](file://app/market/[id]/page.tsx#L1-L71)
- [app/market/page.tsx:1-302](file://app/market/page.tsx#L1-L302)
- [app/chat/page.tsx:1-415](file://app/chat/page.tsx#L1-L415)

## Conclusion
Unimarket’s routing and navigation system leverages Next.js App Router conventions, a lightweight middleware pattern for protection, and client-side providers for consistent state management. By following the outlined patterns—using layouts for shared chrome, exporting metadata for SEO, implementing robust loading and error states, and maintaining consistent navigation—you can extend the application safely and predictably.

[No sources needed since this section summarizes without analyzing specific files]