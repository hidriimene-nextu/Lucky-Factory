"use client";

import type { FormEvent } from "react";
import { cx } from "../components/cx";

export interface FooterProps {
  /** Appelé à l'inscription à la newsletter. */
  onSubscribe?: (email: string) => void;
  className?: string;
}

// Liens légaux et informatifs.
const LINKS = [
  { label: "Mentions légales", href: "/mentions-legales" },
  { label: "CGV", href: "/cgv" },
  { label: "Engagements", href: "/engagements" },
] as const;

/** Pied de page denim : liens, newsletter et signature de marque. */
export function Footer({ onSubscribe, className }: FooterProps) {
  const year = new Date().getFullYear();

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    if (!onSubscribe) return;
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    onSubscribe(String(data.get("email") ?? ""));
  };

  return (
    <footer className={cx("bg-denim text-ivoire", className)}>
      <div className="mx-auto grid max-w-7xl gap-10 px-5 py-14 md:grid-cols-2">
        <div className="flex flex-col gap-4">
          <p className="font-display text-3xl">
            Lucky <span className="text-sm uppercase tracking-[0.35em]">Factory</span> <span aria-hidden="true">✦</span>
          </p>
          <p className="text-sm text-ivoire/80">Upcyclé en France</p>
          <nav aria-label="Liens du pied de page">
            <ul className="flex flex-wrap gap-6 text-sm">
              {LINKS.map((l) => (
                <li key={l.href}>
                  <a href={l.href} className="underline-offset-4 hover:underline">
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        {/* Newsletter */}
        <form onSubmit={handleSubmit} className="flex flex-col gap-3" action="#">
          <label htmlFor="footer-newsletter-email" className="text-sm font-medium">
            Votre e-mail
          </label>
          <div className="flex gap-2">
            <input
              id="footer-newsletter-email"
              name="email"
              type="email"
              required
              autoComplete="email"
              placeholder="vous@exemple.fr"
              className="min-w-0 flex-1 rounded-full border border-argent/60 bg-ivoire px-4 py-2 text-sm text-denim placeholder:text-denim/50"
            />
            <button
              type="submit"
              className="rounded-full bg-ivoire px-5 py-2 text-sm font-semibold text-denim transition-opacity hover:opacity-90"
            >
              S'inscrire
            </button>
          </div>
        </form>
      </div>
      <div className="border-t border-ivoire/15 px-5 py-5 text-center text-xs text-ivoire/70">
        © {year} Lucky Factory — Upcyclé en France
      </div>
    </footer>
  );
}
