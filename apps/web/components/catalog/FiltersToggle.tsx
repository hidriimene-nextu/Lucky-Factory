"use client";

import { useState, type ReactNode } from "react";

/**
 * Sur mobile, replie les filtres derrière un bouton « Filters » pour que les
 * sacs restent visibles dès l'arrivée sur la page ; sur ordinateur, la
 * colonne de filtres reste toujours affichée.
 */
export function FiltersToggle({ activeCount, children }: { activeCount: number; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="w-full md:w-auto">
      <button
        type="button"
        aria-expanded={open}
        aria-controls="catalog-filters"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between rounded-full border border-ivoire/20 bg-ivoire/[0.06] px-5 py-3 text-sm font-semibold text-ivoire md:hidden"
      >
        <span className="flex items-center gap-2">
          <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
            <path d="M4 6h16M7 12h10M10 18h4" />
          </svg>
          Filters
          {activeCount > 0 && (
            <span className="rounded-full bg-lilas px-2 py-0.5 text-[10px] font-bold text-denim">{activeCount}</span>
          )}
        </span>
        <span aria-hidden="true" className="text-lg leading-none">{open ? "−" : "+"}</span>
      </button>
      <div id="catalog-filters" className={(open ? "mt-3 block" : "hidden") + " md:mt-0 md:block"}>
        {children}
      </div>
    </div>
  );
}
