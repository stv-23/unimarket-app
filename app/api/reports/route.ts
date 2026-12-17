import { requireAuth } from "@/lib/auth/session";
import { parseJsonBody } from "@/lib/http/request";
import { enforceRateLimitAsync } from "@/lib/http/rate-limit";
import { created, handleApiError } from "@/lib/http/response";
import { createReportSchema } from "@/lib/validation/order.schema";
import { getProductById } from "@/lib/services/product.service";
import { sendListingReportEmail } from "@/lib/services/email.service";

export async function POST(req: Request) {
  try {
    const session = await requireAuth();

    await enforceRateLimitAsync(
      req,
      {
        namespace: "reports:create",
        maxRequests: 5,
        windowMs: 15 * 60 * 1000,
      },
      String(session.userId)
    );

    const body = await parseJsonBody(req, createReportSchema);
    const product = await getProductById(body.productId);

    await sendListingReportEmail({
      reporterUserId: session.userId,
      reporterEmail: session.email,
      productId: product.id,
      productTitle: product.title,
      reason: body.reason,
      details: body.details,
    });

    return created({
      success: true,
      message: "Reporte recibido. Nuestro equipo revisará esta publicación.",
    });
  } catch (error) {
    return handleApiError(error, "POST /api/reports");
  }
}
