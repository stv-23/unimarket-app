import { requireAuth } from "@/lib/auth/session";
import { parseJsonBody } from "@/lib/http/request";
import { handleApiError, ok } from "@/lib/http/response";
import { pushSubscribeSchema } from "@/lib/validation/notification.schema";
import { subscribeUserToPush } from "@/lib/services/push.service";

export async function POST(req: Request) {
  try {
    const session = await requireAuth();
    const { subscription } = await parseJsonBody(req, pushSubscribeSchema);
    const result = await subscribeUserToPush(session.userId, subscription);

    return ok({
      message:
        result.status === "created"
          ? "Suscripción registrada correctamente"
          : "Suscripción actualizada correctamente",
    });
  } catch (error) {
    return handleApiError(error, "POST /api/notifications/subscribe");
  }
}
