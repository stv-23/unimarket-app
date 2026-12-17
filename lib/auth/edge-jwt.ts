/**
 * Edge-Runtime-compatible HS256 JWT signature & expiration verifier using Web Crypto API.
 * Used exclusively by Next.js `middleware.ts` where Node.js `crypto` / `jsonwebtoken` are unavailable.
 */

function base64UrlToUint8Array(base64Url: string): Uint8Array {
  const padded = base64Url.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (base64Url.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export async function verifyEdgeJwt(token: string, secret: string): Promise<{ sub: string; email?: string } | null> {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;

    const [encodedHeader, encodedPayload, encodedSignature] = parts;

    const headerJson = new TextDecoder().decode(base64UrlToUint8Array(encodedHeader));
    const header = JSON.parse(headerJson) as { alg?: string; typ?: string };
    if (header.alg !== "HS256") return null;

    const key = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(secret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["verify"]
    );

    const data = new TextEncoder().encode(`${encodedHeader}.${encodedPayload}`);
    const signature = base64UrlToUint8Array(encodedSignature);

    const isValid = await crypto.subtle.verify(
      "HMAC",
      key,
      signature.buffer as ArrayBuffer,
      data
    );
    if (!isValid) return null;

    const payloadJson = new TextDecoder().decode(base64UrlToUint8Array(encodedPayload));
    const payload = JSON.parse(payloadJson) as { sub?: string | number; email?: string; exp?: number };

    if (typeof payload.exp === "number" && Date.now() >= payload.exp * 1000) {
      return null;
    }

    if (payload.sub === undefined || payload.sub === null) {
      return null;
    }

    return {
      sub: String(payload.sub),
      email: typeof payload.email === "string" ? payload.email : undefined,
    };
  } catch {
    return null;
  }
}
