export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 128;

export const PASSWORD_PATTERNS = {
  uppercase: /[A-Z]/,
  lowercase: /[a-z]/,
  number: /\d/,
  special: /[^A-Za-z0-9\s]/,
} as const;

export const PASSWORD_MESSAGES = {
  tooShort: `La contraseña debe tener al menos ${PASSWORD_MIN_LENGTH} caracteres`,
  tooLong: "La contraseña es demasiado larga",
  uppercase: "La contraseña debe incluir al menos una letra mayúscula",
  lowercase: "La contraseña debe incluir al menos una letra minúscula",
  number: "La contraseña debe incluir al menos un número",
  special: "La contraseña debe incluir al menos un carácter especial",
} as const;

export type PasswordRuleId = "length" | "uppercase" | "lowercase" | "number" | "special";

export interface PasswordRuleDefinition {
  id: PasswordRuleId;
  label: string;
  errorMessage: string;
  test: (value: string) => boolean;
}

export const PASSWORD_RULES: PasswordRuleDefinition[] = [
  {
    id: "length",
    label: `Mínimo ${PASSWORD_MIN_LENGTH} caracteres`,
    errorMessage: PASSWORD_MESSAGES.tooShort,
    test: (value) => value.length >= PASSWORD_MIN_LENGTH && value.length <= PASSWORD_MAX_LENGTH,
  },
  {
    id: "uppercase",
    label: "Al menos una letra mayúscula (A-Z)",
    errorMessage: PASSWORD_MESSAGES.uppercase,
    test: (value) => PASSWORD_PATTERNS.uppercase.test(value),
  },
  {
    id: "lowercase",
    label: "Al menos una letra minúscula (a-z)",
    errorMessage: PASSWORD_MESSAGES.lowercase,
    test: (value) => PASSWORD_PATTERNS.lowercase.test(value),
  },
  {
    id: "number",
    label: "Al menos un número (0-9)",
    errorMessage: PASSWORD_MESSAGES.number,
    test: (value) => PASSWORD_PATTERNS.number.test(value),
  },
  {
    id: "special",
    label: "Al menos un carácter especial (!@#$%&*...)",
    errorMessage: PASSWORD_MESSAGES.special,
    test: (value) => PASSWORD_PATTERNS.special.test(value),
  },
];

export function evaluatePassword(value: string): Record<PasswordRuleId, boolean> {
  return PASSWORD_RULES.reduce(
    (result, rule) => {
      result[rule.id] = rule.test(value);
      return result;
    },
    {} as Record<PasswordRuleId, boolean>
  );
}

export function isStrongPassword(value: string): boolean {
  return value.length > 0 && PASSWORD_RULES.every((rule) => rule.test(value));
}

export function getFailedPasswordRules(value: string): PasswordRuleDefinition[] {
  return PASSWORD_RULES.filter((rule) => !rule.test(value));
}

export function getPasswordErrorMessage(value: string): string | null {
  if (value.length > PASSWORD_MAX_LENGTH) {
    return PASSWORD_MESSAGES.tooLong;
  }
  const failed = PASSWORD_RULES.find((rule) => !rule.test(value));
  return failed ? failed.errorMessage : null;
}
