import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { DETAIL_PRICES } from "@lf/core/pricing";
import { CART_STORAGE_KEY } from "@lf/ui/cart/use-cart";
import * as WizardModule from "../../components/customize/CustomizeWizard";

const mod = WizardModule as unknown as Record<string, unknown>;
const CustomizeWizard = (mod.CustomizeWizard ?? mod.default) as (p: { models: typeof MODELS }) => React.JSX.Element;
import {
  ANALYSIS,
  CUSTOM_ID,
  CUSTOM_NAME,
  IMAGE_URL,
  MODEL_A,
  MODEL_B,
  MODELS,
  PREVIEW_PRICE,
  PREVIEW_URL,
  bodyText,
  callsTo,
  chooseHandle,
  choosePhoto,
  detailCheckbox,
  goToAnalysis,
  goToModel,
  goToPreview,
  goToSummary,
  handleValues,
  jsonBody,
  mockFetch,
  norm,
  photoInput,
  stubBrowser,
} from "./helpers";

beforeEach(() => {
  stubBrowser();
});

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function setup(overrides?: Parameters<typeof mockFetch>[0]) {
  const fetchMock = mockFetch(overrides);
  render(<CustomizeWizard models={MODELS} />);
  return fetchMock;
}

function currentStep(): string {
  const el = document.querySelector('[aria-current="step"]');
  return norm(el?.textContent);
}

describe("CustomizeWizard — étape Photo", () => {
  it("affiche les 5 étapes et marque « Photo » comme étape courante", () => {
    setup();
    for (const label of ["Photo", "Analyse", "Modèle", "Aperçu", "Récapitulatif"]) {
      expect(bodyText()).toContain(label);
    }
    expect(document.querySelectorAll('[aria-current="step"]').length).toBe(1);
    expect(currentStep()).toContain("Photo");
    const input = photoInput();
    expect(input.type).toBe("file");
    const accept = input.getAttribute("accept") ?? "";
    for (const t of ["image/jpeg", "image/png", "image/webp"]) expect(accept).toContain(t);
  });

  it("désactive « Analyser mon vêtement » tant qu'aucun fichier n'est choisi", () => {
    setup();
    const btn = screen.getByRole("button", { name: /Analyser mon vêtement/i }) as HTMLButtonElement;
    expect(btn.disabled).toBe(true);
    choosePhoto();
    expect(btn.disabled).toBe(false);
  });
});

describe("CustomizeWizard — étape Analyse", () => {
  it("envoie la photo en FormData (champ « image ») à POST /api/analyze", async () => {
    const fetchMock = setup();
    const file = choosePhoto();
    fireEvent.click(screen.getByRole("button", { name: /Analyser mon vêtement/i }));
    await waitFor(() => expect(callsTo(fetchMock, "/api/analyze").length).toBe(1));
    const [, init] = callsTo(fetchMock, "/api/analyze")[0]!;
    expect((init as RequestInit).method?.toUpperCase()).toBe("POST");
    const body = (init as RequestInit).body;
    expect(body instanceof FormData).toBe(true);
    const sent = (body as FormData).get("image") as File;
    expect(sent).toBeTruthy();
    expect(sent.name).toBe(file.name);
  });

  it("affiche un statut « Analyse… » pendant la requête", async () => {
    setup({ analyze: () => new Promise<Response>(() => {}) });
    choosePhoto();
    fireEvent.click(screen.getByRole("button", { name: /Analyser mon vêtement/i }));
    const status = await screen.findByRole("status");
    expect(norm(status.textContent)).toMatch(/Analyse/i);
  });

  it("affiche matière, état et raison puis propose « Continuer »", async () => {
    setup();
    await goToAnalysis();
    const text = bodyText();
    expect(text).toMatch(/jean/i);
    expect(text).toMatch(/bon/i);
    expect(text).toContain(ANALYSIS.raison);
    expect(currentStep()).toContain("Analyse");
  });

  it("tissu inadapté : alerte et pas de bouton « Continuer »", async () => {
    const raison = "Tissu trop fin et abîmé pour un sac.";
    setup({
      analyze: () =>
        new Response(
          JSON.stringify({ analysis: { ...ANALYSIS, adapte: false, etat: "abime", raison }, imageUrl: IMAGE_URL }),
          { status: 200, headers: { "content-type": "application/json" } },
        ),
    });
    choosePhoto();
    fireEvent.click(screen.getByRole("button", { name: /Analyser mon vêtement/i }));
    await screen.findByRole("alert");
    expect(bodyText()).toContain(raison);
    expect(screen.queryByRole("button", { name: /Continuer/i })).toBeNull();
  });

  it("erreur 422 : affiche le message dans une alerte", async () => {
    const error = "L'analyse de l'image a échoué : réponse illisible";
    setup({
      analyze: () =>
        new Response(JSON.stringify({ error }), {
          status: 422,
          headers: { "content-type": "application/json" },
        }),
    });
    choosePhoto();
    fireEvent.click(screen.getByRole("button", { name: /Analyser mon vêtement/i }));
    const alert = await screen.findByRole("alert");
    expect(norm(alert.textContent)).toContain(error);
    expect(screen.queryByRole("button", { name: /Continuer/i })).toBeNull();
  });
});

describe("CustomizeWizard — étape Modèle", () => {
  it("propose les modèles, les détails, et des anses qui suivent le modèle choisi", async () => {
    setup();
    await goToModel();
    expect(currentStep()).toContain("Modèle");
    const radioA = screen.getByRole("radio", { name: new RegExp(MODEL_A.name) });
    const radioB = screen.getByRole("radio", { name: new RegExp(MODEL_B.name) });
    expect(radioA).toBeTruthy();
    expect(radioB).toBeTruthy();

    const boxes = screen.getAllByRole("checkbox") as HTMLInputElement[];
    expect(boxes.length).toBe(Object.keys(DETAIL_PRICES).length);
    for (const key of Object.keys(DETAIL_PRICES)) expect(detailCheckbox(key)).toBeTruthy();

    fireEvent.click(radioA);
    expect(handleValues().sort()).toEqual([...MODEL_A.handleOptions].sort());
    fireEvent.click(radioB);
    expect(handleValues().sort()).toEqual([...MODEL_B.handleOptions].sort());
  });
});

describe("CustomizeWizard — étape Aperçu", () => {
  it("envoie {imageUrl, bagModelId, options} à POST /api/preview", async () => {
    const fetchMock = setup();
    await goToModel();
    fireEvent.click(screen.getByRole("radio", { name: new RegExp(MODEL_B.name) }));
    chooseHandle("chainette");
    fireEvent.click(detailCheckbox("doublure-satin"));
    fireEvent.click(detailCheckbox("clous"));
    fireEvent.click(screen.getByRole("button", { name: /Voir l'aperçu/i }));
    await waitFor(() => expect(callsTo(fetchMock, "/api/preview").length).toBe(1));
    const call = callsTo(fetchMock, "/api/preview")[0]!;
    expect((call[1] as RequestInit).method?.toUpperCase()).toBe("POST");
    const body = await jsonBody(call);
    expect(body.imageUrl).toBe(IMAGE_URL);
    expect(body.bagModelId).toBe(MODEL_B.id);
    const options = body.options as { anses: string; details: string[] };
    expect(options.anses).toBe("chainette");
    expect([...options.details].sort()).toEqual(["clous", "doublure-satin"]);
  });

  it("affiche l'image d'aperçu et le prix formaté", async () => {
    setup();
    await goToPreview();
    expect(currentStep()).toContain("Aperçu");
    const img = screen.getByAltText(/Aperçu/i) as HTMLImageElement;
    expect(img.getAttribute("src")).toBe(PREVIEW_URL);
    expect(bodyText()).toContain("190,00 €");
    expect(PREVIEW_PRICE).toBe(19000);
  });

  it("« Modifier » ramène à l'étape Modèle", async () => {
    setup();
    await goToPreview();
    fireEvent.click(screen.getByRole("button", { name: /Modifier/i }));
    await screen.findByRole("button", { name: /Voir l'aperçu/i });
    expect(currentStep()).toContain("Modèle");
    expect(screen.getByRole("radio", { name: new RegExp(MODEL_A.name) })).toBeTruthy();
  });
});

describe("CustomizeWizard — étape Récapitulatif", () => {
  it("envoie la demande complète à POST /api/customizations", async () => {
    const fetchMock = setup();
    await goToSummary();
    expect(currentStep()).toContain("Récapitulatif");
    fireEvent.click(screen.getByRole("button", { name: /Ajouter au panier/i }));
    await waitFor(() => expect(callsTo(fetchMock, "/api/customizations").length).toBe(1));
    const call = callsTo(fetchMock, "/api/customizations")[0]!;
    expect((call[1] as RequestInit).method?.toUpperCase()).toBe("POST");
    const body = await jsonBody(call);
    expect(body.imageUrl).toBe(IMAGE_URL);
    expect(body.analysis).toEqual(ANALYSIS);
    expect(body.previewUrl).toBe(PREVIEW_URL);
    expect(body.bagModelId).toBe(MODEL_A.id);
    expect(body.options).toEqual({ anses: "longue", details: ["clous"] });
  });

  it("ajoute une ligne « customization » au panier localStorage", async () => {
    setup();
    await goToSummary();
    fireEvent.click(screen.getByRole("button", { name: /Ajouter au panier/i }));
    await waitFor(() => {
      const raw = localStorage.getItem(CART_STORAGE_KEY);
      expect(raw).toBeTruthy();
      const cart = JSON.parse(raw!) as { items: Array<Record<string, unknown>> };
      const line = cart.items.find((i) => i.key === `customization:${CUSTOM_ID}`);
      expect(line).toBeTruthy();
      expect(line!.kind).toBe("customization");
      expect(line!.unitPrice).toBe(PREVIEW_PRICE);
      expect(line!.name).toBe(CUSTOM_NAME);
    });
  });

  it("affiche un lien « Voir mon panier » vers /panier après l'ajout", async () => {
    setup();
    await goToSummary();
    expect(screen.queryByRole("link", { name: /Voir mon panier/i })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /Ajouter au panier/i }));
    const link = await screen.findByRole("link", { name: /Voir mon panier/i });
    expect(link.getAttribute("href")).toBe("/panier");
  });
});

