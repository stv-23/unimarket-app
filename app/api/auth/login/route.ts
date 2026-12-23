import { parseJsonBody } from "@/lib/http/request";
import { enforceRateLimitAsync } from "@/lib/http/rate-limit";
import { handleApiError, ok } from "@/lib/http/response";
import { buildSessionCookie } from "@/lib/auth/session";
import { loginSchema } from "@/lib/validation/auth.schema";
import { authenticateUser } from "@/lib/services/auth.service";

export async function POST(req: Request) {
  try {
    await enforceRateLimitAsync(req, {
      namespace: "auth:login:ip",
      maxRequests: 10,
      windowMs: 15 * 60 * 1000,
    });

    const { email, password } = await parseJsonBody(req, loginSchema);

    await enforceRateLimitAsync(
      req,
      {
        namespace: "auth:login:account",
        maxRequests: 8,
        windowMs: 15 * 60 * 1000,
      },
      email
    );

    const { user, token } = await authenticateUser(email, password);

    return ok({ success: true, user }, 200, {
      "Set-Cookie": buildSessionCookie(token),
    });
  } catch (error) {
    return handleApiError(error, "POST /api/auth/login");
  }
}
