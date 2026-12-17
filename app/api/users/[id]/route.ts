import { parsePositiveIntId } from "@/lib/http/request";
import { handleApiError, ok } from "@/lib/http/response";
import { getPublicSellerProfile } from "@/lib/services/user.service";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const sellerId = parsePositiveIntId(id, "ID de usuario");
    const profile = await getPublicSellerProfile(sellerId);
    return ok(profile);
  } catch (error) {
    return handleApiError(error, "GET /api/users/[id]");
  }
}
