import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ProductDetailClient from "@/components/market/ProductDetailClient";
import { getProductById } from "@/lib/services/product.service";
import { formatCurrency } from "@/lib/utils/format";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ id: string }>;
}

function parseId(raw: string): number | null {
  if (!/^\d+$/.test(raw)) return null;
  const num = Number(raw);
  return Number.isSafeInteger(num) && num > 0 ? num : null;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const productId = parseId(id);
  if (!productId) {
    return { title: "Producto no encontrado" };
  }

  try {
    const product = await getProductById(productId);
    const description =
      product.description.length > 150
        ? `${product.description.slice(0, 147)}...`
        : product.description;

    return {
      title: `${product.title} (${formatCurrency(product.price)})`,
      description,
      openGraph: {
        title: `${product.title} — ${formatCurrency(product.price)} | UniMarket`,
        description,
        images: [{ url: product.imageUrl, alt: product.title }],
        type: "website",
      },
    };
  } catch {
    return { title: "Producto no encontrado" };
  }
}

export default async function ProductDetailPage({ params }: PageProps) {
  const { id } = await params;
  const productId = parseId(id);
  if (!productId) notFound();

  let product;
  try {
    product = await getProductById(productId);
  } catch {
    notFound();
  }

  // Serialize dates safely for Client Component boundary
  const serializedProduct = {
    ...product,
    createdAt:
      product.createdAt instanceof Date
        ? product.createdAt.toISOString()
        : String(product.createdAt),
  };

  return <ProductDetailClient initialProduct={serializedProduct} />;
}
