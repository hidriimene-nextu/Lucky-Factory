/**
 * Screen 04 "Create my bag" (mockup: /home/claude/lf/.graph/maquette.png, panel 04).
 *
 * Expected contract for the wizard entry screen:
 * - A heading "Drop your garment".
 * - A dashed lilac drag-and-drop zone (data-testid="drop-zone", CSS border-style
 *   "dashed", and a data-tone="lilac" marker) with upload copy in English.
 *
 * Note: the "CREATE MY BAG" pill badge and the separate 3-step "Drop /
 * Customize with AI / Receive" timeline were removed at the user's request
 * (the screen looked cluttered/inconsistent with the other steps, which all
 * use a plain StepHeading with no extra badge or secondary step indicator —
 * the wizard's own 5-step indicator at the top already covers that).
 *
 * All copy must be English.
 */
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { CustomizeWizard } from "../../components/customize/CustomizeWizard";
import { MODELS, norm, stubBrowser } from "./helpers";

beforeEach(() => {
  stubBrowser();
});

afterEach(() => {
  cleanup();
});

describe("Screen 04 — Create my bag", () => {
  it("shows the heading « Drop your garment »", () => {
    render(<CustomizeWizard models={MODELS} />);
    const heading = screen.getByRole("heading", { name: /Drop your garment/i });
    expect(heading).toBeTruthy();
  });

  it("renders a dashed lilac drag-and-drop zone with English upload copy", () => {
    render(<CustomizeWizard models={MODELS} />);
    const zone = screen.getByTestId("drop-zone");
    expect(zone.getAttribute("data-tone")).toBe("lilac");
    expect(getComputedStyle(zone).borderStyle).toBe("dashed");
    expect(norm(zone.textContent)).toMatch(/drag\s*&?\s*drop your photo here/i);
    expect(norm(zone.textContent)).toMatch(/click to browse/i);
    // No stray French copy anywhere on the screen.
    expect(document.body.textContent ?? "").not.toMatch(/glissez|déposez|vêtement/i);
  });
});
