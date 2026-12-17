"use client";

import Link from "next/link";
import { useState } from "react";
import { usePathname } from "next/navigation";
import { useAuth } from "@/components/providers/AuthProvider";
import UserSidebar from "./UserSidebar";
import Avatar from "./ui/Avatar";
import { IconMenu, IconPlusCircle, IconShoppingBag } from "./ui/Icons";

export default function Navbar() {
  const { user, unreadCount } = useAuth();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const pathname = usePathname();

  const isActive = (href: string) =>
    pathname === href || (href !== "/" && pathname?.startsWith(`${href}/`));

  const navLinkClass = (href: string) =>
    `inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors relative ${
      isActive(href)
        ? "bg-primary/15 text-primary"
        : "text-muted-foreground hover:text-foreground hover:bg-muted/60"
    }`;

  return (
    <>
      <UserSidebar isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} />

      <header className="bg-card/85 backdrop-blur-lg border-b border-border/80 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center gap-3">
              {user && (
                <button
                  type="button"
                  onClick={() => setIsSidebarOpen(true)}
                  className="p-2 -ml-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                  aria-label="Abrir menú lateral"
                >
                  <IconMenu className="w-5 h-5" />
                </button>
              )}

              <Link href={user ? "/home" : "/"} className="flex items-center gap-2.5 group">
                <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white shadow-md shadow-blue-950/50 group-hover:scale-105 transition-transform">
                  <IconShoppingBag className="w-4 h-4" />
                </span>
                <span className="text-xl font-bold tracking-tight bg-gradient-to-r from-white to-slate-300 bg-clip-text text-transparent">
                  UniMarket
                </span>
              </Link>

              <nav className="hidden md:flex items-center gap-1 ml-6" aria-label="Navegación principal">
                {user ? (
                  <>
                    <Link href="/home" className={navLinkClass("/home")}>
                      Inicio
                    </Link>
                    <Link href="/market" className={navLinkClass("/market")}>
                      Mercado
                    </Link>
                    <Link href="/chat" className={navLinkClass("/chat")}>
                      Mensajes
                      {unreadCount > 0 && (
                        <span className="ml-1 bg-destructive text-destructive-foreground text-[11px] font-bold rounded-full h-5 min-w-5 px-1.5 flex items-center justify-center">
                          {unreadCount > 9 ? "9+" : unreadCount}
                        </span>
                      )}
                    </Link>
                    <Link href="/ai-support" className={navLinkClass("/ai-support")}>
                      Soporte IA
                    </Link>
                  </>
                ) : (
                  <Link href="/market" className={navLinkClass("/market")}>
                    Explorar Mercado
                  </Link>
                )}
              </nav>
            </div>

            <div className="flex items-center gap-3">
              {user ? (
                <>
                  <Link
                    href="/market/create"
                    className="inline-flex items-center gap-1.5 bg-primary text-primary-foreground px-3.5 py-2 rounded-lg text-sm font-semibold hover:bg-blue-600 transition-colors shadow-lg shadow-blue-950/40"
                  >
                    <IconPlusCircle className="w-4 h-4" />
                    <span className="hidden sm:inline">Vender</span>
                  </Link>
                  <Link
                    href="/profile"
                    className="flex items-center gap-2.5 pl-1 pr-2.5 py-1 rounded-full hover:bg-muted/70 border border-transparent hover:border-border transition-colors"
                    title="Mi perfil"
                  >
                    <Avatar name={user.name} src={user.profilePicture} size="sm" />
                    <span className="hidden sm:inline text-sm font-medium text-foreground max-w-[130px] truncate">
                      {user.name}
                    </span>
                  </Link>
                </>
              ) : (
                <div className="flex items-center gap-2">
                  <Link
                    href="/auth/login"
                    className="text-muted-foreground hover:text-foreground px-3 py-2 rounded-lg text-sm font-medium transition-colors"
                  >
                    Iniciar Sesión
                  </Link>
                  <Link
                    href="/auth/register"
                    className="bg-primary text-primary-foreground px-4 py-2 rounded-lg text-sm font-semibold hover:bg-blue-600 transition-colors shadow-lg shadow-blue-950/40"
                  >
                    Registrarse
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>
    </>
  );
}
