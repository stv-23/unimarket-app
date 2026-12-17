import { requireAuth } from "@/lib/auth/session";
import { parsePositiveIntId } from "@/lib/http/request";
import { handleApiError, ok } from "@/lib/http/response";
import { markConversationAsRead } from "@/lib/services/chat.service";

export async function PATCH(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireAuth();
    const { id } = await params;
    const conversationId = parsePositiveIntId(id, "ID de conversación");

    await markConversationAsRead(conversationId, session.userId);
    return ok({ success: true });
  } catch (error) {
    return handleApiError(error, "PATCH /api/chat/[id]/read");
  }
}
