import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { env } from "@/lib/config/env";
import { buildSessionCookie } from "@/lib/auth/session";
import {
  GOOGLE_NEXT_COOKIE,
  GOOGLE_OAUTH_COOKIE_PATH,
  GOOGLE_STATE_COOKIE,
  buildGoogleRedirectUri,
  exchangeGoogleCode,
  fetchGoogleProfile,
  sanitizeRedirectPath,
} from "@/lib/auth/google";
import { loginWithGoogleAccount } from "@/lib/services/auth.service";

function clearOAuthCookies(res: NextResponse): void {
  for (const name of [GOOGLE_STATE_COOKIE, GOOGLE_NEXT_COOKIE]) {
    res.cookies.set(name, "", {
      httpOnly: true,
      sameSite: "lax",
      secure: env.isProduction,
      path: GOOGLE_OAUTH_COOKIE_PATH,
      maxAge: 0,
    });
  }
}

export async function GET(req: Request) {
  const requestUrl = new URL(req.url);
  const cookieStore = await cookies();
  const nextPath = sanitizeRedirectPath(cookieStore.get(GOOGLE_NEXT_COOKIE)?.value);

  const fail = (errorCode: string) => {
    const loginUrl = new URL("/auth/login", requestUrl.origin);
    loginUrl.searchParams.set("error", errorCode);
    const res = NextResponse.redirect(loginUrl, 303);
    clearOAuthCookies(res);
    res.headers.set("Cache-Control", "no-store");
    return res;
  };

  // CSRF defense: the state returned by Google must match the httpOnly cookie set at start.
  const providedState = requestUrl.searchParams.get("state");
  const expectedState = cookieStore.get(GOOGLE_STATE_COOKIE)?.value;
  if (!providedState || !expectedState || providedState !== expectedState) {
    return fail("google_state");
  }

  if (requestUrl.searchParams.get("error")) {
    return fail("google_cancelled");
  }

  const code = requestUrl.searchParams.get("code");
  if (!code) {
    return fail("google_failed");
  }

  const google = env.googleAuth;
  if (!google.isConfigured) {
    return fail("google_unavailable");
  }

  try {
    const accessToken = await exchangeGoogleCode({
      code,
      redirectUri: buildGoogleRedirectUri(),
      clientId: google.clientId,
      clientSecret: google.clientSecret,
    });
    const profile = await fetchGoogleProfile(accessToken);
    if (!profile.emailVerified) {
      return fail("google_unverified_email");
    }

    const { token } = await loginWithGoogleAccount({
      googleId: profile.sub,
      email: profile.email,
      name: profile.name,
    });

    const res = NextResponse.redirect(new URL(nextPath, requestUrl.origin), 303);
    clearOAuthCookies(res);
    res.headers.append("Set-Cookie", buildSessionCookie(token));
    res.headers.set("Cache-Control", "no-store");
    return res;
  } catch (error) {
    console.error("Google OAuth callback failed:", error);
    return fail("google_failed");
  }
}
