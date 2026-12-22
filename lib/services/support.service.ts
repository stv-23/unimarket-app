import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { openai } from "@ai-sdk/openai";
import {
  convertToModelMessages,
  createUIMessageStream,
  streamText,
  type LanguageModel,
  type UIMessage,
} from "ai";
import { env } from "@/lib/config/env";

const SYSTEM_PROMPT = `Eres el asistente de soporte oficial de UniMarket, un marketplace universitario para comprar, vender e intercambiar productos entre estudiantes.

Reglas y conocimiento de la plataforma:
- Navegación: "Mercado" (/market) muestra productos con búsqueda, categorías y ordenamiento; "Vender" (/market/create) permite publicar productos con foto; "Mensajes" (/chat) permite chatear con vendedores; "Mi Perfil" (/profile) permite gestionar publicaciones activas, vendidas y datos personales.
- Seguridad: Recomienda siempre reunirse en lugares públicos dentro del campus, revisar el producto antes de pagar y nunca compartir contraseñas ni códigos de verificación.
- Tono: Amable, claro, conciso y siempre en español. Si no puedes resolver algo, indica escribir a soporte@unimarket.com.`;

function extractLastUserText(messages: UIMessage[]): string {
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    const msg = messages[i];
    if (msg.role !== "user") continue;
    const text = msg.parts
      .filter((part): part is Extract<UIMessage["parts"][number], { type: "text" }> => part.type === "text")
      .map((part) => part.text)
      .join(" ")
      .trim();
    if (text) return text;
  }
  return "";
}

/**
 * Deterministic Spanish knowledge-base fallback used when no external AI provider key
 * is configured or when upstream free-tier quota is temporarily unavailable.
 */
export function generateLocalSupportReply(userQuery: string): string {
  const q = userQuery
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

  if (/(publicar|vender|subir|producto|crear|anuncio)/.test(q)) {
    return [
      "Para publicar un producto en UniMarket sigue estos pasos:",
      "",
      "1. Entra a **Vender** en la barra superior (`/market/create`).",
      "2. Escribe un título claro (3–120 caracteres), fija el precio en USD y elige una categoría.",
      "3. Agrega una descripción detallada (estado del artículo y punto sugerido de entrega en tu campus).",
      "4. Sube una imagen real en formato JPG, PNG, WEBP o GIF (máximo 5 MB) y haz clic en **Publicar Producto**.",
      "",
      "Cuando lo vendas, puedes entrar a tu publicación y pulsar **Marcar como Vendido**.",
    ].join("\n");
  }

  if (/(segur|estafa|cuidado|campus|pago|pagar|comprar|reunir|entrega)/.test(q)) {
    return [
      "Consejos clave para comprar y vender seguro en tu campus:",
      "",
      "• Coordina la entrega siempre en zonas públicas y concurridas de tu universidad (biblioteca, cafetería o plazoleta central) en horario diurno.",
      "• Revisa y prueba el producto presencialmente antes de realizar el pago.",
      "• Mantén la comunicación dentro del chat oficial de UniMarket (`/chat`) y nunca compartas contraseñas ni códigos de verificación.",
      "• Si notas algún comportamiento sospechoso, repórtalo a **soporte@unimarket.com**.",
    ].join("\n");
  }

  if (/(contact|chat|mensaje|vendedor|hablar|escribir|notificacion)/.test(q)) {
    return [
      "Para contactar a un vendedor:",
      "",
      "1. Abre el producto que te interesa desde **Mercado** (`/market`).",
      "2. Haz clic en el botón **Contactar al vendedor** para abrir una conversación directa en `/chat`.",
      "3. También puedes activar las notificaciones push desde el banner superior del chat para recibir alertas de nuevos mensajes.",
    ].join("\n");
  }

  if (/(perfil|cuenta|contrasena|password|olvide|editar|foto|eliminar|borrar)/.test(q)) {
    return [
      "Para gestionar tu cuenta y perfil:",
      "",
      "• **Editar perfil**: ve a `/profile/edit` para actualizar tu nombre, universidad, biografía, fecha de nacimiento (18+) o foto de perfil.",
      "• **Recuperar contraseña**: usa *¿Olvidaste tu contraseña?* en `/auth/forgot-password` para recibir un enlace seguro válido por 1 hora.",
      "• **Eliminar cuenta**: en la parte inferior de **Mi Perfil** (`/profile`) encontrarás la opción en *Zona de Peligro*.",
    ].join("\n");
  }

  if (/(hola|buenas|saludos|ayuda|gracias)/.test(q)) {
    return [
      "¡Hola! Soy el asistente de soporte de UniMarket.",
      "",
      "Puedo ayudarte con dudas sobre:",
      "• Cómo **publicar o editar productos**",
      "• Cómo **contactar a vendedores** por chat",
      "• **Consejos de seguridad** para entregas en el campus",
      "• Gestión de **perfil, contraseña o cuenta**",
      "",
      "¿Qué te gustaría consultar?",
    ].join("\n");
  }

  return [
    "Puedo ayudarte con las funciones principales de UniMarket:",
    "",
    "• **Explorar y comprar**: busca por categoría o precio en `/market` y pulsa *Contactar al vendedor*.",
    "• **Vender un artículo**: publica con foto y descripción desde `/market/create`.",
    "• **Seguridad en campus**: reúnete en lugares públicos de la universidad y revisa el producto antes de pagar.",
    "• **Cuenta y perfil**: administra tus publicaciones o datos en `/profile`.",
    "",
    "Si necesitas atención personalizada para un caso específico, escríbenos a **soporte@unimarket.com**.",
  ].join("\n");
}

function resolveConfiguredModels(): Array<{ name: string; model: LanguageModel }> {
  const candidates: Array<{ name: string; model: LanguageModel }> = [];

  if (env.geminiApiKey) {
    const googleProvider = createGoogleGenerativeAI({ apiKey: env.geminiApiKey });
    candidates.push({
      name: "gemini-2.5-flash",
      model: googleProvider("gemini-2.5-flash"),
    });
  }

  if (env.openAiApiKey) {
    candidates.push({
      name: "gpt-4o-mini",
      model: openai("gpt-4o-mini"),
    });
  }

  return candidates;
}

export function streamSupportResponse(messages: UIMessage[]) {
  const boundedMessages = messages.slice(-20);
  const models = resolveConfiguredModels();
  const lastUserText = extractLastUserText(boundedMessages);

  return createUIMessageStream({
    execute: async ({ writer }) => {
      const modelMessages = await convertToModelMessages(boundedMessages);
      const partId = `support-${Date.now()}`;

      for (const candidate of models) {
        let started = false;
        try {
          const result = streamText({
            model: candidate.model,
            system: SYSTEM_PROMPT,
            messages: modelMessages,
            maxRetries: 0,
            onError: ({ error }) => {
              console.warn(
                `[AI Support] Provider ${candidate.name} stream error:`,
                error instanceof Error ? error.message : String(error)
              );
            },
          });

          for await (const delta of result.textStream) {
            if (!started) {
              writer.write({ type: "text-start", id: partId });
              started = true;
            }
            writer.write({ type: "text-delta", id: partId, delta });
          }

          if (started) {
            writer.write({ type: "text-end", id: partId });
            return;
          }
        } catch (error) {
          console.warn(
            `[AI Support] Provider ${candidate.name} unavailable, falling back:`,
            error instanceof Error ? error.message : "Unknown error"
          );
          if (started) {
            writer.write({ type: "text-end", id: partId });
            return;
          }
        }
      }

      // Automatic local fallback so support never fails for the student
      const fallbackText = generateLocalSupportReply(lastUserText);
      writer.write({ type: "text-start", id: partId });
      writer.write({ type: "text-delta", id: partId, delta: fallbackText });
      writer.write({ type: "text-end", id: partId });
    },
  });
}
