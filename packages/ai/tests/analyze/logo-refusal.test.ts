import { describe, expect, it } from "vitest";
import type { FabricAnalysis } from "@lf/core/schemas";
import { undoLogoOnlyRefusal } from "../../src/analyze";

const refused: FabricAnalysis = {
  adapte: false,
  matiere: "simili-cuir",
  couleurs: ["black"],
  etat: "bon",
  defauts: [],
  surface_cm2: 2500,
  modeles_compatibles: [],
  raison: "The jacket displays the BMW logo, so it cannot be used.",
  confiance: 0.8,
  logo: true,
  motif_marque: false,
  marque: "BMW",
};

describe("logo seul ≠ refus", () => {
  it("réaccepte une veste refusée seulement à cause de logos", () => {
    const out = undoLogoOnlyRefusal(refused);
    expect(out.adapte).toBe(true);
    expect(out.modeles_compatibles.length).toBeGreaterThan(0);
  });
  it("garde le refus pour un motif de marque", () => {
    expect(undoLogoOnlyRefusal({ ...refused, motif_marque: true }).adapte).toBe(false);
  });
  it("garde le refus pour un tissu abîmé ou trop petit", () => {
    expect(undoLogoOnlyRefusal({ ...refused, etat: "abime" }).adapte).toBe(false);
    expect(undoLogoOnlyRefusal({ ...refused, surface_cm2: 500 }).adapte).toBe(false);
  });
  it("garde un refus sans rapport avec la marque", () => {
    expect(undoLogoOnlyRefusal({ ...refused, raison: "Too stretchy and thin for a bag." }).adapte).toBe(false);
  });
});
