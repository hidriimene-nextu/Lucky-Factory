import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { assessImage, checkFolder, laplacianVariance } from "../../check-images";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "../../..");

const mockEnv = {} as NodeJS.ProcessEnv;
const realEnv = { REPLICATE_API_TOKEN: "r8_test" } as unknown as NodeJS.ProcessEnv;

function noiseRaw(w: number, h: number, seed = 1): Buffer {
  const buf = Buffer.alloc(w * h * 3);
  let s = seed >>> 0;
  for (let i = 0; i < buf.length; i++) {
    s = (s * 1664525 + 1013904223) >>> 0;
    buf[i] = s >>> 24;
  }
  return buf;
}
const noisePng = (w: number, h: number) =>
  sharp(noiseRaw(w, h), { raw: { width: w, height: h, channels: 3 } }).png().toBuffer();
const blurredPng = (w: number, h: number) =>
  sharp(noiseRaw(w, h), { raw: { width: w, height: h, channels: 3 } }).blur(20).png().toBuffer();

let sharpBig: Buffer;
let blurBig: Buffer;
let small: Buffer;
let medium: Buffer;
beforeAll(async () => {
  sharpBig = await noisePng(1600, 2000);
  blurBig = await blurredPng(1600, 2000);
  small = await noisePng(400, 500);
  medium = await noisePng(900, 1100);
}, 60000);

const tmpDirs: string[] = [];
function tmp(): string {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), "lf-imgq-"));
  tmpDirs.push(d);
  return d;
}
afterEach(() => {
  for (const d of tmpDirs.splice(0)) fs.rmSync(d, { recursive: true, force: true });
});
const readJson = (p: string) => JSON.parse(fs.readFileSync(p, "utf8"));

describe("laplacianVariance", () => {
  it("returns a higher value for a sharp image than for a blurred one", async () => {
    const a = await laplacianVariance(sharpBig);
    const b = await laplacianVariance(blurBig);
    expect(typeof a).toBe("number");
    expect(Number.isFinite(a)).toBe(true);
    expect(a).toBeGreaterThan(b);
    expect(a).toBeGreaterThanOrEqual(100);
    expect(b).toBeLessThan(100);
  });

  it("returns ~0 for a uniform image", async () => {
    const flat = await sharp({ create: { width: 300, height: 300, channels: 3, background: "#808080" } })
      .png()
      .toBuffer();
    expect(await laplacianVariance(flat)).toBeLessThan(1);
  });
});

describe("assessImage", () => {
  it("large sharp image => ok with no reasons", async () => {
    const r = await assessImage(sharpBig, "big.png");
    expect(r.name).toBe("big.png");
    expect(r.width).toBe(1600);
    expect(r.height).toBe(2000);
    expect(r.bytes).toBe(sharpBig.length);
    expect(r.sharpness).toBeGreaterThanOrEqual(100);
    expect(r.verdict).toBe("ok");
    expect(r.reasons).toEqual([]);
  });

  it("shorter side < 600 => a-regenerer", async () => {
    const r = await assessImage(small, "small.png");
    expect(r.width).toBe(400);
    expect(r.height).toBe(500);
    expect(r.verdict).toBe("a-regenerer");
    expect(r.reasons.length).toBeGreaterThan(0);
  });

  it("shorter side < 1200 (but >= 600) on a sharp image => a-ameliorer", async () => {
    const r = await assessImage(medium, "medium.png");
    expect(r.sharpness).toBeGreaterThanOrEqual(100);
    expect(r.verdict).toBe("a-ameliorer");
    expect(r.reasons.length).toBe(1);
    expect(typeof r.reasons[0]).toBe("string");
  });

  it("large but blurred image => a-ameliorer (sharpness)", async () => {
    const r = await assessImage(blurBig, "blur.png");
    expect(r.width).toBe(1600);
    expect(r.sharpness).toBeLessThan(100);
    expect(r.verdict).toBe("a-ameliorer");
    expect(r.reasons.length).toBe(1);
  });
});

async function populate(dir: string): Promise<void> {
  fs.writeFileSync(path.join(dir, "ok.png"), sharpBig);
  fs.writeFileSync(path.join(dir, "small.jpg"), await sharp(small).jpeg({ quality: 95 }).toBuffer());
  fs.writeFileSync(path.join(dir, "medium.webp"), await sharp(medium).webp({ lossless: true }).toBuffer());
  fs.writeFileSync(path.join(dir, "notes.txt"), "ignore me");
  fs.writeFileSync(path.join(dir, "old.upscaled.webp"), await sharp(small).webp().toBuffer());
}

describe("checkFolder", () => {
  it("writes report.json with only image files, ignoring others and *.upscaled.webp", async () => {
    const dir = tmp();
    await populate(dir);
    const report = await checkFolder(dir, { env: mockEnv });
    const json = readJson(path.join(dir, "report.json"));
    expect(typeof json.generatedAt).toBe("string");
    expect(Number.isNaN(Date.parse(json.generatedAt))).toBe(false);
    const names = json.items.map((i: { name: string }) => i.name).sort();
    expect(names).toEqual(["medium.webp", "ok.png", "small.jpg"]);
    const byName = Object.fromEntries(json.items.map((i: { name: string; verdict: string }) => [i.name, i.verdict]));
    expect(byName).toEqual({ "ok.png": "ok", "small.jpg": "a-regenerer", "medium.webp": "a-ameliorer" });
    expect(report.items.map((i) => i.name).sort()).toEqual(names);
  });

  it("accepts .jpeg extension", async () => {
    const dir = tmp();
    fs.writeFileSync(path.join(dir, "photo.jpeg"), await sharp(sharpBig).jpeg({ quality: 95 }).toBuffer());
    const report = await checkFolder(dir, { env: mockEnv });
    expect(report.items.map((i) => i.name)).toEqual(["photo.jpeg"]);
  });

  it("appends a-regenerer names to regenerate.json without duplicates on a second run", async () => {
    const dir = tmp();
    await populate(dir);
    await checkFolder(dir, { env: mockEnv });
    expect(readJson(path.join(dir, "regenerate.json"))).toEqual(["small.jpg"]);
    await checkFolder(dir, { env: mockEnv });
    expect(readJson(path.join(dir, "regenerate.json"))).toEqual(["small.jpg"]);
  });

  it("keeps existing entries of regenerate.json (append)", async () => {
    const dir = tmp();
    fs.writeFileSync(path.join(dir, "regenerate.json"), JSON.stringify(["earlier.png"]));
    fs.writeFileSync(path.join(dir, "small.png"), small);
    await checkFolder(dir, { env: mockEnv });
    const list = readJson(path.join(dir, "regenerate.json"));
    expect(list).toContain("earlier.png");
    expect(list).toContain("small.png");
    expect(list.length).toBe(2);
  });

  it("mock mode: no run call and upscaled is null for a-ameliorer", async () => {
    const dir = tmp();
    fs.writeFileSync(path.join(dir, "medium.png"), medium);
    const run = vi.fn(async () => "https://example.test/out.png");
    const download = vi.fn(async () => sharpBig);
    const report = await checkFolder(dir, { env: mockEnv, run: run as never, download });
    expect(run).not.toHaveBeenCalled();
    expect(download).not.toHaveBeenCalled();
    const item = report.items.find((i) => i.name === "medium.png") as { upscaled?: string | null };
    expect(item.upscaled).toBeNull();
    expect(fs.existsSync(path.join(dir, "medium.upscaled.webp"))).toBe(false);
  });

  it("real mode: calls run with data URI + scale 2, downloads, writes .upscaled.webp", async () => {
    const dir = tmp();
    fs.writeFileSync(path.join(dir, "medium.png"), medium);
    fs.writeFileSync(path.join(dir, "ok.png"), sharpBig);
    const outPng = await noisePng(1800, 2200);
    const run = vi.fn(async (_m: string, _i: unknown) => "https://example.test/out.png");
    const download = vi.fn(async (_u: string) => outPng);
    const report = await checkFolder(dir, { env: realEnv, run: run as never, download });
    expect(run).toHaveBeenCalledTimes(1);
    const [model, input] = run.mock.calls[0] as [string, { image: string; scale: number }];
    expect(model).toBe("nightmareai/real-esrgan");
    expect(input.scale).toBe(2);
    expect(input.image.startsWith("data:image/png;base64,")).toBe(true);
    expect(Buffer.from(input.image.split(",")[1], "base64").equals(medium)).toBe(true);
    expect(download).toHaveBeenCalledWith("https://example.test/out.png");
    const outPath = path.join(dir, "medium.upscaled.webp");
    expect(fs.existsSync(outPath)).toBe(true);
    expect((await sharp(fs.readFileSync(outPath)).metadata()).format).toBe("webp");
    const item = report.items.find((i) => i.name === "medium.png") as { upscaled?: string | null };
    expect(item.upscaled).toBe("medium.upscaled.webp");
    const json = readJson(path.join(dir, "report.json"));
    expect(json.items.find((i: { name: string }) => i.name === "medium.png").upscaled).toBe("medium.upscaled.webp");
  });

  it("real mode: uses REPLICATE_UPSCALE_MODEL from env, overridden by upscaleModel option", async () => {
    const dir = tmp();
    fs.writeFileSync(path.join(dir, "medium.png"), medium);
    const run = vi.fn(async () => "https://example.test/out.png");
    const download = vi.fn(async () => sharpBig);
    const env = { ...realEnv, REPLICATE_UPSCALE_MODEL: "acme/env-upscaler" } as NodeJS.ProcessEnv;
    await checkFolder(dir, { env, run: run as never, download });
    expect((run.mock.calls[0] as unknown[])[0]).toBe("acme/env-upscaler");
    run.mockClear();
    await checkFolder(dir, { env, run: run as never, download, upscaleModel: "acme/opt-upscaler" });
    expect((run.mock.calls[0] as unknown[])[0]).toBe("acme/opt-upscaler");
  });
});

describe("assets/photos/README.md", () => {
  it("exists, is in French and mentions npm run images:check", () => {
    const p = path.join(root, "assets/photos/README.md");
    expect(fs.existsSync(p)).toBe(true);
    const txt = fs.readFileSync(p, "utf8");
    expect(txt).toContain("npm run images:check");
    expect(txt).toMatch(/photos?/i);
    expect(txt).toMatch(/\b(les|des|vos|dans|pour)\b/i);
  });
});
