import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { closeDb, getDb } from "@lf/db/connection";
import { getBagModelById } from "@lf/db/catalog";
import { getCustomizationRequest } from "@lf/db/customizations";
import { computeCustomPrice } from "@lf/core/pricing";
import type { FabricAnalysis } from "@lf/core/schemas";
import { POST } from "../../app/api/customizations/route";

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


const LUCKY_DENIM = "b0000000-0000-4000-8000-000000000001"; // handles: courte, longue, bandouliere
const UNKNOWN_MODEL = "b0000000-0000-4000-8000-0000000000ff";

const analysis: FabricAnalysis = {
  adapte: true,
  matiere: "jean",
  couleurs: ["indigo"],
  etat: "bon",
  defauts: [],
  surface_cm2: 5000,
  modeles_compatibles: ["lucky-denim"],
  raison: "Thick denim in good condition.",
  confiance: 0.9,
};

function body(overrides: Record<string, unknown> = {}) {
  return {
    imageUrl: "https://example.com/jean.jpg",
    analysis,
    previewUrl: null,
    bagModelId: LUCKY_DENIM,
    options: { anses: "longue", details: ["clous"] },
    fabricTier: "rare",
    ...overrides,
  };
}

function req(payload: unknown): Request {
  return new Request("http://localhost/api/customizations", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: typeof payload === "string" ? payload : JSON.stringify(payload),
  });
}

async function expectedPrice(): Promise<{ price: number; name: string }> {
  const model = await getBagModelById(LUCKY_DENIM);
  if (!model) throw new Error("seed model missing");
  return {
    price: computeCustomPrice(model, "rare", { anses: "longue", details: ["clous"] }),
    name: `Custom bag – ${model.name}`,
  };
}

async function countRequests(): Promise<number> {
  const db = await getDb();
  const { rows } = await db.query<{ n: number | string }>(
    "SELECT count(*)::int AS n FROM customization_requests",
  );
  return Number(rows[0]?.n);
}

const FRENCH_ACCENTS = /[éèàêç]/i;
const FRENCH_WORDS = /format non|vêtement|tissu|requête|erreur|introuvable|désolé|manquante|invalide\b/i;

function expectEnglish(message: unknown): void {
  expect(typeof message).toBe("string");
  expect(message as string).not.toMatch(FRENCH_ACCENTS);
  expect(message as string).not.toMatch(FRENCH_WORDS);
}

beforeEach(() => {
  process.env.LF_PGLITE_DIR = "memory://";
  delete process.env.DATABASE_URL;
});

afterEach(async () => {
  await closeDb();
});

describe("POST /api/customizations", () => {
  it("refuses with 401 and saves nothing when nobody is signed in", async () => {
    const before = await countRequests();
    SIGNED_IN.userId = null;
    try {
      const res = await POST(req(body()));
      expect(res.status).toBe(401);
      expect(await countRequests()).toBe(before);
    } finally {
      SIGNED_IN.userId = "a0000000-0000-4000-8000-000000000002";
    }
  });

  it("attaches the creation to the signed-in account", async () => {
    const res = await POST(req(body()));
    expect(res.status).toBe(201);
    const { id } = (await res.json()) as { id: string };
    const db = await getDb();
    const { rows } = await db.query<{ user_id: string }>(
      "SELECT user_id::text AS user_id FROM customization_requests WHERE id = $1::uuid",
      [id],
    );
    expect(rows[0]?.user_id).toBe("a0000000-0000-4000-8000-000000000002");
  });

  it("returns 201 with id, server price, name and pending_review status", async () => {
    const res = await POST(req(body()));
    expect(res.status).toBe(201);
    const json = await res.json();
    const { price, name } = await expectedPrice();
    expect(typeof json.id).toBe("string");
    expect(json.id.length).toBeGreaterThan(0);
    expect(json.price).toBe(price);
    expect(json.name).toBe(name);
    expect(json.status).toBe("pending_review");
  });

  it("persists the request with the same analysis and price", async () => {
    const res = await POST(req(body()));
    const json = await res.json();
    const saved = await getCustomizationRequest(json.id);
    expect(saved).not.toBeNull();
    expect(saved!.analysis).toEqual(analysis);
    expect(saved!.price).toBe(json.price);
    expect(saved!.bagModelId).toBe(LUCKY_DENIM);
    expect(saved!.options).toEqual({ anses: "longue", details: ["clous"] });
  });

  it("ignores a client-sent price and recomputes it server-side", async () => {
    const res = await POST(req(body({ price: 1 })));
    expect(res.status).toBe(201);
    const json = await res.json();
    const { price } = await expectedPrice();
    expect(json.price).toBe(price);
    expect(json.price).not.toBe(1);
    const saved = await getCustomizationRequest(json.id);
    expect(saved!.price).toBe(price);
  });

  it("returns 422 with an error and persists nothing when the fabric is not suitable", async () => {
    const before = await countRequests();
    const res = await POST(req(body({ analysis: { ...analysis, adapte: false } })));
    expect(res.status).toBe(422);
    const json = await res.json();
    expect(typeof json.error).toBe("string");
    expect(json.error.length).toBeGreaterThan(0);
    expectEnglish(json.error);
    expect(await countRequests()).toBe(before);
  });

  it("returns 404 for an unknown bag model", async () => {
    const res = await POST(req(body({ bagModelId: UNKNOWN_MODEL })));
    expect(res.status).toBe(404);
    const json = await res.json();
    expect(typeof json.error).toBe("string");
    expectEnglish(json.error);
  });

  it("returns 400 for an invalid body", async () => {
    const res = await POST(req({ imageUrl: 42, options: "nope" }));
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(typeof json.error).toBe("string");
    expectEnglish(json.error);
  });

  it("returns 400 with an English error for a non-JSON body", async () => {
    const res = await POST(req("{not json"));
    expect(res.status).toBe(400);
    const json = await res.json();
    expectEnglish(json.error);
  });

  it("returns 400 for a handle not offered by the model", async () => {
    const res = await POST(req(body({ options: { anses: "chaine", details: [] } })));
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(typeof json.error).toBe("string");
    expectEnglish(json.error);
  });
});
