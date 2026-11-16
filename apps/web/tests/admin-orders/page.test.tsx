import { describe, it, expect, beforeAll, afterAll, afterEach, vi } from "vitest";
import { render, screen, cleanup, fireEvent, waitFor, within } from "@testing-library/react";
import { closeDb } from "@lf/db/connection";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh, push: vi.fn(), replace: vi.fn(), back: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => "/admin/commandes",
  useSearchParams: () => new URLSearchParams(),
  redirect: vi.fn(),
  notFound: vi.fn(),
}));

const DELIVERED = "f0000000-0000-4000-8000-000000000001";
const PAID = "f0000000-0000-4000-8000-000000000002";
const CUSTOM = "f0000000-0000-4000-8000-000000000003";
const ref = (id: string) => id.slice(0, 8).toUpperCase();

beforeAll(() => {
  process.env.LF_PGLITE_DIR = "memory://";
  delete process.env.DATABASE_URL;
  process.env.ADMIN_PASSWORD = "test-admin-secret";
  if (!window.matchMedia) {
    Object.defineProperty(window, "matchMedia", {
      writable: true,
      value: (q: string) => ({
        matches: false, media: q, onchange: null,
        addListener: () => {}, removeListener: () => {},
        addEventListener: () => {}, removeEventListener: () => {}, dispatchEvent: () => false,
      }),
    });
  }
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  refresh.mockClear();
});
afterAll(async () => {
  await closeDb();
});

async function renderPage() {
  const mod = await import("../../app/admin/commandes/page");
  render(await mod.default());
  return mod;
}

// Rows of the table body (excluding header rows).
const bodyRows = () =>
  Array.from(document.querySelectorAll("table tr")).filter(
    (tr) => tr.querySelector("td") !== null,
  ) as HTMLElement[];

const rowFor = (id: string) => {
  const row = document.querySelector(`tr[data-order-id="${id}"]`) as HTMLElement | null;
  if (!row) throw new Error(`row for ${id} not found`);
  return row;
};

describe("admin orders page", () => {
  it("is force-dynamic and renders the heading", async () => {
    const mod = await renderPage();
    expect((mod as { dynamic?: string }).dynamic).toBe("force-dynamic");
    expect(screen.getByRole("heading", { level: 1, name: /Commandes/ })).toBeTruthy();
  }, 30000);

  it("renders one row per order with reference, customer, email and status label", async () => {
    await renderPage();
    expect(bodyRows()).toHaveLength(3);

    const delivered = rowFor(DELIVERED);
    expect(delivered.textContent).toContain("F0000000");
    expect(delivered.textContent).toContain("Camille Dubois");
    expect(delivered.textContent).toContain("camille.dubois@example.fr");
    expect(delivered.textContent).toContain("Livrée");
    expect(delivered.textContent).toMatch(/348/);

    const paid = rowFor(PAID);
    expect(paid.textContent).toContain("Jules Moreau");
    expect(paid.textContent).toContain("jules.moreau@example.fr");
    expect(paid.textContent).toContain("Payée");
    expect(paid.textContent).toMatch(/129/);

    const custom = rowFor(CUSTOM);
    expect(custom.textContent).toContain("Vêtement attendu");
    expect(custom.textContent).toMatch(/210/);
  });

  it("paid standard row offers En confection and Annulée, not Vêtement attendu", async () => {
    await renderPage();
    const row = within(rowFor(PAID));
    const buttons = row.getAllByRole("button");
    const names = buttons.map((b) => b.textContent?.trim());
    expect(names).toEqual(
      expect.arrayContaining(["Passer à « En confection »", "Passer à « Annulée »"]),
    );
    expect(buttons).toHaveLength(2);
  });

  it("custom awaiting_garment row offers Vêtement reçu and Annulée", async () => {
    await renderPage();
    const row = within(rowFor(CUSTOM));
    expect(row.getByRole("button", { name: "Passer à « Vêtement reçu »" })).toBeTruthy();
    expect(row.getByRole("button", { name: "Passer à « Annulée »" })).toBeTruthy();
    expect(row.getAllByRole("button")).toHaveLength(2);
  });

  it("delivered row has no action buttons", async () => {
    await renderPage();
    expect(within(rowFor(DELIVERED)).queryAllByRole("button")).toHaveLength(0);
  });

  it("clicking a button POSTs the new status then refreshes", async () => {
    const fetchMock = vi.fn(async () =>
      new Response(JSON.stringify({ order: { id: PAID, status: "in_production" } }), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);
    await renderPage();
    fireEvent.click(within(rowFor(PAID)).getByRole("button", { name: "Passer à « En confection »" }));
    await waitFor(() => expect(refresh).toHaveBeenCalled());
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(String(url)).toBe(`/api/admin/orders/${PAID}`);
    expect((init.method ?? "").toUpperCase()).toBe("POST");
    expect(JSON.parse(String(init.body))).toEqual({ status: "in_production" });
  });
});
