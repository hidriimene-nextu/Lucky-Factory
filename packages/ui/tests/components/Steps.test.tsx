import { describe, it, expect, afterEach } from "vitest";
import { render, cleanup } from "@testing-library/react";
import { Steps } from "@lf/ui/components/Steps";

afterEach(cleanup);
const S = Steps as any;
const STEPS = ["Panier", "Livraison", "Paiement", "Confirmation"];

describe("Steps", () => {
  it("renders an <ol> with one li per step", () => {
    const { container } = render(<S steps={STEPS} current={1} />);
    const ol = container.querySelector("ol")!;
    expect(ol).not.toBe(null);
    const lis = ol.querySelectorAll("li");
    expect(lis.length).toBe(4);
    STEPS.forEach((s, i) => expect(lis[i].textContent).toContain(s));
  });

  it("marks only the current item with aria-current=step", () => {
    const { container } = render(<S steps={STEPS} current={2} />);
    const lis = Array.from(container.querySelectorAll("li"));
    expect(lis[2].getAttribute("aria-current")).toBe("step");
    expect(lis.filter((l) => l.hasAttribute("aria-current")).length).toBe(1);
  });

  it("items before current are done", () => {
    const { container } = render(<S steps={STEPS} current={2} />);
    const lis = container.querySelectorAll("li");
    expect(lis[0].getAttribute("data-state")).toBe("done");
    expect(lis[1].getAttribute("data-state")).toBe("done");
  });

  it("items after current are todo", () => {
    const { container } = render(<S steps={STEPS} current={1} />);
    const lis = container.querySelectorAll("li");
    expect(lis[2].getAttribute("data-state")).toBe("todo");
    expect(lis[3].getAttribute("data-state")).toBe("todo");
  });

  it("first step current: nothing done", () => {
    const { container } = render(<S steps={STEPS} current={0} />);
    const lis = Array.from(container.querySelectorAll("li"));
    expect(lis.some((l) => l.getAttribute("data-state") === "done")).toBe(false);
    expect(lis[0].getAttribute("aria-current")).toBe("step");
  });
});
