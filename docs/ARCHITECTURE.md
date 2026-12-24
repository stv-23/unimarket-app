# Arquitectura del Sistema — UniMarket

Este documento describe los principios de diseño aplicados en **UniMarket** para garantizar **alta cohesión**, **bajo acoplamiento**, mantenibilidad y escalabilidad.

---

## 1. Principios de Diseño

1. **Separación estricta de responsabilidades**:
   - **Controladores HTTP (`app/api/**/route.ts`)**: Solo gestionan aspectos de transporte HTTP (rate limiting, extracción de sesión, validación de entrada, invocación al servicio y serialización de respuesta). No contienen lógica SQL/Prisma ni reglas de negocio directas.
   - **Servicios de dominio (`lib/services/*.ts`)**: Encapsulan todas las reglas de negocio, transacciones atómicas en Prisma, verificaciones de autorización sobre recursos y coordinación con servicios externos.
   - **Esquemas de validación (`lib/validation/*.schema.ts`)**: Centralizan las reglas de formato, longitud y rango usando Zod.
   - **Infraestructura transversal (`lib/http/`, `lib/auth/`, `lib/config/`)**: Proveen primitivas reutilizables (manejo uniforme de errores, cookies seguras, rate limiting, configuración fail-closed).

2. **Estado de autenticación centralizado en el cliente**:
   - `AuthProvider` (`components/providers/AuthProvider.tsx`) actúa como fuente única de verdad para el usuario autenticado y el contador de mensajes no leídos, evitando peticiones duplicadas desde `Navbar`, `UserSidebar`, `HomePage`, `ProfilePage` y `ChatPage`.

3. **Composición UI modular**:
   - Los componentes de interfaz se dividen en primitivas agnósticas (`components/ui/*`), componentes de navegación/layout (`Navbar`, `UserSidebar`), dominio (`ProductCard`) y cumplimiento legal/PWA (`TermsAndConditions`, `CookiePolicy`, `InstallPrompt`, `NotificationPrompt`).

---

## 2. Diagrama de Capas y Dependencias

```text
  [ Navegador / PWA ]
          │
          ├──► proxy.ts (Verificación JWT y protección de rutas)
          │
          ├──► app/**/page.tsx (React Client Views + AuthProvider)
          │         │
          │         ▼
          └──► app/api/**/route.ts (Controladores delgados)
                    │
                    ├── lib/http/rate-limit.ts   (Límite por IP/usuario)
                    ├── lib/auth/session.ts      (requireAuth / cookies HttpOnly)
                    ├── lib/http/request.ts      (parseJsonBody + Zod)
                    │
                    ▼
               lib/services/*.ts (Lógica de negocio)
                    ├── auth.service.ts
                    ├── product.service.ts
                    ├── chat.service.ts
                    ├── user.service.ts
                    ├── media.service.ts  ──► Cloudinary
                    ├── email.service.ts  ──► SMTP (Nodemailer) / Resend
                    └── push.service.ts   ──► Web Push
                    │
                    ▼
               lib/prisma.ts (Singleton PostgreSQL)
```

---

## 3. Responsabilidad de Módulos (`lib/`)

| Módulo | Responsabilidad |
| :--- | :--- |
| `lib/config/env.ts` | Lectura tipada de variables de entorno con fallo explícito si faltan secretos críticos. |
| `lib/auth/password.ts` | Hashing y verificación de contraseñas con `bcryptjs` (12 rondas). |
| `lib/auth/jwt.ts` | Firma y verificación de tokens HS256 en entorno Node.js. |
| `lib/auth/edge-jwt.ts` | Verificación HS256 mediante Web Crypto API compatible con `proxy.ts`. |
| `lib/auth/session.ts` | Lectura de cookie `unimarket_token`, `requireAuth()` y constructores de `Set-Cookie`. |
| `lib/auth/verification.ts` | Generación criptográfica de códigos OTP y validación mediante cookies firmadas HMAC. |
| `lib/auth/google.ts` | Flujo OAuth 2.0 con Google: URL de consentimiento, canje de código, perfil OIDC y sanitización de redirecciones. |
| `lib/http/errors.ts` | Jerarquía de errores (`ValidationError`, `UnauthorizedError`, `ForbiddenError`, `NotFoundError`, `ConflictError`, `RateLimitError`). |
| `lib/http/response.ts` | Serialización uniforme (`ok`, `created`, `handleApiError`) sin filtrar detalles internos. |
| `lib/http/rate-limit.ts` | Limitador de ventana deslizante en memoria con cabecera `Retry-After`. |
| `lib/services/*` | Servicios cohesivos desacoplados del protocolo HTTP. |

---

## 4. Flujos Críticos

### 4.1 Autenticación y Sesión
1. En registro (`/api/auth/save-user`), login (`/api/auth/login`) o login con Google (`/api/auth/google` → `/api/auth/google/callback`), el servicio valida credenciales y emite un JWT firmado con `HS256` almacenado en una cookie `HttpOnly`, `SameSite=Lax` (`Secure` en producción).
   - **Google OAuth**: el callback valida el parámetro `state` contra una cookie `HttpOnly` de corta duración, canjea el código en servidor, exige `email_verified`, vincula la cuenta existente por correo o crea una cuenta sin contraseña (`password` nullable, `googleId` único). Las cuentas solo-Google no pueden iniciar sesión con contraseña ni eliminar la cuenta confirmando contraseña.
2. `proxy.ts` intercepta rutas privadas (`/home`, `/market/create`, `/profile`, `/chat`, `/ai-support`) antes de renderizarlas y valida la firma y expiración del JWT.
3. Cada endpoint privado vuelve a validar la sesión en servidor mediante `requireAuth()` (defensa en profundidad).

### 4.2 Eliminación Atómica de Cuenta
`deleteUserAccount` ejecuta una transacción única (`prisma.$transaction`) que elimina en orden seguro de integridad referencial: suscripciones push, mensajes, conversaciones en las que participa el usuario, ítems de órdenes asociados a sus productos, órdenes del usuario, productos publicados, tokens de recuperación y finalmente el registro de usuario.
