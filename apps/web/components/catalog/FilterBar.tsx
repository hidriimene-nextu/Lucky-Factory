import type { Material } from "@lf/core/schemas";
import { MATERIAL_LABELS } from "@lf/ui/product/format";

export interface FilterBarProps {
  /** Matières présentes dans le catalogue, dans l'ordre d'affichage. */
  materials: readonly Material[];
  /** Matière actuellement filtrée (aucune = « Toutes »). */
  active?: Material;
}

const base =
  "inline-flex items-center rounded-full border px-4 py-2 text-xs font-medium uppercase tracking-[0.18em] transition-colors duration-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-denim";
const idle = "border-argent/60 bg-ivoire text-denim hover:border-denim hover:bg-denim/5";
const current = "border-denim bg-denim text-ivoire shadow-card";

function Pill({ href, label, isActive }: { href: string; label: string; isActive: boolean }) {
  return (
    <li>
      <a href={href} aria-current={isActive ? "page" : undefined} className={`${base} ${isActive ? current : idle}`}>
        {label}
      </a>
    </li>
  );
}

/** Barre de filtres par matière : pastilles « Toutes » + une par matière présente. */
export function FilterBar({ materials, active }: FilterBarProps) {
  return (
    <nav aria-label="Filtrer par matière">
      <ul className="flex flex-wrap gap-2">
        <Pill href="/boutique" label="Toutes" isActive={!active} />
        {materials.map((m) => (
          <Pill key={m} href={`/boutique?matiere=${m}`} label={MATERIAL_LABELS[m]} isActive={active === m} />
        ))}
      </ul>
    </nav>
  );
}
