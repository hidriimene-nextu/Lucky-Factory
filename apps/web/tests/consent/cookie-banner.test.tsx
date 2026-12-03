import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { CookieBanner } from "../../components/consent/CookieBanner";
import {
  COOKIE_CONSENT_MAX_AGE_MS,
  COOKIE_CONSENT_STORAGE_KEY,
  COOKIE_CONSENT_VERSION,
  hasConsent,
  openCookieSettings,
  parseConsent,
  readConsent,
} from "@lf/ui/consent/cookie-consent";

beforeEach(() => window.localStorage.clear());
afterEach(cleanup);

describe("CookieBanner", () => {
  it("shows on first visit with three equal choices", () => {
    render(<CookieBanner />);
    expect(screen.getByRole("dialog", { name: "A quick word about cookies" })).toBeTruthy();
    const reject = screen.getByRole("button", { name: "Reject all" });
    const accept = screen.getByRole("button", { name: "Accept all" });
    const custom = screen.getByRole("button", { name: "Customize" });
    expect(reject.className).toBe(accept.className);
    expect(custom.className).toBe(accept.className);
  });

  it("has no close button before a choice is made", () => {
    render(<CookieBanner />);
    expect(screen.queryByRole("button", { name: "Close" })).toBeNull();
  });

  it("Reject all stores a refusal and hides the banner", () => {
    render(<CookieBanner />);
    fireEvent.click(screen.getByRole("button", { name: "Reject all" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(readConsent()).toMatchObject({ analytics: false, marketing: false });
    expect(hasConsent("analytics")).toBe(false);
  });

  it("Accept all stores consent for both categories", () => {
    render(<CookieBanner />);
    fireEvent.click(screen.getByRole("button", { name: "Accept all" }));
    expect(hasConsent("analytics")).toBe(true);
    expect(hasConsent("marketing")).toBe(true);
  });

  it("Customize shows unchecked optional switches and saves the selection", () => {
    render(<CookieBanner />);
    fireEvent.click(screen.getByRole("button", { name: "Customize" }));
    const analytics = screen.getByRole("switch", { name: /Analytics/ }) as HTMLInputElement;
    const marketing = screen.getByRole("switch", { name: /Social media/ }) as HTMLInputElement;
    expect(analytics.checked).toBe(false);
    expect(marketing.checked).toBe(false);
    fireEvent.click(analytics);
    fireEvent.click(screen.getByRole("button", { name: "Save my choices" }));
    expect(readConsent()).toMatchObject({ analytics: true, marketing: false });
  });

  it("stays hidden when a valid choice exists, and reopens from openCookieSettings()", () => {
    window.localStorage.setItem(
      COOKIE_CONSENT_STORAGE_KEY,
      JSON.stringify({ version: COOKIE_CONSENT_VERSION, decidedAt: Date.now(), analytics: false, marketing: true }),
    );
    render(<CookieBanner />);
    expect(screen.queryByRole("dialog")).toBeNull();
    act(() => openCookieSettings());
    expect(screen.getByRole("dialog")).toBeTruthy();
    expect((screen.getByRole("switch", { name: /Social media/ }) as HTMLInputElement).checked).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});

describe("parseConsent", () => {
  const now = 1_800_000_000_000;
  const valid = { version: COOKIE_CONSENT_VERSION, decidedAt: now, analytics: true, marketing: false };

  it("accepts a valid, recent choice", () => {
    expect(parseConsent(JSON.stringify(valid), now)).toEqual(valid);
  });
  it("rejects missing or malformed data", () => {
    expect(parseConsent(null, now)).toBeNull();
    expect(parseConsent("{oops", now)).toBeNull();
    expect(parseConsent(JSON.stringify({ ...valid, analytics: "yes" }), now)).toBeNull();
  });
  it("rejects an old version", () => {
    expect(parseConsent(JSON.stringify({ ...valid, version: COOKIE_CONSENT_VERSION - 1 }), now)).toBeNull();
  });
  it("expires after 6 months", () => {
    expect(parseConsent(JSON.stringify(valid), now + COOKIE_CONSENT_MAX_AGE_MS + 1)).toBeNull();
  });
});
