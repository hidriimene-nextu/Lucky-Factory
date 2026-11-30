import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { closeDb } from "@lf/db/connection";
import { POST } from "../../apps/web/app/api/preview/route";

// /api/preview est réservé aux comptes connectés : session simulée (compte de démo).
vi.mock("../../apps/web/lib/auth", async (orig) => ({
  ...(await orig<typeof import("../../apps/web/lib/auth")>()),
  getSessionUserId: vi.fn(async () => "a0000000-0000-4000-8000-000000000002"),
}));

const DENIM_ID = "b0000000-0000-4000-8000-000000000001"; // handles: courte, longue, bandouliere

function req(color: unknown): Request {
  return new Request("http://localhost/api/preview", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      imageUrl: "https://example.com/jean.jpg",
      bagModelId: DENIM_ID,
      options: { anses: "courte", details: [], color },
    }),
  });
}

beforeEach(() => {
  process.env.LF_PGLITE_DIR = "memory://";
  delete process.env.DATABASE_URL;
  delete process.env.REPLICATE_API_TOKEN;
});

afterEach(async () => {
  await closeDb();
});

describe("studio-options: POST /api/preview colour", () => {
  it("200 with a valid colour, which no longer tints the prompt", async () => {
    const res = await POST(req("powder-blue"));
    expect(res.status).toBe(200);
    const json = (await res.json()) as { prompt: string };
    expect(json.prompt.toLowerCase()).not.toContain("powder blue");
  });

  it("400 with an unknown colour", async () => {
    const res = await POST(req("chartreuse"));
    expect(res.status).toBe(400);
  });

  it("error message for an unknown colour is in English", async () => {
    const res = await POST(req("chartreuse"));
    const json = (await res.json()) as { error?: unknown };
    expect(typeof json.error).toBe("string");
    expect(json.error as string).not.toMatch(/[éèêàâçùûôîï«»]/i);
    expect(json.error as string).not.toMatch(/\b(requête|invalide|modèle|couleur)\b/i);
  });
});
