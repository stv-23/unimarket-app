# Referencia de API — UniMarket

Todos los endpoints devuelven JSON. En caso de error, el formato estándar es:

```json
{
  "error": "Mensaje descriptivo",
  "message": "Mensaje descriptivo",
  "code": "VALIDATION_ERROR | UNAUTHORIZED | FORBIDDEN | NOT_FOUND | CONFLICT | RATE_LIMITED | INTERNAL_ERROR"
}
```

---

## Autenticación y Cuenta (`/api/auth/*`)

| Método | Ruta | Auth | Descripción |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/save-user` | Pública | Registra un usuario nuevo, valida Términos/Cookies, inicia sesión con cookie `HttpOnly` y devuelve `{ success, user }`. |
| `POST` | `/api/auth/login` | Pública | Autentica credenciales y establece cookie `unimarket_token`. Rechaza cuentas solo-Google indicando que use Google. |
| `GET` | `/api/auth/google` | Pública | Inicia el flujo OAuth 2.0 con Google (`state` en cookie `HttpOnly` + `redirect` interno sanitizado). Redirige a la pantalla de consentimiento. |
| `GET` | `/api/auth/google/callback` | Pública | Recibe el código de Google, valida `state`, canjea el código en servidor, exige `email_verified`, vincula por correo o crea cuenta sin contraseña y establece la cookie de sesión. |
| `POST` | `/api/auth/logout` | Pública | Expira la cookie de sesión inmediatamente. |
| `GET` | `/api/auth/me` | Requerida | Devuelve el perfil del usuario autenticado (sin `password`/`googleId`) e incluye `hasPassword` para saber si la cuenta es solo-Google. |
| `POST` | `/api/auth/forgot-password` | Pública | Genera token seguro de 1 hora y envía enlace de recuperación por correo (SMTP con Nodemailer: Brevo/Gmail como principal; Resend como respaldo). |
| `POST` | `/api/auth/reset-password` | Pública | Valida el token y actualiza la contraseña. |
| `POST` | `/api/auth/send-code` | Pública | Genera código OTP de 6 dígitos en servidor y lo envía por correo con cookie HMAC. |
| `POST` | `/api/auth/verify-code` | Pública | Verifica el código OTP contra la cookie HMAC en tiempo constante. |
| `POST` | `/api/auth/delete-account` | Requerida | Confirma contraseña (omitida en cuentas solo-Google) y elimina cuenta + datos asociados en transacción atómica. |

---

## Perfil y Media (`/api/user/*`, `/api/upload/*`)

| Método | Ruta | Auth | Descripción |
| :--- | :--- | :--- | :--- |
| `PATCH` | `/api/user/update` | Requerida | Actualiza nombre, biografía, universidad, fecha de nacimiento (18+) y foto de perfil (solo URLs de Cloudinary). |
| `POST` | `/api/upload/profile-picture` | Requerida | Valida MIME + magic bytes + tamaño (máx. 5 MB) y sube avatar a Cloudinary. |

---

## Mercado y Categorías (`/api/products/*`, `/api/categories`)

| Método | Ruta | Auth | Descripción |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/categories` | Pública | Lista todas las categorías ordenadas alfabéticamente. |
| `GET` | `/api/products` | Pública | Lista paginada con `search`, `categoryId`, `sellerId`, `status` (`all \| available \| sold`), `sort` (`newest \| price_asc \| price_desc`), `page` y `limit` (máx. 48). |
| `POST` | `/api/products` | Requerida | `multipart/form-data` (`title`, `description`, `price`, `categoryId`, `image`). Sube la foto y crea la publicación. |
| `GET` | `/api/products/[id]` | Pública | Obtiene detalle de un producto (sin exponer el correo del vendedor). |
| `PATCH` | `/api/products/[id]` | Dueño | Actualiza campos del producto o su estado `isSold`. |
| `DELETE` | `/api/products/[id]` | Dueño | Elimina el producto y referencias de órdenes asociadas. |

---

## Mensajería y Soporte IA (`/api/chat/*`)

| Método | Ruta | Auth | Descripción |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/chat` | Requerida | Lista las conversaciones del usuario con su último mensaje. |
| `POST` | `/api/chat` | Requerida | Obtiene o crea una conversación 1 a 1 con `otherUserId`. |
| `GET` | `/api/chat/unread` | Requerida | Devuelve `{ unreadCount }` de mensajes recibidos sin leer. |
| `GET` | `/api/chat/[id]` | Participante | Lista los mensajes de la conversación verificando membresía. |
| `GET` | `/api/chat/[id]/stream` | Participante | Stream en tiempo real (Server-Sent Events) para nuevos mensajes de la conversación. |
| `POST` | `/api/chat/[id]` | Participante | Envía un mensaje (1–2000 caracteres) y dispara notificaciones push y evento SSE. |
| `PATCH` | `/api/chat/[id]/read` | Participante | Marca como leídos los mensajes recibidos en la conversación. |
| `POST` | `/api/chat/support` | Requerida | Stream de respuestas del asistente IA (Google Gemini `gemini-2.5-flash` con respaldo local automático) mediante Vercel AI SDK. |

---

## Pedidos, Vendedores y Reportes (`/api/orders`, `/api/users/*`, `/api/reports`)

| Método | Ruta | Auth | Descripción |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/orders` | Requerida | Devuelve `{ purchases, sales }` del usuario autenticado. |
| `POST` | `/api/orders` | Requerida | Reserva/compra atómicamente un producto disponible, lo marca como vendido y notifica al vendedor (chat + Web Push). |
| `DELETE` | `/api/orders/[id]` | Requerida | Cancela una reserva existente (comprador o vendedor), libera el producto y notifica a la otra parte. |
| `GET` | `/api/users/[id]` | Pública | Devuelve perfil público del vendedor (sin `email`) junto con sus publicaciones y conteos. |
| `POST` | `/api/reports` | Requerida | Envía un reporte de publicación sospechosa o prohibida con rate limiting. |

---

## Notificaciones Push (`/api/notifications/*`)

| Método | Ruta | Auth | Descripción |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/notifications/vapid-public-key` | Pública | Devuelve la clave pública VAPID para suscripción en el navegador. |
| `POST` | `/api/notifications/subscribe` | Requerida | Registra o actualiza la suscripción push HTTPS del usuario. |
| `DELETE` | `/api/notifications/unsubscribe` | Requerida | Elimina una suscripción push del usuario. |
