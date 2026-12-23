import { describe, expect, it } from "vitest";
import { parsePositiveIntId } from "@/lib/http/request";
import { buildRateKey, enforceRateLimit, getClientIp } from "@/lib/http/rate-limit";
import { RateLimitError, ValidationError } from "@/lib/http/errors";
import { extractCloudinaryPublicId } from "@/lib/services/media.service";

describe("HTTP & Media helpers", () => {
  it("parses strictly positive integer IDs and rejects invalid values", () => {
    expect(parsePositiveIntId("123")).toBe(123);
    expect(() => parsePositiveIntId("0")).toThrow(ValidationError);
    expect(() => parsePositiveIntId("-5")).toThrow(ValidationError);
    expect(() => parsePositiveIntId("12abc")).toThrow(ValidationError);
    expect(() => parsePositiveIntId("1.5")).toThrow(ValidationError);
  });

  it("enforces sliding-window rate limits per namespace and IP", () => {
    const req = new Request("http://localhost/api/test", {
      headers: { "x-forwarded-for": "203.0.113.42" },
    });
    const opts = {
      namespace: `test-rl-${Date.now()}`,
      maxRequests: 2,
      windowMs: 60_000,
    };

    expect(() => enforceRateLimit(req, opts)).not.toThrow();
    expect(() => enforceRateLimit(req, opts)).not.toThrow();
    expect(() => enforceRateLimit(req, opts)).toThrow(RateLimitError);
  });

  it("hashes rate-limit keys and rejects delimiter/cache-key injection in IP headers", () => {
    const spoofedReq = new Request("http://localhost/api/auth/login", {
      headers: { "x-forwarded-for": "1.2.3.4:admin@uni.edu*" },
    });
    expect(getClientIp(spoofedReq)).toBe("unknown");

    const keyA = buildRateKey(
      new Request("http://localhost/api/auth/login", { headers: { "x-real-ip": "10.0.0.1" } }),
      { namespace: "auth:login", maxRequests: 5, windowMs: 60_000 },
      "user@uni.edu"
    );
    const keyB = buildRateKey(
      new Request("http://localhost/api/auth/login", { headers: { "x-real-ip": "10.0.0.1" } }),
      { namespace: "auth", maxRequests: 5, windowMs: 60_000 },
      "login:10.0.0.1:user@uni.edu"
    );
    expect(keyA).not.toBe(keyB);
    expect(keyA).not.toContain("user@uni.edu");
  });

  it("extracts Cloudinary public IDs safely", () => {
    expect(
      extractCloudinaryPublicId(
        "https://res.cloudinary.com/mycloud/image/upload/v1700000123/unimarket/products/book.webp"
      )
    ).toBe("unimarket/products/book");

    expect(
      extractCloudinaryPublicId("https://res.cloudinary.com/mycloud/image/upload/avatar.png")
    ).toBe("avatar");

    expect(extractCloudinaryPublicId("https://example.com/image.png")).toBeNull();
    expect(extractCloudinaryPublicId(null)).toBeNull();
  });
});
