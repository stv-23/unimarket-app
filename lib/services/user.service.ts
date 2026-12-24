import { prisma } from "@/lib/prisma";
import { NotFoundError, ValidationError } from "@/lib/http/errors";
import type { PublicSellerProfile, User } from "@/lib/types";
import { deleteCloudinaryImageByUrl } from "./media.service";

export const PUBLIC_USER_SELECT = {
  id: true,
  name: true,
  email: true,
  bio: true,
  university: true,
  birthDate: true,
  profilePicture: true,
  termsAcceptedAt: true,
  cookiePolicyAcceptedAt: true,
} as const;

export async function getUserById(userId: number): Promise<User> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { ...PUBLIC_USER_SELECT, password: true },
  });

  if (!user) {
    throw new NotFoundError("Usuario no encontrado");
  }

  // Never expose the password hash; only whether the account has a local password.
  const { password, ...publicUser } = user;
  return { ...publicUser, hasPassword: Boolean(password) };
}

function calculateAge(birthDate: Date): number {
  const today = new Date();
  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    age -= 1;
  }
  return age;
}

export interface UpdateProfileInput {
  name: string;
  bio?: string | null;
  university?: string | null;
  birthDate?: string | null;
  profilePicture?: string | null;
}

export async function updateUserProfile(userId: number, input: UpdateProfileInput): Promise<User> {
  let parsedBirthDate: Date | null | undefined = undefined;

  if (input.birthDate) {
    parsedBirthDate = new Date(input.birthDate);
    if (Number.isNaN(parsedBirthDate.getTime())) {
      throw new ValidationError("Fecha de nacimiento inválida");
    }
    if (calculateAge(parsedBirthDate) < 18) {
      throw new ValidationError("Debes ser mayor de 18 años para usar UniMarket");
    }
  } else if (input.birthDate === null || input.birthDate === "") {
    parsedBirthDate = null;
  }

  const existing = await prisma.user.findUnique({
    where: { id: userId },
    select: { profilePicture: true },
  });

  const updated = await prisma.user.update({
    where: { id: userId },
    data: {
      name: input.name,
      bio: input.bio ?? null,
      university: input.university ?? null,
      ...(parsedBirthDate !== undefined ? { birthDate: parsedBirthDate } : {}),
      ...(input.profilePicture !== undefined ? { profilePicture: input.profilePicture || null } : {}),
    },
    select: PUBLIC_USER_SELECT,
  });

  if (
    input.profilePicture !== undefined &&
    existing?.profilePicture &&
    existing.profilePicture !== updated.profilePicture
  ) {
    deleteCloudinaryImageByUrl(existing.profilePicture).catch(() => undefined);
  }

  return updated;
}

/**
 * Fetches a public-safe seller profile along with active and sold listings.
 * Never exposes private fields like `email`, `birthDate`, or `password`.
 */
export async function getPublicSellerProfile(sellerId: number): Promise<PublicSellerProfile> {
  const seller = await prisma.user.findUnique({
    where: { id: sellerId },
    select: {
      id: true,
      name: true,
      bio: true,
      university: true,
      profilePicture: true,
    },
  });

  if (!seller) {
    throw new NotFoundError("Vendedor no encontrado");
  }

  const products = await prisma.product.findMany({
    where: { sellerId },
    include: {
      category: true,
      seller: {
        select: {
          id: true,
          name: true,
          university: true,
          profilePicture: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  const activeCount = products.filter((p) => !p.isSold).length;
  const soldCount = products.length - activeCount;

  return {
    ...seller,
    activeCount,
    soldCount,
    products,
  };
}
