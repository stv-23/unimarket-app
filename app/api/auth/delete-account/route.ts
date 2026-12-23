import { parseJsonBody } from "@/lib/http/request";
import { enforceRateLimitAsync } from "@/lib/http/rate-limit";
import { handleApiError, ok } from "@/lib/http/response";
import { buildClearedSessionCookie, requireAuth } from "@/lib/auth/session";
import { deleteAccountSchema } from "@/lib/validation/auth.schema";
import { deleteUserAccount } from "@/lib/services/auth.service";

export async function POST(req: Request) {
  try {
    const session = await requireAuth();

    await enforceRateLimitAsync(
      req,
      {
        namespace: "auth:delete-account",
        maxRequests: 5,
        windowMs: 15 * 60 * 1000,
      },
      String(session.userId)
    );

    const { password } = await parseJsonBody(req, deleteAccountSchema);

    await deleteUserAccount(session.userId, password);

    return ok(
      { success: true, message: "Cuenta eliminada exitosamente" },
      200,
      { "Set-Cookie": buildClearedSessionCookie() }
    );
  } catch (error) {
    return handleApiError(error, "POST /api/auth/delete-account");
  }
}
