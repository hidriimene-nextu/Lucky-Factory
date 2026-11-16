import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, renderHook } from "@testing-library/react";
import { usePrefersReducedMotion } from "@lf/ui/motion/reduced";

type Listener = (e: { matches: boolean }) => void;

function installMatchMedia(initial: boolean) {
  const listeners = new Set<Listener>();
  const mql = {
    matches: initial,
    media: "(prefers-reduced-motion: reduce)",
    onchange: null,
    addEventListener: (_: string, l: Listener) => listeners.add(l),
    removeEventListener: (_: string, l: Listener) => listeners.delete(l),
    addListener: (l: Listener) => listeners.add(l),
    removeListener: (l: Listener) => listeners.delete(l),
    dispatchEvent: () => true,
  };
  const fn = vi.fn((_q: string) => mql);
  Object.defineProperty(window, "matchMedia", { configurable: true, writable: true, value: fn });
  return {
    fn,
    set(v: boolean) {
      mql.matches = v;
      listeners.forEach((l) => l({ matches: v }));
    },
    listeners,
  };
}

afterEach(() => {
  cleanup();
  // @ts-expect-error remove stub
  delete window.matchMedia;
  vi.restoreAllMocks();
});

describe("usePrefersReducedMotion", () => {
  it("returns false when matchMedia is unavailable", () => {
    // @ts-expect-error ensure absent
    delete window.matchMedia;
    const { result } = renderHook(() => usePrefersReducedMotion());
    expect(result.current).toBe(false);
  });

  it("returns true when the reduce query matches", () => {
    installMatchMedia(true);
    const { result } = renderHook(() => usePrefersReducedMotion());
    expect(result.current).toBe(true);
  });

  it("returns false when the reduce query does not match", () => {
    installMatchMedia(false);
    const { result } = renderHook(() => usePrefersReducedMotion());
    expect(result.current).toBe(false);
  });

  it("queries the prefers-reduced-motion: reduce media query", () => {
    const mm = installMatchMedia(false);
    renderHook(() => usePrefersReducedMotion());
    const queries = mm.fn.mock.calls.map((c) => String(c[0]).replace(/\s+/g, ""));
    expect(queries).toContain("(prefers-reduced-motion:reduce)");
  });

  it("updates when the media query changes", () => {
    const mm = installMatchMedia(false);
    const { result } = renderHook(() => usePrefersReducedMotion());
    expect(result.current).toBe(false);
    act(() => mm.set(true));
    expect(result.current).toBe(true);
    act(() => mm.set(false));
    expect(result.current).toBe(false);
  });

  it("removes its change listener on unmount", () => {
    const mm = installMatchMedia(false);
    const { unmount } = renderHook(() => usePrefersReducedMotion());
    unmount();
    expect(mm.listeners.size).toBe(0);
  });
});
