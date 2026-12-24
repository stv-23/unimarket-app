/**
 * Google OAuth 2.0 (Authorization Code flow) helpers for "Continuar con Google".
 */

import { env } from "@/lib/config/env";

export const GOOGLE_AUTH_ENDPOINT = "https://accounts.google.com/o/oauth2/v2/auth";
export const GOOGLE_TOKEN_ENDPOINT = "https://oauth2.googleapis.com/token";
export const GOOGLE_USERINFO_ENDPOINT = "https://openidconnect.googleapis.com/v1/userinfo";

export const GOOGLE_STATE_COOKIE = "unimarket_google_state";
export const GOOGLE_NEXT_COOKIE = "unimarket_google_next";
/** Path limited to the OAuth endpoints so the transient cookies are not sent elsewhere. */
export const GOOGLE_OAUTH_COOKIE_PATH = "/api/auth/google";

export interface GoogleProfile {
  sub: string;
  email: string;
  emailVerified: boolean;
  name?: string;
}

export interface GoogleAuthUrlParams {
  state: string;
  redirectUri: string;
  clientId: string;
}

/**
 * The redirect URI must match one of the Authorized redirect URIs registered in the
 * Google Cloud OAuth client, so it is derived from the configured public app URL.
 */
export function buildGoogleRedirectUri(): string {
  return `${env.appUrl.replace(/\/$/, "")}/api/auth/google/callback`;
}

/**
 * Builds the Google consent screen URL. Only requests non-sensitive identity scopes.
 */
export function buildGoogleAuthUrl(params: GoogleAuthUrlParams): string {
  const url = new URL(GOOGLE_AUTH_ENDPOINT);
  url.searchParams.set("client_id", params.clientId);
  url.searchParams.set("redirect_uri", params.redirectUri);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", "openid email profile");
  url.searchParams.set("state", params.state);
  url.searchParams.set("prompt", "select_account");
  return url.toString();
}

/**
 * Restricts post-login redirects to internal, single-slash paths to prevent open redirects.
 */
export function sanitizeRedirectPath(target: string | null | undefined, fallback = "/market"): string {
  if (!target) return fallback;
  if (!target.startsWith("/") || target.startsWith("//")) return fallback;
  if (target.includes("\\") || target.startsWith("/api/")) return fallback;
  if (/[\u0000-\u001f\u007f]/.test(target)) return fallback;
  return target;
}

interface GoogleTokenResponse {
  access_token?: string;
  error?: string;
  error_description?: string;
}

/**
 * Exchanges the authorization code for an access token using the client secret (server-side only).
 */
export async function exchangeGoogleCode(params: {
  code: string;
  redirectUri: string;
  clientId: string;
  clientSecret: string;
}): Promise<string> {
  const res = await fetch(GOOGLE_TOKEN_ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code: params.code,
      client_id: params.clientId,
      client_secret: params.clientSecret,
      redirect_uri: params.redirectUri,
      grant_type: "authorization_code",
    }),
    cache: "no-store",
  });

  const data = (await res.json().catch(() => null)) as GoogleTokenResponse | null;
  if (!res.ok || !data?.access_token) {
    throw new Error(
      `Google token exchange failed (${res.status}): ${data?.error ?? "unknown"} ${data?.error_description ?? ""}`.trim()
    );
  }
  return data.access_token;
}

/**
 * Fetches the authenticated Google profile (OpenID Connect userinfo endpoint).
 */
export async function fetchGoogleProfile(accessToken: string): Promise<GoogleProfile> {
  const res = await fetch(GOOGLE_USERINFO_ENDPOINT, {
    headers: { Authorization: `Bearer ${accessToken}` },
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error(`Google userinfo request failed (${res.status})`);
  }

  const data = (await res.json()) as {
    sub?: string;
    email?: string;
    email_verified?: boolean;
    name?: string;
  };

  if (!data.sub || !data.email) {
    throw new Error("Google profile is missing required fields");
  }

  return {
    sub: data.sub,
    email: data.email,
    emailVerified: data.email_verified === true,
    name: data.name,
  };
}
