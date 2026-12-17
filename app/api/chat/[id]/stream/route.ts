import { requireAuth } from "@/lib/auth/session";
import { parsePositiveIntId } from "@/lib/http/request";
import { handleApiError } from "@/lib/http/response";
import { verifyConversationAccess } from "@/lib/services/chat.service";
import { subscribeToConversation } from "@/lib/services/chat-events";

export const dynamic = "force-dynamic";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireAuth();
    const { id } = await params;
    const conversationId = parsePositiveIntId(id, "ID de conversación");

    await verifyConversationAccess(conversationId, session.userId);

    const encoder = new TextEncoder();
    let unsubscribe: (() => void) | null = null;
    let heartbeat: ReturnType<typeof setInterval> | null = null;

    const stream = new ReadableStream({
      start(controller) {
        controller.enqueue(encoder.encode(`event: connected\ndata: {"ok":true}\n\n`));

        unsubscribe = subscribeToConversation(conversationId, (message) => {
          try {
            controller.enqueue(
              encoder.encode(`event: message\ndata: ${JSON.stringify(message)}\n\n`)
            );
          } catch {
            // Stream closed
          }
        });

        heartbeat = setInterval(() => {
          try {
            controller.enqueue(encoder.encode(": ping\n\n"));
          } catch {
            if (heartbeat) clearInterval(heartbeat);
          }
        }, 25_000);

        req.signal.addEventListener("abort", () => {
          if (heartbeat) clearInterval(heartbeat);
          if (unsubscribe) unsubscribe();
          try {
            controller.close();
          } catch {
            // Already closed
          }
        });
      },
      cancel() {
        if (heartbeat) clearInterval(heartbeat);
        if (unsubscribe) unsubscribe();
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
      },
    });
  } catch (error) {
    return handleApiError(error, "GET /api/chat/[id]/stream");
  }
}
