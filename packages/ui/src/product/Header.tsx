"use client";

import { useId, useState } from "react";
import { cx } from "../components/cx";

export interface HeaderProps {
  /** Nombre d'articles dans le panier. */
  cartCount?: number;
  className?: string;
}

// Liens de navigation principaux.
const NAV_LINKS = [
  { label: "Boutique", href: "/boutique" },
  { label: "Personnalisation", href: "/personnaliser" },
  { label: "Notre histoire", href: "/notre-histoire" },
  { label: "Engagements", href: "/engagements" },
] as const;

/** En-tête collant, translucide et flouté, avec menu mobile accessible. */
export function Header({ cartCount = 0, className }: HeaderProps) {
  const [open, setOpen] = useState(false);
  const navId = `nav-${useId().replace(/:/g, "")}`;
  const hasItems = cartCount > 0;

  return (
    <header
      className={cx(
        "sticky top-0 z-40 border-b border-argent/40 bg-ivoire/80 backdrop-blur-md",
        className,
      )}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-4">
        {/* Logo */}
        <a href="/" aria-label="Lucky Factory — accueil" className="flex items-baseline gap-2 text-denim">
          <span className="font-display text-2xl leading-none">Lucky</span>
          <span className="text-[10px] font-semibold uppercase tracking-[0.35em]">Factory</span>
          <span aria-hidden="true" className="text-lilas-deep">✦</span>
        </a>

        {/* Navigation : en ligne sur grand écran, dépliable sur mobile */}
        <nav
          id={navId}
          aria-label="Navigation principale"
          className={cx(
            "absolute inset-x-0 top-full border-b border-argent/40 bg-ivoire/95 backdrop-blur-md md:static md:block md:border-0 md:bg-transparent md:backdrop-blur-none",
            open ? "block" : "hidden",
          )}
        >
          <ul className="flex flex-col gap-1 px-5 py-4 md:flex-row md:gap-8 md:p-0">
            {NAV_LINKS.map((l) => (
              <li key={l.href}>
                <a
                  href={l.href}
                  onClick={() => setOpen(false)}
                  className="block py-2 text-sm font-medium text-denim transition-colors hover:text-lilas-deep md:py-0"
                >
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-2">
          {/* Panier */}
          <a
            href="/panier"
            aria-label={hasItems ? `Panier, ${cartCount} article${cartCount > 1 ? "s" : ""}` : "Panier"}
            className="relative inline-flex h-10 w-10 items-center justify-center rounded-full text-denim transition-colors hover:bg-argent/30"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.6">
              <path d="M6 7h12l-1 13H7L6 7Z" />
              <path d="M9 7a3 3 0 0 1 6 0" />
            </svg>
            {hasItems && (
              <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-denim px-1 text-[10px] font-semibold text-ivoire">
                {cartCount}
              </span>
            )}
          </a>

          {/* Bouton du menu mobile */}
          <button
            type="button"
            aria-expanded={open}
            aria-controls={navId}
            aria-label={open ? "Fermer le menu" : "Ouvrir le menu"}
            onClick={() => setOpen((o) => !o)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full text-denim hover:bg-argent/30 md:hidden"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.6">
              {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
            </svg>
          </button>
        </div>
      </div>
    </header>
  );
}
