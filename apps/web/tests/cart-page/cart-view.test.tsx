import { describe, it, expect, vi, afterEach, beforeEach } from "vitest";
import { render, screen, cleanup, waitFor, fireEvent, act } from "@testing-library/react";
import { CART_STORAGE_KEY } from "@lf/ui/cart/use-cart";
import { serializeCart, emptyCart, type CartItem } from "@lf/core/cart";
import { formatPrice } from "@lf/ui/product/format";
import CartViewDefault, { CartView } from "../../components/cart/CartView";

const norm = (s: string | null | undefined): string => (s ?? "").replace(/[  ]/g, " ").replace(/\s+/g, " ");
const price = (c: number): string => norm(formatPrice(c));
const bodyText = (): string => norm(document.body.textContent);

const product = (over: Partial<CartItem> = {}): CartItem => ({
  key: "product:p1",
  kind: "product",
  productId: "p1",
  customizationId: null,
  name: "Veste en jean",
  unitPrice: 4000,
  quantity: 1,
  imageKey: "img/p1.jpg",
  isUnique: false,
  ...over,
});

const custom = (over: Partial<CartItem> = {}): CartItem => ({
  key: "customization:c1",
  kind: "customization",
  productId: null,
  customizationId: "c1",
  name: "Sac personnalisé",
  unitPrice: 3000,
  quantity: 1,
  imageKey: "custom:c1",
  isUnique: true,
  ...over,
});

const seed = (items: CartItem[]): void => {
  window.localStorage.setItem(CART_STORAGE_KEY, serializeCart({ items }));
};

async function mount(): Promise<void> {
  render(<CartView />);
  // Attend que le panier soit chargé (après montage)
  await waitFor(() => expect(screen.getByLabelText("Pays de livraison")).toBeTruthy());
}

const okResponse = (body: unknown, status = 200): Response =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

let fetchMock: ReturnType<typeof vi.fn>;
let assignSpy: ReturnType<typeof vi.fn>;
const originalLocation = window.location;

beforeEach(() => {
  window.matchMedia =
    window.matchMedia ||
    ((q: string) =>
      ({
        matches: false,
        media: q,
        onchange: null,
        addListener: () => {},
        removeListener: () => {},
        addEventListener: () => {},
        removeEventListener: () => {},
        dispatchEvent: () => false,
      }) as unknown as MediaQueryList);
  (globalThis as unknown as { IntersectionObserver: unknown }).IntersectionObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
    takeRecords() {
      return [];
    }
  };
  fetchMock = vi.fn();
  vi.stubGlobal("fetch", fetchMock);
  assignSpy = vi.fn();
  Object.defineProperty(window, "location", {
    configurable: true,
    value: {
      href: originalLocation.href,
      origin: originalLocation.origin,
      protocol: originalLocation.protocol,
      host: originalLocation.host,
      hostname: originalLocation.hostname,
      port: originalLocation.port,
      pathname: originalLocation.pathname,
      search: originalLocation.search,
      hash: originalLocation.hash,
      assign: assignSpy,
      replace: vi.fn(),
      reload: vi.fn(),
      toString: () => originalLocation.href,
    },
  });
});

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  Object.defineProperty(window, "location", { configurable: true, value: originalLocation });
});

async function fillAndSubmit(): Promise<void> {
  fireEvent.change(screen.getByLabelText("E-mail"), { target: { value: "client@example.com" } });
  fireEvent.change(screen.getByLabelText("Nom complet"), { target: { value: "Jeanne Martin" } });
  const btn = screen.getByRole("button", { name: "Payer" });
  await act(async () => {
    fireEvent.click(btn);
  });
}

describe("CartView", () => {
  it("is exported both as default and named", () => {
    expect(CartViewDefault).toBe(CartView);
  });

  it("shows the empty state with a link to /boutique", async () => {
    render(<CartView />);
    await waitFor(() => expect(screen.getByText(/Votre panier est vide/)).toBeTruthy());
    const links = screen.getAllByRole("link") as HTMLAnchorElement[];
    expect(links.some((a) => a.getAttribute("href") === "/boutique")).toBe(true);
  });

  it("renders each line with its name and formatted unit price", async () => {
    seed([product(), custom()]);
    await mount();
    expect(screen.getByText("Veste en jean")).toBeTruthy();
    expect(screen.getByText("Sac personnalisé")).toBeTruthy();
    expect(bodyText()).toContain(price(4000));
    expect(bodyText()).toContain(price(3000));
  });

  it("shows a stepper for non-unique lines and 'Pièce unique' for unique lines", async () => {
    seed([product(), custom()]);
    await mount();
    expect(screen.getAllByLabelText("Diminuer la quantité")).toHaveLength(1);
    expect(screen.getAllByLabelText("Augmenter la quantité")).toHaveLength(1);
    expect(screen.getAllByText(/Pièce unique/)).toHaveLength(1);
  });

  it("removes a line with the 'Retirer <name>' button", async () => {
    seed([product(), custom()]);
    await mount();
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Retirer Veste en jean" }));
    });
    await waitFor(() => expect(screen.queryByText("Veste en jean")).toBeNull());
    expect(screen.getByText("Sac personnalisé")).toBeTruthy();
    const stored = JSON.parse(window.localStorage.getItem(CART_STORAGE_KEY) ?? "{}");
    expect(stored.items).toHaveLength(1);
    expect(stored.items[0].key).toBe("customization:c1");
  });

  it("updates totals when the quantity changes", async () => {
    seed([product({ unitPrice: 2000 })]);
    await mount();
    expect(bodyText()).toContain(price(2690));
    await act(async () => {
      fireEvent.click(screen.getByLabelText("Augmenter la quantité"));
    });
    // 2 × 20 € = 40 € + 6,90 € = 46,90 €
    await waitFor(() => expect(bodyText()).toContain(price(4690)));
    expect(bodyText()).toContain(price(4000));
  });

  it("defaults to FR with 6,90 € shipping under the threshold and shows the missing amount", async () => {
    seed([product({ unitPrice: 4000 })]);
    await mount();
    const select = screen.getByLabelText("Pays de livraison") as HTMLSelectElement;
    expect(select.value).toBe("FR");
    const values = Array.from(select.options).map((o) => o.value);
    for (const c of ["FR", "BE", "DE", "IT", "ES", "NL", "LU"]) expect(values).toContain(c);
    const text = bodyText();
    expect(text).toContain("Sous-total");
    expect(text).toContain("Livraison");
    expect(text).toContain("Total");
    expect(text).toContain(price(690));
    expect(text).toContain(price(4690));
    expect(text).not.toContain("Offerte");
    expect(text).toContain("pour la livraison offerte");
    // 100 € - 40 € = 60 € manquants
    expect(text).toContain(price(6000));
  });

  it("shows 'Offerte' when the subtotal reaches the free-shipping threshold", async () => {
    seed([product({ unitPrice: 10000 })]);
    await mount();
    const text = bodyText();
    expect(text).toContain("Offerte");
    expect(text).not.toContain("pour la livraison offerte");
    expect(text).not.toContain(price(690));
  });

  it("uses the EU rate (11,90 €) when DE is selected", async () => {
    seed([product({ unitPrice: 4000 })]);
    await mount();
    await act(async () => {
      fireEvent.change(screen.getByLabelText("Pays de livraison"), { target: { value: "DE" } });
    });
    await waitFor(() => expect(bodyText()).toContain(price(1190)));
    expect(bodyText()).toContain(price(5190));
  });

  it("POSTs the checkout payload to /api/checkout", async () => {
    seed([product({ quantity: 2 }), custom()]);
    fetchMock.mockResolvedValue(okResponse({ orderId: "o1", url: "/commande/o1", simulated: true }));
    await mount();
    await act(async () => {
      fireEvent.change(screen.getByLabelText("Pays de livraison"), { target: { value: "BE" } });
    });
    await fillAndSubmit();
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(String(url)).toBe("/api/checkout");
    expect(init.method).toBe("POST");
    const body = JSON.parse(String(init.body));
    expect(body.country).toBe("BE");
    expect(body.customer).toEqual({ email: "client@example.com", name: "Jeanne Martin" });
    expect(body.items).toHaveLength(2);
    expect(body.items[0]).toMatchObject({ kind: "product", productId: "p1", quantity: 2 });
    expect(body.items[0].customizationId ?? undefined).toBeUndefined();
    expect(body.items[1]).toMatchObject({ kind: "customization", customizationId: "c1", quantity: 1 });
    expect(body.items[1].productId ?? undefined).toBeUndefined();
    // Les identifiants absents ne doivent pas être envoyés à null (schéma : string optionnelle)
    expect(body.items[0].customizationId).not.toBeNull();
    expect(body.items[1].productId).not.toBeNull();
  });

  it("on success clears the cart and redirects to the returned url", async () => {
    seed([product()]);
    fetchMock.mockResolvedValue(okResponse({ orderId: "o1", url: "/commande/o1", simulated: true }));
    await mount();
    await fillAndSubmit();
    await waitFor(() => expect(assignSpy).toHaveBeenCalledWith("/commande/o1"));
    expect(JSON.parse(window.localStorage.getItem(CART_STORAGE_KEY) ?? "null")).toEqual(emptyCart());
  });

  it("on error shows an alert with the error text and keeps the cart", async () => {
    seed([product()]);
    fetchMock.mockResolvedValue(okResponse({ error: "Article en rupture de stock." }, 409));
    await mount();
    await fillAndSubmit();
    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toContain("Article en rupture de stock.");
    expect(assignSpy).not.toHaveBeenCalled();
    const stored = JSON.parse(window.localStorage.getItem(CART_STORAGE_KEY) ?? "{}");
    expect(stored.items).toHaveLength(1);
    expect(screen.getByText("Veste en jean")).toBeTruthy();
  });

  it("disables the pay button while submitting", async () => {
    seed([product()]);
    fetchMock.mockReturnValue(new Promise<Response>(() => {}));
    await mount();
    await fillAndSubmit();
    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    const btn = screen.getByRole("button", { name: /Pay/ }) as HTMLButtonElement;
    expect(btn.disabled).toBe(true);
  });
});
