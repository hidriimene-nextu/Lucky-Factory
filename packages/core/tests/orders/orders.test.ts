import { describe, expect, it } from "vitest";
import { ORDER_STATUSES, type OrderStatus } from "@lf/core/schemas";
import { canTransition, isCustomFlow, nextStatuses } from "@lf/core/orders";

type Edge = `${OrderStatus}->${OrderStatus}`;

const CANCELLABLE: OrderStatus[] = [
  "pending_payment",
  "paid",
  "awaiting_garment",
  "garment_received",
  "in_production",
];

const COMMON: Edge[] = [
  "pending_payment->paid",
  "awaiting_garment->garment_received",
  "garment_received->in_production",
  "in_production->shipped",
  "shipped->delivered",
  ...CANCELLABLE.map((s) => `${s}->cancelled` as Edge),
];

const ALLOWED_CUSTOM = new Set<Edge>([...COMMON, "paid->awaiting_garment"]);
const ALLOWED_STANDARD = new Set<Edge>([...COMMON, "paid->in_production"]);

const pairs: [OrderStatus, OrderStatus][] = ORDER_STATUSES.flatMap((from) =>
  ORDER_STATUSES.map((to) => [from, to] as [OrderStatus, OrderStatus]),
);

describe("canTransition — exhaustive matrix", () => {
  it("covers all 64 pairs", () => {
    expect(ORDER_STATUSES).toHaveLength(8);
    expect(pairs).toHaveLength(64);
  });

  it.each(pairs)("custom=true: %s -> %s", (from, to) => {
    expect(canTransition(from, to, { custom: true })).toBe(
      ALLOWED_CUSTOM.has(`${from}->${to}`),
    );
  });

  it.each(pairs)("custom=false: %s -> %s", (from, to) => {
    expect(canTransition(from, to, { custom: false })).toBe(
      ALLOWED_STANDARD.has(`${from}->${to}`),
    );
  });

  it.each(pairs)("custom absent behaves like custom=false: %s -> %s", (from, to) => {
    expect(canTransition(from, to)).toBe(ALLOWED_STANDARD.has(`${from}->${to}`));
  });
});

describe("canTransition — named rules", () => {
  it("allows pending_payment -> paid", () => {
    expect(canTransition("pending_payment", "paid")).toBe(true);
  });

  it("allows paid -> awaiting_garment for custom orders", () => {
    expect(canTransition("paid", "awaiting_garment", { custom: true })).toBe(true);
  });

  it("rejects paid -> awaiting_garment for standard orders", () => {
    expect(canTransition("paid", "awaiting_garment", { custom: false })).toBe(false);
    expect(canTransition("paid", "awaiting_garment")).toBe(false);
  });

  it("allows paid -> in_production for standard orders", () => {
    expect(canTransition("paid", "in_production")).toBe(true);
    expect(canTransition("paid", "in_production", { custom: false })).toBe(true);
  });

  it("rejects paid -> in_production for custom orders (must wait for garment)", () => {
    expect(canTransition("paid", "in_production", { custom: true })).toBe(false);
  });

  it("rejects skipping payment (pending_payment -> in_production)", () => {
    expect(canTransition("pending_payment", "in_production")).toBe(false);
  });

  it("rejects backwards transitions (shipped -> in_production)", () => {
    expect(canTransition("shipped", "in_production")).toBe(false);
  });

  it("rejects same-status transitions", () => {
    for (const s of ORDER_STATUSES) {
      expect(canTransition(s, s)).toBe(false);
      expect(canTransition(s, s, { custom: true })).toBe(false);
    }
  });

  it("allows cancelling from every pre-shipping status", () => {
    for (const s of CANCELLABLE) {
      expect(canTransition(s, "cancelled")).toBe(true);
      expect(canTransition(s, "cancelled", { custom: true })).toBe(true);
    }
  });

  it("rejects cancelling once shipped", () => {
    expect(canTransition("shipped", "cancelled")).toBe(false);
  });

  it("rejects cancelling a delivered order", () => {
    expect(canTransition("delivered", "cancelled")).toBe(false);
  });
});

describe("nextStatuses", () => {
  it("contract: handles every status in ORDER_STATUSES without throwing", () => {
    for (const s of ORDER_STATUSES) {
      expect(() => nextStatuses(s)).not.toThrow();
      expect(() => nextStatuses(s, { custom: true })).not.toThrow();
      expect(Array.isArray(nextStatuses(s))).toBe(true);
    }
  });

  it("returns paid and cancelled from pending_payment", () => {
    expect(nextStatuses("pending_payment")).toEqual(["paid", "cancelled"]);
  });

  it("returns in_production + cancelled from paid (standard)", () => {
    expect(nextStatuses("paid")).toEqual(["in_production", "cancelled"]);
  });

  it("returns awaiting_garment + cancelled from paid (custom)", () => {
    expect(nextStatuses("paid", { custom: true })).toEqual(["awaiting_garment", "cancelled"]);
  });

  it("returns only delivered from shipped", () => {
    expect(nextStatuses("shipped")).toEqual(["delivered"]);
  });

  it("returns [] for terminal delivered", () => {
    expect(nextStatuses("delivered")).toEqual([]);
    expect(nextStatuses("delivered", { custom: true })).toEqual([]);
  });

  it("returns [] for terminal cancelled", () => {
    expect(nextStatuses("cancelled")).toEqual([]);
    expect(nextStatuses("cancelled", { custom: true })).toEqual([]);
  });

  it.each(
    ORDER_STATUSES.flatMap((s) => [
      [s, true],
      [s, false],
    ]) as [OrderStatus, boolean][],
  )("agrees with canTransition in ORDER_STATUSES order: %s custom=%s", (s, custom) => {
    const expected = ORDER_STATUSES.filter((to) => canTransition(s, to, { custom }));
    const table = custom ? ALLOWED_CUSTOM : ALLOWED_STANDARD;
    const fromSpec = ORDER_STATUSES.filter((to) => table.has(`${s}->${to}`));
    expect(nextStatuses(s, { custom })).toEqual(expected);
    expect(nextStatuses(s, { custom })).toEqual(fromSpec);
  });
});

describe("isCustomFlow", () => {
  it("is false for an order with no items", () => {
    expect(isCustomFlow({ items: [] } as any)).toBe(false);
  });

  it("is false when all items are products", () => {
    expect(isCustomFlow({ items: [{ kind: "product" }, { kind: "product" }] } as any)).toBe(false);
  });

  it("is true when the only item is a customization", () => {
    expect(isCustomFlow({ items: [{ kind: "customization" }] } as any)).toBe(true);
  });

  it("is true when at least one item among products is a customization", () => {
    expect(
      isCustomFlow({
        items: [{ kind: "product" }, { kind: "customization" }, { kind: "product" }],
      } as any),
    ).toBe(true);
  });
});
