import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createDb, type Db } from "@lf/db/connection";
import {
  createCustomizationRequest,
  deleteSavedCustomization,
  getCustomizationOrderLinks,
  getCustomizationRequest,
} from "@lf/db/customizations";
import { createOrder, updateOrderStatus } from "@lf/db/orders";
import { createUser } from "@lf/db/users";

const MODEL = "b0000000-0000-4000-8000-000000000001";
const analysis = {
  adapte: true, matiere: "jean" as const, couleurs: ["indigo"], etat: "bon" as const, defauts: [],
  surface_cm2: 5000, modeles_compatibles: ["lucky-denim"], raison: "Good denim.", confiance: 0.9,
};

let db: Db;
beforeAll(async () => {
  db = await createDb({ dataDir: "memory://" });
});
afterAll(async () => {
  await db.close();
});

const newCreation = (userId: string) =>
  createCustomizationRequest(
    { imageUrl: "/x.jpg", analysis, previewUrl: null, bagModelId: MODEL, options: { anses: "longue", details: [] }, price: 26000, userId },
    db,
  );

describe("creation lifecycle", () => {
  it("a saved design has no order; its order shows up once ordered, and follows payment", async () => {
    const u = await createUser({ email: "c1@test.dev", name: "C", password: "password123" }, db);
    const c = await newCreation(u.id);
    expect((await getCustomizationOrderLinks([c.id], db)).get(c.id)).toBeUndefined();

    const order = await createOrder(
      {
        customer: { email: "c1@test.dev", name: "C" }, country: "US", userId: u.id,
        items: [{ kind: "customization", customizationId: c.id, quantity: 1 }],
        shippingAddress: { fullName: "C", line1: "1 Main St", city: "Boston", postalCode: "02110", country: "US" },
      },
      db,
    );
    expect((await getCustomizationOrderLinks([c.id], db)).get(c.id)).toEqual({ orderId: order.id, orderStatus: "pending_payment" });
    await updateOrderStatus(order.id, "paid", db);
    expect((await getCustomizationOrderLinks([c.id], db)).get(c.id)?.orderStatus).toBe("paid");
  });

  it("only the author can delete a saved design, and never once ordered", async () => {
    const owner = await createUser({ email: "c2@test.dev", name: "O", password: "password123" }, db);
    const other = await createUser({ email: "c3@test.dev", name: "X", password: "password123" }, db);
    const c = await newCreation(owner.id);
    expect(await deleteSavedCustomization(other.id, c.id, db)).toBe(false);
    expect(await deleteSavedCustomization(owner.id, c.id, db)).toBe(true);
    expect(await getCustomizationRequest(c.id, db)).toBeNull();

    const ordered = await newCreation(owner.id);
    await createOrder(
      {
        customer: { email: "c2@test.dev", name: "O" }, country: "US", userId: owner.id,
        items: [{ kind: "customization", customizationId: ordered.id, quantity: 1 }],
        shippingAddress: { fullName: "O", line1: "1 Main St", city: "Boston", postalCode: "02110", country: "US" },
      },
      db,
    );
    expect(await deleteSavedCustomization(owner.id, ordered.id, db)).toBe(false);
  });
});
