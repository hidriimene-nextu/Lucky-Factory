import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { closeDb } from "@lf/db/connection";
import { getBagModelById } from "@lf/db/catalog";
import { computeCustomPrice } from "@lf/core/pricing";
import { POST } from "../../app/api/preview/route";
import { getImage } from "../../lib/images";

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


const DENIM_ID = "b0000000-0000-4000-8000-000000000001"; // lucky-denim : courte, longue, bandouliere
const HOBO_ID = "b0000000-0000-4000-8000-000000000002"; // lucky-hobo : courte, chaine
const UNKNOWN_ID = "b0000000-0000-4000-8000-0000000000ff";
const PUBLIC_DIR = fileURLToPath(new URL("../../public", import.meta.url));

function makeRequest(body: unknown, raw = false): Request {
  return new Request("http://localhost/api/preview", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: raw ? (body as string) : JSON.stringify(body),
  });
}

function validBody(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    imageUrl: "https://example.com/mon-jean.jpg",
    bagModelId: DENIM_ID,
    options: { anses: "courte", details: [] },
    ...overrides,
  };
}

async function expectError(res: Response, status: number): Promise<void> {
  expect(res.status).toBe(status);
  const json = (await res.json()) as { error?: unknown };
  expect(typeof json.error).toBe("string");
  expect((json.error as string).length).toBeGreaterThan(0);
}

beforeEach(() => {
  process.env.LF_PGLITE_DIR = "memory://";
  delete process.env.DATABASE_URL;
  delete process.env.REPLICATE_API_TOKEN;
});

afterEach(async () => {
  await closeDb();
});

describe("POST /api/preview", () => {
  it("gives a guest one free preview, then asks them to sign in", async () => {
    SIGNED_IN.userId = null;
    try {
      const guest = () => {
        const r = makeRequest(validBody());
        r.headers.set("x-forwarded-for", "203.0.113.60");
        return r;
      };
      expect((await POST(guest())).status).toBe(200);
      const res = await POST(guest());
      expect(res.status).toBe(429);
      expect(((await res.json()) as { code?: string }).code).toBe("guest_limit");
    } finally {
      SIGNED_IN.userId = "a0000000-0000-4000-8000-000000000002";
    }
  });

  it("does not use up the free preview when the request is invalid", async () => {
    SIGNED_IN.userId = null;
    try {
      const bad = makeRequest(validBody({ bagModelId: UNKNOWN_ID }));
      bad.headers.set("x-forwarded-for", "203.0.113.61");
      expect((await POST(bad)).status).toBe(404);
      const ok = makeRequest(validBody());
      ok.headers.set("x-forwarded-for", "203.0.113.61");
      expect((await POST(ok)).status).toBe(200);
    } finally {
      SIGNED_IN.userId = "a0000000-0000-4000-8000-000000000002";
    }
  });

  it("succès en mode mock : url = image statique du modèle, fichier existant, mock true", async () => {
    const res = await POST(makeRequest(validBody()));
    expect(res.status).toBe(200);
    const json = (await res.json()) as { url: string; price: number; mock: boolean; prompt: string };
    const expected = getImage("model-lucky-denim").src;
    expect(json.url).toBe(expected);
    expect(existsSync(`${PUBLIC_DIR}${expected}`)).toBe(true);
    expect(json.mock).toBe(true);
    expect(typeof json.prompt).toBe("string");
    expect(typeof json.price).toBe("number");
  });

  it("prix = computeCustomPrice pour la gamme et les détails fournis", async () => {
    const options = { anses: "chaine", details: ["clous", "doublure-satin"] };
    const res = await POST(makeRequest(validBody({ bagModelId: HOBO_ID, options, fabricTier: "rare" })));
    expect(res.status).toBe(200);
    const json = (await res.json()) as { price: number; url: string };
    const model = await getBagModelById(HOBO_ID);
    expect(model).not.toBeNull();
    expect(json.price).toBe(computeCustomPrice(model!, "rare", options));
    expect(json.url).toBe(getImage("model-lucky-hobo").src);
  });

  it("gamme par défaut : standard", async () => {
    const options = { anses: "longue", details: ["broderie-initiales"], initiales: "EM" };
    const res = await POST(makeRequest(validBody({ options })));
    expect(res.status).toBe(200);
    const json = (await res.json()) as { price: number };
    const model = await getBagModelById(DENIM_ID);
    expect(json.price).toBe(computeCustomPrice(model!, "standard", options));
  });

  it("initiales manquantes avec la broderie -> 400", async () => {
    const options = { anses: "longue", details: ["broderie-initiales"] };
    const res = await POST(makeRequest(validBody({ options })));
    await expectError(res, 400);
  });

  it("JSON invalide -> 400", async () => {
    const res = await POST(makeRequest("{ pas du json", true));
    await expectError(res, 400);
  });

  it("champs manquants -> 400", async () => {
    const res = await POST(makeRequest({ bagModelId: DENIM_ID }));
    await expectError(res, 400);
  });

  it("modèle inconnu -> 404", async () => {
    const res = await POST(makeRequest(validBody({ bagModelId: UNKNOWN_ID })));
    await expectError(res, 404);
  });

  it("anses non proposées par le modèle -> 400", async () => {
    const res = await POST(makeRequest(validBody({ options: { anses: "chaine", details: [] } })));
    await expectError(res, 400);
  });

  it("détail inconnu -> 400", async () => {
    const res = await POST(makeRequest(validBody({ options: { anses: "courte", details: ["paillettes"] } })));
    await expectError(res, 400);
  });
});
