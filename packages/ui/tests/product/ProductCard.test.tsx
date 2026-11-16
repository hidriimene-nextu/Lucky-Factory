import { describe, it, expect, afterEach, beforeEach } from "vitest";
import { render, cleanup } from "@testing-library/react";
import { ProductCard } from "@lf/ui/product/ProductCard";
import { makeProduct, stubMatchMedia, norm } from "./setup";

const PC = ProductCard as any;
beforeEach(stubMatchMedia);
afterEach(cleanup);

describe("ProductCard", () => {
  it("links to /boutique/<slug> by default", () => {
    const { container } = render(<PC product={makeProduct()} />);
    expect(container.querySelector("a")!.getAttribute("href")).toBe("/boutique/sac-jean-bleu");
  });
  it("uses href prop when given", () => {
    const { container } = render(<PC product={makeProduct()} href="/x/y" />);
    expect(container.querySelector("a")!.getAttribute("href")).toBe("/x/y");
  });
  it("default image src is /generated/<first imageKey>.webp", () => {
    const { container } = render(<PC product={makeProduct()} />);
    expect(container.querySelector("img")!.getAttribute("src")).toBe("/generated/sac-jean-bleu-1.webp");
  });
  it("uses imageSrc prop when given", () => {
    const { container } = render(<PC product={makeProduct()} imageSrc="/img/a.png" />);
    expect(container.querySelector("img")!.getAttribute("src")).toBe("/img/a.png");
  });
  it("image alt contains the product name", () => {
    const { container } = render(<PC product={makeProduct()} />);
    expect(container.querySelector("img")!.getAttribute("alt")).toContain("Sac Jean Bleu");
  });
  it("shows the product name", () => {
    const { container } = render(<PC product={makeProduct()} />);
    expect(container.textContent).toContain("Sac Jean Bleu");
  });
  it("shows the material label", () => {
    const { container } = render(<PC product={makeProduct({ material: "simili-cuir" } as any)} />);
    expect(container.textContent).toContain("Simili cuir");
  });
  it("shows the formatted price", () => {
    const { container } = render(<PC product={makeProduct()} />);
    expect(norm(container.textContent)).toContain("129,50 €");
  });
  it("renders one Badge per product badge", () => {
    const { container } = render(<PC product={makeProduct({ badges: ["nouveaute", "upcycle"] })} />);
    const kinds = Array.from(container.querySelectorAll("[data-kind]")).map((e) => e.getAttribute("data-kind"));
    expect(kinds.sort()).toEqual(["nouveaute", "upcycle"]);
    expect(container.textContent).toContain("NOUVEAUTÉ");
  });
  it("renders no badges when none", () => {
    const { container } = render(<PC product={makeProduct()} />);
    expect(container.querySelectorAll("[data-kind]").length).toBe(0);
  });
  it("is wrapped in TiltCard (data-motion present)", () => {
    const { container } = render(<PC product={makeProduct()} />);
    expect(container.querySelector("[data-motion]")).not.toBeNull();
  });
  it("shows 'Pièce unique' when isUnique", () => {
    const { container } = render(<PC product={makeProduct({ isUnique: true })} />);
    expect(container.textContent).toContain("Pièce unique");
  });
  it("hides 'Pièce unique' when not unique", () => {
    const { container } = render(<PC product={makeProduct()} />);
    expect(container.textContent).not.toContain("Pièce unique");
  });
  it("shows 'Épuisé' and data-soldout=true when stock is 0", () => {
    const { container } = render(<PC product={makeProduct({ stock: 0 })} />);
    expect(container.textContent).toContain("Épuisé");
    expect(container.querySelector('[data-soldout="true"]')).not.toBeNull();
  });
  it("does not show sold out when in stock", () => {
    const { container } = render(<PC product={makeProduct()} />);
    expect(container.textContent).not.toContain("Épuisé");
    expect(container.querySelector('[data-soldout="true"]')).toBeNull();
  });
});
