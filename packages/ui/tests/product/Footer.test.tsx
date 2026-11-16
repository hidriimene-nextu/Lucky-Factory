import { describe, it, expect, afterEach, beforeEach } from "vitest";
import { render, cleanup, screen } from "@testing-library/react";
import { Footer } from "@lf/ui/product/Footer";
import { stubMatchMedia } from "./setup";

const F = Footer as any;
beforeEach(stubMatchMedia);
afterEach(cleanup);

describe("Footer", () => {
  it.each(["/mentions-legales", "/cgv", "/engagements"])("links to %s", (href) => {
    const { container } = render(<F />);
    expect(container.querySelector(`a[href="${href}"]`)).not.toBeNull();
  });
  it("has an email input labelled 'Votre e-mail'", () => {
    render(<F />);
    const input = screen.getByLabelText(/Votre e-mail/);
    expect(input.getAttribute("type")).toBe("email");
  });
  it("newsletter form has a submit button", () => {
    render(<F />);
    const form = screen.getByLabelText(/Votre e-mail/).closest("form")!;
    expect(form).not.toBeNull();
    const submit = Array.from(form.querySelectorAll("button, input[type=submit]")).find(
      (b) => (b.getAttribute("type") ?? "submit") === "submit",
    );
    expect(submit).toBeDefined();
  });
  it("shows Lucky Factory and the current year", () => {
    const { container } = render(<F />);
    expect(container.textContent).toContain("Lucky Factory");
    expect(container.textContent).toContain(String(new Date().getFullYear()));
  });
  it("mentions Upcyclé en France", () => {
    const { container } = render(<F />);
    expect(container.textContent).toContain("Upcyclé en France");
  });
});
