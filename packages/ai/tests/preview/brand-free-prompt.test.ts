import { describe, expect, it } from "vitest";
import { buildPreviewPrompt } from "../../src/preview";

const model = { slug: "lucky-hobo", name: "Lucky Hobo" };

describe("aperçu sans logos", () => {
  it("n'exige plus de garder les impressions du vêtement et interdit les graphismes", () => {
    const p = buildPreviewPrompt(model, { anses: "courte", details: [] });
    expect(p).not.toMatch(/any visible print/i);
    expect(p).toMatch(/logos, emblems, badges/);
    expect(p).toMatch(/racing or contrast stripes/);
  });

  it("décrit une matière unie quand des logos ont été repérés", () => {
    const p = buildPreviewPrompt(model, {
      anses: "courte",
      details: [],
      plainFabric: { material: "simili-cuir", colors: ["black"] },
    });
    expect(p).toContain("plain, solid black faux leather");
  });
});
