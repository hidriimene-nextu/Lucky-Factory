const ITEMS = [
  { icon: "♻", label: "Upcyclé en France" },
  { icon: "✦", label: "Livraison offerte dès 100 €" },
  { icon: "↺", label: "Retours sous 14 jours" },
];

/** Bandeau de réassurance affiché sous la fiche produit. */
export function Reassurance() {
  return (
    <ul className="mt-16 grid gap-4 border-t border-denim/15 pt-8 sm:grid-cols-3">
      {ITEMS.map((item) => (
        <li key={item.label} className="flex items-center gap-3 font-body text-sm text-denim">
          <span aria-hidden="true" className="text-lg">
            {item.icon}
          </span>
          {item.label}
        </li>
      ))}
    </ul>
  );
}
