import { describe, it, expect, afterEach, vi } from "vitest";
import { render, cleanup, fireEvent } from "@testing-library/react";
import { IconButton } from "@lf/ui/components/IconButton";

afterEach(cleanup);
const I = IconButton as any;
const ICONS = ["heart", "cart", "close", "menu", "search", "user", "minus", "plus"];

describe("IconButton", () => {
  it("uses label as aria-label on a button", () => {
    const { container } = render(<I icon="heart" label="Favorites" />);
    const btn = container.querySelector("button")!;
    expect(btn.getAttribute("aria-label")).toBe("Favorites");
  });

  it.each(ICONS)("renders an inline aria-hidden svg for icon %s", (icon) => {
    const { container } = render(<I icon={icon} label="x" />);
    const svg = container.querySelector("svg");
    expect(svg).not.toBe(null);
    expect(svg!.getAttribute("aria-hidden")).toBe("true");
  });

  it("active sets aria-pressed=true", () => {
    const { container } = render(<I icon="heart" label="x" active />);
    expect(container.querySelector("button")!.getAttribute("aria-pressed")).toBe("true");
  });

  it("active=false sets aria-pressed=false", () => {
    const { container } = render(<I icon="heart" label="x" active={false} />);
    expect(container.querySelector("button")!.getAttribute("aria-pressed")).toBe("false");
  });

  it("shows the count when > 0", () => {
    const { container } = render(<I icon="cart" label="Panier" count={3} />);
    expect(container.textContent).toContain("3");
  });

  it("does not show count when 0", () => {
    const { container } = render(<I icon="cart" label="Panier" count={0} />);
    expect(container.textContent).toBe("");
  });

  it("caps count display at 99+", () => {
    const { container } = render(<I icon="cart" label="Panier" count={150} />);
    expect(container.textContent).toContain("99+");
    expect(container.textContent).not.toContain("150");
  });

  it("shows 99 exactly without plus", () => {
    const { container } = render(<I icon="cart" label="Panier" count={99} />);
    expect(container.textContent).toContain("99");
    expect(container.textContent).not.toContain("+");
  });

  it("calls onClick", () => {
    const onClick = vi.fn();
    const { container } = render(<I icon="menu" label="Menu" onClick={onClick} />);
    fireEvent.click(container.querySelector("button")!);
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});
