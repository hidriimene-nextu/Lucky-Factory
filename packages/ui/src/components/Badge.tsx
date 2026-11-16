import type { HTMLAttributes, ReactNode } from "react";
import type { BADGES } from "@lf/core/schemas";
import { cx } from "./cx";

// Identifiants de badge : source unique dans @lf/core (valeurs inchangées).
export type BadgeKind = (typeof BADGES)[number];

// Libellés officiels de la marque pour chaque type de badge.
const LABELS: Record<BadgeKind, string> = {
  nouveaute: "NEW",
  upcycle: "UPCYCLED",
  "edition-limitee": "LIMITED EDITION",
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
      {children ?? LABELS[kind]}
    </span>
  );
}
