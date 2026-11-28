/**
 * Screen 06 ("Payment") of the UX mockup shows an order summary panel
 * (thumbnail, quantity, subtotal, shipping, total) and a "Pay" button with a
 * lock icon that POSTs to /api/checkout with shippingAddress + shippingMethod
 * matching the entered form (the route already accepts this shape, see
 * apps/web/app/api/checkout/route.ts). Lives on the standalone
 * /panier/commande checkout page since the cart/checkout split. RED until
 * apps/web/components/cart/CheckoutView implements this.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { shippingCost } from "@lf/core/pricing";
import { formatPrice } from "@lf/ui/product/format";
import { CheckoutView } from "../../components/cart/CheckoutView";
import { CART_STORAGE_KEY } from "@lf/ui/cart/use-cart";
import { emptyCart } from "@lf/core/cart";
import { installBrowserMocks, okResponse, product, seed, teardownBrowserMocks, VALID_ADDRESS } from "./helpers";

const norm = (s: string | null | undefined): string => (s ?? "").replace(/\s+/g, " ").trim();
const bodyText = (): string => norm(document.body.textContent);

let fetchMock: ReturnType<typeof vi.fn>;
let assignSpy: ReturnType<typeof vi.fn>;

beforeEach(() => {
  const mocks = installBrowserMocks();
  fetchMock = mocks.fetchMock;
  assignSpy = mocks.assignSpy;
});

afterEach(() => {
  teardownBrowserMocks();
});

async function mount(): Promise<void> {
  render(<CheckoutView />);
  await waitFor(() => expect(screen.getByLabelText(/Full name/i)).toBeTruthy());
}

function fillShippingAddress(): void {
  fireEvent.change(screen.getByLabelText(/Full name/i), { target: { value: VALID_ADDRESS.fullName } });
  fireEvent.change(screen.getByLabelText(/^Address/i), { target: { value: VALID_ADDRESS.line1 } });
  fireEvent.change(screen.getByLabelText(/City/i), { target: { value: VALID_ADDRESS.city } });
  fireEvent.change(screen.getByLabelText(/Postal code/i), { target: { value: VALID_ADDRESS.postalCode } });
}

describe("order summary panel", () => {
  it("shows a thumbnail, quantity and correct subtotal/shipping/total in dollars", async () => {
    const unitPrice = 22900;
    seed([product({ unitPrice, quantity: 2 })]);
    await mount();

    const summary = screen.getByRole("region", { name: /order summary/i });
    expect(summary.querySelector("img")).toBeTruthy();
    expect(summary.textContent).toMatch(/2/);

    const subtotal = unitPrice * 2;
    const shipping = shippingCost("FR", subtotal, "standard");
    expect(norm(summary.textContent)).toContain(formatPrice(subtotal));
    expect(norm(summary.textContent)).toContain(formatPrice(shipping));
    expect(norm(summary.textContent)).toContain(formatPrice(subtotal + shipping));
  });

  it("formats all dollar amounts en-US style (symbol first, dot decimals)", async () => {
    seed([product({ unitPrice: 22900 })]);
    await mount();
    expect(bodyText()).toMatch(/\$229\.00/);
  });
});

describe("Pay button", () => {
  it("renders a 'Pay' button with a lock icon", async () => {
    seed([product()]);
    await mount();

    const payButton = screen.getByRole("button", { name: /Pay/i });
    expect(payButton.querySelector('[aria-hidden="true"], svg')).toBeTruthy();
  });

  it("POSTs to /api/checkout with shippingAddress and shippingMethod matching the form", async () => {
    seed([product({ quantity: 2 })]);
    fetchMock.mockResolvedValue(okResponse({ orderId: "o1", url: "/commande/o1", simulated: true }));
    await mount();

    fillShippingAddress();
    const payButton = screen.getByRole("button", { name: /Pay/i });
    await act(async () => {
      fireEvent.click(payButton);
    });

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(String(url)).toBe("/api/checkout");
    expect(init.method).toBe("POST");

    const bodyJson = JSON.parse(String(init.body));
    expect(bodyJson.shippingAddress).toMatchObject({
      fullName: VALID_ADDRESS.fullName,
      line1: VALID_ADDRESS.line1,
      city: VALID_ADDRESS.city,
      postalCode: VALID_ADDRESS.postalCode,
      country: VALID_ADDRESS.country,
    });
    expect(bodyJson.shippingMethod).toBe("standard");
  });

  it("sends shippingMethod 'express' once Express is selected", async () => {
    seed([product()]);
    fetchMock.mockResolvedValue(okResponse({ orderId: "o1", url: "/commande/o1", simulated: true }));
    await mount();

    fillShippingAddress();
    await act(async () => {
      fireEvent.click(screen.getByRole("radio", { name: /Express/i }));
    });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /Pay/i }));
    });

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    const bodyJson = JSON.parse(String(init.body));
    expect(bodyJson.shippingMethod).toBe("express");
  });

  it("on success clears the cart and redirects to the returned url", async () => {
    seed([product()]);
    fetchMock.mockResolvedValue(okResponse({ orderId: "o1", url: "/commande/o1", simulated: true }));
    await mount();

    fillShippingAddress();
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /Pay/i }));
    });

    await waitFor(() => expect(assignSpy).toHaveBeenCalledWith("/commande/o1"));
    expect(JSON.parse(window.localStorage.getItem(CART_STORAGE_KEY) ?? "null")).toEqual(emptyCart());
  });
});

describe("empty cart", () => {
  it("shows the empty-cart message with a link back to /panier instead of the form", async () => {
    seed([]);
    render(<CheckoutView />);

    await waitFor(() => expect(screen.getByText(/Your cart is empty/i)).toBeTruthy());
    const links = screen.getAllByRole("link") as HTMLAnchorElement[];
    expect(links.some((a) => a.getAttribute("href") === "/panier")).toBe(true);
    expect(screen.queryByLabelText(/Full name/i)).toBeNull();
  });
});
