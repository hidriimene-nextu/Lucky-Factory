import type { HTMLAttributes, ReactNode } from "react";
import { cx } from "./cx";

export type BadgeKind = "nouveaute" | "upcycle" | "edition-limitee";

// Libellés officiels de la marque pour chaque type de badge.
const labels: Record<BadgeKind, string> = {
  nouveaute: "NOUVEAUTÉ",
  upcycle: "UPCYCLÉ",
  "edition-limitee": "ÉDITION LIMITÉE",
};

export type BadgeProps = HTMLAttributes<HTMLSpanElement> & {
  kind: BadgeKind;
  children?: ReactNode;
};

export function Badge({ kind, children, className, ...rest }: BadgeProps) {
  return (
    <span
      {...rest}
      data-kind={kind}
      className={cx(
        "inline-flex items-center rounded-full bg-lilas px-3 py-1 font-body text-[10px] font-semibold uppercase tracking-[0.18em] text-denim shadow-soft",
        kind === "edition-limitee" && "bg-holo",
        className,
      )}
    >
      {children ?? labels[kind]}
    </span>
  );
}
