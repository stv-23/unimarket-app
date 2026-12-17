import { z } from "zod";

export const createOrderSchema = z.object({
  productId: z
    .number({ message: "El producto es obligatorio" })
    .int("ID de producto inválido")
    .positive("ID de producto inválido"),
});

export const REPORT_REASONS = [
  "spam",
  "prohibited_item",
  "fraud_suspicion",
  "inappropriate_content",
  "other",
] as const;

export const createReportSchema = z.object({
  productId: z
    .number({ message: "El producto es obligatorio" })
    .int("ID de producto inválido")
    .positive("ID de producto inválido"),
  reason: z.enum(REPORT_REASONS, {
    message: "Selecciona un motivo válido",
  }),
  details: z
    .string()
    .trim()
    .min(10, "Describe brevemente el motivo (mínimo 10 caracteres)")
    .max(500, "La descripción no puede superar los 500 caracteres"),
});
