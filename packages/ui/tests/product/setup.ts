import type { Product } from "@lf/core/schemas";

export function stubMatchMedia(): void {
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    writable: true,
    value: (q: string) => ({
      matches: false,
      media: q,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    }),
  });
}

export const norm = (s: string | null | undefined) => (s ?? "").replace(/[  ]/g, " ");

export function makeProduct(over: Partial<Product> = {}): Product {
  return {
    id: "p1",
    slug: "sac-jean-bleu",
    name: "Blue Denim Tote",
    description: "A tote made from recycled denim.",
    story: "Born from an old pair of jeans.",
    price: 12950,
    material: "jean",
    fabricId: "f1",
    bagModelId: "b1",
    stock: 3,
    isUnique: false,
    badges: [],
    imageKeys: ["sac-jean-bleu-1", "sac-jean-bleu-2"],
    createdAt: new Date("2026-01-01"),
    ...over,
  } as Product;
}
