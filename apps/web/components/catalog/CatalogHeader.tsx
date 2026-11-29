export interface CatalogHeaderProps {
  count: number;
}

/** "Bags" title (italic + bold, per mockup screen 02) and the live product count. */
export function CatalogHeader({ count }: CatalogHeaderProps) {
  return (
    <div className="flex flex-wrap items-baseline gap-3">
      {/* Dégradé chromé découpé sur le texte : on laisse de la place sous la
          ligne (et à droite, pour l'italique), sinon le bas du « g » est coupé. */}
      <h1 className="text-chrome font-display text-4xl italic font-bold leading-[1.15] pb-[0.15em] pr-[0.1em] sm:text-5xl">Bags</h1>
      <p className="text-sm text-ivoire/60" aria-live="polite">
        {" "}
        {count} {count === 1 ? "product" : "products"}{" "}
      </p>
    </div>
  );
}
