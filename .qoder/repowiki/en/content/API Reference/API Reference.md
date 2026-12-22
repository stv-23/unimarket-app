# API Reference

<cite>
**Referenced Files in This Document**
- [API.md](file://docs/API.md)
- [schema.prisma](file://prisma/schema.prisma)
- [route.ts (auth/login)](file://app\api\auth\login\route.ts)
- [route.ts (auth/save-user)](file://app\api\auth\save-user\route.ts)
- [route.ts (auth/logout)](file://app\api\auth\logout\route.ts)
- [route.ts (auth/me)](file://app\api\auth\me\route.ts)
- [route.ts (auth/forgot-password)](file://app\api\auth\forgot-password\route.ts)
- [route.ts (auth/reset-password)](file://app\api\auth\reset-password\route.ts)
- [route.ts (auth/send-code)](file://app\api\auth\send-code\route.ts)
- [route.ts (auth/verify-code)](file://app\api\auth\verify-code\route.ts)
- [route.ts (auth/delete-account)](file://app\api\auth\delete-account\route.ts)
- [route.ts (products)](file://app\api\products\route.ts)
- [route.ts (chat)](file://app\api\chat\route.ts)
- [route.ts (orders)](file://app\api\orders\route.ts)
- [route.ts (notifications/subscribe)](file://app\api\notifications\subscribe\route.ts)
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
10. [Appendices](#appendices)

## Introduction
This document provides a comprehensive API reference for UniMarket, organized by functional areas. It covers authentication and account management, product catalog operations, chat and messaging, order processing, and push notification subscriptions. Each endpoint includes HTTP methods, URL patterns, request/response schemas, authentication requirements, error codes, and rate limiting where applicable. The backend is built with Next.js App Router route handlers that validate inputs, enforce rate limits, manage sessions via HttpOnly cookies, and interact with services and the database.

## Project Structure
The API surface is implemented as Next.js Route Handlers under app/api. Core modules include:
- Authentication and session management
- Product catalog and categories
- Chat conversations and messages
- Orders and purchase workflow
- Push notifications subscription management
- Shared utilities for validation, rate limiting, and error handling

```mermaid
graph TB
subgraph "Client"
FE["Frontend App"]
end
subgraph "Next.js API Routes"
A1["/api/auth/*"]
A2["/api/products/*"]
A3["/api/chat/*"]
A4["/api/orders/*"]
A5["/api/notifications/*"]
end
subgraph "Services"
S1["Auth Service"]
S2["Product Service"]
S3["Chat Service"]
S4["Order Service"]
S5["Push Service"]
end
subgraph "Data"
DB[("PostgreSQL")]
end
FE --> A1
FE --> A2
FE --> A3
FE --> A4
FE --> A5
A1 --> S1
A2 --> S2
A3 --> S3
A4 --> S4
A5 --> S5
S1 --> DB
S2 --> DB
S3 --> DB
S4 --> DB
S5 --> DB
```

**Diagram sources**
- [route.ts (auth/login):1-26](file://app\api\auth\login\route.ts#L1-L26)
- [route.ts (products):1-71](file://app\api\products\route.ts#L1-L71)
- [route.ts (chat):1-27](file://app\api\chat\route.ts#L1-L27)
- [route.ts (orders):1-39](file://app\api\orders\route.ts#L1-L39)
- [route.ts (notifications/subscribe):1-23](file://app\api\notifications\subscribe\route.ts#L1-L23)

**Section sources**
- [API.md:1-87](file://docs/API.md#L1-L87)

## Core Components
- Authentication endpoints handle registration, login, logout, profile retrieval, password reset flows, OTP verification, and account deletion.
- Product endpoints provide listing with filtering/sorting/pagination, creation with image upload, single product retrieval, update, and deletion.
- Chat endpoints support conversation listing, one-to-one conversation creation, message sending, unread counts, read marking, and real-time streaming via Server-Sent Events.
- Order endpoints enable purchase workflows, listing user orders, and cancellation.
- Notification endpoints manage VAPID public key retrieval and push subscription lifecycle.

**Section sources**
- [API.md:15-87](file://docs/API.md#L15-L87)

## Architecture Overview
UniMarket’s API follows a layered approach:
- Route handlers validate requests, enforce rate limits, and manage sessions.
- Services encapsulate business logic and orchestrate data access.
- Prisma models define the relational schema for users, products, categories, orders, conversations, messages, and push subscriptions.

```mermaid
classDiagram
class User {
+int id
+string email
+string name
+string password
+string? bio
+string? university
+DateTime? birthDate
+string? profilePicture
+DateTime? termsAcceptedAt
+DateTime? cookiePolicyAcceptedAt
}
class Product {
+int id
+string title
+string description
+float price
+string imageUrl
+int categoryId
+int sellerId
+bool isSold
+DateTime createdAt
}
class Category {
+int id
+string name
}
class Order {
+int id
+int buyerId
+float total
+DateTime createdAt
}
class OrderItem {
+int id
+int orderId
+int productId
+int quantity
+float price
}
class Conversation {
+int id
+DateTime createdAt
+DateTime updatedAt
}
class Message {
+int id
+string content
+DateTime createdAt
+int senderId
+int conversationId
+bool read
}
class PasswordResetToken {
+int id
+string email
+string token
+DateTime expires
+DateTime createdAt
}
class PushSubscription {
+int id
+int userId
+string endpoint
+string p256dh
+string auth
+DateTime createdAt
}
User ||--o{ Product : "sells"
User ||--o{ Order : "buys"
User ||--o{ Conversation : "participates"
User ||--o{ Message : "sends"
User ||--o{ PushSubscription : "subscribes"
Category ||--o{ Product : "contains"
Order ||--o{ OrderItem : "has"
Product ||--o{ OrderItem : "ordered"
Conversation ||--o{ Message : "contains"
```

**Diagram sources**
- [schema.prisma:10-105](file://prisma/schema.prisma#L10-L105)

## Detailed Component Analysis

### Authentication and Account Management
Endpoints:
- POST /api/auth/save-user
- POST /api/auth/login
- POST /api/auth/logout
- GET /api/auth/me
- POST /api/auth/forgot-password
- POST /api/auth/reset-password
- POST /api/auth/send-code
- POST /api/auth/verify-code
- POST /api/auth/delete-account

Authentication:
- Public endpoints: save-user, login, logout, forgot-password, reset-password, send-code, verify-code
- Required session: me, delete-account

Rate Limiting:
- save-user: 5 requests per 15 minutes
- login: 10 requests per 15 minutes
- forgot-password: 5 requests per 15 minutes
- reset-password: 5 requests per 15 minutes
- send-code: 5 requests per 15 minutes
- verify-code: 10 requests per 15 minutes
- delete-account: 5 requests per 15 minutes

Request/Response Schemas:
- save-user: JSON body with name, email, password, university; optional email verification flow using cookies; returns success and user; sets HttpOnly session cookie
- login: JSON body with email, password; returns success and user; sets HttpOnly session cookie
- logout: no body; clears session cookie; returns success
- me: no body; returns authenticated user profile without sensitive fields
- forgot-password: JSON body with email; returns informational message
- reset-password: JSON body with token, password; returns confirmation message
- send-code: JSON body with email; returns success and sets HMAC challenge cookie
- verify-code: JSON body with email, code; validates against HMAC cookie; sets verified cookie
- delete-account: JSON body with password; deletes account atomically; clears session cookie

Error Codes:
- Standard error envelope includes error, message, and code values such as VALIDATION_ERROR, UNAUTHORIZED, FORBIDDEN, NOT_FOUND, CONFLICT, RATE_LIMITED, INTERNAL_ERROR

Example Requests/Responses:
- Login:
  - Request: { "email": "user@example.com", "password": "secret" }
  - Response: { "success": true, "user": { ... } } with Set-Cookie header
- Save User:
  - Request: { "name": "Jane Doe", "email": "jane@example.com", "password": "secret", "university": "University X" }
  - Response: { "success": true, "user": { ... } } with Set-Cookie header

Client Implementation Guidelines:
- Always send JSON bodies for these endpoints
- Handle Set-Cookie headers to maintain session state
- Respect rate limits and retry with backoff on RATE_LIMITED responses

```mermaid
sequenceDiagram
participant Client as "Client"
participant Auth as "/api/auth/login"
participant Session as "Session Cookie"
participant Service as "Auth Service"
Client->>Auth : POST { email, password }
Auth->>Service : authenticateUser(email, password)
Service-->>Auth : { user, token }
Auth->>Session : buildSessionCookie(token)
Auth-->>Client : { success, user } + Set-Cookie
```

**Diagram sources**
- [route.ts (auth/login):1-26](file://app\api\auth\login\route.ts#L1-L26)

**Section sources**
- [API.md:15-28](file://docs/API.md#L15-L28)
- [route.ts (auth/login):1-26](file://app\api\auth\login\route.ts#L1-L26)
- [route.ts (auth/save-user):1-51](file://app\api\auth\save-user\route.ts#L1-L51)
- [route.ts (auth/logout):1-9](file://app\api\auth\logout\route.ts#L1-L9)
- [route.ts (auth/me):1-14](file://app\api\auth\me\route.ts#L1-L14)
- [route.ts (auth/forgot-password):1-26](file://app\api\auth\forgot-password\route.ts#L1-L26)
- [route.ts (auth/reset-password):1-23](file://app\api\auth\reset-password\route.ts#L1-L23)
- [route.ts (auth/send-code):1-30](file://app\api\auth\send-code\route.ts#L1-L30)
- [route.ts (auth/verify-code):1-38](file://app\api\auth\verify-code\route.ts#L1-L38)
- [route.ts (auth/delete-account):1-30](file://app\api\auth\delete-account\route.ts#L1-L30)

### Product Catalog and Categories
Endpoints:
- GET /api/categories
- GET /api/products
- POST /api/products
- GET /api/products/[id]
- PATCH /api/products/[id]
- DELETE /api/products/[id]

Authentication:
- Public: categories, products list/detail
- Required session: create/update/delete

Query Parameters (GET /api/products):
- search: string
- categoryId: number
- sellerId: number
- status: all | available | sold
- sort: newest | price_asc | price_desc
- page: number
- limit: number (max 48)

Request/Response Schemas:
- Create product: multipart/form-data with title, description, price, categoryId, image; uploads image then creates product; returns created product
- List products: paginated results filtered by parameters; returns array of products
- Single product: returns product details without exposing seller email
- Update/Delete: owner-only operations; update can modify fields or set isSold; delete removes product and associated order references

Rate Limiting:
- Create product: 15 requests per 15 minutes

Error Codes:
- Validation errors for invalid parameters or data
- Unauthorized/Forbidden for non-owner updates/deletes
- Not Found for missing products

Example Requests/Responses:
- Create Product:
  - Request: multipart/form-data { title, description, price, categoryId, image }
  - Response: { ...product } with 201 status
- List Products:
  - Request: ?search=phone&categoryId=3&status=available&page=1&limit=12&sort=newest
  - Response: { products: [...], pagination: {...} }

```mermaid
flowchart TD
Start(["POST /api/products"]) --> Validate["Validate form data<br/>title, description, price, categoryId"]
Validate --> Upload["Upload image to storage"]
Upload --> Create["Create product with sellerId from session"]
Create --> Return["Return created product"]
Validate --> |Invalid| Error["Return validation error"]
Upload --> |Failed| Error
Create --> |Failed| Error
```

**Diagram sources**
- [route.ts (products):1-71](file://app\api\products\route.ts#L1-L71)

**Section sources**
- [API.md:40-50](file://docs/API.md#L40-L50)
- [route.ts (products):1-71](file://app\api\products\route.ts#L1-L71)

### Chat and Messaging
Endpoints:
- GET /api/chat
- POST /api/chat
- GET /api/chat/unread
- GET /api/chat/[id]
- GET /api/chat/[id]/stream
- POST /api/chat/[id]
- PATCH /api/chat/[id]/read
- POST /api/chat/support

Authentication:
- Required session for most endpoints
- Participant-only for conversation-specific operations

Features:
- Conversation listing with last message
- One-to-one conversation creation or retrieval
- Real-time message streaming via Server-Sent Events
- Unread count retrieval
- Mark messages as read
- AI support assistant streaming

Request/Response Schemas:
- Create conversation: JSON body with otherUserId; returns conversation object
- Send message: JSON body with content (1–2000 characters); triggers push notifications and SSE event
- Read marking: marks received messages as read in the conversation
- Streaming: SSE stream delivering new messages for the conversation

Rate Limiting:
- Enforced at route level where applicable

Error Codes:
- Unauthorized for non-participants
- Validation errors for invalid payloads

Example Requests/Responses:
- Create Conversation:
  - Request: { "otherUserId": 123 }
  - Response: { "conversation": { ... } }
- Send Message:
  - Request: { "content": "Hello!" }
  - Response: { "message": { ... } }

```mermaid
sequenceDiagram
participant Client as "Client"
participant Chat as "/api/chat/[id]"
participant SSE as "SSE Stream"
participant Service as "Chat Service"
Client->>Chat : POST { content }
Chat->>Service : persistMessage(conversationId, senderId, content)
Service-->>Chat : message
Chat->>SSE : emit new message event
SSE-->>Client : stream event payload
```

**Diagram sources**
- [route.ts (chat):1-27](file://app\api\chat\route.ts#L1-L27)

**Section sources**
- [API.md:53-65](file://docs/API.md#L53-L65)
- [route.ts (chat):1-27](file://app\api\chat\route.ts#L1-L27)

### Orders and Purchase Workflow
Endpoints:
- GET /api/orders
- POST /api/orders
- DELETE /api/orders/[id]

Authentication:
- Required session

Features:
- List purchases and sales for the authenticated user
- Atomic purchase/reservation of an available product; marks product as sold; notifies seller via chat and Web Push
- Cancel existing reservation; releases product; notifies the other party

Rate Limiting:
- Create order: 10 requests per 10 minutes per user

Request/Response Schemas:
- Create order: JSON body with productId; returns created order
- List orders: returns { purchases, sales }
- Delete order: cancels reservation and frees product

Error Codes:
- Validation errors for invalid payloads
- Conflict if product not available
- Unauthorized/Forbidden for unauthorized cancellations

Example Requests/Responses:
- Create Order:
  - Request: { "productId": 456 }
  - Response: { "order": { ... } } with 201 status

```mermaid
flowchart TD
Start(["POST /api/orders"]) --> Auth["Require session"]
Auth --> RateLimit["Enforce rate limit per user"]
RateLimit --> Validate["Validate productId"]
Validate --> Create["Atomic purchase/reservation"]
Create --> Notify["Notify seller (chat + push)"]
Notify --> Return["Return created order"]
Validate --> |Invalid| Error["Return validation error"]
Create --> |Unavailable| Error
```

**Diagram sources**
- [route.ts (orders):1-39](file://app\api\orders\route.ts#L1-L39)

**Section sources**
- [API.md:68-77](file://docs/API.md#L68-L77)
- [route.ts (orders):1-39](file://app\api\orders\route.ts#L1-L39)

### Notifications and Push Subscriptions
Endpoints:
- GET /api/notifications/vapid-public-key
- POST /api/notifications/subscribe
- DELETE /api/notifications/unsubscribe

Authentication:
- Public: vapid-public-key
- Required session: subscribe/unsubscribe

Request/Response Schemas:
- Subscribe: JSON body with subscription object; registers or updates HTTPS push subscription; returns confirmation message
- Unsubscribe: removes user’s push subscription

Rate Limiting:
- Enforced at service level where applicable

Error Codes:
- Validation errors for invalid subscription payloads
- Unauthorized for unauthenticated subscribers

Example Requests/Responses:
- Subscribe:
  - Request: { "subscription": { "endpoint": "...", "p256dh": "...", "auth": "..." } }
  - Response: { "message": "Subscription registered successfully" }

**Section sources**
- [API.md:80-87](file://docs/API.md#L80-L87)
- [route.ts (notifications/subscribe):1-23](file://app\api\notifications\subscribe\route.ts#L1-L23)

## Dependency Analysis
Key dependencies across routes:
- Session management via requireAuth and cookie helpers
- Input validation using Zod schemas
- Rate limiting middleware
- Service layer for business logic
- Database interactions through Prisma models

```mermaid
graph LR
R1["/api/auth/login"] --> S1["Auth Service"]
R2["/api/auth/save-user"] --> S1
R3["/api/products"] --> S2["Product Service"]
R4["/api/chat"] --> S3["Chat Service"]
R5["/api/orders"] --> S4["Order Service"]
R6["/api/notifications/subscribe"] --> S5["Push Service"]
S1 --> DB[("PostgreSQL")]
S2 --> DB
S3 --> DB
S4 --> DB
S5 --> DB
```

**Diagram sources**
- [route.ts (auth/login):1-26](file://app\api\auth\login\route.ts#L1-L26)
- [route.ts (auth/save-user):1-51](file://app\api\auth\save-user\route.ts#L1-L51)
- [route.ts (products):1-71](file://app\api\products\route.ts#L1-L71)
- [route.ts (chat):1-27](file://app\api\chat\route.ts#L1-L27)
- [route.ts (orders):1-39](file://app\api\orders\route.ts#L1-L39)
- [route.ts (notifications/subscribe):1-23](file://app\api\notifications\subscribe\route.ts#L1-L23)

**Section sources**
- [schema.prisma:10-105](file://prisma/schema.prisma#L10-L105)

## Performance Considerations
- Use pagination and limit parameters for product listings to reduce payload size
- Apply server-side filtering and sorting to minimize client processing
- Leverage SSE for real-time chat to avoid polling overhead
- Enforce rate limits to protect endpoints from abuse and ensure stable performance
- Optimize image uploads by validating MIME types and sizes before storage

## Troubleshooting Guide
Common issues and resolutions:
- Validation errors: Ensure request bodies match expected schemas and constraints
- Unauthorized/Forbidden: Verify session cookie presence and permissions for resource ownership
- Rate limited: Implement exponential backoff and respect window limits
- Not found: Confirm resource IDs exist and are accessible
- Internal errors: Check service logs and database connectivity

Error envelope:
- All errors return a standard JSON structure with error, message, and code fields

**Section sources**
- [API.md:1-11](file://docs/API.md#L1-L11)

## Conclusion
UniMarket’s API provides a robust set of endpoints for authentication, product management, chat, orders, and notifications. The design emphasizes secure session handling, input validation, rate limiting, and clear error reporting. Clients should follow the documented request/response formats, handle cookies appropriately, and implement resilient error handling and retry strategies.

## Appendices

### Security Considerations
- Sessions are managed via HttpOnly cookies to prevent XSS exposure
- Email verification and OTP flows use HMAC cookies for secure challenges
- Password resets use time-limited tokens
- Image uploads validate MIME types and magic bytes to prevent malicious files

### Integration Patterns
- Use JSON for structured data exchange
- Maintain session state via cookies returned by authentication endpoints
- For real-time features, connect to SSE streams for live updates
- Respect rate limits and implement backoff strategies