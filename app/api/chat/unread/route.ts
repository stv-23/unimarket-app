import { requireAuth } from "@/lib/auth/session";
import { handleApiError, ok } from "@/lib/http/response";
import { getUnreadMessageCount } from "@/lib/services/chat.service";

export async function GET() {
  try {
    const session = await requireAuth();
    const unreadCount = await getUnreadMessageCount(session.userId);
    return ok({ unreadCount });
  } catch (error) {
    return handleApiError(error, "GET /api/chat/unread");
  }
}
