/**
 * Screen 05 "AI Studio" — "Main color" and "Material" panels.
 *
 * Contract:
 * - "Main color" panel shows exactly the 5 brand-charter swatches, keyed by
 *   the same slugs as `PREVIEW_COLORS` from `@lf/ai/preview`
 *   (denim, powder-blue, ivory, lilac, silver — matching the charter hexes
 *   #122C40, #C8D6EA, #F5F1EB, #C6B5E5, #D9D9DD), via
 *   data-testid="color-swatch-<slug>".
 * - Selecting a swatch is reflected in a hidden input / element exposed as
 *   data-testid="selected-color" with the slug as its value/text.
 * - "Material" panel shows the material derived from the uploaded garment
 *   (from the /api/analyze response), using the existing MATERIAL_LABELS.
 *
 * Expected to fail (red): no such panels exist in the current implementation.
 */
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { PREVIEW_COLORS } from "@lf/ai/preview";
import { MATERIAL_LABELS } from "@lf/ui/product/format";
import { CustomizeWizard } from "../../components/customize/CustomizeWizard";
import { ANALYSIS, MODELS, choosePhoto, mockFetch, norm, stubBrowser } from "./helpers";

beforeEach(() => {
  stubBrowser();
});

afterEach(() => {
  cleanup();
});

async function gotoAiStudio(): Promise<void> {
  choosePhoto();
  const maybeAdvance = screen.queryByRole("button", { name: /generate|continue|analy[sz]e/i });
  if (maybeAdvance) fireEvent.click(maybeAdvance);
  await screen.findByText(/Bag shape/i, {}, { timeout: 10_000 });
}

describe("Screen 05 — Main color panel", () => {
  it("exposes exactly the 5 brand-charter colour swatches", async () => {
    mockFetch();
    render(<CustomizeWizard models={MODELS} />);
    await gotoAiStudio();

    expect(screen.getByText(/Main color/i)).toBeTruthy();
    expect(PREVIEW_COLORS.length).toBe(5);
    for (const slug of PREVIEW_COLORS) {
      expect(screen.getByTestId(`color-swatch-${slug}`)).toBeTruthy();
    }
  });

  it("reflects the selected colour via a data-testid=\"selected-color\" element", async () => {
    mockFetch();
    render(<CustomizeWizard models={MODELS} />);
    await gotoAiStudio();

    const lilac = screen.getByTestId("color-swatch-lilac");
    fireEvent.click(lilac);

    await waitFor(() => {
      const selected = screen.getByTestId("selected-color") as HTMLElement;
      const value =
        "value" in selected
          ? (selected as unknown as HTMLInputElement).value
          : norm(selected.textContent);
      expect(value).toBe("lilac");
    });
  });
});

describe("Screen 05 — Material panel", () => {
  it("shows the material derived from the uploaded garment", async () => {
    mockFetch();
    render(<CustomizeWizard models={MODELS} />);
    await gotoAiStudio();

    expect(screen.getByText(/^Material\b/i)).toBeTruthy();
    const panel = screen.getByTestId("material-panel");
    expect(norm(panel.textContent)).toContain(MATERIAL_LABELS[ANALYSIS.matiere]);
  });
});
