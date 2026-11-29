import { describe, expect, it } from "vitest";
import type { CustomizationRequest, Product } from "@lf/core/schemas";
import { shippingCost } from "@lf/core/pricing";
import {
  addItem,
  cartTotals,
  customizationToCartItem,
  emptyCart,
  parseCart,
  productToCartItem,
  removeItem,
  serializeCart,
  setQty,
  type Cart,
  type CartItem,
} from "@lf/core/cart";

function product(over: Partial<Product> = {}): Product {
  return {
    id: "p1",
    slug: "sac-bleu",
    name: "Sac bleu",
    description: "d",
    story: "s",
    price: 4500,
    material: "coton",
    fabricId: "f1",
    bagModelId: "b1",
    stock: 5,
    isUnique: false,
    badges: [],
    imageKeys: ["img/p1-a.jpg", "img/p1-b.jpg"],
    createdAt: new Date("2026-01-01"),
    ...over,
  } as unknown as Product;
}

function customization(over: Partial<CustomizationRequest> = {}): CustomizationRequest {
  return {
    id: "c1",
    imageUrl: "https://x/y.jpg",
    analysis: {} as CustomizationRequest["analysis"],
    previewUrl: null,
    bagModelId: "b1",
    options: { anses: "courtes", details: [] },
    price: 7900,
    status: "pending",
    reviewNote: null,
    createdAt: new Date("2026-01-01"),
    ...over,
  } as unknown as CustomizationRequest;
}

function item(over: Partial<CartItem> = {}): CartItem {
  return {
    key: "product:p1",
    kind: "product",
    productId: "p1",
    customizationId: null,
    name: "Sac bleu",
    unitPrice: 4500,
    quantity: 1,
    imageKey: "img/p1-a.jpg",
    isUnique: false,
    ...over,
  };
}

const uniqueItem = () =>
  item({ key: "product:u1", productId: "u1", name: "Pièce unique", isUnique: true });

function deepClone<T>(v: T): T {
  return JSON.parse(JSON.stringify(v));
}

describe("emptyCart", () => {
  it("returns a cart with no items", () => {
    expect(emptyCart()).toEqual({ items: [] });
  });

  it("returns a fresh object each call", () => {
    const a = emptyCart();
    a.items.push(item());
    expect(emptyCart().items).toHaveLength(0);
  });
});

describe("productToCartItem", () => {
  it("maps all fields from a product", () => {
    expect(productToCartItem(product())).toEqual({
      key: "product:p1",
      kind: "product",
      productId: "p1",
      customizationId: null,
      name: "Sac bleu",
      unitPrice: 4500,
      quantity: 1,
      imageKey: "img/p1-a.jpg",
      isUnique: false,
      slug: "sac-bleu",
    });
  });

  it("uses the first image key", () => {
    expect(productToCartItem(product({ imageKeys: ["first", "second"] })).imageKey).toBe("first");
  });

  it("carries isUnique from the product", () => {
    expect(productToCartItem(product({ isUnique: true })).isUnique).toBe(true);
  });

  it("does not mutate the product", () => {
    const p = product();
    const before = deepClone(p);
    productToCartItem(p);
    expect(deepClone(p)).toEqual(before);
  });
});

describe("customizationToCartItem", () => {
  it("maps all fields from a customization request", () => {
    expect(customizationToCartItem(customization(), "Sac sur mesure")).toEqual({
      key: "customization:c1",
      kind: "customization",
      productId: null,
      customizationId: "c1",
      name: "Sac sur mesure",
      unitPrice: 7900,
      quantity: 1,
      imageKey: "custom:c1",
      isUnique: true,
    });
  });

  it("always marks customizations unique", () => {
    expect(customizationToCartItem(customization({ id: "zz" }), "n").isUnique).toBe(true);
  });
});

describe("addItem", () => {
  it("adds a new line to an empty cart", () => {
    const c = addItem(emptyCart(), item());
    expect(c.items).toEqual([item()]);
  });

  it("sums quantities when the key already exists", () => {
    const c = addItem({ items: [item({ quantity: 2 })] }, item({ quantity: 3 }));
    expect(c.items).toHaveLength(1);
    expect(c.items[0].quantity).toBe(5);
  });

  it("keeps distinct keys as separate lines", () => {
    const c = addItem({ items: [item()] }, item({ key: "product:p2", productId: "p2" }));
    expect(c.items.map((i) => i.key)).toEqual(["product:p1", "product:p2"]);
  });

  it("caps a unique item at quantity 1 when added twice", () => {
    const c = addItem({ items: [uniqueItem()] }, uniqueItem());
    expect(c.items).toHaveLength(1);
    expect(c.items[0].quantity).toBe(1);
  });

  it("caps a new unique item with quantity > 1 at 1", () => {
    const c = addItem(emptyCart(), { ...uniqueItem(), quantity: 4 });
    expect(c.items[0].quantity).toBe(1);
  });

  it("does not mutate the input cart", () => {
    const cart: Cart = { items: [item({ quantity: 2 })] };
    const before = deepClone(cart);
    addItem(cart, item());
    expect(cart).toEqual(before);
  });

  it("does not mutate the added item", () => {
    const it2 = item({ quantity: 2 });
    const before = deepClone(it2);
    addItem({ items: [item()] }, it2);
    expect(it2).toEqual(before);
  });
});

describe("removeItem", () => {
  it("removes the line with the given key", () => {
    const c = removeItem(
      { items: [item(), item({ key: "product:p2", productId: "p2" })] },
      "product:p1",
    );
    expect(c.items.map((i) => i.key)).toEqual(["product:p2"]);
  });

  it("is a no-op for an unknown key", () => {
    const c = removeItem({ items: [item()] }, "product:nope");
    expect(c.items).toEqual([item()]);
  });

  it("does not mutate the input cart", () => {
    const cart: Cart = { items: [item()] };
    const before = deepClone(cart);
    removeItem(cart, "product:p1");
    expect(cart).toEqual(before);
  });
});

describe("setQty", () => {
  it("sets the quantity of a line", () => {
    expect(setQty({ items: [item()] }, "product:p1", 4).items[0].quantity).toBe(4);
  });

  it("removes the line when qty is 0", () => {
    expect(setQty({ items: [item()] }, "product:p1", 0).items).toEqual([]);
  });

  it("removes the line when qty is negative", () => {
    expect(setQty({ items: [item()] }, "product:p1", -3).items).toEqual([]);
  });

  it("caps a unique item at 1", () => {
    expect(setQty({ items: [uniqueItem()] }, "product:u1", 5).items[0].quantity).toBe(1);
  });

  it("floors non-integer quantities", () => {
    expect(setQty({ items: [item()] }, "product:p1", 2.7).items[0].quantity).toBe(2);
  });

  it("removes the line when floored qty is 0", () => {
    expect(setQty({ items: [item()] }, "product:p1", 0.5).items).toEqual([]);
  });

  it("leaves other lines untouched", () => {
    const other = item({ key: "product:p2", productId: "p2", quantity: 3 });
    const c = setQty({ items: [item(), other] }, "product:p1", 2);
    expect(c.items[1]).toEqual(other);
  });

  it("does not mutate the input cart", () => {
    const cart: Cart = { items: [item({ quantity: 2 })] };
    const before = deepClone(cart);
    setQty(cart, "product:p1", 7);
    expect(cart).toEqual(before);
  });
});

describe("cartTotals", () => {
  it("returns zeros for an empty cart (no shipping)", () => {
    expect(cartTotals(emptyCart(), "FR")).toEqual({ count: 0, subtotal: 0, shipping: 0, total: 0 });
  });

  it("count is the sum of quantities", () => {
    const c: Cart = { items: [item({ quantity: 2 }), item({ key: "product:p2", quantity: 3 })] };
    expect(cartTotals(c, "FR").count).toBe(5);
  });

  it("subtotal is sum of unitPrice * quantity", () => {
    const c: Cart = {
      items: [item({ unitPrice: 1000, quantity: 2 }), item({ key: "product:p2", unitPrice: 2500 })],
    };
    expect(cartTotals(c, "FR").subtotal).toBe(4500);
  });

  it("total is subtotal + shipping", () => {
    const c: Cart = { items: [item({ unitPrice: 3000 })] };
    const t = cartTotals(c, "FR");
    expect(t.total).toBe(t.subtotal + t.shipping);
  });

  it("contract: FR subtotal 9000 -> shipping 690", () => {
    const c: Cart = { items: [item({ unitPrice: 4500, quantity: 2 })] };
    const t = cartTotals(c, "FR");
    expect(t.subtotal).toBe(9000);
    expect(t.shipping).toBe(shippingCost("FR", 9000));
    expect(t.shipping).toBe(690);
    expect(t.total).toBe(9690);
  });

  it("contract: FR subtotal 29500 -> free shipping", () => {
    const c: Cart = { items: [item({ unitPrice: 14750, quantity: 2 })] };
    const t = cartTotals(c, "FR");
    expect(t.subtotal).toBe(29500);
    expect(t.shipping).toBe(shippingCost("FR", 29500));
    expect(t.shipping).toBe(0);
  });

  it("uses shippingCost for other EU countries", () => {
    const c: Cart = { items: [item({ unitPrice: 2000 })] };
    expect(cartTotals(c, "DE").shipping).toBe(shippingCost("DE", 2000));
  });

  it("does not mutate the input cart", () => {
    const cart: Cart = { items: [item({ quantity: 2 })] };
    const before = deepClone(cart);
    cartTotals(cart, "FR");
    expect(cart).toEqual(before);
  });
});

describe("serializeCart / parseCart", () => {
  it("serializeCart returns a string", () => {
    expect(typeof serializeCart({ items: [item()] })).toBe("string");
  });

  it("round-trip preserves the cart", () => {
    const cart: Cart = {
      items: [item({ quantity: 3 }), customizationToCartItem(customization(), "Sur mesure")],
    };
    expect(parseCart(serializeCart(cart))).toEqual(cart);
  });

  it("round-trip preserves an empty cart", () => {
    expect(parseCart(serializeCart(emptyCart()))).toEqual(emptyCart());
  });

  it("parseCart(null) returns an empty cart", () => {
    expect(parseCart(null)).toEqual({ items: [] });
  });

  it("parseCart(undefined) returns an empty cart", () => {
    expect(parseCart(undefined)).toEqual({ items: [] });
  });

  it("parseCart of invalid JSON returns an empty cart", () => {
    expect(parseCart("{not json")).toEqual({ items: [] });
  });

  it("parseCart of a non-object JSON returns an empty cart", () => {
    expect(parseCart("42")).toEqual({ items: [] });
  });

  it("parseCart of an object without items returns an empty cart", () => {
    expect(parseCart(JSON.stringify({ foo: 1 }))).toEqual({ items: [] });
  });

  it("parseCart with items not an array returns an empty cart", () => {
    expect(parseCart(JSON.stringify({ items: "x" }))).toEqual({ items: [] });
  });

  it("parseCart with a malformed item returns an empty cart", () => {
    const raw = JSON.stringify({ items: [{ key: "product:p1", quantity: "two" }] });
    expect(parseCart(raw)).toEqual({ items: [] });
  });

  it("serializeCart does not mutate the cart", () => {
    const cart: Cart = { items: [item()] };
    const before = deepClone(cart);
    serializeCart(cart);
    expect(cart).toEqual(before);
  });
});
