import { describe, it, expect, afterEach } from "vitest";
import { render, cleanup } from "@testing-library/react";
import { Input } from "@lf/ui/components/Input";

afterEach(cleanup);
const In = Input as any;

describe("Input", () => {
  it("links label to input via provided id", () => {
    const { container } = render(<In label="Email" id="em" />);
    const label = container.querySelector("label")!;
    const input = container.querySelector("input")!;
    expect(label.textContent).toContain("Email");
    expect(input.id).toBe("em");
    expect(label.getAttribute("for")).toBe("em");
  });

  it("auto-generates an id when none is given", () => {
    const { container } = render(<In label="Nom" />);
    const label = container.querySelector("label")!;
    const input = container.querySelector("input")!;
    expect(input.id).not.toBe("");
    expect(label.getAttribute("for")).toBe(input.id);
  });

  it("auto ids are unique across instances", () => {
    const { container } = render(<><In label="A" /><In label="B" /></>);
    const [a, b] = Array.from(container.querySelectorAll("input"));
    expect(a.id).not.toBe(b.id);
  });

  it("forwards native input props", () => {
    const { container } = render(<In label="E" type="email" name="email" placeholder="p" />);
    const input = container.querySelector("input")!;
    expect(input.getAttribute("type")).toBe("email");
    expect(input.getAttribute("name")).toBe("email");
    expect(input.getAttribute("placeholder")).toBe("p");
  });

  it("without error is not aria-invalid", () => {
    const { container } = render(<In label="E" />);
    const input = container.querySelector("input")!;
    expect(input.getAttribute("aria-invalid")).not.toBe("true");
  });

  it("with error sets aria-invalid=true", () => {
    const { container } = render(<In label="E" error="Requis" />);
    expect(container.querySelector("input")!.getAttribute("aria-invalid")).toBe("true");
  });

  it("with error, aria-describedby points to element containing message", () => {
    const { container } = render(<In label="E" error="Email invalide" />);
    const input = container.querySelector("input")!;
    const ids = (input.getAttribute("aria-describedby") ?? "").split(/\s+/).filter(Boolean);
    expect(ids.length).toBeGreaterThan(0);
    const texts = ids.map((id) => container.ownerDocument.getElementById(id)?.textContent ?? "");
    expect(texts.some((t) => t.includes("Email invalide"))).toBe(true);
  });
});
