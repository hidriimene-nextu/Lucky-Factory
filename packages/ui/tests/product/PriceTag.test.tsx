import { describe, it, expect, afterEach } from "vitest";
import { render, cleanup } from "@testing-library/react";
import { PriceTag } from "@lf/ui/product/PriceTag";
import { norm } from "./setup";

const P = PriceTag as any;
afterEach(cleanup);

describe("PriceTag", () => {
  it("renders the formatted price", () => {
    const { container } = render(<P cents={19000} />);
    expect(norm(container.textContent)).toContain("190,00 €");
  });
  it("element with data-price holds the price text", () => {
    const { container } = render(<P cents={12950} />);
    const el = container.querySelector('[data-price="12950"]');
    expect(el).not.toBeNull();
    expect(norm(el!.textContent)).toContain("129,50 €");
  });
});
