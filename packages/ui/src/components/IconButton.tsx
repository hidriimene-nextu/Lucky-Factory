import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import { cx } from "./cx";

export type IconName = "heart" | "cart" | "close" | "menu" | "search" | "user" | "minus" | "plus";

// Tracés SVG (24x24, trait) pour chaque icône.
const paths: Record<IconName, ReactNode> = {
  heart: (
    <path d="M12 20.5s-7.5-4.6-9.2-9.4C1.6 7.6 4 4.5 7.3 4.5c2 0 3.6 1.1 4.7 2.7 1.1-1.6 2.7-2.7 4.7-2.7 3.3 0 5.7 3.1 4.5 6.6-1.7 4.8-9.2 9.4-9.2 9.4z" />
  ),
  cart: (
    <>
      <path d="M5 7h14l-1.2 11.2a2 2 0 0 1-2 1.8H8.2a2 2 0 0 1-2-1.8L5 7z" />
      <path d="M9 9V6a3 3 0 0 1 6 0v3" />
    </>
  ),
  close: <path d="M6 6l12 12M18 6L6 18" />,
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  search: (
    <>
      <circle cx="11" cy="11" r="6.5" />
      <path d="M16 16l4.5 4.5" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 20.5c1.5-3.8 4.4-5.5 8-5.5s6.5 1.7 8 5.5" />
    </>
  ),
  minus: <path d="M5 12h14" />,
  plus: <path d="M12 5v14M5 12h14" />,
};

export type IconButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> & {
  icon: IconName;
  /** Libellé accessible (aria-label). */
  label: string;
  /** État bascule (ex. favori) : exposé via aria-pressed. */
  active?: boolean;
  /** Pastille de compteur (masquée si 0). */
  count?: number;
};

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { icon, label, active, count, className, type, ...rest },
  ref,
) {
  const showCount = typeof count === "number" && count > 0;
  return (
    <button
      {...rest}
      ref={ref}
      type={type ?? "button"}
      aria-label={label}
      aria-pressed={active === undefined ? undefined : active}
      data-active={active ? "true" : undefined}
      className={cx(
        "relative inline-flex h-11 w-11 items-center justify-center rounded-full text-denim",
        "transition-all duration-300 ease-out hover:bg-lilas/40 hover:-translate-y-px",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lilas-deep focus-visible:ring-offset-2 focus-visible:ring-offset-ivoire",
        "disabled:cursor-not-allowed disabled:opacity-50",
        active && "bg-lilas/50 text-lilas-deep",
        className,
      )}
    >
      <svg
        aria-hidden="true"
        focusable="false"
        viewBox="0 0 24 24"
        width="22"
        height="22"
        fill={icon === "heart" && active ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {paths[icon]}
      </svg>
      {showCount && (
        <span className="absolute -right-0.5 -top-0.5 inline-flex min-w-5 h-5 items-center justify-center rounded-full bg-denim px-1 font-body text-[10px] font-semibold leading-none text-ivoire shadow-soft">
          {count! > 99 ? "99+" : count}
        </span>
      )}
    </button>
  );
});
