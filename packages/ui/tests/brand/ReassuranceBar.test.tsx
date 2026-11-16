import { describe, it, expect, afterEach, beforeEach } from "vitest";
import { render, cleanup } from "@testing-library/react";
import { ReassuranceBar } from "@lf/ui/brand/ReassuranceBar";
import { stubMatchMedia, norm } from "./setup";

const R = ReassuranceBar as any;
beforeEach(stubMatchMedia);
afterEach(cleanup);

const DEFAULTS = ["Upcycled materials", "Premium quality", "Made in France", "Free shipping over €100"];

describe("ReassuranceBar", () => {
  it.each(DEFAULTS)("shows default item '%s'", (label) => {
    const { container } = render(<R />);
    expect(norm(container.textContent)).toContain(label);
  });
  it("default items appear in order", () => {
    const { container } = render(<R />);
    const text = norm(container.textContent);
    const idx = DEFAULTS.map((l) => text.indexOf(l));
    expect(idx.every((i) => i >= 0)).toBe(true);
    expect([...idx].sort((a, b) => a - b)).toEqual(idx);
  });
  it("renders one aria-hidden svg icon per default item", () => {
    const { container } = render(<R />);
    expect(container.querySelectorAll('svg[aria-hidden="true"]').length).toBe(4);
  });
  it("items prop overrides the defaults", () => {
    const { container } = render(<R items={[{ label: "Alpha" }, { label: "Beta" }]} />);
    const text = norm(container.textContent);
    expect(text).toContain("Alpha");
    expect(text).not.toContain("Made in France");
  });
});
