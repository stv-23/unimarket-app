# AI Support Service

<cite>
**Referenced Files in This Document**
- [page.tsx](file://app/ai-support/page.tsx)
- [route.ts](file://app/api/chat/support/route.ts)
- [support.service.ts](file://lib/services/support.service.ts)
- [rate-limit.ts](file://lib/http/rate-limit.ts)
- [env.ts](file://lib/config/env.ts)
- [SECURITY.md](file://docs/SECURITY.md)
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
This document explains the UniMarket AI support service that provides a chatbot interface for automated assistance. It covers AI model integration using the AI SDK with Google and OpenAI providers, prompt engineering tailored to the marketplace, streaming responses, rate limiting, fallback mechanisms, safety filters, performance considerations, and monitoring/logging practices.

## Project Structure
The AI support feature spans a client page, an API route handler, and a service module:
- Client UI: app/ai-support/page.tsx renders the chat interface and uses the AI SDK React hook to send messages and render streamed responses.
- API Route: app/api/chat/support/route.ts authenticates users, enforces rate limits, validates input, and streams AI responses back to the client.
- Service Layer: lib/services/support.service.ts integrates AI providers, manages conversation context, implements fallbacks, and streams text deltas.

```mermaid
graph TB
subgraph "Client"
A["app/ai-support/page.tsx"]
end
subgraph "API Layer"
B["app/api/chat/support/route.ts"]
end
subgraph "Service Layer"
C["lib/services/support.service.ts"]
end
subgraph "Providers"
D["Google Gemini (gemini-2.5-flash)"]
E["OpenAI (gpt-4o-mini)"]
end
A --> B
B --> C
C --> D
C --> E
```

**Diagram sources**
- [page.tsx:21-29](file://app/ai-support/page.tsx#L21-L29)
- [route.ts:10-30](file://app/api/chat/support/route.ts#L10-L30)
- [support.service.ts:113-191](file://lib/services/support.service.ts#L113-L191)

**Section sources**
- [page.tsx:1-154](file://app/ai-support/page.tsx#L1-L154)
- [route.ts:1-35](file://app/api/chat/support/route.ts#L1-L35)
- [support.service.ts:1-192](file://lib/services/support.service.ts#L1-L192)

## Core Components
- Chat UI component: Uses @ai-sdk/react’s useChat hook with a DefaultChatTransport pointing to /api/chat/support. It handles message submission, loading states, error display, and auto-scrolling.
- API route handler: Enforces authentication, applies per-user rate limiting, validates request body, and returns a UIMessage stream via createUIMessageStreamResponse.
- Support service: Resolves configured models from environment variables, converts UI messages to model messages, streams provider responses, and falls back to a local knowledge base when providers are unavailable.

Key responsibilities:
- Conversation context management: The service bounds messages to the last 20 entries and converts them into model messages.
- Streaming implementation: The service writes text-start, text-delta, and text-end events to the writer for real-time rendering.
- Fallback strategy: If all providers fail or no keys are configured, a deterministic local reply is generated based on keyword matching.

**Section sources**
- [page.tsx:21-49](file://app/ai-support/page.tsx#L21-L49)
- [route.ts:10-30](file://app/api/chat/support/route.ts#L10-L30)
- [support.service.ts:134-191](file://lib/services/support.service.ts#L134-L191)

## Architecture Overview
The AI support flow begins at the client page, which sends messages to the API endpoint. The endpoint authenticates and rate-limits the user, then delegates to the support service. The service attempts streaming responses from configured providers and falls back to a local knowledge base if needed.

```mermaid
sequenceDiagram
participant Client as "Client Page<br/>app/ai-support/page.tsx"
participant API as "Support Route<br/>app/api/chat/support/route.ts"
participant Service as "Support Service<br/>lib/services/support.service.ts"
participant Google as "Google Gemini"
participant OpenAI as "OpenAI"
Client->>API : POST /api/chat/support {messages}
API->>API : requireAuth()
API->>API : enforceRateLimitAsync(namespace="chat : ai-support")
API->>Service : streamSupportResponse(messages)
Service->>Service : convertToModelMessages(boundedMessages)
alt Provider available
Service->>Google : streamText(model=gemini-2.5-flash)
Google-->>Service : textStream deltas
Service-->>API : text-start/text-delta/text-end
else Provider fails
Service->>OpenAI : streamText(model=gpt-4o-mini)
OpenAI-->>Service : textStream deltas
Service-->>API : text-start/text-delta/text-end
else All providers fail
Service-->>API : generateLocalSupportReply(lastUserText)
API-->>Client : Streamed fallback response
end
API-->>Client : createUIMessageStreamResponse(stream)
```

**Diagram sources**
- [page.tsx:21-49](file://app/ai-support/page.tsx#L21-L49)
- [route.ts:10-30](file://app/api/chat/support/route.ts#L10-L30)
- [support.service.ts:113-191](file://lib/services/support.service.ts#L113-L191)

## Detailed Component Analysis

### Client Chat Interface (app/ai-support/page.tsx)
- Establishes a transport to /api/chat/support and initializes useChat.
- Manages input state, submission logic, loading indicators, and error handling.
- Extracts text parts from UIMessages for rendering.

```mermaid
flowchart TD
Start(["User opens AI Support"]) --> Init["Initialize transport and useChat"]
Init --> Input["User types message"]
Input --> Submit{"Input valid and not loading?"}
Submit --> |No| Wait["Wait for idle state"]
Submit --> |Yes| Send["sendMessage({text})"]
Send --> Stream["Receive streamed deltas"]
Stream --> Render["Render messages and scroll"]
Render --> End(["Conversation continues"])
```

**Diagram sources**
- [page.tsx:21-49](file://app/ai-support/page.tsx#L21-L49)

**Section sources**
- [page.tsx:1-154](file://app/ai-support/page.tsx#L1-L154)

### API Route Handler (app/api/chat/support/route.ts)
- Enforces authentication and per-user rate limiting with namespace "chat:ai-support".
- Validates that the request contains at least one message.
- Returns a UIMessage stream created from the support service.

```mermaid
flowchart TD
Req(["POST /api/chat/support"]) --> Auth["requireAuth()"]
Auth --> Rate["enforceRateLimitAsync(namespace='chat:ai-support', maxRequests=20, windowMs=10min, subject=userId)"]
Rate --> Validate{"Body has messages array?"}
Validate --> |No| Error["Return validation error"]
Validate --> |Yes| Stream["streamSupportResponse(messages)"]
Stream --> Response["createUIMessageStreamResponse(stream)"]
Response --> Done(["SSE stream to client"])
```

**Diagram sources**
- [route.ts:10-30](file://app/api/chat/support/route.ts#L10-L30)

**Section sources**
- [route.ts:1-35](file://app/api/chat/support/route.ts#L1-L35)

### Support Service (lib/services/support.service.ts)
- System prompt defines tone, platform knowledge, and safety guidance.
- extractLastUserText retrieves the latest user query for fallback generation.
- resolveConfiguredModels builds a candidate list from env.geminiApiKey and env.openAiApiKey.
- streamSupportResponse binds conversation history, iterates through providers, streams deltas, and falls back to generateLocalSupportReply.

```mermaid
classDiagram
class SupportService {
+streamSupportResponse(messages)
-resolveConfiguredModels()
-extractLastUserText(messages) string
+generateLocalSupportReply(userQuery) string
}
class Providers {
+googleGemini
+openAI
}
SupportService --> Providers : "uses"
```

**Diagram sources**
- [support.service.ts:113-191](file://lib/services/support.service.ts#L113-L191)

**Section sources**
- [support.service.ts:1-192](file://lib/services/support.service.ts#L1-L192)

### Prompt Engineering and Safety Filters
- SYSTEM_PROMPT instructs the assistant to be friendly, concise, Spanish-only, and to provide safe campus meeting advice and platform navigation tips.
- The system prompt also directs the assistant to refer users to support@unimarket.com when it cannot resolve an issue.
- Safety filters are enforced by the system prompt and by the client rendering messages as plain text without HTML injection.

Practical examples:
- Marketplace-specific guidance: Navigation instructions for /market, /market/create, /chat, and /profile.
- Safety rules: Recommend public campus locations, inspect products before payment, and never share passwords or verification codes.

**Section sources**
- [support.service.ts:12-17](file://lib/services/support.service.ts#L12-L17)
- [page.tsx:94-114](file://app/ai-support/page.tsx#L94-L114)

### Response Streaming Implementation
- The service uses createUIMessageStream to write text-start, text-delta, and text-end events.
- The API route wraps the stream with createUIMessageStreamResponse for SSE delivery.
- The client consumes the stream via useChat and renders incremental text updates.

```mermaid
sequenceDiagram
participant Service as "Support Service"
participant Writer as "UIMessageWriter"
participant API as "Route Handler"
participant Client as "useChat"
Service->>Writer : write({type : "text-start", id})
loop For each delta
Service->>Writer : write({type : "text-delta", id, delta})
end
Service->>Writer : write({type : "text-end", id})
API-->>Client : Streamed UIMessage frames
Client-->>Client : Append deltas to message UI
```

**Diagram sources**
- [support.service.ts:140-191](file://lib/services/support.service.ts#L140-L191)
- [route.ts:29-30](file://app/api/chat/support/route.ts#L29-L30)
- [page.tsx:21-49](file://app/ai-support/page.tsx#L21-L49)

**Section sources**
- [support.service.ts:140-191](file://lib/services/support.service.ts#L140-L191)
- [route.ts:29-30](file://app/api/chat/support/route.ts#L29-L30)
- [page.tsx:21-49](file://app/ai-support/page.tsx#L21-L49)

### Rate Limiting and Cost Management
- Per-user rate limiting is enforced with namespace "chat:ai-support", maxRequests 20, and windowMs 10 minutes.
- The limiter supports distributed mode via Upstash Redis; if Redis is not configured or fails, it falls back to an in-memory sliding window.
- Limits protect against API abuse and help control AI provider costs.

```mermaid
flowchart TD
Request(["Incoming request"]) --> Key["Build key: namespace:ip:subject"]
Key --> CheckRedis{"Upstash Redis configured?"}
CheckRedis --> |No| InMemory["In-memory sliding window"]
CheckRedis --> |Yes| Pipeline["INCR/PEXPIRE/PTTL pipeline"]
Pipeline --> Count{"count > maxRequests?"}
Count --> |Yes| Reject["Throw RateLimitError(retryAfterSeconds)"]
Count --> |No| Allow["Allow request"]
InMemory --> Allow
```

**Diagram sources**
- [rate-limit.ts:48-126](file://lib/http/rate-limit.ts#L48-L126)

**Section sources**
- [route.ts:14-22](file://app/api/chat/support/route.ts#L14-L22)
- [rate-limit.ts:1-126](file://lib/http/rate-limit.ts#L1-L126)

### Fallback Mechanisms and Graceful Degradation
- If no provider keys are configured or upstream free-tier quotas are unavailable, the service generates a deterministic local reply based on keyword matching.
- The fallback ensures the student always receives a helpful response even when external AI services are down.

```mermaid
flowchart TD
Start(["All providers failed"]) --> Extract["Extract last user text"]
Extract --> Match{"Keyword match?"}
Match --> |Publishing| ReplyA["Generate publishing steps"]
Match --> |Safety| ReplyB["Generate safety tips"]
Match --> |Contact| ReplyC["Generate contact steps"]
Match --> |Profile| ReplyD["Generate profile/account info"]
Match --> |Greeting| ReplyE["Generate greeting and options"]
Match --> |Default| ReplyF["Generate general help and support email"]
ReplyA --> Stream["Stream fallback text"]
ReplyB --> Stream
ReplyC --> Stream
ReplyD --> Stream
ReplyE --> Stream
ReplyF --> Stream
```

**Diagram sources**
- [support.service.ts:37-111](file://lib/services/support.service.ts#L37-L111)
- [support.service.ts:184-191](file://lib/services/support.service.ts#L184-L191)

**Section sources**
- [support.service.ts:37-111](file://lib/services/support.service.ts#L37-L111)
- [support.service.ts:184-191](file://lib/services/support.service.ts#L184-L191)

### Conversation Context Management
- The service bounds messages to the last 20 entries to manage token usage and reduce latency.
- Messages are converted to model messages compatible with the AI SDK.

Best practices:
- Keep recent context only to balance relevance and cost.
- Ensure text extraction ignores non-text parts to avoid noise.

**Section sources**
- [support.service.ts:134-138](file://lib/services/support.service.ts#L134-L138)
- [support.service.ts:19-31](file://lib/services/support.service.ts#L19-L31)

### Practical Examples of Support Methods
- Sending a message: Use sendMessage({ text }) from useChat to submit queries to /api/chat/support.
- Handling errors: Display error messages returned by the client hook and allow retry.
- Streaming responses: The UI automatically appends deltas as they arrive.

Example paths:
- Message submission: [page.tsx:39-49](file://app/ai-support/page.tsx#L39-L49)
- Transport setup: [page.tsx:21-29](file://app/ai-support/page.tsx#L21-L29)
- Stream creation: [route.ts:29-30](file://app/api/chat/support/route.ts#L29-L30)

**Section sources**
- [page.tsx:21-49](file://app/ai-support/page.tsx#L21-L49)
- [route.ts:29-30](file://app/api/chat/support/route.ts#L29-L30)

## Dependency Analysis
The AI support service depends on:
- Environment configuration for provider keys and optional Redis.
- Authentication and session utilities.
- HTTP utilities for validation and error handling.
- AI SDK for streaming and provider integrations.

```mermaid
graph TB
Env["lib/config/env.ts"]
Auth["Session/Auth"]
HTTP["HTTP Errors/Response"]
Rate["lib/http/rate-limit.ts"]
Service["lib/services/support.service.ts"]
Route["app/api/chat/support/route.ts"]
UI["app/ai-support/page.tsx"]
UI --> Route
Route --> Rate
Route --> Service
Service --> Env
Route --> Auth
Route --> HTTP
```

**Diagram sources**
- [env.ts:63-83](file://lib/config/env.ts#L63-L83)
- [rate-limit.ts:1-126](file://lib/http/rate-limit.ts#L1-L126)
- [support.service.ts:1-11](file://lib/services/support.service.ts#L1-L11)
- [route.ts:1-35](file://app/api/chat/support/route.ts#L1-L35)
- [page.tsx:1-29](file://app/ai-support/page.tsx#L1-L29)

**Section sources**
- [env.ts:1-85](file://lib/config/env.ts#L1-L85)
- [rate-limit.ts:1-126](file://lib/http/rate-limit.ts#L1-L126)
- [support.service.ts:1-192](file://lib/services/support.service.ts#L1-L192)
- [route.ts:1-35](file://app/api/chat/support/route.ts#L1-L35)
- [page.tsx:1-154](file://app/ai-support/page.tsx#L1-L154)

## Performance Considerations
- Concurrent requests: The API route sets a maximum duration to bound long-running streams.
- Message bounding: Limiting to the last 20 messages reduces token consumption and improves response time.
- Rate limiting: Protects backend resources and controls AI provider costs.
- Streaming: Real-time deltas improve perceived responsiveness and reduce client-side buffering.

Recommendations:
- Monitor provider latency and adjust message bounding if needed.
- Enable distributed rate limiting with Upstash Redis in production for horizontal scaling.
- Track streaming errors and fallback usage to optimize provider selection.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
Common issues and resolutions:
- Missing provider keys: If OPENAI_API_KEY or GEMINI_API_KEY are not set, the service falls back to local replies. Verify environment variables in lib/config/env.ts.
- Rate limit exceeded: Requests will be rejected with a retry-after value. Adjust limits or wait for the window to expire. See lib/http/rate-limit.ts.
- Streaming errors: Provider onError logs warnings; check logs for transient failures. The service falls back gracefully.
- Validation errors: Ensure the request body includes a non-empty messages array.

Monitoring and logging:
- Provider stream errors are logged with console.warn.
- API errors are handled centrally and logged with context.

**Section sources**
- [support.service.ts:152-181](file://lib/services/support.service.ts#L152-L181)
- [route.ts:31-33](file://app/api/chat/support/route.ts#L31-L33)
- [rate-limit.ts:117-125](file://lib/http/rate-limit.ts#L117-L125)
- [env.ts:63-83](file://lib/config/env.ts#L63-L83)

## Conclusion
The UniMarket AI support service delivers a robust, secure, and resilient chatbot experience. It integrates Google and OpenAI providers via the AI SDK, engineers marketplace-specific prompts, streams responses efficiently, enforces rate limits, and guarantees availability through automatic fallbacks. With bounded conversation context, safety filters, and centralized error handling, the service balances quality, performance, and cost while providing clear monitoring points for analytics and troubleshooting.

[No sources needed since this section summarizes without analyzing specific files]