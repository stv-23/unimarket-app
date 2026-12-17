import { requireAuth } from "@/lib/auth/session";
import { parseJsonBody } from "@/lib/http/request";
import { enforceRateLimitAsync } from "@/lib/http/rate-limit";
import { created, handleApiError, ok } from "@/lib/http/response";
import { createOrderSchema } from "@/lib/validation/order.schema";
import { createPurchaseOrder, listUserOrders } from "@/lib/services/order.service";

export async function GET() {
  try {
    const session = await requireAuth();
    const orders = await listUserOrders(session.userId);
    return ok(orders);
  } catch (error) {
    return handleApiError(error, "GET /api/orders");
  }
}

export async function POST(req: Request) {
  try {
    const session = await requireAuth();

    await enforceRateLimitAsync(
      req,
      {
        namespace: "orders:create",
        maxRequests: 10,
        windowMs: 10 * 60 * 1000,
      },
      String(session.userId)
    );

    const { productId } = await parseJsonBody(req, createOrderSchema);
    const order = await createPurchaseOrder(session.userId, productId);
    return created(order);
  } catch (error) {
    return handleApiError(error, "POST /api/orders");
  }
}
