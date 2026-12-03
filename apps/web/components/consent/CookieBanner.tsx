"use client";

import { useEffect, useId, useState } from "react";
import {
  COOKIE_CONSENT_CHANGED_EVENT,
  NO_OPTIONAL_COOKIES,
  OPEN_COOKIE_SETTINGS_EVENT,
  readConsent,
  saveConsent,
  type CookieChoices,
} from "@lf/ui/consent/cookie-consent";

/**
 * Bandeau cookies sobre, conforme CNIL :
 * - « Reject all » et « Accept all » au même niveau et dans le même style ;
 * - cases facultatives décochées par défaut ;
 * - rien de facultatif n'est déposé avant un choix ;
 * - le panneau se rouvre à tout moment via « Manage cookies » (footer).
 */

// Les trois boutons partagent exactement le même style (aucun mis en avant).
const choiceButton =
  "h-10 flex-1 whitespace-nowrap rounded-full border border-ivoire/30 bg-ivoire/10 px-4 text-sm font-medium text-ivoire " +
  "transition-colors duration-200 hover:bg-ivoire/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lilas";

type View = "banner" | "settings";

interface Category {
  key: keyof CookieChoices;
  title: string;
  description: string;
}

const OPTIONAL: readonly Category[] = [
  {
    key: "analytics",
    title: "Analytics",
    description: "Helps us see which pages you enjoy and improve the site.",
  },
  {
    key: "marketing",
    title: "Social media & advertising",
    description: "Lets us show you our bags on Instagram, TikTok or Pinterest.",
  },
];

export function CookieBanner() {
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<View>("banner");
  const [draft, setDraft] = useState<CookieChoices>(NO_OPTIONAL_COOKIES);
  // Vrai si le visiteur a déjà choisi : il peut alors fermer sans rien changer.
  const [hasChoice, setHasChoice] = useState(false);
  const titleId = useId();

  useEffect(() => {
    const current = readConsent();
    setHasChoice(current !== null);
    if (current === null) setOpen(true);

    const onOpen = () => {
      const saved = readConsent();
      setHasChoice(saved !== null);
      setDraft(saved ? { analytics: saved.analytics, marketing: saved.marketing } : NO_OPTIONAL_COOKIES);
      setView("settings");
      setOpen(true);
    };
    const onChanged = () => setHasChoice(true);

    window.addEventListener(OPEN_COOKIE_SETTINGS_EVENT, onOpen);
    window.addEventListener(COOKIE_CONSENT_CHANGED_EVENT, onChanged);
    return () => {
      window.removeEventListener(OPEN_COOKIE_SETTINGS_EVENT, onOpen);
      window.removeEventListener(COOKIE_CONSENT_CHANGED_EVENT, onChanged);
    };
  }, []);

  useEffect(() => {
    if (!open || !hasChoice) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, hasChoice]);

  if (!open) return null;

  const decide = (choices: CookieChoices) => {
    saveConsent(choices);
    setOpen(false);
    setView("banner");
  };

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex justify-center p-4 sm:justify-start sm:p-6">
      <section
        role="dialog"
        aria-labelledby={titleId}
        className="pointer-events-auto relative w-full max-w-md rounded-3xl border border-ivoire/15 bg-denim/95 p-5 text-ivoire shadow-card backdrop-blur-xl"
      >
        {hasChoice && (
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close"
            className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full text-ivoire/60 hover:bg-ivoire/10 hover:text-ivoire"
          >
            <span aria-hidden="true">✕</span>
          </button>
        )}

        <h2 id={titleId} className="pr-8 font-display text-base font-bold">
          A quick word about cookies
        </h2>

        {view === "banner" ? (
          <>
            <p className="mt-2 text-sm leading-relaxed text-ivoire/80">
              At Lucky Factory, we give your clothes a second life, not your data. Some cookies simply keep the
              site working (your cart, your custom design, secure checkout). Others are optional and help us
              understand our audience and show you our creations on social media. It&apos;s your choice.
            </p>
            <div className="mt-4 flex flex-col gap-2 sm:flex-row">
              <button type="button" className={choiceButton} onClick={() => decide(NO_OPTIONAL_COOKIES)}>
                Reject all
              </button>
              <button type="button" className={choiceButton} onClick={() => setView("settings")}>
                Customize
              </button>
              <button
                type="button"
                className={choiceButton}
                onClick={() => decide({ analytics: true, marketing: true })}
              >
                Accept all
              </button>
            </div>
          </>
        ) : (
          <>
            <ul className="mt-3 flex flex-col divide-y divide-ivoire/10">
              <li className="flex items-start justify-between gap-4 py-3">
                <div>
                  <p className="text-sm font-semibold">Essential</p>
                  <p className="text-xs text-ivoire/65">Keeps your cart, saves your custom design and secures checkout.</p>
                </div>
                <span className="shrink-0 rounded-full bg-lilas/20 px-2.5 py-1 text-[11px] font-semibold text-lilas">
                  Always on
                </span>
              </li>
              {OPTIONAL.map((c) => {
                const inputId = `${titleId}-${c.key}`;
                return (
                  <li key={c.key} className="flex items-start justify-between gap-4 py-3">
                    <label htmlFor={inputId} className="cursor-pointer">
                      <span className="block text-sm font-semibold">{c.title}</span>
                      <span className="block text-xs text-ivoire/65">{c.description}</span>
                    </label>
                    <input
                      id={inputId}
                      type="checkbox"
                      role="switch"
                      checked={draft[c.key]}
                      onChange={(e) => setDraft((d) => ({ ...d, [c.key]: e.target.checked }))}
                      className="mt-1 h-5 w-5 shrink-0 cursor-pointer accent-lilas"
                    />
                  </li>
                );
              })}
            </ul>
            <div className="mt-4 flex flex-col gap-2 sm:flex-row">
              <button type="button" className={choiceButton} onClick={() => decide(NO_OPTIONAL_COOKIES)}>
                Reject all
              </button>
              <button type="button" className={choiceButton} onClick={() => decide(draft)}>
                Save my choices
              </button>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
