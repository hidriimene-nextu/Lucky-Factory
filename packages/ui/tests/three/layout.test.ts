import { describe, it, expect } from "vitest";

const load = async (): Promise<any> => await import("@lf/ui/three/layout");

describe("layout: layoutObjects", () => {
  it("returns count items", async () => {
    expect((await load()).layoutObjects(9, 1)).toHaveLength(9);
  });
  it("returns empty array for count 0", async () => {
    expect((await load()).layoutObjects(0, 1)).toEqual([]);
  });
  it("is deterministic for a given seed", async () => {
    const { layoutObjects } = await load();
    expect(layoutObjects(12, 42)).toEqual(layoutObjects(12, 42));
  });
  it("different seeds give different layouts", async () => {
    const { layoutObjects } = await load();
    expect(layoutObjects(12, 1)).not.toEqual(layoutObjects(12, 2));
  });
  it("positions within ±4 x, ±2.5 y, ±2 z", async () => {
    for (const o of (await load()).layoutObjects(50, 7)) {
      expect(o.position).toHaveLength(3);
      expect(Math.abs(o.position[0])).toBeLessThanOrEqual(4);
      expect(Math.abs(o.position[1])).toBeLessThanOrEqual(2.5);
      expect(Math.abs(o.position[2])).toBeLessThanOrEqual(2);
    }
  });
  it("rotation is a finite 3-tuple", async () => {
    for (const o of (await load()).layoutObjects(20, 3)) {
      expect(o.rotation).toHaveLength(3);
      for (const r of o.rotation) expect(Number.isFinite(r)).toBe(true);
    }
  });
  it("scale within [0.3, 1.2]", async () => {
    for (const o of (await load()).layoutObjects(50, 7)) {
      expect(o.scale).toBeGreaterThanOrEqual(0.3);
      expect(o.scale).toBeLessThanOrEqual(1.2);
    }
  });
  it("shape is one of star|heart|flower", async () => {
    for (const o of (await load()).layoutObjects(20, 5)) {
      expect(["star", "heart", "flower"]).toContain(o.shape);
    }
  });
  it("count >= 3 spreads across all three shapes", async () => {
    const { layoutObjects } = await load();
    for (const seed of [1, 2, 3, 99]) {
      const set = new Set(layoutObjects(3, seed).map((o: any) => o.shape));
      expect(set.size).toBe(3);
    }
  });
});
