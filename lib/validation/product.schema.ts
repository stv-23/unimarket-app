import { z } from "zod";

export const createProductSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "El título debe tener al menos 3 caracteres")
    .max(120, "El título no puede superar los 120 caracteres"),
  description: z
    .string()
    .trim()
    .min(10, "La descripción debe tener al menos 10 caracteres")
    .max(2000, "La descripción no puede superar los 2000 caracteres"),
  price: z
    .number({ message: "El precio debe ser un número válido" })
    .positive("El precio debe ser mayor a 0")
    .max(1_000_000, "El precio máximo permitido es $1,000,000"),
  categoryId: z
    .number({ message: "La categoría es obligatoria" })
    .int("Categoría inválida")
    .positive("Categoría inválida"),
});

export const updateProductSchema = z
  .object({
    title: z
      .string()
      .trim()
      .min(3, "El título debe tener al menos 3 caracteres")
      .max(120, "El título no puede superar los 120 caracteres")
      .optional(),
    description: z
      .string()
      .trim()
      .min(10, "La descripción debe tener al menos 10 caracteres")
      .max(2000, "La descripción no puede superar los 2000 caracteres")
      .optional(),
    price: z
      .number({ message: "El precio debe ser un número válido" })
      .positive("El precio debe ser mayor a 0")
      .max(1_000_000, "El precio máximo permitido es $1,000,000")
      .optional(),
    categoryId: z.number().int().positive().optional(),
    isSold: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "Debes proporcionar al menos un campo para actualizar",
  });

export const productQuerySchema = z.object({
  categoryId: z.coerce.number().int().positive().optional(),
  sellerId: z.coerce.number().int().positive().optional(),
  search: z.string().trim().max(100).optional(),
  status: z.enum(["all", "available", "sold"]).default("all"),
  page: z.coerce.number().int().min(1).max(1000).default(1),
  limit: z.coerce.number().int().min(1).max(48).default(12),
  sort: z.enum(["newest", "price_asc", "price_desc"]).default("newest"),
});
