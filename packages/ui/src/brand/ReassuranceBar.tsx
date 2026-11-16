import type { ReactNode } from "react";
import { cx } from "../components/cx";

export type ReassuranceIcon = "recycle" | "diamond" | "heart" | "truck";

export interface ReassuranceItem {
  label: string;
  /** Built-in line icon name, or a custom node. */
  icon?: ReassuranceIcon | ReactNode;
}

export interface ReassuranceBarProps {
  items?: ReassuranceItem[];
  className?: string;
}

const DEFAULT_ITEMS: ReassuranceItem[] = [
  { label: "Upcycled materials", icon: "recycle" },
  { label: "Premium quality", icon: "diamond" },
  { label: "Made in France", icon: "heart" },
  { label: "Free shipping over €100", icon: "truck" },
];

const PATHS: Record<ReassuranceIcon, ReactNode> = {
  recycle: (
    <>
      <path d="M9.2 4.6 7 8.4" />
      <path d="m12.8 3.4 4 6.9" />
      <path d="M9.2 4.6a2.1 2.1 0 0 1 3.6-1.2" />
      <path d="m14.1 9.8 2.9.8.8-2.9" />
      <path d="m19.2 13.3 1.3 2.3a2.1 2.1 0 0 1-1.8 3.2H14" />
      <path d="m16.2 16.6-2.2 2.2 2.2 2.2" />
      <path d="M9.5 18.8H5.3a2.1 2.1 0 0 1-1.8-3.2l2.2-3.8" />
      <path d="m2.8 12.6 2.9-.8.8 2.9" />
    </>
  ),
  diamond: (
    <>
      <path d="M6.5 4.5h11l4 5-9.5 10.5L2.5 9.5l4-5Z" />
      <path d="M2.5 9.5h19" />
      <path d="m9 4.5-1.5 5L12 20l4.5-10.5-1.5-5" />
    </>
  ),
  heart: (
    <path d="M12 20.3s-8-4.7-8-10.6A4.4 4.4 0 0 1 8.4 5.2c1.5 0 2.8.7 3.6 1.9.8-1.2 2.1-1.9 3.6-1.9A4.4 4.4 0 0 1 20 9.7c0 5.9-8 10.6-8 10.6Z" />
  ),
  truck: (
    <>
      <path d="M2.5 6.5h11v10h-11z" />
      <path d="M13.5 10h4l4 3.5v3h-8" />
      <circle cx="7" cy="17.5" r="1.8" />
      <circle cx="17" cy="17.5" r="1.8" />
    </>
  ),
};

function isIconName(icon: unknown): icon is ReassuranceIcon {
  return typeof icon === "string" && icon in PATHS;
}

/** Row of brand promises with thin line icons, split by vertical dividers. */
export function ReassuranceBar({ items = DEFAULT_ITEMS, className }: ReassuranceBarProps) {
  return (
    <ul
      className={cx(
        "grid grid-cols-2 gap-y-5 bg-ivoire px-4 py-5 text-denim md:flex md:items-center md:justify-between md:px-8",
        className,
      )}
    >
      {items.map((item, i) => (
        <li
          key={item.label}
          className={cx(
            "flex flex-1 items-center justify-center gap-3 px-3",
            i > 0 && "md:border-l md:border-argent",
          )}
        >
          {isIconName(item.icon) ? (
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-7 w-7 shrink-0"
            >
              {PATHS[item.icon]}
            </svg>
          ) : (
            item.icon ?? null
          )}
          <span className="max-w-[6.5rem] text-xs font-medium leading-snug">{item.label}</span>
        </li>
      ))}
    </ul>
  );
}
