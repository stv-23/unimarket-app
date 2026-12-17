"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";

function ResetPasswordContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token");

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (password !== confirmPassword) {
      setError("Las contraseñas no coinciden");
      return;
    }

    setLoading(true);
    setMessage("");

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
        setError(data.error || "Error al restablecer la contraseña");
      }
    } catch {
      setError("Error de conexión con el servidor");
    } finally {
      setLoading(false);
    }
  };

  if (!token) {
    return (
      <main className="flex flex-col items-center justify-center min-h-[calc(100vh-64px)] px-4 py-12">
        <div className="bg-card p-8 rounded-2xl shadow-2xl border border-border w-full max-w-md text-center">
          <h1 className="text-xl font-bold text-destructive mb-2">Enlace inválido</h1>
          <p className="text-sm text-muted-foreground mb-5">
            El enlace de recuperación es inválido o ha expirado.
          </p>
          <Link
            href="/auth/forgot-password"
            className="inline-block bg-primary text-primary-foreground px-5 py-2.5 rounded-xl text-sm font-semibold hover:bg-blue-600 transition-colors"
          >
            Solicitar nuevo enlace
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="flex flex-col items-center justify-center min-h-[calc(100vh-64px)] px-4 py-12">
      <div className="bg-card p-8 rounded-2xl shadow-2xl border border-border w-full max-w-md">
        <h1 className="text-2xl font-extrabold text-foreground mb-2 text-center">
          Nueva Contraseña
        </h1>
        <p className="text-xs text-muted-foreground text-center mb-6">
          Debe tener al menos 8 caracteres, incluyendo letras y números.
        </p>

        {message && (
          <div className="bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 p-3.5 rounded-xl mb-4 text-xs">
            {message}
          </div>
        )}
        {error && (
          <div className="bg-destructive/10 border border-destructive/30 text-destructive p-3.5 rounded-xl mb-4 text-xs">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="password"
            placeholder="Nueva contraseña"
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full p-3 bg-input border border-border rounded-xl text-sm text-foreground placeholder-muted-foreground focus:ring-2 focus:ring-primary outline-none"
          />
          <input
            type="password"
            placeholder="Confirmar contraseña"
            required
            minLength={8}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="w-full p-3 bg-input border border-border rounded-xl text-sm text-foreground placeholder-muted-foreground focus:ring-2 focus:ring-primary outline-none"
          />
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-primary text-primary-foreground p-3 rounded-xl font-bold text-sm hover:bg-blue-600 transition-colors disabled:opacity-50"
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
