# Orders API

<cite>
**Referenced Files in This Document**
- [app/api/orders/route.ts](file://app/api/orders/route.ts)
- [app/api/orders/[id]/route.ts](file://app/api/orders/[id]/route.ts)
- [lib/services/order.service.ts](file://lib/services/order.service.ts)
- [lib/validation/order.schema.ts](file://lib/validation/order.schema.ts)
- [lib/types.ts](file://lib/types.ts)
- [prisma/schema.prisma](file://prisma/schema.prisma)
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
This document provides comprehensive API documentation for the Orders endpoints that manage order lifecycle operations in UniMarket. It covers:
- Creating an order (reserving a product)
- Retrieving orders for the authenticated user
- Cancelling an order and releasing inventory
- Order processing workflow from purchase initiation to completion
- Status transitions, payment handling, and inventory management integration
- Request parameters for order items, quantities, pricing, and buyer/seller information
- Response formats for order objects with item details, transaction status, timestamps, and fulfillment information
- Error handling for insufficient inventory, payment failures, and authorization errors
- Security considerations for order modification permissions and data privacy

## Project Structure
The Orders API is implemented as Next.js App Router route handlers under `app/api/orders`. The core business logic resides in `lib/services/order.service.ts`, request validation uses `lib/validation/order.schema.ts`, and shared types are defined in `lib/types.ts`. Database schema definitions are in `prisma/schema.prisma`.

```mermaid
graph TB
subgraph "API Layer"
A["GET /api/orders"]
B["POST /api/orders"]
C["DELETE /api/orders/:id"]
end
subgraph "Service Layer"
S1["createPurchaseOrder(buyerId, productId)"]
S2["listUserOrders(userId)"]
S3["cancelPurchaseOrder(orderId, actorUserId)"]
end
subgraph "Data Layer"
D1["Prisma Client"]
D2["PostgreSQL"]
end
A --> S2
B --> S1
C --> S3
S1 --> D1
S2 --> D1
S3 --> D1
D1 --> D2
```

**Diagram sources**
- [app/api/orders/route.ts:8-38](file://app/api/orders/route.ts#L8-L38)
- [app/api/orders/[id]/route.ts:7-36](file://app/api/orders/[id]/route.ts#L7-L36)
- [lib/services/order.service.ts:98-265](file://lib/services/order.service.ts#L98-L265)

**Section sources**
- [app/api/orders/route.ts:1-38](file://app/api/orders/route.ts#L1-L38)
- [app/api/orders/[id]/route.ts:1-36](file://app/api/orders/[id]/route.ts#L1-L36)
- [lib/services/order.service.ts:1-266](file://lib/services/order.service.ts#L1-L266)
- [lib/validation/order.schema.ts:1-32](file://lib/validation/order.schema.ts#L1-L32)
- [lib/types.ts:89-112](file://lib/types.ts#L89-L112)
- [prisma/schema.prisma:49-66](file://prisma/schema.prisma#L49-L66)

## Core Components
- Route handlers:
  - GET /api/orders: Lists orders for the authenticated user (purchases and sales).
  - POST /api/orders: Creates a purchase order by reserving a product.
  - DELETE /api/orders/:id: Cancels an order and releases inventory.
- Service layer:
  - createPurchaseOrder: Validates product availability, atomically reserves inventory, creates order and order item, notifies seller via chat and push.
  - listUserOrders: Returns purchases and sales for the authenticated user.
  - cancelPurchaseOrder: Authorizes cancellation by buyer or seller, releases inventory, deletes order and items, notifies counterparty.
- Validation:
  - createOrderSchema enforces productId as a positive integer.
- Types:
  - Order, OrderItem define response shapes including buyer, items, product, category, and seller summaries.

**Section sources**
- [app/api/orders/route.ts:8-38](file://app/api/orders/route.ts#L8-L38)
- [app/api/orders/[id]/route.ts:7-36](file://app/api/orders/[id]/route.ts#L7-L36)
- [lib/services/order.service.ts:98-265](file://lib/services/order.service.ts#L98-L265)
- [lib/validation/order.schema.ts:3-8](file://lib/validation/order.schema.ts#L3-L8)
- [lib/types.ts:89-112](file://lib/types.ts#L89-L112)

## Architecture Overview
The Orders API follows a layered architecture:
- HTTP routes handle authentication, rate limiting, input parsing, and error mapping.
- Service functions encapsulate domain logic, database transactions, notifications, and side effects.
- Prisma client interacts with PostgreSQL for persistence.

```mermaid
sequenceDiagram
participant Client as "Client"
participant Route as "Route Handler"
participant Service as "Order Service"
participant DB as "Prisma/PostgreSQL"
participant Chat as "Chat Events"
participant Push as "Push Notifications"
Note over Client,Route : Create Purchase Order
Client->>Route : POST /api/orders {productId}
Route->>Route : requireAuth()
Route->>Route : enforceRateLimitAsync("orders : create")
Route->>Service : createPurchaseOrder(buyerId, productId)
Service->>DB : find product
DB-->>Service : product
Service->>DB : updateMany set isSold=true
DB-->>Service : updated count
Service->>DB : create order + orderItem
DB-->>Service : order with include
Service->>Chat : postOrderChatNotice(buyerId, sellerId)
Chat-->>Service : conversationId?
Service->>Push : notifyUserPushEvent(sellerId, payload)
Service-->>Route : Order
Route-->>Client : 201 Created {Order}
Note over Client,Route : Cancel Order
Client->>Route : DELETE /api/orders/ : id
Route->>Route : requireAuth()
Route->>Route : enforceRateLimitAsync("orders : cancel")
Route->>Service : cancelPurchaseOrder(orderId, actorUserId)
Service->>DB : find order + items + product.seller
DB-->>Service : order
Service->>DB : updateMany set isSold=false
Service->>DB : delete orderItems + order
Service->>Chat : postOrderChatNotice(actor, recipient)
Service->>Push : notifyUserPushEvent(recipient, payload)
Service-->>Route : {releasedProductIds}
Route-->>Client : 200 OK {success,message,...result}
```

**Diagram sources**
- [app/api/orders/route.ts:18-38](file://app/api/orders/route.ts#L18-L38)
- [app/api/orders/[id]/route.ts:7-36](file://app/api/orders/[id]/route.ts#L7-L36)
- [lib/services/order.service.ts:98-237](file://lib/services/order.service.ts#L98-L237)

## Detailed Component Analysis

### Endpoint: GET /api/orders
- Purpose: Retrieve all orders associated with the authenticated user, including both purchases made and sales where the user is the seller.
- Authentication: Required.
- Rate Limiting: Not applied on this endpoint.
- Request:
  - No body required.
- Response:
  - 200 OK with object containing:
    - purchases: array of Order objects
    - sales: array of Order objects
- Error Handling:
  - Unauthorized if session missing.
  - Other errors mapped via handleApiError.

```mermaid
flowchart TD
Start(["GET /api/orders"]) --> Auth["requireAuth()"]
Auth --> List["listUserOrders(userId)"]
List --> Return["ok({ purchases, sales })"]
Auth --> |Missing session| Err["handleApiError(error)"]
List --> |Database error| Err
```

**Diagram sources**
- [app/api/orders/route.ts:8-16](file://app/api/orders/route.ts#L8-L16)
- [lib/services/order.service.ts:242-265](file://lib/services/order.service.ts#L242-L265)

**Section sources**
- [app/api/orders/route.ts:8-16](file://app/api/orders/route.ts#L8-L16)
- [lib/services/order.service.ts:242-265](file://lib/services/order.service.ts#L242-L265)

### Endpoint: POST /api/orders
- Purpose: Create a purchase order by reserving a product for the authenticated buyer.
- Authentication: Required.
- Rate Limiting: Enforced with namespace "orders:create", maxRequests 10 per 10 minutes per userId.
- Request Body:
  - productId: number (required, positive integer)
- Processing Steps:
  - Validate productId using createOrderSchema.
  - Find product; throw NotFoundError if missing.
  - Prevent self-purchase; throw ValidationError if buyer is seller.
  - Check product.isSold; throw ConflictError if already sold/reserved.
  - Atomically reserve inventory by setting isSold=true only if currently false.
  - Create Order and OrderItem within a transaction.
  - Notify seller via in-app chat notice and Web Push notification.
- Response:
  - 201 Created with Order object including buyer, items, product, category, and seller summary.
- Errors:
  - NotFoundError: Product not found.
  - ValidationError: Buyer cannot purchase own product.
  - ConflictError: Product already sold/reserved or acquired by another user.
  - Authorization errors handled by requireAuth.

```mermaid
flowchart TD
Start(["POST /api/orders"]) --> Auth["requireAuth()"]
Auth --> RL["enforceRateLimitAsync('orders:create')"]
RL --> Parse["parseJsonBody(createOrderSchema)"]
Parse --> Create["createPurchaseOrder(buyerId, productId)"]
Create --> TxStart["prisma.$transaction"]
TxStart --> Find["find product"]
Find --> |Not found| E1["NotFoundError"]
Find --> SelfCheck{"buyer == seller?"}
SelfCheck --> |Yes| E2["ValidationError"]
SelfCheck --> SoldCheck{"isSold?"}
SoldCheck --> |Yes| E3["ConflictError"]
SoldCheck --> Reserve["updateMany set isSold=true"]
Reserve --> ReserveCount{"count == 1?"}
ReserveCount --> |No| E4["ConflictError"]
ReserveCount --> MakeOrder["create order + orderItem"]
MakeOrder --> TxEnd["include ORDER_INCLUDE"]
TxEnd --> Notify["postOrderChatNotice + notifyUserPushEvent"]
Notify --> Return["created(Order)"]
```

**Diagram sources**
- [app/api/orders/route.ts:18-38](file://app/api/orders/route.ts#L18-L38)
- [lib/validation/order.schema.ts:3-8](file://lib/validation/order.schema.ts#L3-L8)
- [lib/services/order.service.ts:98-167](file://lib/services/order.service.ts#L98-L167)

**Section sources**
- [app/api/orders/route.ts:18-38](file://app/api/orders/route.ts#L18-L38)
- [lib/validation/order.schema.ts:3-8](file://lib/validation/order.schema.ts#L3-L8)
- [lib/services/order.service.ts:98-167](file://lib/services/order.service.ts#L98-L167)

### Endpoint: DELETE /api/orders/:id
- Purpose: Cancel an existing reservation/order, release inventory back to available, and notify the counterparty.
- Authentication: Required.
- Rate Limiting: Enforced with namespace "orders:cancel", maxRequests 15 per 10 minutes per userId.
- Path Parameter:
  - id: string parsed to positive integer orderId.
- Processing Steps:
  - Load order with included buyer, items, product, and seller.
  - If order not found, throw NotFoundError.
  - Determine actor role: buyer or seller; otherwise throw ForbiddenError.
  - Release inventory by setting isSold=false for related products.
  - Delete order items and order within a transaction.
  - Send chat notice and push notification to counterparty.
- Response:
  - 200 OK with success flag, message, and result containing releasedProductIds.
- Errors:
  - NotFoundError: Order not found.
  - ForbiddenError: Actor not authorized to cancel.

```mermaid
flowchart TD
Start(["DELETE /api/orders/:id"]) --> Auth["requireAuth()"]
Auth --> RL["enforceRateLimitAsync('orders:cancel')"]
RL --> Load["find order with include"]
Load --> Found{"order exists?"}
Found --> |No| E1["NotFoundError"]
Found --> Role{"actor is buyer or seller?"}
Role --> |No| E2["ForbiddenError"]
Role --> Release["updateMany set isSold=false"]
Release --> Delete["delete orderItems + order"]
Delete --> Notify["postOrderChatNotice + notifyUserPushEvent"]
Notify --> Return["ok({ success, message, ...result })"]
```

**Diagram sources**
- [app/api/orders/[id]/route.ts:7-36](file://app/api/orders/[id]/route.ts#L7-L36)
- [lib/services/order.service.ts:173-237](file://lib/services/order.service.ts#L173-L237)

**Section sources**
- [app/api/orders/[id]/route.ts:7-36](file://app/api/orders/[id]/route.ts#L7-L36)
- [lib/services/order.service.ts:173-237](file://lib/services/order.service.ts#L173-L237)

### Data Models and Response Shapes
- Order:
  - id: number
  - buyerId: number
  - buyer?: SellerSummary (id, name, university, profilePicture)
  - total: number
  - createdAt: string | Date
  - items: OrderItem[]
- OrderItem:
  - id: number
  - orderId: number
  - productId: number
  - quantity: number
  - price: number
  - product: {
      id: number
      title: string
      imageUrl: string
      sellerId: number
      seller: SellerSummary
      category: Category
    }
- Category:
  - id: number
  - name: string
- SellerSummary:
  - id?: number
  - name: string
  - university?: string | null
  - profilePicture?: string | null

These fields are returned when retrieving orders or creating/cancelling them, depending on the include configuration used by the service layer.

**Section sources**
- [lib/types.ts:89-112](file://lib/types.ts#L89-L112)
- [lib/services/order.service.ts:8-38](file://lib/services/order.service.ts#L8-L38)
- [prisma/schema.prisma:49-66](file://prisma/schema.prisma#L49-L66)

### Order Processing Workflow
- Creation:
  - Validate productId.
  - Ensure product exists and is not sold.
  - Prevent self-purchase.
  - Reserve inventory atomically.
  - Create order and order item.
  - Notify seller via chat and push.
- Cancellation:
  - Verify actor is buyer or seller.
  - Release inventory.
  - Delete order and items.
  - Notify counterparty via chat and push.
- Listing:
  - Fetch purchases and sales for the authenticated user.

```mermaid
stateDiagram-v2
[*] --> Available : "product.isSold = false"
Available --> Reserved : "createPurchaseOrder()"
Reserved --> Available : "cancelPurchaseOrder()"
Reserved --> [*] : "order deleted after cancellation"
```

**Diagram sources**
- [lib/services/order.service.ts:98-167](file://lib/services/order.service.ts#L98-L167)
- [lib/services/order.service.ts:173-237](file://lib/services/order.service.ts#L173-L237)
- [prisma/schema.prisma:28-41](file://prisma/schema.prisma#L28-L41)

## Dependency Analysis
- Route handlers depend on:
  - Authentication middleware (requireAuth)
  - Rate limiter (enforceRateLimitAsync)
  - Input parser (parseJsonBody)
  - Response helpers (ok, created, handleApiError)
  - Validation schemas (createOrderSchema)
  - Service functions (createPurchaseOrder, listUserOrders, cancelPurchaseOrder)
- Service layer depends on:
  - Prisma client for database operations
  - Chat events for in-app messaging
  - Push notifications for seller alerts
  - Utility formatting for currency display
- Data model dependencies:
  - Order references User (buyer) and OrderItem
  - OrderItem references Product and Order
  - Product references Category and User (seller)

```mermaid
graph LR
Route["Route Handlers"] --> Schema["Validation Schema"]
Route --> Service["Order Service"]
Service --> Prisma["Prisma Client"]
Service --> Chat["Chat Events"]
Service --> Push["Push Notifications"]
Prisma --> DB["PostgreSQL"]
```

**Diagram sources**
- [app/api/orders/route.ts:1-38](file://app/api/orders/route.ts#L1-L38)
- [app/api/orders/[id]/route.ts:1-36](file://app/api/orders/[id]/route.ts#L1-L36)
- [lib/services/order.service.ts:1-266](file://lib/services/order.service.ts#L1-L266)

**Section sources**
- [app/api/orders/route.ts:1-38](file://app/api/orders/route.ts#L1-L38)
- [app/api/orders/[id]/route.ts:1-36](file://app/api/orders/[id]/route.ts#L1-L36)
- [lib/services/order.service.ts:1-266](file://lib/services/order.service.ts#L1-L266)

## Performance Considerations
- Atomic Transactions:
  - Inventory reservation and order creation occur within a single transaction to prevent race conditions and ensure consistency.
- Efficient Queries:
  - Use includes to fetch related buyer, items, product, category, and seller data in a single query.
- Rate Limiting:
  - Protects against abuse during order creation and cancellation.
- Notification Side Effects:
  - Chat notices and push notifications are triggered asynchronously where possible to avoid blocking the main flow.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common errors and their causes:
- NotFoundError:
  - Product not found during order creation.
  - Order not found during cancellation.
- ValidationError:
  - Attempting to purchase your own product.
- ConflictError:
  - Product already sold or reserved.
  - Another user acquired the product concurrently.
- ForbiddenError:
  - Actor is neither buyer nor seller when cancelling.
- Authorization Errors:
  - Missing or invalid session; handled by requireAuth.

Recommendations:
- Validate productId before calling the API.
- Ensure the authenticated user is not attempting self-purchase.
- Handle 409 Conflict responses gracefully when inventory changes between requests.
- Respect rate limits to avoid throttling.

**Section sources**
- [lib/services/order.service.ts:104-123](file://lib/services/order.service.ts#L104-L123)
- [lib/services/order.service.ts:182-194](file://lib/services/order.service.ts#L182-L194)
- [app/api/orders/route.ts:18-38](file://app/api/orders/route.ts#L18-L38)
- [app/api/orders/[id]/route.ts:7-36](file://app/api/orders/[id]/route.ts#L7-L36)

## Conclusion
The Orders API provides secure, validated, and atomic operations for reserving products, listing user orders, and cancelling reservations. It integrates inventory management, chat notifications, and push notifications to keep buyers and sellers informed. Proper error handling ensures robust behavior under concurrent access and invalid inputs. Adhering to the documented request/response formats and security considerations will help clients integrate reliably.

[No sources needed since this section summarizes without analyzing specific files]