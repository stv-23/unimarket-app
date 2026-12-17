import { parseJsonBody } from "@/lib/http/request";
import { enforceRateLimitAsync } from "@/lib/http/rate-limit";
import { handleApiError, ok } from "@/lib/http/response";
import { forgotPasswordSchema } from "@/lib/validation/auth.schema";
import { requestPasswordReset } from "@/lib/services/auth.service";

export async function POST(req: Request) {
  try {
    await enforceRateLimitAsync(req, {
      namespace: "auth:forgot-password",
      maxRequests: 5,
      windowMs: 15 * 60 * 1000,
    });

    const { email } = await parseJsonBody(req, forgotPasswordSchema);
    const origin = req.headers.get("origin") ?? undefined;
    await requestPasswordReset(email, origin);

    return ok({
      message: "Si el correo existe, recibirás un enlace para restablecer tu contraseña.",
    });
  } catch (error) {
    return handleApiError(error, "POST /api/auth/forgot-password");
  }
}
