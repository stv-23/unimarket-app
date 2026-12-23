import { requireAuth } from "@/lib/auth/session";
import { parseJsonBody, parsePositiveIntId } from "@/lib/http/request";
import { enforceRateLimitAsync } from "@/lib/http/rate-limit";
import { created, handleApiError, ok } from "@/lib/http/response";
import { sendMessageSchema } from "@/lib/validation/chat.schema";
import { getConversationMessages, sendMessageToConversation } from "@/lib/services/chat.service";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireAuth();
    const { id } = await params;
    const conversationId = parsePositiveIntId(id, "ID de conversación");

    const messages = await getConversationMessages(conversationId, session.userId);
    return ok(messages);
  } catch (error) {
    return handleApiError(error, "GET /api/chat/[id]");
  }
}

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireAuth();

    await enforceRateLimitAsync(
      req,
      {
        namespace: "chat:send",
        maxRequests: 60,
        windowMs: 60 * 1000,
      },
      String(session.userId)
    );

    const { id } = await params;
    const conversationId = parsePositiveIntId(id, "ID de conversación");
    const { content } = await parseJsonBody(req, sendMessageSchema);

    const message = await sendMessageToConversation(conversationId, session.userId, content);
    return created(message);
  } catch (error) {
    return handleApiError(error, "POST /api/chat/[id]");
  }
}
