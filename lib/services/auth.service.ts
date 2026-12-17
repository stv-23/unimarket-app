import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { signSessionToken } from "@/lib/auth/jwt";
import { ConflictError, NotFoundError, UnauthorizedError, ValidationError } from "@/lib/http/errors";
import { env } from "@/lib/config/env";
import { sendPasswordResetEmail } from "./email.service";
import { deleteCloudinaryImageByUrl } from "./media.service";
import { PUBLIC_USER_SELECT } from "./user.service";
import type { User } from "@/lib/types";

function hashResetToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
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

  const isValid = await verifyPassword(password, userRecord.password);
  if (!isValid) {
    throw new UnauthorizedError("Credenciales incorrectas");
  }

  const token = signSessionToken({ userId: userRecord.id, email: userRecord.email });
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { password: _password, ...safeUser } = userRecord;
  return { user: safeUser, token };
}

export async function requestPasswordReset(emailInput: string, requestOrigin?: string): Promise<void> {
  const email = emailInput.toLowerCase().trim();
  const user = await prisma.user.findUnique({ where: { email }, select: { id: true } });

  // Silently succeed to prevent user enumeration
  if (!user) return;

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

  const baseUrl = (requestOrigin || env.appUrl).replace(/\/$/, "");
  const resetUrl = `${baseUrl}/auth/reset-password?token=${encodeURIComponent(rawToken)}`;

  await sendPasswordResetEmail(email, resetUrl);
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

  const isPasswordValid = await verifyPassword(password, user.password);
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
