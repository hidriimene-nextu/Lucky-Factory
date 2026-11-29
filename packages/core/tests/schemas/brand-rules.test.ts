import { describe, expect, it } from "vitest";
import { applyBrandRules, FabricAnalysisSchema, type FabricAnalysis } from "../../src/schemas";

const base: FabricAnalysis = {
  adapte: true,
  matiere: "jean",
  couleurs: ["brown"],
  etat: "bon",
  defauts: [],
  surface_cm2: 1800,
  modeles_compatibles: ["lucky-tote"],
  raison: "Sturdy cotton.",
  confiance: 0.8,
};

describe("règles de marque", () => {
  it("accepte une analyse sans les nouveaux champs (anciennes créations)", () => {
    expect(FabricAnalysisSchema.safeParse(base).success).toBe(true);
  });

  it("garde un tissu avec un simple logo isolé", () => {
    const out = applyBrandRules({ ...base, logo: true, marque: "Nike" });
    expect(out.adapte).toBe(true);
    expect(out.modeles_compatibles).toEqual(["lucky-tote"]);
  });

  it("refuse un tissu dont le motif est une marque (monogramme)", () => {
    const out = applyBrandRules({ ...base, motif_marque: true, marque: "Louis Vuitton" });
    expect(out.adapte).toBe(false);
    expect(out.modeles_compatibles).toEqual([]);
    expect(out.raison).toContain("Louis Vuitton");
  });
});
