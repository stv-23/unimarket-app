"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { useAuth } from "@/components/providers/AuthProvider";
import TermsAndConditions from "@/components/TermsAndConditions";
import CookiePolicy from "@/components/CookiePolicy";
import FieldError from "@/components/ui/FieldError";
import GoogleAuthButton from "@/components/ui/GoogleAuthButton";
import MissingRequirements from "@/components/ui/MissingRequirements";
import PasswordField from "@/components/ui/PasswordField";
import { IconShoppingBag } from "@/components/ui/Icons";
import {
  fieldInputClass,
  validateEmailField,
  validateNameField,
  validateUniversityField,
} from "@/lib/validation/form";
import {
  getFailedPasswordRules,
  getPasswordErrorMessage,
} from "@/lib/validation/password";

const REQUIRE_EMAIL_VERIFICATION =
  process.env.NEXT_PUBLIC_REQUIRE_EMAIL_VERIFICATION === "true";

type RegisterField = "name" | "email" | "university" | "password" | "terms" | "cookies" | "otp";

export default function RegisterPage() {
  const router = useRouter();
  const { refreshUser } = useAuth();

  const [form, setForm] = useState({
    name: "",
    email: "",
    university: "",
    password: "",
  });
  const [step, setStep] = useState<"form" | "otp">("form");
  const [otpCode, setOtpCode] = useState("");
  const [touched, setTouched] = useState<Record<RegisterField, boolean>>({
    name: false,
    email: false,
    university: false,
    password: false,
    terms: false,
    cookies: false,
    otp: false,
  });
  const [submitted, setSubmitted] = useState(false);
  const [serverError, setServerError] = useState("");
  const [loading, setLoading] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [cookiePolicyAccepted, setCookiePolicyAccepted] = useState(false);

  const nameError = validateNameField(form.name);
  const emailError = validateEmailField(form.email);
  const universityError = validateUniversityField(form.university);
  const passwordError =
    form.password.length === 0
      ? "La contraseña es obligatoria"
      : getPasswordErrorMessage(form.password);
  const termsError = termsAccepted ? null : "Debes aceptar los Términos y Condiciones";
  const cookiesError = cookiePolicyAccepted ? null : "Debes aceptar la Política de Cookies";
  const otpError = /^\d{6}$/.test(otpCode)
    ? null
    : "El código debe tener exactamente 6 dígitos";

  const showError = (field: RegisterField, error: string | null) =>
    touched[field] || submitted ? error : null;

  const missing: string[] = [];
  if (step === "otp") {
    if (otpError) {
      missing.push(otpCode.length === 0 ? "Ingresa el código de 6 dígitos" : "Un código de 6 dígitos válido");
    }
  } else {
    if (nameError) {
      missing.push(
        form.name.trim() ? nameError : "Ingresa tu nombre completo"
      );
    }
    if (emailError) {
      missing.push(
        form.email.trim() ? "Un correo electrónico válido" : "Ingresa tu correo electrónico"
      );
    }
    if (universityError) {
      missing.push(universityError);
    }
    if (passwordError) {
      if (!form.password) {
        missing.push("Crea una contraseña segura");
      } else {
        getFailedPasswordRules(form.password).forEach((rule) => {
          missing.push(`Contraseña: ${rule.label}`);
        });
      }
    }
    if (termsError) missing.push("Acepta los Términos y Condiciones");
    if (cookiesError) missing.push("Acepta la Política de Cookies");
  }
  const isValid = missing.length === 0;

  const updateField = (field: "name" | "email" | "university" | "password", value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setTouched((prev) => ({ ...prev, [field]: true }));
    setServerError("");
  };

  const completeRegistration = async () => {
    const res = await fetch("/api/auth/save-user", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: form.name.trim(),
        email: form.email.trim(),
        university: form.university.trim() || undefined,
        password: form.password,
        termsAccepted: true,
        cookiePolicyAccepted: true,
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      setServerError(data.error || "Error al registrar usuario");
      return;
    }

    await refreshUser();
    toast.success("¡Cuenta creada con éxito! Bienvenido a UniMarket.");
    router.push("/market");
    router.refresh();
  };

  const handleRegister = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitted(true);
    setServerError("");
    if (!isValid) return;

    setLoading(true);
    try {
      if (REQUIRE_EMAIL_VERIFICATION && step === "form") {
        const sendRes = await fetch("/api/auth/send-code", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: form.email.trim() }),
        });
        const sendData = await sendRes.json();
        if (!sendRes.ok) {
          setServerError(sendData.error || "No se pudo enviar el código de verificación");
          return;
        }
        toast.success("Código de 6 dígitos enviado a tu correo");
        setStep("otp");
        setOtpCode("");
        setSubmitted(false);
        setTouched((prev) => ({ ...prev, otp: false }));
        return;
      }

      if (REQUIRE_EMAIL_VERIFICATION && step === "otp") {
        const verifyRes = await fetch("/api/auth/verify-code", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: form.email.trim(), code: otpCode.trim() }),
        });
        const verifyData = await verifyRes.json();
        if (!verifyRes.ok || !verifyData.ok) {
          setServerError(verifyData.error || "Código inválido o expirado");
          return;
        }
      }

      await completeRegistration();
    } catch {
      setServerError("Error de conexión con el servidor");
    } finally {
      setLoading(false);
    }
  };

  const resetToFormStep = () => {
    setStep("form");
    setOtpCode("");
    setSubmitted(false);
    setServerError("");
    setTouched((prev) => ({ ...prev, otp: false }));
  };

  return (
    <main className="flex min-h-[calc(100vh-64px)] flex-col items-center justify-center px-4 py-10">
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-8 shadow-2xl">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl border border-primary/25 bg-primary/15 text-primary">
            <IconShoppingBag className="h-6 w-6" />
          </div>
          <h1 className="text-2xl font-extrabold text-foreground">Crear cuenta</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Únete al marketplace de tu comunidad universitaria
          </p>
        </div>

        {step === "form" && (
          <>
            <div className="mb-4">
              <GoogleAuthButton disabled={loading} />
            </div>
            <p className="mb-4 text-center text-[11px] leading-relaxed text-muted-foreground">
              Al continuar con Google aceptas los <TermsAndConditions /> y la <CookiePolicy />.
            </p>
            <div className="mb-5 flex items-center gap-3" aria-hidden="true">
              <span className="h-px flex-1 bg-border" />
              <span className="text-xs text-muted-foreground">o regístrate con tu correo</span>
              <span className="h-px flex-1 bg-border" />
            </div>
          </>
        )}

        <form className="space-y-4" onSubmit={handleRegister} noValidate>
          {step === "otp" ? (
            <div className="space-y-4">
              <div className="rounded-xl border border-blue-500/25 bg-blue-500/10 p-3.5 text-xs leading-relaxed text-blue-200">
                Enviamos un código de 6 dígitos a <strong>{form.email}</strong>. Escríbelo abajo para confirmar tu cuenta.
              </div>
              <div>
                <label htmlFor="otp" className="mb-1.5 block text-xs font-medium text-muted-foreground">
                  Código de verificación
                </label>
                <input
                  id="otp"
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  autoComplete="one-time-code"
                  enterKeyHint="done"
                  maxLength={6}
                  placeholder="000000"
                  value={otpCode}
                  onChange={(e) => {
                    setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6));
                    setTouched((prev) => ({ ...prev, otp: true }));
                    setServerError("");
                  }}
                  onBlur={() => setTouched((prev) => ({ ...prev, otp: true }))}
                  disabled={loading}
                  aria-invalid={Boolean(showError("otp", otpError))}
                  aria-describedby={showError("otp", otpError) ? "otp-error" : undefined}
                  className={fieldInputClass(
                    Boolean(showError("otp", otpError)),
                    "text-center text-lg font-bold tracking-[0.4em]"
                  )}
                />
                <FieldError id="otp-error" message={showError("otp", otpError)} />
              </div>
              <button
                type="button"
                onClick={resetToFormStep}
                disabled={loading}
                className="text-xs text-muted-foreground underline transition-colors hover:text-foreground disabled:opacity-50"
              >
                Cambiar datos o correo
              </button>
            </div>
          ) : (
            <>
              <div>
                <label htmlFor="name" className="mb-1.5 block text-xs font-medium text-muted-foreground">
                  Nombre completo
                </label>
                <input
                  id="name"
                  type="text"
                  name="name"
                  autoComplete="name"
                  autoCapitalize="words"
                  enterKeyHint="next"
                  maxLength={80}
                  placeholder="Ej: Ana García"
                  value={form.name}
                  onChange={(e) => updateField("name", e.target.value)}
                  onBlur={() => setTouched((prev) => ({ ...prev, name: true }))}
                  disabled={loading}
                  aria-invalid={Boolean(showError("name", nameError))}
                  aria-describedby={showError("name", nameError) ? "name-error" : undefined}
                  className={fieldInputClass(Boolean(showError("name", nameError)))}
                />
                <FieldError id="name-error" message={showError("name", nameError)} />
              </div>

              <div>
                <label htmlFor="email" className="mb-1.5 block text-xs font-medium text-muted-foreground">
                  Correo electrónico
                </label>
                <input
                  id="email"
                  type="email"
                  name="email"
                  inputMode="email"
                  autoComplete="email"
                  autoCapitalize="none"
                  spellCheck={false}
                  enterKeyHint="next"
                  placeholder="tu@universidad.edu"
                  value={form.email}
                  onChange={(e) => updateField("email", e.target.value)}
                  onBlur={() => setTouched((prev) => ({ ...prev, email: true }))}
                  disabled={loading}
                  aria-invalid={Boolean(showError("email", emailError))}
                  aria-describedby={showError("email", emailError) ? "email-error" : undefined}
                  className={fieldInputClass(Boolean(showError("email", emailError)))}
                />
                <FieldError id="email-error" message={showError("email", emailError)} />
              </div>

              <div>
                <label htmlFor="university" className="mb-1.5 block text-xs font-medium text-muted-foreground">
                  Universidad / Instituto (opcional)
                </label>
                <input
                  id="university"
                  type="text"
                  name="university"
                  autoComplete="organization"
                  autoCapitalize="words"
                  maxLength={120}
                  placeholder="Ej: Universidad Nacional"
                  value={form.university}
                  onChange={(e) => updateField("university", e.target.value)}
                  onBlur={() => setTouched((prev) => ({ ...prev, university: true }))}
                  disabled={loading}
                  aria-invalid={Boolean(showError("university", universityError))}
                  aria-describedby={
                    showError("university", universityError) ? "university-error" : undefined
                  }
                  className={fieldInputClass(Boolean(showError("university", universityError)))}
                />
                <FieldError
                  id="university-error"
                  message={showError("university", universityError)}
                />
              </div>

              <PasswordField
                id="password"
                label="Contraseña"
                value={form.password}
                onChange={(value) => updateField("password", value)}
                onBlur={() => setTouched((prev) => ({ ...prev, password: true }))}
                error={showError("password", passwordError)}
                showRules
                placeholder="Crea una contraseña segura"
                autoComplete="new-password"
                disabled={loading}
              />

              <div className="space-y-3 pt-2">
                <div>
                  <div className="flex items-start gap-2.5">
                    <input
                      type="checkbox"
                      id="terms"
                      checked={termsAccepted}
                      onChange={(e) => {
                        setTermsAccepted(e.target.checked);
                        setTouched((prev) => ({ ...prev, terms: true }));
                        setServerError("");
                      }}
                      aria-invalid={Boolean(showError("terms", termsError))}
                      aria-describedby={showError("terms", termsError) ? "terms-error" : undefined}
                      className="mt-1 h-4 w-4 cursor-pointer rounded border-border bg-input text-primary focus:ring-2 focus:ring-primary"
                    />
                    <label htmlFor="terms" className="cursor-pointer text-xs leading-relaxed text-muted-foreground">
                      Acepto los <TermsAndConditions /> y soy responsable de las actividades bajo mi cuenta.
                    </label>
                  </div>
                  <FieldError id="terms-error" message={showError("terms", termsError)} />
                </div>

                <div>
                  <div className="flex items-start gap-2.5">
                    <input
                      type="checkbox"
                      id="cookies"
                      checked={cookiePolicyAccepted}
                      onChange={(e) => {
                        setCookiePolicyAccepted(e.target.checked);
                        setTouched((prev) => ({ ...prev, cookies: true }));
                        setServerError("");
                      }}
                      aria-invalid={Boolean(showError("cookies", cookiesError))}
                      aria-describedby={showError("cookies", cookiesError) ? "cookies-error" : undefined}
                      className="mt-1 h-4 w-4 cursor-pointer rounded border-border bg-input text-primary focus:ring-2 focus:ring-primary"
                    />
                    <label htmlFor="cookies" className="cursor-pointer text-xs leading-relaxed text-muted-foreground">
                      Acepto la <CookiePolicy /> para el funcionamiento seguro de la sesión.
                    </label>
                  </div>
                  <FieldError id="cookies-error" message={showError("cookies", cookiesError)} />
                </div>
              </div>
            </>
          )}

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
            {loading
              ? "Procesando..."
              : step === "otp"
                ? "Verificar y crear cuenta"
                : REQUIRE_EMAIL_VERIFICATION
                  ? "Continuar y verificar correo"
                  : "Crear cuenta"}
          </button>
        </form>

        <div className="mt-5 border-t border-border pt-4 text-center text-sm">
          <span className="text-muted-foreground">¿Ya tienes cuenta? </span>
          <Link href="/auth/login" className="font-semibold text-primary hover:underline">
            Inicia Sesión
          </Link>
        </div>
      </div>
    </main>
  );
}
