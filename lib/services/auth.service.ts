import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { signSessionToken } from "@/lib/auth/jwt";
import { ConflictError, NotFoundError, UnauthorizedError, ValidationError } from "@/lib/http/errors";
import { env } from "@/lib/config/env";
import { isValidHostHeader } from "@/lib/http/cache-guard";
import { isEmailDeliveryConfigured, sendPasswordResetEmail } from "./email.service";
import { deleteCloudinaryImageByUrl } from "./media.service";
import { PUBLIC_USER_SELECT } from "./user.service";
import type { User } from "@/lib/types";

function hashResetToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

export interface PasswordResetRequestHints {
  /** Origin header sent by browsers on same-origin POST requests. */
  origin?: string;
  /** Host header (or x-forwarded-host) of the incoming request. */
  host?: string;
  /** Protocol advertised via x-forwarded-proto (defaults to https in production). */
  protocol?: string;
}

function isLoopbackHost(hostname: string): boolean {
  return (
    hostname === "localhost" ||
    hostname === "127.0.0.1" ||
    hostname === "::1" ||
    hostname === "[::1]"
  );
}

function parseHttpOrigin(value: string | undefined): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    return url.origin;
  } catch {
    return null;
  }
}

/**
 * Builds the base URL for password reset links.
 * In production the configured public URL wins to avoid leaking reset tokens to
 * attacker-controlled Origin/Host headers; in development the host the app is
 * actually served on is preferred so the link opens on the right port/host.
 */
function resolveAppBaseUrl(hints: PasswordResetRequestHints = {}): string {
  const configured = env.appUrl.replace(/\/$/, "");
  const origin = parseHttpOrigin(hints.origin);
  const rawHost = hints.host?.split(",")[0]?.trim();
  const safeHost = rawHost && isValidHostHeader(rawHost) ? rawHost : undefined;
  const protocol = hints.protocol?.split(",")[0]?.trim() || (env.isProduction ? "https" : "http");
  const hostBase = safeHost ? parseHttpOrigin(`${protocol}://${safeHost}`) : null;

  if (env.isProduction) {
    const configuredOrigin = parseHttpOrigin(configured);
    if (configuredOrigin && !isLoopbackHost(new URL(configuredOrigin).hostname)) {
      return configuredOrigin;
    }
    return hostBase ?? origin ?? configured;
  }

  return origin ?? hostBase ?? configured;
}

export interface RegisterUserInput {
  name: string;
  email: string;
  password: string;
  university?: string;
}

export async function registerUser(input: RegisterUserInput): Promise<{ user: User; token: string }> {
  const email = input.email.toLowerCase().trim();

  const existing = await prisma.user.findUnique({ where: { email }, select: { id: true } });
  if (existing) {
    throw new ConflictError("Este correo electrónico ya está registrado");
  }

  const hashedPassword = await hashPassword(input.password);
  const now = new Date();

  const user = await prisma.user.create({
    data: {
      name: input.name.trim(),
      email,
      password: hashedPassword,
      university: input.university?.trim() || null,
      termsAcceptedAt: now,
      cookiePolicyAcceptedAt: now,
    },
    select: PUBLIC_USER_SELECT,
  });

  const token = signSessionToken({ userId: user.id, email: user.email });
  return { user, token };
}

export async function authenticateUser(
  emailInput: string,
  password: string
): Promise<{ user: User; token: string }> {
  const email = emailInput.toLowerCase().trim();
  const userRecord = await prisma.user.findUnique({ where: { email } });

  if (!userRecord) {
    throw new UnauthorizedError("Credenciales incorrectas");
  }

  if (!userRecord.password) {
    throw new UnauthorizedError(
      "Esta cuenta usa inicio de sesión con Google. Continúa con Google para acceder."
    );
  }

  const isValid = await verifyPassword(password, userRecord.password);
  if (!isValid) {
    throw new UnauthorizedError("Credenciales incorrectas");
  }

  const token = signSessionToken({ userId: userRecord.id, email: userRecord.email });
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { password: _password, googleId: _googleId, ...safeUser } = userRecord;
  return { user: { ...safeUser, hasPassword: Boolean(_password) }, token };
}

export interface GoogleAccountInput {
  googleId: string;
  email: string;
  name?: string;
}

/**
 * Signs in (or transparently registers) a user authenticated by Google.
 * Existing local accounts with the same Google-verified email are linked by storing the
 * Google subject id; otherwise a passwordless account is created.
 */
export async function loginWithGoogleAccount(
  input: GoogleAccountInput
): Promise<{ user: User; token: string }> {
  const googleId = input.googleId.trim();
  const email = input.email.toLowerCase().trim();
  if (!googleId || !email) {
    throw new ValidationError("Perfil de Google incompleto");
  }

  let userRecord = await prisma.user.findUnique({ where: { googleId } });

  if (!userRecord) {
    const existingByEmail = await prisma.user.findUnique({ where: { email } });
    if (existingByEmail) {
      userRecord = await prisma.user.update({
        where: { id: existingByEmail.id },
        data: { googleId },
      });
    } else {
      const now = new Date();
      try {
        userRecord = await prisma.user.create({
          data: {
            email,
            name: input.name?.trim() || email.split("@")[0],
            googleId,
            termsAcceptedAt: now,
            cookiePolicyAcceptedAt: now,
          },
        });
      } catch {
        // A concurrent callback may have created the account first; adopt the winning row.
        const raced =
          (await prisma.user.findUnique({ where: { googleId } })) ??
          (await prisma.user.findUnique({ where: { email } }));
        if (!raced) {
          throw new ConflictError("No se pudo completar el inicio de sesión con Google");
        }
        userRecord = raced.googleId
          ? raced
          : await prisma.user.update({ where: { id: raced.id }, data: { googleId } });
      }
    }
  }

  const token = signSessionToken({ userId: userRecord.id, email: userRecord.email });
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { password: _password, googleId: _googleId, ...safeUser } = userRecord;
  return { user: { ...safeUser, hasPassword: Boolean(_password) }, token };
}

export interface PasswordResetRequestResult {
  /** Present only outside production when the email could not actually be delivered. */
  devResetUrl?: string;
}

export async function requestPasswordReset(
  emailInput: string,
  hints: PasswordResetRequestHints = {}
): Promise<PasswordResetRequestResult> {
  const email = emailInput.toLowerCase().trim();
  const user = await prisma.user.findUnique({ where: { email }, select: { id: true } });

  // Silently succeed to prevent user enumeration
  if (!user) return {};

  const rawToken = crypto.randomBytes(32).toString("hex");
  const tokenHash = hashResetToken(rawToken);
  const expires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

  await prisma.$transaction([
    prisma.passwordResetToken.deleteMany({ where: { email } }),
    prisma.passwordResetToken.create({
      data: {
        email,
        token: tokenHash,
        expires,
      },
    }),
  ]);

  const baseUrl = resolveAppBaseUrl(hints);
  const resetUrl = `${baseUrl}/auth/reset-password?token=${encodeURIComponent(rawToken)}`;

  let delivered = false;
  if (isEmailDeliveryConfigured()) {
    try {
      await sendPasswordResetEmail(email, resetUrl);
      delivered = true;
    } catch (error) {
      // Keep the endpoint response generic to prevent account enumeration and
      // surface delivery problems only in server logs.
      console.error("Failed to dispatch password reset email:", error);
    }
  } else if (env.isProduction) {
    console.error("Password reset email could not be sent: no email provider is configured");
  }

  if (!delivered && !env.isProduction) {
    console.info("[Auth dev fallback] Password reset link generated for", email, "->", resetUrl);
    return { devResetUrl: resetUrl };
  }

  return {};
}

export async function resetPasswordWithToken(rawToken: string, newPassword: string): Promise<void> {
  const tokenHash = hashResetToken(rawToken);

  const resetRecord = await prisma.passwordResetToken.findUnique({
    where: { token: tokenHash },
  });

  if (!resetRecord || resetRecord.expires < new Date()) {
    throw new ValidationError("El enlace de recuperación es inválido o ha expirado");
  }

  const hashedPassword = await hashPassword(newPassword);

  await prisma.$transaction([
    prisma.user.update({
      where: { email: resetRecord.email },
      data: { password: hashedPassword },
    }),
    prisma.passwordResetToken.deleteMany({
      where: { email: resetRecord.email },
    }),
  ]);
}

/**
 * Permanently deletes a user account and all dependent records inside a single database transaction.
 */
export async function deleteUserAccount(userId: number, password: string): Promise<void> {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    throw new NotFoundError("Usuario no encontrado");
  }

  const isPasswordValid = user.password ? await verifyPassword(password, user.password) : true;
  if (!isPasswordValid) {
    throw new UnauthorizedError("Contraseña incorrecta");
  }

  let productImages: string[] = [];

  await prisma.$transaction(async (tx) => {
    await tx.pushSubscription.deleteMany({ where: { userId } });

    const userConversations = await tx.conversation.findMany({
      where: { users: { some: { id: userId } } },
      select: { id: true },
    });

    const convIds = userConversations.map((c) => c.id);
    if (convIds.length > 0) {
      await tx.message.deleteMany({ where: { conversationId: { in: convIds } } });
      await tx.conversation.deleteMany({ where: { id: { in: convIds } } });
    }

    await tx.message.deleteMany({ where: { senderId: userId } });

    const userProducts = await tx.product.findMany({
      where: { sellerId: userId },
      select: { id: true, imageUrl: true },
    });
    productImages = userProducts.map((p) => p.imageUrl);
    const productIds = userProducts.map((p) => p.id);
    if (productIds.length > 0) {
      await tx.orderItem.deleteMany({ where: { productId: { in: productIds } } });
    }

    const userOrders = await tx.order.findMany({
      where: { buyerId: userId },
      select: { id: true },
    });
    const orderIds = userOrders.map((o) => o.id);
    if (orderIds.length > 0) {
      await tx.orderItem.deleteMany({ where: { orderId: { in: orderIds } } });
      await tx.order.deleteMany({ where: { id: { in: orderIds } } });
    }

    await tx.product.deleteMany({ where: { sellerId: userId } });
    await tx.passwordResetToken.deleteMany({ where: { email: user.email } });
    await tx.user.delete({ where: { id: userId } });
  });

  // Best-effort cleanup of orphaned Cloudinary assets after transaction commits
  Promise.allSettled([
    deleteCloudinaryImageByUrl(user.profilePicture),
    ...productImages.map((url) => deleteCloudinaryImageByUrl(url)),
  ]).catch(() => undefined);
}
