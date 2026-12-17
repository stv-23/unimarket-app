# Política de Seguridad — UniMarket

## Versiones soportadas

| Versión / Rama | Soporte de seguridad |
| :--- | :--- |
| `master` | Activo |

## Controles implementados

Consulta la documentación técnica completa en [docs/SECURITY.md](docs/SECURITY.md), que detalla:

- Autenticación mediante cookies `HttpOnly` + `SameSite=Lax` y JWT `HS256` validado en `proxy.ts` y API Routes.
- Hashing `bcryptjs` (12 rondas) y tokens de recuperación almacenados como digest `SHA-256`.
- Validación estricta de entradas con Zod v4 y protección contra XSS (`dangerouslySetInnerHTML` eliminado).
- Verificación de membresía y propiedad (anti-IDOR) en chats y productos.
- Validación de imágenes por MIME, tamaño y *magic bytes* antes de subir a Cloudinary.
- Rate limiting por ventana deslizante y cabeceras HTTP de seguridad (`HSTS`, `CSP`, `X-Frame-Options: DENY`, `nosniff`).

## Reporte de vulnerabilidades

Si descubres una vulnerabilidad de seguridad:

1. **No** abras un issue público con detalles explotables.
2. Reporta el problema de forma privada al mantenedor del repositorio o habilita *Private Vulnerability Reporting* en GitHub Security Advisories.
3. Incluye pasos mínimos para reproducir el problema y el impacto esperado.
