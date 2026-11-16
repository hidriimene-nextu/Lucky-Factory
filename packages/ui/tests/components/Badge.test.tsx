import { describe, it, expect, afterEach } from "vitest";
import { render, cleanup } from "@testing-library/react";
import { Badge } from "@lf/ui/components/Badge";

afterEach(cleanup);
const B = Badge as any;

describe("Badge", () => {
  it.each([
    ["nouveaute", "NOUVEAUTÉ"],
    ["upcycle", "UPCYCLÉ"],
    ["edition-limitee", "ÉDITION LIMITÉE"],
  ])("kind %s renders %s", (kind, text) => {
    const { container } = render(<B kind={kind} />);
    expect(container.textContent).toBe(text);
  });

  it("sets data-kind on root", () => {
    const { container } = render(<B kind="upcycle" />);
    expect(container.firstElementChild!.getAttribute("data-kind")).toBe("upcycle");
  });

  it("children override the default text", () => {
    const { container } = render(<B kind="nouveaute">Custom</B>);
    expect(container.textContent).toBe("Custom");
  });
});
