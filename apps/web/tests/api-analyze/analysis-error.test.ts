import { describe, expect, it, vi } from "vitest";
import { buildRequest, makePng, pngFile } from "./helpers";

// Ces routes sont réservées aux comptes connectés : on simule une session
// valide (compte client du jeu de démo). Le cas « non connecté » est testé à part.
const SIGNED_IN = vi.hoisted(() => {
  process.env.LF_PGLITE_DIR ??= "memory://";
  return { userId: "a0000000-0000-4000-8000-000000000002" as string | null };
});
vi.mock("../../lib/auth", async (orig) => ({
  ...(await orig<typeof import("../../lib/auth")>()),
  getSessionUserId: vi.fn(async () => SIGNED_IN.userId),
}));


delete process.env.REPLICATE_API_TOKEN;

vi.mock("@lf/ai/analyze", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@lf/ai/analyze")>();
  return {
    ...actual,
    analyzeFabric: vi.fn(async () => {
      throw new actual.AnalysisError("Analysis failed");
    }),
  };
});

const FRENCH_ACCENTS = /[éèàêç]/i;
const FRENCH_WORDS = /format non|vêtement|tissu|requête|erreur|introuvable|désolé|manquante|invalide\b/i;

function expectEnglish(message: unknown): void {
  expect(typeof message).toBe("string");
  expect(message as string).not.toMatch(FRENCH_ACCENTS);
  expect(message as string).not.toMatch(FRENCH_WORDS);
}

describe("POST /api/analyze — AnalysisError", () => {
  it("returns 422 with an error message when analyzeFabric throws AnalysisError", async () => {
    const { POST } = await import("../../app/api/analyze/route");
    const png = await makePng(800, 600);
    const res = await POST(buildRequest(pngFile(png)));
    expect(res.status).toBe(422);
    const body = (await res.json()) as { error?: unknown };
    expect(typeof body.error).toBe("string");
    expect((body.error as string).length).toBeGreaterThan(0);
    expectEnglish(body.error);
  });
});
