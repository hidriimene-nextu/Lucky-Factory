"use client";

import { useId, useState } from "react";
import type { ReactNode } from "react";
import { Logo } from "../brand/Logo";
import { cx } from "../components/cx";

export interface HeaderProps {
  /** Number of items in the cart. */
  cartCount?: number;
  /** Destination of the account icon: `/profil` when signed in, `/connexion` otherwise. */
  accountHref?: string;
  className?: string;
}

const NAV_LINKS = [
  { label: "Shop", href: "/boutique" },
  { label: "Create your bag", href: "/personnaliser" },
  { label: "Our story", href: "/notre-histoire" },
  { label: "Sustainability", href: "/engagements" },
] as const;

const ICON_LINK =
  "relative inline-flex h-9 w-9 items-center justify-center rounded-full text-ivoire transition-colors hover:bg-ivoire/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-lilas";

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="h-[22px] w-[22px]"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </svg>
  );
}

/**
 * Site header — "dark chrome Y2K" floating pill, reproduisant la maquette
 * de référence (docs/Lucky_Factory.html, header.top) : une pilule sombre et
 * translucide (verre dépoli), posée avec une marge au-dessus du contenu
 * plutôt qu'une barre pleine largeur collée au bord — même en haut d'une
 * page claire, exactement comme dans la maquette où le même header flotte
 * sur tous les écrans du prototype. Composant auto-porteur (son propre
 * fond sombre), donc indépendant du thème de la page qu'il surplombe.
 */
export function Header({ cartCount = 0, accountHref = "/connexion", className }: HeaderProps) {
  const [open, setOpen] = useState(false);
  const navId = `nav-${useId().replace(/:/g, "")}`;
  const hasItems = cartCount > 0;

  return (
    <header className={cx("sticky top-0 z-40 pt-3", className)}>
      <div className="relative mx-[5%] sm:mx-[7%] lg:mx-[8%]">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 rounded-full border border-ivoire/10 bg-denim/65 px-4 py-2.5 shadow-soft backdrop-blur-xl md:px-6 md:py-3">
          <a href="/" aria-label="Lucky Factory — home" className="shrink-0">
            <Logo size="md" tone="ivoire" />
          </a>

          {/* Inline on desktop, collapsible panel on mobile */}
          <nav
            id={navId}
            aria-label="Main navigation"
            className={cx(
              "absolute inset-x-3 top-full mt-2 rounded-3xl border border-ivoire/15 bg-denim/95 shadow-card backdrop-blur-xl md:static md:mt-0 md:block md:rounded-none md:border-0 md:bg-transparent md:shadow-none md:backdrop-blur-none",
              open ? "block" : "hidden",
            )}
          >
            <ul className="flex flex-col gap-1 px-5 py-4 md:flex-row md:items-center md:gap-7 md:p-0">
              {NAV_LINKS.map((l) => (
                <li key={l.href}>
                  <a
                    href={l.href}
                    onClick={() => setOpen(false)}
                    className="block whitespace-nowrap py-2 text-[13px] font-medium text-ivoire/75 transition-colors hover:text-ivoire md:py-0"
                  >
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div className="ml-auto flex items-center gap-1">
            <a href="/boutique" aria-label="Search" className={ICON_LINK}>
              <Icon>
                <circle cx="10.5" cy="10.5" r="6.5" />
                <path d="m15.5 15.5 5 5" />
              </Icon>
            </a>
            <a href={accountHref} aria-label="Account" className={ICON_LINK}>
              <Icon>
                <circle cx="12" cy="8" r="4" />
                <path d="M4.5 20.5c.6-4 3.6-6 7.5-6s6.9 2 7.5 6Z" />
              </Icon>
            </a>
            <a
              href="/panier"
              aria-label={hasItems ? `Cart, ${cartCount} item${cartCount > 1 ? "s" : ""}` : "Cart"}
              className={ICON_LINK}
            >
              <Icon>
                <path d="M5.5 8h13l-.8 12.5H6.3L5.5 8Z" />
                <path d="M8.8 8V7a3.2 3.2 0 0 1 6.4 0v1" />
              </Icon>
              {hasItems && (
                <span className="absolute -right-0.5 -top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-lilas px-1 text-[10px] font-semibold leading-none text-denim">
                  {cartCount}
                </span>
              )}
            </a>

            <button
              type="button"
              aria-expanded={open}
              aria-controls={navId}
              aria-label="Menu"
              onClick={() => setOpen((o) => !o)}
              className={cx(ICON_LINK, "md:hidden")}
            >
              <Icon>{open ? <path d="M6 6l12 12M18 6 6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}</Icon>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
