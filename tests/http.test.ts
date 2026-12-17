import { describe, expect, it } from "vitest";
import { parsePositiveIntId } from "@/lib/http/request";
import { enforceRateLimit } from "@/lib/http/rate-limit";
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
