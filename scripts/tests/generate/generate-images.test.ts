import { afterEach, describe, expect, it, vi } from "vitest";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { generateAll, missingKeys, parseSeedSlugs } from "../../generate-images";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "../../..");
const seedSql = fs.readFileSync(path.join(root, "db/seed.sql"), "utf8");
const promptsPath = path.join(root, "assets/prompts.json");
const publicGenerated = path.join(root, "apps/web/public/generated");

type Prompt = { key: string; prompt: string; alt: string; aspect?: "1:1" | "4:5" | "16:9" };

const loadPrompts = (): Prompt[] => JSON.parse(fs.readFileSync(promptsPath, "utf8"));

const tmpDirs: string[] = [];
function tmp(): { outDir: string; manifestPath: string } {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "lf-gen-"));
  tmpDirs.push(dir);
  const outDir = path.join(dir, "generated");
  fs.mkdirSync(outDir, { recursive: true });
  return { outDir, manifestPath: path.join(outDir, "manifest.json") };
}
afterEach(() => {
  for (const d of tmpDirs.splice(0)) fs.rmSync(d, { recursive: true, force: true });
});

const sample: Prompt[] = [
  { key: "hero", prompt: "Lilac chrome handbag hero shot", alt: "Sac Lucky Factory en vedette", aspect: "16:9" },
  { key: "placeholder", prompt: "Denim texture placeholder", alt: "Image indisponible", aspect: "1:1" },
];
const mockEnv = {} as NodeJS.ProcessEnv;
const realEnv = { REPLICATE_API_TOKEN: "r8_test" } as unknown as NodeJS.ProcessEnv;
const readManifest = (p: string) => JSON.parse(fs.readFileSync(p, "utf8"));

describe("parseSeedSlugs", () => {
  it("extracts 12 product slugs and 4 bag model slugs from the real seed (not fabrics)", () => {
    const { products, models } = parseSeedSlugs(seedSql);
    expect(products).toHaveLength(12);
    expect(products).toContain("lucky-denim-indigo");
    expect(products).toContain("lucky-tote-velours");
    expect(products).not.toContain("jean-brut-501");
    expect([...models].sort()).toEqual(["lucky-baguette", "lucky-denim", "lucky-hobo", "lucky-tote"]);
  });
});

describe("assets/prompts.json", () => {
  it("covers every required key (contract with seed)", () => {
    const prompts = loadPrompts();
    const slugs = parseSeedSlugs(seedSql);
    expect(missingKeys(prompts, slugs)).toEqual([]);
    const keys = new Set(prompts.map((p) => p.key));
    const required = [
      "hero", "placeholder",
      ...[1, 2, 3, 4, 5, 6].map((i) => `lifestyle-${i}`),
      ...[1, 2, 3, 4, 5].map((i) => `step-${i}`),
      ...slugs.models.map((s) => `model-${s}`),
      ...slugs.products,
    ];
    for (const k of required) expect(keys.has(k), k).toBe(true);
  });

  it("missingKeys reports absent required keys", () => {
    const missing = missingKeys(sample, { products: ["lucky-x"], models: ["lucky-y"] });
    expect(missing).toContain("lucky-x");
    expect(missing).toContain("model-lucky-y");
    expect(missing).toContain("step-1");
    expect(missing).not.toContain("hero");
  });

  it("each prompt has a French alt, an English brand prompt and a valid aspect", () => {
    for (const p of loadPrompts()) {
      expect(typeof p.alt === "string" && p.alt.trim().length > 0, p.key).toBe(true);
      expect(p.prompt.toLowerCase(), p.key).toMatch(/lilac|chrome|denim/);
      if (p.aspect !== undefined) expect(["1:1", "4:5", "16:9"]).toContain(p.aspect);
    }
  });
});

describe("generateAll (mock mode)", () => {
  it("writes an SVG per key and records generated:false manifest entries", async () => {
    const { outDir, manifestPath } = tmp();
    const run = vi.fn();
    const res = await generateAll({ prompts: sample, outDir, manifestPath, env: mockEnv, run: run as never });
    expect(run).not.toHaveBeenCalled();
    expect([...res.written].sort()).toEqual(["hero", "placeholder"]);
    const svg = fs.readFileSync(path.join(outDir, "hero.svg"), "utf8");
    expect(svg).toContain("<svg");
    expect(svg).toMatch(/#122C40|#C6B5E5/i);
    expect(readManifest(manifestPath).hero).toEqual({
      src: "/generated/hero.svg",
      alt: "Sac Lucky Factory en vedette",
      generated: false,
    });
  });

  it("skips existing files", async () => {
    const { outDir, manifestPath } = tmp();
    fs.writeFileSync(path.join(outDir, "hero.svg"), "EXISTING");
    const res = await generateAll({ prompts: sample, outDir, manifestPath, env: mockEnv });
    expect(res.skipped).toContain("hero");
    expect(res.written).not.toContain("hero");
    expect(fs.readFileSync(path.join(outDir, "hero.svg"), "utf8")).toBe("EXISTING");
  });

  it("force rewrites existing files", async () => {
    const { outDir, manifestPath } = tmp();
    fs.writeFileSync(path.join(outDir, "hero.svg"), "EXISTING");
    const res = await generateAll({ prompts: sample, outDir, manifestPath, env: mockEnv, force: true });
    expect(res.written).toContain("hero");
    expect(res.skipped).not.toContain("hero");
    expect(fs.readFileSync(path.join(outDir, "hero.svg"), "utf8")).toContain("<svg");
  });

  it("merges with an existing manifest", async () => {
    const { outDir, manifestPath } = tmp();
    const other = { src: "/generated/other.webp", alt: "Autre", generated: true };
    fs.writeFileSync(manifestPath, JSON.stringify({ other }));
    await generateAll({ prompts: sample, outDir, manifestPath, env: mockEnv });
    const m = readManifest(manifestPath);
    expect(m.other).toEqual(other);
    expect(m.hero.src).toBe("/generated/hero.svg");
    expect(m.placeholder.src).toBe("/generated/placeholder.svg");
  });
});

describe("generateAll (real mode)", () => {
  it("runs the model, downloads, converts to webp <= 1600px and marks generated:true", async () => {
    const { outDir, manifestPath } = tmp();
    const png = await sharp({
      create: { width: 2000, height: 2500, channels: 3, background: "#C6B5E5" },
    }).png().toBuffer();
    const run = vi.fn(async () => "https://x/y.png");
    const download = vi.fn(async () => png);
    const res = await generateAll({
      prompts: [sample[0]!], outDir, manifestPath, env: realEnv, run: run as never, download,
    });
    expect(res.written).toEqual(["hero"]);
    expect(run).toHaveBeenCalledTimes(1);
    const input = (run.mock.calls[0] as unknown[])[1] as Record<string, unknown>;
    expect(input).toMatchObject({ prompt: sample[0]!.prompt, aspect_ratio: "16:9", output_format: "webp" });
    expect(download).toHaveBeenCalledWith("https://x/y.png");
    const meta = await sharp(fs.readFileSync(path.join(outDir, "hero.webp"))).metadata();
    expect(meta.format).toBe("webp");
    expect(meta.width!).toBeLessThanOrEqual(1600);
    expect(readManifest(manifestPath).hero).toEqual({
      src: "/generated/hero.webp",
      alt: "Sac Lucky Factory en vedette",
      generated: true,
    });
  });
});

describe("committed apps/web/public/generated", () => {
  it("has a manifest entry and file for every prompt key", () => {
    const manifest = readManifest(path.join(publicGenerated, "manifest.json")) as Record<string, { src: string }>;
    for (const p of loadPrompts()) expect(manifest[p.key], p.key).toBeDefined();
    for (const [key, entry] of Object.entries(manifest)) {
      expect(/^\/generated\/|^\/photos\/[^/]+\.webp$/.test(entry.src), key).toBe(true);
      const file = path.join(root, "apps/web/public", entry.src);
      expect(fs.existsSync(file), `${key} -> ${entry.src}`).toBe(true);
    }
  });
});

describe("getImage", () => {
  it("returns the manifest entry for a known key", async () => {
    const { getImage } = await import("../../../apps/web/lib/images");
    const manifest = readManifest(path.join(publicGenerated, "manifest.json"));
    expect(getImage("hero")).toEqual(manifest.hero);
    expect(getImage("hero").src).toMatch(/^\/generated\/hero\.(svg|webp)$|^\/photos\/[^/]+\.webp$/);
  });

  it("falls back to the placeholder entry for an unknown key", async () => {
    const { getImage } = await import("../../../apps/web/lib/images");
    expect(getImage("does-not-exist")).toEqual(getImage("placeholder"));
    expect(getImage("does-not-exist").src).toMatch(/placeholder/);
  });
});
