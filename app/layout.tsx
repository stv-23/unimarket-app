import type { Metadata } from "next";
import { Toaster } from "sonner";
import Navbar from "@/components/Navbar";
import ServiceWorkerRegister from "@/components/ServiceWorkerRegister";
import { AuthProvider } from "@/components/providers/AuthProvider";
import { FavoritesProvider } from "@/components/providers/FavoritesProvider";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "UniMarket — Mercado Universitario",
    template: "%s | UniMarket",
  },
  description:
    "Plataforma segura para comprar, vender e intercambiar productos dentro de tu comunidad universitaria.",
  manifest: "/manifest.webmanifest",
};

export const viewport = {
  themeColor: "#2563eb",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" className="dark">
      <body className="antialiased bg-background text-foreground">
        <AuthProvider>
          <FavoritesProvider>
            <Navbar />
            {children}
            <Toaster richColors position="top-right" theme="dark" />
            <ServiceWorkerRegister />
          </FavoritesProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
