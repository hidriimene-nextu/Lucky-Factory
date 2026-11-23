export interface CatalogHeaderProps {
  count: number;
}

/** "Bags" title (italic + bold, per mockup screen 02) and the live product count. */
export function CatalogHeader({ count }: CatalogHeaderProps) {
  return (
    <div className="flex flex-wrap items-baseline gap-3">
      <h1 className="font-display text-4xl italic font-bold text-ivoire sm:text-5xl">Bags</h1>
      <p className="text-sm text-ivoire/70" aria-live="polite">
        {" "}
        {count} {count === 1 ? "product" : "products"}{" "}
      </p>
    </div>
  );
}
