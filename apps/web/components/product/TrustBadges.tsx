import { ReassuranceBar, type ReassuranceItem } from "@lf/ui/brand/ReassuranceBar";
import { cx } from "@lf/ui/components/cx";

export interface TrustBadgesProps {
  className?: string;
}

/** Mockup screen 03 bottom row: Made in the USA, Premium. */
const ITEMS: ReassuranceItem[] = [
  { label: "Made in the USA", icon: "heart" },
  { label: "Premium", icon: "diamond" },
];

/** Thin trust-badges row shown under the product details, reusing the brand's ReassuranceBar. */
export function TrustBadges({ className }: TrustBadgesProps) {
  return <ReassuranceBar items={ITEMS} className={cx("rounded-2xl", className)} />;
}
