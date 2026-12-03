"use client";

import { useState, type FormEvent } from "react";
import { Logo } from "../brand/Logo";
import { cx } from "../components/cx";
import { openCookieSettings } from "../consent/cookie-consent";

export interface FooterProps {
  /**
   * Called when the newsletter form is submitted. Defaults to posting the
   * address to `/api/newsletter`.
   */
  onSubscribe?: (email: string) => void | Promise<void>;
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

  const [status, setStatus] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [message, setMessage] = useState("");

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const email = String(new FormData(form).get("email") ?? "").trim();
    setStatus("sending");
    try {
      if (onSubscribe) {
        await onSubscribe(email);
      } else {
        const res = await fetch("/api/newsletter", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ email }),
        });
        if (!res.ok) {
          const data = (await res.json().catch(() => ({}))) as { error?: string };
          throw new Error(data.error ?? "Something went wrong. Please try again.");
        }
      }
      form.reset();
      setStatus("done");
      setMessage("You're in! Watch your inbox for our next drop ✦");
    } catch (err) {
      setStatus("error");
      setMessage(err instanceof Error && err.message ? err.message : "Something went wrong. Please try again.");
    }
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
              <li>
                <button type="button" onClick={openCookieSettings} className="underline-offset-4 hover:underline">
                  Manage cookies
                </button>
              </li>
            </ul>
          </nav>
        </div>

        {/* Newsletter */}
        <form onSubmit={handleSubmit} className="flex flex-col gap-3" noValidate={false}>
          <p className="font-display text-lg font-bold italic">New drops, first.</p>
          <p className="-mt-2 text-xs text-ivoire/65">One-of-a-kind pieces go fast: be the first to know when new bags land.</p>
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
              disabled={status === "sending"}
              className="rounded-full bg-lilas px-5 py-2 text-sm font-semibold text-denim transition-opacity hover:opacity-90 disabled:opacity-60"
            >
              Subscribe
            </button>
          </div>
          {(status === "done" || status === "error") && (
            <p role={status === "error" ? "alert" : "status"} className={cx("text-xs", status === "error" ? "text-red-200" : "text-lilas")}>
              {message}
            </p>
          )}
        </form>
      </div>
      <div className="border-t border-ivoire/15 px-5 py-5 text-center text-xs text-ivoire/70">
        © {year} Lucky Factory — Handmade in Boston
      </div>
    </footer>
  );
}
