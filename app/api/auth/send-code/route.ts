import { parseJsonBody } from "@/lib/http/request";
import { enforceRateLimit } from "@/lib/http/rate-limit";
import { handleApiError, ok } from "@/lib/http/response";
import { sendVerificationCodeSchema } from "@/lib/validation/auth.schema";
import { createEmailChallengeCookie, generateOtpCode } from "@/lib/auth/verification";
import { sendVerificationCodeEmail } from "@/lib/services/email.service";

export async function POST(req: Request) {
  try {
    enforceRateLimit(req, {
      namespace: "auth:send-code",
      maxRequests: 5,
      windowMs: 15 * 60 * 1000,
    });

    const { email } = await parseJsonBody(req, sendVerificationCodeSchema);
    const code = generateOtpCode();

    await sendVerificationCodeEmail(email, code);

    return ok(
      { success: true, message: "Código enviado a tu correo" },
      200,
      { "Set-Cookie": createEmailChallengeCookie(email, code) }
    );
  } catch (error) {
    return handleApiError(error, "POST /api/auth/send-code");
  }
}
