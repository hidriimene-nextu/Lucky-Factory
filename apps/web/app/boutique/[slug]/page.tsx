import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getBagModelById, getFabricById, getProductBySlug } from "@lf/db/catalog";
import { Badge } from "@lf/ui/components/Badge";
import { MATERIAL_LABELS } from "@lf/ui/product/format";
import { PriceTag } from "@lf/ui/product/PriceTag";
import { Reveal } from "@lf/ui/motion/Reveal";
import { getImage } from "../../../lib/images";
import { AddToCartButton } from "../../../components/product/AddToCartButton";
import { ProductGallery } from "../../../components/product/ProductGallery";
import { Reassurance } from "../../../components/product/Reassurance";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ slug: string }>;
}

/** Première phrase d'un texte (jusqu'au premier . ! ? suivi d'un espace ou de la fin). */
function firstSentence(text: string): string {
  const trimmed = text.trim();
  const match = trimmed.match(/^.*?[.!?…](?=\s|$)/s);
  return (match ? match[0] : trimmed).trim();
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) return { title: "Produit introuvable" };
  return { title: product.name, description: firstSentence(product.description) };
}

export default async function ProductPage({ params }: PageProps) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) notFound();

  const [fabric, model] = await Promise.all([
    getFabricById(product.fabricId),
    getBagModelById(product.bagModelId),
  ]);

  const images = product.imageKeys.map((key, i) => ({
    src: getImage(key).src,
    alt: `${product.name} — vue ${i + 1}`,
  }));

  return (
    <main className="mx-auto max-w-6xl px-6 py-12 lg:py-20">
      <div className="grid gap-12 lg:grid-cols-2">
        <ProductGallery images={images} />

        <Reveal className="flex flex-col gap-6">
          {product.badges.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {product.badges.map((b) => (
                <Badge key={b} kind={b} />
              ))}
            </div>
          )}

          <h1 className="font-display text-4xl leading-tight text-denim lg:text-5xl">
            {product.name}
          </h1>

          <div className="flex flex-wrap items-center gap-4">
            <PriceTag cents={product.price} className="text-2xl" />
            <span className="font-body text-sm uppercase tracking-[0.18em] text-denim/70">
              {MATERIAL_LABELS[product.material]}
            </span>
            {product.isUnique && (
              <span className="rounded-full border border-denim px-3 py-1 font-body text-xs font-semibold text-denim">
                Pièce unique
              </span>
            )}
          </div>

          <p className="font-body text-base leading-relaxed text-denim/90">{product.story}</p>

          {fabric && (
            <section className="rounded-2xl bg-lilas/20 p-5">
              <h2 className="font-display text-xl text-denim">L&apos;histoire du tissu</h2>
              <p className="mt-2 font-body text-sm leading-relaxed text-denim/90">{fabric.story}</p>
              {fabric.origin && (
                <p className="mt-2 font-body text-sm text-denim/70">
                  Origine : <span>{fabric.origin}</span>
                </p>
              )}
            </section>
          )}

          {model && (
            <section className="rounded-2xl bg-poudre/20 p-5">
              <h2 className="font-display text-xl text-denim">Le modèle</h2>
              <p className="mt-2 font-body text-sm text-denim/90">{model.name}</p>
              <p className="mt-1 font-body text-sm tabular-nums text-denim/70">
                {`${model.sizeCm.w} × ${model.sizeCm.h} × ${model.sizeCm.d} cm`} (L × H × P)
              </p>
            </section>
          )}

          <AddToCartButton product={product} />
        </Reveal>
      </div>

      <Reassurance />
    </main>
  );
}
