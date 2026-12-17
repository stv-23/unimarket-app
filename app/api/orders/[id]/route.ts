import { requireAuth } from "@/lib/auth/session";
import { parsePositiveIntId } from "@/lib/http/request";
import { enforceRateLimitAsync } from "@/lib/http/rate-limit";
import { handleApiError, ok } from "@/lib/http/response";
import { cancelPurchaseOrder } from "@/lib/services/order.service";

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireAuth();

    await enforceRateLimitAsync(
      req,
      {
        namespace: "orders:cancel",
        maxRequests: 15,
        windowMs: 10 * 60 * 1000,
      },
      String(session.userId)
    );

    const { id } = await params;
    const orderId = parsePositiveIntId(id, "ID de reserva");
    const result = await cancelPurchaseOrder(orderId, session.userId);

    return ok({
      success: true,
      message: "Reserva cancelada. El producto vuelve a estar disponible.",
      ...result,
    });
  } catch (error) {
    return handleApiError(error, "DELETE /api/orders/[id]");
  }
}
