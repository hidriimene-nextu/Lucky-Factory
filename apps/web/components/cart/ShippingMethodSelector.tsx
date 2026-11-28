/**
 * Standard / Express shipping method selector (screen 06 "Payment" of the UX
 * mockup). Prices always come from the real pricing logic in
 * `@lf/core/pricing` — never hardcoded.
 */
import type { ShippingMethod } from "@lf/core/schemas";
import { shippingCost } from "@lf/core/pricing";
import { formatPrice } from "@lf/ui/product/format";
import { cx } from "@lf/ui/components/cx";

export interface ShippingMethodSelectorProps {
  country: string;
  subtotal: number;
  value: ShippingMethod;
  onChange: (method: ShippingMethod) => void;
}

const OPTIONS: ReadonlyArray<{ method: ShippingMethod; label: string; hint: string }> = [
  { method: "standard", label: "Standard", hint: "tracked delivery" },
  { method: "express", label: "Express", hint: "faster carrier once shipped" },
];

export function ShippingMethodSelector({ country, subtotal, value, onChange }: ShippingMethodSelectorProps) {
  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="mb-1 text-xs font-medium uppercase tracking-[0.14em] text-denim/80">
        Shipping method
      </legend>
      {OPTIONS.map((opt) => {
        const price = shippingCost(country || "FR", subtotal, opt.method);
        const checked = value === opt.method;
        return (
          <label
            key={opt.method}
            className={cx(
              "flex cursor-pointer items-center justify-between gap-4 rounded-2xl border px-4 py-3 text-sm transition-colors duration-200",
              checked ? "border-lilas-deep bg-lilas/25" : "border-argent bg-white hover:border-lilas",
            )}
          >
            <span className="flex items-center gap-3">
              <input
                type="radio"
                name="shippingMethod"
                value={opt.method}
                checked={checked}
                onChange={() => onChange(opt.method)}
                className="h-4 w-4 accent-denim"
              />
              <span>
                <span className="font-medium text-denim">{opt.label}</span>{" "}
                <span className="text-denim/60">({opt.hint})</span>
              </span>
            </span>
            <span className="font-semibold tabular-nums text-denim">{formatPrice(price)}</span>
          </label>
        );
      })}
      <p className="px-1 text-xs leading-relaxed text-denim/60">
        Every bag is handmade in our workshop, so we don&apos;t give a fixed shipping date: your bag ships as soon
        as it&apos;s ready, and we e-mail you at each step.
      </p>
    </fieldset>
  );
}

export default ShippingMethodSelector;
