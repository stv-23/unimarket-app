import { requireAuth } from "@/lib/auth/session";
import { parseJsonBody } from "@/lib/http/request";
import { handleApiError, ok } from "@/lib/http/response";
import { updateProfileSchema } from "@/lib/validation/user.schema";
import { updateUserProfile } from "@/lib/services/user.service";

export async function PATCH(req: Request) {
  try {
    const session = await requireAuth();
    const body = await parseJsonBody(req, updateProfileSchema);

    const user = await updateUserProfile(session.userId, {
      name: body.name,
      bio: body.bio,
      university: body.university,
      birthDate: body.birthDate,
      profilePicture: body.profilePicture,
    });

    return ok({ user });
  } catch (error) {
    return handleApiError(error, "PATCH /api/user/update");
  }
}
