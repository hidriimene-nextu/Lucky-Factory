/**
 * Screen 06 ("Payment") of the UX mockup shows a vertical step indicator on
 * the checkout page. After the cart/checkout split the cart itself is no
 * longer a step, so the indicator now has only two steps: "1 Shipping /
 * 2 Payment", with "Payment" (the current page) highlighted. RED until
 * apps/web/components/cart/CheckoutSteps is adapted accordingly.
 */
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { CheckoutView } from "../../components/cart/CheckoutView";
import { installBrowserMocks, product, seed, teardownBrowserMocks } from "./helpers";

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

describe("checkout step indicator", () => {
  it("renders exactly two steps, numbered 1 and 2, in English", async () => {
    seed([product()]);
    await mount();

    const list = screen.getByRole("list", { name: /checkout steps|progress/i });
    const items = Array.from(list.querySelectorAll("li"));
    expect(items).toHaveLength(2);

    const text = (n: number): string => (items[n]?.textContent ?? "").replace(/\s+/g, " ").trim();
    expect(text(0)).toMatch(/1.*Shipping/i);
    expect(text(1)).toMatch(/2.*Payment/i);
  });

  it("marks the 'Payment' step as the current step", async () => {
    seed([product()]);
    await mount();

    const current = screen.getByText(/Payment/i, { selector: "[aria-current='step']" });
    expect(current).toBeTruthy();
  });

  it("does not render any French step labels or a 'Summary' step", async () => {
    seed([product()]);
    await mount();

    const list = screen.getByRole("list", { name: /checkout steps|progress/i });
    const text = (list.textContent ?? "").toLowerCase();
    expect(text).not.toContain("livraison");
    expect(text).not.toContain("paiement");
    expect(text).not.toContain("récapitulatif");
    expect(text).not.toContain("summary");
  });
});
