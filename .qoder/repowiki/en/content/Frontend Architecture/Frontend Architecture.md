# Frontend Architecture

<cite>
**Referenced Files in This Document**
- [README.md](file://README.md)
- [package.json](file://package.json)
- [next.config.ts](file://next.config.ts)
- [app/layout.tsx](file://app/layout.tsx)
- [app/page.tsx](file://app/page.tsx)
- [app/home/layout.tsx](file://app/home/layout.tsx)
- [app/home/page.tsx](file://app/home/page.tsx)
- [app/market/[id]/page.tsx](file://app/market/[id]/page.tsx)
- [components/Navbar.tsx](file://components/Navbar.tsx)
- [components/providers/AuthProvider.tsx](file://components/providers/AuthProvider.tsx)
- [components/providers/FavoritesProvider.tsx](file://components/providers/FavoritesProvider.tsx)
- [components/ui/Avatar.tsx](file://components/ui/Avatar.tsx)
- [components/ui/Badge.tsx](file://components/ui/Badge.tsx)
- [components/ui/ConfirmModal.tsx](file://components/ui/ConfirmModal.tsx)
- [components/ui/Icons.tsx](file://components/ui/Icons.tsx)
- [components/market/ProductDetailClient.tsx](file://components/market/ProductDetailClient.tsx)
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
This document explains the Unimarket frontend architecture with a focus on the Next.js App Router and React 19 component system. It covers:
- Component hierarchy and organization, including reusable UI components under components/ui and feature-specific components.
- State management patterns using React Context providers such as AuthProvider for session state and FavoritesProvider for product favorites.
- Routing structure with layout components and shared UI elements.
- Server Components vs Client Components usage patterns in React 19.
- Practical examples of component composition, prop interfaces, and event handling.
- Responsive design approach with Tailwind CSS v4 and accessibility considerations.
- Performance optimization techniques including code splitting, lazy loading, and efficient re-renders.

The project uses Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, and Prisma. The README describes the layered architecture and core features, while package.json confirms the runtime versions and dependencies.

**Section sources**
- [README.md:1-105](file://README.md#L1-L105)
- [package.json:1-49](file://package.json#L1-L49)

## Project Structure
The frontend follows a feature-based and layer-based organization:
- app/: Next.js App Router pages, layouts, metadata, and route handlers.
- components/: Reusable UI atoms, feature components, and global providers.
- lib/: Business logic, services, utilities, and configuration.
- prisma/: Database schema and migrations.

```mermaid
graph TB
subgraph "App Router"
Root["Root Layout<br/>app/layout.tsx"]
Landing["Landing Page<br/>app/page.tsx"]
HomeLayout["Home Layout<br/>app/home/layout.tsx"]
HomePage["Dashboard Home<br/>app/home/page.tsx"]
ProductRoute["Product Detail Route<br/>app/market/[id]/page.tsx"]
end
subgraph "Providers"
AuthP["AuthProvider<br/>components/providers/AuthProvider.tsx"]
FavP["FavoritesProvider<br/>components/providers/FavoritesProvider.tsx"]
end
subgraph "UI Atoms"
Avatar["Avatar<br/>components/ui/Avatar.tsx"]
Badge["Badge<br/>components/ui/Badge.tsx"]
Confirm["ConfirmModal<br/>components/ui/ConfirmModal.tsx"]
Icons["Icons<br/>components/ui/Icons.tsx"]
end
subgraph "Feature Components"
Navbar["Navbar<br/>components/Navbar.tsx"]
DetailClient["ProductDetailClient<br/>components/market/ProductDetailClient.tsx"]
end
Root --> AuthP
Root --> FavP
Root --> Navbar
Root --> Landing
Root --> HomeLayout
HomeLayout --> HomePage
ProductRoute --> DetailClient
DetailClient --> Avatar
DetailClient --> Badge
DetailClient --> Confirm
DetailClient --> Icons
Navbar --> Icons
```

**Diagram sources**
- [app/layout.tsx:1-43](file://app/layout.tsx#L1-L43)
- [app/page.tsx:1-116](file://app/page.tsx#L1-L116)
- [app/home/layout.tsx:1-6](file://app/home/layout.tsx#L1-L6)
- [app/home/page.tsx:1-161](file://app/home/page.tsx#L1-L161)
- [app/market/[id]/page.tsx:1-71](file://app/market/[id]/page.tsx#L1-L71)
- [components/Navbar.tsx:1-127](file://components/Navbar.tsx#L1-L127)
- [components/providers/AuthProvider.tsx:1-112](file://components/providers/AuthProvider.tsx#L1-L112)
- [components/providers/FavoritesProvider.tsx:1-117](file://components/providers/FavoritesProvider.tsx#L1-L117)
- [components/ui/Avatar.tsx:1-41](file://components/ui/Avatar.tsx#L1-L41)
- [components/ui/Badge.tsx:1-29](file://components/ui/Badge.tsx#L1-L29)
- [components/ui/ConfirmModal.tsx:1-67](file://components/ui/ConfirmModal.tsx#L1-L67)
- [components/ui/Icons.tsx:1-231](file://components/ui/Icons.tsx#L1-L231)
- [components/market/ProductDetailClient.tsx:1-720](file://components/market/ProductDetailClient.tsx#L1-L720)

**Section sources**
- [app/layout.tsx:1-43](file://app/layout.tsx#L1-L43)
- [app/home/layout.tsx:1-6](file://app/home/layout.tsx#L1-L6)
- [components/Navbar.tsx:1-127](file://components/Navbar.tsx#L1-L127)

## Core Components
- Root layout wraps the application with global providers, theme, and shared UI.
- Providers:
  - AuthProvider manages user session, unread message count, and logout flow.
  - FavoritesProvider persists favorite product IDs per user or guest via localStorage and synchronizes across tabs.
- UI atoms:
  - Avatar renders either an image or initials with accessible labels.
  - Badge provides semantic status indicators with variants.
  - ConfirmModal is an accessible confirmation dialog with loading states.
  - Icons are lightweight SVG components used throughout the app.

Key responsibilities:
- Global providers ensure consistent authentication and favorites state across client components.
- UI atoms encapsulate styling, accessibility, and prop contracts to keep feature components focused on business logic.

**Section sources**
- [app/layout.tsx:1-43](file://app/layout.tsx#L1-L43)
- [components/providers/AuthProvider.tsx:1-112](file://components/providers/AuthProvider.tsx#L1-L112)
- [components/providers/FavoritesProvider.tsx:1-117](file://components/providers/FavoritesProvider.tsx#L1-L117)
- [components/ui/Avatar.tsx:1-41](file://components/ui/Avatar.tsx#L1-L41)
- [components/ui/Badge.tsx:1-29](file://components/ui/Badge.tsx#L1-L29)
- [components/ui/ConfirmModal.tsx:1-67](file://components/ui/ConfirmModal.tsx#L1-L67)
- [components/ui/Icons.tsx:1-231](file://components/ui/Icons.tsx#L1-L231)

## Architecture Overview
The root layout establishes the provider tree and global UI shell. Feature pages compose UI atoms and interact with API routes. The product detail page demonstrates the Server Component boundary that serializes data and delegates interactivity to a Client Component.

```mermaid
sequenceDiagram
participant Browser as "Browser"
participant Root as "Root Layout<br/>app/layout.tsx"
participant Auth as "AuthProvider"
participant Fav as "FavoritesProvider"
participant Page as "Product Detail Route<br/>app/market/[id]/page.tsx"
participant Detail as "ProductDetailClient<br/>components/market/ProductDetailClient.tsx"
Browser->>Root : Load app
Root->>Auth : Initialize session
Root->>Fav : Initialize favorites store
Root->>Page : Render route
Page->>Page : Fetch product (Server)
Page-->>Detail : Pass serialized product
Detail->>Detail : Manage local state and events
Detail->>Detail : Call APIs (orders, categories, reports)
```

**Diagram sources**
- [app/layout.tsx:1-43](file://app/layout.tsx#L1-L43)
- [components/providers/AuthProvider.tsx:1-112](file://components/providers/AuthProvider.tsx#L1-L112)
- [components/providers/FavoritesProvider.tsx:1-117](file://components/providers/FavoritesProvider.tsx#L1-L117)
- [app/market/[id]/page.tsx:1-71](file://app/market/[id]/page.tsx#L1-L71)
- [components/market/ProductDetailClient.tsx:1-720](file://components/market/ProductDetailClient.tsx#L1-L720)

## Detailed Component Analysis

### Root Layout and Global Providers
- Wraps all pages with AuthProvider and FavoritesProvider.
- Configures global metadata, PWA manifest, and dark theme defaults.
- Includes shared Navbar, toast notifications, and Service Worker registration.

```mermaid
flowchart TD
Start(["Root Layout"]) --> Providers["Wrap with AuthProvider and FavoritesProvider"]
Providers --> Shell["Render Navbar and children"]
Shell --> Toasts["Render Toaster"]
Shell --> SW["Register Service Worker"]
End(["App Ready"])
```

**Diagram sources**
- [app/layout.tsx:1-43](file://app/layout.tsx#L1-L43)

**Section sources**
- [app/layout.tsx:1-43](file://app/layout.tsx#L1-L43)

### Authentication Provider
- Provides user session, loading state, unread message count, refresh functions, and logout.
- Uses fetch calls to /api/auth/me and /api/chat/unread with no-store caching.
- Periodically refreshes unread count when authenticated.

```mermaid
classDiagram
class AuthContextValue {
+user
+loading
+unreadCount
+refreshUser()
+refreshUnreadCount()
+setUser(user)
+logout()
}
class AuthProvider {
+children
}
class useAuth {
+returns AuthContextValue
}
AuthProvider --> AuthContextValue : "provides"
useAuth --> AuthContextValue : "consumes"
```

**Diagram sources**
- [components/providers/AuthProvider.tsx:1-112](file://components/providers/AuthProvider.tsx#L1-L112)

**Section sources**
- [components/providers/AuthProvider.tsx:1-112](file://components/providers/AuthProvider.tsx#L1-L112)

### Favorites Provider
- Persists favorite product IDs per user or guest in localStorage.
- Synchronizes across tabs via storage events and notifies subscribers.
- Exposes isFavorite and toggleFavorite helpers with optimistic UI feedback.

```mermaid
flowchart TD
Init(["Initialize storage key"]) --> Read["Read snapshot from localStorage"]
Read --> Parse{"Valid JSON array?"}
Parse --> |Yes| Cache["Cache parsed ids"]
Parse --> |No| Empty["Use empty array"]
Cache --> Notify["Notify listeners"]
Empty --> Notify
Notify --> Toggle["Toggle favorite by id"]
Toggle --> Update["Update localStorage and notify"]
```

**Diagram sources**
- [components/providers/FavoritesProvider.tsx:1-117](file://components/providers/FavoritesProvider.tsx#L1-L117)

**Section sources**
- [components/providers/FavoritesProvider.tsx:1-117](file://components/providers/FavoritesProvider.tsx#L1-L117)

### Product Detail Route and Client Boundary
- Server Component fetches product data and generates metadata.
- Serializes dates before passing to the Client Component boundary.
- Delegates interactive behavior to ProductDetailClient.

```mermaid
sequenceDiagram
participant Route as "Product Detail Route"
participant Service as "getProductById"
participant Client as "ProductDetailClient"
Route->>Service : Fetch product by id
Service-->>Route : Product object
Route->>Route : Serialize dates
Route-->>Client : initialProduct
Client->>Client : Local state, modals, API calls
```

**Diagram sources**
- [app/market/[id]/page.tsx:1-71](file://app/market/[id]/page.tsx#L1-L71)
- [components/market/ProductDetailClient.tsx:1-720](file://components/market/ProductDetailClient.tsx#L1-L720)

**Section sources**
- [app/market/[id]/page.tsx:1-71](file://app/market/[id]/page.tsx#L1-L71)
- [components/market/ProductDetailClient.tsx:1-720](file://components/market/ProductDetailClient.tsx#L1-L720)

### Product Detail Client
- Manages local state for editing, reporting, orders, and actions.
- Composes UI atoms (Avatar, Badge, ConfirmModal) and icons.
- Handles events like contact seller, reserve purchase, mark sold, delete, and edit product.

```mermaid
flowchart TD
Entry(["Mount ProductDetailClient"]) --> LoadCategories["Load categories"]
LoadCategories --> CheckOwner["Determine owner and saved state"]
CheckOwner --> Actions{"User action"}
Actions --> |Contact Seller| OpenChat["Open chat with seller"]
Actions --> |Reserve| ConfirmOrder["Show confirm modal"]
Actions --> |Mark Sold| ConfirmSold["Show confirm modal"]
Actions --> |Delete| ConfirmDelete["Show confirm modal"]
Actions --> |Edit| EditForm["Open edit form"]
ConfirmOrder --> SubmitOrder["POST order"]
ConfirmSold --> MarkSold["PATCH product isSold"]
ConfirmDelete --> DeleteProduct["DELETE product"]
EditForm --> SaveEdit["PATCH product fields"]
```

**Diagram sources**
- [components/market/ProductDetailClient.tsx:1-720](file://components/market/ProductDetailClient.tsx#L1-L720)

**Section sources**
- [components/market/ProductDetailClient.tsx:1-720](file://components/market/ProductDetailClient.tsx#L1-L720)

### Navbar and Navigation
- Displays dynamic navigation based on authentication state.
- Shows unread message badge and quick links.
- Integrates UserSidebar and avatar.

```mermaid
flowchart TD
NavStart(["Navbar render"]) --> AuthCheck{"User logged in?"}
AuthCheck --> |Yes| AuthNav["Home, Market, Chat, AI Support"]
AuthCheck --> |No| GuestNav["Explore Market"]
AuthNav --> Profile["Profile link with Avatar"]
GuestNav --> AuthLinks["Login/Register"]
Profile --> Sidebar["Toggle UserSidebar"]
```

**Diagram sources**
- [components/Navbar.tsx:1-127](file://components/Navbar.tsx#L1-L127)

**Section sources**
- [components/Navbar.tsx:1-127](file://components/Navbar.tsx#L1-L127)

### UI Atoms
- Avatar: Accepts name, optional src, size, and className; renders image or initials with aria-label.
- Badge: Variant-driven styling for status chips.
- ConfirmModal: Accessible dialog with title, description, labels, variant, loading state, and callbacks.
- Icons: Typed SVG components with consistent props.

Accessibility highlights:
- ARIA roles and labels where appropriate.
- Keyboard-friendly buttons and forms.
- Semantic headings and descriptive alt text.

**Section sources**
- [components/ui/Avatar.tsx:1-41](file://components/ui/Avatar.tsx#L1-L41)
- [components/ui/Badge.tsx:1-29](file://components/ui/Badge.tsx#L1-L29)
- [components/ui/ConfirmModal.tsx:1-67](file://components/ui/ConfirmModal.tsx#L1-L67)
- [components/ui/Icons.tsx:1-231](file://components/ui/Icons.tsx#L1-L231)

### Conceptual Overview
The following conceptual diagram illustrates how Server Components and Client Components collaborate in the App Router:

```mermaid
flowchart LR
SC["Server Component<br/>Data fetching & Metadata"] --> Boundary["Component Boundary"]
Boundary --> CC["Client Component<br/>Interactivity & State"]
CC --> UIAtoms["Reusable UI Atoms"]
CC --> Providers["Context Providers"]
```

[No sources needed since this diagram shows conceptual workflow, not actual code structure]

## Dependency Analysis
The frontend depends on Next.js App Router, React 19, Tailwind CSS v4, and several libraries for AI SDK, Prisma client, and utilities. Security headers and image domains are configured at build time.

```mermaid
graph TB
Next["Next.js 16"]
React["React 19"]
Tailwind["Tailwind CSS v4"]
Prisma["@prisma/client"]
AI["@ai-sdk/react"]
Sonner["sonner"]
Zod["zod"]
Config["next.config.ts"]
Next --> React
Next --> Tailwind
Next --> Prisma
Next --> Sonner
Next --> Zod
Next --> AI
Config --> Next
```

**Diagram sources**
- [package.json:1-49](file://package.json#L1-L49)
- [next.config.ts:1-64](file://next.config.ts#L1-L64)

**Section sources**
- [package.json:1-49](file://package.json#L1-L49)
- [next.config.ts:1-64](file://next.config.ts#L1-L64)

## Performance Considerations
- Code splitting and boundaries:
  - Use Server Components for data fetching and metadata generation to reduce client bundle size.
  - Keep interactive logic in Client Components only where necessary (e.g., ProductDetailClient).
- Lazy loading:
  - Prefer dynamic imports for heavy modules and third-party libraries.
  - Use Suspense boundaries around async UI to improve perceived performance.
- Efficient re-renders:
  - Memoize expensive computations and stable callbacks with useCallback/useMemo.
  - Avoid unnecessary context updates; scope provider values to minimize re-renders.
- Data fetching:
  - Use cache: "no-store" for endpoints requiring fresh data.
  - Leverage Next.js caching strategies where appropriate.
- Images and assets:
  - Configure remotePatterns for external images.
  - Use next/image with proper sizes and priority hints.
- Build-time optimizations:
  - Enable security headers and strict CSP to prevent runtime overhead from vulnerabilities.
  - Minimize unused dependencies and tree-shake effectively.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- Session not refreshing:
  - Ensure AuthProvider refreshUser is called after login/logout and on pathname changes.
  - Verify /api/auth/me returns expected payload.
- Favorites not syncing across tabs:
  - Confirm storage events are handled and localStorage keys include user id.
  - Validate JSON format and filter invalid entries.
- Product detail errors:
  - Check server-side parseId validation and notFound handling.
  - Ensure dates are serialized before crossing the Client boundary.
- UI accessibility problems:
  - Add aria-labels and roles to custom dialogs.
  - Ensure keyboard navigation works for modals and forms.
- Build or runtime errors:
  - Review next.config.ts headers and remotePatterns.
  - Validate environment variables and Prisma client generation.

**Section sources**
- [components/providers/AuthProvider.tsx:1-112](file://components/providers/AuthProvider.tsx#L1-L112)
- [components/providers/FavoritesProvider.tsx:1-117](file://components/providers/FavoritesProvider.tsx#L1-L117)
- [app/market/[id]/page.tsx:1-71](file://app/market/[id]/page.tsx#L1-L71)
- [next.config.ts:1-64](file://next.config.ts#L1-L64)

## Conclusion
Unimarket’s frontend leverages Next.js App Router and React 19 to deliver a secure, responsive, and maintainable marketplace experience. The architecture separates concerns through Server Components for data and metadata, Client Components for interactivity, and reusable UI atoms for consistency. Providers centralize critical state, while Tailwind CSS v4 ensures scalable styling. Following the outlined patterns for composition, accessibility, and performance will help scale the application efficiently.

[No sources needed since this section summarizes without analyzing specific files]