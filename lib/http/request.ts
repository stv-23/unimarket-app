import { ZodSchema } from "zod";
import { ValidationError } from "./errors";

/**
 * Parses and validates a JSON request body using a Zod schema.
 */
export async function parseJsonBody<T>(req: Request, schema: ZodSchema<T>): Promise<T> {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    throw new ValidationError("El cuerpo de la solicitud no es JSON válido");
  }

  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message || "Datos inválidos";
    throw new ValidationError(
      message,
      parsed.error.issues.map((i) => ({ path: i.path.join("."), message: i.message }))
    );
  }
  return parsed.data;
}

/**
 * Parses a route parameter as a strictly positive integer ID.
 */
export function parsePositiveIntId(rawId: string, label = "ID"): number {
  if (!/^\d+$/.test(rawId)) {
    throw new ValidationError(`${label} inválido`);
  }
  const value = Number(rawId);
  if (!Number.isSafeInteger(value) || value <= 0) {
    throw new ValidationError(`${label} inválido`);
  }
  return value;
}
