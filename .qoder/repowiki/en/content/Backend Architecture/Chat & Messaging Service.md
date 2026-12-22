# Chat & Messaging Service

<cite>
**Referenced Files in This Document**
- [schema.prisma](file://prisma/schema.prisma)
- [chat.service.ts](file://lib/services/chat.service.ts)
- [chat-events.ts](file://lib/services/chat-events.ts)
- [push.service.ts](file://lib/services/push.service.ts)
- [route.ts (chat)](file://app/api/chat/route.ts)
- [route.ts (chat/[id])](file://app/api/chat/[id]/route.ts)
- [route.ts (chat/[id]/read)](file://app/api/chat/[id]/read/route.ts)
- [route.ts (chat/unread)](file://app/api/chat/unread/route.ts)
- [route.ts (chat/[id]/stream)](file://app/api/chat/[id]/stream/route.ts)
- [page.tsx (chat)](file://app/chat/page.tsx)
- [chat.schema.ts](file://lib/validation/chat.schema.ts)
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
This document explains the Unimarket chat and messaging service, focusing on real-time communication using Server-Sent Events (SSE). It covers conversation management, message persistence, read receipts tracking, access control, unread counting, history retrieval, pagination considerations, event handling patterns, stream management, connection reliability, error recovery, graceful degradation, and performance for high-volume messaging.

## Project Structure
The chat feature is implemented as a set of Next.js API routes backed by Prisma models and a service layer. The client page integrates SSE streaming with a polling fallback to ensure resilience across multi-instance deployments.

```mermaid
graph TB
subgraph "Client"
CP["Chat Page<br/>app/chat/page.tsx"]
end
subgraph "API Routes"
R_CHAT["GET/POST /api/chat"]
R_ID_GET["GET /api/chat/:id"]
R_ID_POST["POST /api/chat/:id"]
R_READ["PATCH /api/chat/:id/read"]
R_UNREAD["GET /api/chat/unread"]
R_STREAM["GET /api/chat/:id/stream"]
end
subgraph "Services"
S_CHAT["chat.service.ts"]
S_EVENTS["chat-events.ts"]
S_PUSH["push.service.ts"]
end
subgraph "Data"
DB[("PostgreSQL")]
end
CP --> R_CHAT
CP --> R_ID_GET
CP --> R_ID_POST
CP --> R_READ
CP --> R_UNREAD
CP --> R_STREAM
R_CHAT --> S_CHAT
R_ID_GET --> S_CHAT
R_ID_POST --> S_CHAT
R_READ --> S_CHAT
R_UNREAD --> S_CHAT
R_STREAM --> S_CHAT
R_STREAM --> S_EVENTS
S_CHAT --> S_EVENTS
S_CHAT --> S_PUSH
S_CHAT --> DB
```

**Diagram sources**
- [route.ts (chat)](file://app/api/chat/route.ts)
- [route.ts (chat/[id])](file://app/api/chat/[id]/route.ts)
- [route.ts (chat/[id]/read)](file://app/api/chat/[id]/read/route.ts)
- [route.ts (chat/unread)](file://app/api/chat/unread/route.ts)
- [route.ts (chat/[id]/stream)](file://app/api/chat/[id]/stream/route.ts)
- [chat.service.ts](file://lib/services/chat.service.ts)
- [chat-events.ts](file://lib/services/chat-events.ts)
- [push.service.ts](file://lib/services/push.service.ts)
- [page.tsx (chat)](file://app/chat/page.tsx)

**Section sources**
- [route.ts (chat)](file://app/api/chat/route.ts)
- [route.ts (chat/[id])](file://app/api/chat/[id]/route.ts)
- [route.ts (chat/[id]/read)](file://app/api/chat/[id]/read/route.ts)
- [route.ts (chat/unread)](file://app/api/chat/unread/route.ts)
- [route.ts (chat/[id]/stream)](file://app/api/chat/[id]/stream/route.ts)
- [chat.service.ts](file://lib/services/chat.service.ts)
- [chat-events.ts](file://lib/services/chat-events.ts)
- [push.service.ts](file://lib/services/push.service.ts)
- [page.tsx (chat)](file://app/chat/page.tsx)

## Core Components
- Data model: Conversation and Message entities with relationships to User, including read flags and timestamps.
- Service layer: Functions to list conversations, create or reuse a conversation, send messages, mark as read, count unread, and verify access.
- Event bus: In-process pub/sub for broadcasting new messages to active streams.
- Push notifications: Fire-and-forget delivery to subscribed clients.
- API routes: REST endpoints for CRUD operations and SSE streaming endpoint.
- Client integration: React page that fetches data, subscribes to SSE, handles events, and falls back to periodic polling.

**Section sources**
- [schema.prisma](file://prisma/schema.prisma)
- [chat.service.ts](file://lib/services/chat.service.ts)
- [chat-events.ts](file://lib/services/chat-events.ts)
- [push.service.ts](file://lib/services/push.service.ts)
- [route.ts (chat)](file://app/api/chat/route.ts)
- [route.ts (chat/[id])](file://app/api/chat/[id]/route.ts)
- [route.ts (chat/[id]/read)](file://app/api/chat/[id]/read/route.ts)
- [route.ts (chat/unread)](file://app/api/chat/unread/route.ts)
- [route.ts (chat/[id]/stream)](file://app/api/chat/[id]/stream/route.ts)
- [page.tsx (chat)](file://app/chat/page.tsx)

## Architecture Overview
The chat system uses a layered architecture:
- Client UI initiates requests and opens an SSE stream per selected conversation.
- API routes authenticate users, validate inputs, enforce access control, and delegate to the service layer.
- Service layer performs database operations, emits in-process events, and triggers push notifications.
- SSE route returns a long-lived stream that broadcasts new messages to connected clients.

```mermaid
sequenceDiagram
participant UI as "Chat Page"
participant API as "API Routes"
participant SVC as "chat.service.ts"
participant EVT as "chat-events.ts"
participant PUSH as "push.service.ts"
participant DB as "PostgreSQL"
UI->>API : POST /api/chat/ : id {content}
API->>SVC : sendMessageToConversation(conversationId, senderId, content)
SVC->>DB : Create Message + Update Conversation updatedAt
SVC->>EVT : emitConversationMessage(conversationId, message)
SVC->>PUSH : notifyUsersOfNewMessage(recipients, ...)
SVC-->>API : Message
API-->>UI : Created Message
Note over UI : SSE stream receives "message" events
EVT-->>API : Broadcast via ReadableStream
API-->>UI : event : message\n<data>
```

**Diagram sources**
- [route.ts (chat/[id])](file://app/api/chat/[id]/route.ts)
- [chat.service.ts](file://lib/services/chat.service.ts)
- [chat-events.ts](file://lib/services/chat-events.ts)
- [push.service.ts](file://lib/services/push.service.ts)
- [route.ts (chat/[id]/stream)](file://app/api/chat/[id]/stream/route.ts)

## Detailed Component Analysis

### Data Model and Relationships
- Conversation links multiple Users and contains many Messages.
- Message includes sender reference, conversation reference, read flag, and timestamps.
- PushSubscription stores device endpoints for notifications.

```mermaid
erDiagram
USER ||--o{ CONVERSATION : participates_in
USER ||--o{ MESSAGE : sends
CONVERSATION ||--o{ MESSAGE : contains
USER ||--o{ PUSH_SUBSCRIPTION : has
```

**Diagram sources**
- [schema.prisma](file://prisma/schema.prisma)

**Section sources**
- [schema.prisma](file://prisma/schema.prisma)

### Conversation Management
- List user conversations with last message preview.
- Create or reuse a one-to-one conversation between two users.
- Enforce that a user cannot start a chat with themselves and that the recipient exists.

```mermaid
flowchart TD
Start(["Create or Get Conversation"]) --> Validate["Validate userId != otherUserId"]
Validate --> LookupOther["Lookup otherUser"]
LookupOther --> Exists{"otherUser exists?"}
Exists --> |No| NotFound["Throw NotFoundError"]
Exists --> |Yes| FindConv["Find existing conversation with both users"]
FindConv --> Found{"Found?"}
Found --> |Yes| ReturnExisting["Return existing conversation"]
Found --> |No| CreateConv["Create conversation with both users"]
CreateConv --> IncludePreview["Include last message"]
IncludePreview --> ReturnNew["Return new conversation"]
```

**Diagram sources**
- [chat.service.ts](file://lib/services/chat.service.ts)

**Section sources**
- [chat.service.ts](file://lib/services/chat.service.ts)
- [route.ts (chat)](file://app/api/chat/route.ts)

### Message Persistence and Sending
- Send message within a transaction that also updates conversation updatedAt.
- Emit in-process event for real-time delivery.
- Trigger push notification asynchronously without failing the send operation.

```mermaid
sequenceDiagram
participant Route as "POST /api/chat/ : id"
participant Service as "sendMessageToConversation"
participant DB as "Prisma"
participant Events as "emitConversationMessage"
participant Push as "notifyUsersOfNewMessage"
Route->>Service : (conversationId, senderId, content)
Service->>DB : Begin Transaction
Service->>DB : Insert Message
Service->>DB : Update Conversation updatedAt
Service->>Events : Emit message to listeners
Service->>Push : Notify recipients (fire-and-forget)
Service-->>Route : Persisted Message
Route-->>Client : 201 Created
```

**Diagram sources**
- [route.ts (chat/[id])](file://app/api/chat/[id]/route.ts)
- [chat.service.ts](file://lib/services/chat.service.ts)
- [chat-events.ts](file://lib/services/chat-events.ts)
- [push.service.ts](file://lib/services/push.service.ts)

**Section sources**
- [route.ts (chat/[id])](file://app/api/chat/[id]/route.ts)
- [chat.service.ts](file://lib/services/chat.service.ts)
- [chat-events.ts](file://lib/services/chat-events.ts)
- [push.service.ts](file://lib/services/push.service.ts)

### Read Receipts Tracking
- Mark all unread messages from others in a conversation as read when the current user views it.
- Count unread messages across all conversations the user participates in.

```mermaid
flowchart TD
A["PATCH /api/chat/:id/read"] --> B["Verify participant"]
B --> C["Update messages where sender != me AND read=false"]
C --> D["Return success"]
E["GET /api/chat/unread"] --> F["Count unread messages for user"]
F --> G["Return unreadCount"]
```

**Diagram sources**
- [route.ts (chat/[id]/read)](file://app/api/chat/[id]/read/route.ts)
- [route.ts (chat/unread)](file://app/api/chat/unread/route.ts)
- [chat.service.ts](file://lib/services/chat.service.ts)

**Section sources**
- [route.ts (chat/[id]/read)](file://app/api/chat/[id]/read/route.ts)
- [route.ts (chat/unread)](file://app/api/chat/unread/route.ts)
- [chat.service.ts](file://lib/services/chat.service.ts)

### Access Control
- All sensitive operations assert that the requesting user is a participant of the conversation.
- Non-participants receive a forbidden error; missing conversations return not found.

```mermaid
flowchart TD
Start(["Access Check"]) --> Load["Load conversation with users"]
Load --> Found{"Conversation exists?"}
Found --> |No| NotFound["NotFoundError"]
Found --> |Yes| IsMember{"Is user in users?"}
IsMember --> |No| Forbidden["ForbiddenError"]
IsMember --> |Yes| Allow["Allow operation"]
```

**Diagram sources**
- [chat.service.ts](file://lib/services/chat.service.ts)

**Section sources**
- [chat.service.ts](file://lib/services/chat.service.ts)

### SSE Streaming Implementation and Connection Management
- Authentication and authorization are enforced before opening the stream.
- The server sends an initial "connected" event, then broadcasts incoming messages as "message" events.
- Heartbeats prevent idle timeouts; abort/cancel handlers clean up resources.

```mermaid
sequenceDiagram
participant Client as "EventSource"
participant Stream as "GET /api/chat/ : id/stream"
participant Auth as "requireAuth"
participant Verify as "verifyConversationAccess"
participant Bus as "subscribeToConversation"
Client->>Stream : Open SSE
Stream->>Auth : Authenticate session
Stream->>Verify : Check conversation membership
Stream->>Bus : Subscribe to conversation events
Stream-->>Client : event : connected
Bus-->>Stream : New message event
Stream-->>Client : event : message\n<data>
Client-->>Stream : Close/Abort
Stream->>Bus : Unsubscribe
```

**Diagram sources**
- [route.ts (chat/[id]/stream)](file://app/api/chat/[id]/stream/route.ts)
- [chat-events.ts](file://lib/services/chat-events.ts)
- [chat.service.ts](file://lib/services/chat.service.ts)

**Section sources**
- [route.ts (chat/[id]/stream)](file://app/api/chat/[id]/stream/route.ts)
- [chat-events.ts](file://lib/services/chat-events.ts)

### Client Event Handling Patterns and Stream Management
- On selecting a conversation, the client fetches history, marks as read, and opens an SSE stream.
- Incoming messages are deduplicated and appended to local state; unread marking and conversation refresh occur on receipt.
- A periodic poll acts as a fallback for multi-instance environments.

```mermaid
flowchart TD
Select["Select conversation"] --> Fetch["Fetch messages"]
Fetch --> MarkRead["Mark conversation as read"]
MarkRead --> OpenSSE["Open EventSource /api/chat/:id/stream"]
OpenSSE --> OnMsg["On 'message' event"]
OnMsg --> Dedup["Deduplicate by id"]
Dedup --> Append["Append to messages"]
Append --> Refresh["Refresh conversations"]
OpenSSE --> Poll["Poll every 15s"]
Poll --> Fetch
```

**Diagram sources**
- [page.tsx (chat)](file://app/chat/page.tsx)

**Section sources**
- [page.tsx (chat)](file://app/chat/page.tsx)

### Input Validation and Rate Limiting
- Request bodies are validated against Zod schemas for creating conversations and sending messages.
- Sending messages is rate-limited to protect the service under load.

**Section sources**
- [chat.schema.ts](file://lib/validation/chat.schema.ts)
- [route.ts (chat/[id])](file://app/api/chat/[id]/route.ts)

## Dependency Analysis
- API routes depend on authentication helpers, request/response utilities, validation schemas, and the chat service.
- The chat service depends on Prisma, error classes, the in-process event bus, and push notification service.
- The SSE route depends on authentication, access verification, and the event bus.

```mermaid
graph LR
R1["/api/chat"] --> S["chat.service.ts"]
R2["/api/chat/:id"] --> S
R3["/api/chat/:id/read"] --> S
R4["/api/chat/unread"] --> S
R5["/api/chat/:id/stream"] --> S
R5 --> E["chat-events.ts"]
S --> E
S --> P["push.service.ts"]
S --> DB[("PostgreSQL")]
```

**Diagram sources**
- [route.ts (chat)](file://app/api/chat/route.ts)
- [route.ts (chat/[id])](file://app/api/chat/[id]/route.ts)
- [route.ts (chat/[id]/read)](file://app/api/chat/[id]/read/route.ts)
- [route.ts (chat/unread)](file://app/api/chat/unread/route.ts)
- [route.ts (chat/[id]/stream)](file://app/api/chat/[id]/stream/route.ts)
- [chat.service.ts](file://lib/services/chat.service.ts)
- [chat-events.ts](file://lib/services/chat-events.ts)
- [push.service.ts](file://lib/services/push.service.ts)

**Section sources**
- [route.ts (chat)](file://app/api/chat/route.ts)
- [route.ts (chat/[id])](file://app/api/chat/[id]/route.ts)
- [route.ts (chat/[id]/read)](file://app/api/chat/[id]/read/route.ts)
- [route.ts (chat/unread)](file://app/api/chat/unread/route.ts)
- [route.ts (chat/[id]/stream)](file://app/api/chat/[id]/stream/route.ts)
- [chat.service.ts](file://lib/services/chat.service.ts)
- [chat-events.ts](file://lib/services/chat-events.ts)
- [push.service.ts](file://lib/services/push.service.ts)

## Performance Considerations
- Pagination: Message retrieval currently loads all messages for a conversation. For large histories, implement cursor-based pagination (e.g., after/before id) to reduce payload size and improve latency.
- Indexing: Ensure indexes exist on Message.conversationId, Message.read, and Message.senderId to optimize unread counts and filtering.
- Concurrency: Use transactions for message creation and conversation update to avoid race conditions.
- Backpressure: The SSE stream enqueues events directly; consider buffering or dropping stale events if producers outpace consumers.
- Heartbeats: Keep heartbeat interval reasonable to balance keep-alive needs and overhead.
- Notifications: Push dispatch is fire-and-forget; monitor failures and retry/backoff strategies at the notification layer.
- Polling fallback: The 15-second polling provides resilience but adds load; tune frequency based on traffic patterns.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
- Authentication failures: Ensure sessions are valid; routes require authenticated users.
- Authorization errors: Verify the user is a participant of the conversation; non-participants get forbidden errors.
- SSE connectivity issues:
  - Check browser console for EventSource errors.
  - Confirm server headers include text/event-stream and no-cache directives.
  - Heartbeats should be received; absence may indicate proxy or network timeout.
- Duplicate messages: Client deduplicates by message id; ensure ids are stable and unique.
- Stale data: If SSE drops, the 15-second polling fallback will resync; verify intervals and error handling.
- Push notifications: Invalid subscriptions are cleaned up automatically; ensure VAPID configuration is present.

**Section sources**
- [route.ts (chat/[id]/stream)](file://app/api/chat/[id]/stream/route.ts)
- [page.tsx (chat)](file://app/chat/page.tsx)
- [push.service.ts](file://lib/services/push.service.ts)

## Conclusion
The Unimarket chat service provides robust conversation management, secure access control, reliable message persistence, and real-time delivery via SSE with a resilient fallback strategy. The layered design separates concerns between API routing, business logic, event distribution, and data access, enabling scalability and maintainability. With careful attention to pagination, indexing, and stream backpressure, the service can support high-volume messaging scenarios effectively.