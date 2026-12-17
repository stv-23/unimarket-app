"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/providers/AuthProvider";
import type { Product } from "@/lib/types";
import {
  IconBot,
  IconMessage,
  IconPlusCircle,
  IconShoppingBag,
  IconUser,
} from "@/components/ui/Icons";

export default function DashboardHomePage() {
  const { user, loading, unreadCount } = useAuth();
  const router = useRouter();
  const [stats, setStats] = useState({ active: 0, sold: 0 });

  useEffect(() => {
    if (!loading && !user) {
      router.replace("/auth/login?redirect=/home");
    }
  }, [loading, user, router]);

  useEffect(() => {
    if (!user) return;
    fetch(`/api/products?sellerId=${user.id}&limit=48`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!data?.products) return;
        const list = data.products as Product[];
        setStats({
          active: list.filter((p) => !p.isSold).length,
          sold: list.filter((p) => p.isSold).length,
        });
      })
      .catch(() => undefined);
  }, [user]);

  if (loading || !user) {
    return (
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="h-10 w-64 bg-card rounded-lg animate-pulse mb-8" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-36 bg-card border border-border rounded-2xl animate-pulse" />
          ))}
        </div>
      </main>
    );
  }

  const quickCards = [
    {
      href: "/market",
      title: "Explorar Mercado",
      description: "Busca libros, electrónica, ropa y tutorías disponibles en tu campus.",
      Icon: IconShoppingBag,
      accent: "text-blue-400 bg-blue-500/15 border-blue-500/25",
    },
    {
      href: "/market/create",
      title: "Publicar Producto",
      description: "Sube una foto, fija tu precio y empieza a recibir mensajes al instante.",
      Icon: IconPlusCircle,
      accent: "text-emerald-400 bg-emerald-500/15 border-emerald-500/25",
    },
    {
      href: "/chat",
      title: "Mensajes",
      description:
        unreadCount > 0
          ? `Tienes ${unreadCount} mensaje${unreadCount === 1 ? "" : "s"} sin leer.`
          : "Revisa tus conversaciones con compradores y vendedores.",
      Icon: IconMessage,
      accent: "text-amber-400 bg-amber-500/15 border-amber-500/25",
    },
    {
      href: "/profile",
      title: "Mi Perfil y Ventas",
      description: "Administra tus publicaciones activas, historial de ventas y datos personales.",
      Icon: IconUser,
      accent: "text-purple-400 bg-purple-500/15 border-purple-500/25",
    },
    {
      href: "/ai-support",
      title: "Soporte IA",
      description: "¿Tienes dudas? Consulta al asistente virtual de UniMarket 24/7.",
      Icon: IconBot,
      accent: "text-indigo-400 bg-indigo-500/15 border-indigo-500/25",
    },
  ];

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 min-h-[calc(100vh-64px)]">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div>
          <p className="text-sm font-medium text-primary">Panel principal</p>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-foreground tracking-tight mt-1">
            Hola, {user.name}
          </h1>
          {user.university && (
            <p className="text-sm text-muted-foreground mt-1">{user.university}</p>
          )}
        </div>
        <Link
          href="/market/create"
          className="inline-flex items-center justify-center gap-2 bg-primary text-primary-foreground px-5 py-2.5 rounded-xl font-semibold hover:bg-blue-600 transition-colors shadow-lg shadow-blue-950/40"
        >
          <IconPlusCircle className="w-4 h-4" />
          Vender un producto
        </Link>
      </div>

      {/* Summary metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-10">
        <div className="bg-card border border-border rounded-2xl p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            Publicaciones activas
          </p>
          <p className="mt-2 text-3xl font-extrabold text-foreground">{stats.active}</p>
        </div>
        <div className="bg-card border border-border rounded-2xl p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            Productos vendidos
          </p>
          <p className="mt-2 text-3xl font-extrabold text-emerald-400">{stats.sold}</p>
        </div>
        <div className="bg-card border border-border rounded-2xl p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            Mensajes sin leer
          </p>
          <p className="mt-2 text-3xl font-extrabold text-primary">{unreadCount}</p>
        </div>
      </div>

      {/* Quick navigation */}
      <h2 className="text-lg font-bold text-foreground mb-4">Accesos rápidos</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {quickCards.map(({ href, title, description, Icon, accent }) => (
          <Link
            key={href}
            href={href}
            className="group bg-card border border-border rounded-2xl p-6 hover:border-primary/50 hover:shadow-xl hover:shadow-blue-950/25 transition-all duration-200 hover:-translate-y-0.5"
          >
            <div className={`w-11 h-11 rounded-xl border flex items-center justify-center mb-4 ${accent}`}>
              <Icon className="w-5 h-5" />
            </div>
            <h3 className="text-lg font-bold text-foreground group-hover:text-primary transition-colors">
              {title}
            </h3>
            <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{description}</p>
          </Link>
        ))}
      </div>
    </main>
  );
}
