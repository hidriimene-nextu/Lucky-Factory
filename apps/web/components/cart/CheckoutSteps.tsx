/**
 * Vertical 3-step checkout progress indicator (screen 06 "Payment" of the UX
 * mockup): "1 Shipping / 2 Payment / 3 Summary". The cart page itself *is*
 * the payment step, so "Payment" is always the current step.
 */
import { cx } from "@lf/ui/components/cx";

const STEP_LABELS = ["Shipping", "Payment", "Summary"] as const;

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
              isCurrent ? "text-denim font-semibold" : isDone ? "text-denim/80" : "text-denim/40",
            )}
          >
            <span
              aria-hidden="true"
              className={cx(
                "inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-[11px]",
                isCurrent && "border-lilas-deep bg-lilas text-denim shadow-soft",
                isDone && "border-denim bg-denim text-ivoire",
                !isCurrent && !isDone && "border-argent bg-white/70",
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
