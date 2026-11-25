import type { CSSProperties } from "react";
import type { Fabric, Product } from "@lf/core/schemas";
import { MATERIAL_LABELS } from "@lf/ui/product/format";
import { cx } from "@lf/ui/components/cx";

/** A sibling product (same bag model) together with its fabric. */
export interface SiblingWithFabric {
  product: Product;
  fabric: Fabric | null;
}

export interface VariantPickerProps {
  /** The product currently shown on the page. */
  current: Product;
  currentFabric: Fabric | null;
  /** All products sharing `current.bagModelId`, current product included. */
  siblings: SiblingWithFabric[];
  className?: string;
}

function capitalize(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

/** Pale, readable swatch colors for the fabric colors seen in the catalogue. */
const SWATCH_COLORS: Record<string, string> = {
  indigo: "#2f3f73",
  "glacier blue": "#a9cfe3",
  black: "#1c1c1f",
  burgundy: "#6d1b2c",
  silver: "#c6c6cd",
  lilac: "#c6b5e5",
  camel: "#b98a52",
  ecru: "#ece4d3",
  "powder pink": "#eccfd6",
  cream: "#f3ecd9",
  multicolour: "linear-gradient(135deg,#c6b5e5,#a9cfe3,#eccfd6)",
};

function swatchStyle(color: string): CSSProperties {
  const value = SWATCH_COLORS[color] ?? "#d9d9dd";
  return value.startsWith("linear-gradient") ? { backgroundImage: value } : { backgroundColor: value };
}

/**
 * Mockup screen 03: a "Material" pill row (current material highlighted) and
 * a "Color – <Name>" round-swatch row, both built from sibling products that
 * share the same bag model. Other pills/swatches link to their own product.
 */
export function VariantPicker({ current, currentFabric, siblings, className }: VariantPickerProps) {
  const materials = [...new Map(siblings.map((s) => [s.product.material, s])).values()];
  const colors = [...new Map(
    siblings.filter((s) => s.fabric).map((s) => [s.fabric!.color, s]),
  ).values()];

  const colorLabel = currentFabric ? capitalize(currentFabric.color) : "";

  return (
    <div className={cx("flex flex-col gap-5", className)}>
      <div role="group" aria-label="Material" className="flex flex-col gap-2">
        <span className="font-body text-xs font-semibold uppercase tracking-[0.14em] text-ivoire/70">
          Material
        </span>
        <div className="flex flex-wrap gap-2">
          {materials.map(({ product: sibling }) => {
            const label = MATERIAL_LABELS[sibling.material];
            const isActive = sibling.material === current.material;
            return isActive ? (
              <span
                key={sibling.material}
                aria-current="true"
                className="rounded-full bg-lilas-deep px-4 py-2 font-body text-xs font-semibold uppercase tracking-[0.1em] text-ivoire"
              >
                {label}
              </span>
            ) : (
              <a
                key={sibling.material}
                href={`/boutique/${sibling.slug}`}
                className="rounded-full border border-ivoire/25 px-4 py-2 font-body text-xs font-semibold uppercase tracking-[0.1em] text-ivoire/80 transition hover:border-ivoire"
              >
                {label}
              </a>
            );
          })}
        </div>
      </div>

      <div role="group" aria-label={`Color – ${colorLabel}`} className="flex flex-col gap-2">
        <span className="font-body text-xs font-semibold uppercase tracking-[0.14em] text-ivoire/70">
          Color – {colorLabel}
        </span>
        <div className="flex flex-wrap gap-3">
          {colors.map(({ product: sibling, fabric }) => {
            const color = fabric!.color;
            const isActive = currentFabric ? color === currentFabric.color : false;
            return isActive ? (
              <button
                key={color}
                type="button"
                aria-current="true"
                aria-label={`Color: ${capitalize(color)} (current)`}
                style={swatchStyle(color)}
                className="h-8 w-8 rounded-full bg-cover ring-2 ring-lilas ring-offset-2 ring-offset-nuit"
              />
            ) : (
              <a
                key={color}
                href={`/boutique/${sibling.slug}`}
                aria-label={`Color: ${capitalize(color)}`}
                style={swatchStyle(color)}
                className="h-8 w-8 rounded-full bg-cover border border-ivoire/20 transition hover:scale-105"
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}
