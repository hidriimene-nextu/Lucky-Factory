import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import React from "react";
import { act, cleanup, fireEvent, render, waitFor } from "@testing-library/react";
import { Reveal } from "@lf/ui/motion/Reveal";
import { TiltCard } from "@lf/ui/motion/TiltCard";
import { Marquee } from "@lf/ui/motion/Marquee";
import { HolographicBackground } from "@lf/ui/motion/HolographicBackground";
import { PageTransition } from "@lf/ui/motion/PageTransition";
import { MagneticButton } from "@lf/ui/motion/MagneticButton";

function setReduced(reduced: boolean) {
  const mql = {
    matches: reduced,
    media: "(prefers-reduced-motion: reduce)",
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => true,
  };
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    writable: true,
    value: (q: string) => ({ ...mql, matches: q.includes("reduce") ? reduced : false, media: q }),
  });
}

class FakeIO {
  static instances: FakeIO[] = [];
  cb: IntersectionObserverCallback;
  els: Element[] = [];
  constructor(cb: IntersectionObserverCallback) {
    this.cb = cb;
    FakeIO.instances.push(this);
  }
  observe(el: Element) {
    this.els.push(el);
  }
  unobserve() {}
  disconnect() {}
  takeRecords() {
    return [];
  }
  root = null;
  rootMargin = "";
  thresholds = [0];
}

beforeEach(() => {
  FakeIO.instances = [];
  vi.stubGlobal("IntersectionObserver", FakeIO);
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue({
    x: 0, y: 0, left: 0, top: 0, right: 200, bottom: 200, width: 200, height: 200,
    toJSON: () => ({}),
  } as DOMRect);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  // @ts-expect-error remove stub
  delete window.matchMedia;
});

const root = (c: HTMLElement) => c.firstElementChild as HTMLElement;
const num = (v: string) => parseFloat(v || "0") || 0;

function allStyled(c: HTMLElement): HTMLElement[] {
  return [c, ...Array.from(c.querySelectorAll<HTMLElement>("*"))];
}
function findVar(c: HTMLElement, name: string): number {
  for (const el of allStyled(c)) {
    const v = el.style.getPropertyValue(name);
    if (v && num(v) !== 0) return num(v);
  }
  return 0;
}

const components: Array<[string, (children: React.ReactNode) => React.ReactElement]> = [
  ["Reveal", (ch) => <Reveal>{ch}</Reveal>],
  ["TiltCard", (ch) => <TiltCard>{ch}</TiltCard>],
  ["Marquee", (ch) => <Marquee>{ch}</Marquee>],
  ["HolographicBackground", (ch) => <HolographicBackground>{ch}</HolographicBackground>],
  ["PageTransition", (ch) => <PageTransition>{ch}</PageTransition>],
  ["MagneticButton", (ch) => <MagneticButton>{ch}</MagneticButton>],
];

describe.each(components)("%s common contract", (_name, make) => {
  it("renders its children unchanged (motion on)", () => {
    setReduced(false);
    const { getAllByTestId } = render(make(<span data-testid="kid">hello</span>));
    const kid = getAllByTestId("kid")[0];
    expect(kid.tagName).toBe("SPAN");
    expect(kid.textContent).toBe("hello");
  });

  it("renders its children unchanged (reduced motion)", () => {
    setReduced(true);
    const { getAllByTestId } = render(make(<span data-testid="kid">hello</span>));
    expect(getAllByTestId("kid")[0].textContent).toBe("hello");
  });

  it("does not throw when IntersectionObserver is missing", () => {
    vi.unstubAllGlobals();
    delete (globalThis as Record<string, unknown>).IntersectionObserver;
    setReduced(false);
    expect(() => render(make(<span>x</span>))).not.toThrow();
  });

  it("does not throw when matchMedia is missing", () => {
    expect(() => render(make(<span>x</span>))).not.toThrow();
  });

  it('root has data-motion="on" when motion is allowed', () => {
    setReduced(false);
    const { container } = render(make(<span>x</span>));
    expect(root(container).getAttribute("data-motion")).toBe("on");
  });

  it('root has data-motion="off" when reduced motion', () => {
    setReduced(true);
    const { container } = render(make(<span>x</span>));
    expect(root(container).getAttribute("data-motion")).toBe("off");
  });
});

describe("Reveal", () => {
  it("is fully visible (no opacity 0 / transform) under reduced motion", () => {
    setReduced(true);
    const { container } = render(<Reveal><p>content</p></Reveal>);
    const r = root(container);
    expect(r.style.opacity === "" || r.style.opacity === "1").toBe(true);
    expect(r.style.transform === "" || r.style.transform === "none").toBe(true);
  });

  it("supports the as prop to choose the root element", () => {
    setReduced(true);
    const { container } = render(<Reveal as="section"><p>c</p></Reveal>);
    expect(root(container).tagName).toBe("SECTION");
  });

  it("accepts a delay prop without breaking rendering", () => {
    setReduced(false);
    const { getByText } = render(<Reveal delay={0.2}><p>delayed</p></Reveal>);
    expect(getByText("delayed").textContent).toBe("delayed");
  });

  it("is hidden initially when motion is allowed and not yet visible", () => {
    setReduced(false);
    const { container } = render(<Reveal><p>c</p></Reveal>);
    const r = root(container);
    const hidden = r.style.opacity === "0" || (r.style.transform !== "" && r.style.transform !== "none");
    expect(hidden).toBe(true);
  });
});

describe("TiltCard", () => {
  it("sets non-zero --tilt-x/--tilt-y within ±max on pointermove", async () => {
    setReduced(false);
    const { container } = render(<TiltCard max={10}><div>card</div></TiltCard>);
    const r = root(container);
    fireEvent.pointerMove(r, { clientX: 190, clientY: 10 });
    await waitFor(() => {
      expect(num(r.style.getPropertyValue("--tilt-x")) !== 0 || num(r.style.getPropertyValue("--tilt-y")) !== 0).toBe(true);
    });
    expect(Math.abs(num(r.style.getPropertyValue("--tilt-x")))).toBeLessThanOrEqual(10);
    expect(Math.abs(num(r.style.getPropertyValue("--tilt-y")))).toBeLessThanOrEqual(10);
  });

  it("keeps tilt within a custom max", async () => {
    setReduced(false);
    const { container } = render(<TiltCard max={3}><div>card</div></TiltCard>);
    const r = root(container);
    fireEvent.pointerMove(r, { clientX: 200, clientY: 0 });
    await waitFor(() => {
      expect(r.style.getPropertyValue("--tilt-x") || r.style.getPropertyValue("--tilt-y")).not.toBe("");
    });
    expect(Math.abs(num(r.style.getPropertyValue("--tilt-x")))).toBeLessThanOrEqual(3);
    expect(Math.abs(num(r.style.getPropertyValue("--tilt-y")))).toBeLessThanOrEqual(3);
  });

  it("expresses tilt in degrees", async () => {
    setReduced(false);
    const { container } = render(<TiltCard><div>card</div></TiltCard>);
    const r = root(container);
    fireEvent.pointerMove(r, { clientX: 190, clientY: 10 });
    await waitFor(() => expect(r.style.getPropertyValue("--tilt-x")).toMatch(/deg$/));
  });

  it("sets --glare-x/--glare-y as percentages on pointermove", async () => {
    setReduced(false);
    const { container } = render(<TiltCard><div>card</div></TiltCard>);
    const r = root(container);
    fireEvent.pointerMove(r, { clientX: 150, clientY: 50 });
    await waitFor(() => {
      expect(r.style.getPropertyValue("--glare-x")).toMatch(/%$/);
      expect(r.style.getPropertyValue("--glare-y")).toMatch(/%$/);
    });
  });

  it("resets tilt to 0 on pointerleave", async () => {
    setReduced(false);
    const { container } = render(<TiltCard><div>card</div></TiltCard>);
    const r = root(container);
    fireEvent.pointerMove(r, { clientX: 190, clientY: 10 });
    fireEvent.pointerLeave(r);
    await waitFor(() => {
      expect(num(r.style.getPropertyValue("--tilt-x"))).toBe(0);
      expect(num(r.style.getPropertyValue("--tilt-y"))).toBe(0);
    });
  });

  it("never sets non-zero tilt under reduced motion", async () => {
    setReduced(true);
    const { container } = render(<TiltCard><div>card</div></TiltCard>);
    const r = root(container);
    fireEvent.pointerMove(r, { clientX: 190, clientY: 10 });
    await act(async () => {
      await new Promise((res) => setTimeout(res, 50));
    });
    expect(num(r.style.getPropertyValue("--tilt-x"))).toBe(0);
    expect(num(r.style.getPropertyValue("--tilt-y"))).toBe(0);
  });
});

describe("Marquee", () => {
  it("renders the content twice when motion is allowed", () => {
    setReduced(false);
    const { getAllByText } = render(<Marquee><span>LOGO</span></Marquee>);
    expect(getAllByText("LOGO").length).toBe(2);
  });

  it('marks the second copy aria-hidden="true"', () => {
    setReduced(false);
    const { getAllByText } = render(<Marquee speed={40}><span>LOGO</span></Marquee>);
    const [first, second] = getAllByText("LOGO");
    expect(first.closest('[aria-hidden="true"]')).toBeNull();
    expect(second.closest('[aria-hidden="true"]')).not.toBeNull();
  });

  it("renders the content once under reduced motion", () => {
    setReduced(true);
    const { getAllByText } = render(<Marquee><span>LOGO</span></Marquee>);
    expect(getAllByText("LOGO").length).toBe(1);
  });
});

describe("HolographicBackground", () => {
  it('has a decorative aria-hidden="true" layer', () => {
    setReduced(false);
    const { container } = render(<HolographicBackground><p>c</p></HolographicBackground>);
    expect(container.querySelector('[aria-hidden="true"]')).not.toBeNull();
  });

  it("decorative layer does not contain the children", () => {
    setReduced(false);
    const { container, getByText } = render(<HolographicBackground><p>inside</p></HolographicBackground>);
    expect(getByText("inside").closest('[aria-hidden="true"]')).toBeNull();
    expect(container.querySelector('[aria-hidden="true"]')).not.toBeNull();
  });

  it("decorative layer is absolutely positioned", () => {
    setReduced(false);
    const { container } = render(<HolographicBackground><p>c</p></HolographicBackground>);
    const layer = container.querySelector<HTMLElement>('[aria-hidden="true"]')!;
    expect(layer).not.toBeNull();
    const abs = layer.style.position === "absolute" || /\babsolute\b/.test(layer.className);
    expect(abs).toBe(true);
  });

  it("decorative layer uses the holo gradient", () => {
    setReduced(false);
    const { container } = render(<HolographicBackground><p>c</p></HolographicBackground>);
    const layer = container.querySelector<HTMLElement>('[aria-hidden="true"]')!;
    expect(layer).not.toBeNull();
    const usesHolo =
      /holo/.test(layer.className) ||
      /gradient/i.test(layer.getAttribute("style") ?? "");
    expect(usesHolo).toBe(true);
  });

  it("forwards className to the wrapper", () => {
    setReduced(false);
    const { container } = render(<HolographicBackground className="my-extra"><p>c</p></HolographicBackground>);
    expect(root(container).className).toContain("my-extra");
  });
});

describe("MagneticButton", () => {
  it("sets non-zero --mx/--my on pointermove", async () => {
    setReduced(false);
    const { container } = render(<MagneticButton><button>Go</button></MagneticButton>);
    fireEvent.pointerMove(root(container), { clientX: 190, clientY: 190 });
    await waitFor(() => {
      expect(findVar(container, "--mx") !== 0 || findVar(container, "--my") !== 0).toBe(true);
    });
  });

  it("expresses --mx/--my in px", async () => {
    setReduced(false);
    const { container } = render(<MagneticButton><button>Go</button></MagneticButton>);
    fireEvent.pointerMove(root(container), { clientX: 190, clientY: 190 });
    await waitFor(() => {
      const el = allStyled(container).find((e) => num(e.style.getPropertyValue("--mx")) !== 0);
      expect(el?.style.getPropertyValue("--mx")).toMatch(/px$/);
    });
  });

  it("moves toward the pointer (positive offset for pointer bottom-right of centre)", async () => {
    setReduced(false);
    const { container } = render(<MagneticButton strength={0.5}><button>Go</button></MagneticButton>);
    fireEvent.pointerMove(root(container), { clientX: 190, clientY: 190 });
    await waitFor(() => {
      expect(findVar(container, "--mx")).toBeGreaterThan(0);
      expect(findVar(container, "--my")).toBeGreaterThan(0);
    });
  });

  it("resets --mx/--my on pointerleave", async () => {
    setReduced(false);
    const { container } = render(<MagneticButton><button>Go</button></MagneticButton>);
    fireEvent.pointerMove(root(container), { clientX: 190, clientY: 190 });
    fireEvent.pointerLeave(root(container));
    await waitFor(() => {
      expect(findVar(container, "--mx")).toBe(0);
      expect(findVar(container, "--my")).toBe(0);
    });
  });

  it("does not move under reduced motion", async () => {
    setReduced(true);
    const { container } = render(<MagneticButton><button>Go</button></MagneticButton>);
    fireEvent.pointerMove(root(container), { clientX: 190, clientY: 190 });
    await act(async () => {
      await new Promise((res) => setTimeout(res, 50));
    });
    expect(findVar(container, "--mx")).toBe(0);
    expect(findVar(container, "--my")).toBe(0);
  });
});
