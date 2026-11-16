/** apps/web/public/generated/manifest.json points at the real photos. */
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { PUBLIC_DIR, SRC_DIR, frenchAltReason, readManifest } from "./helpers";
import { PRODUCT_SLUGS } from "./fixtures";

const PHOTO_SRC = /^\/photos\/[^/]+\.webp$/;
const HERO_SOURCE = "Portrait futuriste argenté en tenue cargo-4.png";

describe("manifest", () => {
  it('"hero" points to a /photos/*.webp file', () => {
    expect(readManifest().hero?.src).toMatch(PHOTO_SRC);
  });

  for (let i = 1; i <= 6; i++) {
    it(`"lifestyle-${i}" points to a /photos/*.webp file`, () => {
      expect(readManifest()[`lifestyle-${i}`]?.src).toMatch(PHOTO_SRC);
    });
  }

  it("at least 6 seed product slugs point to /photos/*.webp", () => {
    const m = readManifest();
    const withPhoto = PRODUCT_SLUGS.filter((s) => PHOTO_SRC.test(m[s]?.src ?? ""));
    expect(withPhoto.length).toBeGreaterThanOrEqual(6);
  });

  it("every manifest src resolves to an existing file under apps/web/public", () => {
    const missing = Object.entries(readManifest())
      .filter(([, e]) => !existsSync(join(PUBLIC_DIR, e.src.replace(/^\//, ""))))
      .map(([k, e]) => `${k}: ${e.src}`);
    expect(missing).toEqual([]);
  });

  it("every alt is English (no French accents or words)", () => {
    const fr = Object.entries(readManifest()).flatMap(([k, e]) => {
      const why = frenchAltReason(e.alt);
      return why ? [`${k}: ${why}`] : [];
    });
    expect(fr).toEqual([]);
  });

  const lilac = join(SRC_DIR, HERO_SOURCE);
  it.skipIf(!existsSync(lilac))(
    "hero image is derived from the crouching woman in cargo trousers with the lilac metallic bag",
    async () => {
      const heroSrc = readManifest().hero?.src ?? "";
      expect(heroSrc).toMatch(PHOTO_SRC);
      const heroPath = join(PUBLIC_DIR, heroSrc.slice(1));
      const { width = 1, height = 1 } = await sharp(heroPath).metadata();
      const W = 24;
      const H = Math.max(1, Math.round((W * height) / width));
      const sig = async (p: string, pos: string) =>
        sharp(p).resize(W, H, { fit: "cover", position: pos }).greyscale().raw().toBuffer();
      const hero = await sig(heroPath, "centre");
      const dist = (a: Buffer, b: Buffer) => {
        let d = 0;
        for (let i = 0; i < a.length; i++) d += Math.abs(a[i] - b[i]);
        return d / a.length;
      };
      // Best match over a few crop positions, for every non-composite source.
      const sources = readdirSync(SRC_DIR).filter((f) => f.endsWith(".png"));
      const scores: Record<string, number> = {};
      for (const f of sources) {
        let best = Infinity;
        for (const pos of ["centre", "north", "south", "east", "west"]) {
          best = Math.min(best, dist(hero, await sig(join(SRC_DIR, f), pos)));
        }
        scores[f] = best;
      }
      const closest = Object.entries(scores).sort((a, b) => a[1] - b[1])[0][0];
      expect(closest).toBe(HERO_SOURCE);
    },
  );
});

describe("assets/prompts.json", () => {
  it("every alt is English (no French accents or words)", async () => {
    const { readPrompts } = await import("./helpers");
    const fr = readPrompts().flatMap((p) => {
      const why = frenchAltReason(p.alt);
      return why ? [`${p.key}: ${why}`] : [];
    });
    expect(fr).toEqual([]);
  });
});
