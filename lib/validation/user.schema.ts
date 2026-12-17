import { z } from "zod";

const ALLOWED_CLOUDINARY_PREFIX = "https://res.cloudinary.com/";

export const updateProfileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "El nombre debe tener al menos 2 caracteres")
    .max(80, "El nombre no puede superar los 80 caracteres"),
  bio: z
    .string()
    .trim()
    .max(500, "La biografía no puede superar los 500 caracteres")
    .optional()
    .nullable(),
  university: z
    .string()
    .trim()
    .max(120, "La universidad no puede superar los 120 caracteres")
    .optional()
    .nullable(),
  birthDate: z
    .string()
    .trim()
    .refine(
      (val) => {
        if (!val) return true;
        const parsed = new Date(val);
        return !Number.isNaN(parsed.getTime());
      },
      { message: "Fecha de nacimiento inválida" }
    )
    .optional()
    .nullable(),
  profilePicture: z
    .string()
    .trim()
    .refine(
      (val) => !val || val.startsWith(ALLOWED_CLOUDINARY_PREFIX),
      { message: "URL de foto de perfil no permitida" }
    )
    .optional()
    .nullable(),
});
