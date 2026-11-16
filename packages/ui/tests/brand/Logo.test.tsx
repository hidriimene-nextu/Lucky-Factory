import { describe, it, expect, afterEach, beforeEach } from "vitest";
import { render, cleanup } from "@testing-library/react";
import { Logo } from "@lf/ui/brand/Logo";
import { stubMatchMedia } from "./setup";

const L = Logo as any;
beforeEach(stubMatchMedia);
afterEach(cleanup);

describe("Logo", () => {
  it("root has aria-label 'Lucky Factory'", () => {
    const { container } = render(<L />);
    expect((container.firstElementChild as Element).getAttribute("aria-label")).toBe("Lucky Factory");
  });
  it("renders the 'Lucky' wordmark", () => {
    const { container } = render(<L />);
    expect(container.textContent).toContain("Lucky");
  });
  it("renders 'FACTORY'", () => {
    const { container } = render(<L />);
    expect(container.textContent).toContain("FACTORY");
  });
  it("includes an inline svg star", () => {
    const { container } = render(<L />);
    expect(container.querySelector("svg")).not.toBeNull();
  });
});
