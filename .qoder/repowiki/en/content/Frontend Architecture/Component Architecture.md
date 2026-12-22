# Component Architecture

<cite>
**Referenced Files in This Document**
- [Avatar.tsx](file://components/ui/Avatar.tsx)
- [Badge.tsx](file://components/ui/Badge.tsx)
- [ConfirmModal.tsx](file://components/ui/ConfirmModal.tsx)
- [Icons.tsx](file://components/ui/Icons.tsx)
- [AuthProvider.tsx](file://components/providers/AuthProvider.tsx)
- [FavoritesProvider.tsx](file://components/providers/FavoritesProvider.tsx)
- [layout.tsx](file://app/layout.tsx)
- [Navbar.tsx](file://components/Navbar.tsx)
- [ProductCard.tsx](file://components/ProductCard.tsx)
- [home page.tsx](file://app/home/page.tsx)
- [product detail page.tsx](file://app/market/[id]/page.tsx)
- [types.ts](file://lib/types.ts)
- [package.json](file://package.json)
- [postcss.config.mjs](file://postcss.config.mjs)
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
This document explains the Unimarket component architecture with a focus on the React component system and provider patterns. It covers:
- Reusable UI components under `components/ui`: Avatar, Badge, ConfirmModal, and Icons.
- Provider pattern implementation for global state: AuthProvider (session state) and FavoritesProvider (favorites).
- Component composition patterns, prop interfaces, and event handling mechanisms.
- Practical usage examples, customization options, and Tailwind CSS v4 styling approaches.
- Accessibility compliance, responsive design considerations, and performance optimizations such as memoization and code splitting.
- The relationship between Server Components and Client Components in React 19 within this Next.js application.

## Project Structure
The project uses a feature-oriented structure with clear separation between UI primitives, providers, pages, and services:
- `components/ui` contains small, reusable UI primitives.
- `components/providers` encapsulates global client-side state via React Context.
- `app/**` contains Next.js App Router pages; some are Server Components and some are Client Components.
- `lib/types.ts` defines shared TypeScript types used across components and services.

```mermaid
graph TB
subgraph "App Shell"
L["Root Layout<br/>app/layout.tsx"]
end
subgraph "Providers"
A["AuthProvider<br/>components/providers/AuthProvider.tsx"]
F["FavoritesProvider<br/>components/providers/FavoritesProvider.tsx"]
end
subgraph "UI Primitives"
AV["Avatar<br/>components/ui/Avatar.tsx"]
BD["Badge<br/>components/ui/Badge.tsx"]
CM["ConfirmModal<br/>components/ui/ConfirmModal.tsx"]
IC["Icons<br/>components/ui/Icons.tsx"]
end
subgraph "Pages & Features"
NB["Navbar<br/>components/Navbar.tsx"]
PC["ProductCard<br/>components/ProductCard.tsx"]
HP["Home Page<br/>app/home/page.tsx"]
DP["Product Detail Page<br/>app/market/[id]/page.tsx"]
end
L --> A
A --> F
F --> PC
A --> NB
NB --> AV
NB --> IC
PC --> AV
PC --> BD
PC --> IC
HP --> IC
DP --> PC
```

**Diagram sources**
- [layout.tsx:23-42](file://app/layout.tsx#L23-L42)
- [AuthProvider.tsx:26-103](file://components/providers/AuthProvider.tsx#L26-L103)
- [FavoritesProvider.tsx:71-108](file://components/providers/FavoritesProvider.tsx#L71-L108)
- [Navbar.tsx:11-127](file://components/Navbar.tsx#L11-L127)
- [ProductCard.tsx:12-97](file://components/ProductCard.tsx#L12-L97)
- [home page.tsx:16-161](file://app/home/page.tsx#L16-L161)
- [product detail page.tsx:48-71](file://app/market/[id]/page.tsx#L48-L71)

**Section sources**
- [layout.tsx:23-42](file://app/layout.tsx#L23-L42)
- [package.json:24-30](file://package.json#L24-L30)
- [postcss.config.mjs:1-8](file://postcss.config.mjs#L1-L8)

## Core Components
This section documents the core UI primitives and their responsibilities.

### Avatar
- Purpose: Displays either an image or a user initial fallback.
- Props:
  - `name`: string (required)
  - `src?`: string | null
  - `size?`: "sm" | "md" | "lg"
  - `className?`: string
- Behavior:
  - Uses Next.js Image when `src` is provided.
  - Renders a gradient circle with the first letter of `name` otherwise.
  - Applies size-specific classes and ensures accessibility via `aria-label`.
- Styling: Tailwind CSS v4 utility classes for sizing, gradients, borders, and object-fit.

**Section sources**
- [Avatar.tsx:1-41](file://components/ui/Avatar.tsx#L1-L41)

### Badge
- Purpose: Small status or category label with variant-based styling.
- Props:
  - `children`: ReactNode
  - `variant?`: "primary" | "success" | "danger" | "neutral"
  - `className?`: string
- Behavior:
  - Maps variants to Tailwind classes for background, text, and border colors.
  - Uses inline-flex layout for consistent alignment.

**Section sources**
- [Badge.tsx:1-29](file://components/ui/Badge.tsx#L1-L29)

### ConfirmModal
- Purpose: Accessible confirmation dialog with loading state and variant styling.
- Props:
  - `open`: boolean
  - `title`: string
  - `description`: string
  - `confirmLabel?`, `cancelLabel?`: string
  - `variant?`: "primary" | "danger"
  - `loading?`: boolean
  - `onConfirm`: () => void
  - `onCancel`: () => void
- Behavior:
  - Renders nothing when closed.
  - Provides accessible attributes (`role="dialog"`, `aria-modal`, `aria-labelledby`).
  - Disables buttons while loading and updates confirm button text accordingly.
  - Uses Tailwind utilities for backdrop blur, spacing, and transitions.

**Section sources**
- [ConfirmModal.tsx:1-67](file://components/ui/ConfirmModal.tsx#L1-L67)

### Icons
- Purpose: Shared SVG icon components using consistent stroke styles.
- Exports: Multiple named functions returning SVG elements (e.g., IconHeart, IconShoppingBag, IconMessage).
- Usage:
  - Accept standard SVG props via `SVGProps<SVGSVGElement>`.
  - Some icons accept additional props like `filled` (IconHeart).
- Styling: All icons use `stroke="currentColor"` so they inherit text color from parent.

**Section sources**
- [Icons.tsx:1-231](file://components/ui/Icons.tsx#L1-L231)

## Architecture Overview
The root layout wraps the app with providers that expose global state to all client components. Providers use React Context and hooks to manage session and favorites data. Pages compose UI primitives and interact with providers through custom hooks.

```mermaid
sequenceDiagram
participant Browser as "Browser"
participant Root as "Root Layout<br/>app/layout.tsx"
participant Auth as "AuthProvider"
participant Fav as "FavoritesProvider"
participant Navbar as "Navbar"
participant ProductCard as "ProductCard"
Browser->>Root : Render app shell
Root->>Auth : Provide auth context
Root->>Fav : Provide favorites context
Auth-->>Navbar : user, unreadCount, logout
Fav-->>ProductCard : favoriteIds, toggleFavorite
Navbar->>Auth : refreshUser() on mount
Navbar->>Auth : refreshUnreadCount() periodically
ProductCard->>Fav : toggleFavorite(productId)
Fav->>Fav : Update localStorage snapshot
Fav-->>ProductCard : New favoriteIds
```

**Diagram sources**
- [layout.tsx:23-42](file://app/layout.tsx#L23-L42)
- [AuthProvider.tsx:26-103](file://components/providers/AuthProvider.tsx#L26-L103)
- [FavoritesProvider.tsx:71-108](file://components/providers/FavoritesProvider.tsx#L71-L108)
- [Navbar.tsx:11-127](file://components/Navbar.tsx#L11-L127)
- [ProductCard.tsx:12-97](file://components/ProductCard.tsx#L12-L97)

## Detailed Component Analysis

### Provider Pattern: AuthProvider
- Responsibilities:
  - Maintain authenticated user state, loading state, and unread message count.
  - Fetch current user and unread count from API endpoints.
  - Provide logout flow that clears local storage and navigates to login.
  - Expose `useAuth()` hook for consuming components.
- Key behaviors:
  - On mount and pathname change, refreshes user info.
  - Periodically refreshes unread count when user is present.
  - Uses `useCallback` to memoize functions and avoid unnecessary re-renders.
- Integration:
  - Wrapped around the entire app in the root layout.

```mermaid
flowchart TD
Start(["Mount AuthProvider"]) --> Init["Initialize user=null, loading=true"]
Init --> FetchUser["Fetch /api/auth/me"]
FetchUser --> Ok{"Response OK?"}
Ok --> |Yes| SetUser["Set user from response"]
Ok --> |No| ClearUser["Set user=null"]
SetUser --> DoneLoading["Set loading=false"]
ClearUser --> DoneLoading
DoneLoading --> HasUser{"User exists?"}
HasUser --> |Yes| PollUnread["Start interval to refresh unread count"]
HasUser --> |No| ResetUnread["Reset unread count to 0"]
PollUnread --> End(["Ready"])
ResetUnread --> End
```

**Diagram sources**
- [AuthProvider.tsx:26-103](file://components/providers/AuthProvider.tsx#L26-L103)

**Section sources**
- [AuthProvider.tsx:1-112](file://components/providers/AuthProvider.tsx#L1-L112)

### Provider Pattern: FavoritesProvider
- Responsibilities:
  - Manage product favorites stored in `localStorage` per user or guest.
  - Provide `favoriteIds`, `isFavorite`, and `toggleFavorite`.
  - Use `useSyncExternalStore` to keep React in sync with external store changes.
- Key behaviors:
  - Reads/writes to `localStorage` with caching to avoid redundant parsing.
  - Emits notifications to subscribers when favorites change.
  - Limits saved items to a maximum length.
  - Shows toast feedback on add/remove.
- Integration:
  - Consumed by ProductCard and other components needing favorites state.

```mermaid
classDiagram
class FavoritesProvider {
+favoriteIds : number[]
+isFavorite(productId) : boolean
+toggleFavorite(productId) : void
}
class LocalStorageSnapshot {
+readSnapshot(storageKey) : number[]
+notifyFavoritesChanged() : void
}
FavoritesProvider --> LocalStorageSnapshot : "reads/writes"
```

**Diagram sources**
- [FavoritesProvider.tsx:71-108](file://components/providers/FavoritesProvider.tsx#L71-L108)

**Section sources**
- [FavoritesProvider.tsx:1-117](file://components/providers/FavoritesProvider.tsx#L1-L117)

### UI Composition: ProductCard
- Composes:
  - `Badge` for category and sold status.
  - `Avatar` for seller profile picture or initials.
  - `IconHeart` for favorite toggle.
- Interactions:
  - Prevents default navigation on favorite button click.
  - Calls `toggleFavorite` from `useFavorites`.
  - Uses `formatCurrency` for price display.
- Styling:
  - Responsive grid-friendly card with hover effects and overlays.
  - Uses Tailwind utilities for layout, typography, and transitions.

```mermaid
sequenceDiagram
participant User as "User"
participant Card as "ProductCard"
participant Fav as "FavoritesProvider"
participant LS as "localStorage"
User->>Card : Click heart button
Card->>Card : preventDefault(), stopPropagation()
Card->>Fav : toggleFavorite(productId)
Fav->>LS : Read current ids
Fav->>LS : Write updated ids
Fav-->>Card : Notify change
Card-->>User : Updated heart state and toast
```

**Diagram sources**
- [ProductCard.tsx:12-97](file://components/ProductCard.tsx#L12-L97)
- [FavoritesProvider.tsx:86-101](file://components/providers/FavoritesProvider.tsx#L86-L101)

**Section sources**
- [ProductCard.tsx:1-97](file://components/ProductCard.tsx#L1-L97)

### Server vs Client Components
- Server Components:
  - `app/market/[id]/page.tsx` fetches product data on the server, serializes dates, and passes them to a Client Component boundary.
  - Metadata generation runs on the server to produce SEO-friendly titles and Open Graph images.
- Client Components:
  - `app/home/page.tsx`, `components/Navbar.tsx`, `components/ProductCard.tsx`, and providers use `"use client"` directives.
  - They consume `useAuth` and `useFavorites` hooks and handle interactivity.

```mermaid
flowchart LR
SC["Server Component<br/>app/market/[id]/page.tsx"] --> Data["Serialized Product Data"]
Data --> CC["Client Component Boundary<br/>ProductDetailClient"]
CC --> UI["UI Rendering<br/>Tailwind + Icons"]
```

**Diagram sources**
- [product detail page.tsx:48-71](file://app/market/[id]/page.tsx#L48-L71)

**Section sources**
- [product detail page.tsx:1-71](file://app/market/[id]/page.tsx#L1-L71)
- [home page.tsx:1-161](file://app/home/page.tsx#L1-L161)
- [Navbar.tsx:1-127](file://components/Navbar.tsx#L1-L127)
- [ProductCard.tsx:1-97](file://components/ProductCard.tsx#L1-L97)

## Dependency Analysis
- Types:
  - `lib/types.ts` defines shared interfaces for User, Product, SellerSummary, Category, etc.
- Providers:
  - `AuthProvider` depends on `/api/auth/me`, `/api/chat/unread`, and `/api/auth/logout`.
  - `FavoritesProvider` depends on `localStorage` and exposes a stable interface via `useSyncExternalStore`.
- UI Components:
  - `Navbar` consumes `useAuth` and renders `Avatar` and `Icons`.
  - `ProductCard` consumes `useFavorites` and composes `Badge`, `Avatar`, and `IconHeart`.

```mermaid
graph TB
Types["lib/types.ts"] --> Auth["AuthProvider"]
Types --> ProductCard["ProductCard"]
Auth --> Navbar["Navbar"]
Auth --> Home["Home Page"]
Fav["FavoritesProvider"] --> ProductCard
Icons["Icons"] --> Navbar
Icons --> ProductCard
Icons --> Home
Avatar["Avatar"] --> Navbar
Avatar --> ProductCard
Badge["Badge"] --> ProductCard
```

**Diagram sources**
- [types.ts:1-124](file://lib/types.ts#L1-L124)
- [AuthProvider.tsx:1-112](file://components/providers/AuthProvider.tsx#L1-L112)
- [FavoritesProvider.tsx:1-117](file://components/providers/FavoritesProvider.tsx#L1-L117)
- [Navbar.tsx:1-127](file://components/Navbar.tsx#L1-L127)
- [ProductCard.tsx:1-97](file://components/ProductCard.tsx#L1-L97)
- [Icons.tsx:1-231](file://components/ui/Icons.tsx#L1-L231)
- [Avatar.tsx:1-41](file://components/ui/Avatar.tsx#L1-L41)
- [Badge.tsx:1-29](file://components/ui/Badge.tsx#L1-L29)

**Section sources**
- [types.ts:1-124](file://lib/types.ts#L1-L124)
- [AuthProvider.tsx:1-112](file://components/providers/AuthProvider.tsx#L1-L112)
- [FavoritesProvider.tsx:1-117](file://components/providers/FavoritesProvider.tsx#L1-L117)
- [Navbar.tsx:1-127](file://components/Navbar.tsx#L1-L127)
- [ProductCard.tsx:1-97](file://components/ProductCard.tsx#L1-L97)
- [Icons.tsx:1-231](file://components/ui/Icons.tsx#L1-L231)
- [Avatar.tsx:1-41](file://components/ui/Avatar.tsx#L1-L41)
- [Badge.tsx:1-29](file://components/ui/Badge.tsx#L1-L29)

## Performance Considerations
- Memoization:
  - `AuthProvider` uses `useCallback` for `refreshUser`, `refreshUnreadCount`, and `logout` to stabilize references and reduce re-renders.
  - `FavoritesProvider` uses `useCallback` for `isFavorite` and `toggleFavorite`.
- External Store Sync:
  - `FavoritesProvider` uses `useSyncExternalStore` to synchronize React state with `localStorage` efficiently.
- Code Splitting:
  - Next.js automatically splits routes; Server Components run on the server, reducing client bundle size.
  - Client-only features are marked with `"use client"` to limit hydration overhead.
- Network Optimization:
  - `AuthProvider` sets `cache: "no-store"` for auth endpoints to ensure fresh data.
  - Unread count polling uses an interval with cleanup on unmount.
- Tailwind CSS v4:
  - PostCSS plugin configured for Tailwind v4; utility-first styling reduces custom CSS and improves build performance.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
- Auth not refreshing:
  - Ensure `AuthProvider` is wrapped at the root layout and that `/api/auth/me` returns a valid JSON payload.
  - Check network errors and verify `setUser(null)` paths are executed on failure.
- Favorites not updating:
  - Verify `localStorage` key format includes user id or guest fallback.
  - Confirm `notifyFavoritesChanged` is called after writing to `localStorage`.
  - Inspect browser console for malformed JSON and ensure filtering logic removes invalid entries.
- Modal accessibility:
  - Ensure `role="dialog"`, `aria-modal`, and `aria-labelledby` are present.
  - Focus management should be handled by the parent container when opening/closing.
- Responsive issues:
  - Tailwind breakpoints are applied consistently; verify container widths and grid classes.
  - Test on mobile viewports to ensure sticky header and overlays behave correctly.

**Section sources**
- [AuthProvider.tsx:33-86](file://components/providers/AuthProvider.tsx#L33-L86)
- [FavoritesProvider.tsx:42-101](file://components/providers/FavoritesProvider.tsx#L42-L101)
- [ConfirmModal.tsx:33-64](file://components/ui/ConfirmModal.tsx#L33-L64)

## Conclusion
Unimarket’s component architecture leverages a clean separation of concerns:
- UI primitives in `components/ui` provide consistent, accessible, and styled building blocks.
- Providers encapsulate global client state with robust error handling and efficient synchronization.
- Pages compose these primitives and providers to deliver interactive experiences.
- Tailwind CSS v4 enables concise, maintainable styling with strong performance characteristics.
- The mix of Server and Client Components aligns with React 19 best practices, optimizing both rendering and interactivity.

[No sources needed since this section summarizes without analyzing specific files]