import type { ReactNode } from "react";
import type { Material } from "@lf/core/schemas";
import { swatchStyle } from "@lf/ui/product/swatchColors";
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
      className="flex items-center gap-2.5 py-1 text-[13px] text-ivoire/70 hover:text-ivoire"
    >
      <input type="checkbox" checked={checked} readOnly tabIndex={-1} className="h-4 w-4 accent-lilas" />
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
      <input type="checkbox" checked={checked} readOnly tabIndex={-1} className="sr-only" />
      <span className="sr-only">
        {label} ({count})
      </span>
    </a>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="border-t border-ivoire/15 py-5 first:border-t-0 first:pt-0">
      <legend className="mb-3 text-xs uppercase tracking-[0.12em] text-ivoire/50">{title}</legend>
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
    <aside
      className="w-full shrink-0 rounded-[20px] border border-ivoire/15 bg-ivoire/[0.055] p-5 backdrop-blur-sm md:w-56"
      aria-label="Filter products"
    >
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

      <fieldset className="border-t border-ivoire/15 py-5">
        <legend className="mb-3 text-xs uppercase tracking-[0.12em] text-ivoire/50">Color</legend>
        <div className="flex flex-wrap gap-2.5">
          {colors.map((c) => (
            <ColorDot
              key={c.value}
              href={withParam(searchParams, "color", c.value)}
              checked={query.color === c.value}
              label={c.label}
              count={c.count}
            />
          ))}
        </div>
      </fieldset>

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

      {(query.category || query.material || query.color || query.price) && (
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
