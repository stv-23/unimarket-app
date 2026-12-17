"use client";

import Link from "next/link";
import Image from "next/image";
import type { Product } from "@/lib/types";
import { formatCurrency } from "@/lib/utils/format";
import { useFavorites } from "@/components/providers/FavoritesProvider";
import Avatar from "./ui/Avatar";
import Badge from "./ui/Badge";
import { IconHeart } from "./ui/Icons";

export default function ProductCard({ product }: { product: Product }) {
  const { isFavorite, toggleFavorite } = useFavorites();
  const saved = isFavorite(product.id);

  return (
    <Link href={`/market/${product.id}`} className="group block h-full">
      <article className="h-full bg-card rounded-2xl border border-border/90 overflow-hidden flex flex-col hover:border-primary/50 hover:shadow-xl hover:shadow-blue-950/30 transition-all duration-300 hover:-translate-y-1">
        <div className="relative w-full h-52 bg-muted overflow-hidden">
          <Image
            src={product.imageUrl}
            alt={product.title}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
            className={`object-cover object-center transition-transform duration-500 group-hover:scale-105 ${
              product.isSold ? "grayscale opacity-65" : ""
            }`}
          />
          <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-slate-950/70 to-transparent pointer-events-none" />

          <div className="absolute top-3 left-3 flex items-center gap-1.5">
            <Badge
              variant="neutral"
              className="backdrop-blur-md bg-slate-950/75 border-slate-700/80 text-slate-100"
            >
              {product.category.name}
            </Badge>
          </div>

          <div className="absolute top-3 right-3 flex items-center gap-1.5">
            {product.isSold && (
              <Badge variant="danger" className="backdrop-blur-md shadow-sm">
                Vendido
              </Badge>
            )}
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                toggleFavorite(product.id);
              }}
              aria-label={saved ? "Quitar de guardados" : "Guardar producto"}
              className={`p-1.5 rounded-full backdrop-blur-md border transition-colors ${
                saved
                  ? "bg-rose-500/20 border-rose-400/50 text-rose-400"
                  : "bg-slate-950/70 border-slate-700/80 text-slate-300 hover:text-rose-400"
              }`}
            >
              <IconHeart className="w-4 h-4" filled={saved} />
            </button>
          </div>
        </div>

        <div className="p-4 flex-1 flex flex-col justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-foreground line-clamp-1 group-hover:text-primary transition-colors">
              {product.title}
            </h3>
            <p className="mt-1 text-2xl font-extrabold text-primary tracking-tight">
              {formatCurrency(product.price)}
            </p>
          </div>

          <div className="pt-3 border-t border-border/70 flex items-center gap-2.5">
            <Avatar
              name={product.seller.name}
              src={product.seller.profilePicture}
              size="sm"
            />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium text-foreground truncate">
                {product.seller.name}
              </p>
              {product.seller.university && (
                <p className="text-[11px] text-muted-foreground truncate">
                  {product.seller.university}
                </p>
              )}
            </div>
          </div>
        </div>
      </article>
    </Link>
  );
}
