import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { verifyEdgeJwt } from "@/lib/auth/edge-jwt";
import {
  applyNoStoreCacheHeaders,
  validateRequestAgainstCacheKeyInjection,
} from "@/lib/http/cache-guard";
import { isLoopbackHostname, validateApiCsrfAndCors } from "@/lib/http/origin";

const SESSION_COOKIE_NAME = "unimarket_token";

const PROTECTED_PREFIXES = [
  "/home",
  "/market/create",
  "/profile",
  "/chat",
  "/ai-support",
];

const AUTH_REDIRECT_PREFIXES = ["/auth/login", "/auth/register"];

export async function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const configuredAppUrl = process.env.NEXT_PUBLIC_APP_URL || process.env.APP_URL;

  // 0. Block Cache Key Injection / Web Cache Poisoning attempts early
  const cacheGuard = validateRequestAgainstCacheKeyInjection(req, configuredAppUrl);
  if (!cacheGuard.ok) {
    return NextResponse.json(
      { error: cacheGuard.reason, message: cacheGuard.reason, code: "BAD_REQUEST" },
      { status: 400 }
    );
  }

  // 1. Enforce HTTPS in production (outside loopback local testing)
  if (process.env.NODE_ENV === "production") {
    const forwardedProto = req.headers.get("x-forwarded-proto")?.split(",")[0]?.trim().toLowerCase();
    const host = (req.headers.get("x-forwarded-host") || req.headers.get("host") || req.nextUrl.host)
      .split(",")[0]
      .trim();
    const hostname = host.split(":")[0] || "";

    if (forwardedProto === "http" && !isLoopbackHostname(hostname)) {
      const httpsUrl = new URL(`https://${host}${pathname}${search}`);
      const redirectRes = NextResponse.redirect(httpsUrl, 308);
      applyNoStoreCacheHeaders(redirectRes.headers);
      return redirectRes;
    }
  }

  // 2. Enforce strict Origin / CSRF / CORS + no-store caching on API endpoints
  if (pathname.startsWith("/api/")) {
    const check = validateApiCsrfAndCors(req, configuredAppUrl);

    if (!check.ok) {
      const forbiddenRes = NextResponse.json(
        { error: check.reason, message: check.reason, code: "FORBIDDEN" },
        { status: 403 }
      );
      applyNoStoreCacheHeaders(forbiddenRes.headers);
      return forbiddenRes;
    }

    if (req.method === "OPTIONS") {
      const headers = new Headers();
      if (check.matchedOrigin) {
        headers.set("Access-Control-Allow-Origin", check.matchedOrigin);
        headers.set("Access-Control-Allow-Credentials", "true");
        headers.set("Access-Control-Allow-Methods", "GET, POST, PATCH, PUT, DELETE, OPTIONS");
        headers.set("Access-Control-Allow-Headers", "Content-Type");
        headers.set("Vary", "Origin");
      }
      applyNoStoreCacheHeaders(headers);
      return new NextResponse(null, { status: 204, headers });
    }

    const res = NextResponse.next();
    if (check.matchedOrigin) {
      res.headers.set("Access-Control-Allow-Origin", check.matchedOrigin);
      res.headers.set("Access-Control-Allow-Credentials", "true");
      res.headers.set("Vary", "Origin");
    }
    applyNoStoreCacheHeaders(res.headers, {
      preserveTransform: pathname.endsWith("/stream"),
    });
    return res;
  }

  // 3. Protect private UI pages and redirect authenticated users away from login/register
  const isProtected = PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
  const isAuthPage = AUTH_REDIRECT_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );

  if (!isProtected && !isAuthPage) {
    return NextResponse.next();
  }

  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const secret = process.env.JWT_SECRET;

  const session = token && secret ? await verifyEdgeJwt(token, secret) : null;

  if (isProtected && !session) {
    const loginUrl = new URL("/auth/login", req.url);
    const target = `${pathname}${search}`;
    if (target.startsWith("/") && !target.startsWith("//")) {
      loginUrl.searchParams.set("redirect", target);
    }
    const redirectRes = NextResponse.redirect(loginUrl);
    applyNoStoreCacheHeaders(redirectRes.headers);
    return redirectRes;
  }

  if (isAuthPage && session) {
    const redirectRes = NextResponse.redirect(new URL("/market", req.url));
    applyNoStoreCacheHeaders(redirectRes.headers);
    return redirectRes;
  }

  const pageRes = NextResponse.next();
  applyNoStoreCacheHeaders(pageRes.headers);
  return pageRes;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|icons/|sw.js|manifest.webmanifest).*)",
  ],
};
