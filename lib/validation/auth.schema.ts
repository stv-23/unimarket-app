import { z } from "zod";

export const strongPasswordSchema = z
  .string()
  .min(8, "La contraseña debe tener al menos 8 caracteres")
  .max(128, "La contraseña es demasiado larga")
  .regex(/[A-Za-z]/, "La contraseña debe incluir al menos una letra")
  .regex(/\d/, "La contraseña debe incluir al menos un número");

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Correo electrónico inválido"),
  password: z.string().min(1, "La contraseña es obligatoria").max(128),
});

export const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "El nombre debe tener al menos 2 caracteres")
    .max(80, "El nombre no puede superar los 80 caracteres"),
  email: z.string().trim().toLowerCase().email("Correo electrónico inválido").max(160),
  password: strongPasswordSchema,
  university: z
    .string()
    .trim()
    .max(120, "La universidad no puede superar los 120 caracteres")
    .optional(),
  termsAccepted: z.literal(true, {
    message: "Debes aceptar los Términos y Condiciones",
  }),
  cookiePolicyAccepted: z.literal(true, {
    message: "Debes aceptar la Política de Cookies",
  }),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().toLowerCase().email("Correo electrónico inválido"),
});

export const resetPasswordSchema = z.object({
  token: z.string().trim().min(16, "Token inválido").max(256, "Token inválido"),
  password: strongPasswordSchema,
});

export const deleteAccountSchema = z.object({
  password: z.string().min(1, "Se requiere la contraseña para eliminar la cuenta"),
});

export const sendVerificationCodeSchema = z.object({
  email: z.string().trim().toLowerCase().email("Correo electrónico inválido"),
});

export const verifyCodeSchema = z.object({
  email: z.string().trim().toLowerCase().email("Correo electrónico inválido"),
  code: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "El código debe tener exactamente 6 dígitos"),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
