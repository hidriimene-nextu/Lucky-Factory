import { cleanup, render } from "@testing-library/react";
import { afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { closeDb } from "@lf/db/connection";
import { listProducts } from "@lf/db/catalog";
import { getImage } from "../../lib/images";
import HomePage from "../../app/page";
import { stubBrowserApis } from "./setup-env";

beforeAll(() => {
  process.env.LF_PGLITE_DIR = "memory://";
  delete process.env.DATABASE_URL;
});

beforeEach(() => {
  stubBrowserApis();
});

afterEach(async () => {
  cleanup();
  await closeDb();
});

async function renderHome(): Promise<HTMLElement> {
  const { container } = render(await HomePage());
  return container;
}

function links(root: ParentNode): HTMLAnchorElement[] {
  return Array.from(root.querySelectorAll<HTMLAnchorElement>("a"));
}

function linkByText(root: ParentNode, text: string): HTMLAnchorElement | undefined {
  return links(root).find((a) => (a.textContent ?? "").includes(text));
}

function sectionByHeading(root: HTMLElement, text: string): HTMLElement | null {
  const heading = Array.from(root.querySelectorAll("h1,h2,h3")).find((h) =>
    (h.textContent ?? "").includes(text),
  );
  return (heading?.closest("section") as HTMLElement | null) ?? null;
}

function imgSrcs(root: ParentNode): string[] {
  return Array.from(root.querySelectorAll("img")).map((i) => i.getAttribute("src") ?? "");
}

describe("HomePage", { timeout: 30_000 }, () => {
  it("renders the hero h1 with the exact tagline", async () => {
    const c = await renderHome();
    const h1 = c.querySelector("h1");
    expect(h1?.textContent?.trim()).toBe("Des sacs uniques nés d'une seconde vie.");
  });

  it("links 'Découvrir la collection' to /boutique", async () => {
    const c = await renderHome();
    expect(linkByText(c, "Découvrir la collection")?.getAttribute("href")).toBe("/boutique");
  });

  it("links 'Personnaliser mon sac' to /personnaliser", async () => {
    const c = await renderHome();
    expect(linkByText(c, "Personnaliser mon sac")?.getAttribute("href")).toBe("/personnaliser");
  });

  it("renders the hero image from getImage('hero')", async () => {
    const c = await renderHome();
    expect(imgSrcs(c)).toContain(getImage("hero").src);
  });

  it("renders the marquee text UPCYCLÉ EN FRANCE", async () => {
    const c = await renderHome();
    expect(c.textContent ?? "").toContain("UPCYCLÉ EN FRANCE");
  });

  it("has a Nouveautés section with exactly 4 product links", async () => {
    const c = await renderHome();
    const section = sectionByHeading(c, "Nouveautés");
    expect(section).not.toBeNull();
    const productLinks = new Set(
      links(section!)
        .map((a) => a.getAttribute("href") ?? "")
        .filter((h) => /^\/boutique\/[^/]+$/.test(h)),
    );
    expect(productLinks.size).toBe(4);
  });

  it("Nouveautés shows the 4 newest nouveauté products in order", async () => {
    const expected = (await listProducts({ badge: "nouveaute" }))
      .slice(0, 4)
      .map((p) => `/boutique/${p.slug}`);
    const c = await renderHome();
    const section = sectionByHeading(c, "Nouveautés");
    expect(section).not.toBeNull();
    const hrefs: string[] = [];
    for (const a of links(section!)) {
      const h = a.getAttribute("href") ?? "";
      if (/^\/boutique\/[^/]+$/.test(h) && !hrefs.includes(h)) hrefs.push(h);
    }
    expect(hrefs).toEqual(expected);
  });

  it("Nouveautés card images use getImage(slug)", async () => {
    const expected = (await listProducts({ badge: "nouveaute" }))
      .slice(0, 4)
      .map((p) => getImage(p.slug).src);
    const c = await renderHome();
    const section = sectionByHeading(c, "Nouveautés");
    expect(section).not.toBeNull();
    const srcs = imgSrcs(section!);
    for (const src of expected) expect(srcs).toContain(src);
  });

  it("has a 'Comment ça marche' section with step-1..step-4 images", async () => {
    const c = await renderHome();
    const section = sectionByHeading(c, "Comment ça marche");
    expect(section).not.toBeNull();
    const srcs = imgSrcs(section!);
    for (const k of ["step-1", "step-2", "step-3", "step-4"]) {
      expect(srcs).toContain(getImage(k).src);
    }
  });

  it("mentions 700 000 tonnes in the engagements block", async () => {
    const c = await renderHome();
    expect((c.textContent ?? "").replace(/ | /g, " ")).toContain("700 000 tonnes");
  });
});
