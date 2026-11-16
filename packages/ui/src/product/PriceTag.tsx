import { cx } from "../components/cx";
import { formatPrice } from "./format";

export interface PriceTagProps {
  /** Montant en centimes. */
  cents: number;
  className?: string;
}

/** Affiche un prix formaté ; le montant brut est exposé via data-price. */
export function PriceTag({ cents, className }: PriceTagProps) {
  return (
    <span
      data-price={cents}
      className={cx("font-body text-base font-semibold tabular-nums text-denim", className)}
    >
      {formatPrice(cents)}
    </span>
  );
}
