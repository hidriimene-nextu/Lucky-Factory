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
    expect(BASELINE).toContain("Image 1 is the customer's garment");
    expect(BASELINE).toContain("Image 2 is a shape reference only");
    expect(BASELINE.toLowerCase()).toContain("crescent hobo");
    expect(BASELINE).toContain("single short shoulder strap");
    expect(BASELINE).toContain("silver micro-studs");
  });
});

describe("studio-options: PREVIEW_COLORS", () => {
  it("exports exactly the five colours", () => {
    const colors = (preview as Record<string, unknown>).PREVIEW_COLORS as readonly string[] | undefined;
    expect(colors).toBeDefined();
    expect([...(colors ?? [])].sort()).toEqual(["denim", "ivory", "lilac", "powder-blue", "silver"]);
  });
});

describe("studio-options: the old accent colour no longer changes the prompt", () => {
  // It used to tint the whole bag (a black jacket came out navy with "denim").
  for (const color of Object.keys(COLOR_WORDS)) {
    it(`ignores colour ${color}`, () => {
      const opts = { anses: "courte", details: ["clous"], color } as Parameters<typeof buildPreviewPrompt>[1];
      expect(buildPreviewPrompt(MODEL, opts)).toBe(BASELINE);
    });
  }
});
