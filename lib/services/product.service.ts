import type { Prisma } from "@/lib/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { ForbiddenError, NotFoundError, ValidationError } from "@/lib/http/errors";
import { deleteCloudinaryImageByUrl } from "./media.service";
import type { Product, ProductListMetadata } from "@/lib/types";

const PRODUCT_INCLUDE = {
  category: true,
  seller: {
    select: {
      id: true,
      name: true,
      university: true,
      profilePicture: true,
    },
  },
} as const;

export interface ListProductsParams {
  categoryId?: number;
  sellerId?: number;
  search?: string;
  status?: "all" | "available" | "sold";
  page: number;
  limit: number;
  sort: "newest" | "price_asc" | "price_desc";
}

export async function listProducts(
  params: ListProductsParams
): Promise<{ products: Product[]; metadata: ProductListMetadata }> {
  const where: Prisma.ProductWhereInput = {};

  if (params.categoryId) where.categoryId = params.categoryId;
  if (params.sellerId) where.sellerId = params.sellerId;
  if (params.status === "available") where.isSold = false;
  if (params.status === "sold") where.isSold = true;

  if (params.search && params.search.trim().length > 0) {
    const term = params.search.trim();
    // SQLite's LIKE (used by `contains`) is already case-insensitive for ASCII,
    // and the Prisma SQLite connector does not support `mode: "insensitive"`.
    where.OR = [
      { title: { contains: term } },
      { description: { contains: term } },
    ];
  }

  let orderBy: Prisma.ProductOrderByWithRelationInput = { createdAt: "desc" };
  if (params.sort === "price_asc") orderBy = { price: "asc" };
  if (params.sort === "price_desc") orderBy = { price: "desc" };

  const [products, total] = await Promise.all([
    prisma.product.findMany({
      where,
      include: PRODUCT_INCLUDE,
      orderBy,
      skip: (params.page - 1) * params.limit,
      take: params.limit,
    }),
    prisma.product.count({ where }),
  ]);

  return {
    products,
    metadata: {
      total,
      page: params.page,
      limit: params.limit,
      totalPages: Math.max(1, Math.ceil(total / params.limit)),
    },
  };
}

export async function getProductById(productId: number): Promise<Product> {
  const product = await prisma.product.findUnique({
    where: { id: productId },
    include: PRODUCT_INCLUDE,
  });

  if (!product) {
    throw new NotFoundError("Producto no encontrado");
  }

  return product;
}

export interface CreateProductInput {
  title: string;
  description: string;
  price: number;
  categoryId: number;
  imageUrl: string;
  sellerId: number;
}

export async function createProduct(input: CreateProductInput): Promise<Product> {
  const category = await prisma.category.findUnique({
    where: { id: input.categoryId },
    select: { id: true },
  });

  if (!category) {
    throw new ValidationError("La categoría seleccionada no existe");
  }

  return prisma.product.create({
    data: {
      title: input.title,
      description: input.description,
      price: input.price,
      imageUrl: input.imageUrl,
      category: { connect: { id: input.categoryId } },
      seller: { connect: { id: input.sellerId } },
    },
    include: PRODUCT_INCLUDE,
  });
}

export interface UpdateProductInput {
  title?: string;
  description?: string;
  price?: number;
  categoryId?: number;
  isSold?: boolean;
}

export async function updateProduct(
  productId: number,
  actorUserId: number,
  input: UpdateProductInput
): Promise<Product> {
  const existing = await prisma.product.findUnique({ where: { id: productId } });
  if (!existing) {
    throw new NotFoundError("Producto no encontrado");
  }

  if (existing.sellerId !== actorUserId) {
    throw new ForbiddenError("No tienes permiso para modificar este producto");
  }

  if (input.categoryId !== undefined) {
    const category = await prisma.category.findUnique({
      where: { id: input.categoryId },
      select: { id: true },
    });
    if (!category) {
      throw new ValidationError("La categoría seleccionada no existe");
    }
  }

  return prisma.product.update({
    where: { id: productId },
    data: {
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.description !== undefined ? { description: input.description } : {}),
      ...(input.price !== undefined ? { price: input.price } : {}),
      ...(input.categoryId !== undefined ? { categoryId: input.categoryId } : {}),
      ...(input.isSold !== undefined ? { isSold: input.isSold } : {}),
    },
    include: PRODUCT_INCLUDE,
  });
}

export async function deleteProduct(productId: number, actorUserId: number): Promise<void> {
  const existing = await prisma.product.findUnique({ where: { id: productId } });
  if (!existing) {
    throw new NotFoundError("Producto no encontrado");
  }

  if (existing.sellerId !== actorUserId) {
    throw new ForbiddenError("No tienes permiso para eliminar este producto");
  }

  await prisma.$transaction([
    prisma.orderItem.deleteMany({ where: { productId } }),
    prisma.product.delete({ where: { id: productId } }),
  ]);

  deleteCloudinaryImageByUrl(existing.imageUrl).catch(() => undefined);
}
