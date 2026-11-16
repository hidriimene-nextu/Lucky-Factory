import { describe, it, expect, afterEach, vi } from "vitest";
import { render, cleanup, fireEvent } from "@testing-library/react";
import { Button } from "@lf/ui/components/Button";

afterEach(cleanup);
const B = Button as any;

describe("Button", () => {
  it("renders a <button> with type=button by default", () => {
    const { container } = render(<B>Go</B>);
    const el = container.firstElementChild!;
    expect(el.tagName).toBe("BUTTON");
    expect(el.getAttribute("type")).toBe("button");
  });

  it("allows overriding type", () => {
    const { container } = render(<B type="submit">Go</B>);
    expect(container.querySelector("button")!.getAttribute("type")).toBe("submit");
  });

  it("defaults to variant primary and size md", () => {
    const { container } = render(<B>Go</B>);
    const el = container.firstElementChild!;
    expect(el.getAttribute("data-variant")).toBe("primary");
    expect(el.getAttribute("data-size")).toBe("md");
  });

  it("reflects variant and size props in data attributes", () => {
    const { container } = render(<B variant="ghost" size="lg">Go</B>);
    const el = container.firstElementChild!;
    expect(el.getAttribute("data-variant")).toBe("ghost");
    expect(el.getAttribute("data-size")).toBe("lg");
  });

  it("renders an <a href> when href is given", () => {
    const { container } = render(<B href="/shop">Shop</B>);
    const el = container.firstElementChild!;
    expect(el.tagName).toBe("A");
    expect(el.getAttribute("href")).toBe("/shop");
    expect(container.querySelector("button")).toBe(null);
  });

  it("link keeps data-variant/data-size", () => {
    const { container } = render(<B href="/x" variant="outline" size="sm">X</B>);
    const el = container.firstElementChild!;
    expect(el.getAttribute("data-variant")).toBe("outline");
    expect(el.getAttribute("data-size")).toBe("sm");
  });

  it("primary appends an aria-hidden arrow by default", () => {
    const { container } = render(<B>Go</B>);
    const hidden = Array.from(container.querySelectorAll('[aria-hidden="true"]'));
    expect(hidden.some((n) => n.textContent === "→")).toBe(true);
  });

  it("outline appends an aria-hidden ✦", () => {
    const { container } = render(<B variant="outline">Go</B>);
    const hidden = Array.from(container.querySelectorAll('[aria-hidden="true"]'));
    expect(hidden.some((n) => n.textContent === "✦")).toBe(true);
    expect(container.textContent!.includes("→")).toBe(false);
  });

  it("ghost renders no icon", () => {
    const { container } = render(<B variant="ghost">Go</B>);
    expect(container.textContent).toBe("Go");
  });

  it("withIcon=false removes the icon", () => {
    const { container } = render(<B withIcon={false}>Go</B>);
    expect(container.textContent).toBe("Go");
  });

  it("loading disables the button and sets aria-busy", () => {
    const { container } = render(<B loading>Go</B>);
    const el = container.querySelector("button")!;
    expect(el.disabled).toBe(true);
    expect(el.getAttribute("aria-busy")).toBe("true");
  });

  it("loading renders a role=status element", () => {
    const { container } = render(<B loading>Go</B>);
    expect(container.querySelector('[role="status"]')).not.toBe(null);
  });

  it("loading status text is in English", () => {
    const { container } = render(<B loading>Go</B>);
    expect(container.textContent).toContain("Loading…");
    expect(container.textContent).not.toContain("Chargement");
  });

  it("not loading has no role=status and is enabled", () => {
    const { container } = render(<B>Go</B>);
    expect(container.querySelector('[role="status"]')).toBe(null);
    expect(container.querySelector("button")!.disabled).toBe(false);
  });

  it("forwards onClick", () => {
    const onClick = vi.fn();
    const { container } = render(<B onClick={onClick}>Go</B>);
    fireEvent.click(container.querySelector("button")!);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("merges className with its own classes", () => {
    const { container } = render(<B className="extra-cls">Go</B>);
    const classes = container.firstElementChild!.className.split(/\s+/).filter(Boolean);
    expect(classes).toContain("extra-cls");
    expect(classes.length).toBeGreaterThan(1);
  });

  it("forwards native props like aria-label", () => {
    const { container } = render(<B aria-label="lbl" name="n">Go</B>);
    const el = container.querySelector("button")!;
    expect(el.getAttribute("aria-label")).toBe("lbl");
    expect(el.getAttribute("name")).toBe("n");
  });
});
