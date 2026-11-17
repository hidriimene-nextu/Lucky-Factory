/**
 * Screen 04 "Create my bag" (mockup: /home/claude/lf/.graph/maquette.png, panel 04).
 *
 * Expected contract for the restyled wizard entry screen:
 * - A pill badge reading "CREATE MY BAG".
 * - A heading "Drop your garment".
 * - A dashed lilac drag-and-drop zone (data-testid="drop-zone", CSS border-style
 *   "dashed", and a data-tone="lilac" marker) with upload copy in English.
 * - A 3-step timeline (data-testid="wizard-timeline") with steps numbered
 *   1/2/3 and labelled "Drop", "Customize with AI", "Receive".
 *
 * All copy must be English; this is a from-scratch requirement, so these
 * tests are expected to fail (red) against the current French 5-step wizard.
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
  it("shows the « CREATE MY BAG » badge", () => {
    render(<CustomizeWizard models={MODELS} />);
    expect(screen.getByText(/CREATE MY BAG/)).toBeTruthy();
  });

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

  it("renders a 3-step timeline: Drop / Customize with AI / Receive", () => {
    render(<CustomizeWizard models={MODELS} />);
    const timeline = screen.getByTestId("wizard-timeline");
    const steps = screen.getAllByTestId("timeline-step");
    expect(steps.length).toBe(3);

    const texts = steps.map((s) => norm(s.textContent));
    expect(texts[0]).toMatch(/^1\b/);
    expect(texts[0]).toMatch(/drop/i);
    expect(texts[1]).toMatch(/^2\b/);
    expect(texts[1]).toMatch(/customize with ai/i);
    expect(texts[2]).toMatch(/^3\b/);
    expect(texts[2]).toMatch(/receive/i);

    // Sanity: the timeline really lives under its own container.
    expect(timeline.contains(steps[0]!)).toBe(true);
  });
});
