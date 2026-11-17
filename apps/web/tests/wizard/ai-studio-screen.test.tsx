/**
 * Screen 05 "AI Studio ✦" (mockup: /home/claude/lf/.graph/maquette.png, panel 05).
 *
 * Expected contract:
 * - A heading "AI Studio" (with the "✦" sparkle glyph alongside it).
 * - A carousel preview with prev/next arrow buttons and dot indicators.
 * - A "Bag shape" panel showing one selectable icon per available bag model.
 *
 * These tests drive the wizard to the point where the AI Studio screen should
 * appear (photo dropped, fabric analyzed) and are expected to fail (red)
 * since the current implementation has no such screen.
 */
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { CustomizeWizard } from "../../components/customize/CustomizeWizard";
import { MODEL_A, MODEL_B, MODELS, choosePhoto, mockFetch, stubBrowser } from "./helpers";

beforeEach(() => {
  stubBrowser();
});

afterEach(() => {
  cleanup();
});

/** Drops a photo and (defensively) advances past any intermediate action,
 * then waits for the AI Studio screen to appear. */
async function gotoAiStudio(): Promise<void> {
  choosePhoto();
  const maybeAdvance = screen.queryByRole("button", { name: /generate|continue|analy[sz]e/i });
  if (maybeAdvance) fireEvent.click(maybeAdvance);
  await screen.findByText(/AI Studio/i, {}, { timeout: 10_000 });
}

describe("Screen 05 — AI Studio", () => {
  it("shows the « AI Studio ✦ » heading once a garment has been dropped", async () => {
    mockFetch();
    render(<CustomizeWizard models={MODELS} />);
    await gotoAiStudio();
    const heading = screen.getByRole("heading", { name: /AI Studio/i });
    expect(heading.textContent ?? "").toContain("✦");
  });

  it("renders a carousel with previous/next arrows and dot indicators", async () => {
    mockFetch();
    render(<CustomizeWizard models={MODELS} />);
    await gotoAiStudio();

    const prev = screen.getByRole("button", { name: /previous/i });
    const next = screen.getByRole("button", { name: /next/i });
    expect(prev).toBeTruthy();
    expect(next).toBeTruthy();

    const dots = screen.getAllByTestId("carousel-dot");
    expect(dots.length).toBeGreaterThanOrEqual(1);
  });

  it("renders a « Bag shape » panel with one icon option per bag model", async () => {
    mockFetch();
    render(<CustomizeWizard models={MODELS} />);
    await gotoAiStudio();

    expect(screen.getByText(/Bag shape/i)).toBeTruthy();
    const shapeA = screen.getByTestId(`bag-shape-${MODEL_A.slug}`);
    const shapeB = screen.getByTestId(`bag-shape-${MODEL_B.slug}`);
    expect(shapeA).toBeTruthy();
    expect(shapeB).toBeTruthy();

    // Selecting a shape marks it as selected (aria-pressed / aria-checked true).
    fireEvent.click(shapeB);
    await waitFor(() => {
      const pressed = shapeB.getAttribute("aria-pressed") ?? shapeB.getAttribute("aria-checked");
      expect(pressed).toBe("true");
    });
  });
});
