import { describe, expect, it, vi } from "vitest";
import { buildRequest, makePng, pngFile } from "./helpers";

delete process.env.REPLICATE_API_TOKEN;

vi.mock("@lf/ai/analyze", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@lf/ai/analyze")>();
  return {
    ...actual,
    analyzeFabric: vi.fn(async () => {
      throw new actual.AnalysisError("Analyse impossible");
    }),
  };
});

describe("POST /api/analyze — AnalysisError", () => {
  it("returns 422 with an error message when analyzeFabric throws AnalysisError", async () => {
    const { POST } = await import("../../app/api/analyze/route");
    const png = await makePng(800, 600);
    const res = await POST(buildRequest(pngFile(png)));
    expect(res.status).toBe(422);
    const body = (await res.json()) as { error?: unknown };
    expect(typeof body.error).toBe("string");
    expect((body.error as string).length).toBeGreaterThan(0);
  });
});
