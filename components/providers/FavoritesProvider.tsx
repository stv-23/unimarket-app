"use client";

import {
  createContext,
  useCallback,
  useContext,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { toast } from "sonner";
import { useAuth } from "./AuthProvider";

interface FavoritesContextValue {
  favoriteIds: number[];
  isFavorite: (productId: number) => boolean;
  toggleFavorite: (productId: number) => void;
}

const FavoritesContext = createContext<FavoritesContextValue | undefined>(undefined);

const EMPTY_IDS: number[] = [];
const listeners = new Set<() => void>();
let cachedRaw: string | null = null;
let cachedParsed: number[] = EMPTY_IDS;

function subscribeFavorites(callback: () => void) {
  listeners.add(callback);
  const onStorage = () => callback();
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(callback);
    window.removeEventListener("storage", onStorage);
  };
}

function notifyFavoritesChanged() {
  for (const listener of listeners) {
    listener();
  }
}

function getStorageKey(userId?: number): string {
  return `unimarket_favorites_${userId ?? "guest"}`;
}

function readSnapshot(storageKey: string): number[] {
  if (typeof window === "undefined") return EMPTY_IDS;
  const raw = window.localStorage.getItem(storageKey);
  if (raw === cachedRaw) return cachedParsed;

  cachedRaw = raw;
  if (!raw) {
    cachedParsed = EMPTY_IDS;
    return cachedParsed;
  }

  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      cachedParsed = parsed.filter((id): id is number => typeof id === "number" && id > 0);
      return cachedParsed;
    }
  } catch {
    // Ignore malformed localStorage
  }

  cachedParsed = EMPTY_IDS;
  return cachedParsed;
}

export function FavoritesProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const storageKey = getStorageKey(user?.id);

  const favoriteIds = useSyncExternalStore(
    subscribeFavorites,
    () => readSnapshot(storageKey),
    () => EMPTY_IDS
  );

  const isFavorite = useCallback(
    (productId: number) => favoriteIds.includes(productId),
    [favoriteIds]
  );

  const toggleFavorite = useCallback(
    (productId: number) => {
      if (typeof window === "undefined") return;
      const current = readSnapshot(storageKey);
      const exists = current.includes(productId);
      const next = exists
        ? current.filter((id) => id !== productId)
        : [productId, ...current].slice(0, 100);

      window.localStorage.setItem(storageKey, JSON.stringify(next));
      cachedRaw = null;
      notifyFavoritesChanged();
      toast.success(exists ? "Eliminado de guardados" : "Guardado en favoritos");
    },
    [storageKey]
  );

  return (
    <FavoritesContext.Provider value={{ favoriteIds, isFavorite, toggleFavorite }}>
      {children}
    </FavoritesContext.Provider>
  );
}

export function useFavorites(): FavoritesContextValue {
  const ctx = useContext(FavoritesContext);
  if (!ctx) {
    throw new Error("useFavorites must be used inside FavoritesProvider");
  }
  return ctx;
}
