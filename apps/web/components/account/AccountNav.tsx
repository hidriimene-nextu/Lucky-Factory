"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { cx } from "@lf/ui/components/cx";
import { useFavorites } from "@lf/ui/favorites/use-favorites";

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-[18px] w-[18px] shrink-0" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      {children}
    </svg>
  );
}

const LINKS: Array<{ href: string; label: string; icon: ReactNode; badge?: "favourites" }> = [
  { href: "/profil", label: "Overview", icon: <Icon><rect x="3.5" y="3.5" width="7" height="7" rx="1.5" /><rect x="13.5" y="3.5" width="7" height="7" rx="1.5" /><rect x="3.5" y="13.5" width="7" height="7" rx="1.5" /><rect x="13.5" y="13.5" width="7" height="7" rx="1.5" /></Icon> },
  { href: "/profil/commandes", label: "Orders", icon: <Icon><path d="M5.5 8h13l-.8 12.5H6.3L5.5 8Z" /><path d="M8.8 8V7a3.2 3.2 0 0 1 6.4 0v1" /></Icon> },
  { href: "/profil/creations", label: "My creations", icon: <Icon><path d="M12 3c.5 4.5 2.7 6.9 7 7.5-4.3.6-6.5 3-7 7.5-.5-4.5-2.7-6.9-7-7.5 4.3-.6 6.5-3 7-7.5Z" /></Icon> },
  { href: "/profil/favoris", label: "Favourites", badge: "favourites", icon: <Icon><path d="M12 20.3s-8-4.7-8-10.6A4.4 4.4 0 0 1 8.4 5.2c1.5 0 2.8.7 3.6 1.9.8-1.2 2.1-1.9 3.6-1.9A4.4 4.4 0 0 1 20 9.7c0 5.9-8 10.6-8 10.6Z" /></Icon> },
  { href: "/profil/adresses", label: "Addresses", icon: <Icon><path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11Z" /><circle cx="12" cy="10" r="2.3" /></Icon> },
  { href: "/profil/parametres", label: "Settings", icon: <Icon><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z" /></Icon> },
];

/** Menu de l'espace client : colonne sur ordinateur, bandeau défilant sur mobile. */
export function AccountNav() {
  const pathname = usePathname() ?? "/profil";
  const { count } = useFavorites();
  return (
    <nav aria-label="My account" className="-mx-5 overflow-x-auto px-5 md:mx-0 md:overflow-visible md:px-0">
      <ul className="flex gap-2 md:flex-col md:gap-1">
        {LINKS.map((l) => {
          const active = l.href === "/profil" ? pathname === "/profil" : pathname.startsWith(l.href);
          return (
            <li key={l.href} className="shrink-0">
              <Link
                href={l.href}
                aria-current={active ? "page" : undefined}
                className={cx(
                  "flex items-center gap-3 whitespace-nowrap rounded-full px-4 py-2.5 text-sm font-medium transition-colors md:rounded-2xl",
                  active
                    ? "bg-ivoire text-denim"
                    : "border border-ivoire/10 text-ivoire/75 hover:bg-ivoire/10 hover:text-ivoire md:border-transparent",
                )}
              >
                {l.icon}
                <span className="flex-1">{l.label}</span>
                {l.badge === "favourites" && count > 0 && (
                  <span className={cx("rounded-full px-2 py-0.5 text-[10px] font-semibold", active ? "bg-denim text-ivoire" : "bg-lilas text-denim")}>
                    {count}
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
