import { describe, it, expect, afterEach, vi, beforeEach } from "vitest";
import React from "react";
import { render, cleanup } from "@testing-library/react";

function stubMatchMedia(reduced: boolean) {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    configurable: true,
    value: vi.fn((query: string) => ({
      matches: reduced && query.includes("prefers-reduced-motion"),
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
}

beforeEach(() => stubMatchMedia(false));
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("support in jsdom", () => {
  it("canUseWebGL returns false in jsdom", async () => {
    const { canUseWebGL } = await import("@lf/ui/three/support");
    expect(canUseWebGL()).toBe(false);
  });
  it("shouldRender3D false on wide screen when WebGL unavailable", async () => {
    const { shouldRender3D } = await import("@lf/ui/three/support");
    expect(shouldRender3D({ reducedMotion: false, width: 1920 })).toBe(false);
  });
  it("shouldRender3D false with reducedMotion", async () => {
    const { shouldRender3D } = await import("@lf/ui/three/support");
    expect(shouldRender3D({ reducedMotion: true, width: 1920 })).toBe(false);
  });
  it("shouldRender3D false when width < 640", async () => {
    const { shouldRender3D } = await import("@lf/ui/three/support");
    expect(shouldRender3D({ reducedMotion: false, width: 639 })).toBe(false);
  });
});

describe("ChromeFallback", () => {
  it("renders an svg with role=img", async () => {
    const { ChromeFallback } = await import("@lf/ui/three/ChromeFallback");
    const { container } = render(<ChromeFallback />);
    const svg = container.querySelector("svg");
    expect(svg).not.toBeNull();
    expect(svg!.getAttribute("role")).toBe("img");
  });
  it("aria-label mentions étoile", async () => {
    const { ChromeFallback } = await import("@lf/ui/three/ChromeFallback");
    const { container } = render(<ChromeFallback />);
    const label = container.querySelector('[role="img"]')?.getAttribute("aria-label") ?? "";
    expect(label.toLowerCase()).toContain("étoile");
  });
  it("uses SVG gradients", async () => {
    const { ChromeFallback } = await import("@lf/ui/three/ChromeFallback");
    const { container } = render(<ChromeFallback />);
    const grads = container.querySelectorAll("linearGradient, radialGradient");
    expect(grads.length).toBeGreaterThan(0);
  });
  it("draws at least three shapes (star, heart, flower)", async () => {
    const { ChromeFallback } = await import("@lf/ui/three/ChromeFallback");
    const { container } = render(<ChromeFallback />);
    const shapes = container.querySelectorAll("path, polygon, circle, ellipse");
    expect(shapes.length).toBeGreaterThanOrEqual(3);
  });
});

describe("FloatingObjects", () => {
  it("renders without throwing in jsdom", async () => {
    const { FloatingObjects } = await import("@lf/ui/three/FloatingObjects");
    expect(() => render(<FloatingObjects />)).not.toThrow();
  });
  it('renders root with data-render="fallback" in jsdom (no WebGL)', async () => {
    const { FloatingObjects } = await import("@lf/ui/three/FloatingObjects");
    const { container } = render(<FloatingObjects />);
    expect(container.querySelector('[data-render="fallback"]')).not.toBeNull();
    expect(container.querySelector('[data-render="webgl"]')).toBeNull();
  });
  it("fallback contains role=img", async () => {
    const { FloatingObjects } = await import("@lf/ui/three/FloatingObjects");
    const { container } = render(<FloatingObjects />);
    const root = container.querySelector('[data-render="fallback"]');
    expect(root?.querySelector('[role="img"]')).not.toBeNull();
  });
  it("does not render a canvas in jsdom", async () => {
    const { FloatingObjects } = await import("@lf/ui/three/FloatingObjects");
    const { container } = render(<FloatingObjects />);
    expect(container.querySelector("canvas")).toBeNull();
  });
  it("renders fallback when reduced motion is preferred", async () => {
    stubMatchMedia(true);
    const { FloatingObjects } = await import("@lf/ui/three/FloatingObjects");
    const { container } = render(<FloatingObjects density={12} interactive />);
    expect(container.querySelector('[data-render="fallback"]')).not.toBeNull();
  });
  it("applies className to the root", async () => {
    const { FloatingObjects } = await import("@lf/ui/three/FloatingObjects");
    const { container } = render(<FloatingObjects className="hero-3d" />);
    const root = container.querySelector('[data-render="fallback"]');
    expect(root?.classList.contains("hero-3d")).toBe(true);
  });
  it("accepts a shapes prop without throwing", async () => {
    const { FloatingObjects } = await import("@lf/ui/three/FloatingObjects");
    expect(() => render(<FloatingObjects shapes={["star", "heart"]} />)).not.toThrow();
  });
});
