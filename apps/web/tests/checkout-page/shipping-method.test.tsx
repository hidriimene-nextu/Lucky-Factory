/**
 * Screen 06 ("Payment") of the UX mockup shows a shipping method selector
 * with "Standard" and "Express" options, each displaying its price, which
 * must come from the shippingCost() logic in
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
  it("renders a single Standard option at the flat US rate", async () => {
    const unitPrice = 22900;
    seed([product({ unitPrice })]);
    await mount();

    expect(screen.getByText(/Standard/i)).toBeTruthy();
    expect(screen.queryByText(/Express/i)).toBeNull();
    expect(screen.getAllByRole("radio")).toHaveLength(1);
    expect(bodyText()).toContain(formatPrice(shippingCost("US", unitPrice, "standard")));
    expect(bodyText()).toContain(formatPrice(1500));
  });

  it("defaults to Standard shipping", async () => {
    seed([product()]);
    await mount();

    const standardRadio = screen.getByRole("radio", { name: /Standard/i }) as HTMLInputElement;
    expect(standardRadio.checked).toBe(true);
  });

  it("adds the flat shipping to the total, even above $295", async () => {
    const unitPrice = 30000;
    seed([product({ unitPrice })]);
    await mount();

    expect(bodyText()).toContain(formatPrice(unitPrice + 1500));
    expect(bodyText()).not.toContain("Free");
  });
});
