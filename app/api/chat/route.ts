import { requireAuth } from "@/lib/auth/session";
import { parseJsonBody } from "@/lib/http/request";
import { enforceRateLimitAsync } from "@/lib/http/rate-limit";
import { handleApiError, ok } from "@/lib/http/response";
import { createConversationSchema } from "@/lib/validation/chat.schema";
import { getOrCreateConversation, listUserConversations } from "@/lib/services/chat.service";

export async function GET() {
  try {
    const session = await requireAuth();
    const conversations = await listUserConversations(session.userId);
    return ok(conversations);
  } catch (error) {
    return handleApiError(error, "GET /api/chat");
  }
}

export async function POST(req: Request) {
  try {
    const session = await requireAuth();

    await enforceRateLimitAsync(
      req,
      {
        namespace: "chat:create",
        maxRequests: 25,
        windowMs: 10 * 60 * 1000,
      },
      String(session.userId)
    );
    const { otherUserId } = await parseJsonBody(req, createConversationSchema);
    const conversation = await getOrCreateConversation(session.userId, otherUserId);
    return ok(conversation);
  } catch (error) {
    return handleApiError(error, "POST /api/chat");
  }
}
