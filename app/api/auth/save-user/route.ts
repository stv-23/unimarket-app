import { cookies } from "next/headers";
import { parseJsonBody } from "@/lib/http/request";
import { enforceRateLimitAsync } from "@/lib/http/rate-limit";
import { created, handleApiError } from "@/lib/http/response";
import { ValidationError } from "@/lib/http/errors";
import { env } from "@/lib/config/env";
import {
  EMAIL_VERIFIED_COOKIE,
  clearCookieHeader,
  verifyEmailVerifiedToken,
} from "@/lib/auth/verification";
import { buildSessionCookie } from "@/lib/auth/session";
import { registerSchema } from "@/lib/validation/auth.schema";
import { registerUser } from "@/lib/services/auth.service";

export async function POST(req: Request) {
  try {
    await enforceRateLimitAsync(req, {
      namespace: "auth:register",
      maxRequests: 5,
      windowMs: 15 * 60 * 1000,
    });

    const body = await parseJsonBody(req, registerSchema);

    if (env.requireEmailVerification) {
      const cookieStore = await cookies();
      const verifiedToken = cookieStore.get(EMAIL_VERIFIED_COOKIE)?.value;
      if (!verifiedToken || !verifyEmailVerifiedToken(verifiedToken, body.email)) {
        throw new ValidationError("Debes verificar tu correo electrónico antes de registrarte");
      }
    }

    const { user, token } = await registerUser({
      name: body.name,
      email: body.email,
      password: body.password,
      university: body.university,
    });

    const res = created({ success: true, user });
    res.headers.append("Set-Cookie", buildSessionCookie(token));
    if (env.requireEmailVerification) {
      res.headers.append("Set-Cookie", clearCookieHeader(EMAIL_VERIFIED_COOKIE));
    }
    return res;
  } catch (error) {
    return handleApiError(error, "POST /api/auth/save-user");
  }
}
