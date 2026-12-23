import { requireAuth } from "@/lib/auth/session";
import { parseJsonBody } from "@/lib/http/request";
import { enforceRateLimitAsync } from "@/lib/http/rate-limit";
import { handleApiError, ok } from "@/lib/http/response";
import { pushUnsubscribeSchema } from "@/lib/validation/notification.schema";
import { unsubscribeUserFromPush } from "@/lib/services/push.service";

export async function DELETE(req: Request) {
  try {
    const session = await requireAuth();

    await enforceRateLimitAsync(
      req,
      {
        namespace: "push:unsubscribe",
        maxRequests: 15,
        windowMs: 15 * 60 * 1000,
      },
      String(session.userId)
    );
    const { endpoint } = await parseJsonBody(req, pushUnsubscribeSchema);
    await unsubscribeUserFromPush(session.userId, endpoint);

    return ok({ message: "Suscripción eliminada correctamente" });
  } catch (error) {
    return handleApiError(error, "DELETE /api/notifications/unsubscribe");
  }
}
