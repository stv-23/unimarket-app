import jwt from "jsonwebtoken";
import { env } from "@/lib/config/env";
import type { JWTPayload } from "@/lib/types";

export const SESSION_COOKIE_NAME = "unimarket_token";

export interface SessionIdentity {
  userId: number;
  email: string;
}

/**
 * Signs a short-lived HS256 JWT session token for an authenticated user.
 */
export function signSessionToken(identity: SessionIdentity): string {
  return jwt.sign(
    { sub: String(identity.userId), email: identity.email },
    env.jwtSecret,
    {
      algorithm: "HS256",
      expiresIn: env.jwtExpiresInSeconds,
    }
  );
}

/**
 * Verifies an HS256 JWT session token and extracts the authenticated user identity.
 * Throws if invalid, expired, or malformed.
 */
export function verifySessionToken(token: string): SessionIdentity {
  const decoded = jwt.verify(token, env.jwtSecret, {
    algorithms: ["HS256"],
  }) as JWTPayload;

  if (!decoded || typeof decoded === "string" || !decoded.sub || !decoded.email) {
    throw new Error("Invalid session payload");
  }

  const userId = Number(decoded.sub);
  if (!Number.isSafeInteger(userId) || userId <= 0) {
    throw new Error("Invalid user subject in token");
  }

  return { userId, email: String(decoded.email) };
}
