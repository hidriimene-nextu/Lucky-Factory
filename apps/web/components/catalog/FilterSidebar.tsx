import type { ReactNode } from "react";
import type { Material } from "@lf/core/schemas";
import type { CatalogCategory } from "./viewModel";
import type { CatalogQuery, FacetCount } from "./filters";
import { withParam } from "./url";

export interface FilterSidebarProps {
  query: CatalogQuery;
  searchParams: Record<string, string | string[] | undefined>;
  totalCount: number;
  categories: FacetCount<CatalogCategory>[];
  materials: FacetCount<Material>[];
  colors: FacetCount<string>[];
  prices: FacetCount<string>[];
}

interface OptionProps {
  href: string;
  checked: boolean;
  label: string;
  count: number;
}

/** A single checkbox-styled filter option, wrapped in a link so it's navigable with no client JS. */
function Option({ href, checked, label, count }: OptionProps) {
  return (
    <a
      href={href}
      aria-current={checked ? "true" : undefined}
      className="flex items-center gap-2 py-1 text-sm text-ivoire/70 hover:text-ivoire"
    >
      <input type="checkbox" checked={checked} readOnly tabIndex={-1} className="h-4 w-4 accent-lilas" />
      <span>
        {label} ({count}){" "}
      </span>
    </a>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="border-t border-ivoire/15 py-5 first:border-t-0 first:pt-0">
      <legend className="mb-3 text-sm font-semibold uppercase tracking-[0.1em] text-ivoire">{title}</legend>
      <div className="flex flex-col gap-1">{children}</div>
    </fieldset>
  );
}

/** Left-hand catalog filters: Category, Material, Color, Price (per mockup screen 02). */
export function FilterSidebar({
  query,
  searchParams,
  totalCount,
  categories,
  materials,
  colors,
  prices,
}: FilterSidebarProps) {
  return (
    <aside className="w-full shrink-0 md:w-56" aria-label="Filter products">
      <Group title="Category">
        <Option
          href={withParam(searchParams, "category", undefined)}
          checked={!query.category}
          label="All bags"
          count={totalCount}
        />
        {categories.map((c) => (
          <Option
            key={c.value}
            href={withParam(searchParams, "category", c.value)}
            checked={query.category === c.value}
            label={c.label}
            count={c.count}
          />
        ))}
      </Group>

      <Group title="Material">
        {materials.map((m) => (
          <Option
            key={m.value}
            href={withParam(searchParams, "material", m.value)}
            checked={query.material === m.value}
            label={m.label}
            count={m.count}
          />
        ))}
      </Group>

      <Group title="Color">
        {colors.map((c) => (
          <Option
            key={c.value}
            href={withParam(searchParams, "color", c.value)}
            checked={query.color === c.value}
            label={c.label}
            count={c.count}
          />
        ))}
      </Group>

      <Group title="Price">
        {prices.map((p) => (
          <Option
            key={p.value}
            href={withParam(searchParams, "price", p.value)}
            checked={query.price === p.value}
            label={p.label}
            count={p.count}
          />
        ))}
      </Group>
    </aside>
  );
}
