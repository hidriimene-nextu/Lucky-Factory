import { cx } from "../components/cx";
import { formatPrice } from "./format";

export interface PriceTagProps {
  /** Amount in cents. */
  cents: number;
  className?: string;
}

/** Formatted price; the raw amount is exposed through data-price. */
export function PriceTag({ cents, className }: PriceTagProps) {
  return (
    <span
      data-price={cents}
      className={cx("font-body text-sm font-bold tabular-nums text-ivoire", className)}
    >
      {formatPrice(cents)}
    </span>
  );
}
