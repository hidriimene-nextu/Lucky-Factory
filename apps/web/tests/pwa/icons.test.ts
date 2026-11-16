import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { describe, expect, it } from "vitest";

const iconPath = (name: string): string =>
  fileURLToPath(new URL(`../../public/icons/${name}`, import.meta.url));

async function expectPng(name: string, size: number): Promise<void> {
  const p = iconPath(name);
  expect(existsSync(p), `${name} exists`).toBe(true);
  const meta = await sharp(p).metadata();
  expect(meta.format).toBe("png");
  expect(meta.width).toBe(size);
  expect(meta.height).toBe(size);
}

describe("public/icons", () => {
  it("icon-192.png is a 192x192 PNG", async () => {
    await expectPng("icon-192.png", 192);
  });
  it("icon-512.png is a 512x512 PNG", async () => {
    await expectPng("icon-512.png", 512);
  });
  it("icon-maskable-512.png is a 512x512 PNG", async () => {
    await expectPng("icon-maskable-512.png", 512);
  });
});
