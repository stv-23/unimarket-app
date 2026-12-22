"use client";

import { useState } from "react";
import FieldError from "@/components/ui/FieldError";
import { IconCheckCircle, IconEye, IconEyeOff } from "@/components/ui/Icons";
import { fieldInputClass } from "@/lib/validation/form";
import { PASSWORD_RULES, evaluatePassword } from "@/lib/validation/password";

interface PasswordFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  error?: string | null;
  showRules?: boolean;
  placeholder?: string;
  autoComplete?: string;
  disabled?: boolean;
  autoFocus?: boolean;
}

export default function PasswordField({
  id,
  label,
  value,
  onChange,
  onBlur,
  error,
  showRules = false,
  placeholder,
  autoComplete = "new-password",
  disabled = false,
  autoFocus = false,
}: PasswordFieldProps) {
  const [visible, setVisible] = useState(false);
  const rulesState = evaluatePassword(value);
  const errorId = `${id}-error`;
  const rulesId = `${id}-rules`;

  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-xs font-medium text-muted-foreground">
        {label}
      </label>

      {showRules && (
        <div
          id={rulesId}
          className="mb-2 rounded-xl border border-border bg-muted/30 p-3"
        >
          <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
            Tu contraseña debe cumplir
          </p>
          <ul className="grid grid-cols-1 gap-1 sm:grid-cols-2">
            {PASSWORD_RULES.map((rule) => {
              const satisfied = rulesState[rule.id];
              return (
                <li
                  key={rule.id}
                  className={`flex items-start gap-1.5 text-[11px] leading-snug transition-colors ${
                    satisfied ? "text-emerald-300" : "text-muted-foreground"
                  }`}
                >
                  {satisfied ? (
                    <IconCheckCircle className="mt-px h-3.5 w-3.5 shrink-0" />
                  ) : (
                    <span
                      aria-hidden="true"
                      className="mt-1 inline-block h-2 w-2 shrink-0 rounded-full border border-muted-foreground/60"
                    />
                  )}
                  <span>{rule.label}</span>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      <div className="relative">
        <input
          id={id}
          name={id}
          type={visible ? "text" : "password"}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onBlur={onBlur}
          disabled={disabled}
          autoFocus={autoFocus}
          autoComplete={autoComplete}
          autoCapitalize="none"
          spellCheck={false}
          placeholder={placeholder}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : showRules ? rulesId : undefined}
          className={fieldInputClass(Boolean(error), "pr-10")}
        />
        <button
          type="button"
          onClick={() => setVisible((prev) => !prev)}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground transition-colors hover:text-foreground"
          aria-label={visible ? "Ocultar contraseña" : "Ver contraseña"}
          tabIndex={-1}
        >
          {visible ? <IconEyeOff className="h-4 w-4" /> : <IconEye className="h-4 w-4" />}
        </button>
      </div>

      <FieldError id={errorId} message={error} />
    </div>
  );
}
