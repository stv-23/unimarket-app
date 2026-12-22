# Chat & Messaging API

<cite>
**Referenced Files in This Document**
- [app/api/chat/route.ts](file://app/api/chat/route.ts)
- [app/api/chat/[id]/route.ts](file://app/api/chat/[id]/route.ts)
- [app/api/chat/[id]/read/route.ts](file://app/api/chat/[id]/read/route.ts)
- [app/api/chat/[id]/stream/route.ts](file://app/api/chat/[id]/stream/route.ts)
- [app/api/chat/support/route.ts](file://app/api/chat/support/route.ts)
- [app/api/chat/unread/route.ts](file://app/api/chat/unread/route.ts)
- [lib/services/chat.service.ts](file://lib/services/chat.service.ts)
- [lib/validation/chat.schema.ts](file://lib/validation/chat.schema.ts)
- [lib/services/chat-events.ts](file://lib/services/chat-events.ts)
- [lib/services/support.service.ts](file://lib/services/support.service.ts)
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
This document provides detailed API documentation for the chat and messaging endpoints. It covers conversation management, real-time message delivery via Server-Sent Events (SSE), read receipts, unread count tracking, and an AI support chatbot with streaming responses and rate limiting. It also specifies request parameters, response formats, error handling, and client implementation guidance.

## Project Structure
The chat API is implemented as Next.js Route Handlers under app/api/chat. Core business logic lives in lib/services, input validation in lib/validation, and event streaming utilities in lib/services/chat-events.ts. The AI support endpoint uses a streaming service that integrates with external AI providers and includes a deterministic fallback.

```mermaid
graph TB
Client["Client App"] --> ChatAPI["/api/chat"]
Client --> ChatIDAPI["/api/chat/:id"]
Client --> ReadAPI["/api/chat/:id/read"]
Client --> StreamAPI["/api/chat/:id/stream"]
Client --> UnreadAPI["/api/chat/unread"]
Client --> SupportAPI["/api/chat/support"]
subgraph "Route Handlers"
A["chat/route.ts"]
B["chat/[id]/route.ts"]
C["chat/[id]/read/route.ts"]
D["chat/[id]/stream/route.ts"]
E["chat/unread/route.ts"]
F["chat/support/route.ts"]
end
subgraph "Services"
S1["chat.service.ts"]
S2["chat-events.ts"]
S3["support.service.ts"]
end
A --> S1
B --> S1
C --> S1
D --> S1
D --> S2
E --> S1
F --> S3
```

**Diagram sources**
- [app/api/chat/route.ts:1-27](file://app/api/chat/route.ts#L1-L27)
- [app/api/chat/[id]/route.ts:1-46](file://app/api/chat/[id]/route.ts#L1-L46)
- [app/api/chat/[id]/read/route.ts:1-21](file://app/api/chat/[id]/read/route.ts#L1-L21)
- [app/api/chat/[id]/stream/route.ts:1-73](file://app/api/chat/[id]/stream/route.ts#L1-L73)
- [app/api/chat/unread/route.ts:1-14](file://app/api/chat/unread/route.ts#L1-L14)
- [app/api/chat/support/route.ts:1-35](file://app/api/chat/support/route.ts#L1-L35)
- [lib/services/chat.service.ts:1-176](file://lib/services/chat.service.ts#L1-L176)
- [lib/services/chat-events.ts:1-63](file://lib/services/chat-events.ts#L1-L63)
- [lib/services/support.service.ts:1-192](file://lib/services/support.service.ts#L1-L192)

**Section sources**
- [app/api/chat/route.ts:1-27](file://app/api/chat/route.ts#L1-L27)
- [app/api/chat/[id]/route.ts:1-46](file://app/api/chat/[id]/route.ts#L1-L46)
- [app/api/chat/[id]/read/route.ts:1-21](file://app/api/chat/[id]/read/route.ts#L1-L21)
- [app/api/chat/[id]/stream/route.ts:1-73](file://app/api/chat/[id]/stream/route.ts#L1-L73)
- [app/api/chat/unread/route.ts:1-14](file://app/api/chat/unread/route.ts#L1-L14)
- [app/api/chat/support/route.ts:1-35](file://app/api/chat/support/route.ts#L1-L35)
- [lib/services/chat.service.ts:1-176](file://lib/services/chat.service.ts#L1-L176)
- [lib/services/chat-events.ts:1-63](file://lib/services/chat-events.ts#L1-L63)
- [lib/services/support.service.ts:1-192](file://lib/services/support.service.ts#L1-L192)

## Core Components
- Conversation listing and creation: GET /api/chat, POST /api/chat
- Message history and sending: GET /api/chat/:id, POST /api/chat/:id
- Read receipts: PATCH /api/chat/:id/read
- Real-time messages via SSE: GET /api/chat/:id/stream
- Unread count: GET /api/chat/unread
- AI support chatbot with streaming: POST /api/chat/support

Key behaviors:
- All endpoints require authentication.
- Input validation is enforced using Zod schemas.
- Rate limiting is applied to message sending and AI support requests.
- SSE stream sends heartbeat pings every 25 seconds and emits message events.
- AI support streams text deltas and falls back to a local knowledge base when providers are unavailable.

**Section sources**
- [app/api/chat/route.ts:1-27](file://app/api/chat/route.ts#L1-L27)
- [app/api/chat/[id]/route.ts:1-46](file://app/api/chat/[id]/route.ts#L1-L46)
- [app/api/chat/[id]/read/route.ts:1-21](file://app/api/chat/[id]/read/route.ts#L1-L21)
- [app/api/chat/[id]/stream/route.ts:1-73](file://app/api/chat/[id]/stream/route.ts#L1-L73)
- [app/api/chat/unread/route.ts:1-14](file://app/api/chat/unread/route.ts#L1-L14)
- [app/api/chat/support/route.ts:1-35](file://app/api/chat/support/route.ts#L1-L35)
- [lib/validation/chat.schema.ts:1-17](file://lib/validation/chat.schema.ts#L1-L17)
- [lib/services/chat-events.ts:1-63](file://lib/services/chat-events.ts#L1-L63)
- [lib/services/support.service.ts:1-192](file://lib/services/support.service.ts#L1-L192)

## Architecture Overview
The chat system combines REST endpoints for CRUD operations and SSE for live updates. Authentication is enforced at each route handler. Business logic is centralized in services, which interact with the database and publish events for real-time delivery. The AI support endpoint streams model responses and includes provider fallbacks.

```mermaid
sequenceDiagram
participant Client as "Client"
participant Handler as "Route Handler"
participant Service as "Chat Service"
participant DB as "Database"
participant Events as "Chat Events Bus"
participant SSE as "SSE Stream"
Client->>Handler : POST /api/chat/ : id { content }
Handler->>Service : sendMessageToConversation(conversationId, userId, content)
Service->>DB : Create message + update conversation updatedAt
Service->>Events : emitConversationMessage(conversationId, message)
Events-->>SSE : Notify subscribers
SSE-->>Client : event : message data : {...}
Handler-->>Client : 201 Created { message }
```

**Diagram sources**
- [app/api/chat/[id]/route.ts:24-45](file://app/api/chat/[id]/route.ts#L24-L45)
- [lib/services/chat.service.ts:110-148](file://lib/services/chat.service.ts#L110-L148)
- [lib/services/chat-events.ts:48-62](file://lib/services/chat-events.ts#L48-L62)
- [app/api/chat/[id]/stream/route.ts:24-68](file://app/api/chat/[id]/stream/route.ts#L24-L68)

## Detailed Component Analysis

### Conversations
- List user conversations
  - Method: GET
  - Path: /api/chat
  - Auth: Required
  - Response: Array of conversations with last message preview and participants
- Create or reuse conversation
  - Method: POST
  - Path: /api/chat
  - Body: otherUserId (positive integer)
  - Validation: otherUserId must be a positive integer
  - Behavior: Returns existing conversation if one exists between current user and otherUserId; otherwise creates a new conversation
  - Response: Conversation object including users and latest message

Request parameters:
- otherUserId: number (required, positive integer)

Response format:
- Conversation object includes:
  - id: number
  - users: array of participant objects
  - messages: array with latest message
  - updatedAt: timestamp

Error handling:
- Unauthorized: handled by authentication middleware
- Validation errors: invalid or missing otherUserId
- Not found: recipient user does not exist

**Section sources**
- [app/api/chat/route.ts:7-26](file://app/api/chat/route.ts#L7-L26)
- [lib/services/chat.service.ts:13-70](file://lib/services/chat.service.ts#L13-L70)
- [lib/validation/chat.schema.ts:3-8](file://lib/validation/chat.schema.ts#L3-L8)

### Messages
- Retrieve message history
  - Method: GET
  - Path: /api/chat/:id
  - Auth: Required
  - Path parameter: id (conversation ID, positive integer)
  - Response: Array of messages ordered by creation time ascending, including sender details
- Send a message
  - Method: POST
  - Path: /api/chat/:id
  - Auth: Required
  - Path parameter: id (conversation ID, positive integer)
  - Body: content (string, 1–2000 characters)
  - Rate limit: 60 requests per minute per client
  - Behavior: Persists message, updates conversation updatedAt, emits real-time event, triggers push notification
  - Response: 201 Created with message object

Request parameters:
- id: string representing numeric conversation ID
- content: string (trimmed, min 1, max 2000)

Response format:
- Message object includes:
  - id: number
  - content: string
  - createdAt: timestamp
  - senderId: number
  - conversationId: number
  - read: boolean
  - sender: { id, name, profilePicture }

Error handling:
- Permission denied: not a participant
- Validation errors: empty or too long content
- Rate limit exceeded: 429 Too Many Requests

**Section sources**
- [app/api/chat/[id]/route.ts:8-45](file://app/api/chat/[id]/route.ts#L8-L45)
- [lib/services/chat.service.ts:96-148](file://lib/services/chat.service.ts#L96-L148)
- [lib/validation/chat.schema.ts:10-16](file://lib/validation/chat.schema.ts#L10-L16)

### Read Receipts
- Mark conversation as read
  - Method: PATCH
  - Path: /api/chat/:id/read
  - Auth: Required
  - Path parameter: id (conversation ID, positive integer)
  - Behavior: Marks all unread messages from other participants as read
  - Response: { success: true }

Request parameters:
- id: string representing numeric conversation ID

Response format:
- { success: boolean }

Error handling:
- Permission denied: not a participant
- Not found: conversation does not exist

**Section sources**
- [app/api/chat/[id]/read/route.ts:6-20](file://app/api/chat/[id]/read/route.ts#L6-L20)
- [lib/services/chat.service.ts:150-161](file://lib/services/chat.service.ts#L150-L161)

### Real-Time Messaging (SSE)
- Subscribe to conversation events
  - Method: GET
  - Path: /api/chat/:id/stream
  - Auth: Required
  - Path parameter: id (conversation ID, positive integer)
  - Access control: verifies conversation participation
  - Streaming behavior:
    - Initial event: event: connected with JSON payload
    - Message events: event: message with serialized message object
    - Heartbeat: ping every 25 seconds
    - Headers: text/event-stream, no-cache, keep-alive
  - Cleanup: unsubscribes on abort/cancel

Request parameters:
- id: string representing numeric conversation ID

Streaming data format:
- Event: connected
  - data: {"ok":true}
- Event: message
  - data: { ...message object }

Error handling:
- Permission denied: not a participant
- Connection issues: stream closes on client abort; server cleans up listeners and heartbeat

Client implementation example (conceptual):
- Open a fetch with Accept: text/event-stream
- Parse event lines and handle "connected" and "message" events
- Reconnect on disconnect with exponential backoff
- Handle heartbeats to detect liveness

```mermaid
flowchart TD
Start(["GET /api/chat/:id/stream"]) --> Auth["Require auth"]
Auth --> Verify{"Participant?"}
Verify --> |No| Deny["Return permission error"]
Verify --> |Yes| InitStream["Initialize ReadableStream"]
InitStream --> SendConnected["Send 'connected' event"]
SendConnected --> Subscribe["Subscribe to conversation events"]
Subscribe --> Heartbeat["Start 25s heartbeat"]
Heartbeat --> OnMessage["On new message -> enqueue 'message' event"]
OnMessage --> KeepAlive["Continue stream"]
KeepAlive --> Abort{"Client aborted?"}
Abort --> |Yes| Cleanup["Clear interval, unsubscribe, close stream"]
Abort --> |No| KeepAlive
```

**Diagram sources**
- [app/api/chat/[id]/stream/route.ts:9-72](file://app/api/chat/[id]/stream/route.ts#L9-L72)
- [lib/services/chat-events.ts:27-46](file://lib/services/chat-events.ts#L27-L46)

**Section sources**
- [app/api/chat/[id]/stream/route.ts:1-73](file://app/api/chat/[id]/stream/route.ts#L1-L73)
- [lib/services/chat-events.ts:1-63](file://lib/services/chat-events.ts#L1-L63)

### Unread Count
- Get unread message count
  - Method: GET
  - Path: /api/chat/unread
  - Auth: Required
  - Response: { unreadCount: number }

Response format:
- unreadCount: total unread messages across all conversations where the user is a participant

Error handling:
- Unauthorized: handled by authentication middleware

**Section sources**
- [app/api/chat/unread/route.ts:5-13](file://app/api/chat/unread/route.ts#L5-L13)
- [lib/services/chat.service.ts:163-175](file://lib/services/chat.service.ts#L163-L175)

### AI Support Chatbot
- Stream AI-generated support responses
  - Method: POST
  - Path: /api/chat/support
  - Auth: Required
  - Body: messages array (UIMessage[]), at least one message required
  - Rate limit: 20 requests per 10 minutes per user
  - Streaming behavior: returns UI message stream with text-start, text-delta, text-end events
  - Provider selection: attempts configured providers (Gemini, OpenAI); falls back to deterministic local knowledge base if all providers fail

Request parameters:
- messages: UIMessage[] (array of UI messages)

Response format:
- Streaming UI message events:
  - text-start: begins a new part
  - text-delta: incremental text chunks
  - text-end: completes the part

Error handling:
- Validation error: missing or empty messages
- Rate limit exceeded: 429 Too Many Requests
- Provider errors: logged warnings; fallback ensures response is always delivered

```mermaid
sequenceDiagram
participant Client as "Client"
participant Handler as "Support Route"
participant Service as "Support Service"
participant Model as "AI Provider(s)"
participant Fallback as "Local Knowledge Base"
Client->>Handler : POST /api/chat/support { messages }
Handler->>Handler : Validate body
Handler->>Handler : Enforce rate limit
Handler->>Service : streamSupportResponse(messages)
Service->>Model : Try Gemini/OpenAI streamText()
alt Provider succeeds
Model-->>Service : text deltas
Service-->>Handler : text-start/delta/end
else Provider fails
Service->>Fallback : generateLocalSupportReply(lastUserText)
Fallback-->>Service : fallback text
Service-->>Handler : text-start/delta/end
end
Handler-->>Client : Streaming UI message events
```

**Diagram sources**
- [app/api/chat/support/route.ts:10-34](file://app/api/chat/support/route.ts#L10-L34)
- [lib/services/support.service.ts:134-191](file://lib/services/support.service.ts#L134-L191)

**Section sources**
- [app/api/chat/support/route.ts:1-35](file://app/api/chat/support/route.ts#L1-L35)
- [lib/services/support.service.ts:1-192](file://lib/services/support.service.ts#L1-L192)

## Dependency Analysis
- Route handlers depend on:
  - Authentication helpers
  - Request parsing and validation
  - Rate limiting utilities
  - Response helpers
- Services encapsulate:
  - Database queries and transactions
  - Event emission for real-time updates
  - Push notification dispatch
  - AI provider integration and fallback
- Event bus:
  - In-process listener map keyed by conversationId
  - Subscribers receive message events; cleanup on cancel/abort

```mermaid
graph LR
R1["chat/route.ts"] --> S1["chat.service.ts"]
R2["chat/[id]/route.ts"] --> S1
R3["chat/[id]/read/route.ts"] --> S1
R4["chat/[id]/stream/route.ts"] --> S1
R4 --> E1["chat-events.ts"]
R5["chat/unread/route.ts"] --> S1
R6["chat/support/route.ts"] --> S2["support.service.ts"]
S1 --> E1
```

**Diagram sources**
- [app/api/chat/route.ts:1-27](file://app/api/chat/route.ts#L1-L27)
- [app/api/chat/[id]/route.ts:1-46](file://app/api/chat/[id]/route.ts#L1-L46)
- [app/api/chat/[id]/read/route.ts:1-21](file://app/api/chat/[id]/read/route.ts#L1-L21)
- [app/api/chat/[id]/stream/route.ts:1-73](file://app/api/chat/[id]/stream/route.ts#L1-L73)
- [app/api/chat/unread/route.ts:1-14](file://app/api/chat/unread/route.ts#L1-L14)
- [app/api/chat/support/route.ts:1-35](file://app/api/chat/support/route.ts#L1-L35)
- [lib/services/chat.service.ts:1-176](file://lib/services/chat.service.ts#L1-L176)
- [lib/services/chat-events.ts:1-63](file://lib/services/chat-events.ts#L1-L63)
- [lib/services/support.service.ts:1-192](file://lib/services/support.service.ts#L1-L192)

**Section sources**
- [lib/services/chat.service.ts:1-176](file://lib/services/chat.service.ts#L1-L176)
- [lib/services/chat-events.ts:1-63](file://lib/services/chat-events.ts#L1-L63)
- [lib/services/support.service.ts:1-192](file://lib/services/support.service.ts#L1-L192)

## Performance Considerations
- SSE heartbeat interval is 25 seconds to maintain connection liveness without excessive overhead.
- Message send uses a transaction to ensure atomicity of message creation and conversation update.
- Push notifications are fire-and-forget to avoid blocking message delivery.
- AI support streams text deltas and limits context window to last 20 messages to reduce token usage.
- Rate limiting protects against abuse on high-frequency endpoints.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- Unauthorized access: Ensure session is valid before calling endpoints.
- Permission denied: Verify the user is a participant in the conversation.
- Validation errors: Check that otherUserId is a positive integer and content length is within bounds.
- Rate limit exceeded: Wait for the window to reset; consider batching requests.
- SSE disconnections: Implement reconnection with exponential backoff; handle heartbeats to detect liveness.
- AI provider failures: The endpoint automatically falls back to a local knowledge base; check logs for provider warnings.

**Section sources**
- [app/api/chat/[id]/route.ts:24-45](file://app/api/chat/[id]/route.ts#L24-L45)
- [app/api/chat/[id]/stream/route.ts:46-59](file://app/api/chat/[id]/stream/route.ts#L46-L59)
- [app/api/chat/support/route.ts:10-34](file://app/api/chat/support/route.ts#L10-L34)
- [lib/services/support.service.ts:144-191](file://lib/services/support.service.ts#L144-L191)

## Conclusion
The chat and messaging API provides robust conversation management, real-time messaging via SSE, read receipts, unread counts, and an AI-powered support channel with streaming and fallbacks. Authentication, validation, and rate limiting ensure secure and reliable operation. Clients should implement proper error handling, reconnection strategies for SSE, and respect rate limits for optimal performance.

[No sources needed since this section summarizes without analyzing specific files]