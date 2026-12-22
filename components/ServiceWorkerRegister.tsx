"use client";

import { useEffect } from "react";

// Dev registrations use a separate URL so the service worker disables runtime
// caching and never serves stale HMR/dev bundles.
const DEV_SW_URL = "/sw.js?dev=1";
const PROD_SW_URL = "/sw.js";

export default function ServiceWorkerRegister() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;

    const isDev = process.env.NODE_ENV !== "production";
    const swUrl = isDev ? DEV_SW_URL : PROD_SW_URL;
    let cancelled = false;

    const register = async () => {
      try {
        const registration = await navigator.serviceWorker.register(swUrl, { scope: "/" });
        if (cancelled) return;

        if (!isDev) {
          registration.update().catch(() => undefined);
        }
      } catch (error) {
        console.error("Service Worker registration failed:", error);
      }
    };

    if (document.readyState === "complete") {
      void register();
    } else {
      window.addEventListener("load", () => void register(), { once: true });
    }

    return () => {
      cancelled = true;
    };
  }, []);

  return null;
}
