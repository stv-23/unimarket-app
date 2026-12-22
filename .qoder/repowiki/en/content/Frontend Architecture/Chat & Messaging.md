# Chat & Messaging

<cite>
**Referenced Files in This Document**
- [app/chat/page.tsx](file://app/chat/page.tsx)
- [app/api/chat/route.ts](file://app/api/chat/route.ts)
- [app/api/chat/[id]/route.ts](file://app/api/chat/[id]/route.ts)
- [app/api/chat/[id]/stream/route.ts](file://app/api/chat/[id]/stream/route.ts)
- [app/api/chat/[id]/read/route.ts](file://app/api/chat/[id]/read/route.ts)
- [app/api/chat/unread/route.ts](file://app/api/chat/unread/route.ts)
- [lib/services/chat.service.ts](file://lib/services/chat.service.ts)
- [lib/services/chat-events.ts](file://lib/services/chat-events.ts)
- [lib/validation/chat.schema.ts](file://lib/validation/chat.schema.ts)
- [lib/utils/format.ts](file://lib/utils/format.ts)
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
10. [Appendices](#appendices)

## Introduction
This document explains the Unimarket chat and messaging system built with Server-Sent Events (SSE). It covers the real-time chat interface, conversation management, message streaming, unread count handling, SSE connection setup, event handling, automatic reconnection logic, performance optimizations for large histories, memory management, efficient DOM updates, backend integration, error handling strategies, and guidance to extend functionality with file sharing or emoji support.

## Project Structure
The chat feature spans a Next.js client page, REST endpoints for CRUD operations, an SSE endpoint for real-time delivery, a service layer for data access and event emission, validation schemas, formatting utilities, and Prisma models.

```mermaid
graph TB
subgraph "Client"
ChatPage["Chat Page<br/>app/chat/page.tsx"]
end
subgraph "API Routes"
ListConversations["GET /api/chat"]
CreateConversation["POST /api/chat"]
GetMessages["GET /api/chat/:id"]
SendMessage["POST /api/chat/:id"]
MarkRead["PATCH /api/chat/:id/read"]
UnreadCount["GET /api/chat/unread"]
StreamSSE["GET /api/chat/:id/stream"]
end
subgraph "Services"
ChatService["chat.service.ts"]
ChatEvents["chat-events.ts"]
end
subgraph "Data"
DB[("PostgreSQL")]
end
ChatPage --> ListConversations
ChatPage --> GetMessages
ChatPage --> SendMessage
ChatPage --> MarkRead
ChatPage --> UnreadCount
ChatPage --> StreamSSE
ListConversations --> ChatService
CreateConversation --> ChatService
GetMessages --> ChatService
SendMessage --> ChatService
MarkRead --> ChatService
UnreadCount --> ChatService
StreamSSE --> ChatEvents
ChatService --> ChatEvents
ChatService --> DB
```

**Diagram sources**
- [app/chat/page.tsx:1-415](file://app/chat/page.tsx#L1-L415)
- [app/api/chat/route.ts:1-27](file://app/api/chat/route.ts#L1-L27)
- [app/api/chat/[id]/route.ts:1-46](file://app/api/chat/[id]/route.ts#L1-L46)
- [app/api/chat/[id]/stream/route.ts:1-73](file://app/api/chat/[id]/stream/route.ts#L1-L73)
- [app/api/chat/[id]/read/route.ts:1-21](file://app/api/chat/[id]/read/route.ts#L1-L21)
- [app/api/chat/unread/route.ts:1-14](file://app/api/chat/unread/route.ts#L1-L14)
- [lib/services/chat.service.ts:1-176](file://lib/services/chat.service.ts#L1-L176)
- [lib/services/chat-events.ts:1-62](file://lib/services/chat-events.ts#L1-L62)

**Section sources**
- [app/chat/page.tsx:1-415](file://app/chat/page.tsx#L1-L415)
- [app/api/chat/route.ts:1-27](file://app/api/chat/route.ts#L1-L27)
- [app/api/chat/[id]/route.ts:1-46](file://app/api/chat/[id]/route.ts#L1-L46)
- [app/api/chat/[id]/stream/route.ts:1-73](file://app/api/chat/[id]/stream/route.ts#L1-L73)
- [app/api/chat/[id]/read/route.ts:1-21](file://app/api/chat/[id]/read/route.ts#L1-L21)
- [app/api/chat/unread/route.ts:1-14](file://app/api/chat/unread/route.ts#L1-L14)
- [lib/services/chat.service.ts:1-176](file://lib/services/chat.service.ts#L1-L176)
- [lib/services/chat-events.ts:1-62](file://lib/services/chat-events.ts#L1-L62)
- [lib/validation/chat.schema.ts:1-17](file://lib/validation/chat.schema.ts#L1-L17)
- [lib/utils/format.ts:1-29](file://lib/utils/format.ts#L1-L29)
- [prisma/schema.prisma:1-108](file://prisma/schema.prisma#L1-L108)

## Core Components
- Client chat UI: manages conversations list, active thread, message input, real-time updates, unread counts, and product context cards.
- API routes: handle listing/creating conversations, fetching messages, sending messages, marking read, unread counts, and SSE streaming.
- Service layer: enforces permissions, persists messages, updates conversation timestamps, emits events, and integrates push notifications.
- Event bus: in-process listener map keyed by conversationId used to fan out new messages to open SSE streams.
- Validation: Zod schemas for creating conversations and sending messages.
- Formatting: currency and time helpers used in the UI.
- Data model: Prisma schema defines User, Conversation, Message, and related relations.

Key responsibilities:
- Real-time delivery via SSE with heartbeat pings and cleanup on disconnect.
- Fallback polling every 15 seconds for multi-instance deployments.
- Idempotent message deduplication on the client.
- Read receipts and unread counters updated when viewing a conversation or receiving new messages.

**Section sources**
- [app/chat/page.tsx:1-415](file://app/chat/page.tsx#L1-L415)
- [app/api/chat/route.ts:1-27](file://app/api/chat/route.ts#L1-L27)
- [app/api/chat/[id]/route.ts:1-46](file://app/api/chat/[id]/route.ts#L1-L46)
- [app/api/chat/[id]/stream/route.ts:1-73](file://app/api/chat/[id]/stream/route.ts#L1-L73)
- [app/api/chat/[id]/read/route.ts:1-21](file://app/api/chat/[id]/read/route.ts#L1-L21)
- [app/api/chat/unread/route.ts:1-14](file://app/api/chat/unread/route.ts#L1-L14)
- [lib/services/chat.service.ts:1-176](file://lib/services/chat.service.ts#L1-L176)
- [lib/services/chat-events.ts:1-62](file://lib/services/chat-events.ts#L1-L62)
- [lib/validation/chat.schema.ts:1-17](file://lib/validation/chat.schema.ts#L1-L17)
- [lib/utils/format.ts:1-29](file://lib/utils/format.ts#L1-L29)
- [prisma/schema.prisma:1-108](file://prisma/schema.prisma#L1-L108)

## Architecture Overview
The chat uses a hybrid approach:
- REST APIs for initial load, pagination-friendly reads, writes, and metadata.
- SSE for low-latency delivery of new messages to connected clients.
- In-process event bus for fan-out across multiple SSE connections.
- Fallback polling ensures consistency across horizontally scaled instances.

```mermaid
sequenceDiagram
participant U as "User Browser"
participant P as "Chat Page<br/>page.tsx"
participant R as "REST API"
participant S as "Chat Service<br/>chat.service.ts"
participant E as "Event Bus<br/>chat-events.ts"
participant D as "Database"
U->>P : Open chat page
P->>R : GET /api/chat
R->>S : listUserConversations()
S->>D : Query conversations + last message
D-->>S : Conversations
S-->>R : Conversations
R-->>P : Conversations
P->>R : GET /api/chat/ : id
R->>S : getConversationMessages()
S->>D : Load messages
D-->>S : Messages
S-->>R : Messages
R-->>P : Messages
P->>R : PATCH /api/chat/ : id/read
R->>S : markConversationAsRead()
S->>D : Update read flags
D-->>S : OK
S-->>R : OK
R-->>P : OK
P->>R : GET /api/chat/ : id/stream
R->>E : subscribeToConversation(id, cb)
E-->>R : Listener registered
R-->>P : SSE stream (text/event-stream)
U->>R : POST /api/chat/ : id {content}
R->>S : sendMessageToConversation()
S->>D : Persist message + update updatedAt
D-->>S : Message
S->>E : emitConversationMessage(id, message)
E-->>R : Notify all listeners
R-->>P : SSE event "message"
P->>P : Append message, mark read, refresh list
```

**Diagram sources**
- [app/chat/page.tsx:72-126](file://app/chat/page.tsx#L72-L126)
- [app/api/chat/[id]/route.ts:8-45](file://app/api/chat/[id]/route.ts#L8-L45)
- [app/api/chat/[id]/stream/route.ts:9-72](file://app/api/chat/[id]/stream/route.ts#L9-L72)
- [lib/services/chat.service.ts:96-148](file://lib/services/chat.service.ts#L96-L148)
- [lib/services/chat-events.ts:27-62](file://lib/services/chat-events.ts#L27-L62)

## Detailed Component Analysis

### Chat Page Component
Responsibilities:
- Fetches and displays the user’s conversations.
- Loads messages for the selected conversation.
- Subscribes to SSE for real-time updates.
- Sends text messages and handles errors.
- Marks messages as read and refreshes unread counts.
- Shows a product context card for quick inquiries.

Real-time behavior:
- Creates an EventSource to `/api/chat/:id/stream`.
- Parses incoming JSON messages and appends them if not already present.
- Calls mark-as-read and refreshes conversation list on incoming non-self messages.
- Falls back to polling every 15 seconds for multi-instance consistency.

UI features:
- Conversation list with avatars, last message preview, and timestamps.
- Active thread header with user profile link.
- Product context card with send inquiry action.
- Message bubbles with sender alignment and formatted timestamps.
- Input field with send button and disabled states while sending.

```mermaid
flowchart TD
Start(["Open Chat Page"]) --> LoadConvos["Fetch conversations"]
LoadConvos --> SelectConv{"Conversation selected?"}
SelectConv --> |No| ShowEmpty["Show empty state"]
SelectConv --> |Yes| LoadMsgs["Fetch messages"]
LoadMsgs --> MarkRead["Mark conversation as read"]
MarkRead --> ConnectSSE["Connect SSE stream"]
ConnectSSE --> OnMessage{"New message event?"}
OnMessage --> |Yes| AppendMsg["Append message if unique"]
AppendMsg --> RefreshList["Refresh conversation list"]
RefreshList --> OnMessage
OnMessage --> |No| Polling["Poll every 15s"]
Polling --> OnMessage
SendMsg["Send message"] --> PostMsg["POST /api/chat/:id"]
PostMsg --> AppendLocal["Append local response"]
AppendLocal --> RefreshList
```

**Diagram sources**
- [app/chat/page.tsx:45-126](file://app/chat/page.tsx#L45-L126)
- [app/chat/page.tsx:132-172](file://app/chat/page.tsx#L132-L172)

**Section sources**
- [app/chat/page.tsx:1-415](file://app/chat/page.tsx#L1-L415)

### SSE Connection Setup and Event Handling
Server-side:
- The SSE route verifies authentication and conversation access.
- Emits a “connected” event immediately.
- Subscribes to the in-process event bus for the conversation.
- Streams “message” events with JSON payloads.
- Sends periodic ping comments to keep proxies alive.
- Cleans up timers and listeners on abort/cancel.

Client-side:
- Uses `new EventSource` to connect to the stream.
- Adds a “message” listener that parses JSON and updates state.
- Closes the source on component unmount.

Automatic reconnection:
- The browser’s `EventSource` automatically reconnects on network failures.
- A fallback poll runs every 15 seconds to reconcile state across multiple server instances.

```mermaid
sequenceDiagram
participant C as "Client EventSource"
participant H as "Stream Route<br/>stream/route.ts"
participant B as "Event Bus<br/>chat-events.ts"
C->>H : GET /api/chat/ : id/stream
H->>H : Auth + verify access
H-->>C : event : connected
H->>B : subscribeToConversation(id, cb)
loop Every 25s
H-->>C : : ping
end
Note over C,H : Keep-alive ping prevents proxy timeouts
B->>H : emitConversationMessage(id, msg)
H-->>C : event : message {json}
```

**Diagram sources**
- [app/api/chat/[id]/stream/route.ts:9-72](file://app/api/chat/[id]/stream/route.ts#L9-L72)
- [lib/services/chat-events.ts:27-62](file://lib/services/chat-events.ts#L27-L62)

**Section sources**
- [app/api/chat/[id]/stream/route.ts:1-73](file://app/api/chat/[id]/stream/route.ts#L1-L73)
- [lib/services/chat-events.ts:1-62](file://lib/services/chat-events.ts#L1-L62)
- [app/chat/page.tsx:101-126](file://app/chat/page.tsx#L101-L126)

### Conversation Management and Message History
- Listing conversations returns each conversation with its most recent message and participants’ minimal info.
- Creating a conversation finds or creates a two-party conversation between the current user and another user.
- Fetching messages loads all messages for a conversation ordered chronologically.
- Sending a message is transactional: it persists the message and updates the conversation timestamp.
- Marking as read updates only other users’ unread messages in the conversation.
- Unread count queries unread messages across all conversations the user participates in.

```mermaid
classDiagram
class Conversation {
+number id
+Date createdAt
+Date updatedAt
+User[] users
+Message[] messages
}
class Message {
+number id
+string content
+Date createdAt
+number senderId
+number conversationId
+boolean read
}
class User {
+number id
+string name
+string? profilePicture
+string? university
}
Conversation "1" o-- "*" Message : "has many"
Conversation "1" o-- "*" User : "participants"
Message "N" --> "1" User : "sender"
```

**Diagram sources**
- [prisma/schema.prisma:68-85](file://prisma/schema.prisma#L68-L85)

**Section sources**
- [lib/services/chat.service.ts:13-175](file://lib/services/chat.service.ts#L13-L175)
- [prisma/schema.prisma:68-85](file://prisma/schema.prisma#L68-L85)

### Message Sending Flow and Rate Limiting
- The send endpoint enforces rate limiting per namespace.
- Validates payload using a Zod schema.
- Persists the message and updates conversation timestamp atomically.
- Emits the message to the event bus for real-time delivery.
- Dispatches push notifications asynchronously without blocking the response.

```mermaid
sequenceDiagram
participant UI as "Chat Input"
participant API as "POST /api/chat/ : id"
participant SVC as "sendMessageToConversation()"
participant DB as "Database"
participant BUS as "emitConversationMessage()"
UI->>API : { content }
API->>API : enforceRateLimit()
API->>API : parseJsonBody(schema)
API->>SVC : sendMessageToConversation(conversationId, userId, content)
SVC->>DB : Transaction : create message + update conversation
DB-->>SVC : Message + updated conversation
SVC->>BUS : emitConversationMessage(conversationId, message)
BUS-->>API : Done
API-->>UI : Created message
```

**Diagram sources**
- [app/api/chat/[id]/route.ts:24-45](file://app/api/chat/[id]/route.ts#L24-L45)
- [lib/services/chat.service.ts:110-148](file://lib/services/chat.service.ts#L110-L148)

**Section sources**
- [app/api/chat/[id]/route.ts:1-46](file://app/api/chat/[id]/route.ts#L1-L46)
- [lib/validation/chat.schema.ts:1-17](file://lib/validation/chat.schema.ts#L1-L17)
- [lib/services/chat.service.ts:110-148](file://lib/services/chat.service.ts#L110-L148)

### Unread Count Handling
- When a conversation is opened, the client marks messages as read and refreshes the unread count.
- Incoming messages from others also trigger mark-as-read and conversation list refresh.
- The unread endpoint returns the total unread count across all conversations.

**Section sources**
- [app/chat/page.tsx:89-113](file://app/chat/page.tsx#L89-L113)
- [app/api/chat/[id]/read/route.ts:1-21](file://app/api/chat/[id]/read/route.ts#L1-L21)
- [app/api/chat/unread/route.ts:1-14](file://app/api/chat/unread/route.ts#L1-L14)
- [lib/services/chat.service.ts:150-175](file://lib/services/chat.service.ts#L150-L175)

### Message Formatting, Presence, and Typing Notifications
- Message times are formatted using a shared utility for consistent display.
- Currency formatting is available for product-related messages.
- Presence indicators and typing notifications are not implemented in the current codebase; they can be added by extending the event bus and SSE stream to include presence events.

**Section sources**
- [lib/utils/format.ts:1-29](file://lib/utils/format.ts#L1-L29)
- [lib/services/chat-events.ts:1-62](file://lib/services/chat-events.ts#L1-L62)

## Dependency Analysis
High-level dependencies:
- Client depends on REST endpoints and SSE stream.
- API routes depend on auth, request parsing, validation, and service layer.
- Service layer depends on Prisma and the in-process event bus.
- Event bus maintains per-conversation listeners and fans out messages.

```mermaid
graph LR
Page["app/chat/page.tsx"] --> API1["app/api/chat/route.ts"]
Page --> API2["app/api/chat/[id]/route.ts"]
Page --> API3["app/api/chat/[id]/stream/route.ts"]
Page --> API4["app/api/chat/[id]/read/route.ts"]
Page --> API5["app/api/chat/unread/route.ts"]
API1 --> Svc["lib/services/chat.service.ts"]
API2 --> Svc
API3 --> Ev["lib/services/chat-events.ts"]
API4 --> Svc
API5 --> Svc
Svc --> Ev
Svc --> DB[("PostgreSQL")]
```

**Diagram sources**
- [app/chat/page.tsx:1-415](file://app/chat/page.tsx#L1-L415)
- [app/api/chat/route.ts:1-27](file://app/api/chat/route.ts#L1-L27)
- [app/api/chat/[id]/route.ts:1-46](file://app/api/chat/[id]/route.ts#L1-L46)
- [app/api/chat/[id]/stream/route.ts:1-73](file://app/api/chat/[id]/stream/route.ts#L1-L73)
- [app/api/chat/[id]/read/route.ts:1-21](file://app/api/chat/[id]/read/route.ts#L1-L21)
- [app/api/chat/unread/route.ts:1-14](file://app/api/chat/unread/route.ts#L1-L14)
- [lib/services/chat.service.ts:1-176](file://lib/services/chat.service.ts#L1-L176)
- [lib/services/chat-events.ts:1-62](file://lib/services/chat-events.ts#L1-L62)

**Section sources**
- [app/chat/page.tsx:1-415](file://app/chat/page.tsx#L1-L415)
- [lib/services/chat.service.ts:1-176](file://lib/services/chat.service.ts#L1-L176)
- [lib/services/chat-events.ts:1-62](file://lib/services/chat-events.ts#L1-L62)

## Performance Considerations
- Large message histories:
  - The current implementation loads all messages for a conversation. For very long histories, consider implementing cursor-based pagination or virtualized lists to limit DOM nodes.
  - Add server-side pagination to GET /api/chat/:id and render incremental chunks.
- Memory management:
  - The in-process event bus stores listeners per conversation. Ensure subscribers unsubscribe on component unmount to avoid leaks.
  - Avoid storing large payloads in client state beyond what is needed for rendering.
- Efficient DOM updates:
  - Deduplicate incoming messages by id before appending to prevent duplicate renders.
  - Use stable keys and minimize re-renders by updating only changed parts of the list.
  - Consider React.memo for message components and virtualization libraries for long lists.
- Network efficiency:
  - SSE includes periodic pings to keep connections alive through proxies.
  - Fallback polling reconciles state across multiple server instances; tune interval based on traffic patterns.
- Database queries:
  - The service selects only necessary fields for users and messages to reduce payload size.
  - Use indexes on frequently filtered columns such as conversationId and read flags.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- SSE connection drops:
  - Verify the browser supports EventSource and that the server sends proper headers.
  - Check that the server emits periodic pings and that proxies allow long-lived connections.
- Duplicate messages:
  - Ensure client deduplicates by message id before appending.
- Unauthorized access:
  - Confirm authentication is required and conversation access is verified before streaming or reading messages.
- Rate limiting errors:
  - If sending too many messages quickly, the server will reject requests exceeding the configured limit.
- Push notification failures:
  - Notification dispatch is fire-and-forget; failures do not block message delivery but should be logged.

Operational checks:
- Validate Zod schemas for input validation errors.
- Inspect API error responses returned by the centralized error handler.
- Monitor database query performance for message loading and unread counting.

**Section sources**
- [app/api/chat/[id]/stream/route.ts:62-72](file://app/api/chat/[id]/stream/route.ts#L62-L72)
- [app/api/chat/[id]/route.ts:29-45](file://app/api/chat/[id]/route.ts#L29-L45)
- [lib/validation/chat.schema.ts:1-17](file://lib/validation/chat.schema.ts#L1-L17)
- [lib/services/chat.service.ts:110-148](file://lib/services/chat.service.ts#L110-L148)

## Conclusion
Unimarket’s chat system combines REST APIs with SSE for real-time messaging. It provides robust conversation management, secure access control, efficient data retrieval, and resilient delivery with fallback polling. The architecture is extensible: adding presence, typing indicators, file sharing, or emoji support can be achieved by extending the event bus, SSE stream, and client UI while preserving performance and reliability.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### Extending Chat Functionality
- File sharing:
  - Add a multipart upload endpoint and store files securely.
  - Extend the message model to include file references and types.
  - Emit file metadata via SSE and render previews in the UI.
- Emoji support:
  - Integrate an emoji picker and sanitize inputs.
  - Store emojis as plain text or structured content depending on requirements.
  - Ensure formatting utilities handle emoji rendering consistently.
- Presence and typing:
  - Emit presence events when users join/leave a conversation.
  - Emit typing events while composing messages and display indicators.
  - Debounce typing events to reduce noise.

[No sources needed since this section provides general guidance]