import { describe, it, expect, afterEach, beforeEach } from "vitest";
import { render, cleanup, screen, fireEvent } from "@testing-library/react";
import { ProductCard } from "@lf/ui/product/ProductCard";
import { makeProduct, stubMatchMedia, norm } from "./setup";

const PC = ProductCard as any;
beforeEach(stubMatchMedia);
afterEach(cleanup);

// Each card's heart names its product, so several cards on a page stay distinguishable.
const fav = () => screen.getByRole("button", { name: /^Add .+ to favourites$/ });

describe("ProductCard", () => {
  it("links to /boutique/<slug> by default", () => {
    const { container } = render(<PC product={makeProduct()} />);
    expect(container.querySelector('a[href="/boutique/sac-jean-bleu"]')).not.toBeNull();
  });
  it("uses the href prop when given", () => {
    const { container } = render(<PC product={makeProduct()} href="/x/y" />);
    expect(container.querySelector('a[href="/x/y"]')).not.toBeNull();
  });
  it("default image src is /generated/<first imageKey>.webp", () => {
    const { container } = render(<PC product={makeProduct()} />);
    expect(container.querySelector("img")!.getAttribute("src")).toBe("/generated/sac-jean-bleu-1.webp");
  });
  it("uses the imageSrc prop when given", () => {
    const { container } = render(<PC product={makeProduct()} imageSrc="/img/a.png" />);
    expect(container.querySelector("img")!.getAttribute("src")).toBe("/img/a.png");
  });
  it("image alt contains the product name", () => {
    const { container } = render(<PC product={makeProduct()} />);
    expect(container.querySelector("img")!.getAttribute("alt")).toContain("Blue Denim Tote");
  });
  it("shows the product name", () => {
    const { container } = render(<PC product={makeProduct()} />);
    expect(container.textContent).toContain("Blue Denim Tote");
  });
  it("shows the euro price", () => {
    const { container } = render(<PC product={makeProduct()} />);
    expect(norm(container.textContent)).toContain("$129.50");
  });
  it("renders the price via PriceTag (data-price)", () => {
    const { container } = render(<PC product={makeProduct()} />);
    expect(container.querySelector('[data-price="12950"]')).not.toBeNull();
  });
  it("has a favourite button, not pressed initially", () => {
    render(<PC product={makeProduct()} />);
    expect(fav().getAttribute("aria-pressed")).toBe("false");
  });
  it("favourite button toggles aria-pressed on click", () => {
    render(<PC product={makeProduct()} />);
    fireEvent.click(fav());
    expect(fav().getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(fav());
    expect(fav().getAttribute("aria-pressed")).toBe("false");
  });
  it("favourite click does not navigate the card link", () => {
    const { container } = render(<PC product={makeProduct()} />);
    const btn = fav();
    let navigated = false;
    container.addEventListener("click", (e) => {
      const insideLink = !!(e.target as Element).closest("a");
      if (insideLink && !e.defaultPrevented) navigated = true;
    });
    fireEvent.click(btn);
    expect(navigated).toBe(false);
  });
  it("renders an arrow svg", () => {
    const { container } = render(<PC product={makeProduct()} />);
    expect(container.querySelectorAll("svg").length).toBeGreaterThanOrEqual(2);
  });
  it("renders one data-kind element per product badge", () => {
    const { container } = render(<PC product={makeProduct({ badges: ["nouveaute", "upcycle"] })} />);
    const kinds = Array.from(container.querySelectorAll("[data-kind]")).map((e) => e.getAttribute("data-kind"));
    expect(kinds.sort()).toEqual(["nouveaute", "upcycle"]);
  });
  it("renders no badges when none", () => {
    const { container } = render(<PC product={makeProduct()} />);
    expect(container.querySelectorAll("[data-kind]").length).toBe(0);
  });
  it("shows 'Sold out' when stock is 0", () => {
    const { container } = render(<PC product={makeProduct({ stock: 0 })} />);
    expect(container.textContent).toContain("Sold out");
  });
  it("sets data-soldout=true when stock is 0", () => {
    const { container } = render(<PC product={makeProduct({ stock: 0 })} />);
    expect(container.querySelector('[data-soldout="true"]')).not.toBeNull();
  });
  it("does not show sold out when in stock", () => {
    const { container } = render(<PC product={makeProduct()} />);
    expect(container.textContent).not.toContain("Sold out");
    expect(container.querySelector('[data-soldout="true"]')).toBeNull();
  });
});
