/**
 * Defenses against Web Cache Poisoning and Cache Key Injection attacks:
 * - Rejects unkeyed URL/method override headers (`X-Original-URL`, `X-Rewrite-URL`, `X-HTTP-Method-Override`).
 * - Validates `Host` and `X-Forwarded-Host` consistency and character safety.
 * - Rejects CRLF (`%0d`/`%0a`), null bytes (`%00`), and backslash path traversal/key-confusion sequences.
 * - Enforces strict `no-store` / `CDN-Cache-Control` headers on dynamic/API responses.
 */

const FORBIDDEN_OVERRIDE_HEADERS = [
  "x-original-url",
  "x-rewrite-url",
  "x-http-method-override",
  "x-method-override",
  "x-http-method",
] as const;

const SAFE_HOST_REGEX = /^[a-zA-Z0-9.-]+(:\d{1,5})?$/;
const UNSAFE_RAW_CONTROL_REGEX = /[\r\n\0]/;
const UNSAFE_ENCODED_CONTROL_REGEX = /%0[ad0]/i;

export function isValidHostHeader(host: string): boolean {
  const trimmed = host.trim();
  if (!trimmed || trimmed.length > 253) return false;
  if (trimmed.startsWith(".") || trimmed.includes("..")) return false;
  return SAFE_HOST_REGEX.test(trimmed);
}

function normalizeHostWithoutDefaultPort(host: string): string {
  return host.trim().toLowerCase().replace(/:(80|443)$/, "");
}

export function validateRequestAgainstCacheKeyInjection(
  req: Request,
  configuredAppUrl?: string
): { ok: true } | { ok: false; reason: string } {
  // 1. Block dangerous override headers used to desynchronize cache keys from routing
  for (const headerName of FORBIDDEN_OVERRIDE_HEADERS) {
    if (req.headers.has(headerName)) {
      return { ok: false, reason: "Cabecera de sobrescritura no permitida" };
    }
  }

  // 2. Inspect URL path and query for CRLF, null bytes, or backslash key confusion
  let parsedUrl: URL;
  try {
    parsedUrl = new URL(req.url);
  } catch {
    return { ok: false, reason: "URL inválida" };
  }

  const rawTarget = `${parsedUrl.pathname}${parsedUrl.search}`;
  if (
    UNSAFE_RAW_CONTROL_REGEX.test(rawTarget) ||
    UNSAFE_ENCODED_CONTROL_REGEX.test(rawTarget) ||
    parsedUrl.pathname.includes("\\") ||
    /%5c/i.test(parsedUrl.pathname)
  ) {
    return { ok: false, reason: "Caracteres inválidos en la ruta o consulta" };
  }

  // 3. Validate Host & X-Forwarded-Host consistency to prevent unkeyed host poisoning
  const rawHost = req.headers.get("host");
  const rawForwardedHost = req.headers.get("x-forwarded-host");

  if (rawHost !== null) {
    if (rawHost.includes(",") || !isValidHostHeader(rawHost)) {
      return { ok: false, reason: "Cabecera Host inválida" };
    }
  }

  if (rawForwardedHost !== null) {
    if (rawForwardedHost.includes(",") || !isValidHostHeader(rawForwardedHost)) {
      return { ok: false, reason: "Cabecera X-Forwarded-Host inválida" };
    }
    const normalizedForwarded = normalizeHostWithoutDefaultPort(rawForwardedHost);
    const normalizedHost = rawHost ? normalizeHostWithoutDefaultPort(rawHost) : null;
    let configuredHost: string | null = null;
    if (configuredAppUrl) {
      try {
        configuredHost = normalizeHostWithoutDefaultPort(new URL(configuredAppUrl).host);
      } catch {
        configuredHost = null;
      }
    }

    const matchesHost = normalizedHost ? normalizedForwarded === normalizedHost : false;
    const matchesConfigured = configuredHost ? normalizedForwarded === configuredHost : false;

    if (normalizedHost && !matchesHost && !matchesConfigured) {
      return { ok: false, reason: "Inconsistencia en cabecera de host" };
    }
  }

  return { ok: true };
}

export function applyNoStoreCacheHeaders(
  headers: Headers,
  options?: { preserveTransform?: boolean }
): void {
  headers.set(
    "Cache-Control",
    options?.preserveTransform
      ? "private, no-store, no-cache, must-revalidate, no-transform, max-age=0"
      : "private, no-store, no-cache, must-revalidate, max-age=0"
  );
  headers.set("Pragma", "no-cache");
  headers.set("CDN-Cache-Control", "no-store");
  headers.set("Netlify-CDN-Cache-Control", "no-store");
  headers.set("Vercel-CDN-Cache-Control", "no-store");
}
