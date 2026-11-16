import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createDb, type Db } from "@lf/db/connection";
import { CustomizationRequestSchema, type FabricAnalysis } from "@lf/core/schemas";
import {
  CustomizationError,
  createCustomizationRequest,
  getCustomizationRequest,
  listCustomizationRequests,
  markCustomizationOrdered,
  reviewCustomizationRequest,
} from "@lf/db/customizations";

const ORDERED = "e0000000-0000-4000-8000-000000000001";
const APPROVED = "e0000000-0000-4000-8000-000000000002";
const REJECTED = "e0000000-0000-4000-8000-000000000003";
const PENDING_A = "e0000000-0000-4000-8000-000000000004";
const PENDING_B = "e0000000-0000-4000-8000-000000000005";
const MODEL = "b0000000-0000-4000-8000-000000000002";
const UNKNOWN_ID = "e0000000-0000-4000-8000-0000000000ff";

const analysis: FabricAnalysis = {
  adapte: true,
  matiere: "jean",
  couleurs: ["indigo", "bleu delave"],
  etat: "bon",
  defauts: ["usure aux coudes", "petit accroc"],
  surface_cm2: 4800,
  modeles_compatibles: ["lucky-denim", "lucky-hobo"],
  raison: "Jean épais, surface suffisante.",
  confiance: 0.87,
};

function validInput() {
  return {
    imageUrl: "/uploads/veste.jpg",
    analysis: structuredClone(analysis),
    previewUrl: null as string | null,
    bagModelId: MODEL,
    options: { anses: "chaine", details: ["doublure satin"] },
    price: 17900,
  };
}

async function expectCode(p: Promise<unknown>, code: string) {
  const err = await p.then(
    () => null,
    (e: unknown) => e,
  );
  expect(err).toBeInstanceOf(CustomizationError);
  expect((err as CustomizationError).code).toBe(code);
}

let db: Db;
beforeEach(async () => {
  db = await createDb({ dataDir: "memory://" });
});
afterEach(async () => {
  await db.close();
});

describe("listCustomizationRequests", () => {
  it("returns the 5 seeded requests, all schema-valid", async () => {
    const list = await listCustomizationRequests(undefined, db);
    expect(list).toHaveLength(5);
    for (const r of list) expect(CustomizationRequestSchema.safeParse(r).success).toBe(true);
  });

  it("filters by status", async () => {
    const list = await listCustomizationRequests({ status: "pending_review" }, db);
    expect(list.map((r) => r.id).sort()).toEqual([PENDING_A, PENDING_B]);
    expect(list.every((r) => r.status === "pending_review")).toBe(true);
  });

  it("orders newest first", async () => {
    const list = await listCustomizationRequests({}, db);
    expect(list.map((r) => r.id)).toEqual([PENDING_B, PENDING_A, REJECTED, APPROVED, ORDERED]);
  });
});

describe("getCustomizationRequest", () => {
  it("returns a seeded request by id", async () => {
    const r = await getCustomizationRequest(APPROVED, db);
    expect(r?.id).toBe(APPROVED);
    expect(r?.status).toBe("approved");
  });

  it("returns null for an unknown id", async () => {
    expect(await getCustomizationRequest(UNKNOWN_ID, db)).toBeNull();
  });
});

describe("createCustomizationRequest", () => {
  it("creates a pending_review request that passes the schema", async () => {
    const r = await createCustomizationRequest(validInput(), db);
    expect(CustomizationRequestSchema.safeParse(r).success).toBe(true);
    expect(r.status).toBe("pending_review");
    expect(r.reviewNote).toBeNull();
    expect(r.price).toBe(17900);
    expect(r.bagModelId).toBe(MODEL);
    const fetched = await getCustomizationRequest(r.id, db);
    expect(fetched?.id).toBe(r.id);
    expect(await listCustomizationRequests(undefined, db)).toHaveLength(6);
  });

  it("rejects an invalid analysis with code invalid", async () => {
    const input = validInput();
    (input.analysis as Record<string, unknown>).confiance = 1.5;
    await expectCode(createCustomizationRequest(input, db), "invalid");
  });

  it("rejects a non-integer price with code invalid", async () => {
    await expectCode(createCustomizationRequest({ ...validInput(), price: 179.5 }, db), "invalid");
  });

  it("rejects a non-positive price with code invalid", async () => {
    await expectCode(createCustomizationRequest({ ...validInput(), price: 0 }, db), "invalid");
  });

  it("rejects an unknown bag model with code not_found", async () => {
    await expectCode(
      createCustomizationRequest({ ...validInput(), bagModelId: "b0000000-0000-4000-8000-0000000000ff" }, db),
      "not_found",
    );
  });

  it("round-trips analysis and options deep-equal", async () => {
    const created = await createCustomizationRequest(validInput(), db);
    const fetched = await getCustomizationRequest(created.id, db);
    expect(fetched?.analysis).toEqual(analysis);
    expect(fetched?.options).toEqual({ anses: "chaine", details: ["doublure satin"] });
  });
});

describe("reviewCustomizationRequest", () => {
  async function reviewedAt(id: string) {
    const { rows } = await db.query<{ reviewed_at: unknown }>(
      "SELECT reviewed_at FROM customization_requests WHERE id = $1",
      [id],
    );
    return rows[0]?.reviewed_at ?? null;
  }

  it("approves a pending request and sets reviewed_at", async () => {
    const r = await reviewCustomizationRequest(PENDING_A, "approve", undefined, db);
    expect(r.status).toBe("approved");
    expect((await getCustomizationRequest(PENDING_A, db))?.status).toBe("approved");
    expect(await reviewedAt(PENDING_A)).not.toBeNull();
  });

  it("rejects a pending request with a note", async () => {
    const r = await reviewCustomizationRequest(PENDING_B, "reject", "Tissu trop fragile.", db);
    expect(r.status).toBe("rejected");
    expect(r.reviewNote).toBe("Tissu trop fragile.");
    const fetched = await getCustomizationRequest(PENDING_B, db);
    expect(fetched?.reviewNote).toBe("Tissu trop fragile.");
    expect(await reviewedAt(PENDING_B)).not.toBeNull();
  });

  it("refuses a second review with invalid_state", async () => {
    await reviewCustomizationRequest(PENDING_A, "approve", undefined, db);
    await expectCode(reviewCustomizationRequest(PENDING_A, "reject", "trop tard", db), "invalid_state");
  });

  it("refuses to review a non-pending seeded request with invalid_state", async () => {
    await expectCode(reviewCustomizationRequest(APPROVED, "reject", undefined, db), "invalid_state");
  });

  it("reports not_found for an unknown id", async () => {
    await expectCode(reviewCustomizationRequest(UNKNOWN_ID, "approve", undefined, db), "not_found");
  });
});

describe("markCustomizationOrdered", () => {
  it("moves an approved request to ordered", async () => {
    const r = await markCustomizationOrdered(APPROVED, db);
    expect(r.status).toBe("ordered");
    expect((await getCustomizationRequest(APPROVED, db))?.status).toBe("ordered");
  });

  it("moves a pending_review request to ordered", async () => {
    const r = await markCustomizationOrdered(PENDING_A, db);
    expect(r.status).toBe("ordered");
  });

  it("refuses a rejected request with invalid_state", async () => {
    await expectCode(markCustomizationOrdered(REJECTED, db), "invalid_state");
  });

  it("refuses an already ordered request with invalid_state", async () => {
    await expectCode(markCustomizationOrdered(ORDERED, db), "invalid_state");
  });

  it("reports not_found for an unknown id", async () => {
    await expectCode(markCustomizationOrdered(UNKNOWN_ID, db), "not_found");
  });
});
