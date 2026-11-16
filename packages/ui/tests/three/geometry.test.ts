import { describe, it, expect } from "vitest";
import * as THREE from "three";

const load = async (): Promise<any> => await import("@lf/ui/three/geometry");

function vcount(g: any): number {
  return g.getAttribute("position").count;
}
function bbox(g: any): THREE.Box3 {
  g.computeBoundingBox();
  return g.boundingBox as THREE.Box3;
}

const makers = [
  ["createStarGeometry", {}],
  ["createHeartGeometry", {}],
  ["createFlowerGeometry", {}],
] as const;

describe("geometry: procedural shapes", () => {
  for (const [name] of makers) {
    describe(name, () => {
      it("returns a THREE.BufferGeometry", async () => {
        const m = await load();
        expect(m[name]()).toBeInstanceOf(THREE.BufferGeometry);
      });
      it("has a non-empty position attribute", async () => {
        const g = (await load())[name]();
        expect(g.getAttribute("position")).toBeTruthy();
        expect(vcount(g)).toBeGreaterThan(0);
      });
      it("has a normal attribute", async () => {
        const g = (await load())[name]();
        expect(g.getAttribute("normal")).toBeTruthy();
      });
      it("has a finite bounding box", async () => {
        const b = bbox((await load())[name]());
        for (const v of [b.min.x, b.min.y, b.min.z, b.max.x, b.max.y, b.max.z]) {
          expect(Number.isFinite(v)).toBe(true);
        }
      });
      it("is centered (bbox center within 0.05 of origin)", async () => {
        const c = bbox((await load())[name]()).getCenter(new THREE.Vector3());
        expect(Math.abs(c.x)).toBeLessThanOrEqual(0.05);
        expect(Math.abs(c.y)).toBeLessThanOrEqual(0.05);
        expect(Math.abs(c.z)).toBeLessThanOrEqual(0.05);
      });
      it("is extruded (non-zero depth along z)", async () => {
        const b = bbox((await load())[name]());
        expect(b.max.z - b.min.z).toBeGreaterThan(0);
      });
    });
  }

  it("star: more points => more vertices", async () => {
    const { createStarGeometry } = await load();
    expect(vcount(createStarGeometry({ points: 8 }))).toBeGreaterThan(
      vcount(createStarGeometry({ points: 4 })),
    );
  });

  it("flower: more petals => more vertices", async () => {
    const { createFlowerGeometry } = await load();
    expect(vcount(createFlowerGeometry({ petals: 8 }))).toBeGreaterThan(
      vcount(createFlowerGeometry({ petals: 5 })),
    );
  });

  it("star: larger outer radius => larger bounding box", async () => {
    const { createStarGeometry } = await load();
    const small = bbox(createStarGeometry({ outer: 1 })).getSize(new THREE.Vector3());
    const big = bbox(createStarGeometry({ outer: 2 })).getSize(new THREE.Vector3());
    expect(big.x).toBeGreaterThan(small.x);
  });

  it("heart: larger size => larger bounding box", async () => {
    const { createHeartGeometry } = await load();
    const small = bbox(createHeartGeometry({ size: 1 })).getSize(new THREE.Vector3());
    const big = bbox(createHeartGeometry({ size: 2 })).getSize(new THREE.Vector3());
    expect(big.y).toBeGreaterThan(small.y);
  });
});
