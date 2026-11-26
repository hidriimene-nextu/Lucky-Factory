import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getProductBySlug } from "@lf/db/catalog";
import { PriceTag } from "@lf/ui/product/PriceTag";
import { Reveal } from "@lf/ui/motion/Reveal";
import { getImage } from "../../../lib/images";
import { ProductActions } from "../../../components/product/ProductActions";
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

  const images = product.imageKeys.map((key) => ({
    src: getImage(key).src,
    alt: product.name,
  }));

  return (
    <main className="mx-auto max-w-6xl px-6 py-12 lg:py-20">
      <div className="grid gap-12 lg:grid-cols-2">
        <ProductGallery images={images} productName={product.name} />

        <Reveal className="flex flex-col gap-6">
          <h1 className="font-display text-4xl italic font-bold leading-tight text-ivoire lg:text-5xl">
            {product.name}
          </h1>

          <PriceTag cents={product.price} className="text-2xl" />

          <p className="font-body text-base leading-relaxed text-ivoire/80">{product.description}</p>

          <ProductActions product={product} />
        </Reveal>
      </div>

      <div className="mt-16 border-t border-ivoire/15 pt-8">
        <TrustBadges />
      </div>
    </main>
  );
}
