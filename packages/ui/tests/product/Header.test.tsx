import { describe, it, expect, afterEach, beforeEach } from "vitest";
import { render, cleanup, screen, fireEvent } from "@testing-library/react";
import { Header } from "@lf/ui/product/Header";
import { stubMatchMedia } from "./setup";

const H = Header as any;
beforeEach(stubMatchMedia);
afterEach(cleanup);

describe("Header", () => {
  it("logo links to / with accessible name containing Lucky Factory", () => {
    render(<H cartCount={0} />);
    const links = screen.getAllByRole("link", { name: /Lucky Factory/ });
    expect(links.some((l) => l.getAttribute("href") === "/")).toBe(true);
  });
  it.each([
    ["Boutique", "/boutique"],
    ["Personnalisation", "/personnaliser"],
    ["Notre histoire", "/notre-histoire"],
    ["Engagements", "/engagements"],
  ])("nav link %s -> %s", (label, href) => {
    render(<H cartCount={0} />);
    const links = screen.getAllByRole("link", { name: label });
    expect(links.some((l) => l.getAttribute("href") === href)).toBe(true);
  });
  it("cart link to /panier has name containing Panier", () => {
    render(<H cartCount={0} />);
    const link = screen.getByRole("link", { name: /Panier/ });
    expect(link.getAttribute("href")).toBe("/panier");
  });
  it("shows cart count when > 0", () => {
    render(<H cartCount={3} />);
    const link = screen.getByRole("link", { name: /Panier/ });
    expect(link.textContent).toContain("3");
  });
  it("does not show count when 0", () => {
    render(<H cartCount={0} />);
    const link = screen.getByRole("link", { name: /Panier/ });
    expect(link.textContent ?? "").not.toMatch(/\d/);
  });
  it("menu button aria-controls points to the nav id", () => {
    const { container } = render(<H cartCount={0} />);
    const btn = container.querySelector("button[aria-expanded]")!;
    expect(btn).not.toBeNull();
    const id = btn.getAttribute("aria-controls")!;
    expect(id).toBeTruthy();
    const target = container.querySelector(`[id="${id}"]`);
    expect(target).not.toBeNull();
    expect(target!.querySelector('a[href="/boutique"]')).not.toBeNull();
  });
  it("menu button toggles aria-expanded false -> true -> false", () => {
    const { container } = render(<H cartCount={0} />);
    const btn = container.querySelector("button[aria-expanded]")!;
    expect(btn.getAttribute("aria-expanded")).toBe("false");
    fireEvent.click(btn);
    expect(btn.getAttribute("aria-expanded")).toBe("true");
    fireEvent.click(btn);
    expect(btn.getAttribute("aria-expanded")).toBe("false");
  });
});
