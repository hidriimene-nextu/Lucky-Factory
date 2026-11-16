import type { MetadataRoute } from "next";
import { listProducts } from "@lf/db/catalog";

// Rendu à la demande : le build ne doit pas dépendre de la base de données.
export const dynamic = "force-dynamic";

/** Pages publiques statiques (jamais /admin ni /api). */
const STATIC_PATHS = [
  "/",
  "/boutique",
  "/personnaliser",
  "/notre-histoire",
  "/engagements",
  "/cgv",
  "/mentions-legales",
] as const;

/** Plan du site : pages statiques + une fiche par produit du catalogue. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/+$/, "");
  const now = new Date();

  const pages: MetadataRoute.Sitemap = STATIC_PATHS.map((path) => ({
    url: path === "/" ? `${base}/` : `${base}${path}`,
    lastModified: now,
  }));

  const products = await listProducts();
  const fiches: MetadataRoute.Sitemap = products.map((p) => ({
    url: `${base}/boutique/${p.slug}`,
    lastModified: p.createdAt ?? now,
  }));

  return [...pages, ...fiches];
}
