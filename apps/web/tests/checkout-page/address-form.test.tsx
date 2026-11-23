/**
 * Screen 06 ("Payment") of the UX mockup shows a shipping address form
 * (Full name, Address, City, Postal code, Country) plus a "Billing address
 * is the same as shipping" checkbox that reveals a second address form when
 * unchecked. Lives on the standalone /panier/commande checkout page since
 * the cart/checkout split. RED until
 * apps/web/components/cart/CheckoutView is implemented.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { CheckoutView } from "../../components/cart/CheckoutView";
import { installBrowserMocks, product, seed, teardownBrowserMocks, VALID_ADDRESS } from "./helpers";

let fetchMock: ReturnType<typeof vi.fn>;

beforeEach(() => {
  const mocks = installBrowserMocks();
  fetchMock = mocks.fetchMock;
});

afterEach(() => {
  teardownBrowserMocks();
});

async function mount(): Promise<void> {
  render(<CheckoutView />);
  await waitFor(() => expect(screen.getByLabelText(/Full name/i)).toBeTruthy());
}

describe("shipping address form", () => {
  it("renders the five required shipping fields in English", async () => {
    seed([product()]);
    await mount();

    expect(screen.getByLabelText(/Full name/i)).toBeTruthy();
    expect(screen.getByLabelText(/^Address/i)).toBeTruthy();
    expect(screen.getByLabelText(/City/i)).toBeTruthy();
    expect(screen.getByLabelText(/Postal code/i)).toBeTruthy();
    expect(screen.getByLabelText(/Country/i)).toBeTruthy();
  });

  it("marks the shipping fields as required", async () => {
    seed([product()]);
    await mount();

    for (const label of [/Full name/i, /^Address/i, /City/i, /Postal code/i]) {
      const field = screen.getByLabelText(label) as HTMLInputElement;
      expect(field.required).toBe(true);
    }
  });

  it("blocks submission and does not call /api/checkout when required fields are empty", async () => {
    seed([product()]);
    await mount();

    const payButton = screen.getByRole("button", { name: /Pay/i });
    await act(async () => {
      fireEvent.click(payButton);
    });

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("shows the billing checkbox checked by default and hides a second address form", async () => {
    seed([product()]);
    await mount();

    const checkbox = screen.getByRole("checkbox", {
      name: /Billing address.*same as shipping/i,
    }) as HTMLInputElement;
    expect(checkbox.checked).toBe(true);

    // Only one "Full name" field (shipping) while billing mirrors it.
    expect(screen.getAllByLabelText(/Full name/i)).toHaveLength(1);
  });

  it("reveals a distinct billing address form when the checkbox is unchecked", async () => {
    seed([product()]);
    await mount();

    const checkbox = screen.getByRole("checkbox", {
      name: /Billing address.*same as shipping/i,
    });
    await act(async () => {
      fireEvent.click(checkbox);
    });

    await waitFor(() => expect(screen.getAllByLabelText(/Full name/i).length).toBeGreaterThan(1));
    expect(screen.getAllByLabelText(/^Address/i).length).toBeGreaterThan(1);
    expect(screen.getAllByLabelText(/City/i).length).toBeGreaterThan(1);
  });

  it("accepts the full valid address without validation errors", async () => {
    seed([product()]);
    await mount();

    fireEvent.change(screen.getByLabelText(/Full name/i), { target: { value: VALID_ADDRESS.fullName } });
    fireEvent.change(screen.getByLabelText(/^Address/i), { target: { value: VALID_ADDRESS.line1 } });
    fireEvent.change(screen.getByLabelText(/City/i), { target: { value: VALID_ADDRESS.city } });
    fireEvent.change(screen.getByLabelText(/Postal code/i), { target: { value: VALID_ADDRESS.postalCode } });

    expect(screen.queryByText(/required|invalid/i)).toBeNull();
  });
});
