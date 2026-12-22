"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { useAuth } from "@/components/providers/AuthProvider";
import NotificationPrompt from "@/components/NotificationPrompt";
import Avatar from "@/components/ui/Avatar";
import { formatCurrency, formatMessageTime } from "@/lib/utils/format";
import { IconArrowLeft, IconMessage, IconSend, IconX } from "@/components/ui/Icons";
import type { Conversation, Message, Product } from "@/lib/types";

function ChatContent() {
  const searchParams = useSearchParams();
  const initialConversationId = searchParams.get("id");
  const contextProductId = searchParams.get("productId");
  const { user: currentUser, refreshUnreadCount } = useAuth();

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(
    initialConversationId ? Number(initialConversationId) : null
  );
  const [messages, setMessages] = useState<Message[]>([]);
  const [contextProduct, setContextProduct] = useState<Product | null>(null);
  const [newMessage, setNewMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [loadingConversations, setLoadingConversations] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const selectedConversation =
    conversations.find((c) => c.id === selectedId) ?? null;

  useEffect(() => {
    if (!contextProductId || !/^\d+$/.test(contextProductId)) return;
    fetch(`/api/products/${contextProductId}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data) setContextProduct(data);
      })
      .catch(() => undefined);
  }, [contextProductId]);

  const fetchConversations = useCallback(async () => {
    try {
      const res = await fetch("/api/chat", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as Conversation[];
      setConversations(data);

      if (initialConversationId) {
        const parsedId = Number(initialConversationId);
        if (data.some((c) => c.id === parsedId)) {
          setSelectedId((prev) => prev ?? parsedId);
        }
      }
    } catch {
      // Ignore transient network errors
    } finally {
      setLoadingConversations(false);
    }
  }, [initialConversationId]);

  useEffect(() => {
    if (!currentUser) return;
    fetchConversations();
    const interval = setInterval(fetchConversations, 15_000);
    return () => clearInterval(interval);
  }, [currentUser, fetchConversations]);

  useEffect(() => {
    if (!selectedId || !currentUser) {
      setMessages([]);
      return;
    }

    const fetchMessages = async () => {
      try {
        const res = await fetch(`/api/chat/${selectedId}`, { cache: "no-store" });
        if (res.ok) {
          setMessages(await res.json());
        }
      } catch {
        // Ignore transient network errors
      }
    };

    const markAsRead = async () => {
      try {
        await fetch(`/api/chat/${selectedId}/read`, { method: "PATCH" });
        await refreshUnreadCount();
      } catch {
        // Ignore
      }
    };

    fetchMessages();
    markAsRead();

    // Real-time Server-Sent Events subscription
    const eventSource = new EventSource(`/api/chat/${selectedId}/stream`);
    eventSource.addEventListener("message", (event) => {
      try {
        const incoming = JSON.parse((event as MessageEvent).data) as Message;
        setMessages((prev) => {
          if (prev.some((m) => m.id === incoming.id)) return prev;
          return [...prev, incoming];
        });
        if (incoming.senderId !== currentUser.id) {
          markAsRead();
        }
        fetchConversations();
      } catch {
        // Ignore malformed event
      }
    });

    // Fallback sync every 15s for multi-instance deployments
    const fallbackSync = setInterval(fetchMessages, 15_000);

    return () => {
      eventSource.close();
      clearInterval(fallbackSync);
    };
  }, [selectedId, currentUser, refreshUnreadCount, fetchConversations]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendTextMessage = async (text: string) => {
    const content = text.trim();
    if (!content || !selectedId || sending) return false;

    setSending(true);
    try {
      const res = await fetch(`/api/chat/${selectedId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content }),
      });

      if (res.ok) {
        const msg = (await res.json()) as Message;
        setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
        fetchConversations();
        return true;
      }
      const err = await res.json().catch(() => ({}));
      toast.error(err.error || "No se pudo enviar el mensaje");
      return false;
    } catch {
      toast.error("Error de conexión al enviar el mensaje");
      return false;
    } finally {
      setSending(false);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await sendTextMessage(newMessage);
    if (ok) setNewMessage("");
  };

  const handleSendProductInquiry = async () => {
    if (!contextProduct) return;
    const inquiry = `Hola, me interesa tu producto "${contextProduct.title}" (${formatCurrency(contextProduct.price)}). ¿Sigue disponible?`;
    const ok = await sendTextMessage(inquiry);
    if (ok) setContextProduct(null);
  };

  const getOtherUser = (conversation: Conversation) => {
    if (!currentUser) return { id: 0, name: "Usuario", profilePicture: null, university: null };
    return (
      conversation.users.find((u) => u.id !== currentUser.id) ?? {
        id: 0,
        name: "Usuario",
        profilePicture: null,
        university: null,
      }
    );
  };

  return (
    <>
      <NotificationPrompt />
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 h-[calc(100vh-64px)] flex gap-5">
        {/* Conversation list */}
        <section
          className={`${
            selectedConversation ? "hidden md:flex" : "flex"
          } w-full md:w-80 lg:w-96 bg-card rounded-2xl shadow-xl border border-border overflow-hidden flex-col shrink-0`}
        >
          <div className="px-5 py-4 border-b border-border flex items-center justify-between">
            <h1 className="text-lg font-bold text-foreground">Mensajes</h1>
            <span className="text-xs text-muted-foreground">
              {conversations.length} chat{conversations.length === 1 ? "" : "s"}
            </span>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-border/70">
            {loadingConversations ? (
              <div className="p-4 space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-14 bg-muted rounded-xl animate-pulse" />
                ))}
              </div>
            ) : conversations.length === 0 ? (
              <div className="p-8 text-center text-muted-foreground text-sm">
                <IconMessage className="w-8 h-8 mx-auto mb-2 opacity-50" />
                No tienes conversaciones aún. Contacta a un vendedor desde el Mercado.
              </div>
            ) : (
              conversations.map((conv) => {
                const other = getOtherUser(conv);
                const lastMsg = conv.messages[0];
                const isSelected = selectedId === conv.id;

                return (
                  <button
                    key={conv.id}
                    type="button"
                    onClick={() => setSelectedId(conv.id)}
                    className={`w-full text-left p-4 flex items-center gap-3 hover:bg-muted/50 transition-colors ${
                      isSelected ? "bg-primary/10 border-l-4 border-l-primary" : ""
                    }`}
                  >
                    <Avatar name={other.name} src={other.profilePicture} size="md" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-semibold text-sm text-foreground truncate">
                          {other.name}
                        </p>
                        {lastMsg && (
                          <span className="text-[11px] text-muted-foreground shrink-0">
                            {formatMessageTime(lastMsg.createdAt)}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground truncate mt-0.5">
                        {lastMsg?.content || "Nueva conversación"}
                      </p>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </section>

        {/* Active chat thread */}
        <section
          className={`${
            selectedConversation ? "flex" : "hidden md:flex"
          } flex-1 bg-card rounded-2xl shadow-xl border border-border flex-col overflow-hidden`}
        >
          {selectedConversation ? (
            <>
              {(() => {
                const other = getOtherUser(selectedConversation);
                return (
                  <div className="px-5 py-3.5 border-b border-border flex items-center justify-between gap-3 bg-card/80">
                    <div className="flex items-center gap-3 min-w-0">
                      <button
                        type="button"
                        onClick={() => setSelectedId(null)}
                        className="md:hidden p-1.5 -ml-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted"
                        aria-label="Volver a conversaciones"
                      >
                        <IconArrowLeft className="w-5 h-5" />
                      </button>
                      <Avatar name={other.name} src={other.profilePicture} size="sm" />
                      <div className="min-w-0">
                        <h2 className="text-base font-bold text-foreground truncate">{other.name}</h2>
                        {other.university && (
                          <p className="text-xs text-muted-foreground truncate">{other.university}</p>
                        )}
                      </div>
                    </div>
                    {other.id > 0 && (
                      <Link
                        href={`/users/${other.id}`}
                        className="text-xs font-medium text-primary hover:underline shrink-0"
                      >
                        Ver perfil
                      </Link>
                    )}
                  </div>
                );
              })()}

              {/* Product context card */}
              {contextProduct && (
                <div className="px-4 py-3 bg-primary/10 border-b border-primary/25 flex items-center gap-3">
                  <div className="relative w-12 h-12 rounded-lg overflow-hidden shrink-0 border border-border">
                    <Image
                      src={contextProduct.imageUrl}
                      alt={contextProduct.title}
                      fill
                      className="object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-foreground truncate">
                      {contextProduct.title}
                    </p>
                    <p className="text-xs font-semibold text-primary">
                      {formatCurrency(contextProduct.price)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleSendProductInquiry}
                    disabled={sending}
                    className="px-3 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs font-semibold hover:bg-blue-600 transition-colors shrink-0 disabled:opacity-50"
                  >
                    Enviar consulta
                  </button>
                  <button
                    type="button"
                    onClick={() => setContextProduct(null)}
                    className="p-1 text-muted-foreground hover:text-foreground"
                    aria-label="Cerrar tarjeta de producto"
                  >
                    <IconX className="w-4 h-4" />
                  </button>
                </div>
              )}

              <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3 bg-background/40">
                {messages.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-sm text-muted-foreground">
                    Envía el primer mensaje para iniciar la conversación.
                  </div>
                ) : (
                  messages.map((msg) => {
                    const isMe = msg.senderId === currentUser?.id;
                    return (
                      <div key={msg.id} className={`flex ${isMe ? "justify-end" : "justify-start"}`}>
                        <div
                          className={`max-w-[80%] sm:max-w-md px-4 py-2.5 rounded-2xl shadow-sm ${
                            isMe
                              ? "bg-primary text-primary-foreground rounded-br-sm"
                              : "bg-secondary text-foreground rounded-bl-sm border border-border"
                          }`}
                        >
                          <p className="text-sm whitespace-pre-wrap break-words">{msg.content}</p>
                          <span
                            className={`text-[10px] block mt-1 text-right ${
                              isMe ? "text-blue-100/80" : "text-muted-foreground"
                            }`}
                          >
                            {formatMessageTime(msg.createdAt)}
                          </span>
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              <form
                onSubmit={handleSendMessage}
                className="p-3.5 sm:p-4 bg-card border-t border-border flex items-center gap-2.5"
              >
                <input
                  type="text"
                  enterKeyHint="send"
                  autoComplete="off"
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  maxLength={2000}
                  placeholder="Escribe un mensaje..."
                  className="flex-1 bg-input border border-border rounded-full px-4 py-2.5 text-sm text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                />
                <button
                  type="submit"
                  disabled={!newMessage.trim() || sending}
                  aria-label="Enviar mensaje"
                  className="bg-primary text-primary-foreground rounded-full p-2.5 hover:bg-blue-600 disabled:opacity-40 disabled:cursor-not-allowed transition-colors shadow-lg shadow-blue-950/40"
                >
                  <IconSend className="w-5 h-5" />
                </button>
              </form>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-muted-foreground p-8 text-center">
              <IconMessage className="w-12 h-12 mb-3 opacity-40" />
              <p className="text-base font-medium text-foreground">Tus mensajes</p>
              <p className="text-sm mt-1">
                Selecciona una conversación de la izquierda para comenzar a chatear en tiempo real.
              </p>
            </div>
          )}
        </section>
      </main>
    </>
  );
}

export default function ChatPage() {
  return (
    <Suspense
      fallback={
        <div className="flex justify-center items-center h-[calc(100vh-64px)] text-muted-foreground">
          Cargando mensajes...
        </div>
      }
    >
      <ChatContent />
    </Suspense>
  );
}
