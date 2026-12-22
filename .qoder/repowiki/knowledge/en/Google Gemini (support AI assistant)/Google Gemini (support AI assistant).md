---
kind: external_dependency
name: Google Gemini (support AI assistant)
slug: google-gemini
category: external_dependency
category_hints:
    - vendor_identity
scope:
    - '**'
---

### Identity + role
- Primary LLM provider for the support chat assistant, using the `@ai-sdk/google` adapter and model `gemini-2.5-flash`. Key is `GEMINI_API_KEY`.

### Integration shape
- `POST /api/chat/support` streams responses via Vercel AI SDK (`ai` package) over SSE. If the key is missing or the call fails, the code falls back to a local response path.

### Stable notes
- Verify exact model name and streaming API against official Google AI / Vercel AI SDK docs.