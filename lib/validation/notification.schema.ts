import { z } from "zod";

export const pushSubscribeSchema = z.object({
  subscription: z.object({
    endpoint: z
      .string()
      .url("Endpoint inválido")
      .refine((url) => url.startsWith("https://"), {
        message: "El endpoint debe usar HTTPS",
      }),
    keys: z.object({
      p256dh: z.string().min(10, "Clave p256dh inválida"),
      auth: z.string().min(6, "Clave auth inválida"),
    }),
  }),
});

export const pushUnsubscribeSchema = z.object({
  endpoint: z.string().url("Endpoint inválido"),
});
