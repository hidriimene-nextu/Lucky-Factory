import { describe, it, expect, afterEach } from "vitest";
import { renderHook, act, cleanup, waitFor } from "@testing-library/react";
import { CART_STORAGE_KEY, useCart } from "@lf/ui/cart/use-cart";
import { serializeCart, parseCart, type CartItem } from "@lf/core/cart";

const item = (over: Partial<CartItem> = {}): CartItem => ({
  key: "product:p1",
  kind: "product",
  productId: "p1",
  customizationId: null,
  name: "Veste",
  unitPrice: 4000,
  quantity: 1,
  imageKey: "img/p1.jpg",
  isUnique: false,
  ...over,
});

const stored = () => parseCart(window.localStorage.getItem("lf-cart"));

async function mount(country?: string) {
  const r = renderHook(() => (country ? useCart(country) : useCart()));
  await waitFor(() => expect(r.result.current.ready).toBe(true));
  return r;
}

afterEach(() => {
  cleanup();
  window.localStorage.clear();
});

describe("useCart", () => {
  it("exposes CART_STORAGE_KEY = 'lf-cart'", () => {
    expect(CART_STORAGE_KEY).toBe("lf-cart");
  });

  it("loads existing storage after mount and becomes ready", async () => {
    window.localStorage.setItem("lf-cart", serializeCart({ items: [item({ quantity: 2 })] }));
    const { result } = await mount();
    expect(result.current.cart.items).toHaveLength(1);
    expect(result.current.cart.items[0]!.quantity).toBe(2);
  });

  it("invalid stored data yields an empty cart", async () => {
    window.localStorage.setItem("lf-cart", "{not json");
    const { result } = await mount();
    expect(result.current.cart.items).toEqual([]);
  });

  it("add persists to localStorage", async () => {
    const { result } = await mount();
    act(() => result.current.add(item()));
    await waitFor(() => expect(stored().items.map((i) => i.key)).toEqual(["product:p1"]));
  });

  it("adding the same key increases quantity", async () => {
    const { result } = await mount();
    act(() => result.current.add(item()));
    act(() => result.current.add(item({ quantity: 2 })));
    expect(result.current.cart.items).toHaveLength(1);
    expect(result.current.cart.items[0]!.quantity).toBe(3);
  });

  it("unique items stay capped at quantity 1", async () => {
    const { result } = await mount();
    act(() => result.current.add(item({ isUnique: true })));
    act(() => result.current.add(item({ isUnique: true })));
    expect(result.current.cart.items[0]!.quantity).toBe(1);
  });

  it("remove deletes the line and persists", async () => {
    const { result } = await mount();
    act(() => result.current.add(item()));
    act(() => result.current.add(item({ key: "product:p2", productId: "p2" })));
    act(() => result.current.remove("product:p1"));
    expect(result.current.cart.items.map((i) => i.key)).toEqual(["product:p2"]);
    await waitFor(() => expect(stored().items.map((i) => i.key)).toEqual(["product:p2"]));
  });

  it("setQty updates the quantity", async () => {
    const { result } = await mount();
    act(() => result.current.add(item()));
    act(() => result.current.setQty("product:p1", 5));
    expect(result.current.cart.items[0]!.quantity).toBe(5);
    await waitFor(() => expect(stored().items[0]?.quantity).toBe(5));
  });

  it("clear empties the cart and storage", async () => {
    const { result } = await mount();
    act(() => result.current.add(item()));
    act(() => result.current.clear());
    expect(result.current.cart.items).toEqual([]);
    await waitFor(() => expect(stored().items).toEqual([]));
  });

  it("totals (FR default): 690 shipping under $295", async () => {
    const { result } = await mount();
    act(() => result.current.add(item({ unitPrice: 9999 })));
    expect(result.current.totals).toEqual({ count: 1, subtotal: 9999, shipping: 690, total: 10689 });
  });

  it("totals (FR default): free shipping at $295", async () => {
    const { result } = await mount();
    act(() => result.current.add(item({ unitPrice: 29500 })));
    expect(result.current.totals.shipping).toBe(0);
    expect(result.current.totals.total).toBe(29500);
  });

  it("syncs from a storage event for the same key", async () => {
    const { result } = await mount();
    const raw = serializeCart({ items: [item({ key: "product:x", quantity: 4 })] });
    act(() => {
      window.localStorage.setItem("lf-cart", raw);
      window.dispatchEvent(new StorageEvent("storage", { key: "lf-cart", newValue: raw }));
    });
    await waitFor(() => expect(result.current.cart.items[0]?.key).toBe("product:x"));
    expect(result.current.cart.items[0]!.quantity).toBe(4);
  });

  it("country param changes shipping (DE -> 1190)", async () => {
    const { result } = await mount("DE");
    act(() => result.current.add(item({ unitPrice: 5000 })));
    expect(result.current.totals.shipping).toBe(1190);
  });
});
