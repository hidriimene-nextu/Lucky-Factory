"use client";

import { useFavorites } from "@lf/ui/favorites/use-favorites";

/** Nombre de favoris (lu côté client : localStorage + compte). */
export function FavoritesCount() {
  const { count, ready } = useFavorites();
  return <>{ready ? count : "–"}</>;
}
