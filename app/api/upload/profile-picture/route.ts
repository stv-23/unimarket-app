import { requireAuth } from "@/lib/auth/session";
import { enforceRateLimitAsync } from "@/lib/http/rate-limit";
import { handleApiError, ok } from "@/lib/http/response";
import { uploadProfilePicture } from "@/lib/services/media.service";

export async function POST(req: Request) {
  try {
    const session = await requireAuth();

    await enforceRateLimitAsync(
      req,
      {
        namespace: "upload:profile-picture",
        maxRequests: 10,
        windowMs: 15 * 60 * 1000,
      },
      String(session.userId)
    );
    const formData = await req.formData();
    const imageEntry = formData.get("image");
    const imageFile = imageEntry instanceof File ? imageEntry : null;

    const url = await uploadProfilePicture(imageFile);
    return ok({ url });
  } catch (error) {
    return handleApiError(error, "POST /api/upload/profile-picture");
  }
}
