import { describe, it, expect } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import CartViewDefault, { CartView } from "../../components/cart/CartView";

/**
 * This file used to be the full contract for the old single-page French
 * cart UI (quantity steppers per line, a "Pays de livraison" select, an
 * "E-mail" field, a "Payer" button, and a `{items, customer, country}`
 * payload with no shippingAddress/shippingMethod). That UI has been fully
 * replaced by the screen-06 ("Payment") redesign: a 3-step indicator, a full
 * shipping/billing address form, a Standard/Express shipping method
 * selector, and a read-only order summary — covered by the new
 * step-indicator.test.tsx, address-form.test.tsx, shipping-method.test.tsx
 * and order-summary-payment.test.tsx files. Those superseded assertions
 * (per-line quantity editing, the old field labels, the old payload shape)
 * have been removed here rather than kept failing, since they test UI that
 * no longer exists by design. The two checks below are the only ones that
 * are not covered elsewhere and still apply to the new component.
 */

describe("CartView", () => {
  it("is exported both as default and named", () => {
    expect(CartViewDefault).toBe(CartView);
  });

  it("shows the empty state with a link to /boutique", async () => {
    render(<CartView />);
    await waitFor(() => expect(screen.getByText(/Your cart is empty/i)).toBeTruthy());
    const links = screen.getAllByRole("link") as HTMLAnchorElement[];
    expect(links.some((a) => a.getAttribute("href") === "/boutique")).toBe(true);
  });
});
