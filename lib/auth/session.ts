import { cookies } from "next/headers";
import { serialize } from "cookie";
import { env } from "@/lib/config/env";
import { UnauthorizedError } from "@/lib/http/errors";
import { SESSION_COOKIE_NAME, SessionIdentity, verifySessionToken } from "./jwt";

/**
 * Reads and verifies the current authenticated session from the HttpOnly cookie.
 * Returns `null` when unauthenticated or invalid.
 */
export async function getSession(): Promise<SessionIdentity | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    if (!token) return null;
    return verifySessionToken(token);
  } catch {
    return null;
  }
}

/**
 * Requires an authenticated session, throwing `UnauthorizedError` (HTTP 401) otherwise.
 */
export async function requireAuth(): Promise<SessionIdentity> {
  const session = await getSession();
  if (!session) {
    throw new UnauthorizedError("No autenticado");
  }
  return session;
}

/**
 * Builds the `Set-Cookie` header value for an authenticated session token.
 */
export function buildSessionCookie(token: string): string {
  return serialize(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: env.isProduction,
    sameSite: "lax",
    path: "/",
    maxAge: env.jwtExpiresInSeconds,
  });
}

/**
 * Builds the `Set-Cookie` header value that clears the session cookie immediately.
 */
export function buildClearedSessionCookie(): string {
  return serialize(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    secure: env.isProduction,
    sameSite: "lax",
    path: "/",
    expires: new Date(0),
    maxAge: 0,
  });
}
