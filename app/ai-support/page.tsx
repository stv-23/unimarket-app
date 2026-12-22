"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, type UIMessage } from "ai";
import { IconBot, IconSend } from "@/components/ui/Icons";

const SUGGESTED_PROMPTS = [
  "¿Cómo publico un producto?",
  "Consejos para comprar seguro en el campus",
  "¿Cómo contacto a un vendedor?",
];

function extractMessageText(message: UIMessage): string {
  return message.parts
    .filter((part): part is Extract<UIMessage["parts"][number], { type: "text" }> => part.type === "text")
    .map((part) => part.text)
    .join("");
}

export default function AISupportPage() {
  const transport = useMemo(
    () => new DefaultChatTransport({ api: "/api/chat/support" }),
    []
  );

  const { messages, sendMessage, status, error, clearError } = useChat({
    transport,
  });

  const [input, setInput] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const isLoading = status === "submitted" || status === "streaming";

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, status]);

  const submitPrompt = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || isLoading) return;
    clearError();
    setInput("");
    try {
      await sendMessage({ text: trimmed });
    } catch {
      setInput(trimmed);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitPrompt(input);
  };

  return (
    <main className="flex flex-col h-[calc(100vh-64px)] max-w-4xl mx-auto w-full px-4 py-6">
      <div className="mb-4 flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
          <IconBot className="w-5 h-5" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-foreground">Asistente Virtual UniMarket</h1>
          <p className="text-xs text-muted-foreground">
            Respuestas rápidas sobre compras, ventas y seguridad en la plataforma
          </p>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto space-y-4 p-4 sm:p-6 rounded-2xl border border-border bg-card shadow-xl mb-4">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center p-4">
            <div className="w-16 h-16 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary mb-4">
              <IconBot className="w-8 h-8" />
            </div>
            <h2 className="text-xl font-bold text-foreground">¿En qué puedo ayudarte hoy?</h2>
            <p className="mt-2 text-sm text-muted-foreground max-w-md">
              Pregúntame sobre cómo publicar productos, coordinar entregas seguras o gestionar tu perfil.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-2">
              {SUGGESTED_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => submitPrompt(prompt)}
                  className="px-3.5 py-2 rounded-xl bg-secondary hover:bg-slate-700 text-xs font-medium text-foreground border border-border transition-colors"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((message) => {
            const text = extractMessageText(message);
            const isUser = message.role === "user";

            return (
              <div
                key={message.id}
                className={`flex ${isUser ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                    isUser
                      ? "bg-primary text-primary-foreground rounded-br-sm"
                      : "bg-secondary text-foreground border border-border rounded-bl-sm"
                  }`}
                >
                  {text}
                </div>
              </div>
            );
          })
        )}

        {isLoading && (
          <div className="flex justify-start">
            <div className="bg-secondary border border-border text-muted-foreground rounded-2xl rounded-bl-sm px-4 py-3 text-sm">
              <span className="animate-pulse">Escribiendo respuesta...</span>
            </div>
          </div>
        )}

        {error && (
          <div className="p-3 rounded-xl bg-destructive/10 border border-destructive/30 text-destructive text-xs">
            No se pudo obtener respuesta del asistente en este momento. Intenta nuevamente o escribe a soporte@unimarket.com.
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      <form onSubmit={handleSubmit} className="flex gap-2.5">
        <input
          type="text"
          enterKeyHint="send"
          autoComplete="off"
          className="flex-1 bg-input border border-border rounded-full px-5 py-3 text-sm text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          maxLength={1000}
          placeholder="Escribe tu consulta aquí..."
        />
        <button
          className="bg-primary text-primary-foreground rounded-full px-5 py-3 font-semibold text-sm hover:bg-blue-600 transition-colors shadow-lg shadow-blue-950/40 disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center gap-2"
          type="submit"
          disabled={isLoading || !input.trim()}
        >
          <IconSend className="w-4 h-4" />
          <span className="hidden sm:inline">Enviar</span>
        </button>
      </form>
    </main>
  );
}
