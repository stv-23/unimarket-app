"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { useAuth } from "@/components/providers/AuthProvider";
import FieldError from "@/components/ui/FieldError";
import GoogleAuthButton from "@/components/ui/GoogleAuthButton";
import MissingRequirements from "@/components/ui/MissingRequirements";
import PasswordField from "@/components/ui/PasswordField";
import { IconShoppingBag } from "@/components/ui/Icons";
import { fieldInputClass, validateEmailField } from "@/lib/validation/form";

function getSafeRedirect(target: string | null): string {
  if (!target || !target.startsWith("/") || target.startsWith("//")) {
    return "/market";
  }
  return target;
}

const OAUTH_ERROR_MESSAGES: Record<string, string> = {
  google_unavailable: "El inicio de sesión con Google no está disponible en este momento.",
  google_cancelled: "Cancelaste el inicio de sesión con Google.",
  google_state: "Tu sesión de Google expiró. Inténtalo de nuevo.",
  google_failed: "No se pudo iniciar sesión con Google. Inténtalo de nuevo.",
  google_unverified_email: "Tu correo de Google no está verificado.",
  google_rate_limited: "Demasiados intentos. Espera unos minutos e inténtalo de nuevo.",
};

function getOAuthErrorMessage(code: string | null): string {
  if (!code) return "";
  return OAUTH_ERROR_MESSAGES[code] ?? "No se pudo iniciar sesión con Google. Inténtalo de nuevo.";
}

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { refreshUser } = useAuth();

  const [form, setForm] = useState({ email: "", password: "" });
  const [touched, setTouched] = useState({ email: false, password: false });
  const [submitted, setSubmitted] = useState(false);
  const [serverError, setServerError] = useState(() =>
    getOAuthErrorMessage(searchParams.get("error"))
  );
  const [loading, setLoading] = useState(false);
  const redirectTo = getSafeRedirect(searchParams.get("redirect"));

  const emailError = validateEmailField(form.email);
  const passwordError = form.password.length === 0 ? "La contraseña es obligatoria" : null;

  const visibleEmailError = touched.email || submitted ? emailError : null;
  const visiblePasswordError = touched.password || submitted ? passwordError : null;

  const missing: string[] = [];
  if (emailError) {
    missing.push(form.email.trim() ? "Un correo electrónico válido" : "Ingresa tu correo electrónico");
  }
  if (passwordError) {
    missing.push("Ingresa tu contraseña");
  }
  const isValid = missing.length === 0;

  const handleEmailChange = (value: string) => {
    setForm((prev) => ({ ...prev, email: value }));
    setTouched((prev) => ({ ...prev, email: true }));
    setServerError("");
  };

  const handlePasswordChange = (value: string) => {
    setForm((prev) => ({ ...prev, password: value }));
    setTouched((prev) => ({ ...prev, password: true }));
    setServerError("");
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitted(true);
    setServerError("");
    if (!isValid) return;

    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();

      if (!res.ok) {
        setServerError(data.error || "Credenciales incorrectas");
        return;
      }

      await refreshUser();
      toast.success("¡Bienvenido de nuevo!");
      router.push(redirectTo);
      router.refresh();
    } catch {
      setServerError("Error de conexión con el servidor");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="flex min-h-[calc(100vh-64px)] flex-col items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-8 shadow-2xl">
        <div className="mb-7 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl border border-primary/25 bg-primary/15 text-primary">
            <IconShoppingBag className="h-6 w-6" />
          </div>
          <h1 className="text-2xl font-extrabold text-foreground">Iniciar sesión</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Accede a tu cuenta universitaria de UniMarket
          </p>
        </div>

        <div className="mb-5">
          <GoogleAuthButton redirectTo={redirectTo} disabled={loading} />
        </div>

        <div className="mb-5 flex items-center gap-3" aria-hidden="true">
          <span className="h-px flex-1 bg-border" />
          <span className="text-xs text-muted-foreground">o con tu correo</span>
          <span className="h-px flex-1 bg-border" />
        </div>

        <form className="space-y-4" onSubmit={handleSubmit} noValidate>
          <div>
            <label htmlFor="email" className="mb-1.5 block text-xs font-medium text-muted-foreground">
              Correo electrónico
            </label>
            <input
              id="email"
              name="email"
              type="email"
              inputMode="email"
              autoComplete="email"
              autoCapitalize="none"
              spellCheck={false}
              enterKeyHint="next"
              placeholder="tu@universidad.edu"
              value={form.email}
              onChange={(e) => handleEmailChange(e.target.value)}
              onBlur={() => setTouched((prev) => ({ ...prev, email: true }))}
              disabled={loading}
              aria-invalid={Boolean(visibleEmailError)}
              aria-describedby={visibleEmailError ? "email-error" : undefined}
              className={fieldInputClass(Boolean(visibleEmailError))}
            />
            <FieldError id="email-error" message={visibleEmailError} />
          </div>

          <PasswordField
            id="password"
            label="Contraseña"
            value={form.password}
            onChange={handlePasswordChange}
            onBlur={() => setTouched((prev) => ({ ...prev, password: true }))}
            error={visiblePasswordError}
            placeholder="••••••••"
            autoComplete="current-password"
            disabled={loading}
          />

          <MissingRequirements items={missing} />

          {serverError && (
            <div
              role="alert"
              className="rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-center text-xs font-medium text-destructive"
            >
              {serverError}
            </div>
          )}

          <button
            type="submit"
            disabled={loading || !isValid}
            className="w-full rounded-xl bg-primary p-3 text-sm font-bold text-primary-foreground shadow-lg shadow-blue-950/40 transition-colors hover:bg-blue-600 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? "Ingresando..." : "Iniciar sesión"}
          </button>
        </form>

        <div className="mt-5 text-center">
          <Link
            href="/auth/forgot-password"
            className="text-xs text-muted-foreground transition-colors hover:text-primary"
          >
            ¿Olvidaste tu contraseña?
          </Link>
        </div>

        <div className="mt-4 border-t border-border pt-4 text-center text-sm">
          <span className="text-muted-foreground">¿No tienes cuenta? </span>
          <Link href="/auth/register" className="font-semibold text-primary hover:underline">
            Regístrate
          </Link>
        </div>
      </div>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-[calc(100vh-64px)]" />}>
      <LoginForm />
    </Suspense>
  );
}
