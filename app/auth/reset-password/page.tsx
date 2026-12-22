"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import MissingRequirements from "@/components/ui/MissingRequirements";
import PasswordField from "@/components/ui/PasswordField";
import { IconCheckCircle } from "@/components/ui/Icons";
import {
  getFailedPasswordRules,
  getPasswordErrorMessage,
} from "@/lib/validation/password";

function ResetPasswordContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token");

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [touched, setTouched] = useState({ password: false, confirm: false });
  const [submitted, setSubmitted] = useState(false);
  const [message, setMessage] = useState("");
  const [serverError, setServerError] = useState("");
  const [loading, setLoading] = useState(false);

  const passwordError =
    password.length === 0 ? "La contraseña es obligatoria" : getPasswordErrorMessage(password);
  const confirmError =
    confirmPassword.length === 0
      ? "Confirma tu contraseña"
      : confirmPassword !== password
        ? "Las contraseñas no coinciden"
        : null;

  const visiblePasswordError = touched.password || submitted ? passwordError : null;
  const visibleConfirmError = touched.confirm || submitted ? confirmError : null;

  const missing: string[] = [];
  if (passwordError) {
    if (!password) {
      missing.push("Crea una contraseña segura");
    } else {
      getFailedPasswordRules(password).forEach((rule) => {
        missing.push(`Contraseña: ${rule.label}`);
      });
    }
  }
  if (confirmError) {
    missing.push(
      !confirmPassword ? "Confirma tu contraseña" : "Que ambas contraseñas coincidan"
    );
  }
  const isValid = missing.length === 0;

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitted(true);
    setServerError("");
    if (!isValid) return;

    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });

      const data = await res.json();
      if (res.ok) {
        setMessage("Contraseña actualizada correctamente. Redirigiendo al inicio de sesión...");
        toast.success("Contraseña actualizada");
        setTimeout(() => router.push("/auth/login"), 2000);
      } else {
        setServerError(data.error || "Error al restablecer la contraseña");
      }
    } catch {
      setServerError("Error de conexión con el servidor");
    } finally {
      setLoading(false);
    }
  };

  if (!token) {
    return (
      <main className="flex min-h-[calc(100vh-64px)] flex-col items-center justify-center px-4 py-12">
        <div className="w-full max-w-md rounded-2xl border border-border bg-card p-8 text-center shadow-2xl">
          <h1 className="mb-2 text-xl font-bold text-destructive">Enlace inválido</h1>
          <p className="mb-5 text-sm text-muted-foreground">
            El enlace de recuperación es inválido o ha expirado.
          </p>
          <Link
            href="/auth/forgot-password"
            className="inline-block rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-blue-600"
          >
            Solicitar nuevo enlace
          </Link>
        </div>
      </main>
    );
  }

  if (message) {
    return (
      <main className="flex min-h-[calc(100vh-64px)] flex-col items-center justify-center px-4 py-12">
        <div className="w-full max-w-md rounded-2xl border border-border bg-card p-8 text-center shadow-2xl">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
            <IconCheckCircle className="h-7 w-7" />
          </div>
          <h1 className="mb-2 text-xl font-bold text-foreground">Contraseña actualizada</h1>
          <p className="mb-5 text-sm text-muted-foreground">{message}</p>
          <Link
            href="/auth/login"
            className="inline-block rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-blue-600"
          >
            Ir a iniciar sesión
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="flex min-h-[calc(100vh-64px)] flex-col items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-8 shadow-2xl">
        <h1 className="mb-2 text-center text-2xl font-extrabold text-foreground">
          Nueva Contraseña
        </h1>
        <p className="mb-6 text-center text-xs text-muted-foreground">
          Crea una contraseña segura que cumpla todas las reglas indicadas.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <PasswordField
            id="new-password"
            label="Nueva contraseña"
            value={password}
            onChange={(value) => {
              setPassword(value);
              setTouched((prev) => ({ ...prev, password: true }));
              setServerError("");
            }}
            onBlur={() => setTouched((prev) => ({ ...prev, password: true }))}
            error={visiblePasswordError}
            showRules
            placeholder="Nueva contraseña"
            autoComplete="new-password"
            disabled={loading}
          />

          <PasswordField
            id="confirm-password"
            label="Confirmar contraseña"
            value={confirmPassword}
            onChange={(value) => {
              setConfirmPassword(value);
              setTouched((prev) => ({ ...prev, confirm: true }));
              setServerError("");
            }}
            onBlur={() => setTouched((prev) => ({ ...prev, confirm: true }))}
            error={visibleConfirmError}
            placeholder="Repite tu contraseña"
            autoComplete="new-password"
            disabled={loading}
          />

          <MissingRequirements items={missing} />

          {serverError && (
            <div
              role="alert"
              className="rounded-xl border border-destructive/30 bg-destructive/10 p-3.5 text-xs text-destructive"
            >
              {serverError}
            </div>
          )}

          <button
            type="submit"
            disabled={loading || !isValid}
            className="w-full rounded-xl bg-primary p-3 text-sm font-bold text-primary-foreground transition-colors hover:bg-blue-600 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? "Guardando..." : "Guardar contraseña"}
          </button>
        </form>
      </div>
    </main>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="min-h-[calc(100vh-64px)]" />}>
      <ResetPasswordContent />
    </Suspense>
  );
}
