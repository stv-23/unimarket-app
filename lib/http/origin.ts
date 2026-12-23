/**
 * Origin / CSRF / CORS validation helpers shared by Next.js `proxy.ts` and tests.
 */

const STATE_CHANGING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

export function isLoopbackHostname(hostname: string): boolean {
  const clean = hostname.toLowerCase();
  return clean === "localhost" || clean === "127.0.0.1" || clean === "::1" || clean === "[::1]";
}

export function getAllowedOrigins(req: Request, configuredAppUrl?: string): Set<string> {
  const allowed = new Set<string>();

  try {
    const reqUrl = new URL(req.url);
    allowed.add(reqUrl.origin);
  } catch {
    // Ignore malformed URL
  }

  const forwardedHost = req.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
  const hostHeader = req.headers.get("host")?.split(",")[0]?.trim();
  const proto = req.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();

  for (const host of [forwardedHost, hostHeader]) {
    if (!host) continue;
    if (proto === "http" || proto === "https") {
      allowed.add(`${proto}://${host}`);
    }
    allowed.add(`https://${host}`);
    if (isLoopbackHostname(host.split(":")[0] || "")) {
      allowed.add(`http://${host}`);
    }
  }

  if (configuredAppUrl) {
    try {
      allowed.add(new URL(configuredAppUrl).origin);
    } catch {
      // Ignore invalid configured URL
    }
  }

  return allowed;
}

export function isOriginAllowed(origin: string, allowedOrigins: Set<string>): boolean {
  try {
    const parsed = new URL(origin);
    return allowedOrigins.has(parsed.origin);
  } catch {
    return false;
  }
}

/**
 * Validates that state-changing API requests (`POST`, `PUT`, `PATCH`, `DELETE`) originate
 * from the application's own origin (defense against CSRF and unauthorized cross-origin calls).
 */
export function validateApiCsrfAndCors(
  req: Request,
  configuredAppUrl?: string
): { ok: true; matchedOrigin: string | null } | { ok: false; reason: string } {
  const allowedOrigins = getAllowedOrigins(req, configuredAppUrl);
  const originHeader = req.headers.get("origin")?.trim() || null;

  if (originHeader) {
    if (!isOriginAllowed(originHeader, allowedOrigins)) {
      return { ok: false, reason: "Origen no autorizado" };
    }
    return { ok: true, matchedOrigin: new URL(originHeader).origin };
  }

  if (STATE_CHANGING_METHODS.has(req.method.toUpperCase())) {
    const secFetchSite = req.headers.get("sec-fetch-site")?.trim().toLowerCase();
    if (secFetchSite === "cross-site") {
      return { ok: false, reason: "Solicitud cross-site bloqueada" };
    }

    const referer = req.headers.get("referer")?.trim();
    if (referer && !isOriginAllowed(referer, allowedOrigins)) {
      return { ok: false, reason: "Referer no autorizado" };
    }
  }

  return { ok: true, matchedOrigin: null };
}
