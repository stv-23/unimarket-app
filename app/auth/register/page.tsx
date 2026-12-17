"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { useAuth } from "@/components/providers/AuthProvider";
import TermsAndConditions from "@/components/TermsAndConditions";
import CookiePolicy from "@/components/CookiePolicy";
import { IconEye, IconEyeOff, IconShoppingBag } from "@/components/ui/Icons";

const REQUIRE_EMAIL_VERIFICATION =
  process.env.NEXT_PUBLIC_REQUIRE_EMAIL_VERIFICATION === "true";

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
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [cookiePolicyAccepted, setCookiePolicyAccepted] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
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
      setError(data.error || "Error al registrar usuario");
      return;
    }

    await refreshUser();
    toast.success("¡Cuenta creada con éxito! Bienvenido a UniMarket.");
    router.push("/market");
    router.refresh();
  };

  const handleRegister = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");

    if (!termsAccepted || !cookiePolicyAccepted) {
      setError("Debes aceptar los Términos y Condiciones y la Política de Cookies.");
      return;
    }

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
          setError(sendData.error || "No se pudo enviar el código de verificación");
          return;
        }
        toast.success("Código de 6 dígitos enviado a tu correo");
        setStep("otp");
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
          setError(verifyData.error || "Código inválido o expirado");
          return;
        }
      }

      await completeRegistration();
    } catch {
      setError("Error de conexión con el servidor");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="flex flex-col items-center justify-center min-h-[calc(100vh-64px)] px-4 py-10">
      <div className="w-full max-w-md bg-card p-8 rounded-2xl shadow-2xl border border-border">
        <div className="text-center mb-6">
          <div className="w-12 h-12 rounded-xl bg-primary/15 border border-primary/25 text-primary flex items-center justify-center mx-auto mb-3">
            <IconShoppingBag className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-extrabold text-foreground">Crear cuenta</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Únete al marketplace de tu comunidad universitaria
          </p>
        </div>

        <form className="space-y-4" onSubmit={handleRegister}>
          {step === "otp" ? (
            <div className="space-y-4">
              <div className="p-3.5 rounded-xl bg-blue-500/10 border border-blue-500/25 text-xs text-blue-200 leading-relaxed">
                Enviamos un código de 6 dígitos a <strong>{form.email}</strong>. Escríbelo abajo para confirmar tu cuenta.
              </div>
              <div>
                <label htmlFor="otp" className="block text-xs font-medium text-muted-foreground mb-1">
                  Código de verificación
                </label>
                <input
                  id="otp"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  placeholder="000000"
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  className="w-full p-3 bg-input border border-border rounded-xl text-center tracking-[0.4em] text-lg font-bold text-foreground focus:ring-2 focus:ring-primary outline-none"
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  setStep("form");
                  setOtpCode("");
                  setError("");
                }}
                className="text-xs text-muted-foreground hover:text-foreground underline"
              >
                Cambiar datos o correo
              </button>
            </div>
          ) : (
          <>
          <div>
            <label htmlFor="name" className="block text-xs font-medium text-muted-foreground mb-1">
              Nombre completo
            </label>
            <input
              id="name"
              type="text"
              name="name"
              required
              minLength={2}
              maxLength={80}
              placeholder="Ej: Ana García"
              value={form.name}
              onChange={handleChange}
              className="w-full p-3 bg-input border border-border rounded-xl text-sm text-foreground placeholder-muted-foreground focus:ring-2 focus:ring-primary outline-none"
            />
          </div>

          <div>
            <label htmlFor="email" className="block text-xs font-medium text-muted-foreground mb-1">
              Correo electrónico
            </label>
            <input
              id="email"
              type="email"
              name="email"
              required
              autoComplete="email"
              placeholder="tu@universidad.edu"
              value={form.email}
              onChange={handleChange}
              className="w-full p-3 bg-input border border-border rounded-xl text-sm text-foreground placeholder-muted-foreground focus:ring-2 focus:ring-primary outline-none"
            />
          </div>

          <div>
            <label htmlFor="university" className="block text-xs font-medium text-muted-foreground mb-1">
              Universidad / Instituto (opcional)
            </label>
            <input
              id="university"
              type="text"
              name="university"
              maxLength={120}
              placeholder="Ej: Universidad Nacional"
              value={form.university}
              onChange={handleChange}
              className="w-full p-3 bg-input border border-border rounded-xl text-sm text-foreground placeholder-muted-foreground focus:ring-2 focus:ring-primary outline-none"
            />
          </div>

          <div>
            <label htmlFor="password" className="block text-xs font-medium text-muted-foreground mb-1">
              Contraseña
            </label>
            <div className="relative">
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                name="password"
                required
                minLength={8}
                autoComplete="new-password"
                placeholder="Mínimo 8 caracteres, letras y números"
                value={form.password}
                onChange={handleChange}
                className="w-full p-3 pr-10 bg-input border border-border rounded-xl text-sm text-foreground placeholder-muted-foreground focus:ring-2 focus:ring-primary outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                aria-label={showPassword ? "Ocultar contraseña" : "Ver contraseña"}
              >
                {showPassword ? <IconEyeOff className="w-4 h-4" /> : <IconEye className="w-4 h-4" />}
              </button>
            </div>
            <p className="mt-1 text-[11px] text-muted-foreground">
              Usa al menos 8 caracteres combinando letras y números.
            </p>
          </div>

          <div className="space-y-3 pt-2">
            <div className="flex items-start gap-2.5">
              <input
                type="checkbox"
                id="terms"
                checked={termsAccepted}
                onChange={(e) => setTermsAccepted(e.target.checked)}
                className="mt-1 w-4 h-4 rounded border-border bg-input text-primary focus:ring-2 focus:ring-primary cursor-pointer"
              />
              <label htmlFor="terms" className="text-xs text-muted-foreground leading-relaxed cursor-pointer">
                Acepto los <TermsAndConditions /> y soy responsable de las actividades bajo mi cuenta.
              </label>
            </div>

            <div className="flex items-start gap-2.5">
              <input
                type="checkbox"
                id="cookies"
                checked={cookiePolicyAccepted}
                onChange={(e) => setCookiePolicyAccepted(e.target.checked)}
                className="mt-1 w-4 h-4 rounded border-border bg-input text-primary focus:ring-2 focus:ring-primary cursor-pointer"
              />
              <label htmlFor="cookies" className="text-xs text-muted-foreground leading-relaxed cursor-pointer">
                Acepto la <CookiePolicy /> para el funcionamiento seguro de la sesión.
              </label>
            </div>
          </div>
          </>
          )}

          {error && (
            <div className="p-3 rounded-xl bg-destructive/10 border border-destructive/30 text-destructive text-xs font-medium text-center">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading || !termsAccepted || !cookiePolicyAccepted || (step === "otp" && otpCode.length !== 6)}
            className="w-full bg-primary text-primary-foreground p-3 rounded-xl hover:bg-blue-600 transition-colors shadow-lg shadow-blue-950/40 disabled:opacity-50 disabled:cursor-not-allowed font-bold text-sm"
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

        <div className="mt-5 pt-4 border-t border-border text-center text-sm">
          <span className="text-muted-foreground">¿Ya tienes cuenta? </span>
          <Link href="/auth/login" className="text-primary hover:underline font-semibold">
            Inicia Sesión
          </Link>
        </div>
      </div>
    </main>
  );
}
