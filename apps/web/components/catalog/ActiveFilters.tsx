import type { FilterKey } from "./filters";
import { withParam } from "./url";

export interface ActiveFiltersProps {
  filters: Array<{ key: FilterKey; label: string }>;
  searchParams: Record<string, string | string[] | undefined>;
}

/** Removable chips for the active filters, shown above the product grid. */
export function ActiveFilters({ filters, searchParams }: ActiveFiltersProps) {
  if (filters.length === 0) return null;
  const sort = Array.isArray(searchParams.sort) ? searchParams.sort[0] : searchParams.sort;
  return (
    <div className="mb-5 flex flex-wrap items-center gap-2" aria-label="Active filters">
      {filters.map((f) => (
        <a
          key={f.key}
          href={withParam(searchParams, f.key, undefined)}
          aria-label={`Remove filter ${f.label}`}
          className="inline-flex items-center gap-1.5 rounded-full border border-lilas/40 bg-lilas/15 px-3 py-1.5 text-xs font-medium text-ivoire transition-colors hover:bg-lilas/25"
        >
          {f.label}
          <span aria-hidden="true" className="text-ivoire/60">×</span>
        </a>
      ))}
      <a href={sort ? `/boutique?sort=${encodeURIComponent(sort)}` : "/boutique"} className="px-2 text-xs font-semibold text-lilas underline underline-offset-4">
        Clear all
      </a>
    </div>
  );
}
