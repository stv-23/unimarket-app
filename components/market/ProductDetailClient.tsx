"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useAuth } from "@/components/providers/AuthProvider";
import { useFavorites } from "@/components/providers/FavoritesProvider";
import type { Category, Order, Product } from "@/lib/types";
import { formatCurrency, formatShortDate } from "@/lib/utils/format";
import Avatar from "@/components/ui/Avatar";
import Badge from "@/components/ui/Badge";
import ConfirmModal from "@/components/ui/ConfirmModal";
import {
  IconArrowLeft,
  IconCheckCircle,
  IconEdit,
  IconFlag,
  IconHeart,
  IconMessage,
  IconPackage,
  IconShieldCheck,
  IconTrash,
  IconX,
} from "@/components/ui/Icons";

interface ProductDetailClientProps {
  initialProduct: Product;
}

const REPORT_REASON_LABELS = [
  { value: "spam", label: "Spam o anuncio repetido" },
  { value: "prohibited_item", label: "Artículo prohibido en el campus" },
  { value: "fraud_suspicion", label: "Posible estafa o precio engañoso" },
  { value: "inappropriate_content", label: "Contenido inapropiado" },
  { value: "other", label: "Otro motivo" },
] as const;

export default function ProductDetailClient({ initialProduct }: ProductDetailClientProps) {
  const router = useRouter();
  const { user: currentUser } = useAuth();
  const { isFavorite, toggleFavorite } = useFavorites();

  const [product, setProduct] = useState<Product>(initialProduct);
  const [categories, setCategories] = useState<Category[]>([]);
  const [activeOrder, setActiveOrder] = useState<Order | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [confirmAction, setConfirmAction] = useState<"sold" | "delete" | "order" | "cancel_order" | null>(null);

  // Edit modal state
  const [showEditModal, setShowEditModal] = useState(false);
  const [editForm, setEditForm] = useState({
    title: initialProduct.title,
    price: String(initialProduct.price),
    categoryId: String(initialProduct.categoryId),
    description: initialProduct.description,
  });

  // Report modal state
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportReason, setReportReason] = useState<string>("spam");
  const [reportDetails, setReportDetails] = useState("");

  useEffect(() => {
    fetch("/api/categories")
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => setCategories(Array.isArray(data) ? data : []))
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!currentUser) {
      setActiveOrder(null);
      return;
    }

    fetch("/api/orders")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!data) return;
        const purchases = (data.purchases ?? []) as Order[];
        const sales = (data.sales ?? []) as Order[];
        const match = [...purchases, ...sales].find((o) =>
          o.items.some((item) => item.productId === product.id)
        );
        setActiveOrder(match ?? null);
      })
      .catch(() => undefined);
  }, [currentUser, product.id]);

  const isOwner = Boolean(currentUser && currentUser.id === product.sellerId);
  const saved = isFavorite(product.id);

  const handleContactSeller = async () => {
    if (!currentUser) {
      router.push(`/auth/login?redirect=/market/${product.id}`);
      return;
    }

    setActionLoading(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ otherUserId: product.sellerId }),
      });
      const data = await res.json();
      if (res.ok) {
        router.push(`/chat?id=${data.id}&productId=${product.id}`);
      } else {
        toast.error(data.error || "No se pudo abrir la conversación");
      }
    } catch {
      toast.error("Error de conexión al iniciar el chat");
    } finally {
      setActionLoading(false);
    }
  };

  const handleConfirmAction = async () => {
    if (!confirmAction) return;
    setActionLoading(true);

    try {
      if (confirmAction === "sold") {
        const res = await fetch(`/api/products/${product.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ isSold: true }),
        });
        if (res.ok) {
          setProduct(await res.json());
          toast.success("Producto marcado como vendido");
        } else {
          const data = await res.json();
          toast.error(data.error || "No se pudo actualizar el producto");
        }
      } else if (confirmAction === "delete") {
        const res = await fetch(`/api/products/${product.id}`, {
          method: "DELETE",
        });
        if (res.ok) {
          toast.success("Producto eliminado");
          router.push("/market");
        } else {
          const data = await res.json();
          toast.error(data.error || "No se pudo eliminar el producto");
        }
      } else if (confirmAction === "order") {
        if (!currentUser) {
          router.push(`/auth/login?redirect=/market/${product.id}`);
          return;
        }
        const res = await fetch("/api/orders", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ productId: product.id }),
        });
        const data = await res.json();
        if (res.ok) {
          setProduct((prev) => ({ ...prev, isSold: true }));
          setActiveOrder(data);
          toast.success("¡Reserva registrada! Se notificó al vendedor.");
        } else {
          toast.error(data.error || "No se pudo completar la reserva");
        }
      } else if (confirmAction === "cancel_order" && activeOrder) {
        const res = await fetch(`/api/orders/${activeOrder.id}`, {
          method: "DELETE",
        });
        const data = await res.json();
        if (res.ok) {
          setProduct((prev) => ({ ...prev, isSold: false }));
          setActiveOrder(null);
          toast.success("Reserva cancelada. El producto vuelve a estar disponible.");
        } else {
          toast.error(data.error || "No se pudo cancelar la reserva");
        }
      }
    } catch {
      toast.error("Error de conexión");
    } finally {
      setActionLoading(false);
      setConfirmAction(null);
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsedPrice = Number(editForm.price);
    const parsedCat = Number(editForm.categoryId);

    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      toast.error("Ingresa un precio válido mayor a 0");
      return;
    }

    setActionLoading(true);
    try {
      const res = await fetch(`/api/products/${product.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: editForm.title.trim(),
          description: editForm.description.trim(),
          price: parsedPrice,
          categoryId: parsedCat,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setProduct(data);
        setShowEditModal(false);
        toast.success("Publicación actualizada");
        router.refresh();
      } else {
        toast.error(data.error || "Error al actualizar la publicación");
      }
    } catch {
      toast.error("Error de conexión");
    } finally {
      setActionLoading(false);
    }
  };

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      router.push(`/auth/login?redirect=/market/${product.id}`);
      return;
    }

    setActionLoading(true);
    try {
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: product.id,
          reason: reportReason,
          details: reportDetails.trim(),
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setShowReportModal(false);
        setReportDetails("");
        toast.success(data.message || "Reporte enviado");
      } else {
        toast.error(data.error || "No se pudo enviar el reporte");
      }
    } catch {
      toast.error("Error de conexión");
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 min-h-[calc(100vh-64px)]">
      <div className="flex items-center justify-between mb-6">
        <Link
          href="/market"
          className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
        >
          <IconArrowLeft className="w-4 h-4" />
          Volver al Mercado
        </Link>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => toggleFavorite(product.id)}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-colors ${
              saved
                ? "bg-rose-500/15 border-rose-500/40 text-rose-300"
                : "bg-card border-border text-muted-foreground hover:text-foreground"
            }`}
          >
            <IconHeart className="w-4 h-4" filled={saved} />
            {saved ? "Guardado" : "Guardar"}
          </button>

          {!isOwner && (
            <button
              type="button"
              onClick={() => {
                if (!currentUser) {
                  router.push(`/auth/login?redirect=/market/${product.id}`);
                  return;
                }
                setShowReportModal(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium bg-card border border-border text-muted-foreground hover:text-destructive transition-colors"
            >
              <IconFlag className="w-4 h-4" />
              Reportar
            </button>
          )}
        </div>
      </div>

      <div className="lg:grid lg:grid-cols-2 lg:gap-10 lg:items-start">
        <div className="relative w-full h-80 sm:h-[440px] bg-card rounded-2xl overflow-hidden border border-border shadow-xl">
          <Image
            src={product.imageUrl}
            alt={product.title}
            fill
            sizes="(max-width: 1024px) 100vw, 50vw"
            className={`object-cover object-center ${product.isSold ? "grayscale opacity-75" : ""}`}
            priority
          />
          {product.isSold && (
            <div className="absolute top-4 right-4">
              <Badge variant="danger" className="text-sm px-3 py-1">
                Vendido
              </Badge>
            </div>
          )}
        </div>

        <div className="mt-8 lg:mt-0 space-y-6">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <Badge variant="primary">{product.category.name}</Badge>
              <Badge variant={product.isSold ? "danger" : "success"}>
                {product.isSold
                  ? activeOrder && currentUser && activeOrder.buyerId === currentUser.id
                    ? "Reservado por ti"
                    : "No disponible"
                  : "Disponible"}
              </Badge>
              <span className="text-xs text-muted-foreground ml-auto">
                Publicado el {formatShortDate(product.createdAt)}
              </span>
            </div>

            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-foreground">
              {product.title}
            </h1>

            <p className="mt-3 text-3xl sm:text-4xl font-extrabold text-primary">
              {formatCurrency(product.price)}
            </p>
          </div>

          <div className="bg-card border border-border rounded-2xl p-5">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">
              Descripción
            </h2>
            <p className="text-sm sm:text-base text-foreground/90 whitespace-pre-line leading-relaxed break-words">
              {product.description}
            </p>
          </div>

          <Link
            href={`/users/${product.sellerId}`}
            className="bg-card border border-border hover:border-primary/50 rounded-2xl p-5 flex items-center gap-4 transition-colors group"
          >
            <Avatar
              name={product.seller.name}
              src={product.seller.profilePicture}
              size="md"
            />
            <div className="min-w-0 flex-1">
              <p className="text-xs text-muted-foreground">Vendido por</p>
              <p className="text-base font-bold text-foreground group-hover:text-primary transition-colors truncate">
                {product.seller.name}
              </p>
              {product.seller.university && (
                <p className="text-xs text-primary truncate">{product.seller.university}</p>
              )}
            </div>
            <span className="text-xs font-medium text-muted-foreground group-hover:text-primary shrink-0">
              Ver perfil →
            </span>
          </Link>

          <div className="flex items-start gap-3 p-4 rounded-xl bg-blue-500/10 border border-blue-500/20 text-xs text-blue-200 leading-relaxed">
            <IconShieldCheck className="w-5 h-5 text-blue-400 shrink-0 mt-0.5" />
            <span>
              Consejo de seguridad: Coordina el encuentro en espacios públicos del campus y revisa el estado del producto antes de realizar el pago.
            </span>
          </div>

          <div className="space-y-3 pt-2">
            {!isOwner && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  disabled={product.isSold || actionLoading}
                  onClick={handleContactSeller}
                  className="bg-primary rounded-xl py-3.5 px-5 flex items-center justify-center gap-2 text-sm font-bold text-primary-foreground hover:bg-blue-600 transition-all shadow-lg shadow-blue-950/40 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <IconMessage className="w-4 h-4" />
                  {product.isSold ? "No disponible" : "Contactar al vendedor"}
                </button>

                {product.isSold && activeOrder && currentUser && activeOrder.buyerId === currentUser.id ? (
                  <button
                    type="button"
                    disabled={actionLoading}
                    onClick={() => setConfirmAction("cancel_order")}
                    className="bg-amber-600 rounded-xl py-3.5 px-5 flex items-center justify-center gap-2 text-sm font-bold text-white hover:bg-amber-700 transition-all shadow-lg shadow-amber-950/30 disabled:opacity-50"
                  >
                    <IconX className="w-4 h-4" />
                    Quitar reserva
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={product.isSold || actionLoading}
                    onClick={() => {
                      if (!currentUser) {
                        router.push(`/auth/login?redirect=/market/${product.id}`);
                        return;
                      }
                      setConfirmAction("order");
                    }}
                    className="bg-emerald-600 rounded-xl py-3.5 px-5 flex items-center justify-center gap-2 text-sm font-bold text-white hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-950/30 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <IconPackage className="w-4 h-4" />
                    {product.isSold ? "Producto vendido" : "Reservar compra"}
                  </button>
                )}
              </div>
            )}

            {isOwner && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-4 border-t border-border">
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={() => {
                    setEditForm({
                      title: product.title,
                      price: String(product.price),
                      categoryId: String(product.categoryId),
                      description: product.description,
                    });
                    setShowEditModal(true);
                  }}
                  className="bg-secondary text-secondary-foreground rounded-xl py-3 px-4 flex items-center justify-center gap-2 text-sm font-semibold hover:bg-slate-700 transition-colors"
                >
                  <IconEdit className="w-4 h-4" />
                  Editar
                </button>

                {!product.isSold ? (
                  <button
                    type="button"
                    disabled={actionLoading}
                    onClick={() => setConfirmAction("sold")}
                    className="bg-emerald-600 rounded-xl py-3 px-4 flex items-center justify-center gap-2 text-sm font-bold text-white hover:bg-emerald-700 transition-colors disabled:opacity-50"
                  >
                    <IconCheckCircle className="w-4 h-4" />
                    Marcar Vendido
                  </button>
                ) : activeOrder ? (
                  <button
                    type="button"
                    disabled={actionLoading}
                    onClick={() => setConfirmAction("cancel_order")}
                    className="bg-amber-600 rounded-xl py-3 px-4 flex items-center justify-center gap-2 text-sm font-bold text-white hover:bg-amber-700 transition-colors disabled:opacity-50"
                  >
                    <IconX className="w-4 h-4" />
                    Liberar reserva
                  </button>
                ) : (
                  <div className="bg-muted border border-border rounded-xl py-3 px-4 flex items-center justify-center text-sm font-medium text-muted-foreground">
                    Ya fue vendido
                  </div>
                )}

                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={() => setConfirmAction("delete")}
                  className="bg-destructive rounded-xl py-3 px-4 flex items-center justify-center gap-2 text-sm font-bold text-destructive-foreground hover:bg-red-600 transition-colors disabled:opacity-50"
                >
                  <IconTrash className="w-4 h-4" />
                  Eliminar
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Confirmation modal */}
      <ConfirmModal
        open={confirmAction !== null}
        title={
          confirmAction === "delete"
            ? "¿Eliminar este producto?"
            : confirmAction === "order"
              ? "¿Confirmar reserva de compra?"
              : confirmAction === "cancel_order"
                ? isOwner
                  ? "¿Liberar esta reserva?"
                  : "¿Quitar esta reserva?"
                : "¿Marcar como vendido?"
        }
        description={
          confirmAction === "delete"
            ? "Esta publicación se eliminará permanentemente del mercado."
            : confirmAction === "order"
              ? `Se registrará tu reserva por ${formatCurrency(product.price)} y se notificará de inmediato a ${product.seller.name}.`
              : confirmAction === "cancel_order"
                ? isOwner
                  ? "La reserva se cancelará, el producto volverá a mostrarse como disponible y se notificará al comprador."
                  : "La reserva se cancelará, el producto volverá a mostrarse como disponible y se notificará al vendedor."
                : "El producto aparecerá como vendido y los demás estudiantes ya no podrán reservarlo."
        }
        confirmLabel={
          confirmAction === "delete"
            ? "Sí, eliminar"
            : confirmAction === "order"
              ? "Confirmar reserva"
              : confirmAction === "cancel_order"
                ? "Sí, quitar reserva"
                : "Sí, marcar vendido"
        }
        variant={confirmAction === "delete" || confirmAction === "cancel_order" ? "danger" : "primary"}
        loading={actionLoading}
        onConfirm={handleConfirmAction}
        onCancel={() => setConfirmAction(null)}
      />

      {/* Edit Product Modal */}
      {showEditModal && (
        <div
          className="fixed inset-0 bg-black/75 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-card border border-border rounded-2xl shadow-2xl max-w-lg w-full p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-foreground">Editar publicación</h2>
              <button
                type="button"
                onClick={() => setShowEditModal(false)}
                className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted"
                aria-label="Cerrar edición"
              >
                <IconX className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-1">
                  Título
                </label>
                <input
                  type="text"
                  required
                  minLength={3}
                  maxLength={120}
                  value={editForm.title}
                  onChange={(e) => setEditForm((p) => ({ ...p, title: e.target.value }))}
                  className="w-full bg-input border border-border rounded-xl px-3.5 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-muted-foreground mb-1">
                    Precio (USD)
                  </label>
                  <input
                    type="number"
                    inputMode="decimal"
                    required
                    min="0.01"
                    max="1000000"
                    step="0.01"
                    value={editForm.price}
                    onChange={(e) => setEditForm((p) => ({ ...p, price: e.target.value }))}
                    className="w-full bg-input border border-border rounded-xl px-3.5 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-muted-foreground mb-1">
                    Categoría
                  </label>
                  <select
                    required
                    value={editForm.categoryId}
                    onChange={(e) => setEditForm((p) => ({ ...p, categoryId: e.target.value }))}
                    className="w-full bg-input border border-border rounded-xl px-3.5 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                  >
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-1">
                  Descripción
                </label>
                <textarea
                  rows={4}
                  required
                  minLength={10}
                  maxLength={2000}
                  value={editForm.description}
                  onChange={(e) => setEditForm((p) => ({ ...p, description: e.target.value }))}
                  className="w-full bg-input border border-border rounded-xl px-3.5 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowEditModal(false)}
                  className="px-4 py-2 rounded-xl text-sm font-medium bg-secondary text-secondary-foreground hover:bg-slate-700"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-5 py-2 rounded-xl text-sm font-bold bg-primary text-primary-foreground hover:bg-blue-600 disabled:opacity-50"
                >
                  {actionLoading ? "Guardando..." : "Guardar cambios"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Report Modal */}
      {showReportModal && (
        <div
          className="fixed inset-0 bg-black/75 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-card border border-border rounded-2xl shadow-2xl max-w-md w-full p-6">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-lg font-bold text-foreground">Reportar publicación</h2>
              <button
                type="button"
                onClick={() => setShowReportModal(false)}
                className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted"
                aria-label="Cerrar reporte"
              >
                <IconX className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-muted-foreground mb-4">
              Ayúdanos a mantener UniMarket seguro para toda la comunidad universitaria.
            </p>

            <form onSubmit={handleSubmitReport} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-1">
                  Motivo
                </label>
                <select
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  className="w-full bg-input border border-border rounded-xl px-3.5 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                >
                  {REPORT_REASONS_OPTION_LIST.map((r) => (
                    <option key={r.value} value={r.value}>
                      {r.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-1">
                  Detalles adicionales
                </label>
                <textarea
                  rows={3}
                  required
                  minLength={10}
                  maxLength={500}
                  placeholder="Describe brevemente qué ocurrió..."
                  value={reportDetails}
                  onChange={(e) => setReportDetails(e.target.value)}
                  className="w-full bg-input border border-border rounded-xl px-3.5 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>

              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowReportModal(false)}
                  className="px-4 py-2 rounded-xl text-sm font-medium bg-secondary text-secondary-foreground hover:bg-slate-700"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={actionLoading}
                  className="px-4 py-2 rounded-xl text-sm font-bold bg-destructive text-destructive-foreground hover:bg-red-600 disabled:opacity-50"
                >
                  {actionLoading ? "Enviando..." : "Enviar reporte"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}

const REPORT_REASONS_OPTION_LIST = REPORT_REASON_LABELS;
