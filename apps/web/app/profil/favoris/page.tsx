import type { Metadata } from "next";
import { FavoritesGrid } from "../../../components/favorites/FavoritesGrid";
import { PageTitle } from "../../../components/account/ui";
import { getFavoriteCandidates } from "../../../lib/favorite-candidates";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "My favourites" };

/** Favoris dans l'espace client (même grille que /favoris). */
export default async function AccountFavoritesPage() {
  const candidates = await getFavoriteCandidates();
  return (
    <div>
      <PageTitle title="Favourites" subtitle="The bags you saved. Most of our pieces are one of a kind: don't wait too long!" />
      <FavoritesGrid candidates={candidates} signedIn />
    </div>
  );
}
