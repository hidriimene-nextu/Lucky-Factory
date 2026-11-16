import {
  forwardRef,
  type AnchorHTMLAttributes,
  type ButtonHTMLAttributes,
  type ReactNode,
  type Ref,
} from "react";
import { cx } from "./cx";

export type ButtonVariant = "primary" | "outline" | "ghost";
export type ButtonSize = "sm" | "md" | "lg";

type CommonProps = {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Affiche l'icône décorative propre à la variante (→ ou ✦). */
  withIcon?: boolean;
  /** État de chargement : désactive le bouton et affiche un spinner. */
  loading?: boolean;
  className?: string;
  children?: ReactNode;
};

export type ButtonProps = CommonProps &
  Omit<ButtonHTMLAttributes<HTMLButtonElement>, keyof CommonProps> &
  Omit<AnchorHTMLAttributes<HTMLAnchorElement>, keyof CommonProps | keyof ButtonHTMLAttributes<HTMLButtonElement>> & {
    href?: string;
  };

// Classes de base : pilule, typographie, transitions douces, anneau de focus lilas.
const base =
  "group inline-flex items-center justify-center gap-2 rounded-full font-body font-medium tracking-wide " +
  "select-none whitespace-nowrap transition-all duration-300 ease-out " +
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lilas-deep focus-visible:ring-offset-2 focus-visible:ring-offset-ivoire " +
  "disabled:cursor-not-allowed disabled:opacity-60 aria-disabled:pointer-events-none aria-disabled:opacity-60";

const variants: Record<ButtonVariant, string> = {
  primary:
    "bg-denim text-ivoire shadow-soft hover:bg-denim-light hover:shadow-card hover:-translate-y-px active:translate-y-0",
  outline:
    "border border-denim bg-lilas/25 text-denim hover:bg-lilas/50 hover:shadow-soft hover:-translate-y-px active:translate-y-0",
  ghost: "bg-transparent text-denim hover:bg-poudre/40 underline-offset-4 hover:underline",
};

const sizes: Record<ButtonSize, string> = {
  sm: "h-9 px-4 text-xs",
  md: "h-11 px-6 text-sm",
  lg: "h-14 px-8 text-base",
};

// Icône décorative associée à chaque variante.
const icons: Record<ButtonVariant, string | null> = {
  primary: "→",
  outline: "✦",
  ghost: null,
};

function Spinner() {
  return (
    <span role="status" className="inline-flex items-center">
      <span
        aria-hidden="true"
        className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
      />
      <span className="sr-only">Chargement…</span>
    </span>
  );
}

export const Button = forwardRef<HTMLButtonElement | HTMLAnchorElement, ButtonProps>(function Button(
  {
    variant = "primary",
    size = "md",
    withIcon = true,
    loading = false,
    className,
    children,
    href,
    type,
    disabled,
    ...rest
  },
  ref,
) {
  const icon = withIcon ? icons[variant] : null;
  const classes = cx(base, variants[variant], sizes[size], className);

  const content = (
    <>
      {loading && <Spinner />}
      {children}
      {icon && (
        <span
          aria-hidden="true"
          className="inline-block transition-transform duration-300 ease-out group-hover:translate-x-0.5 group-hover:rotate-12"
        >
          {icon}
        </span>
      )}
    </>
  );

  // Rendu sous forme de lien lorsqu'une URL est fournie.
  if (href !== undefined) {
    return (
      <a
        {...(rest as AnchorHTMLAttributes<HTMLAnchorElement>)}
        ref={ref as Ref<HTMLAnchorElement>}
        href={href}
        className={classes}
        data-variant={variant}
        data-size={size}
        aria-busy={loading || undefined}
        aria-disabled={disabled || loading || undefined}
      >
        {content}
      </a>
    );
  }

  return (
    <button
      {...(rest as ButtonHTMLAttributes<HTMLButtonElement>)}
      ref={ref as Ref<HTMLButtonElement>}
      type={type ?? "button"}
      className={classes}
      data-variant={variant}
      data-size={size}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
    >
      {content}
    </button>
  );
});
