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

describe("CustomizeWizard — Photo step", () => {
  it("shows the 5 steps and marks \"Photo\" as the current step", () => {
    setup();
    for (const label of ["Photo", "Analysis", "Model", "Preview", "Summary"]) {
      expect(bodyText()).toContain(label);
    }
    expect(document.querySelectorAll('[aria-current="step"]').length).toBe(1);
    expect(currentStep()).toContain("Photo");
    const input = photoInput();
    expect(input.type).toBe("file");
    const accept = input.getAttribute("accept") ?? "";
    for (const t of ["image/jpeg", "image/png", "image/webp"]) expect(accept).toContain(t);
  });

  it("disables \"Analyze my garment\" until a file is chosen", () => {
    setup();
    const btn = screen.getByRole("button", { name: /Analyze my garment/i }) as HTMLButtonElement;
    expect(btn.disabled).toBe(true);
    choosePhoto();
    expect(btn.disabled).toBe(false);
  });
});

describe("CustomizeWizard — Analysis step", () => {
  it("sends the photo as FormData (\"image\" field) to POST /api/analyze", async () => {
    const fetchMock = setup();
    const file = choosePhoto();
    fireEvent.click(screen.getByRole("button", { name: /Analyze my garment/i }));
    await waitFor(() => expect(callsTo(fetchMock, "/api/analyze").length).toBe(1));
    const [, init] = callsTo(fetchMock, "/api/analyze")[0]!;
    expect((init as RequestInit).method?.toUpperCase()).toBe("POST");
    const body = (init as RequestInit).body;
    expect(body instanceof FormData).toBe(true);
    const sent = (body as FormData).get("image") as File;
    expect(sent).toBeTruthy();
    expect(sent.name).toBe(file.name);
  });

  it("shows an \"Analyzing…\" status while the request is in flight", async () => {
    setup({ analyze: () => new Promise<Response>(() => {}) });
    choosePhoto();
    fireEvent.click(screen.getByRole("button", { name: /Analyze my garment/i }));
    const status = await screen.findByRole("status");
    expect(norm(status.textContent)).toMatch(/Analyz/i);
  });

  it("shows material, condition and reason then offers \"Continue\"", async () => {
    setup();
    await goToAnalysis();
    const text = bodyText();
    expect(text).toMatch(/jean/i);
    expect(text).toMatch(/bon/i);
    expect(text).toContain(ANALYSIS.raison);
    expect(currentStep()).toContain("Analysis");
  });

  it("unsuitable fabric: shows an alert and no \"Continue\" button", async () => {
    const raison = "Tissu trop fin et abîmé pour un sac.";
    setup({
      analyze: () =>
        new Response(
          JSON.stringify({ analysis: { ...ANALYSIS, adapte: false, etat: "abime", raison }, imageUrl: IMAGE_URL }),
          { status: 200, headers: { "content-type": "application/json" } },
        ),
    });
    choosePhoto();
    fireEvent.click(screen.getByRole("button", { name: /Analyze my garment/i }));
    await screen.findByRole("alert");
    expect(bodyText()).toContain(raison);
    expect(screen.queryByRole("button", { name: /Continue/i })).toBeNull();
  });

  it("422 error: shows the message in an alert", async () => {
    const error = "L'analyse de l'image a échoué : réponse illisible";
    setup({
      analyze: () =>
        new Response(JSON.stringify({ error }), {
          status: 422,
          headers: { "content-type": "application/json" },
        }),
    });
    choosePhoto();
    fireEvent.click(screen.getByRole("button", { name: /Analyze my garment/i }));
    const alert = await screen.findByRole("alert");
    expect(norm(alert.textContent)).toContain(error);
    expect(screen.queryByRole("button", { name: /Continue/i })).toBeNull();
  });
});

describe("CustomizeWizard — Model step", () => {
  it("offers models, details, and handles that follow the chosen model", async () => {
    setup();
    await goToModel();
    expect(currentStep()).toContain("Model");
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

describe("CustomizeWizard — Preview step", () => {
  it("sends {imageUrl, bagModelId, options} to POST /api/preview", async () => {
    const fetchMock = setup();
    await goToModel();
    fireEvent.click(screen.getByRole("radio", { name: new RegExp(MODEL_B.name) }));
    chooseHandle("chainette");
    fireEvent.click(detailCheckbox("doublure-satin"));
    fireEvent.click(detailCheckbox("clous"));
    fireEvent.click(screen.getByRole("button", { name: /See preview/i }));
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

  it("shows the preview image and the formatted price", async () => {
    setup();
    await goToPreview();
    expect(currentStep()).toContain("Preview");
    const img = screen.getByAltText(/Preview/i) as HTMLImageElement;
    expect(img.getAttribute("src")).toBe(PREVIEW_URL);
    expect(bodyText()).toContain("€190.00");
    expect(PREVIEW_PRICE).toBe(19000);
  });

  it("\"Edit\" brings you back to the Model step", async () => {
    setup();
    await goToPreview();
    fireEvent.click(screen.getByRole("button", { name: /Edit/i }));
    await screen.findByRole("button", { name: /See preview/i });
    expect(currentStep()).toContain("Model");
    expect(screen.getByRole("radio", { name: new RegExp(MODEL_A.name) })).toBeTruthy();
  });
});

describe("CustomizeWizard — Summary step", () => {
  it("sends the complete request to POST /api/customizations", async () => {
    const fetchMock = setup();
    await goToSummary();
    expect(currentStep()).toContain("Summary");
    fireEvent.click(screen.getByRole("button", { name: /Add to cart/i }));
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

  it("adds a \"customization\" line to the localStorage cart", async () => {
    setup();
    await goToSummary();
    fireEvent.click(screen.getByRole("button", { name: /Add to cart/i }));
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

  it("shows a \"View my cart\" link to /panier after adding", async () => {
    setup();
    await goToSummary();
    expect(screen.queryByRole("link", { name: /View my cart/i })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /Add to cart/i }));
    const link = await screen.findByRole("link", { name: /View my cart/i });
    expect(link.getAttribute("href")).toBe("/panier");
  });
});

