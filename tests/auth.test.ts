import { beforeAll, describe, expect, it } from "vitest";
import { signSessionToken, verifySessionToken } from "@/lib/auth/jwt";
import { verifyEdgeJwt } from "@/lib/auth/edge-jwt";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import {
  createEmailChallengeCookie,
  createEmailVerifiedCookie,
  generateOtpCode,
  verifyEmailChallengeToken,
  verifyEmailVerifiedToken,
} from "@/lib/auth/verification";

function extractCookieValue(setCookieHeader: string): string {
  const firstSegment = setCookieHeader.split(";")[0] ?? "";
  const eqIdx = firstSegment.indexOf("=");
  return decodeURIComponent(firstSegment.slice(eqIdx + 1));
}

describe("Auth & Crypto primitives", () => {
  const TEST_SECRET = "super-test-jwt-secret-with-plenty-of-entropy-123456";

  beforeAll(() => {
    process.env.JWT_SECRET = TEST_SECRET;
    process.env.JWT_EXPIRES_IN = "3600";
  });

  it("signs and verifies JWT identically across Node and Edge WebCrypto", async () => {
    const token = signSessionToken({ userId: 42, email: "ana@uni.edu" });

    const nodeSession = verifySessionToken(token);
    expect(nodeSession).toEqual({ userId: 42, email: "ana@uni.edu" });

    const edgeSession = await verifyEdgeJwt(token, TEST_SECRET);
    expect(edgeSession).toEqual({ sub: "42", email: "ana@uni.edu" });
  });

  it("rejects tampered JWT tokens", async () => {
    const token = signSessionToken({ userId: 7, email: "luis@uni.edu" });
    const parts = token.split(".");
    const tampered = `${parts[0]}.${parts[1]}.tamperedSignature`;

    expect(() => verifySessionToken(tampered)).toThrow();
    expect(await verifyEdgeJwt(tampered, TEST_SECRET)).toBeNull();
    expect(await verifyEdgeJwt(token, "wrong-secret")).toBeNull();
  });

  it("hashes and verifies passwords safely with bcrypt", async () => {
    const hash = await hashPassword("Campus2026!");
    expect(hash).not.toBe("Campus2026!");
    expect(await verifyPassword("Campus2026!", hash)).toBe(true);
    expect(await verifyPassword("WrongPassword1", hash)).toBe(false);
  });

  it("generates 6-digit OTPs and verifies signed HMAC challenge cookies", () => {
    const code = generateOtpCode();
    expect(code).toMatch(/^\d{6}$/);

    const challengeCookie = createEmailChallengeCookie("Ana@Uni.edu", code);
    const challengeToken = extractCookieValue(challengeCookie);

    expect(verifyEmailChallengeToken(challengeToken, "ana@uni.edu", code)).toBe(true);
    expect(verifyEmailChallengeToken(challengeToken, "ana@uni.edu", "000000")).toBe(false);
    expect(verifyEmailChallengeToken(challengeToken, "otro@uni.edu", code)).toBe(false);

    const verifiedCookie = createEmailVerifiedCookie("Ana@Uni.edu");
    const verifiedToken = extractCookieValue(verifiedCookie);
    expect(verifyEmailVerifiedToken(verifiedToken, "ana@uni.edu")).toBe(true);
    expect(verifyEmailVerifiedToken(verifiedToken, "otro@uni.edu")).toBe(false);
  });
});
