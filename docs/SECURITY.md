# Seguridad y Modelo de Amenazas — UniMarket

Este documento detalla las medidas de seguridad implementadas en **UniMarket** para proteger cuentas, datos personales, integridad de transacciones e infraestructura.

---

## 1. Autenticación y Gestión de Sesiones

- **Cookies `HttpOnly` + `SameSite=Lax`**: El token JWT nunca se expone a `localStorage` ni a JavaScript del navegador, mitigando robo de sesión por XSS. En producción (`NODE_ENV=production`) se activa el atributo `Secure`.
- **Fail-closed en secretos (`lib/config/env.ts`)**: No existen valores por defecto inseguros (como `"secret"`). Si `JWT_SECRET` no está definido, la autenticación falla de forma segura.
- **Algoritmo explícito (`HS256`)**: Tanto la firma como la verificación restringen explícitamente el algoritmo a `HS256`, previniendo ataques de confusión de algoritmo (`alg: none`).
- **Hashing robusto**: Las contraseñas se almacenan con `bcryptjs` usando 12 rondas de sal.
- **Política mínima de contraseñas**: Se exige un mínimo de 8 caracteres combinando letras y números en registro y restablecimiento.
- **Protección contra Open Redirect**: El parámetro `?redirect=` en `/auth/login` y en el flujo OAuth solo permite rutas relativas internas que inicien con `/` y no con `//`, `\` ni `/api/`.
- **Google OAuth 2.0 seguro**: El flujo usa `state` aleatorio de 24 bytes comparado contra una cookie `HttpOnly` de 10 minutos con `path=/api/auth/google`; el canje del código se hace solo en servidor con `GOOGLE_CLIENT_SECRET`; se exige `email_verified` del perfil OIDC antes de vincular una cuenta existente o crear una cuenta sin contraseña (`password` nullable). Las cuentas solo-Google no pueden autenticarse con contraseña local.

---

## 2. Protección de Rutas y Autorización (Anti-IDOR)

- **Proxy de rutas (`proxy.ts`)**: Protege rutas privadas (`/home`, `/market/create`, `/profile`, `/chat`, `/ai-support`) redirigiendo sesiones ausentes o expiradas antes de servir la página.
- **Verificación de membresía y propiedad en servidor**:
  - `GET/POST /api/chat/[id]` y `PATCH /api/chat/[id]/read`: Verifican que el usuario autenticado pertenezca a la conversación antes de leer, enviar o marcar mensajes como leídos.
  - `PATCH/DELETE /api/products/[id]`: Verifican que `product.sellerId === session.userId`.
  - `POST /api/chat/support`: Requiere sesión autenticada para evitar abuso anónimo de la API de OpenAI.

---

## 3. Validación de Entradas y Prevención de XSS

- **Validación estricta con Zod (`lib/validation/`)**: Todos los payloads JSON, query params (`page`, `limit`, `sort`, `status`) e IDs de ruta (`parsePositiveIntId`) se validan antes de llegar a la capa de servicio.
- **Eliminación de `dangerouslySetInnerHTML`**: Las descripciones de productos y mensajes se renderizan exclusivamente como texto plano seguro en React (`whitespace-pre-line`), eliminando vectores de XSS almacenado.
- **Privacidad de datos del vendedor**: Los endpoints públicos de `/api/products` no exponen el correo electrónico de los vendedores ni el hash de contraseña en ninguna respuesta.
- **Restricción de URL de avatar**: `updateProfileSchema` solo acepta URLs de foto de perfil provenientes de `https://res.cloudinary.com/`.

---

## 4. Seguridad en Subida de Archivos (`lib/services/media.service.ts`)

1. Validación de lista blanca de MIME types (`image/jpeg`, `image/png`, `image/webp`, `image/gif`).
2. Límite estricto de tamaño de 5 MB.
3. **Inspección de Magic Bytes**: Se verifican los bytes de cabecera reales del buffer binario para rechazar archivos HTML/SVG o ejecutables renombrados con extensión de imagen.

---

## 5. Recuperación de Contraseña y Verificación por Correo

- **Tokens de recuperación hasheados**: Al solicitar restablecimiento, se genera un token aleatorio de 32 bytes (`crypto.randomBytes`), se almacena únicamente su digest `SHA-256` en `PasswordResetToken` y el token sin hash se envía por correo. Al consumirse, se invalidan todos los tokens del correo.
- **Prevención de enumeración de usuarios**: `/api/auth/forgot-password` responde siempre con el mismo mensaje genérico exista o no la cuenta.
- **OTP generado en servidor**: `/api/auth/send-code` genera el código de 6 dígitos en el servidor con `crypto.randomInt`, guarda su HMAC-SHA256 en una cookie `HttpOnly` firmada y lo verifica en tiempo constante (`crypto.timingSafeEqual`).

---

## 6. Rate Limiting, Cache Key Injection y Cabeceras HTTP

- **Protección contra Cache Key Injection y Web Cache Poisoning (`lib/http/cache-guard.ts`, `proxy.ts`)**:
  - Se rechazan (`400`) cabeceras de sobrescritura no claveadas (`X-Original-URL`, `X-Rewrite-URL`, `X-HTTP-Method-Override`, `X-Method-Override`, `X-HTTP-Method`).
  - Se valida sintaxis y coherencia estricta entre `Host` y `X-Forwarded-Host`, además de bloquear secuencias CRLF (`%0d`/`%0a`), bytes nulos (`%00`) y barras invertidas en rutas.
  - Se fuerzan cabeceras `Cache-Control: private, no-store, no-cache`, `CDN-Cache-Control: no-store`, `Netlify-CDN-Cache-Control: no-store` y `Vercel-CDN-Cache-Control: no-store` en `/api/*`, páginas autenticadas y flujos de autenticación.
- **Rate limiting por ventana deslizante (`lib/http/rate-limit.ts`)**: Claves generadas mediante hash `SHA-256` (inmunes a inyección de delimitadores) con soporte distribuido en Upstash Redis REST, aplicado a login (por IP y por cuenta), registro, recuperación/cambio de contraseña, envío/validación de OTP, subida de imágenes, productos, perfil, notificaciones, mensajes y soporte IA.
- **Cabeceras de seguridad en `next.config.ts`**:
  - `Strict-Transport-Security` (HSTS)
  - `X-Frame-Options: DENY` (Anti-Clickjacking)
  - `X-Content-Type-Options: nosniff`
  - `Referrer-Policy: strict-origin-when-cross-origin`
  - `Cross-Origin-Opener-Policy: same-origin`
  - `Permissions-Policy`
  - `Content-Security-Policy` restringida a `'self'` y `https://res.cloudinary.com` (sin `'unsafe-eval'` en producción).
