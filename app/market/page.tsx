"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import ProductCard from "@/components/ProductCard";
import { useFavorites } from "@/components/providers/FavoritesProvider";
import { useDebouncedValue } from "@/lib/useDebouncedValue";
import type { Category, Product } from "@/lib/types";
import {
  IconHeart,
  IconPlusCircle,
  IconSearch,
  IconShoppingBag,
  IconX,
} from "@/components/ui/Icons";

export default function MarketPage() {
  const { favoriteIds, isFavorite } = useFavorites();

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [searchInput, setSearchInput] = useState("");
  const debouncedSearch = useDebouncedValue(searchInput, 350);
  const isSearchPending = searchInput.trim() !== debouncedSearch.trim();
  const [selectedCategory, setSelectedCategory] = useState("");
  const [statusFilter, setStatusFilter] = useState<"available" | "all">("available");
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [sort, setSort] = useState<"newest" | "price_asc" | "price_desc">("newest");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/categories")
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => setCategories(Array.isArray(data) ? data : []))
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    if (isSearchPending) return;

    const controller = new AbortController();
    let active = true;

    const fetchProducts = async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams({
          page: String(onlyFavorites ? 1 : page),
          limit: String(onlyFavorites ? 48 : 12),
          sort,
          status: statusFilter,
        });
        const term = debouncedSearch.trim();
        if (term) params.set("search", term);
        if (selectedCategory) params.set("categoryId", selectedCategory);

        const res = await fetch(`/api/products?${params.toString()}`, {
          signal: controller.signal,
        });
        if (!active) return;
        if (res.ok) {
          const data = await res.json();
          if (!active) return;
          setProducts(data.products ?? []);
          setTotalPages(data.metadata?.totalPages ?? 1);
          setTotalItems(data.metadata?.total ?? 0);
        }
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          console.error("Error fetching products:", err);
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchProducts();
    return () => {
      active = false;
      controller.abort();
    };
  }, [
    debouncedSearch,
    isSearchPending,
    selectedCategory,
    statusFilter,
    sort,
    page,
    onlyFavorites,
  ]);

  const handleFilterChange = (updater: () => void) => {
    updater();
    setPage(1);
  };

  const handleSearchChange = (value: string) => {
    setSearchInput(value);
    setPage(1);
  };

  const displayedProducts = onlyFavorites
    ? products.filter((p) => isFavorite(p.id))
    : products;

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 min-h-[calc(100vh-64px)]">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-3xl font-extrabold text-foreground tracking-tight">
            Mercado Universitario
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            {loading
              ? "Cargando publicaciones..."
              : onlyFavorites
                ? `${displayedProducts.length} producto${displayedProducts.length === 1 ? "" : "s"} guardado${displayedProducts.length === 1 ? "" : "s"}`
                : `${totalItems} producto${totalItems === 1 ? "" : "s"} encontrado${totalItems === 1 ? "" : "s"}`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start md:self-auto">
          <button
            type="button"
            onClick={() => handleFilterChange(() => setOnlyFavorites((prev) => !prev))}
            className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-semibold border transition-colors ${
              onlyFavorites
                ? "bg-rose-500/15 border-rose-500/40 text-rose-300"
                : "bg-card border-border text-muted-foreground hover:text-foreground"
            }`}
          >
            <IconHeart className="w-4 h-4" filled={onlyFavorites} />
            Guardados ({favoriteIds.length})
          </button>

          <Link
            href="/market/create"
            className="inline-flex items-center justify-center gap-2 bg-primary text-primary-foreground px-4 py-2.5 rounded-xl text-sm font-semibold hover:bg-blue-600 transition-colors shadow-lg shadow-blue-950/40"
          >
            <IconPlusCircle className="w-4 h-4" />
            Publicar producto
          </Link>
        </div>
      </div>

      <div className="bg-card border border-border rounded-2xl p-4 mb-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative">
          <IconSearch className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            inputMode="search"
            enterKeyHint="search"
            autoComplete="off"
            placeholder="Buscar libros, laptops, tutorías..."
            value={searchInput}
            onChange={(e) => handleSearchChange(e.target.value)}
            className="w-full bg-input border border-border rounded-xl pl-10 pr-9 py-2.5 text-sm text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary"
          />
          {searchInput && (
            <button
              type="button"
              onClick={() => handleSearchChange("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-1"
              aria-label="Limpiar búsqueda"
            >
              <IconX className="w-4 h-4" />
            </button>
          )}
        </div>

        <select
          value={selectedCategory}
          onChange={(e) => handleFilterChange(() => setSelectedCategory(e.target.value))}
          aria-label="Filtrar por categoría"
          className="bg-input border border-border rounded-xl px-3.5 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
        >
          <option value="">Todas las categorías</option>
          {categories.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {cat.name}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) =>
            handleFilterChange(() => setStatusFilter(e.target.value as "available" | "all"))
          }
          aria-label="Filtrar por disponibilidad"
          className="bg-input border border-border rounded-xl px-3.5 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
        >
          <option value="available">Solo disponibles</option>
          <option value="all">Todos (incl. vendidos)</option>
        </select>

        <select
          value={sort}
          onChange={(e) =>
            handleFilterChange(() =>
              setSort(e.target.value as "newest" | "price_asc" | "price_desc")
            )
          }
          aria-label="Ordenar productos"
          className="bg-input border border-border rounded-xl px-3.5 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
        >
          <option value="newest">Más recientes</option>
          <option value="price_asc">Precio: menor a mayor</option>
          <option value="price_desc">Precio: mayor a menor</option>
        </select>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {Array.from({ length: 8 }).map((_, idx) => (
            <div
              key={idx}
              className="bg-card border border-border rounded-2xl overflow-hidden h-80 animate-pulse"
            >
              <div className="h-52 bg-muted" />
              <div className="p-4 space-y-3">
                <div className="h-4 bg-muted rounded w-3/4" />
                <div className="h-6 bg-muted rounded w-1/3" />
              </div>
            </div>
          ))}
        </div>
      ) : displayedProducts.length > 0 ? (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {displayedProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>

          {!onlyFavorites && totalPages > 1 && (
            <div className="flex justify-center items-center mt-12 gap-3">
              <button
                type="button"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1}
                className="px-4 py-2 bg-card border border-border rounded-xl text-sm font-medium text-foreground disabled:opacity-40 hover:bg-muted transition-colors"
              >
                Anterior
              </button>
              <span className="text-sm text-muted-foreground px-3">
                Página <strong className="text-foreground">{page}</strong> de{" "}
                <strong className="text-foreground">{totalPages}</strong>
              </span>
              <button
                type="button"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages}
                className="px-4 py-2 bg-card border border-border rounded-xl text-sm font-medium text-foreground disabled:opacity-40 hover:bg-muted transition-colors"
              >
                Siguiente
              </button>
            </div>
          )}
        </>
      ) : (
        <div className="bg-card border border-border rounded-2xl p-12 text-center max-w-lg mx-auto my-8">
          <div className="w-14 h-14 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary mx-auto mb-4">
            <IconShoppingBag className="w-7 h-7" />
          </div>
          <h2 className="text-lg font-bold text-foreground">
            {onlyFavorites ? "No tienes productos guardados" : "No se encontraron productos"}
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            {onlyFavorites
              ? "Toca el ícono de corazón en cualquier publicación para guardarla aquí."
              : "Prueba cambiando los filtros de búsqueda o sé el primero en publicar en esta categoría."}
          </p>
          <div className="mt-6 flex justify-center gap-3">
            {(searchInput || selectedCategory || onlyFavorites) && (
              <button
                type="button"
                onClick={() =>
                  handleFilterChange(() => {
                    setSearchInput("");
                    setSelectedCategory("");
                    setOnlyFavorites(false);
                  })
                }
                className="px-4 py-2 bg-secondary text-secondary-foreground rounded-xl text-sm font-medium hover:bg-slate-700 transition-colors"
              >
                Ver todo el mercado
              </button>
            )}
            <Link
              href="/market/create"
              className="px-4 py-2 bg-primary text-primary-foreground rounded-xl text-sm font-semibold hover:bg-blue-600 transition-colors"
            >
              Publicar ahora
            </Link>
          </div>
        </div>
      )}
    </main>
  );
}
