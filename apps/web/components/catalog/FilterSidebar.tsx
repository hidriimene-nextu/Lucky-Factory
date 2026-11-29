import type { ReactNode } from "react";
import { swatchStyle } from "@lf/ui/product/swatchColors";
import type { CatalogFacets, CatalogQuery, FacetCount, FilterKey } from "./filters";
import { withParam } from "./url";

export interface FilterSidebarProps {
  query: CatalogQuery;
  searchParams: Record<string, string | string[] | undefined>;
  facets: CatalogFacets;
}

interface OptionProps {
  href: string;
  checked: boolean;
  label: string;
  count: number;
}

/**
 * A single checkbox-styled filter option, wrapped in a link so it's navigable
 * with no client JS. Clicking an active option turns it off.
 */
function Option({ href, checked, label, count }: OptionProps) {
  return (
    <a
      href={href}
      aria-current={checked ? "true" : undefined}
      className="flex items-center gap-2.5 py-1 text-[13px] text-ivoire/70 hover:text-ivoire"
    >
      {/* Purely visual: the click goes to the link, so the box itself is clickable too. */}
      <input
        type="checkbox"
        checked={checked}
        readOnly
        tabIndex={-1}
        aria-hidden="true"
        className="pointer-events-none h-4 w-4 accent-lilas"
      />
      <span className="flex-1">{label}</span>
      <span className="text-ivoire/45">({count})</span>
    </a>
  );
}

/** A single color swatch dot (reproduces docs/Lucky_Factory.html's .dot filter buttons). */
function ColorDot({ href, checked, label, count }: OptionProps) {
  return (
    <a
      href={href}
      aria-current={checked ? "true" : undefined}
      title={`${label} (${count})`}
      className={
        "inline-flex h-[26px] w-[26px] shrink-0 rounded-full border-2 transition-shadow " +
        (checked ? "border-ivoire/35 shadow-[0_0_0_2px_var(--color-nuit),0_0_0_4px_var(--color-lilas)]" : "border-ivoire/35")
      }
      style={swatchStyle(label.toLowerCase())}
    >
      <input type="checkbox" checked={checked} readOnly tabIndex={-1} aria-hidden="true" className="pointer-events-none sr-only" />
      <span className="sr-only">
        {label} ({count})
      </span>
    </a>
  );
}

function Group({ title, children, row = false }: { title: string; children: ReactNode; row?: boolean }) {
  return (
    <fieldset className="border-t border-ivoire/15 py-5 first:border-t-0 first:pt-0">
      <legend className="mb-3 text-xs uppercase tracking-[0.12em] text-ivoire/50">{title}</legend>
      <div className={row ? "flex flex-wrap gap-2.5" : "flex flex-col gap-1"}>{children}</div>
    </fieldset>
  );
}

/** Options worth showing: those with results, plus the active one (so it can be turned off). */
function visible<T extends string>(list: FacetCount<T>[], active: string | undefined): FacetCount<T>[] {
  return list.filter((f) => f.count > 0 || f.value === active);
}

/**
 * Left-hand catalog filters: Material, Color, Price (only when the
 * collection spans several price tiers) and Availability. A group with fewer
 * than two choices is hidden: it wouldn't narrow anything down.
 */
export function FilterSidebar({ query, searchParams, facets }: FilterSidebarProps) {
  const href = (key: FilterKey, value: string, active: string | undefined) =>
    withParam(searchParams, key, active === value ? undefined : value);

  const groups: Array<{ key: FilterKey; title: string; items: FacetCount<string>[]; active?: string; swatch?: boolean }> = [
    { key: "material", title: "Material", items: visible(facets.materials, query.material), active: query.material },
    { key: "color", title: "Color", items: visible(facets.colors, query.color), active: query.color, swatch: true },
    { key: "price", title: "Price", items: visible(facets.prices, query.price), active: query.price },
    { key: "availability", title: "Availability", items: visible(facets.availability, query.availability), active: query.availability },
  ];

  const anyActive = Boolean(query.material || query.color || query.price || query.availability);

  return (
    <aside
      className="w-full shrink-0 rounded-[20px] border border-ivoire/15 bg-ivoire/[0.055] p-5 backdrop-blur-sm md:w-56"
      aria-label="Filter products"
    >
      {groups
        .filter((g) => g.items.length >= 2 || (g.active && g.items.length > 0))
        .map((g) => (
          <Group key={g.key} title={g.title} row={g.swatch}>
            {g.items.map((f) =>
              g.swatch ? (
                <ColorDot key={f.value} href={href(g.key, f.value, g.active)} checked={g.active === f.value} label={f.label} count={f.count} />
              ) : (
                <Option key={f.value} href={href(g.key, f.value, g.active)} checked={g.active === f.value} label={f.label} count={f.count} />
              ),
            )}
          </Group>
        ))}

      {anyActive && (
        <a
          href="/boutique"
          className="mt-1 inline-block text-left text-sm font-semibold text-lilas underline underline-offset-4 hover:text-lilas-deep"
        >
          Clear filters
        </a>
      )}
    </aside>
  );
}
