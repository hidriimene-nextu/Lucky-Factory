/**
 * Screen 06 ("Payment") of the UX mockup shows a shipping method selector
 * with "Standard" and "Express" options, each displaying its price, which
 * must come from the shippingCost()/EXPRESS_RATES logic in
 * packages/core/src/pricing.ts. Selecting a method must update both the
 * displayed shipping line and the total. Lives on the standalone
 * /panier/commande checkout page since the cart/checkout split. RED until
 * apps/web/components/cart/CheckoutView implements this.
 */
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { shippingCost } from "@lf/core/pricing";
import { formatPrice } from "@lf/ui/product/format";
import { CheckoutView } from "../../components/cart/CheckoutView";
import { installBrowserMocks, product, seed, teardownBrowserMocks } from "./helpers";

const norm = (s: string | null | undefined): string => (s ?? "").replace(/\s+/g, " ").trim();
const bodyText = (): string => norm(document.body.textContent);

beforeEach(() => {
  installBrowserMocks();
});

afterEach(() => {
  teardownBrowserMocks();
});

async function mount(): Promise<void> {
  render(<CheckoutView />);
  await waitFor(() => expect(screen.getByLabelText(/Full name/i)).toBeTruthy());
}

describe("shipping method selector", () => {
  it("renders Standard and Express options with their euro prices for France", async () => {
    const unitPrice = 22900;
    seed([product({ unitPrice })]);
    await mount();

    const standardPrice = formatPrice(shippingCost("FR", unitPrice, "standard"));
    const expressPrice = formatPrice(shippingCost("FR", unitPrice, "express"));

    expect(screen.getByText(/Standard/i)).toBeTruthy();
    expect(screen.getByText(/Express/i)).toBeTruthy();
    expect(bodyText()).toContain(standardPrice);
    expect(bodyText()).toContain(expressPrice);
  });

  it("defaults to Standard shipping", async () => {
    seed([product()]);
    await mount();

    const standardRadio = screen.getByRole("radio", { name: /Standard/i }) as HTMLInputElement;
    expect(standardRadio.checked).toBe(true);
  });

  it("switches the shipping line and the total when Express is selected", async () => {
    const unitPrice = 22900;
    seed([product({ unitPrice })]);
    await mount();

    const standardShipping = shippingCost("FR", unitPrice, "standard");
    const expressShipping = shippingCost("FR", unitPrice, "express");
    expect(bodyText()).toContain(formatPrice(unitPrice + standardShipping));

    const expressRadio = screen.getByRole("radio", { name: /Express/i });
    await act(async () => {
      fireEvent.click(expressRadio);
    });

    await waitFor(() => expect(bodyText()).toContain(formatPrice(expressShipping)));
    expect(bodyText()).toContain(formatPrice(unitPrice + expressShipping));
  });

  it("always charges the Express rate even above the free-shipping threshold", async () => {
    const unitPrice = 30000; // above FREE_SHIPPING_THRESHOLD (10000)
    seed([product({ unitPrice })]);
    await mount();

    const expressRadio = screen.getByRole("radio", { name: /Express/i });
    await act(async () => {
      fireEvent.click(expressRadio);
    });

    const expressShipping = shippingCost("FR", unitPrice, "express");
    expect(expressShipping).toBeGreaterThan(0);
    await waitFor(() => expect(bodyText()).toContain(formatPrice(expressShipping)));
    expect(bodyText()).not.toContain("Free");
  });
});
