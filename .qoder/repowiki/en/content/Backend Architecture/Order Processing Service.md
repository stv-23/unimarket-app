# Order Processing Service

<cite>
**Referenced Files in This Document**
- [app/api/orders/route.ts](file://app/api/orders/route.ts)
- [app/api/orders/[id]/route.ts](file://app/api/orders/[id]/route.ts)
- [lib/services/order.service.ts](file://lib/services/order.service.ts)
- [lib/validation/order.schema.ts](file://lib/validation/order.schema.ts)
- [prisma/schema.prisma](file://prisma/schema.prisma)
- [lib/http/errors.ts](file://lib/http/errors.ts)
- [lib/services/push.service.ts](file://lib/services/push.service.ts)
- [lib/services/chat-events.ts](file://lib/services/chat-events.ts)
- [components/market/ProductDetailClient.tsx](file://components/market/ProductDetailClient.tsx)
- [tests/services.test.ts](file://tests/services.test.ts)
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
This document explains the Unimarket order processing service with a focus on transaction management and purchase workflows. It covers the complete order lifecycle from creation through completion, including inventory validation, payment integration points, order status transitions, item management, quantity tracking, stock reservation mechanisms, notifications, and authorization. It also addresses edge cases such as failed transactions, partial fulfillment, cancellation flows, and performance considerations for concurrent order processing and database locking strategies.

## Project Structure
The order processing feature is implemented across API routes, a domain service layer, Prisma data models, validation schemas, error types, push notification utilities, chat event bus, and UI components that trigger order actions.

```mermaid
graph TB
subgraph "API Layer"
A["GET /api/orders"]
B["POST /api/orders"]
C["DELETE /api/orders/:id"]
end
subgraph "Domain Services"
S1["createPurchaseOrder()"]
S2["cancelPurchaseOrder()"]
S3["listUserOrders()"]
end
subgraph "Data Layer"
D1["Prisma: Order, OrderItem, Product"]
end
subgraph "Notifications"
N1["Chat Events (emitConversationMessage)"]
N2["Push Notifications (notifyUserPushEvent)"]
end
subgraph "UI"
U1["ProductDetailClient.tsx"]
end
A --> S3
B --> S1
C --> S2
S1 --> D1
S2 --> D1
S3 --> D1
S1 --> N1
S1 --> N2
S2 --> N1
S2 --> N2
U1 --> B
U1 --> C
```

**Diagram sources**
- [app/api/orders/route.ts:8-38](file://app/api/orders/route.ts#L8-L38)
- [app/api/orders/[id]/route.ts:7-36](file://app/api/orders/[id]/route.ts#L7-L36)
- [lib/services/order.service.ts:98-265](file://lib/services/order.service.ts#L98-L265)
- [lib/services/chat-events.ts:48-62](file://lib/services/chat-events.ts#L48-L62)
- [lib/services/push.service.ts:152-177](file://lib/services/push.service.ts#L152-L177)
- [components/market/ProductDetailClient.tsx:159-180](file://components/market/ProductDetailClient.tsx#L159-L180)

**Section sources**
- [app/api/orders/route.ts:1-39](file://app/api/orders/route.ts#L1-L39)
- [app/api/orders/[id]/route.ts:1-37](file://app/api/orders/[id]/route.ts#L1-L37)
- [lib/services/order.service.ts:1-266](file://lib/services/order.service.ts#L1-L266)
- [prisma/schema.prisma:28-66](file://prisma/schema.prisma#L28-L66)

## Core Components
- API Routes:
  - GET /api/orders: Lists orders for the authenticated user (purchases and sales).
  - POST /api/orders: Creates a purchase order (reservation) for a product.
  - DELETE /api/orders/:id: Cancels an existing reservation and releases the product.
- Domain Service:
  - createPurchaseOrder(buyerId, productId): Validates product availability, atomically reserves it, creates order and items, notifies seller via chat and push.
  - cancelPurchaseOrder(orderId, actorUserId): Authorizes cancellation by buyer or seller, releases product(s), deletes order and items, notifies counterpart.
  - listUserOrders(userId): Returns purchases and sales for the user.
- Data Models:
  - Order, OrderItem, Product with isSold flag to represent reservation/sale state.
- Validation:
  - Zod schema enforces positive integer productId.
- Errors:
  - Typed errors map to HTTP status codes (validation, not found, conflict, forbidden).
- Notifications:
  - In-app chat notice via conversation/message tables and real-time event emission.
  - Web Push notifications to buyers/sellers.

**Section sources**
- [app/api/orders/route.ts:8-38](file://app/api/orders/route.ts#L8-L38)
- [app/api/orders/[id]/route.ts:7-36](file://app/api/orders/[id]/route.ts#L7-L36)
- [lib/services/order.service.ts:98-265](file://lib/services/order.service.ts#L98-L265)
- [lib/validation/order.schema.ts:1-32](file://lib/validation/order.schema.ts#L1-L32)
- [lib/http/errors.ts:1-56](file://lib/http/errors.ts#L1-L56)
- [lib/services/push.service.ts:152-177](file://lib/services/push.service.ts#L152-L177)
- [lib/services/chat-events.ts:48-62](file://lib/services/chat-events.ts#L48-L62)
- [prisma/schema.prisma:28-66](file://prisma/schema.prisma#L28-L66)

## Architecture Overview
The order processing flow uses Next.js API routes as entry points, delegating business logic to a domain service layer that interacts with Prisma for atomic database operations. Inventory validation is enforced using optimistic concurrency via updateMany checks. Notifications are delivered asynchronously via chat events and push notifications.

```mermaid
sequenceDiagram
participant Client as "Client App"
participant API as "POST /api/orders"
participant Service as "createPurchaseOrder()"
participant DB as "Prisma Transaction"
participant Chat as "Chat Events"
participant Push as "Push Service"
Client->>API : POST { productId }
API->>Service : createPurchaseOrder(buyerId, productId)
Service->>DB : Find product, validate availability
DB-->>Service : Product or NotFoundError
Service->>DB : Optimistic lock updateMany(isSold=false -> true)
DB-->>Service : count == 1 ? success : ConflictError
Service->>DB : Create Order + OrderItem
DB-->>Service : Order with items
Service->>Chat : postOrderChatNotice(buyer, seller)
Chat-->>Service : conversationId
Service->>Push : notifyUserPushEvent(seller, payload)
Push-->>Service : fire-and-forget
Service-->>API : Order
API-->>Client : 201 Created
```

**Diagram sources**
- [app/api/orders/route.ts:18-38](file://app/api/orders/route.ts#L18-L38)
- [lib/services/order.service.ts:98-167](file://lib/services/order.service.ts#L98-L167)
- [lib/services/chat-events.ts:48-62](file://lib/services/chat-events.ts#L48-L62)
- [lib/services/push.service.ts:152-177](file://lib/services/push.service.ts#L152-L177)

## Detailed Component Analysis

### Order Creation Workflow
- Input validation:
  - productId must be a positive integer (Zod schema).
- Authorization:
  - requireAuth ensures session exists; rate limiting applied per user.
- Business rules:
  - Self-purchase prevention.
  - Product must not be sold/reserved already.
  - Optimistic concurrency: updateMany where isSold=false must affect exactly one row.
- Database operations:
  - Atomic transaction wraps product check, optimistic lock, and order creation with items.
- Post-processing:
  - Create or reuse conversation between buyer and seller.
  - Emit chat message to notify seller.
  - Send push notification to seller with deep link to chat or product page.

```mermaid
flowchart TD
Start(["Start createPurchaseOrder"]) --> ValidateInput["Validate productId"]
ValidateInput --> FetchProduct["Fetch product by id"]
FetchProduct --> Exists{"Product exists?"}
Exists --> |No| ErrNotFound["Throw NotFoundError"]
Exists --> |Yes| SelfCheck{"sellerId === buyerId?"}
SelfCheck --> |Yes| ErrValidation["Throw ValidationError"]
SelfCheck --> |No| SoldCheck{"isSold?"}
SoldCheck --> |Yes| ErrConflict["Throw ConflictError"]
SoldCheck --> |No| Lock["updateMany where isSold=false set true"]
Lock --> CountOK{"count === 1?"}
CountOK --> |No| ErrConflictRace["Throw ConflictError (race condition)"]
CountOK --> |Yes| CreateOrder["Create Order + OrderItem"]
CreateOrder --> NotifyChat["postOrderChatNotice(buyer, seller)"]
NotifyChat --> NotifyPush["notifyUserPushEvent(seller)"]
NotifyPush --> ReturnOrder["Return Order"]
```

**Diagram sources**
- [lib/services/order.service.ts:98-167](file://lib/services/order.service.ts#L98-L167)
- [lib/validation/order.schema.ts:1-8](file://lib/validation/order.schema.ts#L1-L8)

**Section sources**
- [app/api/orders/route.ts:18-38](file://app/api/orders/route.ts#L18-L38)
- [lib/services/order.service.ts:98-167](file://lib/services/order.service.ts#L98-L167)
- [lib/validation/order.schema.ts:1-8](file://lib/validation/order.schema.ts#L1-L8)

### Order Cancellation Workflow
- Authorization:
  - Only buyer or seller can cancel; otherwise ForbiddenError.
- Business rules:
  - Release product(s) back to available (set isSold=false).
  - Delete order items and order record.
- Notifications:
  - Create or reuse conversation and send notice to counterparty.
  - Send push notification to counterpart.

```mermaid
flowchart TD
Start(["Start cancelPurchaseOrder"]) --> LoadOrder["Load Order with items"]
LoadOrder --> Found{"Order found?"}
Found --> |No| ErrNotFound["Throw NotFoundError"]
Found --> |Yes| AuthCheck{"actor is buyer or seller?"}
AuthCheck --> |No| ErrForbidden["Throw ForbiddenError"]
AuthCheck --> |Yes| Release["updateMany products set isSold=false"]
Release --> DeleteItems["deleteMany OrderItem"]
DeleteItems --> DeleteOrder["delete Order"]
DeleteOrder --> NotifyCounter["postOrderChatNotice(actor, counterpart)"]
NotifyCounter --> NotifyPush["notifyUserPushEvent(counterpart)"]
NotifyPush --> ReturnResult["Return releasedProductIds"]
```

**Diagram sources**
- [lib/services/order.service.ts:173-237](file://lib/services/order.service.ts#L173-L237)

**Section sources**
- [app/api/orders/[id]/route.ts:7-36](file://app/api/orders/[id]/route.ts#L7-L36)
- [lib/services/order.service.ts:173-237](file://lib/services/order.service.ts#L173-L237)

### Order Listing and Authorization
- GET /api/orders returns both purchases made by the user and sales of products owned by the user.
- Query includes buyer and item details with nested product and seller info.

```mermaid
sequenceDiagram
participant Client as "Client App"
participant API as "GET /api/orders"
participant Service as "listUserOrders(userId)"
participant DB as "Prisma"
Client->>API : GET /api/orders
API->>Service : listUserOrders(session.userId)
Service->>DB : findMany orders where buyerId = userId
Service->>DB : findMany orders where items.product.sellerId = userId
DB-->>Service : purchases, sales
Service-->>API : { purchases, sales }
API-->>Client : 200 OK
```

**Diagram sources**
- [app/api/orders/route.ts:8-16](file://app/api/orders/route.ts#L8-L16)
- [lib/services/order.service.ts:242-265](file://lib/services/order.service.ts#L242-L265)

**Section sources**
- [app/api/orders/route.ts:8-16](file://app/api/orders/route.ts#L8-L16)
- [lib/services/order.service.ts:242-265](file://lib/services/order.service.ts#L242-L265)

### Data Model Relationships
- Product has isSold boolean used as inventory reservation flag.
- Order references buyer and contains multiple OrderItems.
- OrderItem links to Product and records quantity and price at time of order.

```mermaid
erDiagram
USER ||--o{ ORDER : buys
PRODUCT ||--o{ ORDER_ITEM : "has many"
ORDER ||--o{ ORDER_ITEM : "contains"
USER ||--o{ PRODUCT : sells
ORDER_ITEM }o--|| PRODUCT : "references"
```

**Diagram sources**
- [prisma/schema.prisma:28-66](file://prisma/schema.prisma#L28-L66)

**Section sources**
- [prisma/schema.prisma:28-66](file://prisma/schema.prisma#L28-L66)

### Notification Integration Points
- In-app chat:
  - postOrderChatNotice creates or reuses a conversation and posts a system message notifying the counterparty about reservation/cancellation.
  - Emits a real-time event for connected clients.
- Web Push:
  - notifyUserPushEvent sends a push notification to the recipient’s subscriptions, with deep links to chat or product pages.

```mermaid
sequenceDiagram
participant Service as "order.service"
participant Chat as "chat-events"
participant Push as "push.service"
Service->>Chat : emitConversationMessage(conversationId, message)
Chat-->>Service : listeners invoked
Service->>Push : notifyUserPushEvent(recipient, payload)
Push-->>Service : fire-and-forget
```

**Diagram sources**
- [lib/services/order.service.ts:40-92](file://lib/services/order.service.ts#L40-L92)
- [lib/services/chat-events.ts:48-62](file://lib/services/chat-events.ts#L48-L62)
- [lib/services/push.service.ts:152-177](file://lib/services/push.service.ts#L152-L177)

**Section sources**
- [lib/services/order.service.ts:40-92](file://lib/services/order.service.ts#L40-L92)
- [lib/services/chat-events.ts:48-62](file://lib/services/chat-events.ts#L48-L62)
- [lib/services/push.service.ts:152-177](file://lib/services/push.service.ts#L152-L177)

### UI Interaction and Status Updates
- Product detail client triggers reservation and cancellation flows.
- On successful reservation, UI updates product.isSold and shows active order.
- On cancellation, UI resets product.isSold and clears active order.

```mermaid
flowchart TD
UIStart["User clicks 'Reservar compra'"] --> Confirm["ConfirmModal"]
Confirm --> |Confirm| CallAPI["POST /api/orders"]
CallAPI --> Success{"res.ok?"}
Success --> |Yes| UpdateUI["Set product.isSold=true<br/>Set activeOrder=data"]
Success --> |No| ShowError["Show toast error"]
UIStart2["User clicks 'Quitar reserva'"] --> Confirm2["ConfirmModal"]
Confirm2 --> |Confirm| CallDelete["DELETE /api/orders/:id"]
CallDelete --> Success2{"res.ok?"}
Success2 --> |Yes| ResetUI["Set product.isSold=false<br/>activeOrder=null"]
Success2 --> |No| ShowError2["Show toast error"]
```

**Diagram sources**
- [components/market/ProductDetailClient.tsx:159-180](file://components/market/ProductDetailClient.tsx#L159-L180)
- [components/market/ProductDetailClient.tsx:400-474](file://components/market/ProductDetailClient.tsx#L400-L474)
- [components/market/ProductDetailClient.tsx:491-525](file://components/market/ProductDetailClient.tsx#L491-L525)

**Section sources**
- [components/market/ProductDetailClient.tsx:159-180](file://components/market/ProductDetailClient.tsx#L159-L180)
- [components/market/ProductDetailClient.tsx:400-474](file://components/market/ProductDetailClient.tsx#L400-L474)
- [components/market/ProductDetailClient.tsx:491-525](file://components/market/ProductDetailClient.tsx#L491-L525)

## Dependency Analysis
- API routes depend on:
  - Authentication middleware (requireAuth).
  - Request parsing and validation (parseJsonBody, Zod schema).
  - Rate limiting (enforceRateLimitAsync).
  - Response helpers (ok, created, handleApiError).
- Domain service depends on:
  - Prisma client for atomic transactions.
  - Error classes for typed exceptions.
  - Chat events for real-time messaging.
  - Push service for asynchronous notifications.
- UI depends on:
  - API endpoints for order creation and cancellation.
  - Local state to reflect product.isSold and activeOrder.

```mermaid
graph LR
Route["API Routes"] --> Service["order.service"]
Route --> Auth["requireAuth"]
Route --> Rate["rate-limit"]
Route --> Schema["order.schema"]
Service --> Prisma["Prisma"]
Service --> Errors["http.errors"]
Service --> Chat["chat-events"]
Service --> Push["push.service"]
UI["ProductDetailClient"] --> Route
```

**Diagram sources**
- [app/api/orders/route.ts:1-38](file://app/api/orders/route.ts#L1-L38)
- [lib/services/order.service.ts:1-6](file://lib/services/order.service.ts#L1-L6)
- [lib/validation/order.schema.ts:1-8](file://lib/validation/order.schema.ts#L1-L8)
- [lib/http/errors.ts:1-56](file://lib/http/errors.ts#L1-L56)
- [lib/services/chat-events.ts:48-62](file://lib/services/chat-events.ts#L48-L62)
- [lib/services/push.service.ts:152-177](file://lib/services/push.service.ts#L152-L177)
- [components/market/ProductDetailClient.tsx:159-180](file://components/market/ProductDetailClient.tsx#L159-L180)

**Section sources**
- [app/api/orders/route.ts:1-38](file://app/api/orders/route.ts#L1-L38)
- [lib/services/order.service.ts:1-6](file://lib/services/order.service.ts#L1-L6)
- [lib/validation/order.schema.ts:1-8](file://lib/validation/order.schema.ts#L1-L8)
- [lib/http/errors.ts:1-56](file://lib/http/errors.ts#L1-L56)
- [lib/services/chat-events.ts:48-62](file://lib/services/chat-events.ts#L48-L62)
- [lib/services/push.service.ts:152-177](file://lib/services/push.service.ts#L152-L177)
- [components/market/ProductDetailClient.tsx:159-180](file://components/market/ProductDetailClient.tsx#L159-L180)

## Performance Considerations
- Concurrency control:
  - Optimistic concurrency via updateMany where isSold=false ensures only one reservation succeeds; race conditions return ConflictError.
- Database transactions:
  - Atomic operations wrap product checks, optimistic locks, and order creation to prevent partial states.
- Asynchronous notifications:
  - Chat events and push notifications are fire-and-forget to avoid blocking the critical path.
- Rate limiting:
  - Per-user limits protect against abuse during order creation and cancellation.
- Query efficiency:
  - listUserOrders uses parallel queries for purchases and sales to reduce latency.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- Not found errors:
  - Product does not exist or order ID invalid. Ensure IDs are correct and resources exist.
- Validation errors:
  - productId must be a positive integer; ensure client sends valid JSON body.
- Conflict errors:
  - Product already sold or reserved; another user may have completed the reservation first. Retry after refresh.
- Forbidden errors:
  - Unauthorized cancellation attempt; only buyer or seller can cancel. Verify actor identity.
- Push notification failures:
  - VAPID configuration required; if unavailable, notifications are skipped gracefully. Check environment variables.
- Chat notice failures:
  - Non-fatal; logs warning and continues order flow. Inspect logs for conversation/message errors.

**Section sources**
- [lib/http/errors.ts:1-56](file://lib/http/errors.ts#L1-L56)
- [lib/services/order.service.ts:98-167](file://lib/services/order.service.ts#L98-L167)
- [lib/services/order.service.ts:173-237](file://lib/services/order.service.ts#L173-L237)
- [lib/services/push.service.ts:8-17](file://lib/services/push.service.ts#L8-L17)

## Conclusion
The Unimarket order processing service implements a robust, secure, and performant workflow for reserving and canceling marketplace listings. It leverages atomic database transactions, optimistic concurrency, strict validation, and comprehensive authorization to ensure data integrity and user safety. Notifications via chat and push keep buyers and sellers informed throughout the lifecycle. The design supports future extensions such as multi-item orders, payment integrations, and enhanced inventory tracking while maintaining clear separation of concerns and testability.

[No sources needed since this section summarizes without analyzing specific files]