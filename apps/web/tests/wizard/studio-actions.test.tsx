/**
 * Screen 05 "AI Studio" — action buttons.
 *
 * Contract:
 * - "Generate a new version" re-triggers the preview API (POST /api/preview),
 *   forwarding the currently selected colour as `options.color` (one of
 *   PREVIEW_COLORS, consumed by generatePreview in packages/ai/src/preview.ts
 *   and validated by the /api/preview route).
 * - "Save design" adds the resulting design to the cart via the existing
 *   `useCart` hook (persisted to localStorage under CART_STORAGE_KEY), the
 *   same way the current "Ajouter au panier" step does.
 *
 * Expected to fail (red): these buttons / behaviours do not exist yet.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { CART_STORAGE_KEY } from "@lf/ui/cart/use-cart";
import { CustomizeWizard } from "../../components/customize/CustomizeWizard";
import {
  CUSTOM_ID,
  IMAGE_URL,
  MODELS,
  PREVIEW_PRICE,
  callsTo,
  choosePhoto,
  jsonBody,
  mockFetch,
  stubBrowser,
} from "./helpers";

beforeEach(() => {
  stubBrowser();
});

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.restoreAllMocks();
});

async function gotoAiStudio(): Promise<void> {
  choosePhoto();
  const maybeAdvance = screen.queryByRole("button", { name: /generate|continue|analy[sz]e/i });
  if (maybeAdvance) fireEvent.click(maybeAdvance);
  await screen.findByText(/AI Studio/i, {}, { timeout: 10_000 });
}

describe("Screen 05 — Generate a new version", () => {
  it("re-triggers POST /api/preview with the selected colour", async () => {
    const fetchMock = mockFetch();
    render(<CustomizeWizard models={MODELS} />);
    await gotoAiStudio();

    const initialPreviewCalls = callsTo(fetchMock, "/api/preview").length;

    fireEvent.click(screen.getByTestId("color-swatch-silver"));
    fireEvent.click(screen.getByRole("button", { name: /generate a new version/i }));

    await waitFor(() => {
      expect(callsTo(fetchMock, "/api/preview").length).toBeGreaterThan(initialPreviewCalls);
    });

    const lastCall = callsTo(fetchMock, "/api/preview").at(-1)!;
    const body = await jsonBody(lastCall);
    expect(body.imageUrl).toBe(IMAGE_URL);
    const options = body.options as { color?: string };
    expect(options.color).toBe("silver");
  });
});

describe("Screen 05 — Save design", () => {
  it("adds the design to the cart via useCart (localStorage)", async () => {
    mockFetch();
    render(<CustomizeWizard models={MODELS} />);
    await gotoAiStudio();

    fireEvent.click(screen.getByRole("button", { name: /save design/i }));

    await waitFor(() => {
      const raw = localStorage.getItem(CART_STORAGE_KEY);
      expect(raw).toBeTruthy();
      const cart = JSON.parse(raw!) as { items: Array<Record<string, unknown>> };
      const line = cart.items.find((i) => i.key === `customization:${CUSTOM_ID}`);
      expect(line).toBeTruthy();
      expect(line!.kind).toBe("customization");
      expect(line!.unitPrice).toBe(PREVIEW_PRICE);
    });
  });
});
