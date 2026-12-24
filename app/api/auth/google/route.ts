import crypto from "crypto";
import { NextResponse } from "next/server";
import { env } from "@/lib/config/env";
import { enforceRateLimitAsync } from "@/lib/http/rate-limit";
import { RateLimitError } from "@/lib/http/errors";
import {
  GOOGLE_NEXT_COOKIE,
  GOOGLE_OAUTH_COOKIE_PATH,
  GOOGLE_STATE_COOKIE,
  buildGoogleAuthUrl,
  buildGoogleRedirectUri,
  sanitizeRedirectPath,
} from "@/lib/auth/google";

const STATE_TTL_SECONDS = 10 * 60;

export async function GET(req: Request) {
  const requestUrl = new URL(req.url);

  const redirectToLoginError = (code: string) => {
    const loginUrl = new URL("/auth/login", requestUrl.origin);
    loginUrl.searchParams.set("error", code);
    const res = NextResponse.redirect(loginUrl, 303);
    res.headers.set("Cache-Control", "no-store");
    return res;
  };

  const google = env.googleAuth;
  if (!google.isConfigured) {
    return redirectToLoginError("google_unavailable");
  }

  try {
    await enforceRateLimitAsync(req, {
      namespace: "auth:google:start",
      maxRequests: 20,
      windowMs: 15 * 60 * 1000,
    });
  } catch (error) {
    if (error instanceof RateLimitError) {
      return redirectToLoginError("google_rate_limited");
    }
    throw error;
  }

  const state = crypto.randomBytes(24).toString("hex");
  const redirectTarget = sanitizeRedirectPath(requestUrl.searchParams.get("redirect"));
  const authUrl = buildGoogleAuthUrl({
    state,
    redirectUri: buildGoogleRedirectUri(),
    clientId: google.clientId,
  });

  const res = NextResponse.redirect(authUrl, 302);
  const cookieOptions = {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: env.isProduction,
    path: GOOGLE_OAUTH_COOKIE_PATH,
    maxAge: STATE_TTL_SECONDS,
  };
  res.cookies.set(GOOGLE_STATE_COOKIE, state, cookieOptions);
  res.cookies.set(GOOGLE_NEXT_COOKIE, redirectTarget, cookieOptions);
  res.headers.set("Cache-Control", "no-store");
  return res;
}
