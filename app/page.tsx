"use client";

import Link from "next/link";
import { useAuth } from "@/components/providers/AuthProvider";
import InstallPrompt from "@/components/InstallPrompt";
import {
  IconBot,
  IconGraduationCap,
  IconMessage,
  IconShieldCheck,
  IconShoppingBag,
} from "@/components/ui/Icons";

export default function LandingPage() {
  const { user, loading } = useAuth();

  return (
    <main className="min-h-[calc(100vh-64px)] bg-background relative overflow-hidden">
      {/* Subtle radial glow */}
      <div
        className="pointer-events-none absolute -top-40 left-1/2 -translate-x-1/2 w-[780px] h-[420px] rounded-full bg-blue-600/15 blur-3xl"
        aria-hidden="true"
      />

      <section className="relative max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-20 text-center">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-primary/10 border border-primary/25 text-primary text-xs font-semibold mb-6">
          <IconGraduationCap className="w-4 h-4" />
          <span>Marketplace exclusivo para estudiantes universitarios</span>
        </div>

        <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-foreground max-w-3xl mx-auto leading-tight">
          Compra, vende e intercambia en{" "}
          <span className="bg-gradient-to-r from-blue-400 to-indigo-400 bg-clip-text text-transparent">
            tu campus
          </span>
        </h1>

        <p className="mt-5 text-base sm:text-lg text-muted-foreground max-w-2xl mx-auto leading-relaxed">
          Libros, electrónica, tutorías y artículos universitarios entre estudiantes de confianza.
          Publica en segundos, chatea directo y coordina entregas seguras dentro de tu universidad.
        </p>

        <div className="mt-9 flex flex-col sm:flex-row items-center justify-center gap-4">
          {!loading && user ? (
            <>
              <Link
                href="/market"
                className="w-full sm:w-auto px-7 py-3.5 bg-primary text-primary-foreground rounded-xl font-semibold hover:bg-blue-600 transition-all shadow-lg shadow-blue-950/50 inline-flex items-center justify-center gap-2"
              >
                <IconShoppingBag className="w-5 h-5" />
                Explorar Mercado
              </Link>
              <Link
                href="/home"
                className="w-full sm:w-auto px-7 py-3.5 bg-card text-foreground border border-border rounded-xl font-semibold hover:border-primary/50 hover:bg-muted/60 transition-all inline-flex items-center justify-center"
              >
                Ir a mi Panel
              </Link>
            </>
          ) : (
            <>
              <Link
                href="/auth/register"
                className="w-full sm:w-auto px-7 py-3.5 bg-primary text-primary-foreground rounded-xl font-semibold hover:bg-blue-600 transition-all shadow-lg shadow-blue-950/50"
              >
                Crear cuenta gratis
              </Link>
              <Link
                href="/market"
                className="w-full sm:w-auto px-7 py-3.5 bg-card text-foreground border border-border rounded-xl font-semibold hover:border-primary/50 hover:bg-muted/60 transition-all"
              >
                Ver productos
              </Link>
            </>
          )}
        </div>

        {/* Feature cards */}
        <div className="mt-20 grid grid-cols-1 md:grid-cols-3 gap-6 text-left">
          <div className="bg-card/80 border border-border rounded-2xl p-6 hover:border-primary/40 transition-colors">
            <div className="w-11 h-11 rounded-xl bg-blue-500/15 border border-blue-500/25 flex items-center justify-center text-blue-400 mb-4">
              <IconShieldCheck className="w-5 h-5" />
            </div>
            <h2 className="text-lg font-bold text-foreground">Seguridad primero</h2>
            <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
              Sesiones protegidas con cookies HttpOnly, validación estricta de datos y sin exposición pública de tu correo.
            </p>
          </div>

          <div className="bg-card/80 border border-border rounded-2xl p-6 hover:border-primary/40 transition-colors">
            <div className="w-11 h-11 rounded-xl bg-emerald-500/15 border border-emerald-500/25 flex items-center justify-center text-emerald-400 mb-4">
              <IconMessage className="w-5 h-5" />
            </div>
            <h2 className="text-lg font-bold text-foreground">Chat directo y alertas</h2>
            <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
              Comunícate en tiempo real con compradores o vendedores y recibe notificaciones push en tu dispositivo.
            </p>
          </div>

          <div className="bg-card/80 border border-border rounded-2xl p-6 hover:border-primary/40 transition-colors">
            <div className="w-11 h-11 rounded-xl bg-indigo-500/15 border border-indigo-500/25 flex items-center justify-center text-indigo-400 mb-4">
              <IconBot className="w-5 h-5" />
            </div>
            <h2 className="text-lg font-bold text-foreground">Asistente IA integrado</h2>
            <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
              Resuelve dudas sobre cómo publicar, comprar seguro o gestionar tu cuenta al instante con soporte inteligente.
            </p>
          </div>
        </div>
      </section>

      <InstallPrompt />
    </main>
  );
}
