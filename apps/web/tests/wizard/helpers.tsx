import { vi } from "vitest";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import type { BagModel, FabricAnalysis } from "@lf/core/schemas";

// Every bag Lucky Factory makes now shares this one signature shape — the
// wizard no longer lets the customer pick between several models.
export const MODEL: BagModel = {
  id: "b0000000-0000-4000-8000-0000000000a1",
  slug: "lucky-hobo",
  name: "Lucky Hobo",
  description: "Une silhouette demi-lune, froncée, à glisser sous le bras.",
  basePrice: 25000,
  sizeCm: { w: 34, h: 24, d: 8 },
  minFabricCm2: 2600,
  handleOptions: ["courte", "longue", "bandouliere", "chaine", "chainette"],
  imageKey: "model-lucky-hobo",
};

export const ANALYSIS: FabricAnalysis = {
  adapte: true,
  matiere: "jean",
  couleurs: ["indigo"],
  etat: "bon",
  defauts: [],
  surface_cm2: 5000,
  modeles_compatibles: ["lucky-hobo"],
  raison: "Toile de jean épaisse et en bon état.",
  confiance: 0.9,
};

export const IMAGE_URL = "data:image/webp;base64,AAAA";
export const PREVIEW_URL = "https://cdn.test/preview-123.png";
export const PREVIEW_PRICE = 19000;
export const CUSTOM_ID = "c0000000-0000-4000-8000-000000000123";
export const CUSTOM_NAME = "Custom bag – Lucky Hobo";

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

export type Route = () => Promise<Response> | Response;

/** Installe un fetch mocké routé par URL. */
export function mockFetch(overrides: Partial<Record<"analyze" | "preview" | "customizations", Route>> = {}) {
  const routes: Record<string, Route> = {
    analyze: () => json({ analysis: ANALYSIS, imageUrl: IMAGE_URL }),
    preview: () => json({ url: PREVIEW_URL, price: PREVIEW_PRICE, mock: false, prompt: "p" }),
    customizations: () =>
      json({ id: CUSTOM_ID, price: PREVIEW_PRICE, name: CUSTOM_NAME, status: "pending" }, 201),
    ...overrides,
  };
  const fn = vi.fn(async (input: RequestInfo | URL, _init?: RequestInit) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    if (url.includes("/api/analyze")) return routes.analyze!();
    if (url.includes("/api/preview")) return routes.preview!();
    if (url.includes("/api/customizations")) return routes.customizations!();
    return json({ error: "not found" }, 404);
  });
  vi.stubGlobal("fetch", fn);
  return fn;
}

export function stubBrowser(): void {
  vi.stubGlobal(
    "matchMedia",
    vi.fn((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  );
  class IO {
    observe = vi.fn();
    unobserve = vi.fn();
    disconnect = vi.fn();
    takeRecords = vi.fn(() => []);
  }
  vi.stubGlobal("IntersectionObserver", IO);
}

/** Appels fetch vers une URL donnée. */
export function callsTo(fn: ReturnType<typeof mockFetch>, part: string) {
  return fn.mock.calls.filter(([input]) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : (input as Request).url;
    return url.includes(part);
  });
}

export function photoInput(): HTMLInputElement {
  return screen.getByLabelText(/Photo of your garment/i) as HTMLInputElement;
}

export const PHOTO = () => new File([new Uint8Array([1, 2, 3])], "jean.jpg", { type: "image/jpeg" });

export function choosePhoto(file: File = PHOTO()): File {
  fireEvent.change(photoInput(), { target: { files: [file] } });
  return file;
}

export function norm(s: string | null | undefined): string {
  return (s ?? "").replace(/\s+/g, " ").trim();
}

export function bodyText(): string {
  return norm(document.body.textContent);
}

/** Step 1 -> 2: photo + analysis. */
export async function goToAnalysis(): Promise<void> {
  choosePhoto();
  fireEvent.click(screen.getByRole("button", { name: /Analyze my garment/i }));
  await screen.findByRole("button", { name: /Continue/i });
}

/** Step 1 -> 3 (Options: handles + details, no model to pick anymore). */
export async function goToOptions(): Promise<void> {
  await goToAnalysis();
  fireEvent.click(screen.getByRole("button", { name: /Continue/i }));
  await screen.findByRole("button", { name: /See preview/i });
}

function handleGroup(): HTMLElement {
  const g =
    screen.queryByRole("radiogroup", { name: /Handles/i }) ?? screen.queryByRole("group", { name: /Handles/i });
  if (!g) throw new Error("'Handles' group not found (select or radios)");
  return g;
}

/** Handle values offered (select or radios), under the "Handles" label. */
export function handleValues(): string[] {
  const select = screen.queryByRole("combobox", { name: /Handles/i }) as HTMLSelectElement | null;
  if (select) return Array.from(select.options).map((o) => o.value).filter(Boolean);
  const group = handleGroup();
  return within(group)
    .getAllByRole("radio")
    .map((r) => (r as HTMLInputElement).value);
}

export function chooseHandle(value: string): void {
  const select = screen.queryByRole("combobox", { name: /Handles/i }) as HTMLSelectElement | null;
  if (select) {
    fireEvent.change(select, { target: { value } });
    return;
  }
  const group = handleGroup();
  const radio = within(group)
    .getAllByRole("radio")
    .find((r) => (r as HTMLInputElement).value === value);
  if (!radio) throw new Error(`handle ${value} not found`);
  fireEvent.click(radio);
}

export function detailCheckbox(key: string): HTMLInputElement {
  const boxes = screen.getAllByRole("checkbox") as HTMLInputElement[];
  const box = boxes.find((b) => b.value === key) ?? boxes.find((b) => (b.name ?? "").includes(key));
  if (!box) throw new Error(`detail ${key} not found`);
  return box;
}

/** Step 1 -> 4 with "longue" handles and the "clous" detail. */
export async function goToPreview(): Promise<void> {
  await goToOptions();
  chooseHandle("longue");
  fireEvent.click(detailCheckbox("clous"));
  fireEvent.click(screen.getByRole("button", { name: /See preview/i }));
  await screen.findByRole("button", { name: /Confirm/i });
}

/** Step 1 -> 5. */
export async function goToSummary(): Promise<void> {
  await goToPreview();
  fireEvent.click(screen.getByRole("button", { name: /Confirm/i }));
  await screen.findByRole("button", { name: /Add to cart/i });
}

export async function jsonBody(call: unknown[]): Promise<Record<string, unknown>> {
  const init = call[1] as RequestInit | undefined;
  const body = init?.body;
  return JSON.parse(typeof body === "string" ? body : String(body));
}

export { waitFor };
