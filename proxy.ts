import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { verifyEdgeJwt } from "@/lib/auth/edge-jwt";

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
    return NextResponse.redirect(loginUrl);
  }

  if (isAuthPage && session) {
    return NextResponse.redirect(new URL("/market", req.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/home/:path*",
    "/market/create",
    "/profile/:path*",
    "/chat/:path*",
    "/ai-support/:path*",
    "/auth/login",
    "/auth/register",
  ],
};
