"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import type { Category } from "@/lib/types";
import { IconArrowLeft, IconImage } from "@/components/ui/Icons";

export default function CreateProductPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    title: "",
    description: "",
    price: "",
    categoryId: "",
  });
  const [image, setImage] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>("");
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/categories")
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => setCategories(Array.isArray(data) ? data : []))
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.type)) {
      setError("Formato no soportado. Usa JPG, PNG, WEBP o GIF.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("La imagen no debe superar los 5 MB.");
      return;
    }

    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setImage(file);
    setPreviewUrl(URL.createObjectURL(file));
    setError("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!image) {
      setError("Debes subir una foto del producto.");
      return;
    }

    const priceNumber = Number(form.price);
    if (!Number.isFinite(priceNumber) || priceNumber <= 0) {
      setError("Ingresa un precio válido mayor a 0.");
      return;
    }

    setLoading(true);
    const formData = new FormData();
    formData.append("title", form.title.trim());
    formData.append("description", form.description.trim());
    formData.append("price", String(priceNumber));
    formData.append("categoryId", form.categoryId);
    formData.append("image", image);

    try {
      const res = await fetch("/api/products", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (res.ok) {
        toast.success("¡Producto publicado con éxito!");
        router.push(`/market/${data.id}`);
      } else {
        setError(data.error || "Error al crear el producto");
      }
    } catch {
      setError("Error de conexión con el servidor");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="max-w-3xl mx-auto px-4 py-10 min-h-[calc(100vh-64px)]">
      <Link
        href="/market"
        className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-6 transition-colors"
      >
        <IconArrowLeft className="w-4 h-4" />
        Volver al Mercado
      </Link>

      <div className="mb-8">
        <h1 className="text-3xl font-extrabold text-foreground tracking-tight">
          Publicar un producto
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Completa los detalles con claridad para vender más rápido dentro de tu campus.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-6 bg-card p-6 sm:p-8 rounded-2xl shadow-xl border border-border"
      >
        {error && (
          <div className="bg-destructive/10 text-destructive p-4 rounded-xl border border-destructive/30 text-sm font-medium">
            {error}
          </div>
        )}

        <div>
          <label htmlFor="title" className="block text-sm font-medium text-foreground mb-1.5">
            Título del producto
          </label>
          <input
            id="title"
            type="text"
            name="title"
            required
            minLength={3}
            maxLength={120}
            enterKeyHint="next"
            value={form.title}
            onChange={handleChange}
            className="w-full bg-input border border-border rounded-xl py-3 px-4 text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary"
            placeholder="Ej: Libro de Cálculo Stewart 8va Edición"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="price" className="block text-sm font-medium text-foreground mb-1.5">
              Precio (USD)
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-4 flex items-center text-muted-foreground text-sm">
                $
              </span>
              <input
                id="price"
                type="number"
                inputMode="decimal"
                enterKeyHint="next"
                name="price"
                required
                min="0.01"
                max="1000000"
                step="0.01"
                value={form.price}
                onChange={handleChange}
                className="w-full bg-input border border-border rounded-xl pl-8 pr-4 py-3 text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                placeholder="0.00"
              />
            </div>
          </div>

          <div>
            <label htmlFor="categoryId" className="block text-sm font-medium text-foreground mb-1.5">
              Categoría
            </label>
            <select
              id="categoryId"
              name="categoryId"
              required
              value={form.categoryId}
              onChange={handleChange}
              className="w-full bg-input border border-border rounded-xl py-3 px-4 text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
            >
              <option value="">Selecciona una categoría</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <div className="flex justify-between items-center mb-1.5">
            <label htmlFor="description" className="block text-sm font-medium text-foreground">
              Descripción
            </label>
            <span className="text-xs text-muted-foreground">{form.description.length}/2000</span>
          </div>
          <textarea
            id="description"
            name="description"
            required
            minLength={10}
            maxLength={2000}
            rows={4}
            value={form.description}
            onChange={handleChange}
            className="w-full bg-input border border-border rounded-xl py-3 px-4 text-foreground placeholder-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary"
            placeholder="Describe el estado del producto, lugar de entrega sugerido en el campus, etc."
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-foreground mb-1.5">
            Imagen del producto
          </label>
          <label
            htmlFor="product-image"
            className="flex flex-col items-center justify-center border-2 border-dashed border-border rounded-2xl p-6 cursor-pointer hover:border-primary/60 hover:bg-muted/30 transition-colors"
          >
            {previewUrl ? (
              <div className="relative w-full h-56 rounded-xl overflow-hidden">
                <Image
                  src={previewUrl}
                  alt="Vista previa del producto"
                  fill
                  unoptimized
                  className="object-contain"
                />
              </div>
            ) : (
              <div className="text-center">
                <IconImage className="w-10 h-10 text-muted-foreground mx-auto mb-2" />
                <p className="text-sm font-medium text-foreground">Haz clic para seleccionar una imagen</p>
                <p className="text-xs text-muted-foreground mt-1">JPG, PNG, WEBP o GIF (máx. 5 MB)</p>
              </div>
            )}
            <input
              id="product-image"
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              onChange={handleImageChange}
              className="hidden"
            />
          </label>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full py-3.5 px-4 rounded-xl shadow-lg shadow-blue-950/40 text-sm font-bold text-primary-foreground bg-primary hover:bg-blue-600 focus:outline-none focus:ring-2 focus:ring-primary disabled:opacity-50 disabled:cursor-not-allowed transition-all"
        >
          {loading ? "Publicando..." : "Publicar Producto"}
        </button>
      </form>
    </main>
  );
}
