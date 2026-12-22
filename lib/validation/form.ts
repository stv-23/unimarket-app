const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const FIELD_INPUT_CLASS =
  "w-full p-3 bg-input border rounded-xl text-sm text-foreground placeholder-muted-foreground outline-none transition-colors focus:ring-2 disabled:opacity-50 disabled:cursor-not-allowed";

export function fieldInputClass(hasError: boolean, extra = ""): string {
  const stateClasses = hasError
    ? "border-destructive focus:ring-destructive focus:border-destructive"
    : "border-border focus:ring-primary";
  return `${FIELD_INPUT_CLASS} ${stateClasses} ${extra}`.trim();
}

export function validateEmailField(value: string): string | null {
  const email = value.trim();
  if (!email) return "El correo electrónico es obligatorio";
  if (email.length > 160) return "El correo electrónico es demasiado largo";
  if (!EMAIL_PATTERN.test(email)) return "Ingresa un correo electrónico válido (ej: tu@universidad.edu)";
  return null;
}

export function validateNameField(value: string): string | null {
  const name = value.trim();
  if (!name) return "El nombre completo es obligatorio";
  if (name.length < 2) return "El nombre debe tener al menos 2 caracteres";
  if (name.length > 80) return "El nombre no puede superar los 80 caracteres";
  return null;
}

export function validateUniversityField(value: string): string | null {
  if (value.trim().length > 120) return "La universidad no puede superar los 120 caracteres";
  return null;
}
