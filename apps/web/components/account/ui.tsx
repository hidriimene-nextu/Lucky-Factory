import type { ReactNode } from "react";
import { cx } from "@lf/ui/components/cx";

/** Panneau « verre » de l'espace client (fond sombre). */
export function Panel({ children, className, as: Tag = "section" }: { children: ReactNode; className?: string; as?: "section" | "div" | "article" | "li" }) {
  return (
    <Tag className={cx("rounded-3xl border border-ivoire/10 bg-ivoire/[0.045] p-5 backdrop-blur-sm md:p-7", className)}>
      {children}
    </Tag>
  );
}

/** Titre de page de l'espace client. */
export function PageTitle({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h2 className="font-display text-2xl font-bold tracking-tight md:text-3xl">{title}</h2>
        {subtitle && <p className="mt-1 max-w-xl text-sm text-ivoire/60">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

/** Pastille de statut. */
export function StatusPill({ label, tone }: { label: string; tone: string }) {
  return (
    <span className={cx("inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.1em]", tone)}>
      <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-current" />
      {label}
    </span>
  );
}

/** État vide avec breloque, texte et action. */
export function EmptyState({ charm, title, text, href, cta }: { charm: "coeur" | "fleur" | "etoile"; title: string; text: string; href: string; cta: string }) {
  return (
    <Panel className="flex flex-col items-center gap-4 py-14 text-center">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/brand/charm-${charm}.webp`} alt="" aria-hidden="true" className="w-16 drop-shadow-lg" />
      <p className="font-display text-xl">{title}</p>
      <p className="max-w-sm text-sm text-ivoire/65">{text}</p>
      <a href={href} className="mt-2 inline-flex items-center rounded-full bg-ivoire px-6 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-denim transition-opacity hover:opacity-90">
        {cta}
      </a>
    </Panel>
  );
}

/** Lien-bouton secondaire (contour ivoire) sur fond sombre. */
export function GhostLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} className="inline-flex items-center gap-2 rounded-full border border-ivoire/25 px-4 py-2 text-xs font-semibold text-ivoire transition-colors hover:bg-ivoire/10">
      {children}
    </a>
  );
}
