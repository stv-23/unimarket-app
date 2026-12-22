"use client";

import { useState } from "react";
import Link from "next/link";
import FieldError from "@/components/ui/FieldError";
import MissingRequirements from "@/components/ui/MissingRequirements";
import { IconArrowLeft, IconCheckCircle } from "@/components/ui/Icons";
import { fieldInputClass, validateEmailField } from "@/lib/validation/form";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [touched, setTouched] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [message, setMessage] = useState("");
  const [devResetUrl, setDevResetUrl] = useState("");
  const [serverError, setServerError] = useState("");
  const [loading, setLoading] = useState(false);

  const emailError = validateEmailField(email);
  const visibleEmailError = touched || submitted ? emailError : null;
  const missing: string[] = emailError
    ? [email.trim() ? "Un correo electrónico válido" : "Ingresa tu correo electrónico"]
    : [];
  const isValid = missing.length === 0;

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitted(true);
    setMessage("");
    setDevResetUrl("");
    setServerError("");
    if (!isValid) return;

    setLoading(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });

      const data = await res.json();
      if (res.ok) {
        setMessage(
          data.message ||
            "Si el correo está registrado, recibirás un enlace para restablecer tu contraseña."
        );
        // Development helper: the API returns the link when no email provider is configured.
        setDevResetUrl(typeof data.devResetUrl === "string" ? data.devResetUrl : "");
      } else {
        setServerError(data.error || "No se pudo procesar la solicitud");
      }
    } catch {
      setServerError("Error de conexión con el servidor");
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setEmail("");
    setTouched(false);
    setSubmitted(false);
    setMessage("");
    setDevResetUrl("");
    setServerError("");
  };

  return (
    <main className="flex min-h-[calc(100vh-64px)] flex-col items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-8 shadow-2xl">
        <h1 className="text-center text-2xl font-extrabold text-foreground">
          Recuperar Contraseña
        </h1>
        <p className="mb-6 mt-2 text-center text-sm text-muted-foreground">
          Ingresa tu correo electrónico y te enviaremos un enlace seguro para restablecerla.
        </p>

        {message ? (
          <div className="space-y-4">
            <div
              role="status"
              className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3.5 text-xs leading-relaxed text-emerald-200"
            >
              <p className="flex items-start gap-2">
                <IconCheckCircle className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                <span>{message}</span>
              </p>
              <p className="mt-2 text-emerald-200/80">
                Revisa tu bandeja de entrada y la carpeta de spam. El enlace expira en 1 hora.
              </p>
            </div>
            {devResetUrl && (
              <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs leading-relaxed text-amber-100">
                <p className="font-semibold text-amber-200">
                  Modo desarrollo: no hay un servicio de correo configurado.
                </p>
                <p className="mt-1 text-amber-200/80">
                  Usa directamente este enlace (solo visible en desarrollo):
                </p>
                <a
                  href={devResetUrl}
                  className="mt-2 inline-block break-all font-semibold text-amber-50 underline decoration-amber-300/60 underline-offset-2 transition-colors hover:text-white"
                >
                  Restablecer contraseña
                </a>
              </div>
            )}
            <button
              type="button"
              onClick={resetForm}
              className="w-full rounded-xl border border-border bg-secondary p-3 text-sm font-medium text-secondary-foreground transition-colors hover:bg-slate-700"
            >
              Enviar a otro correo
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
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
                enterKeyHint="send"
                placeholder="correo@ejemplo.com"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setTouched(true);
                  setServerError("");
                }}
                onBlur={() => setTouched(true)}
                disabled={loading}
                aria-invalid={Boolean(visibleEmailError)}
                aria-describedby={visibleEmailError ? "email-error" : undefined}
                className={fieldInputClass(Boolean(visibleEmailError))}
              />
              <FieldError id="email-error" message={visibleEmailError} />
            </div>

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
              {loading ? "Enviando..." : "Enviar enlace de recuperación"}
            </button>
          </form>
        )}

        <div className="mt-5 text-center">
          <Link
            href="/auth/login"
            className="inline-flex items-center gap-1.5 text-xs text-muted-foreground transition-colors hover:text-primary"
          >
            <IconArrowLeft className="h-3.5 w-3.5" />
            Volver al inicio de sesión
          </Link>
        </div>
      </div>
    </main>
  );
}
