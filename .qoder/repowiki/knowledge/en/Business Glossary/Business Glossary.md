---
kind: business_term
name: Business Glossary
category: business_term
scope:
    - '**'
---

### Reserva
- Definition：A buyer-side reservation of a product that marks it as sold without completing payment; the seller receives both an in-app chat notice and a Web Push notification. The buyer can cancel ('Quitar reserva') and the seller can release ('Liberar reserva'), both of which notify the other party.
- Aliases：reservation、reserve、cancel reservation

### Mis Compras / Reservas
- Definition：The buyer's profile section listing their active reservations, where they can cancel a reservation and have the product automatically return to active listings.
- Aliases：purchases、reservations list

### Pedidos Recibidos
- Definition：The seller's profile section listing orders/reservations placed against their products, where they can release a reservation back to the marketplace.
- Aliases：received orders、seller orders

### Reporte de publicación
- Definition：A moderation flag submitted by a user for a suspicious or prohibited listing; the endpoint is rate-limited and forwards the report to the moderation inbox.
- Aliases：report、moderation report

### OTP
- Definition：A 6-digit one-time password generated server-side and delivered by email during registration verification; validated against an HMAC cookie in constant time.
- Aliases：one-time password、verification code

### Términos y Condiciones / Política de Cookies
- Definition：Acceptance records (`termsAcceptedAt`, `cookiePolicyAcceptedAt`) stored on the User model; required during registration before a user can be saved.
- Aliases：terms acceptance、cookie policy、acceptance fields
