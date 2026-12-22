import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "UniMarket — Mercado Universitario",
    short_name: "UniMarket",
    description: "Tu mercado universitario de confianza: compra, vende e intercambia productos en tu campus.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    display_override: ["standalone", "minimal-ui"],
    orientation: "portrait-primary",
    background_color: "#030712",
    theme_color: "#2563eb",
    lang: "es",
    dir: "ltr",
    categories: ["shopping", "education", "social"],
    icons: [
      {
        src: "/icons/icon-192x192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512x512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-maskable-512x512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
    shortcuts: [
      {
        name: "Explorar mercado",
        short_name: "Mercado",
        description: "Ver productos disponibles",
        url: "/market",
        icons: [{ src: "/icons/icon-192x192.png", sizes: "192x192", type: "image/png" }],
      },
      {
        name: "Publicar producto",
        short_name: "Publicar",
        description: "Crear una nueva publicación",
        url: "/market/create",
        icons: [{ src: "/icons/icon-192x192.png", sizes: "192x192", type: "image/png" }],
      },
      {
        name: "Mis mensajes",
        short_name: "Chat",
        description: "Abrir conversaciones",
        url: "/chat",
        icons: [{ src: "/icons/icon-192x192.png", sizes: "192x192", type: "image/png" }],
      },
    ],
  };
}
