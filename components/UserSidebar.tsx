"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/components/providers/AuthProvider";
import Avatar from "./ui/Avatar";
import TermsAndConditions from "./TermsAndConditions";
import CookiePolicy from "./CookiePolicy";
import {
  IconBot,
  IconEdit,
  IconHome,
  IconLogOut,
  IconMessage,
  IconPlusCircle,
  IconShoppingBag,
  IconUser,
  IconX,
} from "./ui/Icons";

interface UserSidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function UserSidebar({ isOpen, onClose }: UserSidebarProps) {
  const pathname = usePathname();
  const { user, unreadCount, logout } = useAuth();

  if (!user) return null;

  const menuItems = [
    { href: "/home", label: "Inicio", Icon: IconHome },
    { href: "/market", label: "Mercado", Icon: IconShoppingBag },
    { href: "/market/create", label: "Vender Producto", Icon: IconPlusCircle },
    { href: "/chat", label: "Mensajes", Icon: IconMessage, badge: unreadCount },
    { href: "/ai-support", label: "Asistente IA", Icon: IconBot },
    { href: "/profile", label: "Mi Perfil", Icon: IconUser },
    { href: "/profile/edit", label: "Editar Perfil", Icon: IconEdit },
  ];

  const handleLogout = async () => {
    onClose();
    await logout();
  };

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/65 backdrop-blur-sm z-40 transition-opacity"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed top-0 left-0 h-full w-80 max-w-[85vw] bg-card border-r border-border z-50 transform transition-transform duration-300 ease-out flex flex-col ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
        aria-label="Menú lateral de usuario"
      >
        <div className="flex items-center justify-between px-5 h-16 border-b border-border">
          <span className="text-lg font-bold text-primary">UniMarket</span>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-muted-foreground hover:text-foreground hover:bg-muted rounded-lg transition-colors"
            aria-label="Cerrar menú"
          >
            <IconX className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 border-b border-border bg-muted/25">
          <div className="flex items-center gap-3">
            <Avatar name={user.name} src={user.profilePicture} size="md" />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-foreground truncate">{user.name}</p>
              <p className="text-xs text-muted-foreground truncate">{user.email}</p>
              {user.university && (
                <p className="text-[11px] text-primary mt-0.5 truncate">{user.university}</p>
              )}
            </div>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {menuItems.map(({ href, label, Icon, badge }) => {
            const active = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                onClick={onClose}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  active
                    ? "bg-primary/15 text-primary border border-primary/20"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{label}</span>
                {typeof badge === "number" && badge > 0 && (
                  <span className="ml-auto bg-destructive text-destructive-foreground text-xs font-bold rounded-full h-5 min-w-5 px-1.5 flex items-center justify-center">
                    {badge > 9 ? "9+" : badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="px-5 py-4 border-t border-border space-y-2">
          <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
            Legal
          </p>
          <div className="flex flex-col items-start gap-1.5">
            <TermsAndConditions />
            <CookiePolicy />
          </div>
        </div>

        <div className="p-3 border-t border-border">
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-destructive hover:bg-destructive/10 transition-colors"
          >
            <IconLogOut className="w-4 h-4" />
            <span>Cerrar Sesión</span>
          </button>
        </div>
      </aside>
    </>
  );
}
