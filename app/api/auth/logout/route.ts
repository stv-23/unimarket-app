import { buildClearedSessionCookie } from "@/lib/auth/session";
import { ok } from "@/lib/http/response";

export async function POST() {
  return ok({ success: true }, 200, {
    "Set-Cookie": buildClearedSessionCookie(),
  });
}
