import { z } from "zod";

export const createConversationSchema = z.object({
  otherUserId: z
    .number({ message: "El usuario destinatario es obligatorio" })
    .int("ID de usuario inválido")
    .positive("ID de usuario inválido"),
});

export const sendMessageSchema = z.object({
  content: z
    .string()
    .trim()
    .min(1, "El mensaje no puede estar vacío")
    .max(2000, "El mensaje no puede superar los 2000 caracteres"),
});
