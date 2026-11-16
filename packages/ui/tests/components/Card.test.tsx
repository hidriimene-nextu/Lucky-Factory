import { describe, it, expect, afterEach } from "vitest";
import { render, cleanup } from "@testing-library/react";
import { Card } from "@lf/ui/components/Card";

afterEach(cleanup);
const C = Card as any;

describe("Card", () => {
  it("renders children", () => {
    const { container } = render(<C><p>hello</p></C>);
    expect(container.querySelector("p")!.textContent).toBe("hello");
  });

  it("is not interactive by default", () => {
    const { container } = render(<C>x</C>);
    const el = container.firstElementChild!;
    expect(el.getAttribute("data-interactive")).toBe(null);
    expect(el.getAttribute("tabindex")).toBe(null);
  });

  it("interactive adds data-interactive=true", () => {
    const { container } = render(<C interactive>x</C>);
    expect(container.firstElementChild!.getAttribute("data-interactive")).toBe("true");
  });

  it("interactive adds tabIndex 0", () => {
    const { container } = render(<C interactive>x</C>);
    expect(container.firstElementChild!.getAttribute("tabindex")).toBe("0");
  });

  it("applies className", () => {
    const { container } = render(<C className="my-card">x</C>);
    expect(container.firstElementChild!.className.split(/\s+/)).toContain("my-card");
  });
});
