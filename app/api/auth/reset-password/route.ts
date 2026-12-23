import { parseJsonBody } from "@/lib/http/request";
import { enforceRateLimitAsync } from "@/lib/http/rate-limit";
import { handleApiError, ok } from "@/lib/http/response";
import { resetPasswordSchema } from "@/lib/validation/auth.schema";
import { resetPasswordWithToken } from "@/lib/services/auth.service";

export async function POST(req: Request) {
  try {
    await enforceRateLimitAsync(req, {
      namespace: "auth:reset-password",
      maxRequests: 5,
      windowMs: 15 * 60 * 1000,
    });

    const { token, password } = await parseJsonBody(req, resetPasswordSchema);
    await resetPasswordWithToken(token, password);

    return ok({ message: "Contraseña actualizada correctamente" });
  } catch (error) {
    return handleApiError(error, "POST /api/auth/reset-password");
  }
}
