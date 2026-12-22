import type { Metadata, Viewport } from "next";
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
  applicationName: "UniMarket",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/icons/icon-192x192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512x512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  appleWebApp: {
    capable: true,
    title: "UniMarket",
    statusBarStyle: "black-translucent",
  },
  formatDetection: {
    telephone: false,
  },
};

export const viewport: Viewport = {
  themeColor: "#2563eb",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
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
