import { afterEach, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { OrderCard } from "../../components/account/OrderCard";
afterEach(cleanup);
it("shows the custom bag preview and links to the creation / product", () => {
  const order = {
    id: "f0000000-0000-4000-8000-000000000009", email: "a@b.c", customerName: "A", country: "FR",
    items: [
      { id: "i1", kind: "customization" as const, productId: null, customizationId: "c1", name: "Custom bag – Lucky Hobo", unitPrice: 25000, quantity: 1 },
      { id: "i2", kind: "product" as const, productId: "p1", customizationId: null, name: "Camel Hobo", unitPrice: 28000, quantity: 1 },
    ],
    subtotal: 53000, shipping: 0, total: 53000, status: "paid" as const, stripeSessionId: null,
    shippingAddress: null, shippingMethod: "standard" as const, createdAt: new Date(),
  };
  const { container } = render(
    <OrderCard order={order} images={{ c1: "/api/images/x", p1: "/photos/p1.webp" }} links={{ c1: "/profil/creations/c1", p1: "/boutique/camel" }} />,
  );
  expect(container.querySelector('img[src="/api/images/x"]')).not.toBeNull();
  expect(screen.getByText("Custom bag – Lucky Hobo").closest("a")?.getAttribute("href")).toBe("/profil/creations/c1");
  expect(screen.getByText("Camel Hobo").closest("a")?.getAttribute("href")).toBe("/boutique/camel");
  expect(screen.getByText(/Your design/)).toBeTruthy();
});
