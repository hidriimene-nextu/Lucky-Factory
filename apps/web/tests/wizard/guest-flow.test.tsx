/**
 * Atelier pour les visiteurs : un essai gratuit sans compte, connexion demandée
 * au moment d'ajouter le sac au panier, puis reprise automatique du design.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { CART_STORAGE_KEY } from "@lf/ui/cart/use-cart";
import { CustomizeWizard } from "../../components/customize/CustomizeWizard";
import { ANALYSIS, CUSTOM_ID, IMAGE_URL, MODEL, PREVIEW_PRICE, PREVIEW_URL, callsTo, goToSummary, mockFetch, stubBrowser } from "./helpers";

const PENDING_KEY = "lf-pending-creation";

beforeEach(() => {
  stubBrowser();
  vi.spyOn(console, "error").mockImplementation(() => {}); // jsdom : « navigation not implemented »
});
afterEach(() => {
  cleanup();
  localStorage.clear();
  sessionStorage.clear();
  window.history.replaceState({}, "", "/");
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("Create your bag — guest", () => {
  it("asks a guest to sign in at 'add to cart', keeping their design, without saving it yet", async () => {
    const fetchMock = mockFetch();
    render(<CustomizeWizard model={MODEL} signedIn={false} />);
    await goToSummary();
    const button = screen.getByRole("button", { name: /Sign in & add to cart/i });
    fireEvent.click(button);
    await waitFor(() => expect(sessionStorage.getItem(PENDING_KEY)).toBeTruthy());
    const pending = JSON.parse(sessionStorage.getItem(PENDING_KEY)!) as Record<string, unknown>;
    expect(pending.imageUrl).toBe(IMAGE_URL);
    expect((pending.preview as { url: string }).url).toBe(PREVIEW_URL);
    expect(callsTo(fetchMock, "/api/customizations")).toHaveLength(0);
  });

  it("back from signing in, adds the saved design to the cart automatically", async () => {
    sessionStorage.setItem(
      PENDING_KEY,
      JSON.stringify({
        imageUrl: IMAGE_URL,
        analysis: ANALYSIS,
        anses: "longue",
        details: ["clous"],
        preview: { url: PREVIEW_URL, price: PREVIEW_PRICE },
      }),
    );
    window.history.replaceState({}, "", "/personnaliser?reprendre=1");
    const fetchMock = mockFetch();
    render(<CustomizeWizard model={MODEL} signedIn />);
    await waitFor(() => expect(callsTo(fetchMock, "/api/customizations")).toHaveLength(1));
    await waitFor(() => {
      const cart = JSON.parse(localStorage.getItem(CART_STORAGE_KEY) ?? '{"items":[]}') as {
        items: Array<{ key: string; imageUrl?: string }>;
      };
      const line = cart.items.find((i) => i.key === `customization:${CUSTOM_ID}`);
      expect(line?.imageUrl).toBe(PREVIEW_URL);
    });
    expect(sessionStorage.getItem(PENDING_KEY)).toBeNull();
    expect(await screen.findByRole("link", { name: /View my cart/i })).toBeTruthy();
  });

  it("offers to sign in when the free preview has been used", async () => {
    mockFetch({
      preview: () =>
        Response.json(
          { error: "You've used your free preview. Sign in or create a free account to generate more versions of your bag.", code: "guest_limit" },
          { status: 429 },
        ),
    });
    render(<CustomizeWizard model={MODEL} signedIn={false} />);
    const { goToOptions } = await import("./helpers");
    await goToOptions();
    fireEvent.click(screen.getByRole("button", { name: /Generate|Preview|See my bag/i }));
    expect(await screen.findByText(/free preview/i)).toBeTruthy();
    expect(screen.getByRole("link", { name: /^Sign in$/i }).getAttribute("href")).toContain("/connexion");
    expect(screen.queryByRole("button", { name: /Try again/i })).toBeNull();
  });
});
