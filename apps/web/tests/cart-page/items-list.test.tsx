/**
 * Post cart/checkout split: the standalone /panier page shows an editable
 * list of cart lines (CartItemsList) — photo, name, unit price, a +/-
 * quantity control, a "Remove" button and a subtotal — plus a
 * "Proceed to checkout" link to /panier/commande. RED until
 * apps/web/components/cart/CartItemsList is implemented.
 */
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { formatPrice } from "@lf/ui/product/format";
import { CartItemsList } from "../../components/cart/CartItemsList";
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
  render(<CartItemsList />);
  await waitFor(() => expect(screen.queryByText(/Proceed to checkout|Your cart is empty/i)).toBeTruthy());
}

describe("CartItemsList", () => {
  it("renders one row per cart item with a thumbnail, name, price and quantity", async () => {
    seed([product({ unitPrice: 22900, quantity: 2 })]);
    await mount();

    expect(screen.getByText(/Studded Bag Burgundy/i)).toBeTruthy();
    expect(document.querySelector("img")).toBeTruthy();
    expect(bodyText()).toContain(formatPrice(22900 * 2));
  });

  it("shows the subtotal in dollars (en-US format)", async () => {
    seed([product({ unitPrice: 22900, quantity: 2 })]);
    await mount();

    expect(bodyText()).toMatch(/\$458\.00/);
  });

  it("increases the quantity and recalculates the subtotal when + is clicked", async () => {
    seed([product({ unitPrice: 22900, quantity: 1 })]);
    await mount();

    const increase = screen.getByRole("button", { name: /Increase quantity/i });
    await act(async () => {
      fireEvent.click(increase);
    });

    await waitFor(() => expect(bodyText()).toContain(formatPrice(22900 * 2)));
  });

  it("decreases the quantity and recalculates the subtotal when - is clicked", async () => {
    seed([product({ unitPrice: 22900, quantity: 2 })]);
    await mount();

    const decrease = screen.getByRole("button", { name: /Decrease quantity/i });
    await act(async () => {
      fireEvent.click(decrease);
    });

    await waitFor(() => expect(bodyText()).toContain(formatPrice(22900 * 1)));
  });

  it("removes the line when Remove is clicked", async () => {
    seed([product({ key: "product:p1", name: "Studded Bag Burgundy" }), product({ key: "product:p2", name: "Other Bag" })]);
    await mount();

    expect(screen.getByText(/Other Bag/i)).toBeTruthy();
    const removeButtons = screen.getAllByRole("button", { name: /Remove/i });
    await act(async () => {
      fireEvent.click(removeButtons[1] ?? removeButtons[0]);
    });

    await waitFor(() => expect(screen.queryByText(/Other Bag/i)).toBeNull());
    expect(screen.getByText(/Studded Bag Burgundy/i)).toBeTruthy();
  });

  it("shows the empty-cart state with a link to /boutique when the cart has no items", async () => {
    seed([]);
    await mount();

    expect(screen.getByText(/Your cart is empty/i)).toBeTruthy();
    const links = screen.getAllByRole("link") as HTMLAnchorElement[];
    expect(links.some((a) => a.getAttribute("href") === "/boutique")).toBe(true);
  });

  it("renders a 'Proceed to checkout' link to /panier/commande when the cart has items", async () => {
    seed([product()]);
    await mount();

    const link = screen.getByRole("link", { name: /Proceed to checkout/i }) as HTMLAnchorElement;
    expect(link.getAttribute("href")).toBe("/panier/commande");
  });

  it("shows a 'log in to complete your order' note for a signed-out visitor", async () => {
    seed([product()]);
    render(<CartItemsList signedIn={false} />);
    await waitFor(() => expect(screen.queryByText(/Proceed to checkout/i)).toBeTruthy());

    const link = screen.getByRole("link", { name: /log in/i }) as HTMLAnchorElement;
    expect(link.getAttribute("href")).toBe("/connexion?next=/panier/commande");
  });

  it("hides the log-in note when the visitor is signed in", async () => {
    seed([product()]);
    render(<CartItemsList signedIn />);
    await waitFor(() => expect(screen.queryByText(/Proceed to checkout/i)).toBeTruthy());

    expect(screen.queryByRole("link", { name: /log in/i })).toBeNull();
  });
});
