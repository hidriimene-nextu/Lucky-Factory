import type { HTMLAttributes } from "react";
import { cx } from "./cx";

export type QuantityStepperProps = Omit<HTMLAttributes<HTMLDivElement>, "onChange"> & {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
};

const stepBtn =
  "inline-flex h-9 w-9 items-center justify-center rounded-full text-denim transition-all duration-200 ease-out " +
  "hover:bg-lilas/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lilas-deep " +
  "disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-transparent";

export function QuantityStepper({ value, onChange, min = 1, max = 99, className, ...rest }: QuantityStepperProps) {
  const canDec = value > min;
  const canInc = value < max;

  return (
    <div
      {...rest}
      className={cx(
        "inline-flex items-center gap-1 rounded-full border border-argent bg-white/80 p-1 font-body shadow-soft",
        className,
      )}
    >
      <button
        type="button"
        aria-label="Diminuer la quantité"
        className={stepBtn}
        disabled={!canDec}
        onClick={() => canDec && onChange(value - 1)}
      >
        <span aria-hidden="true">−</span>
      </button>
      {/* Valeur annoncée aux lecteurs d'écran à chaque changement */}
      <span aria-live="polite" className="min-w-8 text-center text-sm font-semibold tabular-nums text-denim">
        {value}
      </span>
      <button
        type="button"
        aria-label="Augmenter la quantité"
        className={stepBtn}
        disabled={!canInc}
        onClick={() => canInc && onChange(value + 1)}
      >
        <span aria-hidden="true">+</span>
      </button>
    </div>
  );
}
