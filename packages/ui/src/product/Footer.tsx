"use client";

import type { FormEvent } from "react";
import { Logo } from "../brand/Logo";
import { cx } from "../components/cx";

export interface FooterProps {
  /** Called when the newsletter form is submitted. */
  onSubscribe?: (email: string) => void;
  className?: string;
}

const LINKS = [
  { label: "Legal notice", href: "/mentions-legales" },
  { label: "Terms of sale", href: "/cgv" },
  { label: "Sustainability", href: "/engagements" },
] as const;

/** Denim footer: logo, links, newsletter and brand signature. */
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
          <Logo size="lg" tone="ivoire" />
          <p className="text-sm text-ivoire/80">Premium, sustainable and personalized upcycled handbags.</p>
          <nav aria-label="Footer links">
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
            Your email
          </label>
          <div className="flex gap-2">
            <input
              id="footer-newsletter-email"
              name="email"
              type="email"
              required
              autoComplete="email"
              placeholder="you@example.com"
              className="min-w-0 flex-1 rounded-full border border-argent/60 bg-ivoire px-4 py-2 text-sm text-denim placeholder:text-denim/50"
            />
            <button
              type="submit"
              className="rounded-full bg-lilas px-5 py-2 text-sm font-semibold text-denim transition-opacity hover:opacity-90"
            >
              Subscribe
            </button>
          </div>
        </form>
      </div>
      <div className="border-t border-ivoire/15 px-5 py-5 text-center text-xs text-ivoire/70">
        © {year} Lucky Factory — Upcycled in France
      </div>
    </footer>
  );
}
