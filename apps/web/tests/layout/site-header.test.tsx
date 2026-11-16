import type { ComponentType } from "react";
import { cleanup, render, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { CART_STORAGE_KEY } from "@lf/ui/cart/use-cart";
import { addItem, emptyCart, serializeCart, type CartItem } from "@lf/core/cart";
import * as SiteHeaderModule from "../../components/layout/SiteHeader";
import { stubBrowserApis } from "./setup-env";

function item(id: string, quantity: number): CartItem {
  return {
    key: `product:${id}`,
    kind: "product",
    productId: id,
    customizationId: null,
    name: `Sac ${id}`,
    unitPrice: 12000,
    quantity,
    imageKey: id,
    isUnique: false,
  };
}

const mod = SiteHeaderModule as unknown as Record<string, ComponentType>;
const SiteHeader = mod.SiteHeader ?? mod.default;

function cartLink(container: HTMLElement): HTMLAnchorElement | null {
  return container.querySelector<HTMLAnchorElement>('a[href="/panier"]');
}

beforeEach(() => {
  stubBrowserApis();
  window.localStorage.clear();
});

afterEach(() => {
  cleanup();
  window.localStorage.clear();
});

describe("SiteHeader", () => {
  it("renders a cart link to /panier", () => {
    const { container } = render(<SiteHeader />);
    expect(cartLink(container)).not.toBeNull();
  });

  it("shows the stored cart item count (sum of quantities) after mount", async () => {
    const cart = addItem(addItem(emptyCart(), item("a", 1)), item("b", 2));
    window.localStorage.setItem(CART_STORAGE_KEY, serializeCart(cart));
    const { container } = render(<SiteHeader />);
    await waitFor(() => {
      expect(cartLink(container)?.textContent ?? "").toContain("3");
    });
  });
});
