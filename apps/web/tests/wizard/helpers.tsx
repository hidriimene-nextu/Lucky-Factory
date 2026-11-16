import { vi } from "vitest";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import type { BagModel, FabricAnalysis } from "@lf/core/schemas";

export const MODEL_A: BagModel = {
  id: "b0000000-0000-4000-8000-0000000000a1",
  slug: "alpha-tote",
  name: "Alpha Tote",
  description: "Un cabas spacieux.",
  basePrice: 15000,
  sizeCm: { w: 40, h: 35, d: 12 },
  minFabricCm2: 3000,
  handleOptions: ["courte", "longue"],
  imageKey: "model-alpha-tote",
};

export const MODEL_B: BagModel = {
  id: "b0000000-0000-4000-8000-0000000000b2",
  slug: "beta-pochette",
  name: "Beta Pochette",
  description: "Une petite pochette.",
  basePrice: 9000,
  sizeCm: { w: 22, h: 14, d: 4 },
  minFabricCm2: 1200,
  handleOptions: ["bandouliere", "chainette"],
  imageKey: "model-beta-pochette",
};

export const MODELS: BagModel[] = [MODEL_A, MODEL_B];

export const ANALYSIS: FabricAnalysis = {
  adapte: true,
  matiere: "jean",
  couleurs: ["indigo"],
  etat: "bon",
  defauts: [],
  surface_cm2: 5000,
  modeles_compatibles: ["alpha-tote"],
  raison: "Toile de jean épaisse et en bon état.",
  confiance: 0.9,
};

export const IMAGE_URL = "data:image/webp;base64,AAAA";
export const PREVIEW_URL = "https://cdn.test/preview-123.png";
export const PREVIEW_PRICE = 19000;
export const CUSTOM_ID = "c0000000-0000-4000-8000-000000000123";
export const CUSTOM_NAME = "Sac personnalisé – Alpha Tote";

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
  return screen.getByLabelText(/Photo de votre vêtement/i) as HTMLInputElement;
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

/** Étape 1 -> 2 : photo + analyse. */
export async function goToAnalysis(): Promise<void> {
  choosePhoto();
  fireEvent.click(screen.getByRole("button", { name: /Analyser mon vêtement/i }));
  await screen.findByRole("button", { name: /Continuer/i });
}

/** Étape 1 -> 3. */
export async function goToModel(): Promise<void> {
  await goToAnalysis();
  fireEvent.click(screen.getByRole("button", { name: /Continuer/i }));
  await screen.findByRole("button", { name: /Voir l'aperçu/i });
}

function handleGroup(): HTMLElement {
  const g =
    screen.queryByRole("radiogroup", { name: /Anses/i }) ?? screen.queryByRole("group", { name: /Anses/i });
  if (!g) throw new Error("groupe « Anses » introuvable (select ou radios)");
  return g;
}

/** Valeurs d'anses proposées (select ou radios), sous le libellé « Anses ». */
export function handleValues(): string[] {
  const select = screen.queryByRole("combobox", { name: /Anses/i }) as HTMLSelectElement | null;
  if (select) return Array.from(select.options).map((o) => o.value).filter(Boolean);
  const group = handleGroup();
  return within(group)
    .getAllByRole("radio")
    .map((r) => (r as HTMLInputElement).value);
}

export function chooseHandle(value: string): void {
  const select = screen.queryByRole("combobox", { name: /Anses/i }) as HTMLSelectElement | null;
  if (select) {
    fireEvent.change(select, { target: { value } });
    return;
  }
  const group = handleGroup();
  const radio = within(group)
    .getAllByRole("radio")
    .find((r) => (r as HTMLInputElement).value === value);
  if (!radio) throw new Error(`anse ${value} introuvable`);
  fireEvent.click(radio);
}

export function detailCheckbox(key: string): HTMLInputElement {
  const boxes = screen.getAllByRole("checkbox") as HTMLInputElement[];
  const box = boxes.find((b) => b.value === key) ?? boxes.find((b) => (b.name ?? "").includes(key));
  if (!box) throw new Error(`détail ${key} introuvable`);
  return box;
}

/** Étape 1 -> 4 avec Alpha Tote, anses « longue », détail « clous ». */
export async function goToPreview(): Promise<void> {
  await goToModel();
  fireEvent.click(screen.getByRole("radio", { name: new RegExp(MODEL_A.name) }));
  chooseHandle("longue");
  fireEvent.click(detailCheckbox("clous"));
  fireEvent.click(screen.getByRole("button", { name: /Voir l'aperçu/i }));
  await screen.findByRole("button", { name: /Valider/i });
}

/** Étape 1 -> 5. */
export async function goToSummary(): Promise<void> {
  await goToPreview();
  fireEvent.click(screen.getByRole("button", { name: /Valider/i }));
  await screen.findByRole("button", { name: /Ajouter au panier/i });
}

export async function jsonBody(call: unknown[]): Promise<Record<string, unknown>> {
  const init = call[1] as RequestInit | undefined;
  const body = init?.body;
  return JSON.parse(typeof body === "string" ? body : String(body));
}

export { waitFor };
