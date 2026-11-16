import { describe, it, expect, beforeAll, afterAll, afterEach, vi } from "vitest";
import { render, screen, cleanup, fireEvent, waitFor, within } from "@testing-library/react";
import { closeDb } from "@lf/db/connection";

const refresh = vi.fn();
const push = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh, push, replace: vi.fn(), back: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => "/admin/personnalisations",
  useSearchParams: () => new URLSearchParams(),
}));

const PENDING_1 = "e0000000-0000-4000-8000-000000000004";
const PENDING_2 = "e0000000-0000-4000-8000-000000000005";

beforeAll(() => {
  process.env.LF_PGLITE_DIR = "memory://";
  delete process.env.DATABASE_URL;
  process.env.ADMIN_PASSWORD = "test-admin-secret";
  if (!window.matchMedia) {
    Object.defineProperty(window, "matchMedia", {
      writable: true,
      value: (q: string) => ({
        matches: false,
        media: q,
        onchange: null,
        addListener: () => {},
        removeListener: () => {},
        addEventListener: () => {},
        removeEventListener: () => {},
        dispatchEvent: () => false,
      }),
    });
  }
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  refresh.mockReset();
});
afterAll(async () => {
  await closeDb();
});

async function renderPage(params: { statut?: string } = {}) {
  const { default: Page } = await import("../../app/admin/personnalisations/page");
  render(await Page({ searchParams: Promise.resolve(params) }));
}

const norm = (s: string | null | undefined) => (s ?? "").replace(/[  ]/g, " ");

describe("admin personnalisations page", () => {
  it("exports force-dynamic", async () => {
    const mod = await import("../../app/admin/personnalisations/page");
    expect((mod as { dynamic?: string }).dynamic).toBe("force-dynamic");
  }, 30000);

  it("renders heading and one article per request", async () => {
    await renderPage();
    expect(screen.getByRole("heading", { level: 1, name: /Personnalisations/ })).toBeTruthy();
    expect(document.querySelectorAll("article").length).toBe(5);
  }, 30000);

  it("renders status filter links with aria-current on the active one", async () => {
    await renderPage();
    const expected: Array<[RegExp, string]> = [
      [/^\s*À valider\s*$/, "pending_review"],
      [/^\s*Validées\s*$/, "approved"],
      [/^\s*Refusées\s*$/, "rejected"],
      [/^\s*Commandées\s*$/, "ordered"],
    ];
    for (const [name, status] of expected) {
      const link = screen.getByRole("link", { name });
      expect(link.getAttribute("href")).toBe(`/admin/personnalisations?statut=${status}`);
      expect(link.getAttribute("aria-current")).not.toBe("page");
    }
    const all = screen.getByRole("link", { name: /^\s*Toutes\s*$/ });
    expect(all.getAttribute("aria-current")).toBe("page");
  }, 30000);

  it("filters by statut=pending_review", async () => {
    await renderPage({ statut: "pending_review" });
    expect(document.querySelectorAll("article").length).toBe(2);
    const active = screen.getByRole("link", { name: /^\s*À valider\s*$/ });
    expect(active.getAttribute("aria-current")).toBe("page");
    expect(screen.getByRole("link", { name: /^\s*Toutes\s*$/ }).getAttribute("aria-current")).not.toBe("page");
  }, 30000);

  it("filters by statut=approved", async () => {
    await renderPage({ statut: "approved" });
    expect(document.querySelectorAll("article").length).toBe(1);
    expect(screen.queryAllByRole("button", { name: /^\s*Valider\s*$/ }).length).toBe(0);
  }, 30000);

  it("shows garment image, preview, material, state, reason, price and French status", async () => {
    await renderPage();
    const articles = Array.from(document.querySelectorAll("article"));
    const denim = articles.find((a) =>
      Array.from(a.querySelectorAll("img")).some((i) => i.getAttribute("src") === "/demo/garments/veste-jean-papa.jpg"),
    )!;
    expect(denim).toBeTruthy();
    const garmentImg = Array.from(denim.querySelectorAll("img")).find(
      (i) => i.getAttribute("src") === "/demo/garments/veste-jean-papa.jpg",
    )!;
    expect(garmentImg.getAttribute("alt") ?? "").toMatch(/Vêtement/);
    const text = norm(denim.textContent);
    expect(text).toMatch(/jean/);
    expect(text).toMatch(/bon/);
    expect(text).toMatch(/Jean épais en bon état/);
    expect(text).toMatch(/210,00 €/);
    expect(text).toMatch(/Command/);
    expect(text).not.toMatch(/pending_review|ordered/);

    const velours = articles.find((a) => /Velours souple/.test(a.textContent ?? ""))!;
    expect(velours).toBeTruthy();
    const srcs = Array.from(velours.querySelectorAll("img")).map((i) => i.getAttribute("src"));
    expect(srcs).toContain("/demo/garments/robe-velours-lilas.jpg");
    expect(srcs).toContain("/demo/previews/robe-velours-lilas-hobo.jpg");
    expect(norm(velours.textContent)).toMatch(/179,00 €/);
    expect(norm(velours.textContent)).toMatch(/Valid/);

    const rejected = articles.find((a) => /Jersey trop fin/.test(a.textContent ?? ""))!;
    expect(norm(rejected.textContent)).toMatch(/Refus/);
  }, 30000);

  it("shows ReviewActions only on pending cards", async () => {
    await renderPage();
    expect(screen.getAllByRole("button", { name: /^\s*Valider\s*$/ }).length).toBe(2);
    expect(screen.getAllByRole("button", { name: /^\s*Refuser\s*$/ }).length).toBe(2);
    expect(screen.getAllByLabelText(/Note/).length).toBe(2);
    for (const article of Array.from(document.querySelectorAll("article"))) {
      const isPending = /Tweed de belle qualité|Imprimé fort/.test(article.textContent ?? "");
      const btns = within(article as HTMLElement).queryAllByRole("button", { name: /^\s*Valider\s*$/ });
      expect(btns.length).toBe(isPending ? 1 : 0);
    }
  }, 30000);

  it("clicking Valider POSTs the decision and note to the right URL, then refreshes", async () => {
    const fetchMock = vi.fn(async () =>
      new Response(JSON.stringify({ customization: { id: PENDING_1, status: "approved" } }), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);
    await renderPage({ statut: "pending_review" });
    const article = Array.from(document.querySelectorAll("article")).find((a) =>
      /Tweed de belle qualité/.test(a.textContent ?? ""),
    ) as HTMLElement;
    expect(article).toBeTruthy();
    const note = within(article).getByLabelText(/Note/) as HTMLTextAreaElement;
    expect(note.tagName).toBe("TEXTAREA");
    fireEvent.change(note, { target: { value: "Très belle pièce" } });
    fireEvent.click(within(article).getByRole("button", { name: /^\s*Valider\s*$/ }));
    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(String(url)).toMatch(new RegExp(`/api/admin/customizations/${PENDING_1}$`));
    expect((init.method ?? "").toUpperCase()).toBe("POST");
    const body = JSON.parse(String(init.body));
    expect(body.decision).toBe("approve");
    expect(body.note).toBe("Très belle pièce");
    await waitFor(() => expect(refresh).toHaveBeenCalled());
  }, 30000);

  it("clicking Refuser POSTs a reject decision", async () => {
    const fetchMock = vi.fn(async () =>
      new Response(JSON.stringify({ customization: { id: PENDING_2, status: "rejected" } }), { status: 200 }),
    );
    vi.stubGlobal("fetch", fetchMock);
    await renderPage({ statut: "pending_review" });
    const article = Array.from(document.querySelectorAll("article")).find((a) =>
      /Imprimé fort/.test(a.textContent ?? ""),
    ) as HTMLElement;
    fireEvent.click(within(article).getByRole("button", { name: /^\s*Refuser\s*$/ }));
    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(String(url)).toMatch(new RegExp(`/api/admin/customizations/${PENDING_2}$`));
    expect(JSON.parse(String(init.body)).decision).toBe("reject");
  }, 30000);
});
