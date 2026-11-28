import { describe, it, expect, afterEach } from "vitest";
import { render, cleanup } from "@testing-library/react";
import { PriceTag } from "@lf/ui/product/PriceTag";
import { norm } from "./setup";

const P = PriceTag as any;
afterEach(cleanup);

describe("PriceTag", () => {
  it("renders the formatted dollar price", () => {
    const { container } = render(<P cents={22900} />);
    expect(norm(container.textContent)).toContain("$229.00");
  });
  it("has an element with data-price equal to the cents", () => {
    const { container } = render(<P cents={12950} />);
    expect(container.querySelector('[data-price="12950"]')).not.toBeNull();
  });
  it("data-price element holds the formatted price", () => {
    const { container } = render(<P cents={12950} />);
    expect(norm(container.querySelector("[data-price]")?.textContent)).toContain("$129.50");
  });
});
