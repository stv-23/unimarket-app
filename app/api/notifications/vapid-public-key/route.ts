import { handleApiError, ok } from "@/lib/http/response";
import { getPublicVapidKey } from "@/lib/services/push.service";

export async function GET() {
  try {
    const publicKey = getPublicVapidKey();
    return ok({ publicKey });
  } catch (error) {
    return handleApiError(error, "GET /api/notifications/vapid-public-key");
  }
}
