import { describe, it, expect, afterEach, beforeEach } from "vitest";
import { render, cleanup, screen } from "@testing-library/react";
import { Footer } from "@lf/ui/product/Footer";
import { stubMatchMedia, norm } from "./setup";

const F = Footer as any;
beforeEach(stubMatchMedia);
afterEach(cleanup);

describe("Footer", () => {
  it("renders the Logo", () => {
    const { container } = render(<F />);
    expect(container.querySelector('[aria-label="Lucky Factory"]')).not.toBeNull();
  });
  it.each([
    ["Legal notice", "/mentions-legales"],
    ["Terms of sale", "/cgv"],
    ["Sustainability", "/engagements"],
  ])("link %s -> %s", (label, href) => {
    render(<F />);
    const links = screen.getAllByRole("link", { name: label });
    expect(links.some((l) => l.getAttribute("href") === href)).toBe(true);
  });
  it("has an email input labelled 'Your email'", () => {
    render(<F />);
    expect(screen.getByLabelText(/Your email/).getAttribute("type")).toBe("email");
  });
  it("has a Subscribe button", () => {
    render(<F />);
    expect(screen.getByRole("button", { name: /Subscribe/ })).toBeTruthy();
  });
  it("shows the copyright with the current year", () => {
    const { container } = render(<F />);
    expect(norm(container.textContent)).toContain(`© ${new Date().getFullYear()} Lucky Factory`);
  });
  it("shows 'Handmade in Boston' (the brand's workshop)", () => {
    const { container } = render(<F />);
    expect(container.textContent).toContain("Handmade in Boston");
  });
});
