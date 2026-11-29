import { listProducts } from "@lf/db/catalog";
import { listCustomizationRequests } from "@lf/db/customizations";
import type { FavoriteCandidate } from "../components/favorites/FavoritesGrid";
import { getImage } from "./images";

/** Catalogue complet préparé pour la grille des favoris (image résolue côté serveur). */
export async function getFavoriteCandidates(): Promise<FavoriteCandidate[]> {
  const products = await listProducts();
  return products.map((product) => ({ product, imageSrc: getImage(product.slug).src }));
}

/** Image de chaque produit, indexée par identifiant (vignettes des commandes). */
export async function getProductImagesById(): Promise<Record<string, string>> {
  const products = await listProducts();
  return Object.fromEntries(products.map((p) => [p.id, getImage(p.slug).src]));
}

/**
 * Vignettes et liens des articles des commandes d'un compte, indexés par
 * identifiant de produit OU de personnalisation : la photo du sac (et sa
 * fiche), ou l'aperçu du sac personnalisé (et sa page de création).
 */
export async function getOrderLineVisuals(
  userId: string,
): Promise<{ images: Record<string, string>; links: Record<string, string> }> {
  const [products, creations] = await Promise.all([
    listProducts().catch(() => []),
    listCustomizationRequests({ userId }).catch(() => []),
  ]);
  const images: Record<string, string> = {};
  const links: Record<string, string> = {};
  for (const p of products) {
    images[p.id] = getImage(p.slug).src;
    links[p.id] = `/boutique/${p.slug}`;
  }
  for (const c of creations) {
    images[c.id] = c.previewUrl ?? c.imageUrl;
    links[c.id] = `/profil/creations/${c.id}`;
  }
  return { images, links };
}
