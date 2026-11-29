import { describe, expect, it } from "vitest";
import * as preview from "@lf/ai/preview";
import { buildPreviewPrompt, generatePreview } from "@lf/ai/preview";

const MODEL = { slug: "lucky-denim", name: "Lucky Denim" };
const COLOR_WORDS: Record<string, string> = {
  denim: "denim",
  "powder-blue": "powder blue",
  ivory: "ivory",
  lilac: "lilac",
  silver: "silver",
};

// Prompt without colour: the colour must only ADD a sentence to it. Every bag
// shares the same crescent-hobo silhouette, given to the image model as a
// reference photo (image 1) plus the customer's garment (image 2).
const BASELINE = buildPreviewPrompt(MODEL, { anses: "courte", details: ["clous"] });

describe("studio-options: baseline prompt", () => {
  it("tells the model to copy the reference shape and use the garment's fabric", () => {
    expect(BASELINE).toContain("Image 1 is the reference bag");
    expect(BASELINE).toContain("Image 2 is the customer's garment");
    expect(BASELINE.toLowerCase()).toContain("crescent hobo");
    expect(BASELINE).toContain("single short shoulder strap");
    expect(BASELINE).toContain("extra silver studs");
  });
});

describe("studio-options: PREVIEW_COLORS", () => {
  it("exports exactly the five colours", () => {
    const colors = (preview as Record<string, unknown>).PREVIEW_COLORS as readonly string[] | undefined;
    expect(colors).toBeDefined();
    expect([...(colors ?? [])].sort()).toEqual(["denim", "ivory", "lilac", "powder-blue", "silver"]);
  });
});

describe("studio-options: buildPreviewPrompt with colour", () => {
  for (const [color, word] of Object.entries(COLOR_WORDS)) {
    it(`mentions "${word}" for colour ${color}`, () => {
      const opts = { anses: "courte", details: ["clous"], color } as Parameters<typeof buildPreviewPrompt>[1];
      const prompt = buildPreviewPrompt(MODEL, opts);
      expect(prompt).not.toBe(BASELINE);
      expect(prompt.startsWith(BASELINE.replace(/ Plain seamless[\s\S]*$/, ""))).toBe(true);
      expect(prompt.toLowerCase()).toContain(word);
    });
  }

  it("is unchanged when no colour is given", () => {
    expect(buildPreviewPrompt(MODEL, { anses: "courte", details: ["clous"] })).toBe(BASELINE);
  });

  it("generatePreview passes the colour through to the prompt (mock mode)", async () => {
    const opts = { anses: "courte", details: ["clous"], color: "powder-blue" } as Parameters<typeof generatePreview>[2];
    const res = await generatePreview("https://example.com/x.jpg", MODEL, opts, { env: {} });
    expect(res.prompt.toLowerCase()).toContain("powder blue");
  });
});
