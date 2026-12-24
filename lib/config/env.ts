/**
 * Centralized environment variable access with fail-closed validation for security-critical secrets.
 */

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value || value.trim().length === 0) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

function optionalEnv(name: string, fallback = ""): string {
  return process.env[name]?.trim() || fallback;
}

// Sample values shipped in env.example must never be treated as real credentials.
const PLACEHOLDER_MARKERS = [
  "placeholder",
  "tu_correo",
  "tu_contrasena",
  "tu_contraseña",
  "reemplaza_con",
  "changeme",
];

function looksLikePlaceholder(value: string): boolean {
  const normalized = value.trim().toLowerCase();
  if (!normalized) return true;
  return PLACEHOLDER_MARKERS.some((marker) => normalized.includes(marker));
}

export const env = {
  get nodeEnv(): string {
    return optionalEnv("NODE_ENV", "development");
  },
  get isProduction(): boolean {
    return this.nodeEnv === "production";
  },
  get jwtSecret(): string {
    return requireEnv("JWT_SECRET");
  },
  get jwtExpiresInSeconds(): number {
    const raw = optionalEnv("JWT_EXPIRES_IN", "3600");
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 3600;
  },
  get appUrl(): string {
    return optionalEnv("NEXT_PUBLIC_APP_URL", optionalEnv("APP_URL", "http://localhost:3000"));
  },
  get resendApiKey(): string {
    const key = optionalEnv("RESEND_API_KEY");
    return looksLikePlaceholder(key) ? "" : key;
  },
  get resendFromEmail(): string {
    const from = optionalEnv("RESEND_FROM_EMAIL");
    return from && !looksLikePlaceholder(from) ? from : "UniMarket <onboarding@resend.dev>";
  },
  get googleAuth(): {
    clientId: string;
    clientSecret: string;
    isConfigured: boolean;
  } {
    const clientId = optionalEnv("GOOGLE_CLIENT_ID");
    const clientSecret = optionalEnv("GOOGLE_CLIENT_SECRET");
    const hasPlaceholder = [clientId, clientSecret].some(looksLikePlaceholder);
    return {
      clientId,
      clientSecret,
      isConfigured: Boolean(clientId && clientSecret) && !hasPlaceholder,
    };
  },
  get smtp(): {
    host: string;
    port: number;
    secure: boolean;
    user: string;
    pass: string;
    from: string;
    isConfigured: boolean;
  } {
    const host = optionalEnv("SMTP_HOST");
    const user = optionalEnv("SMTP_USER");
    const pass = optionalEnv("SMTP_PASS");
    const rawPort = optionalEnv("SMTP_PORT", "587");
    const parsedPort = Number(rawPort);
    const port = Number.isFinite(parsedPort) && parsedPort > 0 ? parsedPort : 587;
    const secure = optionalEnv("SMTP_SECURE", port === 465 ? "true" : "false") === "true";
    const from = optionalEnv("SMTP_FROM", user ? `UniMarket <${user}>` : "");
    const hasPlaceholder = [host, user, pass, from].some(looksLikePlaceholder);
    return {
      host,
      port,
      secure,
      user,
      pass,
      from,
      isConfigured: Boolean(host && user && pass && from) && !hasPlaceholder,
    };
  },
  get cloudinary(): { cloudName: string; apiKey: string; apiSecret: string; isConfigured: boolean } {
    const cloudName = optionalEnv("CLOUDINARY_CLOUD_NAME");
    const apiKey = optionalEnv("CLOUDINARY_API_KEY");
    const apiSecret = optionalEnv("CLOUDINARY_API_SECRET");
    return {
      cloudName,
      apiKey,
      apiSecret,
      isConfigured: Boolean(cloudName && apiKey && apiSecret),
    };
  },
  get vapid(): { subject: string; publicKey: string; privateKey: string; isConfigured: boolean } {
    const subject = optionalEnv("VAPID_SUBJECT", "mailto:soporte@unimarket.com");
    const publicKey = optionalEnv("VAPID_PUBLIC_KEY");
    const privateKey = optionalEnv("VAPID_PRIVATE_KEY");
    return {
      subject,
      publicKey,
      privateKey,
      isConfigured: Boolean(publicKey && privateKey),
    };
  },
  get openAiApiKey(): string {
    return optionalEnv("OPENAI_API_KEY");
  },
  get geminiApiKey(): string {
    return optionalEnv("GEMINI_API_KEY", optionalEnv("GOOGLE_GENERATIVE_AI_API_KEY"));
  },
  get moderationEmail(): string {
    return optionalEnv("MODERATION_EMAIL", "soporte@unimarket.com");
  },
  get requireEmailVerification(): boolean {
    return optionalEnv("REQUIRE_EMAIL_VERIFICATION", "false") === "true";
  },
  get upstashRedis(): { url: string; token: string; isConfigured: boolean } {
    const url = optionalEnv("UPSTASH_REDIS_REST_URL");
    const token = optionalEnv("UPSTASH_REDIS_REST_TOKEN");
    return {
      url,
      token,
      isConfigured: Boolean(url && token),
    };
  },
} as const;
