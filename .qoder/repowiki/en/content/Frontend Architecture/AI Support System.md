# AI Support System

<cite>
**Referenced Files in This Document**
- [app/ai-support/page.tsx](file://app\ai-support\page.tsx)
- [app/api/chat/support/route.ts](file://app\api\chat\support\route.ts)
- [lib/services/support.service.ts](file://lib\services\support.service.ts)
- [lib/http/rate-limit.ts](file://lib\http\rate-limit.ts)
- [lib/config/env.ts](file://lib\config\env.ts)
- [app/api/chat/[id]/stream/route.ts](file://app\api\chat\[id]\stream\route.ts)
- [docs/SECURITY.md](file://docs\SECURITY.md)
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
This document explains the Unimarket AI-powered support system integrated with the Vercel AI SDK. It covers the chat interface, response streaming, rate limiting, fallback mechanisms, provider integration for Google and OpenAI, message history handling, loading states, error handling, prompt engineering, response formatting, context management, security considerations, configuration options, and guidance for customization.

## Project Structure
The AI support feature spans a client page, a Next.js API route, a service layer that integrates with the AI SDK, and shared infrastructure for rate limiting and environment configuration.

```mermaid
graph TB
Client["Client Page<br/>app/ai-support/page.tsx"] --> API["API Route<br/>app/api/chat/support/route.ts"]
API --> Service["Support Service<br/>lib/services/support.service.ts"]
Service --> ProviderGoogle["Google Model<br/>@ai-sdk/google"]
Service --> ProviderOpenAI["OpenAI Model<br/>@ai-sdk/openai"]
API --> RateLimit["Rate Limiter<br/>lib/http/rate-limit.ts"]
API --> Env["Environment Config<br/>lib/config/env.ts"]
```

**Diagram sources**
- [app/ai-support/page.tsx:21-49](file://app\ai-support\page.tsx#L21-L49)
- [app/api/chat/support/route.ts:10-34](file://app\api\chat\support\route.ts#L10-L34)
- [lib/services/support.service.ts:113-191](file://lib\services\support.service.ts#L113-L191)
- [lib/http/rate-limit.ts:82-126](file://lib\http\rate-limit.ts#L82-L126)
- [lib/config/env.ts:63-68](file://lib\config\env.ts#L63-L68)

**Section sources**
- [app/ai-support/page.tsx:1-154](file://app\ai-support\page.tsx#L1-L154)
- [app/api/chat/support/route.ts:1-35](file://app\api\chat\support\route.ts#L1-L35)
- [lib/services/support.service.ts:1-192](file://lib\services\support.service.ts#L1-L192)
- [lib/http/rate-limit.ts:1-126](file://lib\http\rate-limit.ts#L1-L126)
- [lib/config/env.ts:1-85](file://lib\config\env.ts#L1-L85)

## Core Components
- Chat UI component using the AI SDK React hook to send messages, display streamed responses, show loading states, and handle errors.
- Server-side API route that authenticates users, enforces per-user rate limits, validates input, and streams AI responses back to the client.
- Support service that configures providers (Google Gemini and OpenAI), manages conversation context, streams text deltas, and falls back to deterministic local replies when providers are unavailable.
- Shared rate limiter supporting both in-memory sliding-window and Upstash Redis-backed distributed enforcement.
- Environment configuration exposing optional API keys for OpenAI and Google, plus Redis settings for distributed rate limiting.

**Section sources**
- [app/ai-support/page.tsx:21-49](file://app\ai-support\page.tsx#L21-L49)
- [app/api/chat/support/route.ts:10-34](file://app\api\chat\support\route.ts#L10-L34)
- [lib/services/support.service.ts:113-191](file://lib\services\support.service.ts#L113-L191)
- [lib/http/rate-limit.ts:82-126](file://lib\http\rate-limit.ts#L82-L126)
- [lib/config/env.ts:63-68](file://lib\config\env.ts#L63-L68)

## Architecture Overview
The AI support flow uses the AI SDK’s React hooks on the client and server-side streaming via the AI SDK’s stream utilities. The API route authenticates and rate-limits requests, then delegates to the support service which selects configured models, converts messages into model-compatible format, streams text deltas, and falls back to local knowledge if needed.

```mermaid
sequenceDiagram
participant User as "User"
participant UI as "Chat UI<br/>app/ai-support/page.tsx"
participant API as "API Route<br/>app/api/chat/support/route.ts"
participant RL as "Rate Limiter<br/>lib/http/rate-limit.ts"
participant SVC as "Support Service<br/>lib/services/support.service.ts"
participant G as "Google Model"
participant O as "OpenAI Model"
User->>UI : Type message and submit
UI->>API : POST /api/chat/support {messages}
API->>RL : enforceRateLimitAsync(namespace="chat : ai-support", subject=userId)
RL-->>API : OK or RateLimitError
API->>SVC : streamSupportResponse(messages)
SVC->>G : streamText(system, boundedMessages)
alt Google available
G-->>SVC : textStream deltas
SVC-->>API : UIMessageStream deltas
else Google fails
SVC->>O : streamText(system, boundedMessages)
alt OpenAI available
O-->>SVC : textStream deltas
SVC-->>API : UIMessageStream deltas
else OpenAI fails
SVC-->>API : Local fallback reply
end
end
API-->>UI : createUIMessageStreamResponse(stream)
UI-->>User : Render streamed text, loading, and errors
```

**Diagram sources**
- [app/ai-support/page.tsx:21-49](file://app\ai-support\page.tsx#L21-L49)
- [app/api/chat/support/route.ts:10-34](file://app\api\chat\support\route.ts#L10-L34)
- [lib/services/support.service.ts:113-191](file://lib\services\support.service.ts#L113-L191)
- [lib/http/rate-limit.ts:82-126](file://lib\http\rate-limit.ts#L82-L126)

## Detailed Component Analysis

### Chat Interface (Client)
- Uses `useChat` from the AI SDK React package with a custom transport pointing to `/api/chat/support`.
- Maintains message history, shows loading indicators while status is submitted or streaming, and displays user-friendly error messages.
- Extracts plain text from UI messages for rendering and supports suggested prompts to guide new conversations.
- Prevents duplicate submissions while loading and clears input after successful send.

```mermaid
flowchart TD
Start(["User submits message"]) --> Validate["Trim input and check isLoading"]
Validate --> |Empty or Loading| End(["No-op"])
Validate --> |Valid| Send["sendMessage({ text })"]
Send --> Status{"Status"}
Status --> |submitted/streaming| ShowLoading["Show writing indicator"]
Status --> |error| ShowError["Show error banner"]
Status --> |idle| ClearInput["Clear input field"]
ShowLoading --> Stream["Render streamed text deltas"]
ShowError --> End
ClearInput --> End
```

**Diagram sources**
- [app/ai-support/page.tsx:21-49](file://app\ai-support\page.tsx#L21-L49)
- [app/ai-support/page.tsx:117-129](file://app\ai-support\page.tsx#L117-L129)

**Section sources**
- [app/ai-support/page.tsx:1-154](file://app\ai-support\page.tsx#L1-L154)

### API Route (Server)
- Requires an authenticated session before processing.
- Enforces per-user rate limiting with a namespace for AI support.
- Validates that at least one message is present in the request body.
- Streams AI responses using the AI SDK’s UI message stream utilities.

```mermaid
flowchart TD
Req(["POST /api/chat/support"]) --> Auth["requireAuth()"]
Auth --> RL["enforceRateLimitAsync(namespace='chat:ai-support', subject=userId)"]
RL --> |OK| Parse["Parse JSON body and validate messages"]
RL --> |RateLimitError| Error["Return handled error"]
Parse --> |Invalid| Error
Parse --> Stream["streamSupportResponse(messages)"]
Stream --> Response["createUIMessageStreamResponse(stream)"]
Response --> Done(["Send SSE stream to client"])
```

**Diagram sources**
- [app/api/chat/support/route.ts:10-34](file://app\api\chat\support\route.ts#L10-L34)

**Section sources**
- [app/api/chat/support/route.ts:1-35](file://app\api\chat\support\route.ts#L1-L35)

### Support Service (Provider Integration and Fallback)
- Resolves configured providers based on environment variables:
  - Google Gemini via `@ai-sdk/google` when `GEMINI_API_KEY` is set.
  - OpenAI via `@ai-sdk/openai` when `OPENAI_API_KEY` is set.
- Converts incoming UI messages to model messages and bounds context to the last 20 messages to control token usage.
- Streams text deltas from the first available provider; logs provider errors and continues to the next candidate.
- Falls back to deterministic local replies generated by pattern matching when all providers fail or no keys are configured.

```mermaid
classDiagram
class SupportService {
+streamSupportResponse(messages)
-resolveConfiguredModels()
-extractLastUserText(messages)
+generateLocalSupportReply(userQuery)
}
class GoogleModel {
+name : string
+model : LanguageModel
}
class OpenAIModel {
+name : string
+model : LanguageModel
}
SupportService --> GoogleModel : "uses if key configured"
SupportService --> OpenAIModel : "uses if key configured"
```

**Diagram sources**
- [lib/services/support.service.ts:113-191](file://lib\services\support.service.ts#L113-L191)

**Section sources**
- [lib/services/support.service.ts:1-192](file://lib\services\support.service.ts#L1-L192)

### Rate Limiting
- Provides both synchronous and asynchronous rate limiters.
- Asynchronous version attempts Upstash Redis pipeline operations for distributed enforcement; falls back gracefully to in-memory sliding window on transient failures.
- Keys include namespace, client IP, and optional subject (user ID for AI support).
- Throws a structured rate limit error with retry-after seconds when thresholds are exceeded.

```mermaid
flowchart TD
Start(["Request"]) --> CheckRedis["Check UPSTASH_REDIS_REST_URL and token"]
CheckRedis --> |Not configured| InMemory["Use in-memory sliding window"]
CheckRedis --> |Configured| Pipeline["Upstash Redis pipeline INCR/PEXPIRE/PTTL"]
Pipeline --> |Success| Count{"count > maxRequests?"}
Pipeline --> |Failure| InMemory
InMemory --> Count
Count --> |Yes| Throw["Throw RateLimitError(retryAfterSeconds)"]
Count --> |No| Allow["Allow request"]
```

**Diagram sources**
- [lib/http/rate-limit.ts:82-126](file://lib\http\rate-limit.ts#L82-L126)

**Section sources**
- [lib/http/rate-limit.ts:1-126](file://lib\http\rate-limit.ts#L1-L126)

### Configuration Options
- Optional environment variables:
  - `OPENAI_API_KEY`: Enables OpenAI provider selection.
  - `GEMINI_API_KEY` or `GOOGLE_GENERATIVE_AI_API_KEY`: Enables Google Gemini provider selection.
  - `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`: Enable distributed rate limiting.
- The environment module exposes typed getters and boolean flags indicating whether services are configured.

**Section sources**
- [lib/config/env.ts:63-68](file://lib\config\env.ts#L63-L68)
- [lib/config/env.ts:75-83](file://lib\config\env.ts#L75-L83)

### Prompt Engineering, Response Formatting, and Context Management
- A system prompt defines tone, platform knowledge, safety guidance, and Spanish language preference.
- Context is bounded to the last 20 UI messages to reduce token usage and keep responses relevant.
- Responses are formatted as streaming text deltas, ensuring smooth real-time rendering in the chat UI.
- Deterministic fallback replies provide consistent answers for common topics when external providers are unavailable.

**Section sources**
- [lib/services/support.service.ts:12-17](file://lib\services\support.service.ts#L12-L17)
- [lib/services/support.service.ts:134-139](file://lib\services\support.service.ts#L134-L139)
- [lib/services/support.service.ts:140-191](file://lib\services\support.service.ts#L140-L191)

### Security Considerations, Content Filtering, and Abuse Prevention
- Authentication is required before AI support requests are processed.
- Per-user rate limiting prevents abuse and protects upstream quotas.
- Input validation ensures at least one message is present.
- General security posture includes strict headers, file upload validation, and fail-closed secret handling across the application.

**Section sources**
- [app/api/chat/support/route.ts:10-34](file://app\api\chat\support\route.ts#L10-L34)
- [lib/http/rate-limit.ts:82-126](file://lib\http\rate-limit.ts#L82-L126)
- [docs/SECURITY.md:53-63](file://docs\SECURITY.md#L53-L63)

### Customizing AI Responses and Integrating Additional Capabilities
- To change behavior, update the system prompt in the support service to refine tone, scope, and safety rules.
- Add additional providers by extending the provider resolution logic and adding corresponding environment variables.
- Extend deterministic fallback replies to cover more topics without relying on external providers.
- Adjust context bounding to balance relevance and cost.

[No sources needed since this section provides general guidance]

## Dependency Analysis
The AI support feature depends on the AI SDK for streaming and provider abstraction, environment configuration for secrets, and the rate limiter for protection.

```mermaid
graph LR
UI["Chat UI<br/>app/ai-support/page.tsx"] --> API["API Route<br/>app/api/chat/support/route.ts"]
API --> SVC["Support Service<br/>lib/services/support.service.ts"]
SVC --> GSDK["@ai-sdk/google"]
SVC --> OSDK["@ai-sdk/openai"]
API --> RL["Rate Limiter<br/>lib/http/rate-limit.ts"]
SVC --> ENV["Environment Config<br/>lib/config/env.ts"]
```

**Diagram sources**
- [app/ai-support/page.tsx:21-49](file://app\ai-support\page.tsx#L21-L49)
- [app/api/chat/support/route.ts:10-34](file://app\api\chat\support\route.ts#L10-L34)
- [lib/services/support.service.ts:113-191](file://lib\services\support.service.ts#L113-L191)
- [lib/http/rate-limit.ts:82-126](file://lib\http\rate-limit.ts#L82-L126)
- [lib/config/env.ts:63-68](file://lib\config\env.ts#L63-L68)

**Section sources**
- [app/ai-support/page.tsx:1-154](file://app\ai-support\page.tsx#L1-L154)
- [app/api/chat/support/route.ts:1-35](file://app\api\chat\support\route.ts#L1-L35)
- [lib/services/support.service.ts:1-192](file://lib\services\support.service.ts#L1-L192)
- [lib/http/rate-limit.ts:1-126](file://lib\http\rate-limit.ts#L1-L126)
- [lib/config/env.ts:1-85](file://lib\config\env.ts#L1-L85)

## Performance Considerations
- Bounding message history reduces token consumption and latency.
- Streaming text deltas provide immediate feedback and improve perceived performance.
- Distributed rate limiting via Redis scales better under load; the in-memory fallback ensures resilience.
- Avoid excessive retries on provider calls to prevent cascading delays.

[No sources needed since this section provides general guidance]

## Troubleshooting Guide
- If the chat shows an error banner, verify authentication and network connectivity to the API route.
- If responses fall back to local replies, confirm that at least one provider API key is configured and accessible.
- If rate limit errors occur, reduce request frequency or adjust limits in the API route and rate limiter configuration.
- For long-running streams, ensure the runtime allows sufficient duration and that clients handle SSE events correctly.

**Section sources**
- [app/ai-support/page.tsx:117-129](file://app\ai-support\page.tsx#L117-L129)
- [lib/services/support.service.ts:172-191](file://lib\services\support.service.ts#L172-L191)
- [lib/http/rate-limit.ts:82-126](file://lib\http\rate-limit.ts#L82-L126)

## Conclusion
The Unimarket AI support system combines a responsive chat interface with robust server-side streaming, provider abstraction, and resilient fallbacks. It enforces authentication and rate limiting, manages context efficiently, and offers clear paths for customization and expansion. With proper configuration of provider keys and optional Redis-backed rate limiting, it delivers reliable, secure, and performant AI assistance for students.

[No sources needed since this section summarizes without analyzing specific files]

## Appendices

### Related Streaming Endpoint
A separate conversation streaming endpoint demonstrates event-stream patterns, heartbeat pings, and cleanup on abort, useful for understanding SSE-based communication beyond AI support.

**Section sources**
- [app/api/chat/[id]/stream/route.ts:9-73](file://app\api\chat\[id]\stream\route.ts#L9-L73)