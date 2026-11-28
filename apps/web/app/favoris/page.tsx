import type { Metadata } from "next";
import { FavoritesGrid } from "../../components/favorites/FavoritesGrid";
import { getCurrentUser } from "../../lib/auth";
import { getFavoriteCandidates } from "../../lib/favorite-candidates";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "My favourites",
  description: "The Lucky Factory bags you saved.",
};

/** Page des favoris : accessible sans compte (favoris locaux), synchronisée si connecté. */
export default async function FavorisPage() {
  const [user, candidates] = await Promise.all([getCurrentUser(), getFavoriteCandidates()]);
  return (
    <main className="mx-auto max-w-7xl px-5 pb-24 pt-14 text-ivoire md:pt-20">
      <header className="mb-10">
        <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-lilas">Wishlist</p>
        <h1 className="mt-3 font-display text-4xl font-bold italic tracking-tight md:text-6xl">My favourites</h1>
      </header>
      <FavoritesGrid candidates={candidates} signedIn={Boolean(user)} />
    </main>
  );
}
