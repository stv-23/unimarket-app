import { cookies } from "next/headers";
import { parseJsonBody } from "@/lib/http/request";
import { enforceRateLimitAsync } from "@/lib/http/rate-limit";
import { handleApiError, ok } from "@/lib/http/response";
import { ValidationError } from "@/lib/http/errors";
import { verifyCodeSchema } from "@/lib/validation/auth.schema";
import {
  EMAIL_CHALLENGE_COOKIE,
  clearCookieHeader,
  createEmailVerifiedCookie,
  verifyEmailChallengeToken,
} from "@/lib/auth/verification";

export async function POST(req: Request) {
  try {
    await enforceRateLimitAsync(req, {
      namespace: "auth:verify-code:ip",
      maxRequests: 10,
      windowMs: 15 * 60 * 1000,
    });

    const { email, code } = await parseJsonBody(req, verifyCodeSchema);

    await enforceRateLimitAsync(
      req,
      {
        namespace: "auth:verify-code:email",
        maxRequests: 10,
        windowMs: 15 * 60 * 1000,
      },
      email
    );
    const cookieStore = await cookies();
    const challengeToken = cookieStore.get(EMAIL_CHALLENGE_COOKIE)?.value;

    if (!challengeToken || !verifyEmailChallengeToken(challengeToken, email, code)) {
      throw new ValidationError("Código inválido o expirado");
    }

    const res = ok({ ok: true, message: "Correo verificado correctamente" });
    res.headers.append("Set-Cookie", clearCookieHeader(EMAIL_CHALLENGE_COOKIE));
    res.headers.append("Set-Cookie", createEmailVerifiedCookie(email));
    return res;
  } catch (error) {
    return handleApiError(error, "POST /api/auth/verify-code");
  }
}
