import { z } from "zod";
import {
  PASSWORD_MAX_LENGTH,
  PASSWORD_MESSAGES,
  PASSWORD_MIN_LENGTH,
  PASSWORD_PATTERNS,
} from "./password";

export const strongPasswordSchema = z
  .string()
  .min(PASSWORD_MIN_LENGTH, PASSWORD_MESSAGES.tooShort)
  .max(PASSWORD_MAX_LENGTH, PASSWORD_MESSAGES.tooLong)
  .regex(PASSWORD_PATTERNS.uppercase, PASSWORD_MESSAGES.uppercase)
  .regex(PASSWORD_PATTERNS.lowercase, PASSWORD_MESSAGES.lowercase)
  .regex(PASSWORD_PATTERNS.number, PASSWORD_MESSAGES.number)
  .regex(PASSWORD_PATTERNS.special, PASSWORD_MESSAGES.special);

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
  // Passwordless accounts (Google sign-in) do not send a password.
  password: z.string().max(128).optional().default(""),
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
