import { createUIMessageStreamResponse, type UIMessage } from "ai";
import { requireAuth } from "@/lib/auth/session";
import { ValidationError } from "@/lib/http/errors";
import { enforceRateLimitAsync } from "@/lib/http/rate-limit";
import { handleApiError } from "@/lib/http/response";
import { streamSupportResponse } from "@/lib/services/support.service";

export const maxDuration = 30;

export async function POST(req: Request) {
  try {
    const session = await requireAuth();

    await enforceRateLimitAsync(
      req,
      {
        namespace: "chat:ai-support",
        maxRequests: 20,
        windowMs: 10 * 60 * 1000,
      },
      String(session.userId)
    );

    const body = (await req.json().catch(() => null)) as { messages?: UIMessage[] } | null;
    if (!body || !Array.isArray(body.messages) || body.messages.length === 0) {
      throw new ValidationError("Se requiere al menos un mensaje");
    }

    const stream = streamSupportResponse(body.messages);
    return createUIMessageStreamResponse({ stream });
  } catch (error) {
    return handleApiError(error, "POST /api/chat/support");
  }
}
