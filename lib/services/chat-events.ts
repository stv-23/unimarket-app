export interface ChatMessageEvent {
  id: number;
  content: string;
  createdAt: Date | string;
  senderId: number;
  conversationId: number;
  read: boolean;
  sender: {
    id: number;
    name: string;
    profilePicture: string | null;
  };
}

type Listener = (message: ChatMessageEvent) => void;

const globalChatBus = globalThis as unknown as {
  __unimarketChatListeners?: Map<number, Set<Listener>>;
};

const listenersMap =
  globalChatBus.__unimarketChatListeners ?? new Map<number, Set<Listener>>();
if (!globalChatBus.__unimarketChatListeners) {
  globalChatBus.__unimarketChatListeners = listenersMap;
}

export function subscribeToConversation(
  conversationId: number,
  listener: Listener
): () => void {
  let set = listenersMap.get(conversationId);
  if (!set) {
    set = new Set<Listener>();
    listenersMap.set(conversationId, set);
  }
  set.add(listener);

  return () => {
    const current = listenersMap.get(conversationId);
    if (!current) return;
    current.delete(listener);
    if (current.size === 0) {
      listenersMap.delete(conversationId);
    }
  };
}

export function emitConversationMessage(
  conversationId: number,
  message: ChatMessageEvent
): void {
  const set = listenersMap.get(conversationId);
  if (!set || set.size === 0) return;

  for (const listener of set) {
    try {
      listener(message);
    } catch {
      // Never let one broken subscriber break others
    }
  }
}
