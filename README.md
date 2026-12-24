# UniMarket

**UniMarket** es una plataforma de marketplace universitario construida con **Next.js 16**, **React 19**, **TypeScript**, **Tailwind CSS v4** y **Prisma (PostgreSQL)**, diseñada con enfoque en **alta cohesión, bajo acoplamiento, seguridad defensiva y experiencia de usuario moderna**.

---

## Capturas de pantalla

| Portada | Mercado Universitario |
| :---: | :---: |
| ![Portada de UniMarket](docs/screenshots/portada.png) | ![Mercado Universitario](docs/screenshots/mercado.png) |
| **Detalle de producto** | **Mensajería en tiempo real** |
| ![Detalle de producto](docs/screenshots/producto.png) | ![Chat entre usuarios](docs/screenshots/chat.png) |

---

## Características principales

- **Mercado Universitario (`/market`)**: Catálogo con búsqueda en tiempo real, filtros por categoría, disponibilidad y **favoritos guardados**, ordenamiento, edición de publicaciones, reservas/pedidos, vista de detalle con metadatos Open Graph y reporte de anuncios.
- **Acceso con correo o Google**: Inicio de sesión y registro con contraseña o mediante **Google OAuth 2.0** (`/api/auth/google`), vinculando cuentas existentes por correo verificado y creando cuentas sin contraseña cuando corresponde.
- **Perfiles de Vendedor (`/users/[id]`, `/profile`)**: Vista pública de vendedores, historial de compras/ventas, publicaciones activas y limpieza automática de imágenes huérfanas en Cloudinary.
- **Mensajería en Tiempo Real (`/chat`)**: Conversaciones 1 a 1 con streaming **Server-Sent Events (SSE)**, contexto automático del producto consultado, conteo de no leídos y alertas Web Push.
- **Asistente de Soporte IA (`/ai-support`)**: Chat en streaming impulsado por `@ai-sdk/react` y Google Gemini (`gemini-2.5-flash`) como proveedor principal, con OpenAI (`gpt-4o-mini`) como respaldo opcional y respuestas locales deterministas si no hay ningún proveedor configurado; protegido por autenticación y límite de peticiones.
- **PWA Instalable**: Manifiesto (`app/manifest.ts`) con iconos `any`/`maskable`, Service Worker (`public/sw.js`) con caché offline y página de respaldo (`/offline`), notificaciones push y aviso de instalación.
- **Seguridad Integral**: Cookies `HttpOnly`, verificación JWT en Edge Proxy (`proxy.ts`), validación con Zod, protección contra XSS e IDOR, rate limiting y cabeceras HTTP de seguridad.

---

## Arquitectura del proyecto

El proyecto sigue una arquitectura por capas para mantener **alta cohesión** dentro de cada módulo y **bajo acoplamiento** entre capas:

```text
unimarket/
├── proxy.ts                      # Guardián de rutas Next.js 16 (verificación JWT)
├── app/                          # App Router: páginas UI y controladores HTTP delgados
│   ├── api/                      # Route Handlers (rate limit -> auth -> Zod -> service -> JSON)
│   ├── auth/                     # Login, registro y recuperación de contraseña
│   ├── home/                     # Panel principal autenticado
│   ├── market/                   # Catálogo, creación y detalle de productos
│   ├── chat/                     # Mensajería entre usuarios
│   ├── ai-support/               # Asistente virtual IA
│   └── profile/                  # Perfil público/privado, edición y eliminación de cuenta
├── components/                   # Componentes UI reutilizables y proveedores de estado
│   ├── providers/                # AuthProvider (estado global de sesión y no leídos)
│   └── ui/                       # Átomos UI (Avatar, Badge, ConfirmModal, Icons)
├── lib/                          # Núcleo de negocio e infraestructura desacoplada
│   ├── config/                   # Acceso tipado y validado a variables de entorno
│   ├── auth/                     # Hashing bcrypt, JWT (Node + WebCrypto Edge), sesión y OTP
│   ├── http/                     # Errores tipados, respuestas estándar, parser y rate limiter
│   ├── validation/               # Esquemas Zod por dominio
│   ├── services/                 # Lógica de negocio (auth, product, chat, user, media, email, push)
│   └── utils/                    # Formateadores compartidos
├── prisma/                       # Esquema Prisma, migraciones y seed inicial
└── docs/                         # Documentación técnica detallada
    ├── ARCHITECTURE.md           # Diseño modular, dependencias y flujos
    ├── SECURITY.md               # Modelo de amenazas y controles implementados
    └── API.md                    # Contrato completo de endpoints REST
```

---

## Stack tecnológico

- **Framework**: Next.js 16 (App Router) + React 19 + TypeScript 5
- **Estilos**: Tailwind CSS v4 + Geist Fonts + Sonner Toasts
- **Base de datos**: PostgreSQL + Prisma ORM 7 (`@prisma/adapter-pg`, conexión vía `DATABASE_URL` / `DATABASE_URL_POOLED`)
- **Validación**: Zod v4
- **Seguridad**: `bcryptjs` (12 rondas), `jsonwebtoken` + Web Crypto HS256, cabeceras CSP/HSTS
- **Integraciones**: Cloudinary (imágenes), SMTP con Nodemailer (Brevo/Gmail para correos, con Resend como respaldo), Google OAuth (inicio de sesión), Web Push (`web-push`), IA con Vercel AI SDK — Google Gemini (`gemini-2.5-flash`) como proveedor principal y OpenAI (`gpt-4o-mini`) como respaldo opcional

---

## Instalación y puesta en marcha

1. **Clonar e instalar dependencias**:
   ```bash
   npm install
   ```

2. **Configurar variables de entorno**:
   Copia `env.example` a `.env` y completa las credenciales reales:
   ```bash
   cp env.example .env
   ```

3. **Generar cliente Prisma y aplicar migraciones**:
   ```bash
   npx prisma generate
   npx prisma migrate deploy
   ```
   *(Opcional) Poblar categorías iniciales:*
   ```bash
   npm run db:seed
   ```

4. **Ejecutar en desarrollo**:
   ```bash
   npm run dev
   ```

5. **Verificar calidad y compilación de producción**:
   ```bash
   npx tsc --noEmit
   npm run lint
   npm run build
   ```

---

## Despliegue

El proyecto se despliega en **Netlify** con integración continua desde la rama `main` del repositorio de GitHub (adaptador oficial de Next.js `@netlify/plugin-nextjs`).

- **URL de producción**: https://unimarket-app-281.netlify.app
- **Configuración**: `netlify.toml` (el build ejecuta `npx prisma migrate deploy && npx prisma db seed && npm run build`)
- **Variables de entorno**: configurar en Netlify las variables de `env.example`, usando la URL pública del sitio en `NEXT_PUBLIC_APP_URL`.

---

## Documentación adicional

- [Arquitectura del sistema](docs/ARCHITECTURE.md)
- [Seguridad y modelo de amenazas](docs/SECURITY.md)
- [Referencia de API](docs/API.md)
