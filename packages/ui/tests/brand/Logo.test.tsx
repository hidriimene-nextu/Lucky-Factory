import { describe, it, expect, afterEach, beforeEach } from "vitest";
import { render, cleanup } from "@testing-library/react";
import { Logo, LOGO_SRC } from "@lf/ui/brand/Logo";
import { stubMatchMedia } from "./setup";

const L = Logo as any;
beforeEach(stubMatchMedia);
afterEach(cleanup);

describe("Logo", () => {
  it("root has role img and aria-label 'Lucky Factory'", () => {
    const { container } = render(<L />);
    const root = container.firstElementChild as Element;
    expect(root.getAttribute("role")).toBe("img");
    expect(root.getAttribute("aria-label")).toBe("Lucky Factory");
  });
  it("renders the official chrome logo image", () => {
    const { container } = render(<L />);
    const img = container.querySelector("img");
    expect(img).not.toBeNull();
    expect(img!.getAttribute("src")).toBe(LOGO_SRC);
    expect(LOGO_SRC).toBe("/brand/logo.webp");
  });
  it("applies a height class per size", () => {
    const { container } = render(<L size="lg" />);
    expect(container.querySelector("img")!.className).toMatch(/h-16/);
  });
});
