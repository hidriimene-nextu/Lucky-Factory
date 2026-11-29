import { describe, expect, it } from "vitest";
import { parseCart, serializeCart, type CartItem } from "@lf/core/cart";

const custom = (imageUrl?: string): CartItem => ({
  key: "customization:abc",
  kind: "customization",
  productId: null,
  customizationId: "abc",
  name: "Custom bag – Lucky Hobo",
  unitPrice: 25000,
  quantity: 1,
  imageKey: "custom:abc",
  ...(imageUrl ? { imageUrl } : {}),
  isUnique: true,
});

describe("cart line preview image (custom bags)", () => {
  it("keeps the AI preview URL of a custom bag", () => {
    const url = "https://replicate.delivery/xyz/preview.webp";
    expect(parseCart(serializeCart({ items: [custom(url)] })).items[0]!.imageUrl).toBe(url);
  });
  it("keeps a site-relative preview path", () => {
    expect(parseCart(serializeCart({ items: [custom("/generated/model-lucky-hobo.webp")] })).items[0]!.imageUrl).toBe(
      "/generated/model-lucky-hobo.webp",
    );
  });
  it("drops a data: URI (could fill localStorage) without dropping the line", () => {
    const cart = parseCart(serializeCart({ items: [custom("data:image/webp;base64,AAAA")] }));
    expect(cart.items).toHaveLength(1);
    expect(cart.items[0]!.imageUrl).toBeUndefined();
  });
  it("still reads old carts saved without imageUrl", () => {
    expect(parseCart(serializeCart({ items: [custom()] })).items[0]!.imageUrl).toBeUndefined();
  });
});

import { cartItemHref } from "@lf/core/cart";

describe("cartItemHref (open a cart line)", () => {
  it("links a product to its page", () => {
    expect(cartItemHref({ ...custom(), key: "product:p", kind: "product", productId: "p", customizationId: null, imageKey: "lucky-hobo-camel-1", slug: "lucky-hobo-camel" })).toBe("/boutique/lucky-hobo-camel");
  });
  it("derives the product page from the image key for carts saved before slugs existed", () => {
    expect(cartItemHref({ ...custom(), key: "product:p", kind: "product", productId: "p", customizationId: null, imageKey: "lucky-hobo-camel-1" })).toBe("/boutique/lucky-hobo-camel");
  });
  it("links a custom bag to the detail of the creation", () => {
    expect(cartItemHref(custom())).toBe("/profil/creations/abc");
  });
});
