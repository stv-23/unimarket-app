import crypto from "crypto";
import jwt from "jsonwebtoken";
import { serialize } from "cookie";
import { env } from "@/lib/config/env";

export const EMAIL_CHALLENGE_COOKIE = "unimarket_email_challenge";
export const EMAIL_VERIFIED_COOKIE = "unimarket_email_verified";

const CHALLENGE_TTL_SECONDS = 10 * 60; // 10 minutes
const VERIFIED_TTL_SECONDS = 30 * 60; // 30 minutes

interface EmailChallengePayload {
  purpose: "email_challenge";
  email: string;
  codeHash: string;
}

interface EmailVerifiedPayload {
  purpose: "email_verified";
  email: string;
}

/**
 * Generates a cryptographically secure 6-digit OTP code.
 */
export function generateOtpCode(): string {
  return crypto.randomInt(100000, 1000000).toString();
}

function hashOtp(email: string, code: string): string {
  return crypto
    .createHmac("sha256", env.jwtSecret)
    .update(`${email.toLowerCase().trim()}:${code.trim()}`)
    .digest("hex");
}

/**
 * Creates a signed, HttpOnly challenge cookie containing the HMAC hash of the OTP code.
 * The raw code is never stored on the client or exposed to JavaScript.
 */
export function createEmailChallengeCookie(email: string, code: string): string {
  const normalizedEmail = email.toLowerCase().trim();
  const token = jwt.sign(
    {
      purpose: "email_challenge",
      email: normalizedEmail,
      codeHash: hashOtp(normalizedEmail, code),
    } satisfies EmailChallengePayload,
    env.jwtSecret,
    { algorithm: "HS256", expiresIn: CHALLENGE_TTL_SECONDS }
  );

  return serialize(EMAIL_CHALLENGE_COOKIE, token, {
    httpOnly: true,
    secure: env.isProduction,
    sameSite: "lax",
    path: "/",
    maxAge: CHALLENGE_TTL_SECONDS,
  });
}

/**
 * Validates a user-submitted 6-digit code against the signed challenge cookie in constant time.
 */
export function verifyEmailChallengeToken(token: string, email: string, code: string): boolean {
  try {
    const decoded = jwt.verify(token, env.jwtSecret, {
      algorithms: ["HS256"],
    }) as Partial<EmailChallengePayload>;

    if (decoded.purpose !== "email_challenge" || !decoded.email || !decoded.codeHash) {
      return false;
    }

    const normalizedEmail = email.toLowerCase().trim();
    if (decoded.email !== normalizedEmail) {
      return false;
    }

    const expectedHash = Buffer.from(decoded.codeHash, "hex");
    const providedHash = Buffer.from(hashOtp(normalizedEmail, code), "hex");

    if (expectedHash.length !== providedHash.length) {
      return false;
    }

    return crypto.timingSafeEqual(expectedHash, providedHash);
  } catch {
    return false;
  }
}

/**
 * Creates a signed proof cookie confirming that `email` completed OTP verification.
 */
export function createEmailVerifiedCookie(email: string): string {
  const normalizedEmail = email.toLowerCase().trim();
  const token = jwt.sign(
    {
      purpose: "email_verified",
      email: normalizedEmail,
    } satisfies EmailVerifiedPayload,
    env.jwtSecret,
    { algorithm: "HS256", expiresIn: VERIFIED_TTL_SECONDS }
  );

  return serialize(EMAIL_VERIFIED_COOKIE, token, {
    httpOnly: true,
    secure: env.isProduction,
    sameSite: "lax",
    path: "/",
    maxAge: VERIFIED_TTL_SECONDS,
  });
}

export function clearCookieHeader(name: string): string {
  return serialize(name, "", {
    httpOnly: true,
    secure: env.isProduction,
    sameSite: "lax",
    path: "/",
    expires: new Date(0),
    maxAge: 0,
  });
}

/**
 * Verifies the `EMAIL_VERIFIED_COOKIE` JWT against the expected email address.
 */
export function verifyEmailVerifiedToken(token: string, email: string): boolean {
  try {
    const decoded = jwt.verify(token, env.jwtSecret, {
      algorithms: ["HS256"],
    }) as Partial<EmailVerifiedPayload>;

    if (decoded.purpose !== "email_verified" || !decoded.email) {
      return false;
    }

    return decoded.email === email.toLowerCase().trim();
  } catch {
    return false;
  }
}
