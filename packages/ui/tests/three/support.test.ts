import { describe, it, expect } from "vitest";

const load = async (): Promise<any> => await import("@lf/ui/three/support");

describe("support (node: no window)", () => {
  it("canUseWebGL returns false without window", async () => {
    expect((await load()).canUseWebGL()).toBe(false);
  });
  it("shouldRender3D false without WebGL even on wide screen, no reduced motion", async () => {
    expect((await load()).shouldRender3D({ reducedMotion: false, width: 1440 })).toBe(false);
  });
  it("shouldRender3D false when reducedMotion", async () => {
    expect((await load()).shouldRender3D({ reducedMotion: true, width: 1440 })).toBe(false);
  });
  it("shouldRender3D false when width < 640", async () => {
    expect((await load()).shouldRender3D({ reducedMotion: false, width: 320 })).toBe(false);
  });
});
