"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useAuth } from "@/components/providers/AuthProvider";
import ProductCard from "@/components/ProductCard";
import Avatar from "@/components/ui/Avatar";
import Badge from "@/components/ui/Badge";
import ConfirmModal from "@/components/ui/ConfirmModal";
import { formatCurrency, formatShortDate } from "@/lib/utils/format";
import { IconEdit, IconMessage, IconPackage, IconPlusCircle, IconX } from "@/components/ui/Icons";
import type { Order, Product } from "@/lib/types";

export default function ProfilePage() {
  const { user, loading: authLoading, setUser } = useAuth();
  const router = useRouter();

  const [activeProducts, setActiveProducts] = useState<Product[]>([]);
  const [soldProducts, setSoldProducts] = useState<Product[]>([]);
  const [purchases, setPurchases] = useState<Order[]>([]);
  const [salesOrders, setSalesOrders] = useState<Order[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);

  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deletePassword, setDeletePassword] = useState("");
  const [deleteError, setDeleteError] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);
  const [orderToCancel, setOrderToCancel] = useState<Order | null>(null);
  const [isCancellingOrder, setIsCancellingOrder] = useState(false);

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace("/auth/login?redirect=/profile");
    }
  }, [authLoading, user, router]);

  const loadProfileData = useCallback(async () => {
    if (!user) return;

    try {
      const [prodRes, ordersRes] = await Promise.all([
        fetch(`/api/products?sellerId=${user.id}&limit=48`),
        fetch("/api/orders"),
      ]);
      const prodData = prodRes.ok ? await prodRes.json() : null;
      const ordersData = ordersRes.ok ? await ordersRes.json() : null;

      const products = (prodData?.products ?? []) as Product[];
      setActiveProducts(products.filter((p) => !p.isSold));
      setSoldProducts(products.filter((p) => p.isSold));

      if (ordersData) {
        setPurchases(Array.isArray(ordersData.purchases) ? ordersData.purchases : []);
        setSalesOrders(Array.isArray(ordersData.sales) ? ordersData.sales : []);
      }
    } catch {
      // Ignore transient network errors
    } finally {
      setLoadingProducts(false);
    }
  }, [user]);

  useEffect(() => {
    loadProfileData();
  }, [loadProfileData]);

  const handleCancelReservation = async () => {
    if (!orderToCancel) return;

    setIsCancellingOrder(true);
    try {
      const res = await fetch(`/api/orders/${orderToCancel.id}`, {
        method: "DELETE",
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        toast.success(
          data.message || "Reserva cancelada. El producto vuelve a estar disponible."
        );
        setOrderToCancel(null);
        await loadProfileData();
      } else {
        toast.error(data.error || "No se pudo cancelar la reserva");
      }
    } catch {
      toast.error("Error de conexión al cancelar la reserva");
    } finally {
      setIsCancellingOrder(false);
    }
  };

  const isPasswordless = user?.hasPassword === false;

  const handleDeleteAccount = async () => {
    if (!isPasswordless && !deletePassword) {
      setDeleteError("Por favor ingresa tu contraseña");
      return;
    }

    setIsDeleting(true);
    setDeleteError("");

    try {
      const res = await fetch("/api/auth/delete-account", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(isPasswordless ? {} : { password: deletePassword }),
      });

      const data = await res.json();
      if (res.ok) {
        if (typeof window !== "undefined") localStorage.removeItem("user");
        setUser(null);
        toast.success("Cuenta eliminada exitosamente");
        router.push("/");
      } else {
        setDeleteError(data.error || "No se pudo eliminar la cuenta");
      }
    } catch {
      setDeleteError("Error de conexión al eliminar la cuenta");
    } finally {
      setIsDeleting(false);
    }
  };

  if (authLoading || !user) {
    return (
      <main className="max-w-7xl mx-auto px-4 py-12">
        <div className="h-64 bg-card border border-border rounded-2xl animate-pulse" />
      </main>
    );
  }

  return (
    <>
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 min-h-[calc(100vh-64px)] space-y-10">
        {/* Profile summary card */}
        <section className="bg-card shadow-xl border border-border rounded-2xl overflow-hidden">
          <div className="p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6 bg-muted/20 border-b border-border">
            <div className="flex items-center gap-4">
              <Avatar name={user.name} src={user.profilePicture} size="lg" />
              <div>
                <h1 className="text-2xl font-extrabold text-foreground">{user.name}</h1>
                <p className="text-sm text-muted-foreground">{user.email}</p>
                {user.university && (
                  <p className="text-xs font-medium text-primary mt-1">{user.university}</p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <Link
                href={`/users/${user.id}`}
                className="inline-flex items-center gap-2 bg-card border border-border text-foreground px-4 py-2 rounded-xl hover:border-primary/50 text-sm font-medium transition-colors"
              >
                Vista pública
              </Link>
              <Link
                href="/profile/edit"
                className="inline-flex items-center gap-2 bg-secondary text-secondary-foreground px-4 py-2 rounded-xl hover:bg-slate-700 text-sm font-medium transition-colors"
              >
                <IconEdit className="w-4 h-4" />
                Editar Perfil
              </Link>
              <Link
                href="/market/create"
                className="inline-flex items-center gap-2 bg-primary text-primary-foreground px-4 py-2 rounded-xl hover:bg-blue-600 text-sm font-semibold transition-colors shadow-lg shadow-blue-950/40"
              >
                <IconPlusCircle className="w-4 h-4" />
                Vender Producto
              </Link>
              <Link
                href="/chat"
                className="inline-flex items-center gap-2 bg-emerald-600 text-white px-4 py-2 rounded-xl hover:bg-emerald-700 text-sm font-semibold transition-colors"
              >
                <IconMessage className="w-4 h-4" />
                Mensajes
              </Link>
            </div>
          </div>

          <dl className="divide-y divide-border">
            {user.birthDate && (
              <div className="px-6 py-4 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-8">
                <dt className="text-sm font-medium text-muted-foreground">Fecha de nacimiento</dt>
                <dd className="mt-1 text-sm text-foreground sm:mt-0 sm:col-span-2">
                  {formatShortDate(user.birthDate)}
                </dd>
              </div>
            )}
            <div className="px-6 py-4 sm:grid sm:grid-cols-3 sm:gap-4 sm:px-8">
              <dt className="text-sm font-medium text-muted-foreground">Biografía</dt>
              <dd className="mt-1 text-sm text-foreground sm:mt-0 sm:col-span-2 whitespace-pre-wrap leading-relaxed">
                {user.bio || "Aún no has agregado una biografía."}
              </dd>
            </div>
          </dl>

          <div className="bg-destructive/5 px-6 py-5 sm:px-8 border-t border-destructive/20 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-sm font-semibold text-destructive">Zona de Peligro</h2>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Eliminar tu cuenta borra permanentemente tus publicaciones y conversaciones.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowDeleteModal(true)}
              className="bg-destructive text-destructive-foreground px-4 py-2 rounded-xl hover:bg-red-600 text-sm font-semibold transition-colors self-start sm:self-auto"
            >
              Eliminar Cuenta
            </button>
          </div>
        </section>

        {/* Active products */}
        <section>
          <h2 className="text-xl font-bold mb-5 text-foreground flex items-center gap-2.5">
            <span className="w-1.5 h-6 bg-primary rounded-full" />
            Mis Publicaciones Activas ({activeProducts.length})
          </h2>

          {loadingProducts ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {[1, 2].map((i) => (
                <div key={i} className="h-72 bg-card border border-border rounded-2xl animate-pulse" />
              ))}
            </div>
          ) : activeProducts.length === 0 ? (
            <div className="bg-card p-8 rounded-2xl border border-border text-center text-muted-foreground text-sm">
              No tienes productos activos en venta actualmente.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {activeProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </section>

        {/* Purchases & Sales Orders */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-card border border-border rounded-2xl p-6">
            <h2 className="text-lg font-bold text-foreground flex items-center gap-2 mb-4">
              <IconPackage className="w-5 h-5 text-primary" />
              Mis Compras / Reservas ({purchases.length})
            </h2>
            {purchases.length === 0 ? (
              <p className="text-sm text-muted-foreground">Aún no has reservado productos.</p>
            ) : (
              <div className="space-y-3">
                {purchases.map((order) => {
                  const item = order.items[0];
                  if (!item) return null;
                  return (
                    <div
                      key={order.id}
                      className="flex items-center gap-2 p-3 rounded-xl bg-muted/30 border border-border hover:border-primary/40 transition-colors"
                    >
                      <Link
                        href={`/market/${item.productId}`}
                        className="flex items-center gap-3 min-w-0 flex-1"
                      >
                        <div className="relative w-12 h-12 rounded-lg overflow-hidden shrink-0">
                          <Image
                            src={item.product.imageUrl}
                            alt={item.product.title}
                            fill
                            className="object-cover"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold text-foreground truncate">
                            {item.product.title}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            Vendedor: {item.product.seller.name} · {formatShortDate(order.createdAt)}
                          </p>
                        </div>
                        <Badge variant="primary">{formatCurrency(order.total)}</Badge>
                      </Link>
                      <button
                        type="button"
                        onClick={() => setOrderToCancel(order)}
                        title="Quitar reserva"
                        aria-label={`Quitar reserva de ${item.product.title}`}
                        className="inline-flex items-center gap-1.5 shrink-0 px-2.5 py-2 rounded-lg text-xs font-semibold bg-amber-600/15 border border-amber-500/40 text-amber-300 hover:bg-amber-600 hover:text-white transition-colors"
                      >
                        <IconX className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Quitar</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="bg-card border border-border rounded-2xl p-6">
            <h2 className="text-lg font-bold text-foreground flex items-center gap-2 mb-4">
              <IconPackage className="w-5 h-5 text-emerald-400" />
              Pedidos Recibidos ({salesOrders.length})
            </h2>
            {salesOrders.length === 0 ? (
              <p className="text-sm text-muted-foreground">Aún no tienes reservas recibidas.</p>
            ) : (
              <div className="space-y-3">
                {salesOrders.map((order) => {
                  const item = order.items[0];
                  if (!item) return null;
                  return (
                    <div
                      key={order.id}
                      className="flex items-center gap-2 p-3 rounded-xl bg-muted/30 border border-border hover:border-emerald-500/40 transition-colors"
                    >
                      <Link
                        href={`/market/${item.productId}`}
                        className="flex items-center gap-3 min-w-0 flex-1"
                      >
                        <div className="relative w-12 h-12 rounded-lg overflow-hidden shrink-0">
                          <Image
                            src={item.product.imageUrl}
                            alt={item.product.title}
                            fill
                            className="object-cover"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold text-foreground truncate">
                            {item.product.title}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            Comprador: {order.buyer?.name || "Estudiante"} · {formatShortDate(order.createdAt)}
                          </p>
                        </div>
                        <Badge variant="success">{formatCurrency(order.total)}</Badge>
                      </Link>
                      <button
                        type="button"
                        onClick={() => setOrderToCancel(order)}
                        title="Liberar reserva"
                        aria-label={`Liberar reserva de ${item.product.title}`}
                        className="inline-flex items-center gap-1.5 shrink-0 px-2.5 py-2 rounded-lg text-xs font-semibold bg-amber-600/15 border border-amber-500/40 text-amber-300 hover:bg-amber-600 hover:text-white transition-colors"
                      >
                        <IconX className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Liberar</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* Sold products */}
        <section>
          <h2 className="text-xl font-bold mb-5 text-muted-foreground flex items-center gap-2.5">
            <span className="w-1.5 h-6 bg-slate-600 rounded-full" />
            Historial de Ventas ({soldProducts.length})
          </h2>

          {soldProducts.length === 0 ? (
            <div className="bg-card p-8 rounded-2xl border border-border text-center text-muted-foreground text-sm">
              Aún no tienes ventas registradas.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {soldProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </section>
      </main>

      <ConfirmModal
        open={orderToCancel !== null}
        title={
          orderToCancel && orderToCancel.buyerId === user.id
            ? "¿Quitar esta reserva?"
            : "¿Liberar esta reserva?"
        }
        description={
          orderToCancel?.buyerId === user.id
            ? "La reserva se cancelará, el producto volverá a mostrarse como disponible y se notificará al vendedor."
            : "La reserva se cancelará, el producto volverá a mostrarse como disponible y se notificará al comprador."
        }
        confirmLabel={
          orderToCancel && orderToCancel.buyerId === user.id
            ? "Sí, quitar reserva"
            : "Sí, liberar reserva"
        }
        variant="danger"
        loading={isCancellingOrder}
        onConfirm={handleCancelReservation}
        onCancel={() => setOrderToCancel(null)}
      />

      {showDeleteModal && (
        <div
          className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-card border border-border rounded-2xl shadow-2xl max-w-md w-full p-6">
            <h3 className="text-xl font-bold text-destructive">¿Eliminar tu cuenta?</h3>
            <p className="text-sm text-muted-foreground mt-2 mb-5">
              Esta acción es <strong>permanente</strong>. Todos tus datos, publicaciones y mensajes serán eliminados.
            </p>

            {isPasswordless ? (
              <p className="mb-5 rounded-xl border border-border bg-muted/30 p-3 text-xs leading-relaxed text-muted-foreground">
                Tu cuenta inicia sesión con Google y no tiene contraseña local. Al confirmar se eliminará permanentemente.
              </p>
            ) : (
              <div className="mb-5">
                <label
                  htmlFor="delete-password"
                  className="block text-sm font-medium text-foreground mb-1.5"
                >
                  Confirma tu contraseña
                </label>
                <input
                  id="delete-password"
                  type="password"
                  autoComplete="current-password"
                  value={deletePassword}
                  onChange={(e) => setDeletePassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-input border border-border rounded-xl focus:outline-none focus:ring-2 focus:ring-destructive text-foreground text-sm"
                  placeholder="Ingresa tu contraseña"
                  disabled={isDeleting}
                />
              </div>
            )}
            {deleteError && <p className="-mt-3 mb-4 text-xs text-destructive">{deleteError}</p>}

            <div className="flex gap-3 justify-end">
              <button
                type="button"
                onClick={() => {
                  setShowDeleteModal(false);
                  setDeletePassword("");
                  setDeleteError("");
                }}
                disabled={isDeleting}
                className="px-4 py-2 bg-secondary text-secondary-foreground rounded-xl hover:bg-slate-700 text-sm font-medium transition-colors"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleDeleteAccount}
                disabled={isDeleting}
                className="px-4 py-2 bg-destructive text-destructive-foreground rounded-xl hover:bg-red-600 text-sm font-semibold transition-colors disabled:opacity-50"
              >
                {isDeleting ? "Eliminando..." : "Eliminar Cuenta"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
