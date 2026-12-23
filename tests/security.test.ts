import { afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { validateApiCsrfAndCors } from "@/lib/http/origin";
import { proxy } from "@/proxy";
import { validateAndReadImageFile } from "@/lib/services/media.service";
import { ValidationError } from "@/lib/http/errors";

describe("Security Protections (CSRF, CORS, HTTPS, Auth Proxy, Uploads)", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("blocks cross-origin POST/PATCH/DELETE API calls (CSRF & CORS)", async () => {
    const evilPost = new NextRequest("https://unimarket.example.com/api/products", {
      method: "POST",
      headers: {
        host: "unimarket.example.com",
        origin: "https://attacker.evil",
      },
    });

    const csrfCheck = validateApiCsrfAndCors(evilPost, "https://unimarket.example.com");
    expect(csrfCheck.ok).toBe(false);

    const proxyRes = await proxy(evilPost);
    expect(proxyRes.status).toBe(403);

    const evilPreflight = new NextRequest("https://unimarket.example.com/api/products", {
      method: "OPTIONS",
      headers: {
        host: "unimarket.example.com",
        origin: "https://attacker.evil",
      },
    });
    const preflightRes = await proxy(evilPreflight);
    expect(preflightRes.status).toBe(403);
    expect(preflightRes.headers.get("access-control-allow-origin")).toBeNull();
  });

  it("blocks cross-site Sec-Fetch-Site mutations even without Origin header", () => {
    const crossSiteDelete = new Request("https://unimarket.example.com/api/orders/1", {
      method: "DELETE",
      headers: {
        host: "unimarket.example.com",
        "sec-fetch-site": "cross-site",
      },
    });

    const check = validateApiCsrfAndCors(crossSiteDelete, "https://unimarket.example.com");
    expect(check.ok).toBe(false);
  });

  it("allows same-origin API mutations and sets strict origin CORS header", async () => {
    const validPost = new NextRequest("https://unimarket.example.com/api/orders", {
      method: "POST",
      headers: {
        host: "unimarket.example.com",
        origin: "https://unimarket.example.com",
      },
    });

    const res = await proxy(validPost);
    expect(res.status).not.toBe(403);
    expect(res.headers.get("access-control-allow-origin")).toBe("https://unimarket.example.com");
    expect(res.headers.get("access-control-allow-origin")).not.toBe("*");
  });

  it("forces HTTPS redirect in production when request arrives over HTTP", async () => {
    vi.stubEnv("NODE_ENV", "production");

    const httpReq = new NextRequest("http://unimarket.example.com/market", {
      headers: {
        host: "unimarket.example.com",
        "x-forwarded-proto": "http",
      },
    });

    const res = await proxy(httpReq);
    expect(res.status).toBe(308);
    expect(res.headers.get("location")).toBe("https://unimarket.example.com/market");
  });

  it("redirects unauthenticated users away from protected routes", async () => {
    vi.stubEnv("JWT_SECRET", "test-secret-for-proxy-auth-check-32chars");

    for (const path of ["/profile", "/market/create", "/chat", "/ai-support"]) {
      const req = new NextRequest(`https://unimarket.example.com${path}`, {
        headers: { host: "unimarket.example.com" },
      });
      const res = await proxy(req);
      expect(res.status).toBe(307);
      expect(res.headers.get("location")).toContain("/auth/login");
    }
  });

  it("rejects spoofed non-image files (magic byte check) and oversized uploads", async () => {
    const fakePng = new File(
      [Buffer.from("<script>alert('xss')</script>")],
      "evil.png",
      { type: "image/png" }
    );
    await expect(validateAndReadImageFile(fakePng)).rejects.toThrow(ValidationError);

    const oversizedBuffer = Buffer.alloc(5 * 1024 * 1024 + 10);
    oversizedBuffer[0] = 0xff;
    oversizedBuffer[1] = 0xd8;
    oversizedBuffer[2] = 0xff;
    const hugeJpg = new File([oversizedBuffer], "huge.jpg", { type: "image/jpeg" });
    await expect(validateAndReadImageFile(hugeJpg)).rejects.toThrow(ValidationError);

    const validPngBytes = Buffer.from([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
    ]);
    const validPng = new File([validPngBytes], "ok.png", { type: "image/png" });
    await expect(validateAndReadImageFile(validPng)).resolves.toBeInstanceOf(Buffer);
  });

  it("blocks Cache Key Injection override headers and Host/X-Forwarded-Host mismatches", async () => {
    const overrideHeaderReq = new NextRequest("https://unimarket.example.com/market", {
      headers: {
        host: "unimarket.example.com",
        "x-original-url": "/admin/secret",
      },
    });
    expect((await proxy(overrideHeaderReq)).status).toBe(400);

    const methodOverrideReq = new NextRequest("https://unimarket.example.com/api/products", {
      method: "GET",
      headers: {
        host: "unimarket.example.com",
        "x-http-method-override": "DELETE",
      },
    });
    expect((await proxy(methodOverrideReq)).status).toBe(400);

    const poisonedHostReq = new NextRequest("https://unimarket.example.com/market", {
      headers: {
        host: "unimarket.example.com",
        "x-forwarded-host": "evil-cache-poison.com",
      },
    });
    expect((await proxy(poisonedHostReq)).status).toBe(400);

    const crlfQueryReq = new NextRequest(
      "https://unimarket.example.com/market?q=test%0d%0aSet-Cookie:pwn=1",
      {
        headers: { host: "unimarket.example.com" },
      }
    );
    expect((await proxy(crlfQueryReq)).status).toBe(400);
  });

  it("enforces strict no-store cache headers on API and authenticated responses", async () => {
    const apiReq = new NextRequest("https://unimarket.example.com/api/products", {
      method: "GET",
      headers: { host: "unimarket.example.com" },
    });
    const apiRes = await proxy(apiReq);
    expect(apiRes.headers.get("cache-control")).toContain("no-store");
    expect(apiRes.headers.get("cdn-cache-control")).toBe("no-store");
    expect(apiRes.headers.get("netlify-cdn-cache-control")).toBe("no-store");
    expect(apiRes.headers.get("vercel-cdn-cache-control")).toBe("no-store");
  });
});
