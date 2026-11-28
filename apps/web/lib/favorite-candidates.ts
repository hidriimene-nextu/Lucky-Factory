import { listProducts } from "@lf/db/catalog";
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
