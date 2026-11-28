import { describe, it, expect, afterEach, beforeEach } from "vitest";
import { render, cleanup, screen, fireEvent } from "@testing-library/react";
import { Header } from "@lf/ui/product/Header";
import { stubMatchMedia } from "./setup";

const H = Header as any;
beforeEach(stubMatchMedia);
afterEach(cleanup);

const hrefOf = (el: Element) => el.getAttribute("href");

describe("Header", () => {
  it("has a link to / whose accessible name contains Lucky Factory", () => {
    render(<H cartCount={0} />);
    const links = screen.getAllByRole("link", { name: /Lucky Factory/ });
    expect(links.some((l) => hrefOf(l) === "/")).toBe(true);
  });
  it("the home link contains the official logo image", () => {
    const { container } = render(<H cartCount={0} />);
    const home = container.querySelector('a[href="/"]');
    expect(home?.querySelector('[aria-label="Lucky Factory"] img')?.getAttribute("src")).toBe("/brand/logo.webp");
  });
  it.each([
    ["Shop", "/boutique"],
    ["Create your bag", "/personnaliser"],
    ["Our story", "/notre-histoire"],
    ["Sustainability", "/engagements"],
  ])("nav link %s -> %s", (label, href) => {
    render(<H cartCount={0} />);
    const links = screen.getAllByRole("link", { name: label });
    expect(links.some((l) => hrefOf(l) === href)).toBe(true);
  });
  it("Search icon link goes to /boutique", () => {
    render(<H cartCount={0} />);
    expect(hrefOf(screen.getByRole("link", { name: "Search" }))).toBe("/boutique");
  });
  it("Account icon link goes to /connexion by default", () => {
    render(<H cartCount={0} />);
    expect(hrefOf(screen.getByRole("link", { name: "Account" }))).toBe("/connexion");
  });
  it("Account icon link goes to accountHref when signed in", () => {
    render(<H cartCount={0} accountHref="/profil" />);
    expect(hrefOf(screen.getByRole("link", { name: "Account" }))).toBe("/profil");
  });
  it("Cart link goes to /panier", () => {
    render(<H cartCount={0} />);
    expect(hrefOf(screen.getByRole("link", { name: /Cart/ }))).toBe("/panier");
  });
  it("Cart shows the count when > 0", () => {
    render(<H cartCount={3} />);
    expect(screen.getByRole("link", { name: /Cart/ }).textContent).toContain("3");
  });
  it("Cart hides the count at 0", () => {
    render(<H cartCount={0} />);
    expect(screen.getByRole("link", { name: /Cart/ }).textContent ?? "").not.toMatch(/\d/);
  });
  it("menu button starts collapsed", () => {
    render(<H cartCount={0} />);
    expect(screen.getByRole("button", { name: "Menu" }).getAttribute("aria-expanded")).toBe("false");
  });
  it("menu button toggles aria-expanded on click", () => {
    render(<H cartCount={0} />);
    const btn = screen.getByRole("button", { name: "Menu" });
    fireEvent.click(btn);
    expect(btn.getAttribute("aria-expanded")).toBe("true");
    fireEvent.click(btn);
    expect(btn.getAttribute("aria-expanded")).toBe("false");
  });
  it("menu button aria-controls points to the nav id", () => {
    const { container } = render(<H cartCount={0} />);
    const id = screen.getByRole("button", { name: "Menu" }).getAttribute("aria-controls");
    expect(id).toBeTruthy();
    expect(container.querySelector(`nav[id="${id}"]`)).not.toBeNull();
  });
});
