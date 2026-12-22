---
kind: external_dependency
name: OpenAI (secondary AI fallback)
slug: openai
category: external_dependency
category_hints:
    - vendor_identity
scope:
    - '**'
---

### Identity + role
- Optional secondary LLM provider behind `@ai-sdk/openai`, keyed by `OPENAI_API_KEY`. Used as a backup when the Gemini path is unavailable.

### Integration shape
- Same `/api/chat/support` SSE endpoint; the fallback branch selects the OpenAI adapter if available.

### Stable notes
- Verify exact model selection and streaming behavior against official OpenAI / Vercel AI SDK docs.