# Project Overview

<cite>
**Referenced Files in This Document**
- [README.md](file://README.md)
- [package.json](file://package.json)
- [app/layout.tsx](file://app/layout.tsx)
- [app/page.tsx](file://app/page.tsx)
- [app/market/page.tsx](file://app/market/page.tsx)
- [app/chat/page.tsx](file://app/chat/page.tsx)
- [app/ai-support/page.tsx](file://app/ai-support/page.tsx)
- [prisma/schema.prisma](file://prisma/schema.prisma)
- [lib/pushNotifications.ts](file://lib/pushNotifications.ts)
- [docs/ARCHITECTURE.md](file://docs/ARCHITECTURE.md)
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
UniMarket is a university marketplace platform that enables students to buy, sell, and exchange products within their campus community. It provides real-time conversations, push notifications, and AI-powered support to make transactions safe, fast, and convenient. The application is built with Next.js 16, React 19, TypeScript, Tailwind CSS v4, PostgreSQL, and Prisma, following a layered architecture that separates HTTP controllers, domain services, validation schemas, and infrastructure utilities.

Key capabilities include:
- A searchable, filterable, and paginated marketplace catalog for products.
- Real-time one-to-one conversations between buyers and sellers using Server-Sent Events.
- Push notifications via the Web Push API for unread messages and updates.
- An integrated AI assistant for instant help on publishing, buying safely, and account management.
- Secure authentication with HttpOnly cookies, JWT verification, Zod input validation, and defensive security headers.

This overview explains what UniMarket is for beginners and how it is architected for experienced developers.

## Project Structure
The project follows a clear layering strategy:
- `app/` contains Next.js App Router pages and thin route handlers under `app/api/`.
- `components/` holds reusable UI components and global providers such as authentication and favorites state.
- `lib/` encapsulates business logic, configuration, validation, HTTP helpers, and external integrations.
- `prisma/` defines the database schema, migrations, and seed data.
- `docs/` includes detailed technical documentation about architecture, security, and the API contract.

```mermaid
graph TB
subgraph "Browser / PWA"
Browser["Next.js Client Pages"]
end
subgraph "App Router"
RootLayout["Root Layout<br/>Providers + Navbar"]
MarketPage["Market Page"]
ChatPage["Chat Page"]
AISupportPage["AI Support Page"]
ApiRoutes["API Route Handlers"]
end
subgraph "Domain Services"
ProductService["Product Service"]
ChatService["Chat Service"]
PushService["Push Service"]
EmailService["Email Service"]
MediaService["Media Service"]
end
subgraph "Infrastructure"
PrismaClient["Prisma Client"]
Database["PostgreSQL"]
Cloudinary["Cloudinary"]
Resend["Resend"]
WebPush["Web Push"]
end
Browser --> RootLayout
RootLayout --> MarketPage
RootLayout --> ChatPage
RootLayout --> AISupportPage
MarketPage --> ApiRoutes
ChatPage --> ApiRoutes
AISupportPage --> ApiRoutes
ApiRoutes --> ProductService
ApiRoutes --> ChatService
ApiRoutes --> PushService
ApiRoutes --> EmailService
ApiRoutes --> MediaService
ProductService --> PrismaClient
ChatService --> PrismaClient
PushService --> WebPush
EmailService --> Resend
MediaService --> Cloudinary
PrismaClient --> Database
```

**Diagram sources**
- [app/layout.tsx:1-43](file://app/layout.tsx#L1-L43)
- [app/market/page.tsx:1-302](file://app/market/page.tsx#L1-L302)
- [app/chat/page.tsx:1-415](file://app/chat/page.tsx#L1-L415)
- [app/ai-support/page.tsx:1-154](file://app/ai-support/page.tsx#L1-L154)
- [docs/ARCHITECTURE.md:23-51](file://docs/ARCHITECTURE.md#L23-L51)

**Section sources**
- [README.md:18-48](file://README.md#L18-L48)
- [docs/ARCHITECTURE.md:1-20](file://docs/ARCHITECTURE.md#L1-L20)

## Core Components
UniMarket’s core features are implemented across dedicated pages and APIs:
- Marketplace: Browse, search, filter, sort, favorite, and create product listings.
- Conversations: One-to-one chat with real-time streaming and unread counters.
- Push Notifications: Subscribe/unsubscribe endpoints and VAPID public key retrieval.
- AI Support: Streaming chat powered by the AI SDK and Google Gemini, with local fallback behavior.

These components integrate with secure authentication, Zod validation, and centralized error handling.

**Section sources**
- [app/market/page.tsx:1-302](file://app/market/page.tsx#L1-L302)
- [app/chat/page.tsx:1-415](file://app/chat/page.tsx#L1-L415)
- [app/ai-support/page.tsx:1-154](file://app/ai-support/page.tsx#L1-L154)
- [lib/pushNotifications.ts:1-7](file://lib/pushNotifications.ts#L1-L7)

## Architecture Overview
UniMarket uses a layered architecture with strict separation of responsibilities:
- Thin HTTP controllers in `app/api/**/route.ts` handle transport concerns like rate limiting, session extraction, input validation, service invocation, and JSON serialization.
- Domain services in `lib/services/*.ts` encapsulate business rules, Prisma transactions, authorization checks, and coordination with external services.
- Validation schemas in `lib/validation/*.schema.ts` centralize Zod rules per domain.
- Cross-cutting infrastructure in `lib/http/`, `lib/auth/`, and `lib/config/` provides reusable primitives for errors, secure cookies, rate limiting, and fail-closed configuration.

Authentication and session flow:
- Registration and login emit an HS256-signed JWT stored in an HttpOnly cookie.
- The Edge proxy validates JWT signatures and expiration before rendering protected routes.
- Private endpoints re-validate sessions server-side for defense in depth.

```mermaid
sequenceDiagram
participant User as "User"
participant Browser as "Browser / PWA"
participant Proxy as "Edge Proxy"
participant Controller as "API Route Handler"
participant Service as "Domain Service"
participant DB as "PostgreSQL"
participant External as "Cloudinary / Resend / Web Push"
User->>Browser : Open protected page
Browser->>Proxy : Request with HttpOnly cookie
Proxy->>Proxy : Validate JWT signature & expiry
Proxy-->>Browser : Allow or deny access
Browser->>Controller : POST /api/chat/{id}
Controller->>Controller : Rate limit + requireAuth()
Controller->>Service : Create message (Zod validated)
Service->>DB : Persist message
Service-->>Controller : Message object
Controller-->>Browser : JSON response
Browser->>Browser : SSE stream receives new message
Browser->>Service : Mark conversation read + refresh unread count
```

**Diagram sources**
- [docs/ARCHITECTURE.md:72-81](file://docs/ARCHITECTURE.md#L72-L81)
- [app/chat/page.tsx:132-159](file://app/chat/page.tsx#L132-L159)

## Detailed Component Analysis

### Marketplace Catalog
The marketplace page provides:
- Debounced search input to reduce network requests.
- Category, availability status, sorting, and pagination controls.
- Favorites filtering through a client-side provider.
- Product cards rendered from API responses.

Data flow:
- Fetch categories once on mount.
- Debounced search triggers product queries with filters and pagination.
- AbortController cancels stale requests when inputs change quickly.

```mermaid
flowchart TD
Start(["Mount Market Page"]) --> LoadCategories["Fetch Categories"]
LoadCategories --> SearchInput["User types search"]
SearchInput --> Debounce{"Debounce 350ms"}
Debounce --> |Yes| BuildParams["Build query params<br/>search, categoryId, status, sort, page"]
BuildParams --> FetchProducts["GET /api/products?params"]
FetchProducts --> UpdateUI["Update products, totalPages, totalItems"]
UpdateUI --> RenderCards["Render ProductCard grid"]
RenderCards --> End(["Idle until next interaction"])
```

**Diagram sources**
- [app/market/page.tsx:34-93](file://app/market/page.tsx#L34-L93)
- [app/market/page.tsx:109-299](file://app/market/page.tsx#L109-L299)

**Section sources**
- [app/market/page.tsx:1-302](file://app/market/page.tsx#L1-L302)

### Real-Time Conversations
The chat page supports:
- Listing active conversations with last message preview.
- Selecting a conversation and loading its messages.
- Sending text messages and receiving them via Server-Sent Events.
- Marking messages as read and refreshing unread counts.
- Optional product context card to send inquiries directly.

Real-time behavior:
- EventSource subscribes to `/api/chat/{id}/stream`.
- Fallback polling every 15 seconds ensures consistency across multi-instance deployments.
- Unread counters are refreshed after marking messages as read.

```mermaid
sequenceDiagram
participant ChatPage as "Chat Page"
participant API as "API Routes"
participant SSE as "SSE Stream"
participant DB as "PostgreSQL"
ChatPage->>API : GET /api/chat
API-->>ChatPage : Conversation list
ChatPage->>API : GET /api/chat/{id}
API-->>ChatPage : Messages
ChatPage->>SSE : Connect to /api/chat/{id}/stream
SSE-->>ChatPage : New message event
ChatPage->>API : PATCH /api/chat/{id}/read
API-->>ChatPage : Success
ChatPage->>API : Refresh unread count
API-->>ChatPage : Updated counter
```

**Diagram sources**
- [app/chat/page.tsx:45-126](file://app/chat/page.tsx#L45-L126)
- [app/chat/page.tsx:132-159](file://app/chat/page.tsx#L132-L159)

**Section sources**
- [app/chat/page.tsx:1-415](file://app/chat/page.tsx#L1-L415)

### AI-Powered Support
The AI support page integrates:
- Streaming chat via `@ai-sdk/react` and a default transport pointing to `/api/chat/support`.
- Suggested prompts for common questions about publishing, buying safely, and contacting sellers.
- Error handling and retry behavior for failed requests.

```mermaid
sequenceDiagram
participant User as "User"
participant AISupport as "AI Support Page"
participant Transport as "DefaultChatTransport"
participant API as "/api/chat/support"
participant LLM as "Google Gemini"
User->>AISupport : Type prompt
AISupport->>Transport : sendMessage({ text })
Transport->>API : POST chat request
API->>LLM : Generate response
LLM-->>API : Streamed tokens
API-->>Transport : Streamed chunks
Transport-->>AISupport : UIMessages update
AISupport-->>User : Streaming answer
```

**Diagram sources**
- [app/ai-support/page.tsx:21-49](file://app/ai-support/page.tsx#L21-L49)
- [app/ai-support/page.tsx:56-154](file://app/ai-support/page.tsx#L56-L154)

**Section sources**
- [app/ai-support/page.tsx:1-154](file://app/ai-support/page.tsx#L1-L154)

### Data Model and Persistence
The Prisma schema models the marketplace domain:
- Users, Products, Categories, Orders, OrderItems, Conversations, Messages, PasswordResetToken, and PushSubscription.
- Relationships define ownership and interactions between users, products, orders, and conversations.
- Push subscriptions enable targeted notifications.

```mermaid
erDiagram
USER {
int id PK
string email UK
string name
string password
string bio
string university
datetime birthDate
string profilePicture
datetime termsAcceptedAt
datetime cookiePolicyAcceptedAt
}
PRODUCT {
int id PK
string title
string description
float price
string imageUrl
int categoryId FK
int sellerId FK
boolean isSold
datetime createdAt
}
CATEGORY {
int id PK
string name UK
}
ORDER {
int id PK
int buyerId FK
float total
datetime createdAt
}
ORDER_ITEM {
int id PK
int orderId FK
int productId FK
int quantity
float price
}
CONVERSATION {
int id PK
datetime createdAt
datetime updatedAt
}
MESSAGE {
int id PK
string content
datetime createdAt
int senderId FK
int conversationId FK
boolean read
}
PASSWORD_RESET_TOKEN {
int id PK
string email
string token UK
datetime expires
datetime createdAt
}
PUSH_SUBSCRIPTION {
int id PK
int userId FK
string endpoint UK
string p256dh
string auth
datetime createdAt
}
USER ||--o{ PRODUCT : publishes
USER ||--o{ ORDER : buys
USER ||--o{ CONVERSATION : participates_in
USER ||--o{ MESSAGE : sends
CATEGORY ||--o{ PRODUCT : classifies
ORDER ||--o{ ORDER_ITEM : contains
PRODUCT ||--o{ ORDER_ITEM : referenced_by
CONVERSATION ||--o{ MESSAGE : contains
USER ||--o{ PUSH_SUBSCRIPTION : owns
```

**Diagram sources**
- [prisma/schema.prisma:10-108](file://prisma/schema.prisma#L10-L108)

**Section sources**
- [prisma/schema.prisma:1-108](file://prisma/schema.prisma#L1-L108)

### Technology Stack Overview
- Framework: Next.js 16 (App Router), React 19, TypeScript 5.
- Styling: Tailwind CSS v4 with Geist Fonts and Sonner Toasts.
- Database: PostgreSQL with Prisma ORM 6.
- Validation: Zod v4 for input schemas.
- Security: bcryptjs hashing, JWT HS256, CSP/HSTS headers, rate limiting, and defensive error handling.
- Integrations: Cloudinary for images, Resend for emails, Web Push for notifications, and AI SDK with Google Gemini for AI support.

**Section sources**
- [README.md:52-60](file://README.md#L52-L60)
- [package.json:13-31](file://package.json#L13-L31)

## Dependency Analysis
UniMarket’s dependencies align with its layered design:
- Pages depend on providers and UI components.
- API routes depend on HTTP helpers, auth utilities, and domain services.
- Services depend on Prisma, external APIs, and shared utilities.
- Configuration and validation modules are reused across layers.

```mermaid
graph LR
Pages["Pages (app/*)"] --> Providers["Providers (components/providers)"]
Pages --> UI["UI Components (components/ui)"]
Pages --> API["API Routes (app/api)"]
API --> HTTP["HTTP Helpers (lib/http)"]
API --> Auth["Auth Utilities (lib/auth)"]
API --> Services["Domain Services (lib/services)"]
Services --> Prisma["Prisma Client"]
Services --> Cloudinary["Cloudinary"]
Services --> Resend["Resend"]
Services --> WebPush["Web Push"]
Services --> Config["Config (lib/config)"]
Services --> Validation["Validation (lib/validation)"]
```

**Diagram sources**
- [docs/ARCHITECTURE.md:23-51](file://docs/ARCHITECTURE.md#L23-L51)

**Section sources**
- [docs/ARCHITECTURE.md:55-68](file://docs/ARCHITECTURE.md#L55-L68)

## Performance Considerations
- Debounced search reduces unnecessary API calls while typing.
- AbortController cancels stale product fetches when filters change rapidly.
- SSE provides low-latency message delivery; fallback polling ensures reliability.
- Pagination limits payload size and improves initial load performance.
- Centralized providers avoid duplicate network requests for user state and unread counts.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- Authentication failures: Ensure HttpOnly cookies are present and JWT is valid. Verify Edge proxy validation and server-side session checks.
- Chat not updating: Confirm SSE connection to `/api/chat/{id}/stream` and fallback polling interval. Check mark-as-read endpoint and unread count refresh.
- Push notifications not received: Verify subscription storage, VAPID public key retrieval, and endpoint permissions.
- AI support errors: Retry failed prompts and check transport configuration pointing to `/api/chat/support`.

**Section sources**
- [app/chat/page.tsx:101-126](file://app/chat/page.tsx#L101-L126)
- [app/ai-support/page.tsx:39-49](file://app/ai-support/page.tsx#L39-L49)
- [lib/pushNotifications.ts:1-7](file://lib/pushNotifications.ts#L1-L7)

## Conclusion
UniMarket delivers a secure, modern university marketplace with real-time conversations, push notifications, and AI-powered support. Its layered architecture promotes maintainability, scalability, and safety. Students can confidently browse, publish, and communicate within their campus ecosystem, while developers benefit from clear boundaries between UI, API, services, and infrastructure.

[No sources needed since this section summarizes without analyzing specific files]