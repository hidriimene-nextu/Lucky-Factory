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

// Prompt produced today for these options (no colour) — must stay identical.
const BASELINE =
  'Professional product photography of a premium handbag "Lucky Denim" made entirely from the fabric shown in the input image. ' +
  "Keep the exact texture, color and pattern of the fabric. Handle: courte. Details: clous. " +
  "Soft lilac studio background with chrome Y2K accents, realistic stitching and construction, sharp focus, high-end e-commerce look, 4:5 aspect ratio.";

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
