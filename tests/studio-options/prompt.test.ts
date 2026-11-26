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
// Every bag shares the same Y2K crescent-hobo silhouette (see
// BAG_SHAPE_DESCRIPTION in @lf/ai/preview): there's no more per-model shape,
// so this description is now baked into every prompt regardless of options.
const BASELINE =
  'Studio product photo of the "Lucky Denim" bag, made entirely from the fabric shown in the input image. ' +
  "Y2K-style crescent hobo shoulder bag, centered, front view. Half-moon / croissant silhouette with a deep " +
  "U-shaped scooped top opening. Flat smooth central front panel in a soft trapezoid shape, framed by heavily " +
  "ruched, gathered side panels that form thick scalloped ruffles along both curved edges. Scattered tiny " +
  "metal micro-studs sprinkled randomly across the front panel and along the top seam. Visible fine " +
  "topstitching and clean piping along the edges. Material: keep the exact texture, color and pattern of " +
  "the fabric shown in the input image. Handle: courte, attached with round metal O-rings, in silver finish " +
  "hardware. Details: clous. Plain seamless grey-mauve studio backdrop, soft diffused lighting, subtle " +
  "reflective floor with a soft shadow beneath the bag, high detail, sharp focus, realistic textures, " +
  "luxury e-commerce photography, 4:5 aspect ratio.";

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
