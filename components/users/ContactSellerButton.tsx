"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useAuth } from "@/components/providers/AuthProvider";
import { IconMessage } from "@/components/ui/Icons";

export default function ContactSellerButton({ sellerId }: { sellerId: number }) {
  const { user } = useAuth();
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  if (user && user.id === sellerId) {
    return null;
  }

  const handleClick = async () => {
    if (!user) {
      router.push(`/auth/login?redirect=/users/${sellerId}`);
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ otherUserId: sellerId }),
      });
      const data = await res.json();
      if (res.ok) {
        router.push(`/chat?id=${data.id}`);
      } else {
        toast.error(data.error || "No se pudo abrir el chat");
      }
    } catch {
      toast.error("Error de conexión");
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={loading}
      className="inline-flex items-center gap-2 bg-primary text-primary-foreground px-4 py-2.5 rounded-xl text-sm font-semibold hover:bg-blue-600 transition-colors shadow-lg shadow-blue-950/40 disabled:opacity-50"
    >
      <IconMessage className="w-4 h-4" />
      {loading ? "Abriendo chat..." : "Enviar mensaje"}
    </button>
  );
}
