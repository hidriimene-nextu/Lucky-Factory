import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getBagModelById, getFabricById, getProductBySlug, listProducts } from "@lf/db/catalog";
import { PriceTag } from "@lf/ui/product/PriceTag";
import { ProductCard } from "@lf/ui/product/ProductCard";
import { Reveal } from "@lf/ui/motion/Reveal";
import { getImage } from "../../../lib/images";
import { ProductActions } from "../../../components/product/ProductActions";
import { ProductDetails } from "../../../components/product/ProductDetails";
import { ProductGallery } from "../../../components/product/ProductGallery";
import { TrustBadges } from "../../../components/product/TrustBadges";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ slug: string }>;
}

/** First sentence of a text (up to the first . ! ? followed by a space or the end). */
function firstSentence(text: string): string {
  const trimmed = text.trim();
  const match = trimmed.match(/^.*?[.!?…](?=\s|$)/s);
  return (match ? match[0] : trimmed).trim();
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) return { title: "Product not found" };
  return { title: product.name, description: firstSentence(product.description) };
}

export default async function ProductPage({ params }: PageProps) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) notFound();

  const [model, fabric, catalog] = await Promise.all([
    getBagModelById(product.bagModelId).catch(() => null),
    getFabricById(product.fabricId).catch(() => null),
    listProducts().catch(() => []),
  ]);

  const images = product.imageKeys.map((key) => ({
    src: getImage(key).src,
    alt: product.name,
  }));

  // « You may also like » : même modèle ou même matière d'abord, en stock d'abord.
  const related = catalog
    .filter((p) => p.id !== product.id)
    .map((p) => ({
      p,
      score:
        (p.bagModelId === product.bagModelId ? 2 : 0) + (p.material === product.material ? 1 : 0) + (p.stock > 0 ? 1 : 0),
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map(({ p }) => p);

  const soldOut = product.stock <= 0;

  return (
    <main className="mx-auto max-w-6xl px-5 py-10 sm:px-6 lg:py-20">
      <div className="grid gap-10 lg:grid-cols-2 lg:gap-12">
        <ProductGallery images={images} productName={product.name} />

        <Reveal className="flex flex-col gap-6">
          <div className="flex flex-col gap-3">
            {product.isUnique && (
              <p className="inline-flex w-fit items-center gap-2 rounded-full border border-lilas/40 bg-lilas/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-lilas">
                <span aria-hidden="true">✦</span> One of a kind
              </p>
            )}
            <h1 className="font-display text-4xl italic font-bold leading-tight text-ivoire lg:text-5xl">
              {product.name}
            </h1>
          </div>

          <PriceTag cents={product.price} className="text-2xl" />

          <p className="font-body text-base leading-relaxed text-ivoire/80">{product.description}</p>

          <ProductActions product={product} />

          {!soldOut && product.isUnique && (
            <p className="text-xs text-ivoire/55">Only one exists: once it&apos;s gone, it&apos;s gone.</p>
          )}
          {soldOut && (
            <p className="text-sm text-ivoire/70">
              This piece has found its owner. Love the style?{" "}
              <a href="/personnaliser" className="font-semibold text-lilas underline underline-offset-4">
                Create your own from one of your garments
              </a>
              .
            </p>
          )}

          <ProductDetails product={product} model={model} fabric={fabric} />
        </Reveal>
      </div>

      {product.story && (
        <section
          aria-labelledby="story-title"
          className="relative mt-16 overflow-hidden rounded-[2rem] bg-denim px-6 py-10 md:px-12 md:py-14"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/charm-fleur.webp" alt="" aria-hidden="true" className="pointer-events-none absolute -right-4 -top-4 w-24 opacity-90 md:w-32" />
          <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-lilas">Its previous life</p>
          <h2 id="story-title" className="mt-3 font-display text-2xl font-bold italic md:text-3xl">
            The story of the garment
          </h2>
          <p className="relative mt-4 max-w-2xl text-base leading-relaxed text-ivoire/85 md:text-lg">{product.story}</p>
          {fabric?.origin && (
            <p className="mt-5 text-xs uppercase tracking-[0.14em] text-ivoire/55">Found at: {fabric.origin}</p>
          )}
        </section>
      )}

      <div className="mt-12 border-t border-ivoire/15 pt-8">
        <TrustBadges />
      </div>

      {related.length > 0 && (
        <section aria-labelledby="related-title" className="mt-16">
          <h2 id="related-title" className="mb-6 font-display text-2xl font-bold italic md:text-3xl">
            You may also like
          </h2>
          <ul className="grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-3">
            {related.map((p) => (
              <li key={p.id}>
                <ProductCard product={p} imageSrc={getImage(p.slug).src} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
