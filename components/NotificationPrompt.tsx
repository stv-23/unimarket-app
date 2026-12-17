"use client";

import { useState, useSyncExternalStore } from "react";
import { useNotifications } from "@/lib/useNotifications";
import { IconX } from "./ui/Icons";

const STORAGE_KEY = "notificationPromptDismissed";

function subscribeToHydration() {
  return () => {};
}

export default function NotificationPrompt() {
  const { permission, isSupported, isSubscribed, isLoading, requestPermission } = useNotifications();
  const isClient = useSyncExternalStore(
    subscribeToHydration,
    () => true,
    () => false
  );
  const [dismissedInSession, setDismissedInSession] = useState(false);

  const isPersistedDismissed = isClient
    ? window.localStorage.getItem(STORAGE_KEY) === "true"
    : true;
  const isDismissed = dismissedInSession || isPersistedDismissed;

  const handleEnable = async () => {
    const success = await requestPermission();
    if (success) {
      setDismissedInSession(true);
      window.localStorage.setItem(STORAGE_KEY, "true");
    }
  };

  const handleDismiss = () => {
    setDismissedInSession(true);
    window.localStorage.setItem(STORAGE_KEY, "true");
  };

  if (!isClient || !isSupported || isSubscribed || permission !== "default" || isDismissed) {
    return null;
  }

  return (
    <div className="bg-gradient-to-r from-blue-600/95 to-indigo-600/95 text-white px-4 py-2.5 border-b border-blue-400/30">
      <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth={1.8}
            stroke="currentColor"
            className="w-5 h-5 shrink-0"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0"
            />
          </svg>
          <p className="text-xs sm:text-sm">
            <span className="font-semibold">Activa las notificaciones push</span> para enterarte al instante cuando recibas mensajes.
          </p>
        </div>

        <div className="flex items-center gap-2 ml-auto">
          <button
            type="button"
            onClick={handleEnable}
            disabled={isLoading}
            className="bg-white text-blue-700 px-3.5 py-1.5 rounded-lg font-semibold text-xs hover:bg-blue-50 transition-colors disabled:opacity-50"
          >
            {isLoading ? "Activando..." : "Activar"}
          </button>
          <button
            type="button"
            onClick={handleDismiss}
            className="p-1.5 text-blue-100 hover:text-white rounded-lg transition-colors"
            aria-label="Cerrar aviso de notificaciones"
          >
            <IconX className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
