import { requireAuth } from "@/lib/auth/session";
import { handleApiError, ok } from "@/lib/http/response";
import { getUserById } from "@/lib/services/user.service";

export async function GET() {
  try {
    const session = await requireAuth();
    const user = await getUserById(session.userId);
    return ok({ user });
  } catch (error) {
    return handleApiError(error, "GET /api/auth/me");
  }
}
