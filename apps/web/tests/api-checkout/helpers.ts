export const TOTE_LIN = "d0000000-0000-4000-8000-000000000006"; // 18000, stock 2
export const PAPILLONS = "d0000000-0000-4000-8000-000000000009"; // 13900, stock 1
export const SOLD_OUT = "d0000000-0000-4000-8000-000000000001"; // stock 0
export const UNKNOWN = "d0000000-0000-4000-8000-000000000099";

export function checkoutRequest(body: unknown, url = "http://localhost:3000/api/checkout"): Request {
  return new Request(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

export function body(items: unknown[], extra: Record<string, unknown> = {}) {
  return {
    items,
    customer: { email: "client@example.fr", name: "Client Test" },
    country: "FR",
    shippingAddress: {
      fullName: "Client Test",
      line1: "12 rue des Capucins",
      city: "Bordeaux",
      postalCode: "33000",
      country: "FR",
    },
    ...extra,
  };
}
