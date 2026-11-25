/**
 * Vertical 2-step checkout progress indicator (screen 06 "Payment" of the UX
 * mockup, adapted after the cart/checkout split): "1 Shipping / 2 Payment".
 * The cart itself now lives on its own /panier page, so the checkout page
 * (/panier/commande) only covers the shipping and payment steps, with
 * "Payment" always the current step.
 */
import { cx } from "@lf/ui/components/cx";

const STEP_LABELS = ["Shipping", "Payment"] as const;

/** Index (0-based) of the step that is current on this page. */
const CURRENT_STEP_INDEX = 1;

export function CheckoutSteps() {
  return (
    <ol aria-label="Checkout steps" className="flex flex-col gap-4 font-body text-sm">
      {STEP_LABELS.map((label, i) => {
        const isCurrent = i === CURRENT_STEP_INDEX;
        const isDone = i < CURRENT_STEP_INDEX;
        return (
          <li
            key={label}
            aria-current={isCurrent ? "step" : undefined}
            className={cx(
              "flex items-center gap-3",
              isCurrent ? "text-ivoire font-semibold" : isDone ? "text-ivoire/80" : "text-ivoire/35",
            )}
          >
            <span
              aria-hidden="true"
              className={cx(
                "inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-[11px]",
                isCurrent && "border-lilas-deep bg-lilas text-denim shadow-soft",
                isDone && "border-lilas-deep bg-lilas-deep text-ivoire",
                !isCurrent && !isDone && "border-ivoire/20 bg-transparent",
              )}
            >
              {i + 1}
            </span>
            <span aria-current={isCurrent ? "step" : undefined}>{label}</span>
          </li>
        );
      })}
    </ol>
  );
}

export default CheckoutSteps;
