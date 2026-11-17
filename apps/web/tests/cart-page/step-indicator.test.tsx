/**
 * Screen 06 ("Payment") of the UX mockup shows a vertical 3-step indicator
 * on the checkout page: "1 Shipping / 2 Payment / 3 Summary", with the
 * current step (Payment, since the cart page *is* the payment step)
 * highlighted. These tests are RED until apps/web/components/cart/CartView
 * is redesigned to render that indicator.
 */
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { CartView } from "../../components/cart/CartView";
import { installBrowserMocks, product, seed, teardownBrowserMocks } from "./helpers";

beforeEach(() => {
  installBrowserMocks();
});

afterEach(() => {
  teardownBrowserMocks();
});

async function mount(): Promise<void> {
  render(<CartView />);
  await waitFor(() => expect(screen.getByLabelText(/Full name/i)).toBeTruthy());
}

describe("checkout step indicator", () => {
  it("renders exactly three steps, numbered 1 to 3, in English", async () => {
    seed([product()]);
    await mount();

    const list = screen.getByRole("list", { name: /checkout steps|progress/i });
    const items = Array.from(list.querySelectorAll("li"));
    expect(items).toHaveLength(3);

    const text = (n: number): string => (items[n]?.textContent ?? "").replace(/\s+/g, " ").trim();
    expect(text(0)).toMatch(/1.*Shipping/i);
    expect(text(1)).toMatch(/2.*Payment/i);
    expect(text(2)).toMatch(/3.*Summary/i);
  });

  it("marks the 'Payment' step as the current step", async () => {
    seed([product()]);
    await mount();

    const current = screen.getByText(/Payment/i, { selector: "[aria-current='step']" });
    expect(current).toBeTruthy();
  });

  it("does not render any French step labels", async () => {
    seed([product()]);
    await mount();

    const list = screen.getByRole("list", { name: /checkout steps|progress/i });
    const text = (list.textContent ?? "").toLowerCase();
    expect(text).not.toContain("livraison");
    expect(text).not.toContain("paiement");
    expect(text).not.toContain("récapitulatif");
  });
});
