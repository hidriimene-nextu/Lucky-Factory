import { describe, it, expect } from "vitest";
import * as THREE from "three";

const load = async (): Promise<any> => await import("@lf/ui/three/material");

describe("material: createChromeMaterial", () => {
  it("returns a MeshPhysicalMaterial", async () => {
    const { createChromeMaterial } = await load();
    expect(createChromeMaterial()).toBeInstanceOf(THREE.MeshPhysicalMaterial);
  });
  it("metalness is 1", async () => {
    expect((await load()).createChromeMaterial().metalness).toBe(1);
  });
  it("roughness <= 0.25", async () => {
    expect((await load()).createChromeMaterial().roughness).toBeLessThanOrEqual(0.25);
  });
  it("iridescence > 0", async () => {
    expect((await load()).createChromeMaterial().iridescence).toBeGreaterThan(0);
  });
  it("clearcoat > 0", async () => {
    expect((await load()).createChromeMaterial().clearcoat).toBeGreaterThan(0);
  });
  it("default color is near-white/silver", async () => {
    const c: THREE.Color = (await load()).createChromeMaterial().color;
    expect(Math.min(c.r, c.g, c.b)).toBeGreaterThanOrEqual(0.6);
  });
  it("applies tint to color", async () => {
    const m = (await load()).createChromeMaterial({ tint: "#C6B5E5" });
    expect(m.color.getHexString()).toBe(new THREE.Color("#C6B5E5").getHexString());
  });
});
