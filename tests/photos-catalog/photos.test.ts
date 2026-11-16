/** apps/web/public/photos: webp images derived from the source photos. */
import { existsSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { PHOTOS_DIR, PUBLIC_DIR, SRC_DIR, photoFiles, readManifest, walk } from "./helpers";

describe("public/photos", () => {
  it("directory exists", () => {
    expect(existsSync(PHOTOS_DIR)).toBe(true);
  });

  it("contains only .webp files", () => {
    const files = photoFiles();
    expect(files.length).toBeGreaterThan(0);
    expect(files.filter((f) => !f.toLowerCase().endsWith(".webp"))).toEqual([]);
  });

  // 5 single photos (PSG excluded) + at least 2 crops each from JEAN.png and velours.png
  it("holds at least 9 images (5 portraits + >=2 crops per composite sheet)", () => {
    expect(photoFiles().filter((f) => f.endsWith(".webp")).length).toBeGreaterThanOrEqual(9);
  });

  it("every file really is WebP-encoded", async () => {
    const bad: string[] = [];
    for (const f of photoFiles()) {
      const m = await sharp(join(PHOTOS_DIR, f)).metadata();
      if (m.format !== "webp") bad.push(`${f}: ${m.format}`);
    }
    expect(bad).toEqual([]);
  });

  it("no image exceeds 1600 px on its long side", async () => {
    const big: string[] = [];
    for (const f of photoFiles()) {
      const { width = 0, height = 0 } = await sharp(join(PHOTOS_DIR, f)).metadata();
      if (Math.max(width, height) > 1600) big.push(`${f}: ${width}x${height}`);
    }
    expect(big).toEqual([]);
  });
});

describe("no PSG / Nike material in public", () => {
  it("no file under apps/web/public is named after PSG or Nike", () => {
    expect(walk(PUBLIC_DIR).filter((f) => /psg|nike|saint-germain/i.test(f))).toEqual([]);
  });

  it("no manifest entry references PSG or Nike", () => {
    const hits = Object.entries(readManifest())
      .filter(([k, e]) => /psg|nike|saint-germain/i.test(`${k} ${e.src} ${e.alt}`))
      .map(([k]) => k);
    expect(hits).toEqual([]);
  });

  it.skipIf(!existsSync(join(SRC_DIR, "PSG.png")))(
    "no public photo is a resized copy of PSG.png",
    async () => {
      const sig = async (p: string) =>
        sharp(p).resize(16, 16, { fit: "fill" }).greyscale().raw().toBuffer();
      const psg = await sig(join(SRC_DIR, "PSG.png"));
      const close: string[] = [];
      for (const f of photoFiles()) {
        const s = await sig(join(PHOTOS_DIR, f));
        let d = 0;
        for (let i = 0; i < s.length; i++) d += Math.abs(s[i] - psg[i]);
        if (d / s.length < 8) close.push(f);
      }
      expect(close).toEqual([]);
    },
  );
});
