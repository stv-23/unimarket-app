# Market Module

<cite>
**Referenced Files in This Document**
- [app/market/page.tsx](file://app/market/page.tsx)
- [app/market/[id]/page.tsx](file://app/market/[id]/page.tsx)
- [app/market/create/page.tsx](file://app/market/create/page.tsx)
- [components/market/ProductDetailClient.tsx](file://components/market/ProductDetailClient.tsx)
- [components/ProductCard.tsx](file://components/ProductCard.tsx)
- [app/api/products/route.ts](file://app/api/products/route.ts)
- [app/api/products/[id]/route.ts](file://app/api/products/[id]/route.ts)
- [app/api/categories/route.ts](file://app/api/categories/route.ts)
- [lib/services/product.service.ts](file://lib/services/product.service.ts)
- [lib/types.ts](file://lib/types.ts)
- [lib/useDebouncedValue.ts](file://lib/useDebouncedValue.ts)
- [components/providers/FavoritesProvider.tsx](file://components/providers/FavoritesProvider.tsx)
- [components/ui/Badge.tsx](file://components/ui/Badge.tsx)
- [components/ui/Avatar.tsx](file://components/ui/Avatar.tsx)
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
This document explains the Unimarket marketplace module with a focus on product browsing, creation, and detail views. It covers:
- The market listing page with search, category filtering, status filters, sorting, and pagination.
- The product creation form with image upload, validation, and submission handling.
- The product detail view implemented via ProductDetailClient for interactive features like adding to favorites, contacting sellers, placing orders, editing, marking as sold, and reporting.
- Data fetching patterns, state management, API integration, responsive design considerations, loading states, and error handling.
- The ProductCard component used consistently across views.

## Project Structure
The marketplace is organized by Next.js App Router pages and client components:
- app/market: Listing page and dynamic product detail page.
- app/market/create: Product creation form.
- components/market: Client-side detail logic (ProductDetailClient).
- components/ProductCard: Reusable card for product listings.
- app/api: Server routes for products and categories.
- lib/services: Backend service layer for data access and business rules.
- lib/types: Shared TypeScript types.
- components/providers: Global providers including FavoritesProvider.

```mermaid
graph TB
subgraph "Pages"
M["Market Page<br/>app/market/page.tsx"]
D["Product Detail Page<br/>app/market/[id]/page.tsx"]
C["Create Product Page<br/>app/market/create/page.tsx"]
end
subgraph "Components"
PDC["ProductDetailClient<br/>components/market/ProductDetailClient.tsx"]
PC["ProductCard<br/>components/ProductCard.tsx"]
FP["FavoritesProvider<br/>components/providers/FavoritesProvider.tsx"]
end
subgraph "API Routes"
AP["Products API<br/>app/api/products/route.ts"]
APID["Products [id] API<br/>app/api/products/[id]/route.ts"]
AC["Categories API<br/>app/api/categories/route.ts"]
end
subgraph "Services & Types"
PS["Product Service<br/>lib/services/product.service.ts"]
T["Types<br/>lib/types.ts"]
end
M --> PC
M --> AC
M --> AP
D --> PDC
PDC --> APID
PDC --> AC
PDC --> AP
C --> AP
AP --> PS
APID --> PS
AC --> PS
PC --> FP
PDC --> FP
```

**Diagram sources**
- [app/market/page.tsx:1-302](file://app/market/page.tsx#L1-L302)
- [app/market/[id]/page.tsx:1-71](file://app/market/[id]/page.tsx#L1-L71)
- [app/market/create/page.tsx:1-267](file://app/market/create/page.tsx#L1-L267)
- [components/market/ProductDetailClient.tsx:1-720](file://components/market/ProductDetailClient.tsx#L1-L720)
- [components/ProductCard.tsx:1-97](file://components/ProductCard.tsx#L1-L97)
- [app/api/products/route.ts:1-71](file://app/api/products/route.ts#L1-L71)
- [app/api/products/[id]/route.ts:1-53](file://app/api/products/[id]/route.ts#L1-L53)
- [app/api/categories/route.ts:1-14](file://app/api/categories/route.ts#L1-L14)
- [lib/services/product.service.ts:1-180](file://lib/services/product.service.ts#L1-L180)
- [lib/types.ts:1-124](file://lib/types.ts#L1-L124)
- [components/providers/FavoritesProvider.tsx:1-117](file://components/providers/FavoritesProvider.tsx#L1-L117)

**Section sources**
- [app/market/page.tsx:1-302](file://app/market/page.tsx#L1-L302)
- [app/market/[id]/page.tsx:1-71](file://app/market/[id]/page.tsx#L1-L71)
- [app/market/create/page.tsx:1-267](file://app/market/create/page.tsx#L1-L267)
- [components/market/ProductDetailClient.tsx:1-720](file://components/market/ProductDetailClient.tsx#L1-L720)
- [components/ProductCard.tsx:1-97](file://components/ProductCard.tsx#L1-L97)
- [app/api/products/route.ts:1-71](file://app/api/products/route.ts#L1-L71)
- [app/api/products/[id]/route.ts:1-53](file://app/api/products/[id]/route.ts#L1-L53)
- [app/api/categories/route.ts:1-14](file://app/api/categories/route.ts#L1-L14)
- [lib/services/product.service.ts:1-180](file://lib/services/product.service.ts#L1-L180)
- [lib/types.ts:1-124](file://lib/types.ts#L1-L124)
- [components/providers/FavoritesProvider.tsx:1-117](file://components/providers/FavoritesProvider.tsx#L1-L117)

## Core Components
- MarketPage: Client component that renders the listing grid, search input, category/status/sort filters, and pagination. Uses debounced search, AbortController for cancellation, and local state for filters and pagination.
- ProductDetailClient: Client component that displays product details, handles favorites, contact seller, order placement/cancellation, edit/delete, and report flows. Integrates with Orders, Chat, and Products APIs.
- CreateProductPage: Client component for creating a product with image upload, validation, and server submission.
- ProductCard: Reusable card displaying product image, title, price, category badge, seller avatar, and favorite toggle.
- FavoritesProvider: LocalStorage-backed provider for managing favorite product IDs with cross-tab synchronization.

Key responsibilities:
- Data fetching: Categories from /api/categories; products from /api/products; product detail from /api/products/[id].
- State management: Local React state for UI state; FavoritesProvider for persisted favorites.
- API integration: Fetch calls with JSON or FormData; error handling via try/catch and toast notifications.
- Responsive design: Tailwind classes for mobile-first layouts and adaptive grids.

**Section sources**
- [app/market/page.tsx:1-302](file://app/market/page.tsx#L1-L302)
- [components/market/ProductDetailClient.tsx:1-720](file://components/market/ProductDetailClient.tsx#L1-L720)
- [app/market/create/page.tsx:1-267](file://app/market/create/page.tsx#L1-L267)
- [components/ProductCard.tsx:1-97](file://components/ProductCard.tsx#L1-L97)
- [components/providers/FavoritesProvider.tsx:1-117](file://components/providers/FavoritesProvider.tsx#L1-L117)

## Architecture Overview
The marketplace follows a layered architecture:
- Pages (Next.js App Router) orchestrate layout and metadata.
- Client components handle interactivity and user actions.
- API routes validate inputs, enforce auth/rate limits, and delegate to services.
- Services encapsulate Prisma queries and business rules.
- Providers manage global client state (e.g., favorites).

```mermaid
sequenceDiagram
participant User as "User"
participant Market as "MarketPage"
participant API as "/api/products"
participant Svc as "product.service"
participant DB as "Prisma"
User->>Market : Type search / change filters
Market->>Market : Debounce + update state
Market->>API : GET /api/products?search&categoryId&status&page&limit&sort
API->>Svc : listProducts(params)
Svc->>DB : Query products with include(category,seller)
DB-->>Svc : Results + count
Svc-->>API : {products, metadata}
API-->>Market : Response
Market->>Market : Render grid + pagination
```

**Diagram sources**
- [app/market/page.tsx:41-93](file://app/market/page.tsx#L41-L93)
- [app/api/products/route.ts:9-32](file://app/api/products/route.ts#L9-L32)
- [lib/services/product.service.ts:29-71](file://lib/services/product.service.ts#L29-L71)

## Detailed Component Analysis

### Market Listing Page
Features:
- Search with debounce to reduce network requests.
- Category filter populated from /api/categories.
- Status filter (available vs all) and sort options (newest, price asc/desc).
- Pagination with previous/next buttons and page counter.
- Favorites quick filter toggling.
- Loading skeletons and empty state messaging.

Data flow:
- Fetches categories once on mount.
- On filter/search changes, builds URLSearchParams and fetches products with AbortController to cancel stale requests.
- Updates local state for products, total items, and total pages.

Responsive behavior:
- Grid adapts from 1 column on small screens to 4 columns on large screens.
- Controls stack vertically on mobile and align horizontally on desktop.

Error handling:
- Network errors are caught and logged; AbortError is ignored.
- Empty results show helpful guidance and links to create a product.

```mermaid
flowchart TD
Start(["Mount MarketPage"]) --> LoadCats["Fetch /api/categories"]
LoadCats --> Filters["Render filters + search"]
Filters --> Input{"Search changed?"}
Input --> |Yes| Debounce["Debounce value"]
Debounce --> BuildParams["Build URLSearchParams"]
BuildParams --> Fetch["GET /api/products"]
Fetch --> UpdateState["Update products, totalPages, totalItems"]
UpdateState --> Render["Render grid + pagination"]
Input --> |No| Idle["Idle"]
Render --> End(["End"])
```

**Diagram sources**
- [app/market/page.tsx:34-93](file://app/market/page.tsx#L34-L93)
- [lib/useDebouncedValue.ts:1-19](file://lib/useDebouncedValue.ts#L1-L19)

**Section sources**
- [app/market/page.tsx:1-302](file://app/market/page.tsx#L1-L302)
- [lib/useDebouncedValue.ts:1-19](file://lib/useDebouncedValue.ts#L1-L19)

### Product Creation Form
Features:
- Fields: title, description, price, category, and image upload.
- Image validation: allowed formats and size limit.
- Price validation: positive numeric value.
- Submission uses FormData to POST to /api/products.
- Success navigates to the new product detail page; errors displayed inline.

Validation and UX:
- HTML attributes provide basic constraints (required, min/max, minLength/maxLength).
- Client-side checks for image type/size and price before submission.
- Loading state disables submit button during request.

```mermaid
flowchart TD
Start(["Open Create Page"]) --> LoadCats["Fetch /api/categories"]
LoadCats --> FillForm["Fill form fields"]
FillForm --> Upload{"Image selected?"}
Upload --> |No| ErrorImg["Show image error"]
Upload --> |Yes| ValidateImg["Validate format & size"]
ValidateImg --> ValidPrice{"Price valid?"}
ValidPrice --> |No| ErrorPrice["Show price error"]
ValidPrice --> |Yes| Submit["POST /api/products (FormData)"]
Submit --> Success{"Response ok?"}
Success --> |Yes| Navigate["Navigate to /market/{id}"]
Success --> |No| ShowError["Show server error"]
Navigate --> End(["Done"])
ShowError --> End
ErrorImg --> End
ErrorPrice --> End
```

**Diagram sources**
- [app/market/create/page.tsx:25-104](file://app/market/create/page.tsx#L25-L104)
- [app/api/products/route.ts:34-70](file://app/api/products/route.ts#L34-L70)

**Section sources**
- [app/market/create/page.tsx:1-267](file://app/market/create/page.tsx#L1-L267)
- [app/api/products/route.ts:34-70](file://app/api/products/route.ts#L34-L70)

### Product Detail View (ProductDetailClient)
Features:
- Displays product image, title, price, description, category badge, availability status, and seller info.
- Actions:
  - Add/remove favorites via FavoritesProvider.
  - Contact seller: opens chat conversation with seller.
  - Place order: creates an order reservation; shows “Reservar compra”.
  - Cancel order: removes reservation if buyer or owner.
  - Edit product: modal form to update title, price, category, description.
  - Mark as sold: updates product status.
  - Delete product: removes listing.
  - Report product: modal to submit reason and details.

Data fetching:
- Loads categories for edit modal.
- Fetches current user’s orders to detect existing purchase/sale involving this product.

Interactive flows:
- Contact seller triggers POST to /api/chat and redirects to chat page.
- Order placement posts to /api/orders and updates local product state.
- Edit/save sends PATCH to /api/products/[id].
- Mark sold/deleted send PATCH/DELETE to /api/products/[id].
- Report posts to /api/reports.

```mermaid
sequenceDiagram
participant User as "User"
participant Detail as "ProductDetailClient"
participant Auth as "AuthProvider"
participant Fav as "FavoritesProvider"
participant API as "Products/Orders/Chat/Reports"
User->>Detail : Click "Contact Seller"
Detail->>Auth : Check currentUser
alt Not authenticated
Detail->>User : Redirect to login
else Authenticated
Detail->>API : POST /api/chat {otherUserId}
API-->>Detail : {id}
Detail->>User : Navigate to /chat?id=...
end
User->>Detail : Click "Reservar compra"
Detail->>API : POST /api/orders {productId}
API-->>Detail : Order
Detail->>Fav : Update local state
Detail->>User : Show success toast
```

**Diagram sources**
- [components/market/ProductDetailClient.tsx:95-119](file://components/market/ProductDetailClient.tsx#L95-L119)
- [components/market/ProductDetailClient.tsx:150-187](file://components/market/ProductDetailClient.tsx#L150-L187)
- [components/providers/FavoritesProvider.tsx:86-101](file://components/providers/FavoritesProvider.tsx#L86-L101)

**Section sources**
- [components/market/ProductDetailClient.tsx:1-720](file://components/market/ProductDetailClient.tsx#L1-L720)

### ProductCard Component
Responsibilities:
- Renders product image with overlay gradient and badges (category, sold).
- Shows title, formatted price, and seller avatar/name/university.
- Provides favorite toggle without navigating away.

Design:
- Hover effects and responsive image sizing.
- Accessible labels for favorite button.

```mermaid
classDiagram
class ProductCard {
+product : Product
+render() JSX
}
class Product {
+id : number
+title : string
+price : number
+imageUrl : string
+isSold : boolean
+category : Category
+seller : SellerSummary
}
class FavoritesProvider {
+toggleFavorite(productId)
+isFavorite(productId)
}
ProductCard --> Product : "displays"
ProductCard --> FavoritesProvider : "uses"
```

**Diagram sources**
- [components/ProductCard.tsx:1-97](file://components/ProductCard.tsx#L1-L97)
- [lib/types.ts:42-54](file://lib/types.ts#L42-L54)
- [components/providers/FavoritesProvider.tsx:86-101](file://components/providers/FavoritesProvider.tsx#L86-L101)

**Section sources**
- [components/ProductCard.tsx:1-97](file://components/ProductCard.tsx#L1-L97)
- [lib/types.ts:42-54](file://lib/types.ts#L42-L54)
- [components/providers/FavoritesProvider.tsx:1-117](file://components/providers/FavoritesProvider.tsx#L1-L117)

## Dependency Analysis
- MarketPage depends on:
  - useDebouncedValue for search throttling.
  - FavoritesProvider for saved products filtering.
  - /api/categories and /api/products for data.
- ProductDetailClient depends on:
  - AuthProvider for current user context.
  - FavoritesProvider for favorites state.
  - /api/products/[id], /api/orders, /api/chat, /api/reports for interactions.
- CreateProductPage depends on:
  - /api/categories and /api/products for data and submission.
- ProductCard depends on:
  - FavoritesProvider and formatting utilities.

```mermaid
graph LR
MP["MarketPage"] --> DPV["useDebouncedValue"]
MP --> FP["FavoritesProvider"]
MP --> CAT["/api/categories"]
MP --> PROD["/api/products"]
PDC["ProductDetailClient"] --> AUTH["AuthProvider"]
PDC --> FP
PDC --> PRODID["/api/products/[id]"]
PDC --> ORDERS["/api/orders"]
PDC --> CHAT["/api/chat"]
PDC --> REPORTS["/api/reports"]
CP["CreateProductPage"] --> CAT
CP --> PROD
PC["ProductCard"] --> FP
```

**Diagram sources**
- [app/market/page.tsx:1-302](file://app/market/page.tsx#L1-L302)
- [components/market/ProductDetailClient.tsx:1-720](file://components/market/ProductDetailClient.tsx#L1-L720)
- [app/market/create/page.tsx:1-267](file://app/market/create/page.tsx#L1-L267)
- [components/ProductCard.tsx:1-97](file://components/ProductCard.tsx#L1-L97)

**Section sources**
- [app/market/page.tsx:1-302](file://app/market/page.tsx#L1-L302)
- [components/market/ProductDetailClient.tsx:1-720](file://components/market/ProductDetailClient.tsx#L1-L720)
- [app/market/create/page.tsx:1-267](file://app/market/create/page.tsx#L1-L267)
- [components/ProductCard.tsx:1-97](file://components/ProductCard.tsx#L1-L97)

## Performance Considerations
- Debounced search reduces unnecessary API calls while typing.
- AbortController cancels in-flight requests when filters change quickly, preventing race conditions.
- Pagination limits payload size; default limit is 12 per page.
- Images use Next.js Image with appropriate sizes for responsive loading.
- Favorites are stored in localStorage with cross-tab sync via storage events, minimizing server load.
- Avoid re-fetching categories on every render; they are fetched once per component mount.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- Search not updating: Ensure debounce delay is set and filters reset page to 1 on change.
- No products shown: Verify query parameters (search, categoryId, status) and check API response structure.
- Image upload fails: Confirm file type and size restrictions; ensure FormData includes image field.
- Cannot place order: Check authentication and existing orders; verify /api/orders endpoint returns expected shape.
- Favorites not persisting: Ensure localStorage key matches user id and storage events are handled.

Error handling patterns:
- Try/catch around fetch calls with toast notifications for user feedback.
- AbortError intentionally ignored to avoid noise during rapid filter changes.
- Server errors return structured messages; display via toast or inline error blocks.

**Section sources**
- [app/market/page.tsx:41-93](file://app/market/page.tsx#L41-L93)
- [app/market/create/page.tsx:44-104](file://app/market/create/page.tsx#L44-L104)
- [components/market/ProductDetailClient.tsx:95-187](file://components/market/ProductDetailClient.tsx#L95-L187)
- [components/providers/FavoritesProvider.tsx:71-101](file://components/providers/FavoritesProvider.tsx#L71-L101)

## Conclusion
The Unimarket marketplace module provides a robust, user-friendly experience for browsing, creating, and interacting with product listings. It leverages Next.js App Router, client components for interactivity, and a clear separation between API routes and services. Key strengths include debounced search, responsive design, consistent product cards, and comprehensive interaction flows for favorites, orders, chats, and reports. Extending functionality can be achieved by adding new filters, integrating additional media handling, or expanding order workflows while maintaining the established patterns for validation, error handling, and state management.

[No sources needed since this section summarizes without analyzing specific files]