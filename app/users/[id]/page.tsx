import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import ProductCard from "@/components/ProductCard";
import Avatar from "@/components/ui/Avatar";
import Badge from "@/components/ui/Badge";
import ContactSellerButton from "@/components/users/ContactSellerButton";
import { IconArrowLeft, IconGraduationCap } from "@/components/ui/Icons";
import { getPublicSellerProfile } from "@/lib/services/user.service";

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
  const sellerId = parseId(id);
  if (!sellerId) return { title: "Perfil no encontrado" };

  try {
    const seller = await getPublicSellerProfile(sellerId);
    return {
      title: `${seller.name} — Vendedor`,
      description:
        seller.bio || `Publicaciones de ${seller.name} en UniMarket.`,
    };
  } catch {
    return { title: "Perfil no encontrado" };
  }
}

export default async function PublicSellerPage({ params }: PageProps) {
  const { id } = await params;
  const sellerId = parseId(id);
  if (!sellerId) notFound();

  let profile;
  try {
    profile = await getPublicSellerProfile(sellerId);
  } catch {
    notFound();
  }

  const activeProducts = profile.products
    .filter((p) => !p.isSold)
    .map((p) => ({
      ...p,
      createdAt: p.createdAt instanceof Date ? p.createdAt.toISOString() : String(p.createdAt),
    }));

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 min-h-[calc(100vh-64px)] space-y-8">
      <Link
        href="/market"
        className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
      >
        <IconArrowLeft className="w-4 h-4" />
        Volver al Mercado
      </Link>

      <section className="bg-card border border-border rounded-2xl p-6 sm:p-8 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-start sm:items-center gap-4">
          <Avatar name={profile.name} src={profile.profilePicture} size="lg" />
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl sm:text-3xl font-extrabold text-foreground">
                {profile.name}
              </h1>
              <Badge variant="primary">Estudiante</Badge>
            </div>

            {profile.university && (
              <p className="mt-1.5 inline-flex items-center gap-1.5 text-sm text-primary font-medium">
                <IconGraduationCap className="w-4 h-4" />
                {profile.university}
              </p>
            )}

            {profile.bio && (
              <p className="mt-2 text-sm text-muted-foreground max-w-2xl whitespace-pre-line">
                {profile.bio}
              </p>
            )}

            <div className="mt-3 flex flex-wrap gap-3 text-xs text-muted-foreground">
              <span>
                <strong className="text-foreground">{profile.activeCount}</strong> activos
              </span>
              <span>·</span>
              <span>
                <strong className="text-emerald-400">{profile.soldCount}</strong> vendidos
              </span>
            </div>
          </div>
        </div>

        <ContactSellerButton sellerId={profile.id} />
      </section>

      <section>
        <h2 className="text-xl font-bold text-foreground mb-5 flex items-center gap-2.5">
          <span className="w-1.5 h-6 bg-primary rounded-full" />
          Publicaciones activas ({activeProducts.length})
        </h2>

        {activeProducts.length === 0 ? (
          <div className="bg-card border border-border rounded-2xl p-10 text-center text-sm text-muted-foreground">
            Este usuario no tiene productos disponibles en este momento.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {activeProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
